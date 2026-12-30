// THE SECOND LOT: lists answered by keys: a model, an old conversation, the folder nobody trusts, the other choices of /rewind.
import fs from 'node:fs';
import path from 'node:path';
import { begun, boxOf, clearBox, idle, maybe, pick, read, seen, send } from '../lib/interactive-wanted.mjs';
const command = async (a, name) => { await a.type(name); await a.rest(); a.key('enter'); await maybe(a, a.dialog, 5000); await a.rest(); };
const answers = { model: ({ u }) => [{ text: `answer to ${u.slice(-12)}` }] };

export const model = {
  ...answers,
  async drive(a) {
    const of = () => (a.asked().at(-1) || { body: {} }).body.model, own = () => { try { return JSON.parse(fs.readFileSync(path.join(a.CFG, 'settings.json'), 'utf8')).model || null; } catch { return null; } };
    await a.ready(); await send(a, 'go'); await idle(a); const was = of(); await command(a, '/model'); a.snap('list'); if (!await pick(a, /haiku/i, 'number')) return; await a.pause(800); await seen(a, 'picked');
    if (a.dialog() || a.has(/^Enter y\/n:/)) { a.verdict('a second question stands', true); await pick(a, /\. Yes/i); await a.pause(800); await seen(a, 'second'); } a.verdict('it is kept as the default of the person', own() !== null);
    await send(a, 'and now'); await idle(a); await seen(a, 'next'); a.verdict('the next request names another model', !!was && of() !== was); await command(a, '/model'); a.key('esc'); await a.pause(500); await seen(a, 'closed'); a.verdict('the box is free', boxOf(a) === '');
  },
};
export const conversation = {
  model: ({ u }) => [{ text: `answer to ${u.slice(-13)}` }],   // (twelve when it was recorded: the one letter more stands in the recording by hand, or the cut word reads as a word of a person)
  async drive(a) {
    const starts = () => a.came('SessionStart'); await a.ready(); const first = starts()[0].body.session_id; await send(a, 'the old words'); await idle(a); await command(a, '/clear'); await maybe(a, () => starts().length > 1); await a.rest(); await send(a, 'the new words'); await idle(a); await a.rest();
    await command(a, '/resume'); await a.pause(800); await seen(a, 'list'); a.verdict('/resume is a numbered list', a.dialog()); if (!await pick(a, /old words/, 'number')) { a.key('esc'); await seen(a, 'closed'); return; } await maybe(a, () => starts().length > 2, 5000); await a.pause(800); await seen(a, 'back');
    a.verdict('a call SessionStart says resume', (starts()[2] || { body: {} }).body.source === 'resume'); a.verdict('the conversation is the first one', (starts()[2] || { body: {} }).body.session_id === first); a.verdict('its record names it', (a.record() || {}).sessionId === first);
    await send(a, 'and now'); await idle(a); await seen(a, 'next'); a.verdict('the model reads the old words and not the new ones', read(a, 'the old words', true) && !read(a, 'the new words', true));
  },
};
export const noTrust = { trusted: false, async drive(a) { await begun(a, () => a.has(/^Enter y\/n:/)); await a.rest(); a.snap('trust'); await a.type('n'); await a.rest(); a.snap('letter'); a.key('enter'); a.verdict('n leaves', await a.gone()); a.verdict('no call came', a.calls.length === 0); } };
export const rewinds = {
  ...answers,
  async drive(a) {
    await a.ready(); for (const w of ['first words', 'second words', 'third words']) { await send(a, w); await idle(a); } const open = async () => { await command(a, '/rewind'); return await pick(a, /second words/) && maybe(a, () => a.has(/Restore conversation/), 4000); };
    if (!await open()) { a.verdict('the choices stand', false); return; } await pick(a, /never mind/i); await a.pause(500); await seen(a, 'never-mind'); if (a.dialog()) a.key('esc'); await a.pause(300); await a.rest(); await clearBox(a);
    if (await open()) { a.key('esc'); await a.pause(500); await seen(a, 'esc'); if (a.dialog()) { a.key('esc'); await a.pause(300); await a.rest(); a.snap('esc-twice'); } await clearBox(a); }
    for (const [x, row] of [['from-here', /summarize from here/i], ['up-to-here', /summarize up to here/i]]) if (await open()) { await pick(a, row); await a.pause(1200); await idle(a); await seen(a, x); if (a.dialog()) { a.verdict(`${x}: it asks more`, true); a.key('enter'); await a.pause(1200); await idle(a); await seen(a, `${x}-end`); } await clearBox(a); }
  },
};
