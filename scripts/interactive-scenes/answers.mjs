// THE SECOND LOT, answers: «always» given back, words of one's own, and every held call answered in the terminal instead of by our reply.
import fs from 'node:fs';
import path from 'node:path';
import helper from './helper.mjs';
import { asks, bash, both, boxOf, clearBox, colour, fruits, idle, maybe, pick, planSteps, read, results, seen, send } from '../lib/interactive-wanted.mjs';
const YES = /^\d+\. Yes$/, NO = /^\d+\. No$/, same = bash('touch a.txt && echo ran-a');
const written = (a) => ['settings.json', 'settings.local.json'].some((f) => fs.existsSync(path.join(a.PROJ, '.claude', f)));

/** «Always»: the entries the program itself suggested, one by one, then a rule of ours; the same command after each */
export const always = {
  model: ({ u, n, W }) => (/go same$/.test(u) ? [same] : /go file$/.test(u) ? [{ tool: 'Write', input: { file_path: `${W.PROJ}/f${n}.txt`, content: 'f\n' } }] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); const rule = [{ type: 'addRules', rules: [{ toolName: 'Bash', ruleContent: 'touch a.txt && echo ran-a' }], behavior: 'allow', destination: 'session' }];
    const round = async (name, word, given) => { const n = a.came('PermissionRequest').length, ends = a.came('Stop').length; await send(a, `go ${word}`); await maybe(a, () => a.came('PermissionRequest').length > n || a.came('Stop').length > ends, 4000); const c = a.came('PermissionRequest').length > n ? await asks(a, n) : null; a.verdict(`${name}: it asks`, !!c); if (c) c.reply(a.allow({ updatedPermissions: given(c.body.permission_suggestions || []) })); await idle(a); await seen(a, name); };
    await round('first-entry', 'same', (s) => s.slice(0, 1)); await round('second-entry', 'same', (s) => s.slice(1, 2)); await round('own-rule', 'same', () => rule); await round('after-the-rule', 'same', () => []);
    await round('file', 'file', (s) => s); await round('file-again', 'file', () => []); a.verdict('something is written into the settings of the folder', written(a));
  },
};
/** a question answered by our reply: with own words, own words among several choices, one page of two, no answers, a No with words */
export const ownWords = {
  model: ({ u }) => (/go (?:own|none|talk)$/.test(u) ? [colour] : /go several$/.test(u) ? [fruits] : /go half$/.test(u) ? [both] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready();
    for (const [x, words] of [['own', { 'Which colour?': 'Green, like grass' }], ['several', { 'Which fruits?': 'Apple, Fig, a plum of mine' }], ['half', { 'Which colour?': 'Blue' }], ['talk', null], ['none', undefined]]) {
      const n = a.came('PermissionRequest').length; if (!await send(a, `go ${x}`)) break; const c = await asks(a, n), m = a.asked().length; if (!c) { a.verdict(`${x}: it asks`, false); break; }
      c.reply(words === null ? a.deny('let us talk about it first') : a.allow(words ? { updatedInput: { questions: c.body.tool_input.questions, answers: words } } : {})); const on = await maybe(a, () => a.asked().length > m, 3000); await a.pause(500); await seen(a, x);
      a.verdict(`${x}: the turn goes on`, on); for (const w of words ? Object.values(words) : words === null ? ['let us talk about it first'] : []) a.verdict(`${x}: the model reads «${w}»`, results(a).includes(w));
      if (a.dialog()) { a.verdict(`${x}: the dialog still stands`, true); a.key('esc'); } await idle(a); await clearBox(a);
    }
  },
};
/** a question answered in the terminal while our call is held: one page, two pages and y, two pages and n */
export const questionKeys = {
  model: ({ u }) => (/go one$/.test(u) ? [colour] : /go (?:sent|left)$/.test(u) ? [both] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready();
    for (const x of ['one', 'sent', 'left']) {
      const n = a.came('PermissionRequest').length; if (!await send(a, `go ${x}`)) break; const c = await asks(a, n), m = a.asked().length; if (!c || !await pick(a, /Blue/)) break;
      if (x !== 'one') { await seen(a, `${x}-second-page`); await a.type('1,3'); await a.rest(); a.key('enter'); await a.rest(); if (!a.has(/^Enter y\/n:/)) { a.snap(`${x}-between`); await pick(a, /Next|Submit/); } await seen(a, `${x}-last-page`, () => a.has(/^Enter y\/n:/), 3000); await pick(a, x === 'sent' ? /^y\. / : /^n\. /); }
      await a.pause(700); await seen(a, x); a.verdict(`${x}: our call is still open`, c.open); a.verdict(`${x}: the model is asked, with the answer`, a.asked().length > m && read(a, 'Blue')); if (a.dialog()) a.key('esc'); await idle(a); c.letGo(); await clearBox(a);
    }
  },
};
/** the row «Other» of a question in the terminal: where the own words are typed */
export const questionOther = {
  model: ({ n }) => (n === 1 ? [colour] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); await send(a, 'go'); const c = await asks(a, 0); await pick(a, /\. Other/, 'number'); await a.pause(500); await seen(a, 'other'); await a.type('a green one'); await seen(a, 'typed'); a.key('enter'); await a.pause(700); await seen(a, 'entered');
    if (a.dialog() || a.has(/^Enter y\/n:/)) { await pick(a, /^y\. |green/); await a.pause(700); await seen(a, 'sent'); } a.verdict('the model reads the own words', /a green one/.test(results(a))); a.verdict('our call is still open', !!c && c.open);
  },
};
/** a plan answered in the terminal while our call is held: keep planning with words, yes with edits by hand, yes with the mode auto */
export const planKeys = {
  model: (x) => planSteps(x) || [{ text: 'fine' }],
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready();
    for (const [x, row] of [['keep', /keep planning/i], ['by-hand', /manually approve/i], ['auto', /auto mode/i]]) {
      if (x === 'by-hand' && a.has(/^plan mode on/)) { a.key('shift+tab'); await a.rest(); }
      const n = a.came('PermissionRequest').length; if (!await send(a, 'go plan')) break; const c = await asks(a, n); await seen(a, `${x}-asks`); if (!c || !await pick(a, row, `${x}-number`)) break; await a.pause(500);
      if (x === 'keep') { await seen(a, 'keep-words'); await a.type('shorter, please'); await seen(a, 'keep-typed'); a.key('enter'); await a.pause(700); }
      await idle(a); await seen(a, x); a.verdict(`${x}: our call is still open`, c.open); if (x === 'keep') a.verdict('keep: the model reads the words', read(a, 'shorter, please', true)); if (a.dialog()) { a.key('esc'); await idle(a); } c.letGo(); await clearBox(a);
    }
  },
};
/** a helper's ask let go to the terminal and answered there: yes, no, Esc */
export const helperKeys = {
  order: false, model: helper.model,
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready();
    for (const [x, answer] of [['A', YES], ['B', NO], ['C', null]]) {
      const n = a.came('PermissionRequest').length; if (!await send(a, `go ${x}`)) break; const c = await asks(a, n, false); if (!c) { a.verdict(`${x}: the helper asks`, false); break; } await maybe(a, () => a.came('Stop').length > 2 * n); await a.rest(); c.letGo(); await maybe(a, a.dialog); await a.rest();
      const m = a.reqs.length; if (answer) await pick(a, answer); else a.key('esc'); await a.pause(500); await seen(a, `${x}-pressed`); a.verdict(`${x}: a model is asked again`, await maybe(a, () => a.reqs.length > m)); await maybe(a, () => a.came('SubagentStop').length > n); await idle(a); await a.pause(500); await seen(a, x); await clearBox(a);
    }
  },
};
/** files allowed in the terminal: a new one, a change of several rows, one written over; then the row with the mode, and the next file */
export const fileKeys = {
  model({ u, W }) {
    const file_path = `${W.PROJ}/f.js`, text = 'const a = 1;\nconst b = 2;\nconst c = 3;\nconst d = 4;\n';
    return /go new$/.test(u) ? [{ tool: 'Write', input: { file_path, content: text } }] : /go change$/.test(u) ? [{ tool: 'Edit', input: { file_path, old_string: 'const b = 2;\nconst c = 3;', new_string: 'const b = 20;\nconst b2 = 21;\nconst c = 30;' } }] : /go over$/.test(u) ? [{ tool: 'Write', input: { file_path, content: 'const z = 0;\n' } }] : /go last$/.test(u) ? [{ tool: 'Write', input: { file_path: `${W.PROJ}/g.js`, content: 'const g = 1;\n' } }] : null;
  },
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready();
    for (const [x, row] of [['new', YES], ['change', YES], ['over', /accept edits/i], ['last', YES]]) {
      const n = a.came('PermissionRequest').length, ends = a.came('Stop').length; if (!await send(a, `go ${x}`)) break; await maybe(a, () => a.came('PermissionRequest').length > n || a.came('Stop').length > ends, 4000); await a.pause(600); await seen(a, `${x}-asks`); a.verdict(`${x}: it asks`, a.dialog()); const c = a.came('PermissionRequest').at(-1);
      if (a.dialog()) await pick(a, row); await idle(a); await seen(a, x); if (c) c.letGo(); await clearBox(a);
    }
  },
};
/** a command allowed in the terminal with «always allow», the same again; then the row with the mode auto, and the next command */
export const bashKeys = {
  model: ({ u }) => (/go \w+$/.test(u) ? [same] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready();
    for (const [x, row] of [['always', /always allow/i], ['again', YES], ['auto', /auto mode/i], ['after', YES]]) {
      const n = a.came('PermissionRequest').length, ends = a.came('Stop').length; if (!await send(a, `go ${x}`)) break; await maybe(a, () => a.came('PermissionRequest').length > n || a.came('Stop').length > ends, 4000); await a.pause(600); await a.rest(); a.verdict(`${x}: it asks`, a.dialog()); const c = a.came('PermissionRequest').at(-1);
      if (a.dialog()) await pick(a, row); await idle(a); await a.pause(500); await seen(a, x); if (c) c.letGo(); if (x === 'always') a.verdict('something is written into the settings of the folder', written(a)); await clearBox(a);
    }
  },
};
/** three commands of one reply: the second is refused in the terminal; does the third still ask? */
export const oneNo = {
  model: ({ n }) => (n === 1 ? ['one', 'two', 'three'].map((x) => bash(`touch ${x}.txt && echo ${x}`, x)) : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); await send(a, 'go'); await asks(a, 0); await pick(a, YES); const c = await asks(a, 1); await seen(a, 'second'); if (!c || !await pick(a, NO)) return;
    a.verdict('the third still asks', await maybe(a, () => a.came('PermissionRequest').length > 2, 3000)); await a.pause(500); await seen(a, 'refused'); a.verdict('the box is free', boxOf(a) !== null && !a.dialog()); if (a.dialog()) { await pick(a, YES); await idle(a); await seen(a, 'end'); return; }
    await clearBox(a); await send(a, 'and now'); await idle(a); await seen(a, 'end'); a.verdict('the model reads the result of the first', /one/.test(results(a)));
  },
};
