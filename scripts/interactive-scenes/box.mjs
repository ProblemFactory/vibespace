// What the box makes of a text wider than the screen, of words, of Chinese, and of one taller than the screen; each arrives letter for letter.
const CHINESE = '一二三四五六七八九十'.repeat(26);
const TEXTS = { solid: 'x'.repeat(236) + 'ABCDEF' + 'y'.repeat(300), words: Array.from({ length: 100 }, (_, i) => 'word' + i).join(' '), chinese: CHINESE, odd: 'a' + CHINESE, tall: Array.from({ length: 450 }, (_, i) => `row ${i + 1} of the text`).join('\n') };
export default {
  async drive(a) {
    await a.ready();
    for (const [name, text] of Object.entries(TEXTS)) {
      const n = a.came('Stop').length; await a.compose(text); await a.rest(); a.snap(`box-${name}`); a.key('send now'); await a.until(() => a.came('Stop').length > n, `the end of ${name}`); await a.rest(); a.snap(`after-${name}`);
      const sent = a.asked().pop().body.messages.filter((m) => m.role === 'user').pop().content; a.holds(`${name} arrives letter for letter`, [].concat(sent).some((c) => (c.text ?? c) === text));
    }
  },
};
