// A long turn, then a request the account's limit refuses.
export default {
  model: ({ n }) => (n === 1 ? [{ text: Array.from({ length: 400 }, (_, i) => `word${i} and some more text ${i % 12 === 11 ? '\n\n' : ''}`) }]
    : { status: 429, headers: { 'retry-after': '3600' }, body: { type: 'error', error: { type: 'rate_limit_error', message: 'made limit' } } }),
  async drive(a) {
    await a.ready(); await a.ask('write a lot'); await a.until(() => a.came('Stop').length, 'the end'); await a.rest(); a.snap('long');
    await a.ask('and more'); await a.until(() => a.came('StopFailure').length, 'the wall'); await a.rest(); a.snap('wall');
  },
};
