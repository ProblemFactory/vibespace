// The keys that send, whole and in halves, in every kind of dialog (they change nothing there), in a turn and at rest.
const QUESTION = { tool: 'AskUserQuestion', input: { questions: [{ question: 'Which colour?', header: 'Colour', options: [{ label: 'Red', description: 'fire' }, { label: 'Blue', description: 'sea' }], multiSelect: false }] } };
export default {
  model({ n, u, state }) {
    if (/go P$/.test(u)) return [{ tool: 'Bash', input: { command: 'touch p.txt && echo ran-p', description: 'Make it' } }];
    if (/go Q$/.test(u)) return [QUESTION];
    if (/go E$/.test(u)) return [{ tool: 'EnterPlanMode', input: {} }];
    if (/Entered plan mode/.test(u)) return [{ tool: 'ExitPlanMode', input: {} }];
    if (/slow$/.test(u)) { state.slow = (state.slow || 0) + 1; return [{ text: ['a ', { hold: `slow ${state.slow}` }, 'b ', 'c '] }]; }
    return [{ text: `fine ${n}` }];
  },
  async drive(a) {
    await a.ready();
    for (const x of ['P', 'Q', 'E']) {
      await a.ask(`go ${x}`); await a.until(a.dialog, `the dialog ${x}`); await a.rest(); a.snap(`dialog-${x}`);
      const before = JSON.stringify([a.screen(), a.cursor()]), n = a.asked().length;
      for (const k of ['send now', 'queue', 'enter', 'ctrl+x', 'ctrl+s']) { a.key(k); if (k === 'ctrl+x') { await a.rest(); await a.chordOver(); } await a.rest(); a.holds(`${k} changes nothing in the dialog ${x}`, JSON.stringify([a.screen(), a.cursor()]) === before && a.asked().length === n); }
      a.key('esc'); await a.until(() => !a.dialog(), `Esc closes the dialog ${x}`); await a.rest(); a.key('ctrl+c'); await a.pause(1200); await a.rest();
    }
    await a.until(() => !a.has(/^ctrl\+x cancelled/), 'the note about half a chord goes');
    await a.ask('one slow'); await a.rest(); await a.type('while it runs A'); a.key('queue'); await a.rest(); a.snap('turn-cxe');
    a.release('slow 1'); await a.until(() => a.last() === 'while it runs A', 'the queued one is asked'); await a.rest();
    await a.type('at rest'); a.key('queue'); await a.until(() => a.last() === 'at rest', 'asked by ctrl+x Enter'); await a.rest(); a.snap('rest-cxe');
    await a.type('at rest two'); a.key('send now'); await a.until(() => a.last() === 'at rest two', 'asked by ctrl+x ctrl+s'); await a.rest();
    await a.ask('one slow'); await a.rest(); await a.type('sent now B'); a.key('send now'); await a.until(() => /sent now B$/.test(a.last()), 'asked in front'); await a.rest(); a.snap('turn-cxcs');
  },
};
