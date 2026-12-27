#!/usr/bin/env node
// A REWIND MADE IN CLAUDE CODE's OWN TERMINAL, READ FROM THE FILE (row B-1c52, 主开发 r18337, r18339, r18344, r18371, r18375, r18411) — in-process, over what the program itself wrote. No row of the file says that it was
// rewound: the rows say it by what they hang on, and a row of zeros behind them proves it (src/rewind-cut.js Chain). THE SCENES (scripts/fixtures/claude-cli/2.1.358-terminal-rewinds.json) were played
// on the real program offline: ten, each three messages and their answers and then its own end, and eight with a beginning of their own (a chat opened in a terminal; one killed while a call ran and resumed; three whose start a hook answers with words, as each one VibeSpace begins; r18371, r18385, r18411); the words and the ids in them are made up.
//   §1 WHAT EACH SCENE SAYS: the message taken back, the row it hung on, the first row written after the press. An unanswered message, a resume and the two summaries say nothing
//   §2 THE LIST: struck and said as a rewind of VibeSpace's own is, card for card, read at once and in steps; without the row of zeros nothing is a rewind, so two programs that write one conversation are none
//   §3 THE OLDER PAGES, at every two edges about the rewind: the range's cards, and the page the hub drew by itself with the file's marks laid on it, are the list's
//   §4 A LIST THAT BEGINS IN THE MIDDLE, and a page of older lines: what it was never fed was taken back too, and it says so; a view that is read here is told where it begins
//   §5 TWO READERS OF ONE RULE, over made files: the one that is told every row, and the one that reads a file by lines, answer the same, and what was made
//   §6 A WINDOW's OWN LIST that was answered between the first row and the zeros: what it counted keeps its place
//   §7 TWO PROGRAMS WROTE INTO THE STRETCH: nothing is struck and nothing is said, in the whole list, in one that begins in the middle, on every page and by lines; and the one case that no row tells from one program's.
//     And what looks like it in a conversation of one: that is struck. A page whose look at the file came too late says no rewind by its own rows
//   §8 THE WORDS: of the files a line of such a rewind says nothing, one of VibeSpace's own that they stand; in the list, on a page, and in the window's own language
//   §9 WHAT IT COSTS: no chain where no row of zeros stands; a conversation of one program twice as long costs about twice as much, by either reader
// REDS: each cure taken out of a copy by a string-exact edit.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), J = (x) => JSON.stringify(x);
const DIR = scratchDir('terminal-rewind'), M = mutantCopies('terminal-rewind', REPO);
const { Chain, chainRow } = require(path.join(REPO, 'src/rewind-cut.js'));
const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
const N = require(path.join(REPO, 'src/normalizers.js'));
const PASS = require(path.join(REPO, 'src/history-pass.js'));
const FOLDS = require(path.join(REPO, 'src/transcript-folds.js'));
const CL = require(path.join(REPO, 'src/server/card-lines.js'));
const VL = require(path.join(REPO, 'src/view-list.js'));
const CX = require(path.join(REPO, 'src/adapters/codex.js')), pool = CX.transcriptPool();

const F = JSON.parse(read('scripts/fixtures/claude-cli/2.1.358-terminal-rewinds.json')), SCENES = [...Object.keys(F.scenes), 'chat', 'chattyped', 'queued', 'killed', 'hooks', 'hooksresume', 'day'];
/** a scene's records as a reader hands them on: each with its line */
const lined = (recs, at = 0) => recs.map((r, i) => PASS.withLine(JSON.parse(J(r)), at + i));
const NO_LEAF = '00000000-0000-0000-0000-000000000000', isZeros = (r) => r.type === 'last-prompt' && r.explicit === true && r.leafUuid === NO_LEAF;
/** ROWS BY HAND, each [what, the line it hangs on (null: on nothing), its turn]: u a message, a an answer, c a call, r the result of the call it hangs on, s a command's row, m a row of the program's own, e and o an
 *  /exit and its output, b and p a shell line and its output, z the zeros, w a rewind of VibeSpace's own (of the message at that line) */
const written = (rows) => rows.map(([what, on = null, turn = 0], k) => {
  if (what === 'z') return { type: 'last-prompt', leafUuid: NO_LEAF, explicit: true, sessionId: 's' };
  const uuid = (l) => `6eed0000-0000-4000-8000-${String(l).padStart(12, '0')}`; if (what === 'w') return { type: 'last-prompt', cutUuid: uuid(on), leafUuid: uuid(rows[on][1]), explicit: true, rewound: true, sessionId: 's' };
  const user = (content, x = {}) => ({ type: 'user', message: { role: 'user', content }, ...x }), says = (b) => ({ type: 'assistant', message: { id: `msg_by_hand_${k}`, role: 'assistant', content: [b] } });
  const row = { u: () => user(`words ${k}`, { origin: { kind: 'human' } }), a: () => says({ type: 'text', text: `answer ${k}` }), c: () => says({ type: 'tool_use', id: `toolu_by_hand_${k}`, name: 'Bash', input: { command: 'ls' } }), r: () => user([{ type: 'tool_result', tool_use_id: `toolu_by_hand_${on}`, content: 'a' }]),
    s: () => ({ type: 'system', subtype: 'local_command', content: '<command-name>/context</command-name>' }), m: () => user('<local-command-caveat>words of the program</local-command-caveat>', { isMeta: true }), e: () => user('<command-name>/exit</command-name>'), o: () => user('<local-command-stdout>Bye</local-command-stdout>'), b: () => user('<bash-input>ls</bash-input>'), p: () => user('<bash-stdout>a</bash-stdout><bash-stderr></bash-stderr>') }[what]();
  return { parentUuid: on === null ? null : uuid(on), isSidechain: false, ...row, ...(turn ? { turnPosition: { promptIndex: turn, turnIndex: turn } } : {}), uuid: uuid(k), timestamp: new Date(Date.UTC(2026, 11, 27, 9) + k * 1000).toISOString() };
});
/** TWO PROGRAMS, W and T, on one conversation (主开发 r18375), both begun at line 1; what each file is, and its rows */
const BOTH = {
  one: ['T takes its own message back, W had written before it', [['u'], ['a', 0], ['u', 1], ['a', 2], ['u', 1], ['a', 4], ['u', 1], ['z'], ['a', 6]]],
  deeper: ['T takes back its second message, W had written between its two', [['u'], ['a', 0], ['u', 1], ['a', 2], ['u', 1], ['a', 4], ['u', 3], ['a', 6], ['u', 5], ['a', 8], ['u', 5], ['z'], ['a', 10]]],
  exit: ['T is ended with /exit, no answer behind it, then W takes a message back', [['u'], ['a', 0], ['u', 1], ['a', 2], ['u', 3], ['a', 4], ['m', 1], ['e', 6], ['o', 7], ['u', 3], ['z'], ['a', 9]]],
  waits: ['T types while W waits for its answer, and takes that back', [['u'], ['a', 0], ['u', 1], ['u', 1], ['a', 3], ['u', 1], ['z'], ['a', 5]]],
  late: ['of W only the answer stands in the part that T takes back', [['u'], ['a', 0], ['u', 1], ['u', 1], ['a', 3], ['u', 4], ['a', 2], ['a', 5], ['u', 4], ['z'], ['a', 8]]],
  nothing: ['T, resumed, goes back to the very first message', [['u'], ['a', 0], ['u', 1], ['a', 2], ['u', 1], ['a', 4], ['u'], ['z'], ['a', 6]]],
  then: ['T went back to the very first message, then W takes one of its own back', [['u'], ['a', 0], ['u', 1], ['a', 2], ['u', 1], ['a', 4], ['u', 5], ['a', 6], ['u'], ['z'], ['a', 8], ['u', 5], ['z'], ['a', 11]]],
  turn: ['T goes back to the very first message, W had gone on from its last row', [['u', null, 1], ['a', 0], ['u', 1, 2], ['a', 2], ['u', 1, 1], ['z'], ['a', 4]]],
  byhand: ['the message behind the kept row hangs on another one', [['u'], ['a', 0], ['s', 1], ['u', 2], ['a', 3], ['u', 1], ['z'], ['a', 5]]],
  race: ['T goes back to the very first message, and W writes before the zeros of it', [['u'], ['a', 0], ['u', 1], ['a', 2], ['u'], ['u', 1], ['z'], ['a', 5]]],
  again: ['a second row of zeros stands right behind the first', [['u'], ['a', 0], ['u', 1], ['a', 2], ['u'], ['s', 4], ['u', 5], ['u', 5], ['z'], ['z']]],
  after: ['T takes back its newest message, W had written before that one', [['u'], ['a', 0], ['u', 1], ['a', 2], ['u', 1], ['a', 4], ['u', 5], ['a', 6], ['u', 5], ['z'], ['a', 8]]],
  straight: ['W wrote straight behind the row of T that goes', [['u'], ['a', 0], ['u', 1], ['a', 2], ['u', 3], ['a', 4], ['u', 1], ['z'], ['a', 6]]],
};
/** ONE PROGRAM, and rows that could be taken for two's (主开发 r18411) */
const LIKE_TWO = {
  shellfirst: ['the first entry is a shell line, which says no turn, behind a hook\'s row; back to it, and a message', [['s'], ['b', 0], ['p', 1, 1], ['a', 2], ['u', 3, 2], ['a', 4], ['u', 0, 1], ['z'], ['a', 6], ['u', 8, 2], ['a', 9]]],
  above: ['a command stands above the first message; that one is taken back before its answer came', [['e'], ['o', 0], ['u', 1, 1], ['u', 1, 1], ['z'], ['a', 3], ['u', 5, 2], ['a', 6], ['u', 7, 3], ['a', 8]]],
};
const HAND = Object.fromEntries([...Object.entries({ ...BOTH, ...LIKE_TWO }).map(([n, [, rows]]) => [n, written(rows)]),
  ['held', written([['u'], ['a', 0], ['u', 1], ['a', 2], ['w', 2], ['u', 3], ['u', 3], ['z'], ['a', 6]])]]);   // a terminal that still holds what a rewind of VibeSpace's own took back types behind it, and takes that back
const scene = (name) => HAND[name] || F.whole[name] || [...F.head, ...F.scenes[name]];
/** WHAT WAS DONE, by line: [the message taken back, the row before it (null: none), the first row written after the press] */
const DONE = {
  terminal: [[30, 28, 40]], twice: [[35, 33, 40], [40, 33, 51]], esc: [[40, 38, 42]], command: [[30, 28, 39]], shell: [[30, 28, 40]], resume: [[30, 28, 41]], first: [[4, null, 40]],
  control: [], sumfrom: [], sumto: [], chat: [[0, null, 37]], chattyped: [[25, 23, 37]], queued: [], killed: [[30, 28, 46]], hooks: [[7, 5, 51]], hooksresume: [[7, 5, 52]], day: [[97, 95, 103]],
  one: [], deeper: [], exit: [], waits: [], late: [], nothing: [], then: [], turn: [], byhand: [], race: [], again: [[6, 5, 7]], after: [[6, 5, 8]], straight: [[2, 1, 6]], shellfirst: [[1, 0, 6]], above: [[2, 1, 3]],
};
const REWOUND = SCENES.filter((n) => DONE[n].length);

/** the cuts of the rule itself over some records, by line */
const cutsBy = (C, recs, tail = false) => {
  const c = new C(), at = new Map(), out = [], line = (u) => (u === null ? null : at.get(u) ?? 'above');
  recs.forEach((r, i) => { if (r.uuid) at.set(r.uuid, i); const cut = c.read(r, { tail }); if (cut) out.push([line(cut.target), line(cut.kept), line(cut.row)]); });
  return out;
};
const listOf = (recs, { MM = MessageManager, at = 0, tail = false, below = false } = {}) => { const mm = new MM('rw'); if (tail) mm.recordsFromStart = false; if (below) mm.belowStart = true; mm.convertHistory(lined(recs, at)); return mm.messages; };
/** the list's own code over a copy of the rule with one string of it edited */
const withRule = (from, to, name, tag) => { const rule = M.write('src/rewind-cut.js', anchored(read('src/rewind-cut.js'), from, to, name), tag, { esm: false }); return M.load('src/message-manager.js', anchored(read('src/message-manager.js'), "REWIND_FILES_PREFIX } = require('./rewind-cut.js');", `REWIND_FILES_PREFIX } = require(${J(rule)});`, `${name}: the list`), `${tag}-list`).MessageManager; };
const textOf = (m) => (m.content || []).map((b) => b.text || '').join('');
const isNotice = (m) => m.noticeKind === 'rewound';
/** the conversation's own cards: the note about fields this release does not know is each reader's own */
const own = (cards) => cards.filter((m) => m.noticeKind !== 'unknown-fields');
/** a card as a person sees it, its own name with it but for a rewind's line (named by its row; what it says of the files: §8) */
const seen = (m) => J([isNotice(m) ? 'the line' : m.id, m.role, m.status, m.turnIndex, m.rewound || null, isNotice(m) ? textOf(m).replace(' (files unchanged)', '') : textOf(m)]);
const whole = (m) => J([m.id, m.srcLine ?? null, m.role, m.status, m.turnIndex, m.rewound || null, textOf(m)]);
const marks = (m) => J([m.id, m.srcLine ?? null, m.rewound || null]);
const firstOdd = (a, b) => { const i = a.findIndex((x, k) => x !== b[k]); return i < 0 && a.length === b.length ? null : [a[i < 0 ? b.length : i] ?? null, b[i < 0 ? a.length : i] ?? null, a.length, b.length]; };

try {
  console.log('§1 WHAT EACH SCENE SAYS');
  for (const n of SCENES) { const got = cutsBy(Chain, scene(n)); ok(J(got) === J(DONE[n]), `${n}: ${DONE[n].length ? DONE[n].map(([t, k, r]) => `line ${t} is taken back, line ${r} hangs on ${k === null ? (n === 'chat' ? 'nothing at all' : 'the last row, and is the first message again') : `line ${k}`}`).join('; ') : 'nothing is taken back'}`, got); }
  {
    const zeros = SCENES.map((n) => scene(n).filter(isZeros).length), forks = SCENES.filter((n) => { let tip = null, f = 0; for (const r of scene(n)) { const c = chainRow(r); if (!c) continue; if (c.parent && tip && c.parent !== tip && !c.answer) f++; tip = c.uuid; } return f > 0; });
    ok(J(zeros) === J([1, 2, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1]) && J(forks) === J(['terminal', 'twice', 'esc', 'command', 'shell', 'resume', 'chattyped', 'killed', 'hooks', 'hooksresume', 'day']), 'a premise: each rewind has its row of zeros and nothing else has one; a row that is no call\'s result hangs on another than the last one in eleven scenes, by a rewind each time (a resume gives a call that was cut off its result), and in none of the six others', { zeros, forks });
    const count = scene('chat').filter((r) => r.type === 'user').map((r) => `${r.turnPosition.promptIndex}/${r.turnPosition.turnIndex}`).join(' ');
    ok(count === '0/1 0/2 0/3 1/4 2/5 1/1', 'a premise: a chat counts no typed message, so the first one typed behind it says 1 with nothing taken back; its turns are counted on, and only a rewind to the very first one makes that count 1 again', count);
    // the day before its last press: a resume, a compaction, calls made side by side
    const c = new Chain(), day = scene('day').slice(0, DONE.day[0][2]), cuts = day.map((r) => c.read(r)).filter(Boolean).length, has = (t) => day.filter((r) => r.subtype === t || (r.attachment && r.attachment.type === t)).length;
    ok(!cuts && !c.marks.length && has('compact_boundary') === 1 && has('hook_success') === 2, 'a day of one program, with a resume, a compaction, calls made side by side and the words of a hook at each message: nothing of it is struck, and no row of it is the mark of a second program', { cuts, marks: c.marks });
  }

  console.log('§2 THE LIST');
  /** the same conversation with a rewind of VibeSpace's own, told by its row, at the same place: no row says what it hangs on */
  const ours = (n) => {
    const recs = scene(n).map((r) => { const { parentUuid, ...rest } = r; return rest; }), uuid = (l) => (l === null ? null : recs[l].uuid), rows = new Map(DONE[n].map(([t, k, r]) => [r, { type: 'last-prompt', explicit: true, rewound: true, cutUuid: uuid(t), leafUuid: uuid(k) }]));
    return recs.flatMap((r, i) => (isZeros(r) ? [] : rows.has(i) ? [rows.get(i), r] : [r]));
  };
  const LISTS = new Map([...SCENES, ...Object.keys(HAND)].map((n) => [n, listOf(scene(n))]));
  for (const n of SCENES) {
    const list = LISTS.get(n), want = listOf(ours(n)), odd = firstOdd(list.map(seen), want.map(seen)), notes = list.filter(isNotice), struck = list.filter((m) => m.rewound).length;
    ok(odd === null && notes.length === DONE[n].length && (struck > 0) === (DONE[n].length > 0), DONE[n].length ? `${n}: ${struck} cards are struck and ${notes.length} line${notes.length > 1 ? 's say' : ' says'} so, card for card as a rewind of VibeSpace's own` : `${n}: nothing is struck, no line`, { odd, notes: notes.map(textOf) });
    ok(DONE[n].every(([t, , r], i) => { const at = list.indexOf(notes[i]); return notes[i].srcLine === r && at > 0 && at < list.length - 1 && list.slice(0, at).every((m) => !(m.srcLine >= r)) && list.slice(at + 1).every((m) => !(m.srcLine < r)) && list.filter((m) => m.srcLine >= t && m.srcLine < r && !isNotice(m)).every((m) => m.rewound === 'rollback'); }), `${n}: the line stands right before the first row written after the press`, notes.map((m) => [list.indexOf(m), m.srcLine]));
  }
  {
    const slow = []; for (const n of SCENES) { const mm = new MessageManager('rw'); await mm.convertHistoryAsync(lined(scene(n)), {}); const odd = firstOdd(LISTS.get(n).map(whole), mm.messages.map(whole)); if (odd) slow.push([n, odd]); }
    ok(!slow.length, 'read in steps, every scene draws the same list', slow);
    const bare = Object.fromEntries(REWOUND.map((n) => [n, listOf(scene(n).filter((r) => !isZeros(r))).filter(isNotice).length]));
    ok(Object.values(bare).every((x) => x === 0), 'without the row of zeros nothing is a rewind, whatever its rows hang on', bare);
    // a terminal opened on a conversation that its window still runs: each of the two programs goes on from the row it knew last
    let n = 0; const row = (parent, o) => ({ parentUuid: parent, isSidechain: false, uuid: `2222${String(++n).padStart(4, '0')}-0000-4000-8000-0000000000${10 + n}`, timestamp: new Date(Date.UTC(2026, 11, 27, 7, 0, n)).toISOString(), ...o });
    const ask = (p, t) => row(p.uuid, { type: 'user', message: { role: 'user', content: t }, origin: { kind: 'human' } }), says = (p, t) => row(p.uuid, { type: 'assistant', message: { id: `msg_two_${n}`, role: 'assistant', content: [{ type: 'text', text: t }] } });
    const a1 = ask({ uuid: null }, 'begin'), a2 = says(a1, 'begun'), b1 = ask(a2, 'said in the window'), b2 = says(b1, 'answered there'), c1 = ask(a2, 'said in the terminal'), c2 = says(c1, 'answered in it'), d1 = ask(b2, 'the window again'), d2 = says(d1, 'and its answer'), two = [{ type: 'last-prompt', explicit: true, leafUuid: NO_LEAF }, a1, a2, b1, b2, c1, c2, d1, d2];   // (a row of zeros above them all: with none the list keeps no chain)
    const kept = listOf(two), quick = listOf(two, { MM: withRule('if (r.answer) this.wait = null;', 'if (r.answer && this.wait) return this._proven();', 'the parent alone taken for a rewind', 'parent-alone') });
    ok(kept.length === 8 && !kept.some((m) => m.rewound || isNotice(m)), 'two programs that write one conversation: no message of either is struck', kept.map(marks));
    ok(quick.some((m) => m.rewound && textOf(m) === 'said in the window'), 'RED (the parent alone taken for a rewind): a message nobody took back is struck', quick.map(marks));
    const both = (n) => { const recs = scene(n), [t, k, r] = DONE[n][0]; return listOf([...recs.slice(0, r), { type: 'last-prompt', explicit: true, rewound: true, cutUuid: recs[t].uuid, leafUuid: k === null ? null : recs[k].uuid }, ...recs.slice(r)]); };
    const told = Object.fromEntries(REWOUND.filter((n) => n !== 'twice').map((n) => { const l = both(n); return [n, [l.filter(isNotice).length, l.filter((m) => m.rewound).length === LISTS.get(n).filter((m) => m.rewound).length]]; }));
    ok(Object.values(told).every(([lines, same]) => lines === 1 && same), 'a rewind of our own, whose next row hangs on the older row too, is struck once and said once', told);
    // …and as the program itself wrote it: one row at our press, the next message on the older row, and no zeros
    const mine = listOf(F.whole.own), took = mine.filter((m) => m.rewound && !isNotice(m)).map((m) => m.srcLine);
    ok(!F.whole.own.some(isZeros) && mine.filter(isNotice).length === 1 && Math.min(...took) === 18 && Math.max(...took) < 24 && !mine.some((m) => m.srcLine > 24 && m.rewound && !isNotice(m)), 'a rewind of our own as the program writes it: struck once, said once', mine.map(marks));
    const OLD = withRule("parent === null ? r.subtype !== 'compact_boundary' : turn", 'parent !== null && turn', 'a row that hangs on nothing passed over', 'no-root');
    ok(!listOf(scene('chat'), { MM: OLD }).some((m) => m.rewound || isNotice(m)), 'RED (a row that hangs on nothing passed over): back to the very first message behind a resume, both parts stand');
    // a compaction begins with a row on nothing too: the zeros of a later press are not its proof
    const s1 = scene('control'), end = s1.length, u = (k) => `3333000${k}-0000-4000-8000-000000000001`, packed = [...s1, { type: 'system', subtype: 'compact_boundary', parentUuid: null, isSidechain: false, content: 'Conversation compacted', uuid: u(1), timestamp: '2026-12-27T12:00:01.000Z' }, { type: 'user', isCompactSummary: true, parentUuid: u(1), isSidechain: false, message: { role: 'user', content: 'What was said.' }, uuid: u(2), timestamp: '2026-12-27T12:00:02.000Z' },
      { type: 'system', subtype: 'local_command', content: '<command-name>/context</command-name>', parentUuid: u(2), isSidechain: false, uuid: u(3), timestamp: '2026-12-27T12:00:03.000Z' }, { type: 'last-prompt', explicit: true, leafUuid: NO_LEAF }], ANY = withRule("r.subtype !== 'compact_boundary'", 'true', 'a compaction taken for a beginning', 'boundary-begins');
    ok(!listOf(packed).some((m) => m.rewound) && listOf(packed, { MM: ANY }).some((m) => m.rewound && m.srcLine < end), 'a compaction is no beginning (RED: taken for one, all that stands above it is struck by the zeros of a press behind it)');
    const NOCHAIN = M.load('src/message-manager.js', anchored(read('src/message-manager.js'), '    this._readChain(raw, emit);\n', '', 'the chain not read'), 'no-chain').MessageManager;
    const was = REWOUND.map((n) => listOf(scene(n), { MM: NOCHAIN }).filter((m) => m.rewound || isNotice(m)).length);
    ok(was.every((x) => x === 0), 'RED (the chain not read, as it was): both parts of every rewound conversation stand, and no line says so', was);
  }

  console.log('§3 THE OLDER PAGES');
  const entries = (recs) => { let at = 0; return recs.map((r, i) => { const start = at; at += Buffer.byteLength(J(r)) + 1; return { line: i, start, rec: JSON.parse(J(r)) }; }); };
  const EDGES = (n) => { if (HAND[n]) return Array.from({ length: scene(n).length + 1 }, (_, i) => i); const end = scene(n).length, [a, b, c, d = end] = n === 'day' ? [31, 63, 93] : /^hooks/.test(n) ? [8, 18, 48, 66] : F.whole[n] ? [18, 25, 31] : [30, 36, 39]; return [...new Set([0, a, b, ...Array.from({ length: d - c + 1 }, (_, i) => c + i), end])]; };
  const pagesOf = (P, n, every) => {
    const E = entries(scene(n)), pass = P.createPass({ backend: 'claude', prefix: 'rw', every }).feed(E).finish(), list = LISTS.get(n), edges = EDGES(n), odd = [];
    let pages = 0;
    for (const a of edges) for (const b of edges) if (a < b) {
      pages++;
      const o = firstOdd(own(list).filter((m) => m.srcLine >= a && m.srcLine < b).map(whole), own(P.rangeAt(pass, (l) => E[l] || null, a, b).messages).map(whole)); if (o) odd.push([a, b, o]);
    }
    return { pages, odd };
  };
  for (const n of REWOUND) { const near = pagesOf(PASS, n, 1), far = pagesOf(PASS, n, 1e9); ok(near.pages > 30 && !near.odd.length && !far.odd.length, `${n}: ${near.pages} pages between the edges about the rewind, begun at the nearest checkpoint and at the file's first line, hold the list's own cards`, { near: near.odd.slice(0, 2), far: far.odd.slice(0, 2) }); }
  {
    const HP = read('src/history-pass.js'), LATE = M.load('src/history-pass.js', anchored(HP, 'if (w && w.by !== null && w.by >= b) {', 'if (false) {', 'the proof below the page not looked at'), 'no-late-line'), TWO = M.load('src/history-pass.js', anchored(HP, "!before.has(id) && !(mm.messageIndex.get(id).noticeKind === 'rewound' && mm.messageIndex.get(id).srcLine < a)", '!before.has(id)', 'the line on the page of its proof'), 'line-twice');
    ok(pagesOf(LATE, 'resume', 1).odd.length > 0, 'RED (the proof below a page not looked at): a page that ends between the first row and the zeros has no line of the rewind');
    ok(pagesOf(TWO, 'resume', 1).odd.length > 0, 'RED (the line on the page that holds the proof as well): it stands on two pages');
  }
  /** the one line a page the hub drew by itself does not begin at: the whole list draws no card there of its own (a message taken into the running turn is written twice and drawn once; of two answers with nothing between
   *  them the later one is written into the card of the first), so a page that begins behind the first of the two has a card the list has not, with a rewind or without one */
  const ONE_CARD = { queued: 35, late: 7 };
  const fileOf = (name, recs) => { const fp = path.join(DIR, `${name}.jsonl`); fs.writeFileSync(fp, recs.map(J).join('\n') + '\n'); return fp; };
  /** a page the hub drew by itself, its lines alone, and what the file says of it laid on */
  const ownPages = async (L, n) => {
    const recs = scene(n), fp = fileOf(n, recs), list = LISTS.get(n), odd = []; let pages = 0;
    for (const [a, b] of EDGES(n).flatMap((x, i, all) => [[x, all[i + 1]], [x, recs.length], [0, x], [HAND[n] ? 4 : 30, x]]).filter(([a, b]) => a < b && a !== ONE_CARD[n])) {
      const drawn = own(listOf(recs.slice(a, b), { at: a, below: a > 0 })); if (!drawn.length) continue;   // a page of lines that draw nothing is asked of nobody
      const back = await L.takenBack({ fp, backend: 'claude', from: a, to: b, cards: drawn }, { waitMs: 60000 });
      pages++;
      const o = back.said || firstOdd(own(list).filter((m) => m.srcLine >= a && m.srcLine < b).map(marks), back.cards.map(marks)); if (o) { odd.push([a, b, o]); continue; }
      // each line in its own words: how many of the page's cards went, and whether the message taken back is one of them
      const notes = back.cards.filter(isNotice), took = notes.map((m) => m.content[0].rewindData.taken), says = notes.map((m) => { const at = DONE[n].find(([, , r]) => r === m.srcLine)[0], none = !m.content[0].rewindData.taken; return m.content[0].rewindData.files === 'unknown' && !/files/.test(textOf(m)) && (none ? /is not in this view$/ : at >= a ? /^Rewound to before your message/ : /^Rewound to a message before this view/).test(textOf(m)); });
      if (says.includes(false) || took.reduce((x, y) => x + y, 0) !== (notes.length ? back.cards.filter((m) => m.rewound && !isNotice(m) && m.srcLine < notes[notes.length - 1].srcLine).length : 0)) odd.push([a, b, ['the words', notes.map(textOf)]]);
    }
    return { pages, odd };
  };
  for (const n of SCENES) { const { pages, odd } = await ownPages(CL, n); ok(pages > 20 && !odd.length, `${n}: ${pages} pages the hub drew by itself wear the list's marks, and its line stands where the list has it`, odd.slice(0, 3)); }
  {
    const BEHIND = M.load('src/server/card-lines.js', anchored(read('src/server/card-lines.js'), '(r.behind ? m.srcLine >= r.line : m.srcLine > r.line)', 'm.srcLine > r.line', 'the first row above its line'), 'first-row-above');
    ok((await ownPages(BEHIND, 'terminal')).odd.some(([, , o]) => Array.isArray(o) && o[0] !== 'the words'), 'RED (the line laid behind the cards of its row, as where the row is one of our own): the first message after the press stands above it');
  }

  console.log('§4 A LIST THAT BEGINS IN THE MIDDLE');
  {
    // from right behind the message that was taken back, up to right before the first row: the list was fed neither that message nor the row before it
    const cut = (n) => { const [t, , r] = DONE[n][0]; const recs = scene(n), out = []; for (let from = t + 1; from < r; from++) for (const by of [{ tail: true }, { below: true }]) out.push([from, own(listOf(recs.slice(from), { at: from, ...by }))]); return out; };
    for (const n of ['terminal', 'command', 'shell', 'resume', 'first', 'chat', 'chattyped', 'killed']) {
      const r = DONE[n][0][2], bad = cut(n).filter(([, l]) => { const above = l.filter((m) => m.srcLine < r), notes = l.filter(isNotice); return !(above.length ? above.every((m) => m.rewound === 'rollback') && notes.length === 1 && /before this view/.test(textOf(notes[0])) && l.indexOf(notes[0]) === above.length : !notes.length) || l.some((m) => m.srcLine >= r && m.rewound); });
      ok(!bad.length, `${n}: begun at any line of the part that was taken back, the list strikes all of it and says that more went above; so does a page of older lines by itself`, bad.slice(0, 2).map(([f, l]) => [f, l.map(marks)]));
    }
    // where a row stands above the first message, the new one hangs on that, says that it is of the first turn, and the list was fed neither: nothing in view says that no other turn is what goes (NAMED; its older pages, read by the file, strike it)
    const begun = (n, from) => [{ tail: true }, { below: true }].filter((by) => own(listOf(scene(n).slice(from), { at: from, ...by })).some((m) => m.rewound || isNotice(m))).length, hooks = ['hooks', 'hooksresume'].map((n) => { const [, k, r] = DONE[n][0]; return [k, ...Array.from({ length: r - k }, (_, i) => k + i).filter((from) => begun(n, from))]; });
    ok(hooks.every(([k, ...shown]) => J(shown) === J([k])), 'back to the very first message of a conversation a hook\'s words begin: a list that begins at the row it hung on shows the rewind, one that begins any later shows none (a named limit)', hooks);
    const l2 = own(listOf(scene('twice').slice(36), { at: 36, tail: true })), w2 = l2.filter(isNotice);
    ok(w2.length === 2 && /before this view/.test(textOf(w2[0])) && /^Rewound to before your message/.test(textOf(w2[1])) && l2.filter((m) => m.srcLine < 51 && !isNotice(m)).every((m) => m.rewound) && l2.filter((m) => m.srcLine >= 51).every((m) => !m.rewound || isNotice(m)), 'rewound twice to a row above the list: the second takes back what came since the first, and says that', { notes: w2.map(textOf), marks: l2.map(marks) });
    const bare = REWOUND.filter((n) => listOf(scene(n).slice(36).filter((r) => !isZeros(r)), { at: 36, tail: true }).some((m) => m.srcLine < DONE[n][0][2] && m.rewound));
    ok(!bare.length, 'without the row of zeros a parent above the list says nothing', bare);
    const MM2 = withRule('const from = this.above && !this._taken(0) ? null : -1;', 'const from = -1;', 'the part above not thought of', 'part-above');
    const half = own(listOf(scene('first').slice(31), { at: 31, tail: true, MM: MM2 })).filter((m) => m.srcLine < 40);
    ok(half.some((m) => m.rewound) && half.some((m) => !m.rewound), 'RED (a list taken for the whole conversation): back to the very first message, what stands above the first one in view is not struck', half.map(marks));
    // a live window of a paired machine is never told that its records reach the file's start; where the first row says that they do, the message taken back is in view, and the line says so
    const said = (n, x) => J(listOf(scene(n), { tail: true, ...x }).filter(isNotice).map(textOf)), begins = REWOUND.filter((n) => said(n) !== J(LISTS.get(n).filter(isNotice).map(textOf)) || firstOdd(listOf(scene(n), { tail: true }).map(marks), LISTS.get(n).map(marks)));
    ok(!begins.length, 'a list that may begin in the middle and holds the conversation\'s first row strikes and says what the whole one does', begins);
    ok(/before this view/.test(said('chat', { MM: withRule('if (!at) this.above = tail && !(r.first && r.parent === null);', 'if (!at) this.above = tail;', 'the first row not asked', 'first-row') })), 'RED (the first row not asked whether it is one): the message taken back stands in view, and the line says that it went before it');
    // a rewind of our own to a message above the list: its row says it, and the zeros of the program behind it say the same once more
    const recs = scene('terminal'), [t, k, r] = DONE.terminal[0], both = [...recs.slice(36, r), { type: 'last-prompt', explicit: true, rewound: true, cutUuid: recs[t].uuid, leafUuid: recs[k].uuid }, ...recs.slice(r)];
    const once = listOf(both, { at: 36, tail: true }).filter(isNotice), DEAF = M.load('src/message-manager.js', anchored(read('src/message-manager.js'), 'this._chain.cut({ targetUuid, leafUuid, tail: this._isTail() });', 'this._chain.cut({ targetUuid, leafUuid });', 'the chain not told of a cut above'), 'cut-above-untold').MessageManager;
    ok(once.length === 1 && /before this view/.test(textOf(once[0])), 'a rewind of our own to a message above the list is said once', once.map(textOf));
    ok(listOf(both, { at: 36, tail: true, MM: DEAF }).filter(isNotice).length === 2, 'RED (the chain not told of a cut that began above): it is said twice');
    // …and who reads a history too long to be read whole says so to its converter
    const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
    const shown = async (fromStart) => (await createTranscriptService({ activeSessions: new Map(), hosts: null, createSessionMessages: () => ({ fromStart, raw: () => lined(recs.slice(36), 36) }) }).page({ backend: 'claude', sessionId: `5eed0000-0000-4000-8000-${fromStart ? '1' : '2'}00000000001`, cwd: DIR })).messages;
    const part = await shown(false), all = await shown(true), above = (l) => own(l).filter((m) => m.srcLine < r && !isNotice(m));
    ok(above(part).length > 0 && above(part).every((m) => m.rewound) && !above(all).some((m) => m.rewound), 'a page of a history whose reader does not reach its start strikes what stands above the press', { part: part.map(marks) });
    ok(/if \(sm\.fromStart === false\) mm\.recordsFromStart = false;[^\n]*\n\s*const viewStamp/.test(read('src/ws-handler.js')) && (read('src/transcript-service.js').match(/if \(sm\.fromStart === false\) mm\.recordsFromStart = false;/g) || []).length === 2, 'and so do the two other readers of a View History window');
  }

  console.log('§5 TWO READERS OF ONE RULE');
  {
    /** A MADE CONVERSATION as the program writes one → { recs, done: the rewinds, by line, refused: those that struck nothing, for a second program wrote into the stretch }: turns with calls made side by side,
     *  commands, compactions, rewinds of ours and of the terminal, and now and then the words of another program */
    const make = (seed) => {
      let s = seed >>> 0, n = 0, count = 0, tip = null, stands = [], floor = 0, marks = [], gone = [], refused = 0, lone = -1;   // stands: the messages that stand; floor: from here on every line does; gone: the lines taken back, [from, to); marks: the lines of the other program that hang on an older row; lone: its message on nothing, no answer behind it yet
      const rnd = (k) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) % k; }, recs = [], done = [];
      const id = () => `5eed${String(seed).padStart(4, '0')}-0000-4000-8000-${String(1000 + ++n).padStart(12, '0')}`, ts = () => new Date(Date.UTC(2026, 11, 27, 6) + recs.length * 1000).toISOString();
      const put = (o, parent = tip) => { const r = { parentUuid: parent, isSidechain: false, ...o, uuid: id(), timestamp: ts() }; recs.push(r); tip = r.uuid; return recs.length - 1; };
      const said = (t) => [t, t, t, [{ type: 'text', text: t }], [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AA' } }, { type: 'text', text: t }], [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: 'AA' } }], [{ text: t, type: 'text' }]][rnd(7)];   // (one is a document without a word)
      const msg = (t, x = {}) => put({ type: 'user', message: { role: 'user', content: said(t) }, origin: { kind: 'human' }, turnPosition: { promptIndex: ++count, turnIndex: count }, ...x });
      const say = (o) => { const parent = tip, i = msg(o); stands.push({ i, parent, count }); return i; };
      const answer = () => {
        const mid = `msg_${n}`; put({ type: 'assistant', message: { id: mid, role: 'assistant', content: [{ type: 'text', text: `words ${n}` }] } });
        const calls = rnd(4); const asked = Array.from({ length: calls }, (_, k) => [`toolu_${n}_${k}`, put({ type: 'assistant', message: { id: mid, role: 'assistant', content: [{ type: 'tool_use', id: `toolu_${n}_${k}`, name: 'Bash', input: { command: 'ls' } }] } })]).map(([t, i]) => [t, recs[i].uuid]);
        for (const [t, parent] of asked) put({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: t, content: 'a' }] } }, parent);   // calls made side by side: each result hangs on its own call
        if (calls) put({ type: 'assistant', message: { id: `${mid}b`, role: 'assistant', content: [{ type: 'text', text: 'done' }] } });
        if (rnd(2)) put({ type: 'system', subtype: 'turn_duration', durationMs: 1 });
      };
      const between = () => { for (let i = rnd(3); i > 0; i--) put({ type: 'attachment', attachment: { type: 'made', content: 'x' } }); };   // rows of the program's between the first one and the zeros
      const zeros = () => recs.push({ type: 'last-prompt', leafUuid: NO_LEAF, explicit: true, sessionId: 's' });
      const helper = () => recs.push({ parentUuid: null, isSidechain: true, type: 'user', message: { role: 'user', content: 'a helper is asked' }, uuid: id(), timestamp: ts() });
      const hooked = seed % 3 === 0; if (hooked) for (const type of ['hook_success', 'hook_additional_context']) put({ type: 'attachment', attachment: { type, hookName: 'SessionStart', hookEvent: 'SessionStart', content: ['words of the hook'] } });   // in every third one a hook's rows stand above the first message, so that one is taken back like any other
      say('begin'); answer();
      for (let k = 0; k < 14; k++) {
        const what = rnd(10), to = stands[rnd(stands.length)];
        if (what < 4 || !to) { say(`ask ${k}`); if (rnd(8)) answer(); if (!rnd(4)) helper(); continue; }
        if (what === 4) { put({ type: 'system', subtype: 'local_command', content: '<command-name>/context</command-name>' }); put({ type: 'system', subtype: 'local_command', content: '<local-command-stdout>words</local-command-stdout>' }); continue; }
        if (what === 5) {   // a compaction; now and then it writes a stretch a second time
          const end = recs.length, from = Math.max(floor, end - rnd(9)); put({ type: 'system', subtype: 'compact_boundary', compactMetadata: { trigger: 'manual' } }, null); put({ type: 'user', isCompactSummary: true, message: { role: 'user', content: 'what was said' } });
          let on = tip;   // (the first row of the second writing hangs on the summary)
          if (rnd(2)) for (const r of recs.slice(from, end).filter((x) => x.uuid && !x.isSidechain)) { recs.push(on ? { ...r, parentUuid: on } : { ...r }); if (on) for (const x of stands) if (recs[x.i].uuid === r.uuid) x.parent = on; on = null; tip = r.uuid; }
          floor = recs.length; continue;
        }
        const first = to === stands[0] && !hooked, kept = to.parent;
        const place = (u) => { const all = recs.map((r, i) => i).filter((i) => recs[i].uuid === u), stand = all.filter((i) => !gone.some(([a, b]) => i >= a && i < b)); return (stand.length ? stand : all).pop(); };
        /** the press: `from` = the row that was kept, `apart` = it goes back to the first message in the program that wrote it, with another program's words behind that one's last row */
        const drop = (row, from = kept, apart = false) => {
          const after = from === null ? -1 : place(from), beside = from !== null && lone > after; lone = -1;
          if (apart || beside || marks.some((m) => m > after)) { refused++; marks.push(row); } else { done.push([to.i, from, row]); gone.push([after + 1, row]); }
          stands = stands.filter((x) => x.i < to.i); floor = row;
        };
        const other = () => {   // two programs on one conversation: what the other writes hangs on an older row, or on nothing, and nobody took a word back
          if (rnd(4)) return false;
          const p = stands[rnd(stands.length)].parent, how = rnd(3);   // a message, a message with its answer, or the answer alone, to something said before
          if (how < 2) put({ type: 'user', message: { role: 'user', content: 'said in another program' }, turnPosition: { promptIndex: 1, turnIndex: 2 } }, p);
          if (p !== null) marks.push(recs.length - (how < 2 ? 1 : 0)); else if (!how) lone = recs.length - 1;
          if (how > 0) put({ type: 'assistant', message: { id: `msg_other_${n}`, role: 'assistant', content: [{ type: 'text', text: 'answered in another program' }] } }, how < 2 ? tip : p);
          return true;
        };
        if (what === 6) {   // a rewind of ours: its row says it, now and then twice, the next row hangs on the older one, and the zeros may stand behind that; now and then the program takes the rewind back at once
          const row = { type: 'last-prompt', rewound: true, explicit: true, cutUuid: recs[to.i].uuid, leafUuid: kept, sessionId: 's' }, how = rnd(5); recs.push(row);
          if (!how) { recs.push({ type: 'last-prompt', explicit: true, leafUuid: recs[to.i].uuid, sessionId: 's' }); continue; }
          if (how === 1) recs.push({ ...row });
          stands = stands.filter((x) => x.i < to.i); marks = marks.filter((m) => m < to.i); gone.push([to.i, recs.length]); floor = recs.length; if (kept !== null) tip = kept; count = to.count - 1; say(`ours ${k}`); if (rnd(2)) zeros(); answer(); continue;
        }
        const mine = tip, beside = other();
        if (first) count = 0;
        const anew = first ? rnd(3) : 0; if (first) tip = anew ? null : mine;   // back to the very first message: the new row hangs on that program's own last one, or, behind a resume, on nothing
        if (anew === 2) { drop(put({ type: 'system', subtype: 'local_command', content: '<command-name>/context</command-name>' }), null); zeros(); say(`after a command at the beginning ${k}`); answer(); continue; }
        if (first) { const i = msg(`first again ${k}`), parent = recs[i].parentUuid; drop(i, null, !anew && beside); stands.push({ i, parent, count }); between(); zeros(); answer(); continue; }
        tip = kept; count = to.count - 1;
        if (what === 7 && rnd(2)) { const parent = tip, i = put({ type: 'user', message: { role: 'user', content: '<bash-input>ls</bash-input>' } }); drop(i); stands.push({ i, parent, count: count + 1 }); put({ type: 'user', message: { role: 'user', content: '<bash-stdout>words</bash-stdout><bash-stderr></bash-stderr>' } }); zeros(); say(`after a shell line ${k}`); answer(); continue; }
        if (what === 7) { const i = put({ type: 'system', subtype: 'local_command', content: '<command-name>/context</command-name>' }); drop(i); put({ type: 'user', isMeta: true, message: { role: 'user', content: 'words of the command' } }); zeros(); say(`after a command ${k}`); answer(); continue; }
        const parent = tip, i = msg(`again ${k}`); drop(i); stands.push({ i, parent, count }); between(); zeros(); if (rnd(6)) answer();
      }
      return { recs, refused, done: done.map(([t, kept, r]) => [recs[t].uuid, kept, recs[r].uuid]) };
    };
    /** what the list of a conversation cut off its chain, by ids */
    const byList = (recs, MM = MessageManager) => { const mm = new MM('rw'), out = [], take = mm._takeBack; mm._takeBack = function (cut, ...x) { out.push([cut.target, cut.kept, cut.row]); return take.call(this, cut, ...x); }; mm.convertHistory(lined(recs)); return out; };
    const byLines = (FO, name, recs) => FO.create().cuts(fileOf(name, recs)).filter((r) => r.behind).map((r) => [r.cutUuid, r.leafUuid, r.behind, r.line]);
    const asIs = { list: [], lines: [] };   // what the two readers as they are answer, read once: a red changes one of the two
    const SEEDS = [...Array.from({ length: 60 }, (_, i) => i + 1), 110];   // (the 110th: a rewind of ours over what a compaction wrote twice, and one of the terminal's behind it)
    const run = (FO, MM, seeds = SEEDS) => {
      const bad = []; let cuts = 0, over = 0;
      for (const seed of seeds) {
        const { recs, done, refused } = make(seed), list = MM ? byList(recs, MM) : (asIs.list[seed] ||= byList(recs)), asked = () => byLines(FO, `made-${seed}`, recs), lines = FO === FOLDS ? (asIs.lines[seed] ||= asked()) : asked(); cuts += done.length; over += refused;
        const place = lines.every(([, , row, l]) => recs[l].uuid === row);
        if (J(list) !== J(done) || J(lines.map((x) => x.slice(0, 3))) !== J(done) || !place) bad.push({ seed, done: done.length, list: firstOdd(done.map(J), list.map(J)), lines: firstOdd(done.map(J), lines.map((x) => J(x.slice(0, 3)))), place });
      }
      return { bad, cuts, refused: over };
    };
    const good = run(FOLDS);
    ok(good.cuts > 120 && good.refused > 80 && !good.bad.length, `sixty-one made conversations with ${good.cuts + good.refused} rewinds in the terminal, ${good.refused} of them over a mark of another program: the reader that is told every row and the one that reads by lines both strike the other ${good.cuts}, as the file's own maker reckoned (what the other program wrote in a straight line leaves no mark and goes with them, the named limit)`, good.bad.slice(0, 3));
    const scenes = SCENES.filter((n) => { const recs = scene(n), uuid = (l) => (l === null ? null : recs[l].uuid); return J(byLines(FOLDS, `s-${n}`, recs)) !== J(DONE[n].map(([t, k, r]) => [uuid(t), uuid(k), uuid(r), r])); });
    ok(!scenes.length, 'and in the scenes the program wrote: the message taken back, the row it hung on, the first row behind the press', scenes);
    const FT = read('src/transcript-folds.js'), TWICE = M.load('src/transcript-folds.js', anchored(FT, 'if (g) { k = g[1] - 1; continue; } const r = at(k);', 'const r = at(k);', 'what an earlier rewind took read again'), 'gone-read'), UNREAD = M.load('src/transcript-folds.js', anchored(FT, 'if (r && (r.answer || (last && r.uuid))) break; }', 'if (r) break; }', 'one row above the proof'), 'one-row');
    const reds = [run(TWICE).bad.length, run(UNREAD).bad.length];
    const FIRSTCOPY = M.load('src/transcript-folds.js', anchored(FT, 'x.near.findLast(', 'x.near.find(', 'the first copy of a row written twice'), 'first-copy'), copied = run(FIRSTCOPY, undefined, [110]).bad;
    ok(copied.length === 1 && !copied[0].list, 'RED (the first copy of a row written twice taken for the one that stands): the calls of such a stretch look like a second program, and the reader by lines misses a rewind', copied.map((x) => x.seed));
    ok(reds[0] > 3 && reds[1] > 10, 'RED (what an earlier rewind took back read once more; of the rows above a proof the last one alone): the reader by lines names another message, or misses the rewind', reds);
    const EARLY = M.load('src/transcript-folds.js', anchored(FT, 'for (i = near.length - 1; i > 0 && !w; i--) w = waits(i);', 'for (i = 1; i < near.length && !w; i++) w = waits(i);', 'the first row that could be it, by lines'), 'first-could-be'), FIRST = withRule('if (!r.answer) this.wait = {', 'if (!r.answer && !this.wait) this.wait = {', 'the first row that could be it', 'first-waits');
    const stray = [run(EARLY).bad.length, run(FOLDS, FIRST).bad.length];
    ok(stray.every((x) => x > 3), 'RED (the first row that could be it, not the newest): what another program said before the press is taken for the press, by either reader', stray);
    const mute = run(FOLDS, withRule("b.type === 'image' || b.type === 'document'", "b.type === 'image'", 'a document alone taken for no message', 'document-unsaid')).bad.length;
    ok(mute > 5, 'RED (a message that is a document without a word taken for none): a rewind to it is not found, and a later one names another message', mute);
    const HEARS = M.load('src/message-manager.js', anchored(read('src/message-manager.js'), "    if (leafUuid === this._pendingRowCut.targetUuid) return true;", '', 'a heal known by a card alone'), 'heal-by-card'), unheard = run(FOLDS, HEARS.MessageManager, [44, 51]).bad;
    ok(unheard.length === 2 && unheard.every((x) => x.list && !x.lines), 'RED (the program\'s word that a rewind of ours was not made, known by a card alone): where the message is a document without a word the list makes the cut, and reads the rewinds behind it wrong', unheard.map((x) => x.seed));
    const grown = [];
    for (let seed = 1; seed <= 20; seed++) {   // asked, the file grown by the rest of its lines, asked again
      const { recs, done } = make(seed), fo = FOLDS.create(), at = 1 + (seed * 37) % (recs.length - 2), fp = fileOf(`grown-${seed}`, recs.slice(0, at)); fo.cuts(fp); fs.appendFileSync(fp, recs.slice(at).map(J).join('\n') + '\n');
      const got = fo.cuts(fp).filter((r) => r.behind).map((r) => [r.cutUuid, r.leafUuid, r.behind]); if (J(got) !== J(done)) grown.push([seed, at, firstOdd(done.map(J), got.map(J))]);
    }
    ok(!grown.length, 'a file asked, grown and asked again answers as one asked once', grown.slice(0, 3));
    const meanwhile = []; let midway = 0;
    for (let seed = 1; seed <= 20; seed++) {   // …and grown between two pages of one reading
      const { recs, done } = make(seed), fo = FOLDS.create(), at = recs.length - 1 - (seed * 5) % 40, fp = fileOf(`meanwhile-${seed}`, recs.slice(0, at)), next = () => FOLDS.paged(fo, { page: { bytes: 1024, ms: 3600000 } }, () => ({ result: fo.cuts(fp) })).result; let r = null;
      for (let n = 0; n <= seed % 3 && (!r || r.__foldMore); n++) r = next();
      if (r.__foldMore) midway++; fs.appendFileSync(fp, recs.slice(at).map(J).join('\n') + '\n'); r = next(); for (let n = 0; n < 3000 && r.__foldMore; n++) r = next();
      const got = Array.isArray(r) ? r.filter((x) => x.behind).map((x) => [x.cutUuid, x.leafUuid, x.behind]) : r; if (J(got) !== J(done)) meanwhile.push([seed, at, Array.isArray(r) ? firstOdd(done.map(J), got.map(J)) : r]);
    }
    ok(midway > 5 && !meanwhile.length, `a file that grows between two pages of one reading (${midway} of twenty) answers the same`, meanwhile.slice(0, 3));
    const inPages = []; let pages = 0;
    for (let seed = 1; seed <= 60; seed++) {   // …and a kilobyte at a time, as a worker's page ends
      const { recs, done } = make(seed), fp = fileOf(`paged-${seed}`, recs), fo = FOLDS.create(); let r = null;
      for (let n = 0; n < 3000 && (!r || r.__foldMore); n++, pages++) r = FOLDS.paged(fo, { page: { bytes: 1024, ms: 3600000 } }, () => ({ result: fo.cuts(fp) })).result;
      const got = Array.isArray(r) ? r.filter((x) => x.behind).map((x) => [x.cutUuid, x.leafUuid, x.behind]) : r; if (J(got) !== J(done)) inPages.push([seed, Array.isArray(r) ? firstOdd(done.map(J), got.map(J)) : r]);
    }
    ok(pages > 600 && !inPages.length, `the sixty files read a kilobyte at a time, in ${pages} pages, answer the same`, inPages.slice(0, 3));
    /** …the bytes an id costs after the cuts were asked: a whole look at the file where the column of its ids is not there yet */
    const after = (n) => { const fo = FOLDS.create(), recs = scene(n), fp = fileOf(`cost-${n}`, recs); fo.cuts(fp); const was = fo.stats.bytesRead; fo.idLines(fp, recs.find((r) => r.uuid).uuid); return fo.stats.bytesRead - was >= fs.statSync(fp).size; };
    ok(after('control') === true && after('terminal') === false, 'a conversation with no row of zeros is read no further than for its cuts', { control: after('control'), terminal: after('terminal') });
  }

  console.log('§6 A WINDOW\'s OWN LIST');
  {
    const grow = async (NZ, n, stops) => {
      const recs = scene(n), L = VL.viewList({ id: 'w', conv: 'c', start: { dev: 1, ino: 1, byte: 0 }, head: { head: 'h', len: 1 } }), said = [];
      for (const to of stops) { const d = VL.draft(L), mm = NZ.createMessageManager('claude', 'rw'); await NZ.convertWithCards(mm, lined(recs.slice(0, to)), [], { view: d }); VL.commit(L, { out: d.out }); said.push(mm.messages.map((m) => m.id)); }
      return said;
    };
    const judge = async (NZ) => {
      const out = {};
      for (const n of REWOUND.filter((x) => x !== 'twice')) {
        const recs = scene(n), r = DONE[n][0][2], proof = recs.findIndex(isZeros), all = LISTS.get(n), note = all.find(isNotice).id, bad = [];
        for (let to = r + 1; to <= proof; to++) { const [a, b, c] = await grow(NZ, n, [to, recs.length, recs.length]); if (J(b.slice(0, a.length)) !== J(a) || b.indexOf(note) < a.length || J([...b].sort()) !== J(all.map((m) => m.id).sort()) || J(b) !== J(c)) bad.push([to, a.length, b.indexOf(note)]); }
        const [, late] = await grow(NZ, n, [r, recs.length]); if (J(late) !== J(all.map((m) => m.id))) bad.push(['before the first row', late.indexOf(note)]);
        out[n] = bad;
      }
      return out;
    };
    const good = await judge(N);
    ok(Object.values(good).every((x) => !x.length), 'answered at any line between the first row and the zeros: every card it counted keeps its place, the line of the rewind comes behind them; answered before that row, the line stands before it', good);
    const MOVES = M.load('src/normalizers.js', anchored(read('src/normalizers.js'), '    if (view.flushAt.has(i) && mm._backAt) mm._backAt.stays = true;', '', 'what was counted not kept'), 'counted-moves');
    ok(Object.values(await judge(MOVES)).some((x) => x.length > 0), 'RED (what was counted not kept): a card the window counted moves down by one');
    const SHORT = M.load('src/normalizers.js', anchored(read('src/normalizers.js'), 'beforeRecord, goesOn: !!view });', 'beforeRecord });', 'a list that goes on taken for a whole one'), 'goes-on-untold');
    ok(Object.values(await judge(SHORT)).some((x) => x.length > 0), 'RED (a list that goes on taken for a whole one): answered before the zeros it keeps no chain, and the same card moves');
  }

  console.log('§7 TWO PROGRAMS WROTE INTO THE STRETCH');
  const CUT = read('src/rewind-cut.js'), FT = read('src/transcript-folds.js');
  const byLine = (FO, n, name = n) => { const recs = scene(n), at = (u) => (u === null ? null : recs.findIndex((r) => r.uuid === u)); return FO.create().cuts(fileOf(`both-${name}`, recs)).filter((r) => r.behind).map((r) => [at(r.cutUuid), at(r.leafUuid), at(r.behind)]); };
  {
    const struck = (l) => l.filter((m) => m.rewound || isNotice(m)).map(marks);
    for (const n of [...Object.keys(BOTH), ...Object.keys(LIKE_TWO)]) {
      const list = LISTS.get(n), took = list.filter((m) => m.rewound && !isNotice(m)).map((m) => m.srcLine), want = DONE[n].flatMap(([t, , r]) => list.filter((m) => m.srcLine >= t && m.srcLine < r).map((m) => m.srcLine));
      const got = [cutsBy(Chain, scene(n)), byLine(FOLDS, n)], near = pagesOf(PASS, n, 1), far = pagesOf(PASS, n, 1e9), hub = await ownPages(CL, n);
      ok(got.every((x) => J(x) === J(DONE[n])) && J(took) === J(want) && list.filter(isNotice).length === DONE[n].length, `${(BOTH[n] || LIKE_TWO[n])[0]}: ${DONE[n].length ? `lines ${DONE[n][0][0]} to ${DONE[n][0][2] - 1} are struck${{ straight: ', what W wrote too: row for row it is what one program writes (a named limit)', again: ', and nothing for the second one', shellfirst: '', above: ', and the command stands' }[n] ?? ', what W wrote stands'}` : 'nothing is struck, no line'}`, { got, struck: struck(list) });
      ok(near.pages > 25 && hub.pages > 15 && ![near, far, hub].some((x) => x.odd.length), `${n}: ${near.pages} pages of the pass and ${hub.pages} the hub drew by itself hold the list's own marks`, { near: near.odd.slice(0, 2), far: far.odd.slice(0, 2), hub: hub.odd.slice(0, 2) });
    }
    // (not «byhand»: that the message there hangs on a row that stood above the list, or on one in it, such a list cannot tell apart; the handbook names it)
    const MIDDLE = ['one', 'deeper', 'exit', 'waits', 'late', 'nothing', 'then', 'turn', 'race'], fed = MIDDLE.filter((n) => [{ tail: true }, { below: true }].some((by) => struck(listOf(scene(n).slice(2), { at: 2, ...by })).length));
    ok(!fed.length, 'begun right behind the row both programs held, the list strikes nothing either; so does a page of older lines by itself', fed);
    const REDS = [
      ['the marks of a second program not asked', 'one', ' || this.marks.some((m) => m > i && m < w.at)', '', 'if (two || twoWrote(w.l, w.r.line)) {', 'if (two) {'],
      ['the first row that could be it, not the last', 'exit', 'if (!r.answer) this.wait = {', 'if (!r.answer && !this.wait) this.wait = {', 'for (i = near.length - 1; i > 0 && !w; i--) w = waits(i);', 'for (i = 1; i < near.length && !w; i++) w = waits(i);'],
      ['an answer above a message taken for no mark', 'late', 'if (r.answer && !this._behind(i)) return;', 'if (r.answer) return;', '(answer ? !!behind(l, k) : !standsLast(l, k))', '(!answer && !standsLast(l, k))'],
      ['a press that struck nothing taken for no mark', 'then', 'if (w.kept === null) this.marks.push(w.at); ', '', 'if (w.kept === null) marks.add(w.r.line); ', ''],
      ['a message of the first turn taking back a later one', 'turn', ' || (w.first && !(first && first.turn < 2))', '', ' && (!r.first || first.turn < 2)', ''],
      ['what the message taken back hangs on not asked', 'byhand', '(i >= 0 && first.parent !== w.kept) || ', '', 'first.parent === r.parent && ', ''],
      ['a press on nothing that waited still, not asked', 'race', '(w.kept !== null && w.root > i) || ', '', 'two || ', ''],
    ];
    for (const [name, n, a, b, c, d] of REDS) {
      const C = M.load('src/rewind-cut.js', anchored(CUT, a, b, name), `both-${n}`).Chain, FO = M.load('src/transcript-folds.js', anchored(FT, c, d, `${name}, by lines`), `both-${n}-lines`);
      const got = { whole: cutsBy(C, scene(n)), lines: byLine(FO, n, `${n}-red`), ...(['one', 'exit', 'late', 'turn', 'race'].includes(n) ? { middle: cutsBy(C, scene(n).slice(2), true) } : {}) };
      ok(Object.values(got).every((x) => x.length > 0), `RED (${name}): ${BOTH[n][0]}, and messages nobody took back are struck, by ${got.middle ? 'the whole list, the one begun in the middle and the reader by lines' : 'either reader'}`, got);
    }
    const STANDS = [
      ['a first message that says no turn refused', 'shellfirst', 'first.turn < 2', 'first.turn === 1', '(!r.first || first.turn < 2)', '(!r.first || first.turn === 1)'],
      ['a first message that hangs on the last row taken for a press on nothing', 'above', 'root: r.parent === null ? at : root', 'root: at', 'if (x && x.r.parent === null) {', 'if (x && x.kept === null) {'],
    ];
    for (const [name, n, a, b, c, d] of STANDS) {
      const got = [cutsBy(M.load('src/rewind-cut.js', anchored(CUT, a, b, name), `alone-${n}`).Chain, scene(n)), byLine(M.load('src/transcript-folds.js', anchored(FT, c, d, `${name}, by lines`), `alone-${n}-lines`), n, `${n}-red`)];
      ok(got.every((x) => !x.length), `RED (${name}): ${LIKE_TWO[n][0]}: nothing is struck, by either reader`, got);
    }
    const lines = (l) => l.filter((m) => m.rewound && !isNotice(m)).map((m) => m.srcLine), held = [LISTS.get('held'), listOf(scene('held'), { MM: withRule('if (!r.answer) this.wait = {', 'if (!r.answer) this.wait = i >= 0 && this._taken(i) ? null : {', 'a row on one that went let go', 'kept-gone') })], heldBy = [byLine(FOLDS, 'held'), byLine(M.load('src/transcript-folds.js', anchored(FT, 'first = !next && l < 0 ? null', 'first = (l >= 0 && over(l)) || (!next && l < 0) ? null', 'a row on one that went let go, by lines'), 'kept-gone-lines'), 'held', 'held-red')];
    ok(J(lines(held[0])) === J([2, 3, 5]) && held[0].filter(isNotice).length === 2 && J(heldBy[0]) === J([[5, 3, 6]]), 'a terminal that still holds what a rewind of VibeSpace\'s own took back types behind it, and takes that back: that message is struck too, and each rewind has its line', { lines: lines(held[0]), by: heldBy[0] });
    ok(J(lines(held[1])) === J([2, 3]) && !heldBy[1].length, 'RED (a row that hangs on one that went let go): the message stands, by either reader', { lines: lines(held[1]), by: heldBy[1] });
    const PAST = M.load('src/transcript-folds.js', anchored(FT, 'if (zeros.has(k)) { last = true; continue; } ', '', 'read past the last proof'), 'past-the-proof'), past = byLine(PAST, 'again', 'again-red');
    ok(past.length > 1, 'RED (the reader by lines reads up past the last row of zeros): what was proven or let go there is proven again, and four more rows are struck', past);
    const ALONE = M.load('src/server/card-lines.js', anchored(read('src/server/card-lines.js'), '  for (const m of list) if (offChain(m) && !rows.some((r) => r.behind && r.line === m.srcLine)) gone.add(m);\n', '', 'the line a page read off its own rows kept'), 'page-alone');
    ok((await ownPages(ALONE, 'one')).odd.length > 0, 'RED (the line a page read off its own rows kept): a page that begins behind what W wrote knows of no second program, and says a rewind that the list does not');
    /** such a page, and the file's reader does not answer within its time */
    const unasked = async (L, n, a, recs = scene(n)) => {
      const go = CX.transcriptFoldsAsync, warn = console.warn, cards = own(listOf(recs.slice(a), { at: a, below: a > 0 })); let open; const gate = new Promise((r) => { open = r; });
      CX.transcriptFoldsAsync = async (...x) => { await gate; return go(...x); }; console.warn = () => { };
      try { const back = await L.takenBack({ fp: fileOf(`late-${n}`, recs), backend: 'claude', from: a, to: recs.length, cards }, { waitMs: 20 }); return [back.said, back.cards.filter(isNotice).length, lines(back.cards).length, cards.length - back.cards.length]; } finally { CX.transcriptFoldsAsync = go; console.warn = warn; open(); }
    };
    const KEPT = M.load('src/server/card-lines.js', anchored(read('src/server/card-lines.js'), "return { cards: cards.some(offChain) ? cards.filter((m) => m && !offChain(m)).map(({ rewound, ...m }) => (rewound && rewound !== 'rollback' ? { ...m, rewound } : m)) : cards, said: 'unread' };", "return { cards, said: 'unread' };", 'what a page read off its own rows kept unasked'), 'page-unasked');
    const late = [await unasked(CL, 'one', 4), await unasked(CL, 'own', 0), await unasked(KEPT, 'one', 4)];
    ok(J(late[0]) === J(['unread', 0, 0, 1]) && late[1][0] === 'unread' && late[1][1] === 1 && late[1][2] > 0 && late[1][3] === 0, 'the file not read in time: the page says so, and no rewind by its own rows; one that a row tells keeps its marks', late.slice(0, 2));
    const [t, k, r] = DONE.terminal[0], both = scene('terminal'), oursToo = [...both, { type: 'last-prompt', explicit: true, rewound: true, cutUuid: both[r].uuid, leafUuid: both[k].uuid }, { ...both[t], uuid: 'b1c52000-0000-4000-8000-00000000ffff', parentUuid: both[k].uuid }], mixed = await unasked(CL, 'terminal-ours', 0, oursToo), whole2 = listOf(oursToo).filter(isNotice).length;
    ok(whole2 === 2 && J(mixed) === J(['unread', 1, 0, 1]), 'where one of our own stands on such a page beside it, its line stays and the marks of both go (a named limit)', { whole2, mixed });
    ok(late[2][1] === 1 && late[2][2] > 0, 'RED (kept): a message nobody took back is struck there, and no word says that it may stand', late[2]);
  }

  console.log('§8 THE WORDS');
  {
    const lines = REWOUND.flatMap((n) => LISTS.get(n).filter(isNotice)), ours = F.whole.own, mine = listOf(ours).filter(isNotice);
    const page = await CL.takenBack({ fp: fileOf('own-words', ours), backend: 'claude', from: 20, to: ours.length, cards: own(listOf(ours.slice(20), { at: 20, below: true })) }, { waitMs: 60000 }), there = page.cards.filter(isNotice);
    ok(lines.length === REWOUND.length + 1 && lines.every((m) => !/files/.test(textOf(m)) && m.content[0].rewindData.files === 'unknown'), 'a rewind made in the terminal may have put the files back too, and no row says so: its line says nothing of them', lines.map(textOf));
    ok(mine.length === 1 && there.length === 1 && [...mine, ...there].every((m) => /taken back \(files unchanged\)$/.test(textOf(m)) && !('files' in m.content[0].rewindData)), 'a rewind of our own leaves them, and says it, in the list and on a page', [...mine, ...there].map(textOf));
    const SAID = M.load('src/message-manager.js', anchored(read('src/message-manager.js'), "files = chain ? 'unknown' : null", 'files = null', 'the files said to stand'), 'files-said').MessageManager, DROPS = M.load('src/server/card-lines.js', anchored(read('src/server/card-lines.js'), "left = was.files ? '' : ' (files unchanged)'", "left = ' (files unchanged)'", 'the files said to stand, on a page'), 'files-said-page');
    const claims = [listOf(scene('terminal'), { MM: SAID }).filter(isNotice).map(textOf), (await ownPages(DROPS, 'terminal')).odd.filter(([, , o]) => Array.isArray(o) && o[0] === 'the words').length];
    ok(claims[0].length === 1 && /files unchanged/.test(claims[0][0]) && claims[1] > 0, 'RED (the word about the files dropped, in the list or on a page): the line says that they stand, and nobody knows', claims);
    const { ChatRenderers } = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-renderers.js')).href), DICTS = await Promise.all(['zh', 'ja'].map(async (l) => (await import(pathToFileURL(path.join(REPO, `src/lib/i18n-${l}.js`)).href)).default));
    const cr = new ChatRenderers({ ws: null, sessionId: 'rw', app: null, messageList: { addEventListener() {} }, getSessionCtx: () => ({ cwd: '/w', host: null }) }), had = 'document' in globalThis, was = globalThis.document;
    globalThis.document = { createElement: () => ({ className: '', innerHTML: '' }) };
    try {
      const drawn = (d) => cr.renderSystemMsg({ role: 'system', status: 'complete', noticeKind: 'rewound', content: [{ type: 'system_info', text: '', rewindData: { harness: 'claude', prompts: 1, ...d } }] }).el.innerHTML.replace(/<[^>]*>/g, '');
      const SAYS = [['↶ Rewound to before your message — 1 message taken back.', { taken: 1, placed: true }], ['↶ Rewound to before your message — {n} messages taken back.', { taken: 3, placed: true }], ['↶ Rewound to a message before this view — it and the 1 message above were taken back.', { taken: 1, placed: false, before: true }], ['↶ Rewound to a message before this view — it and the {n} messages above were taken back.', { taken: 3, placed: false, before: true }]];
      const got = SAYS.map(([s, d]) => [drawn({ ...d, files: 'unknown' }), drawn(d), s.replace('{n}', '3')]);
      ok(got.every(([open, left, s]) => open === s && left === `${s} Files were not rewound.`), 'the window says the same: of the files only where the hub knows', got);
      ok(SAYS.every(([s]) => DICTS.every((t) => t[s] && t[`${s} Files were not rewound.`].startsWith(t[s]) && t[`${s} Files were not rewound.`] !== t[s])), 'and in Chinese and Japanese it is the sentence that was, without its last part', SAYS.map(([s]) => DICTS.map((t) => t[s] || null)));
    } finally { if (had) globalThis.document = was; else delete globalThis.document; }
  }

  console.log('§9 WHAT IT COSTS');
  {
    const chained = SCENES.filter((n) => { let kept = false; const mm = new MessageManager('rw'), ends = mm._finishHistory; mm._finishHistory = function () { kept = !!this._chain; return ends.call(this); }; mm.convertHistory(lined(scene(n))); return kept; }), zeros = SCENES.filter((n) => scene(n).some(isZeros));
    ok(J(chained) === J(zeros) && zeros.length < SCENES.length, 'a list with no row of zeros keeps no chain', { chained, zeros });
    // turns with two calls made side by side, no rewind among them: what a row hangs on is looked for from the end
    const turns = (k) => written(Array.from({ length: k }, (_, t) => { const b = 6 * t; return [['u', b ? b - 1 : null], ['c', b], ['c', b + 1], ['r', b + 1], ['r', b + 2], ['a', b + 4]]; }).flat());
    const steps = (C, recs) => { let n = 0; class Counted extends C { _find(u) { const i = super._find(u); n += i < 0 ? this.n : this.n - i; return i; } } const c = new Counted(); for (const r of recs) c.read(r); return n; };
    const grows = (C) => steps(C, turns(400)) / steps(C, turns(200)), ASKS = M.load('src/rewind-cut.js', anchored(CUT, '    if (r.parent === null || r.parent === this.tip) {\n', '    if (this._find(r.uuid) >= 0) return;\n    if (r.parent === null || r.parent === this.tip) {\n', 'each row looked for'), 'each-row-looked-for').Chain, by = [grows(Chain), grows(ASKS)];
    ok(by[0] < 2.5, 'one program, twice as many turns: about twice as many rows looked at', by);
    ok(by[1] > 3.5, 'RED (each row looked for among all above it): four times as many', by);
    // one message taken back again and again: the part that went is read once
    const often = (k) => written([['u'], ['a', 0], ...Array.from({ length: k }, (_, j) => { const b = 2 + 7 * j; return [['u', 1], j ? ['z'] : ['s', b], ['a', j ? b : b + 1], ['a', b + 2], ['a', b + 3], ['a', b + 4], ['a', b + 5]]; }).flat()]);
    const reads = (FO, tag) => { const [few, many] = [40, 80].map((k) => { const fo = FO.create(), cuts = fo.cuts(fileOf(`often-${tag}-${k}`, often(k))).filter((r) => r.behind).length; return { cuts, bytes: fo.stats.bytesRead }; }); return { found: few.cuts === 39 && many.cuts === 79, by: many.bytes / few.bytes }; };
    // …and one that strikes nothing each time, for another program wrote into the stretch
    const over = (k) => { const rows = [['u'], ['a', 0], ['u', 1], ['a', 2], ['u', 1], ['a', 4]]; for (let j = 0; j < k; j++) { const b = rows.length; rows.push(['u', 1], ['z'], ['a', b], ...Array.from({ length: 4 }, (_, x) => ['a', b + 2 + x])); } return written(rows); };
    const struckNone = (FO, tag) => { const [few, many] = [40, 80].map((k) => { const fo = FO.create(), cuts = fo.cuts(fileOf(`over-${tag}-${k}`, over(k))).filter((r) => r.behind).length; return { cuts, bytes: fo.stats.bytesRead }; }); return { none: few.cuts === 0 && many.cuts === 0, by: many.bytes / few.bytes }; };
    const known = struckNone(FOLDS, 'known'), unknown = struckNone(M.load('src/transcript-folds.js', anchored(FT, '      for (const k of marks) if (k > from && k < to && !over(k)) return true;\n', '', 'a mark that is known looked for again'), 'mark-unknown'), 'unknown');
    ok(known.none && known.by < 2.5, 'eighty presses over what two programs wrote: twice the presses are about twice the bytes too, for a mark that is known is not looked for again', known);
    ok(unknown.none && unknown.by > 3, 'RED (looked for again at each press): more than three times', unknown);
    const once = reads(FOLDS, 'once'), more = reads(M.load('src/transcript-folds.js', anchored(FT, 'const g = over(x.k); if (g) { x.k = g[1]; x.prev = null; continue; }', '', 'what an earlier rewind took read by each later one'), 'gone-read-by-each'), 'more');
    ok(once.found && once.by < 2.5, 'one message taken back seventy-nine times: twice the rewinds are about twice the bytes for the reader by lines', once);
    ok(more.by > 3, 'RED (what an earlier rewind took back read by each later one): more than three times', more);
  }
} catch (e) { ok(false, 'the suite ran to its end', (e && e.stack) || String(e)); }
finally { try { pool.close(); } catch { } }
report();
