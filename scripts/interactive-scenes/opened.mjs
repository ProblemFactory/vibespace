// THE SECOND LOT: the starts of a conversation: an old one opened again, a branch of it, every permission mode, a person's own settings that close our calls, their status line.
import { asks, bash, begun, boxOf, idle, maybe, pick, colour, read, seen, send } from '../lib/interactive-wanted.mjs';
const ID = '10b1c520-0000-4000-8000-0000000000a1', NEXT = '10b1c520-0000-4000-8000-0000000000a2', make = bash('touch o.txt && echo ran-o');
const evs = (a) => [...new Set(a.calls.map((c) => c.ev))].join(', ');

/** the conversation that is opened again: played first in the same made-up world, by a start with an id of ours */
const before = {
  args: ['--permission-mode', 'default', '--session-id', ID], model: ({ n }) => (n === 1 ? [{ text: 'I make it.' }, make] : [{ text: `an old answer ${n}` }]),
  async drive(a) { a.onCall('PermissionRequest', () => a.allow()); await a.ready(); await send(a, 'the first old words'); await idle(a); await send(a, 'the second old words'); await idle(a); await a.rest(); await a.type('/exit'); await a.rest(); a.key('enter'); await a.gone(); },
};
const again = (args, id) => ({
  before, args, model: () => [{ text: 'a new answer' }],
  async drive(a) {
    await begun(a, () => a.came('SessionStart').length); await begun(a, () => boxOf(a) !== null); await a.pause(1000); await seen(a, 'opened'); const c = a.came('SessionStart')[0]; a.verdict('our first call comes', !!c); if (!c) return;
    a.verdict('it says resume', c.body.source === 'resume'); a.verdict('the conversation has the id we named', c.body.session_id === id); a.verdict('its record names the same one', (a.record() || {}).sessionId === id);
    await send(a, 'new words'); await idle(a); await seen(a, 'next'); a.verdict('the model reads the old words', read(a, 'the first old words', true) && read(a, 'the second old words', true)); a.verdict('the calls name the same conversation', a.calls.every((x) => x.body.session_id === id));
  },
});
export const resume = again(['--permission-mode', 'default', '--resume', ID], ID), fork = again(['--permission-mode', 'default', '--resume', ID, '--fork-session', '--session-id', NEXT], NEXT);

/** a start in this mode, a page before it answered, then a command and a question; `closed` = the start's calls may never come */
const start = (mode, more = {}) => ({
  args: ['--permission-mode', mode], model: ({ u }) => (/go make$/.test(u) ? [make] : /go question$/.test(u) ? [colour] : [{ text: 'done with it' }]),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await begun(a, () => a.has(/^\$/) || a.has(/^(?:Select with numbers|Enter y\/n:)/)); await a.pause(1200); await seen(a, 'start');
    if (boxOf(a) === null) { a.verdict('a page stands before the start', true); await pick(a, /accept|yes|continue/i, 'page-number'); await begun(a, () => boxOf(a) !== null); await a.pause(1200); await seen(a, 'behind-the-page'); }
    a.verdict('the call SessionStart came', a.came('SessionStart').length > 0);
    for (const x of ['make', 'question']) {
      const n = a.came('PermissionRequest').length, ends = a.came('Stop').length; if (!await send(a, `go ${x}`)) continue; await maybe(a, () => a.came('PermissionRequest').length > n || a.dialog() || a.came('Stop').length > ends, 5000); await a.pause(600); await seen(a, x);
      a.verdict(`${x}: a call asks for a permission`, a.came('PermissionRequest').length > n); a.verdict(`${x}: a dialog stands`, a.dialog());
      if (a.dialog()) await pick(a, x === 'make' ? /^\d+\. Yes$/ : /Blue/); await idle(a); await seen(a, `${x}-end`);
    }
    a.verdict(`the calls that came: ${evs(a)}`, true);
  }, ...more,
});
export const bypass = start('bypassPermissions'), auto = start('auto'), dontAsk = start('dontAsk'), plan = start('plan');
/** the person's own settings close our calls: all of them, or those over http alone (the first call is a command) */
export const callsOff = start('default', { own: { disableAllHooks: true } }), callsListed = start('default', { own: { allowedHttpHookUrls: ['https://made.example/*'] } });
/** the person's own status line, beginning with the sign of the box row */
export const statusLine = {
  own: { statusLine: { type: 'command', command: 'echo "$ a made status line"; echo "its second row"' } }, model: ({ n }) => (n === 1 ? [{ text: ['Words. ', { hold: 'on' }, 'More.'] }, make] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); await a.pause(1000); await seen(a, 'start'); await a.type('words of mine'); await a.rest(); a.snap('typed'); a.key('enter'); await maybe(a, () => a.has(/Words\./)); await seen(a, 'busy'); a.release('on');
    const c = await asks(a, 0); await seen(a, 'asks'); if (c) c.reply(a.allow()); await idle(a); await a.pause(500); await seen(a, 'end');
  },
};
