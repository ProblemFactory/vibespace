// /clear begins a new conversation with a new id; /compact keeps the id and leaves a short beginning.
export default {
  model: ({ n }) => [{ text: `ok ${n}` }],
  async drive(a) {
    await a.ready(); await a.ask('hello'); await a.until(() => a.came('Stop').length, 'the end'); await a.rest(); const first = a.record().sessionId;
    await a.type('/clear'); await a.rest(); a.key('enter'); await a.until(() => a.came('SessionStart').length === 2, 'the new conversation'); await a.rest(); a.snap('clear');
    const id = a.came('SessionStart')[1].body.session_id; a.holds('a new id, in the call and in the record', id !== first && a.record().sessionId === id);
    await a.ask('hello again'); await a.until(() => a.came('Stop').length === 2, 'the end'); await a.rest();
    await a.type('/compact'); await a.rest(); a.key('enter'); await a.until(() => a.came('PostCompact').length, 'shortened'); await a.rest(); a.snap('compact'); a.holds('the id stays', a.record().sessionId === id);
  },
};
