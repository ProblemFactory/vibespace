// Three tools in one reply ask one after the other. Then three helpers ask at the same time, two of them for the same command, and the
// third is answered first.
const who = (body) => (/HELPER TASK (\w)/.exec(JSON.stringify(((body || {}).messages || [])[0] || '')) || [])[1];
const one = { tool: 'Bash', input: { command: 'touch one.txt && echo one', description: 'One' } };
export default {
  order: false,
  model({ body, state, W }) {
    const h = who(body); if (h) { state[h] = (state[h] || 0) + 1; return state[h] === 1 ? [{ tool: 'Bash', input: { command: h === 'Z' ? 'touch other.txt && echo other' : 'touch same.txt && echo same', description: 'Make a file' } }] : [{ text: `helper ${h} done` }]; }
    state.main = (state.main || 0) + 1;
    if (state.main === 1) return [one, one, { tool: 'Write', input: { file_path: `${W.PROJ}/w.txt`, content: 'w\n' } }];
    return state.main === 2 ? ['X', 'Y', 'Z'].map((x) => ({ tool: 'Agent', input: { description: `help ${x}`, prompt: `HELPER TASK ${x}`, subagent_type: 'general-purpose' } })) : null;
  },
  async drive(a) {
    const asked = () => a.came('PermissionRequest'); a.onCall('PermissionRequest', (c) => (asked().length === 1 || c.body.agent_id ? a.HOLD : a.allow()));
    await a.ready(); await a.ask('go'); await a.until(a.dialog, 'the first ask'); await a.rest(); a.holds('the calls of one reply come one by one', asked().length === 1); a.snap('serial-1');
    asked()[0].reply(a.allow()); await a.until(() => asked().length >= 6 && a.came('Stop').length, 'three helpers ask'); await a.rest(); a.snap('helpers-held');
    asked().find((c) => /other/.test(c.body.tool_input.command)).reply(a.allow()); await a.until(() => a.came('Stop').length >= 2, 'the turn about the third'); await a.rest(); a.snap('other-answered');
    a.holds('the two others are still held', asked().filter((c) => c.open).length === 2); a.snap('end');
  },
};
