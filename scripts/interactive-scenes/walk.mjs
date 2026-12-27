// One walk over everything the third mode stands on, a verdict a point: played on each build of Claude Code before the mode offers it.
// The names of the points are the ones of the recordings walk.txt (2.1.358) and walk-319.txt (2.1.319).
const QUESTION = { tool: 'AskUserQuestion', input: { questions: [{ question: 'Which one?', header: 'Colour', options: [{ label: 'Red', description: 'fire' }, { label: 'Blue', description: 'sea' }], multiSelect: false }] } };
const bash = (command) => [{ tool: 'Bash', input: { command, description: 'Make it' } }];
const TEXT = 'first line of it\n  a second, (b) "c" <d>\n' + 'x'.repeat(130) + ' end';
const walk = {
  model({ u, body, state }) {
    const file = (/(\/[^\s"\\`]+\/plans\/[^\s"\\`]+\.md)/.exec(JSON.stringify(body)) || [])[1], m = /go (\w+)$/.exec(u.trim());
    if (m) { state.now = m[1]; switch (m[1]) { case 'yes': return bash('touch y.txt && echo ran-yes'); case 'no': return bash('touch n.txt && echo ran-no'); case 'keys': return bash('touch k.txt && echo ran-keys'); case 'ask': return [QUESTION]; case 'plan': return [{ tool: 'EnterPlanMode', input: {} }]; case 'slow': return [{ text: ['one ', { hold: 'slow' }, 'two ', 'three ', 'four '] }]; case 'stop': return [{ hold: 'never' }, { text: 'late' }]; } }
    if (state.now === 'plan' && /Entered plan mode/.test(u)) return [{ tool: 'Write', input: { file_path: file, content: '# The plan\n\n1. do\n' } }];
    return state.now === 'plan' && /File created/.test(u) ? [{ tool: 'ExitPlanMode', input: {} }] : null;
  },
  async drive(a) {
    const V = a.verdict, asked = () => a.came('PermissionRequest').length, end = async () => { await a.until(() => !a.came('PermissionRequest').some((c) => c.open) && /^idle/.test((a.record() || {}).status || ''), 'the end of the turn'); await a.rest(); };
    // a call is answered when the walk says so; `k.txt` is let go at once, the terminal answers it
    const answerOf = (c) => { const i = c.body.tool_input, q = i.questions; if (/n\.txt/.test(i.command || '')) return a.deny('not this way'); if (q) return a.allow({ updatedInput: { questions: q, answers: { [q[0].question]: 'Blue' } } }); return a.allow(c.body.tool_name === 'ExitPlanMode' ? { updatedInput: i, updatedPermissions: [{ type: 'setMode', mode: 'default', destination: 'session' }] } : {}); };
    a.onCall('PermissionRequest', (c) => (/k\.txt/.test(c.body.tool_input.command || '') ? undefined : a.HOLD));
    const byCall = async (word) => { const n = asked(); await a.ask(`go ${word}`); await a.until(() => asked() > n, `the call ${word}`); await a.until(a.dialog, `the dialog ${word}`); await a.rest(); const dialog = a.dialog(); const c = a.came('PermissionRequest').pop(); c.reply(answerOf(c)); return dialog; };

    await a.until(() => a.came('SessionStart').length, 'the first call'); await a.rest();
    V('start: our calls come', a.came('SessionStart').length === 1); V('form line', a.has(/^\[Screen Reader Mode: on/)); V('box row', /^\$/.test(a.screen().pop() || ''));
    V('permission: the dialog stands beside the held call', await byCall('yes')); await end(); V('permission: yes by the call', /ran-yes/.test(a.last()), a.last());
    await byCall('no'); await end(); V('permission: no with words by the call', /not this way/.test(a.last()), a.last());
    await a.ask('go keys'); await a.until(a.dialog, 'the dialog'); await a.rest(); const before = a.screen().join('\n'); for (const k of ['send now', 'queue', 'enter', 'ctrl+s']) { a.key(k); await a.rest(); } V('sending keys do nothing in a dialog', a.dialog() && a.screen().join('\n') === before);
    await a.type('1'); await a.rest(); V('number is read back before Enter', a.has(/^Select with numbers.*: 1$/) && !/ran-keys/.test(a.last())); a.key('enter'); await end(); V('permission: number and Enter', /ran-keys/.test(a.last()), a.last());
    await byCall('ask'); await end(); V('question by PermissionRequest', /Which one\?\\*"=\\*"Blue/.test(a.last()), a.last());
    await byCall('plan'); await end(); V('plan by the call', /approved/.test(a.last()), a.last()); V('mode after the plan is the named one', a.has(/^manual mode on/));
    await a.ask('go slow'); await a.rest(); await a.type('second words'); a.key('queue'); await a.rest(); V('in a turn Ctrl+X Enter queues', a.has(/^Queued/) && !/second words/.test(a.last())); if (!a.has(/^Queued/)) { a.key('enter'); await a.rest(); }
    a.release('slow'); await a.until(() => /second words$/.test(a.last()), 'the queued one goes'); V('the queued one is asked after the turn', /second words$/.test(a.last())); await end();
    const n = a.asked().length; await a.compose(TEXT); await a.rest(); a.key('send now'); await a.until(() => a.asked().length > n, 'the text'); const sent = [].concat(a.asked().pop().body.messages.filter((m) => m.role === 'user').pop().content); V('text letter for letter, unmarked, sent by Ctrl+X Ctrl+S', sent.some((c) => (c.text ?? c) === TEXT)); await end();
    await a.ask('go stop'); await a.rest(); a.key('esc'); await end(); V('Stop: the Interrupt call', a.came('Interrupt').length > 0); V('the record says idle after it', /^idle/.test((a.record() || {}).status || '')); a.key('ctrl+c'); await a.pause(1200); await a.rest();
    await a.type('/clear'); await a.rest(); a.key('enter'); await a.until(() => a.came('SessionStart').length === 2, '/clear'); const [x, y] = a.came('SessionStart').map((c) => c.body.session_id); V('/clear: SessionStart with a new id', x !== y); await a.rest();
    await a.type('/model'); await a.rest(); a.key('enter'); await a.until(a.dialog, '/model'); V('/model is a numbered list', a.dialog());
  },
};
export default walk;
/** builds before 2.1.335 do not know the event Interrupt: with it among our settings they open a page before the start */
export const older = { ...walk, events: ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PermissionRequest', 'Stop', 'StopFailure', 'SubagentStart', 'SubagentStop', 'PreCompact', 'SessionEnd'] };
