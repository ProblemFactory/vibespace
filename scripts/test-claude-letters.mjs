#!/usr/bin/env node
// CLAUDE'S REPLY LETTER BY LETTER (row B-f955, unit two, 主开发 r18932 / r18936, lane card-door-in-chat; src/claude-letters.js). Claude Code said a text when its block was done; started with one switch it says each piece as well,
// and the chat's wrapper makes lines of letters of them. Here the REAL wrapper over a stand-in program, the REAL reader of the hub (src/server/stdout/claude-stream-json.js) and the REAL message list, over the orders of lines that
// were measured on the program (2.1.358); no agent program, no hub, nothing of anybody's.
//   ① THE SCENES, from the program's lines to the cards: text, tool, text · thinking between · a Stop in a text, in a tool's input · an attempt cut in a block (its card goes, whether the program says so or its answer just goes on
//      under another id), in a second one (the program tells the model to go on) and behind one (it stays) · a refusal · a compaction · line breaks alone · two tools · a helper's pieces · a text the program leaves out of its record, or
//      gives up for good (it stays and says so) · a program that ends in the middle · two texts of one answer that begin alike · letters that were lost on the way.
//      At each moment a card shows the beginning of its text, no text stands twice, and the cards at the end are those of a chat without the switch, with all they hold. RED each
//      WHAT COMES IN THE MIDDLE OF A TEXT (a typed message, another agent's, a tool's result) ends nothing of it and stands below it. THE TWO SEARCHES, the chat's own bar and the one over all conversations, each by its own road: neither finds what
//      was taken back, and neither keeps a half text for a whole one. RED each
//   ② NOBODY COUNTS A PIECE: what the hub's reader does and says for a turn is the same with the letters and without; the ring holds none, wherever a chunk is cut. RED: a line of letters is taken for a record
//   ③ THE REAL WRAPPER: the letters joined, in no file, all of them in front of the record; a hub that begins to listen in the middle has the text from its beginning, one that does not know such lines gets none; and a line of
//      them that the connect tore costs the hub's restart nothing. A turn with the pieces and without: the same file, the same side file. A message that was handed over lands with the first letters of its answer. RED each
//   ④ A LIST THAT IS MADE ANEW in the middle goes on with the text. RED: it waits for the record. A text the file brought first is not drawn again. RED: a second card
//   ⑤ THE SWITCH: a chat of this computer, with the setting on and a program that knows it; no terminal, no paired computer; in front of a text typed behind «--», once, and kept by a restart in the wrapper
// Run: node scripts/test-claude-letters.mjs
import { anchored, scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { wrapperWorld, REPO } from './lib/wrapper-world.mjs';
import { stage, said, steer, until as till, CONV } from './lib/claude-jump-link.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), { ok, report } = checker({ whole: true }), M = mutantCopies('claude-letters', REPO);
const LETTERS = 'src/claude-letters.js', MANAGER = 'src/message-manager.js', WORDS = 'src/card-search-text.js', MODEL = 'src/search-model.js', INDEX = 'src/server/search-index.js', PAGES = 'src/transcript-service.js', JOURNAL = 'src/said-journal.js', STREAM = 'src/server/stdout/claude-stream-json.js', NORM = 'src/normalizers.js', WRAPPER = 'data/bin/chat-wrapper.js';
const CL = require('../' + LETTERS), SR = require('../' + STREAM), N = require('../' + NORM), { MessageManager } = require('../' + MANAGER), SJ = require('../src/said-journal.js');
const cut = (f, from, to, tag, src = read(f)) => M.load(f, anchored(src, from, to, tag), tag);

// ── the program's lines, in the orders it was measured in ──
let nth = 0; const uid = () => `00000000-0000-4000-8000-${String(++nth).padStart(12, '0')}`, SID = 'c0000000-0000-4000-8000-000000000001', at = () => new Date(1767000000000 + 1000 * nth).toISOString();
const ev = (event) => ({ type: 'stream_event', event, session_id: SID, parent_tool_use_id: null, uuid: uid() }), words = (w, n = 9) => Array.from({ length: n }, (_, i) => `${w}${i} `);
const starts = (id) => ev({ type: 'message_start', message: { id, role: 'assistant', content: [] } }), ends = () => ev({ type: 'message_stop' });
const pieces = (i, type, list) => [ev({ type: 'content_block_start', index: i, content_block: type === 'text' ? { type, text: '' } : type === 'thinking' ? { type, thinking: '' } : { type, id: 'tu' + i, name: 'Bash', input: {} } }), ...list.map((t) => ev({ type: 'content_block_delta', index: i, delta: type === 'text' ? { type: 'text_delta', text: t } : type === 'thinking' ? { type: 'thinking_delta', thinking: t } : { type: 'input_json_delta', partial_json: t } }))];
const stops = (i) => ev({ type: 'content_block_stop', index: i }), says = (id, block) => ({ type: 'assistant', session_id: SID, uuid: uid(), timestamp: at(), parent_tool_use_id: null, message: { id, type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [block], stop_reason: null, usage: { input_tokens: 3, output_tokens: 5 } } });
const text = (id, i, list) => [...pieces(i, 'text', list), says(id, { type: 'text', text: list.join('') }), stops(i)], thinks = (id, i) => [...pieces(i, 'thinking', words(`hm${i}-`, 4)), says(id, { type: 'thinking', thinking: words(`hm${i}-`, 4).join('') }), stops(i)];
const tool = (id, i) => [...pieces(i, 'tool_use', ['{"command": "e', 'cho"}']), says(id, { type: 'tool_use', id: `${id}-t${i}`, name: 'Bash', input: { command: 'echo' } }), stops(i)], made = (id, i) => ({ type: 'user', session_id: SID, uuid: uid(), timestamp: at(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `${id}-t${i}`, content: 'made' }] } });
const sys = (subtype, more = {}) => ({ type: 'system', subtype, session_id: SID, uuid: uid(), ...more }), asking = () => sys('status', { status: 'requesting' }), init = () => sys('init', { cwd: '/w', tools: [], model: 'claude-opus-5-6', claude_code_version: '2.1.358' });
const user = (t) => ({ type: 'user', session_id: SID, uuid: uid(), timestamp: at(), message: { role: 'user', content: [{ type: 'text', text: t }] } }), result = (subtype = 'success') => ({ type: 'result', subtype, is_error: subtype !== 'success', session_id: SID, uuid: uid(), num_turns: 1, result: '', total_cost_usd: 0.01, usage: { input_tokens: 3, output_tokens: 5 } });
const turn = (...m) => [sys('session_state_changed', { state: 'running' }), init(), asking(), ...m.flat(9), sys('session_state_changed', { state: 'idle' })];
const CUT_LINE = () => ({ ...user('Your response above was cut off mid-stream. Resume directly from where you stopped.'), isSynthetic: true });
const SCENES = {
  'text, tool, text': () => turn(starts('m0'), text('m0', 0, words('one')), tool('m0', 1), ends(), made('m0', 1), asking(), starts('m1'), text('m1', 0, words('two')), ends(), result()),
  'thinking between': () => turn(starts('m0'), thinks('m0', 0), text('m0', 1, words('between')), thinks('m0', 2), tool('m0', 3), ends(), made('m0', 3), asking(), starts('m1'), text('m1', 0, words('end')), ends(), result()),
  'a Stop in a text': () => turn(starts('m0'), text('m0', 0, words('half')), ends(), user('[Request interrupted by user]'), result('error_during_execution')),
  'a Stop in a tool\'s input': () => turn(starts('m0'), text('m0', 0, words('whole')), pieces(1, 'tool_use', ['{"file']), ends(), user('[Request interrupted by user]'), result('error_during_execution')),
  'cut in a block': () => turn(starts('m0'), pieces(0, 'text', words('first')), stops(0), ends(), sys('api_retry', { attempt: 1, max_retries: 10, retry_delay_ms: 540, error: 'unknown' }), asking(), starts('m1'), text('m1', 0, words('second')), ends(), result()),
  'another id, no word of it': () => turn(starts('m0'), pieces(0, 'text', words('first')), stops(0), ends(), asking(), starts('m1'), text('m1', 0, words('second')), ends(), result()),
  'another id, thinking first': () => turn(starts('m0'), pieces(0, 'text', words('first')), stops(0), ends(), asking(), starts('m1'), thinks('m1', 0), text('m1', 1, words('second')), ends(), result()),
  'cut behind a block': () => turn(starts('m0'), text('m0', 0, words('first')), ends(), { ...user('Your response above was cut off mid-stream. Resume directly.'), isSynthetic: true }, asking(), starts('m1'), text('m1', 0, words('second')), ends(), result()),
  'cut in a second block, behind a text': () => turn(starts('m0'), text('m0', 0, words('whole')), pieces(1, 'text', words('first')), stops(1), ends(), CUT_LINE(), asking(), starts('m1'), text('m1', 0, words('second')), ends(), result()),
  'cut in a second block, behind a thinking': () => turn(starts('m0'), thinks('m0', 0), pieces(1, 'text', words('first')), stops(1), ends(), CUT_LINE(), asking(), starts('m1'), text('m1', 0, words('second')), ends(), result()),
  'cut in a block, a later turn': () => [...turn(starts('m8'), text('m8', 0, words('before')), ends(), result()), ...turn(starts('m0'), pieces(0, 'text', words('first')), stops(0), ends(), sys('api_retry', { attempt: 1 }), asking(), starts('m1'), text('m1', 0, words('second')), ends(), result())],
  'a refusal, another model': () => turn(starts('m0'), pieces(0, 'text', words('first')), stops(0), ends(), sys('model_refusal_fallback', { original_model: 'claude-opus-5-6', fallback_model: 'claude-opus-4-8' }), asking(), starts('m1'), text('m1', 0, words('second')), ends(), result()),
  'line breaks alone': () => turn(starts('m0'), thinks('m0', 0), pieces(1, 'text', ['\n', '\n']), stops(1), tool('m0', 2), ends(), made('m0', 2), asking(), starts('m1'), text('m1', 0, ['\n', ...words('end')]), ends(), result()),
  'one letter': () => turn(starts('m0'), text('m0', 0, ['a']), ends(), result()),
  'two tools, a result in the middle of a text': () => { const t = text('m1', 0, words('answer')); return turn(starts('m0'), tool('m0', 0), tool('m0', 1), ends(), made('m0', 0), asking(), starts('m1'), t.slice(0, 5), made('m0', 1), t.slice(5), ends(), result()); },
  'a helper beside it': () => { const t = text('m1', 0, words('answer')); return turn(starts('m0'), tool('m0', 0), ends(), made('m0', 0), asking(), starts('m1'), t.slice(0, 5), [starts('h0'), ...pieces(0, 'text', words('helper'))].map((l) => ({ ...l, parent_tool_use_id: 'tu-h' })), t.slice(5), ends(), result()); },
  'a compaction': () => turn(starts('m0'), text('m0', 0, words('one')), ends(), result(), sys('status', { status: 'compacting' }), sys('status', { status: null, compact_result: 'success' }), init(), sys('compact_boundary', { compact_metadata: { trigger: 'manual', pre_tokens: 30 } }), asking(), starts('m2'), text('m2', 0, words('end')), ends(), result()),
};
const HOOKED = () => turn(starts('m0'), pieces(0, 'text', words('unkept')), stops(0), ends(), { ...user('Stop hook feedback:\n- say more'), isSynthetic: true }, asking(), starts('m1'), text('m1', 0, words('end')), ends(), result());
const LEFT = () => turn(starts('m0'), thinks('m0', 0), pieces(1, 'text', words('unkept')), stops(1), thinks('m0', 2), tool('m0', 3), ends(), made('m0', 3), asking(), starts('m1'), text('m1', 0, words('end')), ends(), result());
const GIVEN = () => { const line = says('x9', { type: 'text', text: 'API Error: the answer could not be had' }); line.message.model = '<synthetic>'; return turn(starts('m0'), pieces(0, 'text', words('tried')), stops(0), ends(), line, result('error_during_execution')); };
const DIED = (word) => [...turn(starts('m0'), pieces(0, 'text', words('mid'))).slice(0, -1), 'ENDS', ...word], NEXT = () => turn(starts('m5'), text('m5', 0, words('next')), ends(), result());

// ── the wrapper's reader with a clock of this file's own: each piece 10 ms behind the one before it ──
const wrapped = (lines, { CLM = CL, step = 10 } = {}) => {
  const real = [globalThis.setTimeout, globalThis.clearTimeout]; let clock = 0, due = []; globalThis.setTimeout = (fn, ms) => { due.push({ fn, at: clock + ms }); return due.length; };
  const out = [], say = (r) => out.push(r), reader = CLM.createReader({ pieces: SJ.createPieces({ write: say, alone: true, clock: () => clock }), tell: say });
  try { for (const l of lines) { for (const to = clock + step; ;) { const t = due.sort((a, b) => a.at - b.at)[0]; if (!t || t.at > to) { clock = to; break; } due.shift(); clock = t.at; t.fn(); }
    if (l === 'ENDS') { reader.ended(); continue; } if (l.type === 'stream_event') { reader.event(l); continue; } reader.record(l); if (l.subtype === 'status' && l.status === 'requesting') continue; out.push(l); } } finally { [globalThis.setTimeout, globalThis.clearTimeout] = real; }
  return out;
};
const stub = () => { }, plain = (lines) => lines.filter((l) => l !== 'ENDS' && l.type !== 'stream_event' && !(l.subtype === 'status' && l.status === 'requesting'));

/** a chat of the hub over these lines, by its own reader. `did`: each call its reader makes of the rest of the hub, in their order */
function chat({ SRM = SR, NM = N, MM = MessageManager, sid = 's1' } = {}) {
  const did = [], noted = (name, back = undefined) => (...a) => { did.push(`${name} ${J(a.map((x) => (x && typeof x === 'object' && x.clients ? 'the chat' : typeof x === 'function' ? 'fn' : x)))}`); return back; };
  const s = { mode: 'chat', backend: 'claude', clients: new Map(), claudeSessionId: SID, buffer: '', cwd: '/w' }, ops = [];
  s._normalizer = new MM(sid); s._normalizer.onOp((o) => ops.push(JSON.parse(J(o)))); s._historyLoaded = true;
  let hear = null; const engine = new Proxy({ _vsuPending: new Map(), modelsMatch: () => false, resolveUsageKey: () => '__g__', usageEstimator: { noteLive: noted('live usage') }, recordIsLate: () => false }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? noted(k) : undefined) });
  SRM.create({ activeSessions: new Map([[sid, s]]), CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus: stub, noteModelSeen: noted('model'), sbSeenFirst: noted('seen first', true), hosts: null, usageHistory: null, engine })
    .attach(s, sid, { onData: (cb) => { hear = cb; }, onExit: stub, write: stub, kill: stub, resize: stub, pid: noProcessPid() }, { feedLive: NM.feedLive, broadcastToSession: noted('to the pages'), broadcastActiveSessions: noted('the list of chats'), readSessionMeta: () => ({}), writeSessionMeta: noted('kept'), patchSessionMeta: noted('kept in part'), updateSessionTodos: noted('todos'), applyTaskToolUpdate: noted('tasks'), emitTaskListTodos: noted('task list') });
  const quiet = (f) => { const l = console.log, w = console.warn; console.log = console.warn = stub; try { return f(); } finally { console.log = l; console.warn = w; } };
  const c = { s, ops, did, raw: (t) => quiet(() => hear(t)), feed: (lines) => { for (const l of lines) c.raw(J(l) + '\n'); }, mm: () => s._normalizer };
  /** what a page has: each card's name, its words and its marks; one that was taken back is not shown */
  c.cards = () => s._normalizer.messages.filter((m) => m.rewound !== 'superseded').map((m) => `${m.id.slice(sid.length + 1)} ${m.role}${m.status === 'streaming' ? ' OPEN' : ''}${m.notKept ? ` NOT KEPT by ${m.notKept}` : ''}: ${(m.content || []).map((b) => b.text || b.thinking || b.toolName || b.type).join('')}`);
  /** …and the texts of its answers with all that each card holds */
  c.held = () => s._normalizer.messages.filter((m) => m.rewound !== 'superseded' && m.role === 'assistant' && m.content?.[0]?.type === 'text').map((m) => J(Object.entries(m).sort(([a], [b]) => (a < b ? -1 : 1))));
  return c;
}
const run = (lines, o = {}) => { const c = chat(o); const seen = []; for (const l of wrapped(lines, o)) { c.feed([l]); seen.push(c.cards()); } c.seen = seen; return c; };
const answers = (list) => list.filter((l) => /^m:\S+ assistant/.test(l)), wordsOf = (l) => l.replace(/^\S+ \S+(?: OPEN)?(?: NOT KEPT by [^:]+)?: /, '');
/** two cards of one moment of which one begins the other: a text that stands twice */
const twice = (list) => { const t = answers(list).map(wordsOf).filter(Boolean); return t.some((a, i) => t.some((b, j) => i !== j && b.startsWith(a))); };

console.log('— ① THE SCENES, from the program\'s lines to the cards');
{
  const judged = (o = {}, scenes = Object.keys(SCENES)) => scenes.map((name) => {
    const lines = SCENES[name](), was = chat(); was.feed(plain(lines)); const c = run(lines, o), whole = was.cards(), grew = c.ops.filter((o) => o.grown).length;
    const open = c.seen.flat().filter((l) => / OPEN: /.test(l)).map((l) => l.replace(/^\S+ \S+ OPEN: /, '')), texts = whole.map((l) => l.replace(/^\S+ \S+: /, ''));
    const begins = open.every((t) => texts.some((w) => w.startsWith(t)) || (/^(?:cut in a|another id|a refusal)/.test(name) && words('first').join('').startsWith(t)));
    return { name, same: J(c.cards()) === J(whole), held: J(c.held()) === J(was.held()), grew: grew > 0 || name === 'one letter', begins, twice: c.seen.filter(twice).length, now: c.cards(), whole };
  }), good = (r) => r.same && r.held && r.grew && r.begins && !r.twice, rows = judged();
  ok(rows.length > 15 && rows.every(good), 'text, a tool, thinking, a Stop, a cut, a refusal, a compaction, line breaks alone, a helper beside it: each text grows from its beginning, and at the end the cards are the very ones of a chat without the switch, by name and by word, and each text of an answer has its record\'s name, its time, its turn\'s mark and all else', rows.filter((r) => !good(r)));
  const left = run(LEFT()), said = answers(left.cards()), kept = left.mm().messages.find((m) => m.notKept);
  ok(said.length === 4 && !left.seen.some(twice) && said[1] === `m:m0.1 assistant NOT KEPT by Claude Code: ${words('unkept').join('')}` && !!kept && kept.status === 'complete' && left.ops.filter((o) => o.op === 'edit' && o.fields.notKept).length === 1 && said[2].startsWith('m:m0.2 ') && said[3].endsWith(words('end').join('')), 'a text whose record never comes while the turn goes on: it stays, whole, and says who did not keep it', said);
  const ended = (word, o) => { const now = answers(run(DIED(word), o).cards()), c = run([...DIED(word), ...NEXT()], o); return { now, then: answers(c.cards()), twice: c.seen.some(twice) }; }, half = words('mid').join(''), next = `m:m5 assistant: ${words('next').join('')}`;
  const told = ended([result('error_during_execution')]), mute = ended([]);
  ok(J(told) === J({ now: [`m:m0 assistant: ${half}`], then: [`m:m0 assistant: ${half}`, next], twice: false }) && J(mute) === J({ now: [`m:m0 assistant OPEN: ${half}`], then: [`m:m0 assistant: ${half}`, next], twice: false }), 'a program that ends in the middle of a text, with a word of its turn\'s end or without: what it had written stays, also behind the next answer, and nothing is said of who kept it', { told, mute });
  const spoken = (MM) => answers(run(GIVEN(), { MM }).cards()), given = spoken(MessageManager);
  ok(given.length === 2 && given[0] === `m:m0 assistant NOT KEPT by Claude Code: ${words('tried').join('')}` && given[1].endsWith('could not be had'), 'an answer the program gives up for good, with a line of its own: what it had written stays, and says who did not keep it', given);
  // two texts of one answer that begin alike, each line of letters by itself; and one that the file brought a moment before
  const part = (at, from, t) => ({ type: '_letters', id: 'm0', at, from, text: t }), first = says('m0', { type: 'text', text: 'same one' }), alike = (MM) => { const c = chat({ MM }); c.feed([init(), part(0, 0, 'same '), first, part(1, 0, 'same ')]); return answers(c.cards()); }, both = alike(MessageManager);
  ok(both.length === 2 && both[0].endsWith(': same one') && both[1] === 'm:m0.1 assistant OPEN: same ', 'two texts of one answer that begin alike: the second grows as well', both);
  const hooked = answers(run(HOOKED()).cards()), away = chat(), over = chat(); away.feed([init(), part(0, 0, 'ab'), part(0, 9, 'x')]); over.feed([init(), part(0, 0, 'ab'), part(0, 0, 'abcd')]);
  ok(hooked.length === 2 && hooked[0] === `m:m0 assistant NOT KEPT by Claude Code: ${words('unkept').join('')}`, 'a text that was left out in front of a line that a Stop hook has the program write: no word of a cut, it stays and says so', hooked);
  ok(J(answers(away.cards())) === J(['m:m0 assistant OPEN: ab']) && J(answers(over.cards())) === J(['m:m0 assistant OPEN: abcd']), 'letters behind some that never came are not drawn, and some that come again are drawn once: the record, or the hub\'s next fence, has the whole', [away.cards(), over.cards()]);
  const src = read(MANAGER), LAST = cut(MANAGER, 'own = w && raw.message?.id === w.of ? w.card : null,', 'own = null,', 'the last card alone', src).MessageManager, STAYS = cut(MANAGER, 'if (givenUp(raw)) { if (w.over)', 'if (false) { if (w.over)', 'a cut one stays', src).MessageManager, MUTE = cut(MANAGER, 'card.notKept = this.harnessLabel; ', '', 'says nothing', src).MessageManager;
  const MARKED = cut(MANAGER, 'this._leftOut(emit, w.of !== rec.id);', 'this._leftOut(emit);', 'another id by its letters', src).MessageManager, STANDS = cut(MANAGER, "if (w.over || other) this._leftOut(emit, other && says.model !== '<synthetic>');", 'if (w.over) this._leftOut(emit);', 'another id by its record', src).MessageManager;
  const GOES = cut(MANAGER, " && says.model !== '<synthetic>'", '', 'given up for good', src).MessageManager, BEGUN = cut(MANAGER, "if (raw.type === 'system' && raw.subtype === 'init') { this._writing = null; this._finalizeStreaming(emit); return; }", '', 'the next turn tells of it', src).MessageManager, WAITS = cut(MANAGER, 'this._blocks.n > rec.at) return;', 'this._blocks.n >= rec.at) return;', 'a block too early', src).MessageManager, ANY = cut(MANAGER, 'if (w.over) this._leftOut(emit, true); return; }', 'this._leftOut(emit, true); return; }', 'whosever request', src).MessageManager;
  // a card of another kind has come below the open text when its record comes: the text is told by its message's name, not by its place
  const below = (MM) => { const c = chat({ MM }); c.feed([init(), part(0, 0, 'same '), sys('a_word_nobody_knows', { n: 1 }), first]); return answers(c.cards()); }, g = below(MessageManager), r = below(LAST);
  // the attempt is given up: its letters go AT ONCE, before the next attempt has a word; and while a text goes on, such a word is another request's
  const upTo = (lines, sub) => lines.slice(0, lines.findIndex((l) => l.subtype === sub) + 1), waits = (MM) => { const c = chat({ MM }); c.feed(upTo(wrapped(SCENES['cut in a block']()), 'api_retry')); return answers(c.cards()); }, s0 = waits(MessageManager), s = waits(STAYS);
  const other = (MM) => { const c = chat({ MM }); c.feed([init(), part(0, 0, 'same '), sys('api_retry', { attempt: 1 }), part(0, 5, 'one')]); return answers(c.cards()); }, o0 = other(MessageManager), o1 = other(ANY), m = answers(run(LEFT(), { MM: MUTE }).cards());
  ok(J(g) === J(['m:m0 assistant OPEN: same one']) && s0.length === 0 && J(o0) === J(['m:m0 assistant OPEN: same one']), 'a record finds the card of its message under a card that came meanwhile; what was given up goes at once; a retry while a text goes on leaves it', { g, s0, o0 });
  ok(r.length === 2 && s.length === 1 && s[0].includes('first0') && o1.length !== 1 && !m.some((l) => /NOT KEPT/.test(l)), 'RED (the last card alone is asked; a cut one stays; any request\'s retry takes the text away; one that was not kept says nothing)', { r, s, o1, m });
  const by = (name, MM) => answers(run(SCENES[name](), { MM }).cards()), a1 = by('another id, no word of it', MARKED), a2 = by('another id, thinking first', STANDS), a3 = spoken(GOES), a4 = ended([], { MM: BEGUN }).then, a5 = alike(WAITS);
  ok(/NOT KEPT/.test(a1[0]) && /NOT KEPT/.test(a2[0]) && a3.length === 1 && a4.length === 1 && a5.length === 1, 'RED (an answer that goes on under another id, told by its letters or by its record, leaves the first one; one given up for good goes; the next turn takes the half one of a program that ended; a text waits for its record because it begins like the one above it)', { a1, a2, a3, a4, a5 });

  // each of the scenes that is there for a rule, without that rule
  const MMof = (from, to, tag) => ({ MM: cut(MANAGER, from, to, tag, src).MessageManager }), CLof = (from, to, tag) => ({ CLM: cut(LETTERS, from, to, tag) }), one = (name, o) => judged(o, [name])[0];
  const NOCUT = MMof("  : raw.type === 'user' && raw.isSynthetic === true", '  : false && raw.isSynthetic === true', 'the line of a cut is not known'), z1 = one('cut in a second block, behind a text', NOCUT), z2 = one('cut in a second block, behind a thinking', NOCUT);
  const z3 = answers(run(HOOKED(), MMof('some((b) => CUT_SHORT.test(', 'some((b) => true || CUT_SHORT.test(', 'any line of the program\'s own')).cards()), z4 = one('line breaks alone', CLof('if (!/\\S/.test(b.text)) return; ', '', 'white space is a text')), z5 = one('a helper beside it', CLof('if (!e || msg.parent_tool_use_id) return;', 'if (!e) return;', 'a helper\'s pieces'));
  const z6 = one('cut in a block, a later turn', MMof('if (again && card.turnStart) {', 'if (false) {', 'the turn\'s mark goes with it')), z7 = one('text, tool, text', MMof('own.ts = this._currentTs || own.ts; ', '', 'the time of its first letter'));
  const refused = (MM) => { const c = chat({ MM }); c.feed(upTo(wrapped(SCENES['a refusal, another model']()), 'model_refusal_fallback')); return answers(c.cards()).length; }, f0 = refused(MessageManager), f1 = refused(MMof("raw.subtype === 'api_retry' || raw.subtype === 'model_refusal_fallback'", "raw.subtype === 'api_retry'", 'a refusal is no word').MM);
  ok([z1, z2].every((r) => !r.same && r.now.some((l) => /NOT KEPT/.test(l))) && z3.length === 1 && !z4.same && z4.now.some((l) => /NOT KEPT by Claude Code: \s*$/.test(l)) && !good(z5) && z6.same && !z6.held && z7.same && !z7.held && f0 === 0 && f1 === 1,
    'RED (a cut in a second block leaves its half; a Stop hook\'s line takes a text away; line breaks make an empty card that says it was not kept; a helper\'s pieces are drawn; the turn\'s mark goes with the attempt; a text has the time of its first letter; a refusal takes nothing back)', { z1: z1.now, z2: z2.now, z3, z4: z4.now, z5: z5.now, z6: [z6.same, z6.held], z7: [z7.same, z7.held], f0, f1 });

  // …and a message that is typed while the attempt is made anew entered a turn that runs: the mark waits for the program's own next card
  const typed = (id, t) => ({ type: 'user', _fromWebui: true, msgId: id, timestamp: at(), message: { role: 'user', content: [{ type: 'text', text: t }] } });
  const owed = (MM) => { const c = chat({ MM }), lines = wrapped(SCENES['cut in a block, a later turn']()), i = lines.findIndex((l) => l.subtype === 'api_retry') + 1; N.feedLive(c.s, { type: 'queue_changed', items: [] }); c.feed(lines.slice(0, i)); N.feedLive(c.s, typed('b1', 'and the lamp?')); c.feed(lines.slice(i)); const of = (p) => c.mm().messages.find(p); return { typed: [of((m) => m.role === 'user').turnStart === true, of((m) => m.role === 'user').midTurn === true], anew: of((m) => m.id.endsWith(':m:m1')).turnStart === true }; };
  const w0 = owed(MessageManager), w1 = owed(MMof("this._turnStartPending = 'owed';", 'this._turnStartPending = true;', 'owed to whoever comes').MM);
  ok(J(w0) === J({ typed: [false, true], anew: true }) && w1.typed[0] === true && w1.anew === false, 'a message typed while an attempt is made anew is marked as one that entered the running turn, and the text made anew as the turn\'s first. RED: the other way round', { w0, w1 });

  // ── what comes in the middle of a text ──
  const HALF = MMof("if (m === held || m.status !== 'streaming') return;", "if (m.status !== 'streaming') return;", 'closed by whatever comes').MM;
  const amid = (MM) => {
    const c = chat({ MM }), card = () => c.mm().messages.find((m) => m.id.endsWith(':m:m0')), seen = []; c.feed([sys('session_state_changed', { state: 'running' }), init(), part(0, 0, 'half ')]);
    for (const lay of [() => N.feedLive(c.s, typed('b1', 'and the lamp?')), () => N.feedPeerCard(c.s, { fromName: 'worker one', text: 'the pier is closed' }), () => c.feed([made('m7', 0)])]) { lay(); seen.push(card().status); }
    c.feed([part(0, 5, 'and half'), says('m0', { type: 'text', text: 'half and half' }), result()]);
    return { seen, ends: c.ops.filter((o) => o.op === 'edit' && o.id.endsWith(':m:m0') && o.fields.status === 'complete').length, order: c.cards().flatMap((l) => (/half and half/.test(l) ? ['the text'] : /the lamp/.test(l) ? ['typed'] : /the pier/.test(l) ? ['an agent\'s'] : [])).join() };
  };
  const mid = amid(MessageManager), shut = amid(HALF);
  ok(J(mid) === J({ seen: ['streaming', 'streaming', 'streaming'], ends: 1, order: 'the text,typed,an agent\'s' }) && shut.seen.includes('complete') && shut.ends > 1, 'a typed message, another agent\'s and a tool\'s result in the middle of a text: it goes on, ends once, and stands where its first letters came, what came meanwhile below it. RED: closed by each', { mid, shut });

  // ── the two searches, each by its own road ──
  const SHOP = scratchDir('claude-letters-search'), mute2 = { log() { }, warn() { }, error() { } }, SI = require('../' + INDEX), TS = require('../' + PAGES); let folders = 0;
  /** the hub's index over a folder of its own, its worker the product's: what the live door sends, and what is found */
  const index = async (Mod, play) => {
    const d = path.join(SHOP, `i${++folders}`); fs.mkdirSync(path.join(d, 'data'), { recursive: true }); fs.mkdirSync(path.join(d, 'home')); const x = Mod.create({ dataDir: path.join(d, 'data'), homeDir: path.join(d, 'home'), log: mute2, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 1 }); let n = 0;
    try { x.start(); return await play({ flush: async (c) => { n++; x.noteLive(c.s); return till(() => !x.stats().liveWalks && !x.stats().liveQueued && ((c.s._searchIx || {}).flushes || 0) >= n); }, finds: async (q) => (await x.search({ q })).hits.map((h) => h.uuid) }); } finally { await x.close({ final: true }); }
  };
  const overAll = (Mod) => index(Mod, async ({ flush, finds }) => { const c = run(SCENES['cut in a block']()), done = await flush(c); return { done, anew: await finds('second0'), taken: await finds('first0') }; });
  const LOOSE = M.load(INDEX, anchored(read(INDEX), "require('../search-model.js')", `require(${J(M.write(MODEL, anchored(read(MODEL), 'takenBack(msg) || ', '', 'a row of what was taken back'), 'index-finds'))})`, 'its rules'), 'index-finds');
  const bar = async (Mod) => {
    const lines = SCENES['cut in a block'](), c = run(lines), file = path.join(SHOP, `f${++folders}.jsonl`), ref = () => ({ backend: 'claude', sessionId: SID, cwd: '/w', memo: {} }); Object.assign(c.s, { backendSessionId: SID, host: null }); fs.writeFileSync(file, [user('go on'), ...lines.filter((l) => l.type === 'assistant')].map((l) => J({ ...l, sessionId: SID, cwd: '/w' }) + '\n').join(''));
    const T = Mod.createTranscriptService({ activeSessions: new Map([['s1', c.s]]), createSessionMessages: () => ({}), hosts: null }), ask = async (q) => (await T.searchPage(ref(), file, q, { prefix: 's1' })).hits.map((h) => h.id); return { anew: await ask('second0'), taken: await ask('first0') };
  };
  const OPEN = M.load(PAGES, anchored(read(PAGES), "require('./card-search-text.js')", `require(${J(M.write(WORDS, anchored(read(WORDS), "takenBack(msg) ? '' : ", '', 'the words of what was taken back'), 'bar-finds'))})`, 'its words', { count: 2 }), 'bar-finds');
  const [i0, i1, b0, b1] = [await overAll(SI), await overAll(LOOSE), await bar(TS), await bar(OPEN)];
  ok(J(i0) === J({ done: true, anew: ['m:m1'], taken: [] }) && J(b0) === J({ anew: ['s1:m:m1'], taken: [] }), 'what was taken back is found by neither search, the text made anew by both: the one over all conversations (the live door, the index) and the chat\'s own bar (the file and the hub\'s cards)', { i0, b0 });
  ok(i1.taken.length === 1 && b1.taken.length === 1, 'RED (the rule not asked where a card\'s words are made): each finds it', { i1, b1 });
  const midText = (MM) => index(SI, async ({ flush, finds }) => { const c = chat({ MM }); c.feed([sys('session_state_changed', { state: 'running' }), init(), part(0, 0, 'harbourwall holds ')]); N.feedLive(c.s, typed('b1', 'and the lamp?')); const done = [await flush(c)], early = await finds('harbourwall'); c.feed([part(0, 18, 'theboats'), says('m0', { type: 'text', text: 'harbourwall holds theboats' }), result()]); done.push(await flush(c)); return { done, early, whole: await finds('theboats') }; });
  const h0 = await midText(MessageManager), h1 = await midText(HALF);
  ok(J(h0) === J({ done: [true, true], early: [], whole: ['m:m0'] }) && h1.early.length === 1 && h1.whole.length === 0, 'a message typed in the middle of a text, and the index looks just then: it takes the text when it is whole. RED: the half stands for good', { h0, h1 });
}

console.log('— ② NOBODY COUNTS A PIECE');
{
  const rows = Object.entries({ ...SCENES, 'left out': LEFT }).map(([name, make]) => { const lines = make(), a = chat(), b = run(lines); a.feed(plain(lines)); const facts = (s) => J(Object.fromEntries(Object.entries(s).filter(([k, v]) => k !== '_normalizer' && ['string', 'number', 'boolean'].includes(typeof v) && !/At$|^_last.*At|Ms$/.test(k)))); return { name, did: J(a.did) === J(b.did), n: a.did.length, facts: facts(a.s) === facts(b.s), ring: a.s.buffer === b.s.buffer, a: a.did.filter((x, i) => x !== b.did[i]).slice(0, 3), b: b.did.filter((x, i) => x !== a.did[i]).slice(0, 3) }; });
  ok(rows.every((r) => r.did && r.n > 5 && r.facts && r.ring), 'what the hub\'s reader does for a turn (usage, money, the turn\'s state, the list of chats), what it keeps of the chat, and the ring: the same with the letters and without', rows.filter((r) => !(r.did && r.n > 5 && r.facts && r.ring)));
  let seed = 7; const lot = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 16) % n; };
  const cuts = Array.from({ length: 300 }, () => { const lines = Array.from({ length: 12 }, () => (lot(2) ? `${CL.HEAD}"id":"m","at":0,"from":0,"text":"ab"}` : ['{"type":"_fence","id":"x"}', '{"type":"assistant","n":1}', '{"type":"_lettered"}', 'x', ''][lot(5)]) + (lot(4) ? '\n' : '\r\n')), all = lines.join(''), kept = CL.createCut(); let got = ''; for (let i = 0; i < all.length;) { const n = 1 + lot(9) * lot(9); got += kept(all.slice(i, i + n)); i += n; } return got === lines.filter((l) => !l.startsWith(CL.HEAD)).join(''); });
  ok(cuts.every(Boolean), 'the ring over 300 streams, cut anywhere: every other line whole, none of letters', cuts.filter((x) => !x).length);
  const COUNTS = cut(STREAM, 'if (msg.type === CL.LINE) { feedLive(session, msg); continue; }', '', 'a line of letters is a record'), KEEPS = cut(STREAM, 'session.buffer + kept(output)', 'session.buffer + output', 'in the ring'), lines = SCENES['text, tool, text'](), a = chat(), b = run(lines, { SRM: COUNTS }), k = run(lines, { SRM: KEEPS }); a.feed(plain(lines));
  ok(J(a.did) !== J(b.did) && k.s.buffer.includes(CL.HEAD) && k.s.buffer.length > a.s.buffer.length, 'RED (a line of letters goes to the readers of records; it stands in the ring)', { more: b.did.length - a.did.length, ring: [a.s.buffer.length, k.s.buffer.length] });
}

console.log('— ③ THE REAL WRAPPER');
{
  const W = wrapperWorld('claude-letters'), { upTo, until, tree, start, SRC } = W, recs = (t) => t.split('\n').flatMap((l) => { try { return l.trim() ? [JSON.parse(l)] : []; } catch { return []; } });
  const all = (list) => list.filter((r) => r.type === '_letters' && typeof r.text === 'string');
  const life = async (root) => { const c = await start('cc', root); await c.turn(); c.ask({ write: 80 }); await until(() => recs(c.out()).some((r) => r.type === 'assistant'), 'the record'); const out = recs(c.out()), f = recs(W.text(c.buf)); await c.end(); const l = all(out), rec = out.findIndex((r) => r.type === 'assistant'); return { joined: l.map((r) => r.text).join(''), places: l.every((r, i) => r.from === l.slice(0, i).reduce((n, x) => n + x.text.length, 0)), n: l.length, behind: out.slice(rec).filter((r) => r.type === '_letters').length, raw: [...out, ...f].filter((r) => r.type === 'stream_event' || r.status === 'requesting').length, inFile: f.filter((r) => r.type === '_letters').length, record: f.filter((r) => r.type === 'assistant').length }; };
  const mid = async (root, knows = { letters: true }) => { const c = await start('cc', root); await c.turn(); c.ask({ write: 60, open: true }); await c.heard(60); c.send(knows.letters ? JSON.parse(SJ.fenceAsk('here')) : { type: 'webui_fence', id: 'here' }); await until(() => c.out().includes('"_fence"'), 'the fence'); await until(() => { const o = recs(c.out()); return o.findIndex((r) => r.type === '_fence') < o.length - 1; }, 'what comes behind it', knows.letters ? 3000 : 700).catch(() => { }); const o = recs(c.out()), after = o.slice(o.findIndex((r) => r.type === '_fence') + 1); await c.end(); const h = chat(); h.feed(after); return answers(h.cards()); };
  const [g, m, r1, r2] = await Promise.all([life(REPO), mid(REPO), life(tree({ [W.WR.cc]: anchored(SRC.cc, "if (msg.type === 'stream_event') { LETTERS?.event(msg); return; }", "if (msg.type === 'stream_event') LETTERS?.event(msg);", 'the pieces go on') })), mid(tree({ [W.WR.cc]: anchored(SRC.cc, 'const sofar = LETTERS?.soFar(); if (sofar) tell(sofar);', '', 'nothing behind the fence') }))]);
  const [old, r3] = await Promise.all([mid(REPO, {}), mid(tree({ [W.WR.cc]: anchored(SRC.cc, 'lettersHeard = letters === true;', '', 'to every hub') }), {})]);
  ok(g.joined === upTo(80) && g.places && g.n > 3 && g.n < 30 && !g.behind && !g.raw && !g.inFile && g.record === 1, 'eighty pieces in eight tenths of a second: some ten lines, each with its place, all of them in front of the record; none stands in the file, and no line of the program\'s own stream goes on', g);
  ok(m.length === 1 && m[0] === `m:msg_a1 assistant OPEN: ${upTo(60)}`, 'a hub that begins to listen in the middle has the text from its beginning', m);
  ok(r1.raw > 80 && r2.length === 0, 'RED (the pieces go on to the hub and into the file; nothing is said behind the fence)', { raw: r1.raw, r2 });
  ok(old.length === 0 && r3.length === 1, 'a hub whose fence says nothing of letters (an earlier one) gets none. RED: it does', { old, r3 });
  // the connect of a hub that restarts tears a line of letters: it is the end of no line of the file, and the file is read on as if it had not come. One of the program's own that is not in the file still stops the reading
  const [A, B] = ['{"type":"assistant","n":1}', '{"type":"user","n":2}'], fl = SJ.fenceLine('Z'), gap = (sj, live) => sj.fenceGap({ text: `${A}\n${B}\n${fl}\n`, drop: '' }, fl, live), torn = '"at":0,"from":40,"text":"torn"}\r\n', TORN = cut(JOURNAL, "if (m.miss !== undefined && L.length && !isRecord(L[0]) && (L.length < 2 || L[1][0] === '{')) {", 'if (false) {', 'a torn line of letters'), S0 = '{"type":"assistant","n":0}', window = (sj) => sj.fenceGap({ text: `${A}\n${B}\n${fl}\n`, drop: '' }, fl, `${torn}${S0}\r\n${B}\r\n`, `${S0}\n`), gw = window(SJ);
  const g1 = gap(SJ, `${torn}${B}\r\n`), g2 = gap(SJ, torn), g3 = gap(SJ, `${B.slice(9)}\r\n`), g4 = gap(SJ, `${torn}{"type":"assistant","n":7}\r\n`);
  ok(g1.lost === `${A}\n` && g2.lost === `${A}\n${B}\n` && g3.lost === `${A}\n${B.slice(0, 9)}` && !!g4.skipped && g1.torn === true && !g3.torn && gw.lost === `${A}\n` && gw.twice === 1 && gw.torn === true && !!window(TORN).skipped && !!gap(TORN, `${torn}${B}\r\n`).skipped, 'a line of letters torn by a restarting hub\'s connect: the file\'s lines are read on around it. RED: nothing is', { g1, g2, g3, g4, gw });
  // …torn inside a text that holds code its end begins with a brace; torn in its last letters its end is the end of nearly every line: lines further up are no place for it, nor is the last one the catch-up fed (on the real road that one is asked first)
  const X = '{"type":"assistant","n":"1"}', Y = '{"type":"control_request","n":{"k":2}}', ends2 = (sj) => sj.fenceGap({ text: `${X}\n${Y}\n${fl}\n`, drop: '' }, fl, '"}\r\n', '{"type":"assistant","n":"0"}\n'), brace = '{ return lamp; }"}\r\n', e1 = gap(SJ, `${brace}${B}\r\n`), e2 = ends2(SJ);
  const NOBRACE = cut(JOURNAL, '&& !isRecord(L[0]) &&', "&& L[0][0] !== '{' &&", 'told by its first letter'), OVER = cut(JOURNAL, 'while (q >= 0 && !(F[q] === LL[i] || (i === 0 && q === j - 1 && F[q].endsWith(LL[i])))) q--;', 'while (q >= 0 && !(i === 0 ? F[q].endsWith(LL[i]) : F[q] === LL[i])) q--;', 'looked for over lines'), e3 = gap(NOBRACE, `${brace}${B}\r\n`), e4 = ends2(OVER), e5 = ends2(cut(JOURNAL, '(t > 1 || L[0].length > FEW) && ', '', 'so short an end is asked for too'));
  ok(e1.lost === `${A}\n` && e1.torn === true && e2.lost === `${X}\n${Y}\n` && e2.torn === true && e2.twice === 0 && !!e3.skipped && !String(e4.lost).includes('control_request') && e5.twice === 1 && !e5.torn, 'an end that begins with a brace, and one of two letters: none of the file\'s lines is lost, and the end is fed to nobody. RED: the gap is given up; an ask between them is lost in silence; the end is taken for a line that came again', { e1, e2, e3, e4, e5 });

  // ── the real wrapper over a program played by hand (scripts/lib/claude-jump-link.mjs) ──
  const ST = stage('claude-letters-played'), here = { here: true }, as = (...lines) => lines.flat(9).map((l) => JSON.parse(J(l).replaceAll(SID, CONV))), formed = (r) => Object.values(r.f).every((v) => v === true), SWALLOW = "if (msg.type === 'stream_event') { LETTERS?.event(msg); return; }";
  /** what differs by the hour alone: times, numbers of processes, the scene's folder */
  const still = (t) => t.replace(/"(\w*(?:[tT]s|[aA]t|[pP]id|Start|Boot))":(?:"[^"]*"|-?\d+|true|false|null)/g, '"$1":0').replace(/\/s\d+(?=[/"\\])/g, '/s');
  const played = (lines, wrapper = ST.CW) => ST.scene(wrapper, async (S) => {
    const f = {}, side = () => { try { return JSON.parse(S.text('s.json')); } catch { return {}; } }; S.raw(said('b0')); f.goes = await S.has('in', 'b0'); f.says = await S.says(...as(lines)); f.side = await till(() => side().streaming === false && (side().facts?.tools || []).includes('Bash'));
    const mine = S.recs.slice(S.recs.findLastIndex((r) => r.subtype === 'init')); S.note = { file: still(S.text('s.buf')), side: still(J(side())), lines: mine.filter((r) => r.type === '_letters').length, before: S.recs.filter((r) => r.type === '_letters').length - mine.filter((r) => r.type === '_letters').length }; return f; }, here);
  const whole = [...turn(starts('m0'), thinks('m0', 0), text('m0', 1, words('one')), tool('m0', 2), ends(), made('m0', 2), asking(), starts('m1'), text('m1', 0, words('two')), ends(), result())], [with0, without, loud] = await Promise.all([played(whole), played(plain(whole)), played(whole, ST.red('pieces-go-on', [SWALLOW, SWALLOW.replace(' return;', '')]))]);
  ok([with0, without, loud].every(formed) && with0.note.file === without.note.file && with0.note.side === without.note.side && with0.note.file.includes('one0 ') && with0.note.lines > 1 && with0.note.before === 0 && without.note.lines === 0, 'a turn through the real wrapper with the pieces and without: its file is the same and so is its side file; the program\'s first word of the turn stands in front of every letter', { f: [with0.f, without.f], lines: with0.note.lines, before: with0.note.before, file: [with0.note.file.length, without.note.file.length], side: [with0.note.side, without.note.side] });
  ok(loud.note.file !== without.note.file, 'RED (the pieces go on to the readers behind): the file has them', [loud.note.file.length, without.note.file.length]);
  // a message that was handed to the running turn rides the request that is built behind the tool's result: the first letters of that answer say that it was read
  const rides = (wrapper) => ST.scene(wrapper, async (S) => {
    const f = {}, at0 = (p) => S.recs.findIndex(p), hand = (s) => at0((r) => r.type === 'input_handover' && r.state === s && r.msg_ids.includes('b1')); S.raw(said('b0')); f.goes = await S.has('in', 'b0');
    f.runs = await S.says(...as(turn(starts('m0'), tool('m0', 0)).slice(0, -1))); S.raw(said('b1', steer)); f.handed = await till(() => hand('handed') >= 0);
    // a helper's own tool and words, and the rest of the message whose first tool has ended by now: none of them has read it
    f.beside = await S.says(...as({ ...made('h0', 0), parent_tool_use_id: 'tu-h' }, { ...says('h1', { type: 'text', text: 'a helper speaks' }), parent_tool_use_id: 'tu-h' }, made('m0', 0), tool('m0', 1), ends())); const early = hand('landed') >= 0;
    f.writes = await S.says(...as(made('m0', 1), asking(), starts('m1'), pieces(0, 'text', words('answer')))); const landed = hand('landed'), letters = at0((r) => r.type === '_letters'), open = S.recs.slice();
    f.over = await S.says(...as(says('m1', { type: 'text', text: words('answer').join('') }), stops(0), ends(), result(), sys('session_state_changed', { state: 'idle' })));
    // …and on the page, while it is written: the hub's list over what it was told
    const c = chat(); for (const r of JSON.parse(J(open).replaceAll(CONV, SID))) { if (r.type === 'input_handover' && r.state === 'handed') N.feedLive(c.s, { type: 'user', _fromWebui: true, msgId: 'b1', timestamp: at(), message: { role: 'user', content: [{ type: 'text', text: 'the words of b1' }] } }); N.feedLive(c.s, r); }
    S.note = { early, order: landed >= 0 && landed < letters, times: S.recs.filter((r) => r.type === 'input_handover' && r.state === 'landed' && r.msg_ids.includes('b1')).length, page: c.cards().flatMap((l) => (/words of b1/.test(l) ? ['the message'] : /answer0/.test(l) ? ['its answer'] : [])).join() }; return f; }, here);
  const [ride0, ride1, ride2, ride3] = await Promise.all([rides(ST.CW), rides(ST.red('lands-at-the-record', ['if (id !== rodeBehind && handed.some(rides)) landRiders();', ''])), rides(ST.red('lands-by-a-helper', ['if (!msg.parent_tool_use_id && !msg.isSidechain) {', 'if (!msg.isSidechain) {'])), rides(ST.red('lands-by-the-rest', ['&& !(rodeBehind && msg.message?.id === rodeBehind) ', '']))]);
  ok([ride0, ride1, ride2, ride3].every(formed) && J(ride0.note) === J({ early: false, order: true, times: 1, page: 'the message,its answer' }), 'a message that was handed to the running turn is said to be read with the first letters of the answer that has it, once: the answer grows below it; a helper\'s words say nothing of it, nor does the rest of the message whose tool has just ended', { f: [ride0.f, ride1.f, ride2.f, ride3.f], note: ride0.note });
  ok(ride1.note.order === false && ride1.note.times === 1 && ride1.note.page === 'its answer,the message', 'RED (said with the first whole record alone): the answer grows above the message, which is called unread', ride1.note);
  ok(ride2.note.early === true && ride3.note.early === true, 'RED (a helper\'s record, or any record, is taken for the answer): the message is called read before the program has asked anything with it', [ride2.note, ride3.note]);
  // the program ends in the middle of a text: all its letters are said, and nothing of who kept it
  const dies = (wrapper) => ST.scene(wrapper, async (S) => { const f = {}; S.raw(said('b0')); f.goes = await S.has('in', 'b0'); S.writes(...as(turn(starts('m0'), pieces(0, 'text', words('mid'))).slice(0, -1))); f.first = await till(() => S.recs.some((r) => r.type === '_letters')); S.mark('drop.1'); f.over = await S.ended(); const l = S.recs.filter((r) => r.type === '_letters'); S.note = { all: l.map((r) => r.text || '').join(''), ends: l.filter((r) => r.end).length }; return f; }, here);
  const [d0, d1] = await Promise.all([dies(ST.CW), dies(ST.red('the-end-is-an-end', ["const rest = lineBufB.toString('utf8').trim();\n  LETTERS?.ended();", "const rest = lineBufB.toString('utf8').trim();\n  LETTERS?.event({ event: { type: 'message_stop' } });"]))]);
  ok([d0, d1].every(formed) && J(d0.note) === J({ all: words('mid').join(''), ends: 0 }) && d1.note.ends === 1, 'a program that ends in the middle of a text: every letter it wrote is said, and no word that the text was left out. RED: it is', [d0.note, d1.note]);
}

console.log('— ④ A LIST THAT IS MADE ANEW IN THE MIDDLE');
{
  const NONE = cut(NORM, 'session._normalizer?.lettersSoFar?.() || null', 'null', 'the text is not carried'), life = async (NM) => {
    const c = chat({ NM, MM: NM.createMessageManager('claude', 'x').constructor }), lines = wrapped(SCENES['text, tool, text']()), i = lines.findIndex((l) => l.type === 'assistant'), log = console.log; c.feed(lines.slice(0, i - 1)); const before = answers(c.cards()); console.log = stub; try { await NM.rebuildHistory(c.s, 's1', plain(lines.slice(0, i - 1)).filter((l) => l.type !== '_letters')); } finally { console.log = log; }
    const anew = answers(c.cards()); c.feed(lines.slice(i - 1)); return { before, anew, end: answers(c.cards()) }; };
  const g = await life(N), r = await life(NONE);
  ok(g.before.length === 1 && J(g.anew) === J(g.before) && g.end.length === 2 && g.end[0] === `m:m0 assistant: ${words('one').join('')}`, 'what was written so far is in the new list, under its name, and its record settles it there', g);
  ok(r.anew.length === 0 && r.end.length === 2, 'RED (it is not carried over): the new list shows nothing of it before the record', r);
  const AGAIN = cut(MANAGER, 'this._blocks.n > rec.at) return;', 'this._blocks.n > rec.at) void 0;', 'drawn again'), held = async (NM, MM) => { const c = chat({ NM, MM }), log = console.log; console.log = stub; try { await N.rebuildHistory(c.s, 's1', [init(), says('m0', { type: 'text', text: 'same one' })]); } finally { console.log = log; } if (MM) Object.setPrototypeOf(c.mm(), MM.prototype); c.feed([{ type: '_letters', id: 'm0', at: 0, from: 0, text: 'same ' }]); return answers(c.cards()); };
  const h = await held(N), r4 = await held(N, AGAIN.MessageManager), again = (MM) => { const c = chat({ MM }); c.feed([init(), says('m0', { type: 'text', text: 'same one' }), { type: '_letters', id: 'm0', at: 0, from: 0, text: 'same ' }]); return answers(c.cards()); }, h2 = again(MessageManager), r5 = again(AGAIN.MessageManager);
  ok(h.length === 1 && h[0] === 'm:m0 assistant: same one' && h2.length === 1 && r4.length === 2 && r5.length === 2, 'a text the file brought a moment before its letters, with the list or as a record of its own, is not drawn again. RED: a second card', { h, h2, r4, r5 });
}

console.log('— ⑤ THE SWITCH');
{
  const { ClaudeCodeAdapter } = require('../src/adapters/claude-code.js'), T = require('../src/harnesses/claude-transport.js'), A = new ClaudeCodeAdapter({ claudeCmd: 'claude', supportsLetters: true }), started = (o = {}, by = A) => by.buildSessionArgs({ cwd: '/w', mode: 'chat', replyLetters: true, ...o }), args = (o) => started(o).args, n = (a) => a.filter((x) => x === T.LETTERS_FLAG).length;
  const typed = args({ extraArgs: ['--', 'a typed text'] }), restart = T.claudeRestartArgs(args({ resumeId: SID }), SID);
  ok(n(args()) === 1 && n(args({ replyLetters: false })) === 0 && n(args({ replyLetters: undefined })) === 0 && n(args({ mode: 'terminal' })) === 0 && n(args({ extraArgs: [T.LETTERS_FLAG] })) === 1 && typed.indexOf(T.LETTERS_FLAG) < typed.indexOf('--') && n(typed) === 1, 'a chat that is asked for them has the switch once, in front of a typed text; a terminal has none', { args: args(), typed });
  const label = (o) => J(Object.entries(started({ settings: { entryLabel: 'vibespace' }, ...o }).env || {}).sort()), older = started({}, new ClaudeCodeAdapter({ claudeCmd: 'claude' }));
  ok(n(older.args) === 0 && older.args.length === args().length - 1, 'a program whose own help does not name the switch is started without it: it would open no chat at all', older.args);
  ok(label({}) === label({ replyLetters: false }), 'the name that a chat reports on its requests, and all else in its environment: the same with the switch and without', [label({}), label({ replyLetters: false })]);
  ok(!J(T.CHAT_TRANSPORT_ARGS).includes(T.LETTERS_FLAG), 'it is no flag of the transport\'s own list, which a paired computer is started with');
  ok(Array.isArray(restart) && n(restart) === 1, 'a restart inside the wrapper keeps it', restart);
  const line = /\n\s+replyLetters: (!third && \(\(\) => \{.*?\}\)\(\)),/.exec(read('src/ws-create.js')), asks = (data, serverSetting, third = false) => new Function('data', 'serverSetting', 'third', `return ${line ? line[1] : 'null'};`)(data, serverSetting, third), heard = [];
  ok(!!line && asks({}, (k) => { heard.push(k); return undefined; }) === true && asks({}, () => false) === false && asks({}, () => { throw new Error('unread'); }) === true && asks({ hostId: 'h1' }, () => true) === false && asks({}, () => true, true) === false && asks({}, (k) => k === 'agentd.localPipeSessions' || undefined) === false && J(heard) === '["agentd.localPipeSessions","chat.replyLetters"]', 'the hub asks for them at a start: the setting unset or on, a chat of this computer; never on a paired one, nor over this one\'s own agent, whose file nothing bounds, nor for the interactive form', { line: !!line, heard });
}
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 20, label: 'B-f955 ' })) ok(r.pass, r.name, r.detail);
report();
