// A permission answered by its number and Enter, then a question of two pages with one and with several choices, up to its y/n page.
export default {
  model: ({ n }) => (n === 1 ? [{ text: 'I will write a file.' }, { tool: 'Bash', input: { command: 'touch made.txt && echo done', description: 'Make a file' } }]
    : [{ text: 'The file is made. Now a question.' }, { tool: 'AskUserQuestion', input: { questions: [
      { question: 'Which colour do you like?', header: 'Colour', options: [{ label: 'Red', description: 'like fire' }, { label: 'Blue', description: 'like the sea' }], multiSelect: false },
      { question: 'Which fruits?', header: 'Fruits', options: [{ label: 'Apple', description: 'round' }, { label: 'Pear', description: 'not round' }, { label: 'Fig', description: 'small' }], multiSelect: true }] } }]),
  async drive(a) {
    const step = async (name, keys) => { for (const k of keys) { if (k === 'enter') a.key(k); else await a.type(k); await a.rest(); } a.snap(name); };
    await a.ready(); await a.ask('make a file'); await a.until(a.dialog, 'the permission'); await a.rest(); a.snap('perm');
    await step('perm-1', ['1']); a.holds('the number alone answers nothing', a.asked().length === 1);
    a.key('enter'); await a.until(() => a.has(/Which colour/), 'the question'); await a.rest(); a.snap('q1');
    await step('q1-2', ['2']); a.key('enter'); await a.rest(); a.holds('Enter opens the second page', a.has(/Which fruits/));
    await step('q2-1', ['1']); await step('q2-13', [',3']); await step('q3', ['enter']);
    await step('q5', ['enter', '1', 'enter']); a.holds('the last page wants a letter', a.has(/^Answer y or n\.$/));
  },
};
