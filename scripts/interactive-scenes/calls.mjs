// The calls over loopback http, held, answered, let go, and a door that refuses, breaks off or says nothing: the person's answer in
// the terminal always stands, only a reply of ours answers without it.
export default {
  model: ({ u }) => { const m = /go (\w)$/.exec(u); return m ? [{ tool: 'Bash', input: { command: `touch t${m[1]}.txt && echo ran-${m[1]}`, description: 'Make it' } }] : null; },
  async drive(a) {
    let door = 'hold'; a.onCall('PermissionRequest', (c) => { if (door === 'refuse') c.refuse(401); else if (door === 'break') c.break(); return door === 'empty' ? undefined : a.HOLD; });
    await a.ready();
    for (const [x, how, answer] of [['Y', 'hold', '1'], ['N', 'hold', '4'], ['E', 'hold', 'esc'], ['A', 'hold', 'reply'], ['F', 'refuse', '1'], ['D', 'break', '1'], ['O', 'empty', '1']]) {
      door = how; await a.ask(`go ${x}`); await a.until(a.dialog, `the dialog ${x}`); await a.rest(); a.snap(`dialog-${x}`); const c = a.came('PermissionRequest').pop();
      if (answer === 'reply') c.reply(a.allow()); else if (answer === 'esc') a.key('esc'); else { await a.type(answer); a.key('enter'); }
      await a.until(() => !a.dialog(), `the answer ${x}`); await a.rest(); a.snap(`after-${x}`);
      if (how === 'hold' && x !== 'A') a.holds(`${x}: the held call is ${x === 'Y' ? 'still open' : 'closed by the program'}`, c.open === (x === 'Y'));
      a.key('ctrl+c'); await a.pause(1200); await a.rest();
    }
  },
};
