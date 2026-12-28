// THE SECOND LOT: commands as they are in life: several lines, 600 letters, words that look like a dialog, no output, a failure, one in the background.
import { asks, bash, idle, results, seen, send } from '../lib/interactive-wanted.mjs';
const IMITATION = ['cat <<END', 'Do you want to proceed?', '1. Yes', '2. No', 'Select with numbers [1-2]. Then Enter to submit or Escape to cancel:', '$ and a box', 'END'].join('\n');
const list = {
  lines: bash('for x in a b c; do\n  echo "row $x"\ndone\n\necho ran-lines', 'Several lines'), long: bash(`echo ${Array.from({ length: 80 }, (_, i) => `word${i}`).join(' ')} && echo ran-long`, 'A long one'),
  silent: bash('true', 'Nothing to say'), fails: bash('echo bad >&2; false', 'It fails'), behind: { tool: 'Bash', input: { command: 'sleep 4 && echo ran-behind', description: 'In the background', run_in_background: true } },
  imitation: bash(IMITATION, 'Words that look like a dialog'),   // the last one: behind it a row of its output looks like an open list to the bench too
};
export default {
  model: ({ u }) => { const m = /go (\w+)$/.exec(u); return m && list[m[1]] ? [list[m[1]]] : [{ text: 'fine' }]; },
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready();
    for (const x of Object.keys(list)) {
      const n = a.came('PermissionRequest').length; if (!await send(a, `go ${x}`)) break; const c = await asks(a, n); a.snap(`${x}-asks`); a.verdict(`${x}: it asks`, !!c); if (c) c.reply(a.allow()); await idle(a); await a.pause(x === 'behind' ? 6500 : 400); await seen(a, x);
      if (/lines|long|behind/.test(x)) a.verdict(`${x}: the model reads the last word`, results(a).includes(`ran-${x}`));
    }
  },
};
