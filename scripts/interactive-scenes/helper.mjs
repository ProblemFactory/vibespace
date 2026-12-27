// A helper beside the turn needs a permission: the dialog comes only when our call has ended without an answer.
const who = (body) => (/HELPER TASK (\w)/.exec(JSON.stringify(((body || {}).messages || [])[0] || '')) || [])[1];
export default {
  order: false,
  model({ u, body, state }) {
    const h = who(body); if (h) { state[h] = (state[h] || 0) + 1; return state[h] === 1 ? [{ text: 'I make it.' }, { tool: 'Bash', input: { command: `touch h${h}.txt && echo made-${h}`, description: 'Make a file' } }] : [{ text: `helper ${h} is done` }]; }
    const m = /go (\w)$/.exec(u); return m ? [{ text: 'A helper does it.' }, { tool: 'Agent', input: { description: `help ${m[1]}`, prompt: `HELPER TASK ${m[1]}`, subagent_type: 'general-purpose', run_in_background: true } }] : null;
  },
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); let n = 0;
    for (const [x, answer] of [['A', a.allow()], ['B', a.deny('no, not this one')], ['C', undefined]]) {
      await a.ask(`go ${x}`); n++; await a.until(() => a.came('PermissionRequest').length === n, `the helper's ask ${x}`); await a.until(() => a.came('Stop').length >= 2 * n - 1, 'the turn beside it ends'); await a.rest();
      a.snap(`held-${x}`); a.holds('no dialog beside the held call of a helper', !a.dialog()); a.came('PermissionRequest').pop().reply(answer);
      if (answer) await a.until(() => a.came('Stop').length >= 2 * n, 'the turn about its end'); else await a.until(a.dialog, 'the dialog after our call');
      await a.rest(); a.snap(`after-${x}`);
    }
  },
};
