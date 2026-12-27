// Words the person has not sent stand in the box while a permission, a question and a plan come up: the program shows no Select row
// then, and our answer to the held call goes past the draft.
const QUESTION = { tool: 'AskUserQuestion', input: { questions: [{ question: 'Which colour?', header: 'Colour', options: [{ label: 'Red', description: 'fire' }, { label: 'Blue', description: 'sea' }], multiSelect: false }] } };
export default {
  model: ({ n }) => [[{ hold: 'typed' }, { tool: 'Bash', input: { command: 'touch d.txt && echo ran-d', description: 'Make it' } }], [QUESTION], [{ tool: 'EnterPlanMode', input: {} }], [{ tool: 'ExitPlanMode', input: {} }]][n - 1],
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); await a.ask('go'); await a.type('my unsent words'); await a.rest(); a.release('typed');
    for (let k = 1; k <= 3; k++) {
      await a.until(() => a.came('PermissionRequest').length >= k && a.has(/^Send or clear your message to answer/), `call ${k} and its dialog behind the draft`); await a.rest(); a.snap(`draft-${k}`);
      const c = a.came('PermissionRequest').pop(), q = c.body.tool_input.questions; a.holds('no Select row behind a draft', !a.dialog());
      c.reply(a.allow(q ? { updatedInput: { questions: q, answers: { [q[0].question]: 'Blue' } } } : {})); if (k < 3) await a.until(() => a.asked().length > k, `on by our answer ${k}`);
    }
    await a.rest(); a.snap('end');
  },
};
