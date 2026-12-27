// The start as a conversation of the product has it, without the settings that only make a run steady: thinking, a reply with a
// heading, a code block and a table, a file written and changed, a long wait.
export default {
  plain: true, args: ['--permission-mode', 'acceptEdits'],
  model({ n, W }) {
    const file_path = `${W.PROJ}/a.js`;
    if (n === 1) return [{ think: ['Let me ', 'think.'], gap: 400 }, { text: ['# Head\n\nWords **strong** and `code`.\n\n', '```js\nconst a = "one"; // two\n```\n\n', '| h1 | h2 |\n|---|---|\n| a | b |\n'], gap: 500 }, { tool: 'Write', input: { file_path, content: 'const a = 1;\nfunction f() { return "x"; }\n' } }];
    if (n === 2) return [{ tool: 'Edit', input: { file_path, old_string: 'const a = 1;', new_string: 'const a = 2; // changed' } }];
    return n === 3 ? [{ hold: 'the long wait' }, { text: 'late' }] : null;
  },
  async drive(a) {
    await a.ready(); await a.ask('go');
    await a.until(() => a.asked().length >= 3, 'the third request'); await a.rest(); a.snap('work'); await a.pause(3000); a.snap('work-later');
    a.release('the long wait'); await a.until(() => a.came('Stop').length, 'the end of the turn'); await a.rest(); a.snap('end');
  },
};
