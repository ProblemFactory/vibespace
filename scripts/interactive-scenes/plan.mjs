// A plan with text: no with words, yes, and yes with a mode of its own, each by our answer to the held call.
export default {
  model({ u, body, state }) {
    const file = (/(\/[^\s"\\`]+\/plans\/[^\s"\\`]+\.md)/.exec(JSON.stringify(body)) || [])[1];
    if (/plan \w$/.test(u)) return [{ tool: 'EnterPlanMode', input: {} }];
    if (/Entered plan mode/.test(u)) { state.v = (state.v || 0) + 1; return [{ tool: 'Write', input: { file_path: file, content: `# Plan ${state.v}\n\n1. do this\n` } }]; }
    if (/File created|updated successfully/.test(u)) return [{ tool: 'ExitPlanMode', input: {} }];
    return [{ text: /keep planning, shorter/.test(u) ? 'I will make it shorter.' : 'fine' }];
  },
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); let n = 0;
    for (const x of ['A', 'B', 'C']) {
      if (x === 'B') { a.key('shift+tab'); await a.rest(); }
      await a.ask(`plan ${x}`); n++; await a.until(() => a.came('PermissionRequest').length === n && a.dialog(), `the plan ${x}`); await a.rest(); const c = a.came('PermissionRequest').pop();
      c.reply(x === 'A' ? a.deny('keep planning, shorter') : a.allow({ updatedInput: c.body.tool_input, ...(x === 'C' ? { updatedPermissions: [{ type: 'setMode', mode: 'acceptEdits', destination: 'session' }] } : {}) }));
      await a.until(() => a.came('Stop').length === n, `the end ${x}`); await a.rest(); a.snap(`plan-${x}`);
    }
  },
};
