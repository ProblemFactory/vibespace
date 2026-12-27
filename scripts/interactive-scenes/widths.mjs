// How many cells the program counts for a sign: each is typed, then a Z. The column of the cursor is the program's own word.
export const SIGNS = ['中', '，', '한', 'あ', '\uff71', '\uff21', '\u2713', '\u2705', '\u26a0', '\u26a0\ufe0f', '\u2764', '\u2764\ufe0f', '\u{1f44d}', '\u{1f44d}\u{1f3fd}', '\u{1f468}\u200d\u{1f469}\u200d\u{1f467}', '\u{1f1e9}\u{1f1ea}', '1\ufe0f\u20e3', 'e\u0301', '\u00e9', '\u2192', '\u2014', '\u2026', '\u00b7', '\u25cf', '\u25ef', '\u2588', '\u2500', '\u0e01\u0e33', '\u0915\u094d\u0937\u093f', '\u0639', '\u{1f9d1}\u{1f3fd}\u200d\u{1f4bb}', '\u{20000}', '\u00a0', '\u3000'];
/** what the recorded build counted for them, in their order; a Z takes one */
export const CELLS = [2, 2, 2, 2, 1, 2, 1, 2, 1, 2, 1, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3, 1, 2, 2, 1, 2];
export default {
  async drive(a) {
    await a.ready(); const put = async (s) => { const x = a.cursor().x; a.write(s); await a.rest(); return a.cursor().x - x; };
    await put('Z'); for (const [i, s] of SIGNS.entries()) { const n = await put(s); a.holds(`${JSON.stringify(s)} takes ${CELLS[i]} cells`, n === CELLS[i]); a.holds('the Z behind it takes one', await put('Z') === 1); } a.snap('all');
  },
};
