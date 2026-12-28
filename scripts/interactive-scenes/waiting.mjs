// THE SECOND LOT: messages that wait: two of them, one taken back, one that comes between two steps of a turn.
import { bash, boxOf, clearBox, idle, maybe, read, results, seen, send } from '../lib/interactive-wanted.mjs';
const talk = { model: ({ n }) => (n === 1 ? [{ text: ['The first words. ', { hold: 'more' }, 'The late words.'] }] : [{ text: `answer ${n}` }]) };
const wait = async (a, words) => { await a.type(words); await a.rest(); a.key('queue'); await a.pause(300); await a.rest(); };

export const two = {
  ...talk,
  async drive(a) {
    await a.ready(); await send(a, 'go'); await maybe(a, () => a.has(/The first words/)); await wait(a, 'waiting one'); a.snap('one'); await wait(a, 'waiting two'); a.snap('two'); a.verdict('a call UserPromptSubmit came for each', a.came('UserPromptSubmit').length === 3);
    a.release('more'); await maybe(a, () => a.asked().length > 1); a.verdict('both go in one request', read(a, 'waiting one') && read(a, 'waiting two')); await idle(a); await a.pause(500); await seen(a, 'end');
    a.verdict('the model was asked twice', a.asked().length === 2); a.verdict('the last request holds both', read(a, 'waiting one', true) && read(a, 'waiting two', true));
  },
};
/** the arrow up over a waiting message: does it come back into the box, and is it out of the queue then? */
export const back = {
  ...talk,
  async drive(a) {
    await a.ready(); await send(a, 'go'); await maybe(a, () => a.has(/The first words/)); await wait(a, 'waiting one'); await wait(a, 'waiting two'); a.key('up'); await a.pause(400); await seen(a, 'up'); a.verdict('the last one alone is in the box', boxOf(a) === 'waiting two'); a.verdict('nothing waits any more', !a.has(/^Queued/));
    await clearBox(a); await seen(a, 'emptied'); a.release('more'); await idle(a); await a.pause(500); await seen(a, 'end'); a.verdict('the model was asked for what was taken back', read(a, 'waiting two', true));
  },
};
/** a message sent while a command runs: the next step of the same turn carries it. Where does it stand on the screen, and in the request? */
export const between = {
  model: ({ n }) => (n === 1 ? [{ text: 'I run it.' }, bash('sleep 6 && echo ran-b')] : n === 2 ? [{ text: ['I read it. ', { hold: 'more' }, 'Done.'] }] : [{ text: `answer ${n}` }]),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.allow()); await a.ready(); await send(a, 'go'); await maybe(a, () => a.came('PermissionRequest').length); await a.pause(1200); await wait(a, 'words in between'); a.snap('waiting'); a.verdict('it waits', a.has(/^Queued/)); await maybe(a, () => a.asked().length > 1, 12000); await a.pause(500); await seen(a, 'taken');
    const last = (a.asked().at(-1).body.messages.filter((m) => m.role === 'user').at(-1) || {}).content, texts = Array.isArray(last) ? last.filter((c) => c.type === 'text').map((c) => c.text) : [String(last)];
    a.verdict('the next step carries it', texts.some((t) => t.includes('words in between'))); a.verdict('beside the result of the command', /ran-b/.test(results(a))); a.verdict('letter for letter, with no words of the program round it', texts.includes('words in between'));
    a.release('more'); await idle(a); await a.pause(500); await seen(a, 'end'); a.verdict('it made no turn of its own', a.asked().length === 2);
  },
};
