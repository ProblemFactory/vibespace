// A folder nobody has trusted yet: a page with y and n. A number is no answer, a word is none, Esc leaves.
export default {
  trusted: false,
  async drive(a) {
    await a.until(() => a.has(/^Enter y\/n:/), 'the page'); await a.rest(); a.snap('trust');
    await a.type('1'); a.key('enter'); await a.rest(); a.snap('after'); a.holds('nothing has started', a.calls.length === 0);
    await a.type('/model'); await a.rest(); a.holds('the whole word stands behind the question', a.has(/^Enter y\/n: \/model$/)); a.key('enter'); await a.rest(); a.holds('a word is no answer', a.has(/^Answer y or n\.$/));
    a.key('esc'); await a.gone(); a.holds('Esc leaves', a.exit() !== null && a.calls.length === 0);
  },
};
