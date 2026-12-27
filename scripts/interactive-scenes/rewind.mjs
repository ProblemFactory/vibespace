// The list of /rewind, its page of choices, the words back in the box; the next message goes on from there.
export default {
  model: ({ u }) => [{ text: `reply to ${u.slice(-20)}` }],
  async drive(a) {
    const say = async (words) => { const n = a.came('Stop').length; await a.ask(words); await a.until(() => a.came('Stop').length > n, `the end of ${words}`); await a.rest(); };
    await a.ready(); for (const w of ['first words', 'second words', 'third words']) await say(w);
    await a.type('/rewind'); await a.rest(); a.key('enter'); await a.until(a.dialog, 'the list'); await a.rest(); a.snap('list');
    await a.type('2'); a.key('enter'); await a.until(() => a.has(/Restore conversation/), 'the choices'); await a.rest(); a.snap('confirm'); const rows = a.rows.length;
    await a.type('1'); a.key('enter'); await a.until(() => !a.dialog(), 'back'); await a.rest(); a.snap('rewound'); a.holds('the rewind itself writes no row', a.rows.length === rows);
    a.key('ctrl+c'); await a.pause(1200); await a.rest(); await say('fourth, another way'); a.holds('asked with one earlier reply', a.asked().pop().body.messages.filter((m) => m.role === 'assistant').length === 1);
  },
};
