#!/usr/bin/env node
// CLAUDE'S REPLY LETTER BY LETTER (row B-f955, unit two, 主开发 r18932 / r18936, lane card-door-in-chat; src/claude-letters.js). Claude Code said a text when its block was done; started with one switch it says each piece as well,
// and the chat's wrapper makes lines of letters of them. Here the REAL wrapper over a stand-in program, the REAL reader of the hub (src/server/stdout/claude-stream-json.js) and the REAL message list, over the orders of lines that
// were measured on the program (2.1.358); no agent program, no hub, nothing of anybody's.
//   ① THE SCENES, from the program's lines to the cards: text, tool, text · thinking between · a Stop in a text, in a tool's input · an attempt cut in a block (its card goes, whether the program says so or its answer just goes on
//      under another id) and behind one (it stays) · a compaction · a text the program leaves out of its record, or gives up for good (it stays and says so) · a program that ends in the middle · two texts of one answer that begin alike.
//      At each moment a card shows the beginning of its text, no text stands twice, and the cards at the end are those of a chat without the switch, by name and by word. RED each
//   ② NOBODY COUNTS A PIECE: what the hub's reader does and says for a turn is the same with the letters and without; the ring holds none, wherever a chunk is cut. RED: a line of letters is taken for a record
//   ③ THE REAL WRAPPER: the letters joined, in no file, all of them in front of the record; a hub that begins to listen in the middle has the text from its beginning, one that does not know such lines gets none; and a line of
//      them that the connect tore costs the hub's restart nothing. RED each
//   ④ A LIST THAT IS MADE ANEW in the middle goes on with the text. RED: it waits for the record. A text the file brought first is not drawn again. RED: a second card
//   ⑤ THE SWITCH: a chat of this computer, with the setting on; no terminal, no paired computer; in front of a text typed behind «--», once, and kept by a restart in the wrapper
// Run: node scripts/test-claude-letters.mjs
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { wrapperWorld, REPO } from './lib/wrapper-world.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), { ok, report } = checker({ whole: true }), M = mutantCopies('claude-letters', REPO);
const LETTERS = 'src/claude-letters.js', MANAGER = 'src/message-manager.js', WINDOW = 'src/message-window.js', JOURNAL = 'src/said-journal.js', STREAM = 'src/server/stdout/claude-stream-json.js', NORM = 'src/normalizers.js', WRAPPER = 'data/bin/chat-wrapper.js';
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
const SCENES = {
  'text, tool, text': () => turn(starts('m0'), text('m0', 0, words('one')), tool('m0', 1), ends(), made('m0', 1), asking(), starts('m1'), text('m1', 0, words('two')), ends(), result()),
  'thinking between': () => turn(starts('m0'), thinks('m0', 0), text('m0', 1, words('between')), thinks('m0', 2), tool('m0', 3), ends(), made('m0', 3), asking(), starts('m1'), text('m1', 0, words('end')), ends(), result()),
  'a Stop in a text': () => turn(starts('m0'), text('m0', 0, words('half')), ends(), user('[Request interrupted by user]'), result('error_during_execution')),
  'a Stop in a tool\'s input': () => turn(starts('m0'), text('m0', 0, words('whole')), pieces(1, 'tool_use', ['{"file']), ends(), user('[Request interrupted by user]'), result('error_during_execution')),
  'cut in a block': () => turn(starts('m0'), pieces(0, 'text', words('first')), stops(0), ends(), sys('api_retry', { attempt: 1, max_retries: 10, retry_delay_ms: 540, error: 'unknown' }), asking(), starts('m1'), text('m1', 0, words('second')), ends(), result()),
  'another id, no word of it': () => turn(starts('m0'), pieces(0, 'text', words('first')), stops(0), ends(), asking(), starts('m1'), text('m1', 0, words('second')), ends(), result()),
  'another id, thinking first': () => turn(starts('m0'), pieces(0, 'text', words('first')), stops(0), ends(), asking(), starts('m1'), thinks('m1', 0), text('m1', 1, words('second')), ends(), result()),
  'cut behind a block': () => turn(starts('m0'), text('m0', 0, words('first')), ends(), { ...user('Your response above was cut off mid-stream. Resume directly.'), isSynthetic: true }, asking(), starts('m1'), text('m1', 0, words('second')), ends(), result()),
  'a compaction': () => turn(starts('m0'), text('m0', 0, words('one')), ends(), result(), sys('status', { status: 'compacting' }), sys('status', { status: null, compact_result: 'success' }), init(), sys('compact_boundary', { compact_metadata: { trigger: 'manual', pre_tokens: 30 } }), asking(), starts('m2'), text('m2', 0, words('end')), ends(), result()),
};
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
  return c;
}
const run = (lines, o = {}) => { const c = chat(o); const seen = []; for (const l of wrapped(lines, o)) { c.feed([l]); seen.push(c.cards()); } c.seen = seen; return c; };
const answers = (list) => list.filter((l) => /^m:\S+ assistant/.test(l)), wordsOf = (l) => l.replace(/^\S+ \S+(?: OPEN)?(?: NOT KEPT by [^:]+)?: /, '');
/** two cards of one moment of which one begins the other: a text that stands twice */
const twice = (list) => { const t = answers(list).map(wordsOf).filter(Boolean); return t.some((a, i) => t.some((b, j) => i !== j && b.startsWith(a))); };

console.log('— ① THE SCENES, from the program\'s lines to the cards');
{
  const rows = Object.entries(SCENES).map(([name, make]) => {
    const lines = make(), was = chat(); was.feed(plain(lines)); const c = run(lines), whole = was.cards(), grew = c.ops.filter((o) => o.grown).length;
    const open = c.seen.flat().filter((l) => / OPEN: /.test(l)).map((l) => l.replace(/^\S+ \S+ OPEN: /, '')), texts = whole.map((l) => l.replace(/^\S+ \S+: /, ''));
    const begins = open.every((t) => texts.some((w) => w.startsWith(t)) || (/^(?:cut in a block|another id)/.test(name) && words('first').join('').startsWith(t)));
    return { name, same: J(c.cards()) === J(whole), grew, begins, twice: c.seen.filter(twice).length, now: c.cards(), whole };
  });
  ok(rows.every((r) => r.same && r.grew > 0 && r.begins && !r.twice), 'text, a tool, thinking, a Stop, a cut, a compaction: each text grows from its beginning, and at the end the cards are the very ones of a chat without the switch, by name and by word', rows.filter((r) => !(r.same && r.grew > 0 && r.begins && !r.twice)));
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
  const sought = (q, from = MessageManager) => { const out = [], c = run(SCENES['cut in a block']()); for (const _ of from.matchRows(c.mm(), q, out)); return out.length; }, FINDS = cut(WINDOW, "if (w.messages[i].rewound === 'superseded') continue;", '', 'a card that was taken back is found');
  ok(sought('second0') === 1 && sought('first0') === 0 && sought('first0', FINDS.MessageWindow || FINDS) === 1, 'the search finds no card that was taken back. RED: it does', [sought('second0'), sought('first0')]);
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
  const mid = async (root, knows = { letters: true }) => { const c = await start('cc', root); await c.turn(); c.ask({ write: 60, open: true }); await c.heard(60); c.send({ type: 'webui_fence', id: 'here', ...knows }); await until(() => c.out().includes('"_fence"'), 'the fence'); await until(() => { const o = recs(c.out()); return o.findIndex((r) => r.type === '_fence') < o.length - 1; }, 'what comes behind it', knows.letters ? 3000 : 700).catch(() => { }); const o = recs(c.out()), after = o.slice(o.findIndex((r) => r.type === '_fence') + 1); await c.end(); const h = chat(); h.feed(after); return answers(h.cards()); };
  const [g, m, r1, r2] = await Promise.all([life(REPO), mid(REPO), life(tree({ [W.WR.cc]: anchored(SRC.cc, "if (msg.type === 'stream_event') { LETTERS?.event(msg); return; }", "if (msg.type === 'stream_event') LETTERS?.event(msg);", 'the pieces go on') })), mid(tree({ [W.WR.cc]: anchored(SRC.cc, 'const sofar = LETTERS?.soFar(); if (sofar) tell(sofar);', '', 'nothing behind the fence') }))]);
  const [old, r3] = await Promise.all([mid(REPO, {}), mid(tree({ [W.WR.cc]: anchored(SRC.cc, 'lettersHeard = letters === true;', '', 'to every hub') }), {})]);
  ok(g.joined === upTo(80) && g.places && g.n > 3 && g.n < 30 && !g.behind && !g.raw && !g.inFile && g.record === 1, 'eighty pieces in eight tenths of a second: some ten lines, each with its place, all of them in front of the record; none stands in the file, and no line of the program\'s own stream goes on', g);
  ok(m.length === 1 && m[0] === `m:msg_a1 assistant OPEN: ${upTo(60)}`, 'a hub that begins to listen in the middle has the text from its beginning', m);
  ok(r1.raw > 80 && r2.length === 0, 'RED (the pieces go on to the hub and into the file; nothing is said behind the fence)', { raw: r1.raw, r2 });
  ok(old.length === 0 && r3.length === 1, 'a hub whose fence says nothing of letters (an earlier one) gets none. RED: it does', { old, r3 });
  // the connect of a hub that restarts tears a line of letters: it is the end of no line of the file, and the file is read on as if it had not come. One of the program's own that is not in the file still stops the reading
  const [A, B] = ['{"type":"assistant","n":1}', '{"type":"user","n":2}'], fl = SJ.fenceLine('Z'), gap = (sj, live) => sj.fenceGap({ text: `${A}\n${B}\n${fl}\n`, drop: '' }, fl, live), torn = '"at":0,"from":40,"text":"torn"}\r\n', TORN = cut(JOURNAL, "if (m.miss !== undefined && L.length && L[0][0] !== '{' && (L.length < 2 || L[1][0] === '{')) {", 'if (false) {', 'a torn line of letters'), S0 = '{"type":"assistant","n":0}', window = (sj) => sj.fenceGap({ text: `${A}\n${B}\n${fl}\n`, drop: '' }, fl, `${torn}${S0}\r\n${B}\r\n`, `${S0}\n`), gw = window(SJ);
  const g1 = gap(SJ, `${torn}${B}\r\n`), g2 = gap(SJ, torn), g3 = gap(SJ, `${B.slice(9)}\r\n`), g4 = gap(SJ, `${torn}{"type":"assistant","n":7}\r\n`);
  ok(g1.lost === `${A}\n` && g2.lost === `${A}\n${B}\n` && g3.lost === `${A}\n${B.slice(0, 9)}` && !!g4.skipped && g1.torn === true && !g3.torn && gw.lost === `${A}\n` && gw.twice === 1 && gw.torn === true && !!window(TORN).skipped && !!gap(TORN, `${torn}${B}\r\n`).skipped, 'a line of letters torn by a restarting hub\'s connect: the file\'s lines are read on around it. RED: nothing is', { g1, g2, g3, g4, gw });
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
  const { ClaudeCodeAdapter } = require('../src/adapters/claude-code.js'), T = require('../src/harnesses/claude-transport.js'), A = new ClaudeCodeAdapter({ claudeCmd: 'claude' }), args = (o = {}) => A.buildSessionArgs({ cwd: '/w', mode: 'chat', replyLetters: true, ...o }).args, n = (a) => a.filter((x) => x === CL.LETTERS_FLAG).length;
  const typed = args({ extraArgs: ['--', 'a typed text'] }), restart = T.claudeRestartArgs(args({ resumeId: SID }), SID);
  ok(n(args()) === 1 && n(args({ replyLetters: false })) === 0 && n(args({ replyLetters: undefined })) === 0 && n(args({ mode: 'terminal' })) === 0 && n(args({ extraArgs: [CL.LETTERS_FLAG] })) === 1 && typed.indexOf(CL.LETTERS_FLAG) < typed.indexOf('--') && n(typed) === 1, 'a chat that is asked for them has the switch once, in front of a typed text; a terminal has none', { args: args(), typed });
  ok(!J(T.CHAT_TRANSPORT_ARGS).includes(CL.LETTERS_FLAG), 'it is no flag of the transport\'s own list, which a paired computer is started with');
  ok(Array.isArray(restart) && n(restart) === 1, 'a restart inside the wrapper keeps it', restart);
  const line = /\n\s+replyLetters: (!third && \(\(\) => \{.*?\}\)\(\)),/.exec(read('src/ws-create.js')), asks = (data, serverSetting, third = false) => new Function('data', 'serverSetting', 'third', `return ${line ? line[1] : 'null'};`)(data, serverSetting, third), heard = [];
  ok(!!line && asks({}, (k) => { heard.push(k); return undefined; }) === true && asks({}, () => false) === false && asks({}, () => { throw new Error('unread'); }) === true && asks({ hostId: 'h1' }, () => true) === false && asks({}, () => true, true) === false && J(heard) === '["chat.replyLetters"]', 'the hub asks for them at a start: the setting unset or on, a chat of this computer; never on a paired one, nor for the interactive form', { line: !!line, heard });
}
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 6, label: 'B-f955 ' })) ok(r.pass, r.name, r.detail);
report();
