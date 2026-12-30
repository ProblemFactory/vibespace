// THE SECOND LOT: the ends a person makes: /exit, the same while nobody answers our last call, Ctrl+C in a dialog, in a turn and twice at rest.
import { amid, asks, bash, clearBox, idle, maybe, seen, send } from '../lib/interactive-wanted.mjs';
const exits = (held) => ({
  async drive(a) {
    if (held) a.onCall('SessionEnd', () => a.HOLD); await a.ready(); await send(a, 'go'); await idle(a); await a.type('/exit'); await a.rest(); a.snap('typed'); const T0 = a.now(); a.key('enter'); a.verdict('it ends', await a.gone(held ? 20000 * a.pace : 20000)); const s1 = 1000 * a.pace, ms = a.now() - T0; await a.sleep(50); a.snap('left');
    a.verdict('its record is gone', a.record() === null); a.verdict('a call SessionEnd came', a.came('SessionEnd').length === 1); if (held) for (const s of [1, 2, 5, 10]) a.verdict(`it waited more than ${s} s for our answer`, ms > s * s1);
  },
});
export const exit = exits(false), exitHeld = exits(true);
export const ctrlC = {
  model: ({ u }) => (/go make$/.test(u) ? [bash('touch c.txt && echo ran-c')] : /go talk$/.test(u) ? [{ text: ['The first words. ', { hold: 'more' }, 'Late.'] }] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); await send(a, 'go make'); await asks(a, 0); a.key('ctrl+c'); await a.pause(1300); await seen(a, 'in-a-dialog'); a.verdict('the dialog is gone', !a.dialog()); if (a.dialog()) a.key('esc'); await idle(a); await a.rest(); await clearBox(a); if (a.exit()) return;
    await send(a, 'go talk'); await maybe(a, () => a.has(/The first words/)); a.key('ctrl+c'); await a.pause(1300); await seen(a, 'in-a-turn'); a.verdict('the turn is stopped', a.came('Interrupt').length > 0); a.release('more'); await idle(a); await a.rest(); await clearBox(a); if (a.exit()) return;
    a.key('ctrl+c'); await amid(a, 'once', 200, () => a.has(/^ctrl\+c again to exit$/)); a.verdict('one at rest does not end it', !a.exit()); a.key('ctrl+c'); a.verdict('two at rest end it', await a.gone(5000)); a.verdict('its record is gone', a.record() === null);
  },
};
