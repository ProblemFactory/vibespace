// The call is held while the person answers in the terminal: a yes leaves it open, a no and Esc close it.
export default {
  model: ({ u }) => { const m = /go (\w)$/.exec(u); return m ? [{ tool: 'Bash', input: { command: `touch t${m[1]}.txt && echo ran-${m[1]}`, description: 'Make it' } }] : null; },
  async drive(a) {
    await a.ready(); a.snap('start'); a.onCall('PermissionRequest', () => a.HOLD);
    for (const [x, answer] of [['Y', '1'], ['N', '4'], ['E', 'esc']]) {
      await a.ask(`go ${x}`); await a.until(a.dialog, `the dialog ${x}`); const c = a.came('PermissionRequest').pop();
      if (answer === 'esc') a.key('esc'); else { await a.type(answer); a.key('enter'); }
      await a.until(() => !a.dialog(), `the answer ${x}`); await a.rest(); a.snap(`after-${x}`);
      a.holds(`${x}: the held call is ${x === 'Y' ? 'still open' : 'closed by the program'}`, c.open === (x === 'Y') && (c.by === null) === (x === 'Y'));
    }
  },
};
