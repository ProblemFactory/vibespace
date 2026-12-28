// THE SECOND LOT: Stop, in every state a person can press it: over an open ask, behind the first words, in a tool, with a message waiting, too late.
import { bash, busy, clearBox, boxOf, asks, colour, idle, maybe, planSteps, read, results, seen, send } from '../lib/interactive-wanted.mjs';
const halt = (message) => ({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'deny', message, interrupt: true } } });
const stops = (a) => a.came('Interrupt').length;

/** the reply «no, and stop the turn» to the held call: a command, one whose dialog does not stand yet, a question, a plan */
export const ask = {
  model: (x) => (/go bash$/.test(x.u) ? [bash('touch s.txt && echo ran-s')] : /go early$/.test(x.u) ? [bash('touch t.txt && echo ran-t')] : /go question$/.test(x.u) ? [colour] : planSteps(x) || [{ text: 'I go on.' }]),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready();
    for (const x of ['bash', 'early', 'question', 'plan']) {
      const n = a.came('PermissionRequest').length, i = stops(a); await send(a, `go ${x}`); const c = await asks(a, n, x !== 'early'); if (!c) { a.verdict(`${x}: it asks`, false); break; }
      const m = a.asked().length; c.reply(halt('stopped by the person')); await idle(a); await a.pause(500); await seen(a, x);
      a.verdict(`${x}: the dialog is gone`, !a.dialog()); a.verdict(`${x}: the model is not asked again`, a.asked().length === m); a.verdict(`${x}: the call Interrupt came`, stops(a) > i); a.verdict(`${x}: the record says idle`, !busy(a)); a.verdict(`${x}: the box is empty`, boxOf(a) === '');
      await clearBox(a); if (a.dialog()) { a.key('esc'); await idle(a); }
    }
    await send(a, 'and what now'); await idle(a); await seen(a, 'next'); a.verdict('the words of the stop reach the model with the next message', read(a, 'stopped by the person', true));
  },
};
/** one Esc behind the first words of a reply */
export const words = {
  model: ({ n }) => (n === 1 ? [{ text: ['The first words. ', { hold: 'more' }, 'The late words.'] }] : null),
  async drive(a) {
    await a.ready(); await send(a, 'go'); await seen(a, 'speaking', () => a.has(/The first words/)); a.key('esc'); await maybe(a, () => stops(a)); await idle(a); await seen(a, 'stopped');
    a.verdict('the call Interrupt came', stops(a) > 0); a.verdict('the words went back into the box', !!boxOf(a)); await clearBox(a);
    await send(a, 'and now'); await idle(a); await seen(a, 'next'); a.verdict('the model reads the half reply', read(a, 'The first words', true)); a.verdict('and that a person stopped it', read(a, 'interrupted by user', true));
  },
};
/** one Esc while a command runs */
export const tool = {
  model: ({ n }) => (n === 1 ? [{ text: 'I run it.' }, bash('echo began && sleep 25 && echo ended')] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.allow()); await a.ready(); await send(a, 'go'); await maybe(a, () => a.came('PermissionRequest').length); await a.pause(2500); await seen(a, 'running'); a.key('esc'); await maybe(a, () => stops(a)); await idle(a); await seen(a, 'stopped');
    a.verdict('the call Interrupt came', stops(a) > 0); a.verdict('a call PostToolUse came', a.came('PostToolUse').length > 0); a.verdict('the words went back into the box', !!boxOf(a)); a.verdict('the model was not asked again', a.asked().length === 1); await clearBox(a);
    await send(a, 'and now'); await idle(a); await seen(a, 'next'); a.verdict('the model reads what the command had said', /began/.test(results(a)));
  },
};
/** one Esc behind the first words while a message waits: does the waiting one go by itself? */
export const queue = {
  model: ({ n }) => (n === 1 ? [{ text: ['The first words. ', { hold: 'more' }, 'The late words.'] }] : [{ text: `answer ${n}` }]),
  async drive(a) {
    await a.ready(); await send(a, 'go'); await maybe(a, () => a.has(/The first words/)); await a.type('the waiting one'); await a.rest(); a.key('queue'); await seen(a, 'waiting', () => a.has(/^Queued/)); a.key('esc'); await maybe(a, () => stops(a));
    const on = await maybe(a, () => a.asked().length > 1, 3000); await idle(a); await seen(a, 'stopped'); a.verdict('the waiting message goes by itself', on); a.verdict('it stands in the box', /the waiting one/.test(boxOf(a) || '')); a.verdict('the call Interrupt came', stops(a) > 0);
  },
};
/** the Esc of a Stop that comes when the turn is over: over an empty box, over words, twice */
export const late = {
  async drive(a) {
    await a.ready(); await send(a, 'go'); await idle(a); a.key('esc'); await a.pause(700); await seen(a, 'empty-box'); a.verdict('a call Interrupt came at rest', stops(a) > 0); await a.pause(1500);
    await a.type('words of mine'); await a.rest(); a.key('esc'); await a.pause(700); await seen(a, 'over-words'); a.verdict('the words stand', boxOf(a) === 'words of mine'); await a.pause(2500); await seen(a, 'over-words-later'); await clearBox(a);
    a.key('esc'); await a.sleep(150); a.key('esc'); await a.pause(700); await seen(a, 'twice'); if (a.dialog()) { a.key('esc'); await seen(a, 'twice-closed'); }
  },
};
/** Esc in a running turn while unsent words stand in the box: does it empty the box, or stop the turn? */
export const draft = {
  model: ({ n }) => (n === 1 ? [{ text: ['The first words. ', { hold: 'more' }, 'The late words.'] }] : null),
  async drive(a) {
    await a.ready(); await send(a, 'go'); await maybe(a, () => a.has(/The first words/)); await a.type('words of mine'); await a.rest(); a.key('esc'); await a.pause(1500); await seen(a, 'once');
    a.verdict('one Esc stopped the turn', stops(a) > 0 && !busy(a)); a.verdict('the words stand', boxOf(a) === 'words of mine'); if (!busy(a)) return;
    await a.pause(2000); a.key('esc'); await maybe(a, () => stops(a), 3000); await seen(a, 'twice'); a.verdict('the second one stopped it', stops(a) > 0);
  },
};
