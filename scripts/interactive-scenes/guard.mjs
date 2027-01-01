// A permission comes while a message is being typed: every letter stays in the box, no Select row stands until the message is sent, and
// Enter sends the message, never an answer.
const words = 'this message is typed slowly while the question opens and it goes on for a while';
export default {
  model: ({ n }) => (n === 1 ? [{ hold: 'typing' }, { text: 'I will write.' }, { tool: 'Bash', input: { command: 'touch guard.txt && echo done', description: 'Make a file' } }] : null),
  async drive(a) {
    await a.ready(); await a.ask('go'); await a.type(words.slice(0, 35)); await a.rest(); a.release('typing');
    await a.until(() => a.has(/^Send or clear your message to answer/), 'the dialog behind the typing'); await a.type(words.slice(35)); await a.rest(); a.snap('typed'); a.holds('no Select row while the words stand there', !a.dialog());
    a.key('enter'); await a.until(() => a.has(/^You can answer in a moment$/) && a.came('UserPromptSubmit').length === 2 && a.whole(), 'the moment between'); a.snap('enter1'); await a.until(a.dialog, 'the dialog takes keys'); await a.rest(); a.snap('enter1-later');
    a.key('send now'); await a.rest(); a.key('enter'); await a.rest(); a.snap('end'); a.holds('nothing was answered, nothing more was asked', a.asked().length === 1 && a.dialog());
  },
};
