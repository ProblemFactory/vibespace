// Words typed in the middle of a turn wait and are asked after it. Esc before the first word puts them back into the box.
export default {
  plain: true, settings: { prefersReducedMotion: true, syntaxHighlightingDisabled: true, spinnerVerbs: { mode: 'replace', verbs: ['Working'] } },
  model: ({ n }) => (n === 1 ? [{ hold: 'first' }, { text: ['One. ', 'Two.\n', 'Three.'] }] : n === 2 ? [{ hold: 'never' }, { text: 'late' }] : [{ text: `ok ${n}` }]),
  async drive(a) {
    await a.ready(); await a.ask('first'); await a.rest(); await a.type('second, in the middle'); await a.rest(); a.snap('mid-box'); a.key('enter'); await a.rest(); a.snap('mid-queued');
    a.release('first'); await a.until(() => a.asked().length === 2, 'the queued one is asked'); await a.rest(); a.snap('before-esc'); a.key('esc'); await a.until(() => a.came('Interrupt').length, 'the call about the stop'); await a.rest(); a.snap('after-esc');
    a.key('ctrl+c'); await a.pause(1200); await a.rest(); await a.type('by the sending key'); await a.rest(); a.key('send now'); await a.until(() => a.came('Stop').length === 2, 'the end'); await a.rest(); a.snap('cxcs');
  },
};
