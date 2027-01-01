#!/usr/bin/env node
// test-record-form.mjs — FAST (PURE, and node:sqlite over a scratch file): WHAT VIBESPACE KEEPS OF A CARD IN A CONVERSATION's RECORD (src/record-form.js; row B-333c).
//   ① a card and its row: the words whole, what a tool was handed and gave back cut, a picture noted; the row as a card again
//   ② `rev`: one function for a live card and for its row; it sees each change of what is drawn, also in what was cut away, and nothing else
//   ③ the tables take the rows, each name once; whose record a file is
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const REL = 'src/record-form.js', F = require(path.join(REPO, REL)), { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
const MC = mutantCopies('record-form', REPO), copy = (from, to, tag) => MC.load(REL, anchored(fs.readFileSync(path.join(REPO, REL), 'utf8'), from, to, tag), tag);

/** a conversation with an agent over the protocol: words, a thought, a command with a long answer, an edit, a question that is open, a picture */
const at = (i) => new Date(Date.UTC(2026, 11, 31) + i * 1000).toISOString(), rec = (i, r) => ({ ts: at(i), type: 'acp', ...r }), up = (i, u) => rec(i, { kind: 'update', update: u }), LONG = 'a line of the log\n'.repeat(4000);
const TALK = [
  rec(1, { kind: 'user', msgId: 'm-1', content: [{ type: 'text', text: 'Look at the harbour log. ' + 'w'.repeat(9000) }, { type: 'image', mediaType: 'image/png', data: 'QUJD'.repeat(5000) }] }), rec(2, { kind: 'prompt_start', promptId: 'p-1' }),
  up(3, { sessionUpdate: 'agent_thought_chunk', messageId: 't', content: { type: 'text', text: 'The log is long.' } }), up(4, { sessionUpdate: 'agent_message_chunk', messageId: 'a', content: { type: 'text', text: 'I read it. '.repeat(900) } }),
  up(5, { sessionUpdate: 'tool_call', toolCallId: 'c-1', kind: 'execute', title: 'cat log', status: 'in_progress', rawInput: { command: 'cat log' } }), up(6, { sessionUpdate: 'tool_call_update', toolCallId: 'c-1', status: 'completed', rawOutput: LONG }),
  up(7, { sessionUpdate: 'tool_call', toolCallId: 'c-2', kind: 'edit', title: 'edit', status: 'completed', rawInput: { file_path: '/w/a.txt', old_string: 'o'.repeat(5000), new_string: 'n'.repeat(5000) } }),
  rec(8, { kind: 'permission_request', requestId: 'q-1', toolCall: { toolCallId: 'c-3', kind: 'execute', title: 'rm log', rawInput: { command: 'rm log' } }, options: [{ optionId: 'y', name: 'Allow', kind: 'allow_once' }] }),
];
const SID = 'sess-1-1', cards = (() => { const mm = new AcpMessageManager(SID); for (const r of TALK) mm.processLive(r); return mm.messages; })(), rows = cards.map((c) => F.rowOf(c, { sessionId: SID, src: 1, at: 7 }));
const by = (kind, n = 0) => cards.map((c, i) => [c, rows[i]]).filter(([c]) => c.role === kind || (c.content[0] && c.content[0].type === kind))[n] || [];

console.log('① A CARD AND ITS ROW');
{
  const [user, u] = by('user'), [words, w] = by('text', 1), tools = cards.map((c, i) => [c, rows[i]]).filter(([c]) => c.role === 'tool'), [cmd, c1] = tools[0], [edit, e] = tools[1], [ask, a] = tools[2], back = (r) => F.cardOf(r, { sessionId: SID });
  ok(cards.length >= 6 && user && words && ask && cmd.content[0].output === LONG, 'premise: a message with a picture, a thought, an answer, two tools and an open question', cards.map((c) => [c.role, c.content[0].type]));
  ok(back(u).content[0].text === user.content[0].text && back(w).content[0].text === words.content[0].text && w.fat === 0 && back(w).cut === undefined, 'what a person said and what the agent answered stand whole', { fat: [u.fat, w.fat] });
  ok(back(u).content[1].data === '' && back(u).content[1].away === 20000 && u.fat === 20000 && !u.body.includes('QUJD'), 'a picture is a note of its size', { fat: u.fat });
  ok(back(c1).content[0].output === LONG.slice(0, F.KEEP.output) && back(c1).content[0].input.command === 'cat log' && c1.fat === LONG.length - F.KEEP.output && back(c1).cut === c1.fat, 'the answer of a command is its beginning, and the row says how much more there is', { fat: c1.fat });
  const i2 = back(e).content[0].input; ok(i2.file_path === '/w/a.txt' && i2.old_string.length + i2.new_string.length + i2.file_path.length <= F.KEEP.input + F.KEEP.each && i2.new_string.length === F.KEEP.each && e.body.length < 4000, 'what a tool was handed: up to its bound together, and each text keeps its first letters', { old: i2.old_string.length, new: i2.new_string.length });
  ok(a.marks & F.MARKS.open && rows.filter((r) => r.marks & F.MARKS.open).length === 1 && back(a).permission.options[0].optionId === 'y', 'an open question is told by its row, unread', rows.map((r) => r.marks));
  const same = cards.filter((c, i) => !rows[i].fat).every((c) => { const x = back(F.rowOf(c, { sessionId: SID })); return F.plain({ ...x, rev: null }) === F.plain(c); });
  ok(same && cards.every((c, i) => back(rows[i]).id === c.id && back(rows[i]).turnIndex === c.turnIndex) && rows.every((r) => !r.name.includes(SID)), 'a card that nothing was cut from comes back as it was, under its own id; the row\'s name does not say in which window', rows.map((r) => r.name));
}

console.log('② ITS DIGEST');
{
  const live = cards.map((c) => F.revOf(c)), json = cards.map((c) => F.revOf(JSON.parse(J(c)))), turned = (c) => Object.fromEntries(Object.entries(c).reverse()), other = new AcpMessageManager('view-9'); other.convertHistory(TALK.map((r, i) => ({ ...r, n: `abcdefgh.${i + 1}` })));
  ok(J(live) === J(rows.map((r) => r.rev)) && J(json) === J(live) && J(cards.map((c) => F.revOf(turned(c)))) === J(live), 'of a live card, of its row and of what crossed a wire: one digest, whatever the order its fields came in', { live, rows: rows.map((r) => r.rev) });
  ok(J(other.messages.filter((m) => m.role !== 'tool').map(F.revOf)) === J(cards.filter((m) => m.role !== 'tool').map(F.revOf)), 'and of the same record read into another window', null);
  const [cmd] = cards.filter((c) => c.role === 'tool'), alter = (f, C = F) => { const c = JSON.parse(J(cmd)); f(c); return C.revOf(c) !== C.revOf(cmd); }, tail = (c) => { c.content[0].output = c.content[0].output.slice(0, -1) + '!'; };
  ok(alter(tail) && alter((c) => { c.status = 'error'; }) && alter((c) => { c.content[0].output += 'more'; }) && !alter((c) => { c.turnIndex = 9; c.srcLine = 4; c.nothing = null; }), 'each change of what is drawn is another digest, also one in what was cut away; its turn\'s number, its line and a field with nothing in it are none', null);
  const BLIND = copy("digest(`${rest} ${plain(body)}`)", 'digest(plain(body))', 'what is kept alone'), ORDER = copy('.sort().map((k) =>', '.map((k) =>', 'as they came');
  ok(!alter(tail, BLIND) && ORDER.revOf(turned(cmd)) !== ORDER.revOf(cmd), 'RED, each alone: a changed end of a long answer goes unseen; the same card is two', null);
}

console.log('③ THE TABLES');
{
  const { DatabaseSync } = require('node:sqlite'), dir = scratchDir('record-form'), db = new DatabaseSync(path.join(dir, 'a.db')); for (const s of F.SCHEMA) db.exec(s);
  const put = db.prepare(`INSERT INTO card (ord, ${F.CARD_COLUMNS.join(', ')}) VALUES (?, ${F.CARD_COLUMNS.map(() => '?').join(', ')})`), lay = (r, i) => put.run(i + 1, ...F.CARD_COLUMNS.map((k) => r[k]));
  rows.forEach(lay); let twice = null; try { lay(rows[0], 99); } catch (e) { twice = /UNIQUE/.test(e.message); }
  const got = db.prepare('SELECT * FROM card ORDER BY ord').all(), open = db.prepare(`SELECT name FROM card WHERE marks & ${F.MARKS.open | F.MARKS.runs}`).all(), plan = db.prepare(`EXPLAIN QUERY PLAN SELECT ord FROM card WHERE marks & ${F.MARKS.open | F.MARKS.runs} ORDER BY ord`).all().map((x) => x.detail).join();
  ok(got.length === rows.length && got.every((r, i) => J(F.cardOf(r, { sessionId: SID })) === J(F.cardOf(rows[i], { sessionId: SID }))) && twice === true, 'each row comes back as it was laid, and a name stands once', { n: got.length, twice });
  ok(open.length === 1 && /card_open/.test(plan), 'what is open is found without reading the others', plan); db.close();
  const who = { program: 'opencode', conv: 'ses_1' }, stems = [who, { ...who, host: 'm1' }, { ...who, helper: 'h1' }, { ...who, conv: 'ses_1h1' }, { ...who, program: 'plain' }].map(F.stemOf), file = F.fileOf(stems[0], 3);
  ok(new Set(stems).size === 5 && F.stemOf({ ...who, host: null }) === stems[0] && J(F.fileIn(path.basename(file))) === J({ stem: stems[0], made: 3 }) && F.fileIn('a.db') === null && !/opencode|ses_1/.test(file), 'a record is of one program, machine, conversation and helper; its file\'s name says which making it is, and nothing of whose it is', file);
}
report();
