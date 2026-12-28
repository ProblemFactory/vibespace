// THE SECOND LOT: keys that arrive in one piece, as a slow link brings them; a sign at the end of a text that the program keeps; a picture by its path.
import fs from 'node:fs';
import path from 'node:path';
import { asks, bash, boxOf, clearBox, idle, maybe, seen, send } from '../lib/interactive-wanted.mjs';
export default {
  async drive(a) {
    await a.ready();
    for (const [x, bytes, want] of [['letters', 'two words', 'two words'], ['erased', 'abcdef\x7f\x7fgh', 'abcdgh'], ['erased-many', `${'x'.repeat(30)}${'\x7f'.repeat(30)}kept`, 'kept'], ['arrows', 'ac\x1b[Db', 'abc'], ['chords', 'first\nsecond', 'first']]) { a.write(bytes); await a.pause(400); await seen(a, x); a.verdict(`${x}: the box holds «${want}»`, boxOf(a) === want); await clearBox(a); }
    const n = a.asked().length; await a.type('it ends in \\'); await a.rest(); a.key('enter'); await a.pause(700); await seen(a, 'backslash-enter'); a.verdict('Enter behind a \\ sends', a.asked().length > n); await idle(a); await clearBox(a); const m = a.asked().length;
    await a.type('it ends in \\'); await a.rest(); a.key('send now'); await a.pause(700); await seen(a, 'backslash-chord'); a.verdict('Ctrl+X Ctrl+S behind a \\ sends', a.asked().length > m);
  },
};
/** the keys with Alt, an Esc and the key in one write; then an Esc alone and a letter so many ms behind it: from which distance on are they two? */
export const alt = {
  model: ({ u }) => (/go Y$/.test(u) ? [bash('touch tY.txt && echo ran-Y')] : null),
  async drive(a) {
    const under = () => { const rows = a.screen(); return (rows[rows.findLastIndex((r) => /^\$/.test(r)) + 1] || '').trim(); }; await a.ready();
    for (const [x, keys, want] of [['alt-b', ['one two', '\x1bb', 'X'], 'one Xtwo'], ['alt-d', ['one two', '\x1bb', '\x1bd'], 'one'], ['alt-backspace', ['one two', '\x1b\x7f'], 'one'], ['alt-enter', ['one', '\x1b\r', 'two'], 'one']]) {
      const n = a.asked().length; for (const k of keys) { a.write(k); await a.pause(250); await a.rest(); } await seen(a, x); a.verdict(`${x}: the first row of the box holds «${want}»`, boxOf(a) === want); a.verdict(`${x}: nothing was sent`, a.asked().length === n); if (x === 'alt-enter') a.verdict('alt-enter: a second row holds «two»', under() === 'two'); await idle(a); await clearBox(a);
    }
    await a.type('one'); a.key('ctrl+j'); await a.type('two'); await seen(a, 'line-feed'); a.verdict('line-feed: a second row holds «two»', under() === 'two'); await clearBox(a);
    for (const ms of [5, 30, 80, 200]) { await a.type('abc'); await a.rest(); a.key('esc'); await a.sleep(a.real ? ms : ms * 6); a.write('d'); await a.pause(400); await seen(a, `esc-${ms}`); a.verdict(`an Esc and a letter ${ms} ms behind it are two keys`, boxOf(a) === 'abcd'); await clearBox(a); }
    // Shift+Enter sends a line feed: over a list that is open it must be no answer
    await send(a, 'go Y'); if (!await asks(a, 0)) { a.verdict('the question about a command comes', false); return; } a.snap('dialog'); a.key('ctrl+j'); await a.pause(700); await seen(a, 'dialog-line-feed'); a.verdict('a line feed over an open list leaves it open', a.dialog()); if (!a.dialog()) return;
    await a.type('1'); await a.rest(); a.key('ctrl+j'); await a.pause(700); await seen(a, 'dialog-number-line-feed'); a.verdict('a number and a line feed leave the list open', a.dialog()); if (a.dialog()) a.key('enter'); await idle(a); await seen(a, 'dialog-end'); a.verdict('the command ran', a.has(/ran-Y/));
  },
};
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
export const picture = {
  async drive(a) {
    const file = path.join(a.PROJ, 'dot.png'); fs.writeFileSync(file, Buffer.from(PNG, 'base64')); await a.ready(); a.paste(file); await a.pause(1000); await seen(a, 'pasted'); a.verdict('the box names a picture', /\[Image #1\]/.test(boxOf(a) || '')); await a.type(' look at it'); await a.rest(); a.snap('typed');
    const n = a.asked().length; a.key('enter'); await maybe(a, () => a.asked().length > n); await idle(a); await seen(a, 'end'); const last = a.asked().at(-1); a.verdict('the model gets the picture', !!last && JSON.stringify(last.body.messages).includes('"type":"image"')); await send(a, 'and now'); await idle(a);
  },
};
