// Dialogs and replies taller than the screen: a file of 600 lines, a command of 600 lines, a list of 700 points; a dialog behind it.
const lines = (word) => Array.from({ length: 600 }, (_, i) => `${word} ${i + 1} some code here();`).join('\n') + '\n';
export default {
  model({ u, W }) {
    if (/go W$/.test(u)) return [{ tool: 'Write', input: { file_path: `${W.PROJ}/w.js`, content: lines('line') } }];
    if (/go B$/.test(u)) return [{ tool: 'Bash', input: { command: `cat <<EOF > b.txt\n${lines('row')}EOF`, description: 'Long command' } }];
    return /go L$/.test(u) ? [{ text: Array.from({ length: 700 }, (_, i) => `- point ${i + 1}\n`) }] : null;
  },
  async drive(a) {
    await a.ready();
    for (const x of ['W', 'B']) { await a.ask(`go ${x}`); await a.until(a.dialog, `the dialog ${x}`); await a.rest(); a.snap(`dialog-${x}`); a.key('esc'); await a.until(() => !a.dialog(), 'closed'); await a.rest(); a.key('ctrl+c'); await a.pause(1200); await a.rest(); }
    await a.ask('go L'); await a.until(() => a.came('Stop').length, 'the end'); await a.rest(); a.snap('long'); await a.ask('go W'); await a.until(a.dialog, 'a dialog behind a full screen'); await a.rest(); a.snap('full-dialog');
  },
};
