#!/usr/bin/env node
// THE WORDS OF AN INTERACTIVE CONVERSATION (src/interactive-words.js, PURE; row B-1c52: the third mode, Chat (interactive)), on the
// recordings of the real program (scripts/fixtures/interactive-screens). A person's page draws the program's screen from one snapshot and
// its changes, and a plan presses a key only where what must stand does stand: both are held here to what the program really printed.
//   ① the recorded bytes, cut in pieces: the snapshot and its changes added up are the screen, at every piece; the signs take the cells the
//     program counted
//   ② what must stand, each kind of condition, and one letter off in each
//   ③ a plan, look by look: it presses only behind what must stand, stops at the step where a letter differs, presses nothing to clean up
//   ④ the hub's frames: what nobody knows is refused by its name and a code; the wrapper says what it can do
//   ⑤ the Screen view (src/lib/interactive-screen.js, its PURE half): the cursor's sign, the empty rows folded, a key's bytes, a pasted text, keys as a person reads them
//   ⑥ nothing in the wrapper or in its words knows a program
//   ⑦ RED: a change left out, the emulator's own widths, a step that is judged by what stood before its keys
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { readTimeline } from './lib/interactive-timeline.mjs';
import { SIGNS } from './interactive-scenes/widths.mjs';
import { bytesOf, changed, facesOf, foldedRows, hidden, pasteOf, splitAt } from '../src/lib/interactive-screen.js';
const require = createRequire(import.meta.url), { Terminal } = require('@xterm/headless'), W = require('../src/interactive-words.js');
const { ok, report } = checker({ whole: true }), HERE = path.dirname(fileURLToPath(import.meta.url)), FIX = path.join(HERE, 'fixtures', 'interactive-screens');
const names = fs.readdirSync(FIX).filter((f) => f.endsWith('.pty')).map((f) => f.slice(0, -4));

const screenOf = (term) => { const b = term.buffer.active, rows = []; for (let y = 0; y < W.ROWS; y++) rows.push(W.clipRow(b.getLine(b.viewportY + y).translateToString(true))); while (rows.length && !rows[rows.length - 1]) rows.pop(); return { rows, cursor: { x: b.cursorX, y: b.cursorY }, paste: term.modes.bracketedPasteMode }; };
// the recording's own terminal counted other cells than the program: with ours the row is what was typed, no sign cut and no blank between
const BOX = '$\u00a0 ', TYPED = `${BOX}Z${SIGNS.map((s) => `${s}Z`).join('')}`.normalize('NFC'), asTyped = (name) => (s) => (name === 'widths' ? { ...s, rows: s.rows.map((r) => (r.startsWith(BOX) ? TYPED : r)) } : s);
const same = (a, b) => a.cursor.x === b.cursor.x && a.cursor.y === b.cursor.y && a.rows.length === b.rows.length && a.rows.every((r, i) => r === b.rows[i]);
/** the bytes of one recording in pieces → { pieces, wrong, seen: the screens of the recording it passed through, changed: letters sent } */
async function played(name, { widths = true, drop = 0, size = 0 } = {}) {
  const bytes = fs.readFileSync(path.join(FIX, `${name}.pty`), 'utf8'), want = readTimeline(fs.readFileSync(path.join(FIX, `${name}.txt`), 'utf8')).screens.map(asTyped(name));
  const term = new Terminal({ cols: W.COLS, rows: W.ROWS, scrollback: 0, allowProposedApi: true }); if (widths) { term.unicode.register(W.WIDTHS); term.unicode.activeVersion = W.WIDTHS.version; }
  for (const n of [133, 7501]) term.parser.registerOscHandler(n, () => true);
  const list = size ? bytes.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) : bytes.match(/[\s\S]*?(?:\x1b\[\d+G|(?<!\x1b\[2K)\x1b\[\d+[AB])|[\s\S]+$/g) || [];
  let sent = { rev: 1, ...screenOf(term) }, page = sent, k = 0, wrong = 0, letters = 0, changes = 0;
  for (const piece of list) term.write(piece, () => {
    const now = screenOf(term); while (k < want.length && want[k].cursor.x === now.cursor.x && want[k].cursor.y === now.cursor.y && same({ rows: want[k].rows.slice(0, now.rows.length), cursor: now.cursor }, now)) k++;   // (one screen may be recorded twice)
    const ch = W.changeOf(sent, { rev: sent.rev + 1, ...now }); if (!ch) { if (!same(page, now) || page.paste !== now.paste) wrong++; return; }
    sent = { rev: ch.rev, ...now }; changes++; letters += JSON.stringify(ch).length; if (drop && changes === drop) { page = { ...page, rev: ch.rev }; return; }
    const next = W.applyChange(page, JSON.parse(JSON.stringify(ch))); if (next) page = next; if (!next || !same(page, now) || page.paste !== now.paste) wrong++;
  });
  await new Promise((done) => term.write('', done)); term.dispose();
  return { pieces: list.length, changes, wrong, letters, seen: k, want: want.length };
}

console.log('① the recorded bytes');
const all = await Promise.all(names.map(async (n) => ({ n, ...(await played(n)) })));
ok(names.length >= 20 && all.every((r) => r.wrong === 0), `the changes added up are the screen, at each of ${all.reduce((s, r) => s + r.pieces, 0)} pieces of ${names.length} recordings`, all.filter((r) => r.wrong).map((r) => `${r.n}: ${r.wrong} of ${r.changes}`).join(', '));
ok(all.every((r) => r.seen === r.want), 'and they pass through every recorded screen, its cursor and the cells of its signs', all.filter((r) => r.seen !== r.want).map((r) => `${r.n}: ${r.seen} of ${r.want}`).join(', '));
const cut = await Promise.all(['widths', 'late'].map(async (n) => ({ n, ...(await played(n, { size: 7 })) }))); ok(cut.every((r) => r.wrong === 0 && r.changes > 10), 'cut every seven letters, wherever that falls', JSON.stringify(cut));
const full = { rev: 4, rows: Array.from({ length: W.ROWS }, (_, i) => `row ${i}`), cursor: { x: 0, y: W.ROWS - 1 } }, on = { rev: 5, rows: [...full.rows.slice(3), 'new 1', 'new 2', 'new 3'], cursor: full.cursor }, went = W.changeOf(full, on);
ok(went.up === 3 && JSON.stringify(went).length < 200 && same(W.applyChange(full, went), on), 'a full screen that goes on by three rows sends three rows', JSON.stringify(went).slice(0, 200));
ok(W.changeOf(on, { ...on, rev: 6 }) === null && W.applyChange({ ...full, rev: 3 }, went) === null, 'nothing changed: nothing is sent; a change for another screen than the page has: it asks for a whole one');

{ const a = ['h', '', '', 'p', 'h', '', '', 'p', 'q', 'r', 's', 't'], b = [...a.slice(0, 11), 'u'], c = W.changeOf({ rev: 1, rows: a, cursor: { x: 0, y: 11 } }, { rev: 2, rows: b, cursor: { x: 0, y: 11 } }); ok(c.up === 0 && JSON.stringify(c.set) === '[[11,"u"]]', 'four rows that stand twice are no screen that went on', JSON.stringify(c)); }
{ const a = { rev: 1, rows: ['$'], cursor: { x: 1, y: 0 } }, b = { rev: 2, rows: ['$'], cursor: { x: 1, y: 0 }, paste: true }, c = W.changeOf(a, b), d = W.changeOf(b, { ...b, rev: 3, cursor: { x: 0, y: 0 } }); ok(c.paste === true && W.applyChange(a, c).paste === true && !('paste' in d) && W.applyChange(b, d).paste === true && W.applyChange(b, d).cursor.x === 0, 'whether a pasted text is marked, and a cursor that moved alone, are changes too', JSON.stringify([c, d])); }

console.log('② what must stand');
const S = { rows: ['$ say hello', '', 'Permission Required: Bash command', 'cd /made && ls', '1. Yes', '2. No', 'Select with numbers [1-2]. Then Enter to submit or Escape to cancel: 1'], cursor: { x: 71, y: 6 } }, stands = (c, s = S, held = 0) => W.standing([].concat(c), s, held).ok;
for (const [what, yes, no] of [
  ['a row that is', { row: { up: 1 }, is: '2. No' }, { row: { up: 1 }, is: '2. NO' }], ['begins with', { row: { up: 0 }, begins: 'Select with' }, { row: { up: 0 }, begins: 'select with' }], ['ends with', { row: { end: 0 }, ends: 'cancel: 1' }, { row: { end: 0 }, ends: 'cancel: 2' }], ['holds', { row: { up: 3 }, holds: '&&' }, { row: { up: 3 }, holds: '||' }],
  ['rows below each other', { rows: { up: 1 }, are: ['1. Yes', '2. No'] }, { rows: { up: 1 }, are: ['2. Yes', '2. No'] }], ['the cursor', { cursor: { end: 0 }, x: 71 }, { cursor: { end: 0 }, x: 70 }], ['a row that stands nowhere', { nowhere: 'Queued', how: 'begins' }, { nowhere: 'Permission', how: 'begins' }], ['one that stands anywhere', { somewhere: 'Permission', how: 'begins' }, { somewhere: 'Queued', how: 'begins' }], ['no call held', { calls: 0 }, { calls: 1 }],
]) ok(stands(yes) && !stands(no), what);
const boxOf = (text, w = 236) => { const rows = []; for (const [i, l] of text.split('\n').entries()) { let left = (i ? '' : '$ ') + l; do { rows.push(left.slice(0, w).replace(/ +$/, '')); left = left.slice(w); } while (left); } return { rows: ['older', ...rows], cursor: { x: rows[rows.length - 1].length, y: rows.length } }; };
const long = 'It is a long line with words in it. '.repeat(30).trim(), several = `first\n\nthird with a tail   \n${long}`;
ok([long, several, 'x'].every((t) => stands({ typed: t, head: '$ ' }, boxOf(t)) && stands({ typed: t, head: '$ ' }, boxOf(t, 100))), 'a text of any length in the box, broken anywhere, its blanks at a row’s end unseen');
ok(!stands({ typed: long.replace('words', 'wordz'), head: '$ ' }, boxOf(long)) && !stands({ typed: long, head: '$ ' }, boxOf(`!${long}`)) && !stands({ typed: several.replace('\n\n', '\n'), head: '$ ' }, boxOf(several)), 'one letter off, one letter before it, one line less: it does not stand');
ok(stands({ row: { up: 0 }, is: '' }, { rows: ['a'], cursor: { x: 0, y: 2 } }) && stands({ rows: { up: 0 }, are: ['a', '', ''] }, { rows: ['a'], cursor: { x: 0, y: 2 } }) && !stands({ row: { up: 3 }, is: '' }, { rows: ['a'], cursor: { x: 0, y: 2 } }), 'below the last written row stand empty ones, above the first none');
ok(stands({ typed: 'cafe\u0301', head: '$ ' }, { rows: ['$ caf\u00e9'], cursor: { x: 6, y: 0 } }), 'letters the program composed are the letters that were typed');

console.log('③ a plan, look by look');
const step = { stands: [{ row: { up: 0 }, begins: '$' }], write: ['a', 'b'], gap: 10, then: [{ row: { up: 0 }, is: '$ ab' }], ms: 1000 }, at = (row) => ({ rows: [row], cursor: { x: row.length, y: 0 } });
{ const p = W.begin('p1', [step, { stands: [{ row: { up: 0 }, is: '$ ab' }], write: ['\r'], then: [{ row: { up: 0 }, is: '$' }], ms: 500 }], 0), did = [W.look(p, at('nothing'), 0, 0), W.look(p, at('$'), 0, 100), W.look(p, at('$'), 0, 101), W.look(p, at('$ a'), 0, 110), W.look(p, at('$ a'), 0, 120), W.look(p, at('$ ab'), 0, 130), W.look(p, at('$ ab'), 0, 131), W.look(p, at('$'), 0, 140)];
  ok(JSON.stringify(did) === JSON.stringify([{ wait: W.SETTLE_MS }, { write: 'a' }, { wait: 9 }, { write: 'b' }, { wait: 1000 }, { write: '\r' }, { wait: 500 }, { end: 'done', wrote: 3 }]), 'it waits for what must stand, writes with its pauses, waits for what must stand then, and goes on', JSON.stringify(did)); }
{ const p = W.begin('p2', [step], 0), did = [W.look(p, at('other'), 0, 0), W.look(p, at('other'), 0, W.SETTLE_MS)]; ok(did[1].end === 'stopped' && did[1].step === 1 && did[1].why === 'stands' && did[1].wrote === 0, 'what must stand does not: it stops, nothing was pressed', JSON.stringify(did)); }
{ const p = W.begin('p3', [step, step], 0); W.look(p, at('$'), 0, 0); W.look(p, at('$ a'), 0, 10); W.look(p, at('$ a'), 0, 20); const end = W.look(p, at('$ aB'), 0, 1100); ok(end.end === 'stopped' && end.step === 1 && end.why === 'then' && end.wrote === 2 && end.y === 0, 'one letter differs behind the first step: it stops there and says the row', JSON.stringify(end)); }

{ const p = W.begin('p4', [{ stands: [{ row: { up: 0 }, begins: '$' }], write: ['x'], then: [{ row: { up: 0 }, is: '$' }], ms: 1000 }], 0), end = W.look(p, at('$'), 0, 0); ok(end.end === 'stopped' && end.why === 'stood' && end.wrote === 0, 'what must stand after the keys stands before them: nothing is pressed', JSON.stringify(end)); }
{ const never = [{ row: { up: 0 }, is: 'never' }], p = W.begin('p5', [{ ...step, then: never }], 0); W.look(p, at('$'), 0, 0); W.look(p, at('$'), 0, 10); const early = W.look(p, at('$'), 0, 20), stood = W.look(p, at('$'), 0, 9000, 500), over = [W.overdue(p, 1020), W.overdue(p, 1021)], end = W.look(p, at('$'), 0, 9001, 9000);
{ const never = [{ row: { up: 0 }, is: 'never' }], p = W.begin('p6', [{ ...step, then: never }], 0), before = W.failed(p, at('other'), 0, W.SETTLE_MS + 1); W.look(p, at('$'), 0, 0); const writing = W.failed(p, at('$'), 0, 9000); W.look(p, at('$'), 0, 10); W.look(p, at('$'), 0, 20); const is = [before, writing, W.failed(p, at('$'), 0, 1020), W.failed(p, at('$'), 0, 1021), W.failed(p, at('never'), 0, 9000)];
  ok(JSON.stringify(is) === '[true,false,false,true,false]', 'a step has failed where its time is over by what was READ and what must stand does not; not while its letters go in, not a moment before, not where it stands', JSON.stringify(is)); }
  ok(early.wait === 1000 && stood.wait === 1 && over.join() === 'false,true' && end.why === 'then', 'the clock alone ends no time: what the program had printed by then is read first', JSON.stringify([early, stood, over, end])); }
ok(W.longest([step, { ...step, gap: 0, ms: 50 }]) === 2 * W.SETTLE_MS + 1000 + 20 + 50, 'how long a plan may take is known before it plays');

console.log('④ the hub’s frames');
const asked = (o) => W.readAsk(typeof o === 'string' ? o : JSON.stringify(o)), why = (o) => (asked(o).refused || {}).why || '';
ok([{ type: 'hello', id: 'h1' }, { type: 'play', id: 'p', steps: [step] }, { type: 'keys', id: 'k', bytes: '\x1b[A' }, { type: 'keys', id: 'k', bytes: 'x', seen: 0 }, { type: 'keys', id: 'k', bytes: '\x1b', now: true, until: 5 }, { type: 'answer', call: 3, body: {} }, { type: 'let-go', call: 3 }, { type: 'again', id: 'a', from: 1, to: 4 }, { type: 'file', name: 'one.journal.ask-p1' }, { type: 'file', name: 'one.journal.ask-p1', id: 'p' }, { type: 'file', name: 'one.journal.ask-p1', call: 3 }].every((o) => !!asked(o).ask), 'what the hub says is read');
for (const [what, o, re, code = 'wrong-plan'] of [['a frame of a newer hub', { type: 'resize', cols: 80 }, /nobody knows this frame/, 'unknown-frame'], ['a name every object has', { type: 'constructor' }, /nobody knows this frame/, 'unknown-frame'], ['no JSON', '{', /no frame/, 'no-frame'], ['a field too many', { type: 'halt', id: 'p', quickly: true }, /«quickly»/, 'unknown-field'], ['a field missing', { type: 'keys', id: 'k' }, /«bytes»/, 'wrong-field'], ['the number of a screen that is none', { type: 'keys', id: 'k', bytes: 'x', seen: '4' }, /«seen»/, 'wrong-field'], ['a file in another folder', { type: 'file', name: '../one' }, /«name»/, 'wrong-field'], ['a condition nobody knows', { type: 'play', id: 'p', steps: [{ ...step, stands: [{ regex: '.*' }] }] }, /a condition nobody knows: regex/],
  ['a condition with a word more', { type: 'play', id: 'p', steps: [{ ...step, stands: [{ row: { up: 0 }, is: '$', loosely: true }] }] }, /step 1: row: loosely/], ['a step that writes and says nothing must stand', { type: 'play', id: 'p', steps: [{ ...step, stands: [] }] }, /writes without saying/], ['a step that writes and says nothing must stand after', { type: 'play', id: 'p', steps: [{ ...step, then: [] }] }, /must stand after/], ['a step without an end', { type: 'play', id: 'p', steps: [{ ...step, ms: 0 }] }, /how long/]]) ok(re.test(why(o)) && asked(o).refused.code === code, `${what}: refused by name`, JSON.stringify(asked(o)));
ok(['play', 'keys', 'file'].every((k) => W.CAPS.asks.includes(k)) && JSON.stringify(W.CAPS.conditions) === '["row","rows","typed","cursor","nowhere","somewhere","calls"]' && W.CAPS.limits.keys === W.KEYS_MAX && Object.values(W.TOLD).filter((x) => x.kept).length === 10, 'the wrapper can say which frames, conditions and sizes it knows', JSON.stringify(W.CAPS));

console.log('⑤ the Screen view');
{ const row = `a中${'\u{1f44d}\u{1f3fd}'}e\u0301b`, at = (x) => splitAt(row, x); ok(JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7, 9].map((x) => at(x)[1])) === JSON.stringify(['a', '中', '中', '\u{1f44d}\u{1f3fd}', '\u{1f44d}\u{1f3fd}', 'e\u0301', 'b', ' ', ' ']) && [0, 3, 6].every((x) => at(x).join('') === row) && at(9)[0] === `${row}  `, 'the cursor stands on a whole sign, or right of the last one', JSON.stringify([5, 7, 9].map(at))); }
ok(JSON.stringify(foldedRows(['a', '', '', '', '', 'b', '', ' ', ''], 8)) === JSON.stringify([false, false, false, true, true, false, false, false, false]) && foldedRows(Array(200).fill(''), 199).filter((x) => !x).length === 3, 'two hundred empty rows take the place of two, and the cursor’s row is always drawn');
const key = (k, more) => bytesOf({ key: k, ...more });
for (const [what, got, want] of [['named keys', ['Enter', 'Escape', 'Tab', 'Backspace', 'ArrowUp', 'ArrowLeft', 'Home', 'Delete'].map((k) => key(k)), ['\r', '\x1b', '\t', '\x7f', '\x1b[A', '\x1b[D', '\x1b[H', '\x1b[3~']],
  ['with Shift, Alt, Ctrl (a new line in the box is a line feed)', [key('Tab', { shiftKey: true }), key('Enter', { shiftKey: true }), key('ArrowRight', { ctrlKey: true }), key('ArrowUp', { shiftKey: true }), key('x', { ctrlKey: true }), key('S', { ctrlKey: true }), key('p', { altKey: true }), key('p', { altKey: true, code: 'KeyP' }), key('Backspace', { altKey: true }), key('Enter', { altKey: true })], ['\x1b[Z', '\n', '\x1b[1;5C', '\x1b[1;2A', '\x18', '\x13', '\x1bp', '\x1bp', '\x1b\x7f', '\n']],
  ['a Russian and a Greek layout: Ctrl with the letter on the key', [key('с', { ctrlKey: true, code: 'KeyC' }), key('ω', { ctrlKey: true, code: 'KeyV' }), key('с', { code: 'KeyC' })], ['\x03', '\x16', null]],
  ['a sign that Option makes on a Mac is a letter; what the key types without it is a chord', [['@', 'KeyL'], ['|', 'Digit7'], ['≈', 'KeyX'], ['@', 'Semicolon'], ['p', 'KeyP']].map(([k, code]) => bytesOf({ key: k, altKey: true, code }, true)), [null, null, null, null, '\x1bp']],
  ['with any other keyboard Alt and a sign are a chord', [key('.', { altKey: true, code: 'Period' }), key('?', { altKey: true, shiftKey: true, code: 'Slash' }), key('a', { altKey: true, code: 'KeyQ' }), key('с', { altKey: true, code: 'KeyC' }), key('2', { altKey: true, code: 'Numpad2' })], ['\x1b.', '\x1b?', '\x1ba', null, null]],
  ['letters, the browser’s and the app’s keys, an input method’s', [key('a'), key('中'), key('F5'), key('PageUp'), key('PageDown'), key('Tab', { ctrlKey: true }), key('c', { metaKey: true }), key('\\', { ctrlKey: true }), key('V', { ctrlKey: true, shiftKey: true }), key('PageUp', { ctrlKey: true, shiftKey: true }), key('ArrowLeft', { ctrlKey: true, altKey: true }), key('Enter', { isComposing: true }), key('Enter', { keyCode: 229 }), key('constructor'), bytesOf({})], Array(15).fill(null)],
]) ok(JSON.stringify(got) === JSON.stringify(want), what, JSON.stringify(got));
ok(pasteOf('one\r\ntwo\tx') === '\x1b[200~one\ntwo\tx\x1b[201~' && pasteOf('a\x1b[201~\r1\x03\u009b') === '\x1b[200~a[201~\n1\x1b[201~' && pasteOf('\x1b\x07') === '', 'a pasted text cannot end its own mark, nor press a key', JSON.stringify(pasteOf('a\x1b[201~\r1\x03')));

ok(pasteOf('one line', false) === 'one line' && pasteOf('one\ntwo', false) === null && pasteOf('x\r', false) === 'x' && pasteOf('x\n\n', false) === null && pasteOf('a\tb', false) === 'a    b', 'a program that asked for no mark: one line goes in as letters, without the line end behind it, a tab as blanks; several do not');
{ const thumb = '\u{1f44d}\u{1f3fd}', flag = '\u{1f1e9}\u{1f1ea}', got = [['', 'a'], ['ab', 'abc'], ['e', '\u00e9'], [`ok ${thumb}`, 'ok '], [`${flag}x`, flag], ['\u2764\ufe0f', ''], ['\u0e01\u0e33', '\u0e01'], ['cna', 'can'], [flag, `${flag}!`]].map(([a, b]) => changed(a, b)), want = [[0, 'a'], [0, 'c'], [1, '\u00e9'], [1, ''], [1, ''], [1, ''], [1, '\u0e01'], [2, 'an'], [0, '!']];
  ok(JSON.stringify(got) === JSON.stringify(want), 'a letter the keyboard changes afterwards: so many whole signs are taken back, so many letters are new', JSON.stringify(got)); }
{ const zwj = '\u200d', face = `\u{1f469}${zwj}\u{1f680}`, fire = `\u2764\ufe0f${zwj}\u{1f525}`, persian = '\u0645\u06cc\u200c\u062e\u0648\u0627\u0647\u0645';
  ok([face, fire, persian, 'plain \u4e2d'].every((s) => hidden(s) === s) && hidden(`rm a${zwj}b`) === 'rm a⟦U+200D⟧b' && hidden(`a ${zwj} b`) === 'a ⟦U+200D⟧ b' && hidden(`\u4e2d${zwj}x`) === '\u4e2d⟦U+200D⟧x' && hidden('\u202ex') === '⟦U+202E⟧x', 'a sign nobody sees stands as its number, but where a face or a script needs it', JSON.stringify([face, `rm a${zwj}b`].map(hidden))); }
ok(facesOf(['g', 'o', '\n', '\r', '\x1b[A', '\x03', '\x1b[1;5C', '\x1b[Z', '\x1bp', '\x1b[200~a\nb\x1b[201~']) === 'go Shift+Enter Enter ↑ Ctrl+C Ctrl+→ Shift+Tab Alt+P a b' && facesOf(['x'.repeat(400), '\r']) === `${'x'.repeat(300)} … ${'x'.repeat(54)} Enter` && facesOf(['\x03', ' ', '\x7f\x7f\u00e9', '\x1b[200~  \x1b[201~']) === 'Ctrl+C ␣ ⌫ ⌫ \u00e9', 'what was not pressed is said as a person reads it, a long text cut in its middle, a lone blank seen', facesOf(['g', 'o', '\n', '\r', '\x1b[A', '\x03', '\x1b[1;5C', '\x1b[Z', '\x1bp', '\x1b[200~a\nb\x1b[201~']));

console.log('⑥ nothing of a program');
for (const f of ['data/bin/interactive-wrapper.js', 'src/interactive-words.js', 'src/server/interactive-session.js']) { const code = fs.readFileSync(path.join(HERE, '..', f), 'utf8').split('\n').map((l) => l.replace(/^\s*(\/\/|\*|\/\*\*).*$/, '').replace(/\s\/\/ .*$/, '')).join('\n'), odd = /claude|anthropic|permission|sessionstart|pretooluse|messagedisplay|dialog|effort|queued/i.exec(code); ok(code.length > 4000 && !odd, `${f} names no program, no call and no word of a screen`, odd && code.slice(Math.max(0, odd.index - 60), odd.index + 60)); }

console.log('⑦ RED');
const lost = await Promise.all(Array.from({ length: 12 }, (_, i) => played('late', { drop: i + 2 }))), dull = await played('widths', { widths: false });
{ const src = fs.readFileSync(require.resolve('../src/interactive-words.js'), 'utf8'), R = mutantCopies('interactive-words', path.join(HERE, '..')).load('src/interactive-words.js', anchored(src, "    if (first && s.write.length && standing(s.then, screen, held).ok) return { end: 'stopped', step: p.k + 1, why: 'stood', at: 0, wrote: p.wrote };\n", '', 'what stood before is not asked'), 'stood'), p = R.begin('p', [{ stands: [{ row: { up: 0 }, begins: '$' }], write: ['x'], then: [{ row: { up: 0 }, is: '$' }], ms: 9 }], 0); R.look(p, at('$'), 0, 0); const end = R.look(p, at('$'), 0, 1); ok(end.end === 'done', 'a step that does not ask it first says «done» where its key did nothing', JSON.stringify(end)); }
ok(lost.filter((r) => r.wrong > 0).length > 3, 'a change that is left out is seen, but where the next one paints the same rows', lost.map((r) => r.wrong).join()); ok(dull.seen < dull.want, 'with the emulator’s own widths the recorded screens are not met', JSON.stringify(dull));
report();
