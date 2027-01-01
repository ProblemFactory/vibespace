// WORDS OF THE SCENES THAT WERE WRITTEN BEFORE ANYBODY KNEW WHAT COMES (row B-1c52; the table MORE of scripts/interactive-scenes.mjs). A scene of
// the first lot calls it a fault when what it knows does not come. Here every wait ends, and what came or did not come is a POINT of the
// timeline (`verdict … OK / RED`: RED is an answer, no fault): one sitting gave a recording of every scene, whatever the program did, and the
// stand-in is held to the same points. A word of the model's request stays out of the timeline: a point says yes or no about it.
export const bash = (command, description = 'Make it') => ({ tool: 'Bash', input: { command, description } });
const COLOUR = { question: 'Which colour?', header: 'Colour', options: [{ label: 'Red', description: 'fire' }, { label: 'Blue', description: 'sea' }], multiSelect: false };
const FRUITS = { question: 'Which fruits?', header: 'Fruits', options: [{ label: 'Apple', description: 'round' }, { label: 'Pear', description: 'not round' }, { label: 'Fig', description: 'small' }], multiSelect: true };
export const question = (...qs) => ({ tool: 'AskUserQuestion', input: { questions: qs } }), colour = question(COLOUR), fruits = question(FRUITS), both = question(COLOUR, FRUITS);
/** the steps of a plan, from «go plan» to its dialog; null = no word of a plan */
export function planSteps({ u, body, state }) {
  const file = (/(\/[^\s"\\`]+\/plans\/[^\s"\\`]+\.md)/.exec(JSON.stringify(body)) || [])[1];
  if (/go plan$/.test(u)) return [{ tool: 'EnterPlanMode', input: {} }];
  if (/Entered plan mode/.test(u)) { state.plans = (state.plans || 0) + 1; return [{ tool: 'Write', input: { file_path: file, content: `# Plan ${state.plans}\n\n1. do this\n` } }]; }
  return /plans\//.test(u) && /File created|updated successfully/.test(u) ? [{ tool: 'ExitPlanMode', input: {} }] : null;
}

/** waits for something that may not come → did it? THE TIME ALONE SAYS NOTHING OF THE STAND-IN: a second and a half of a scene are 150 ms of the machine's, and a loaded one had not brought the letters to the screen by then (red twice in a row in a public run,
 *  01-01: «letters» and «letters-broken»). What it was sent is read and shown first; what is not there once it has nothing left to do will not come */
export async function maybe(a, f, ms = 8000) {
  const end = a.now() + ms * Math.max(a.pace, 0.1), last = end + 10000, over = () => a.real || a.still() || !a.side() || a.now() > last;
  while (!f()) { if (a.exit() || (a.now() > end && over())) return !!f(); await a.sleep(a.real ? 25 : 4); }
  return true;
}
/** …for what a start brings: its first page or its box. A PROGRAM BEGINS ON THE MACHINE'S TIME, whatever clock the scene runs by: the stand-in's is ten times as fast, and of eight seconds a loaded machine had 0.8 left for a whole start
 *  (red twice in a public run, 12-30: every row was there a moment later, only the word that it had come was not). So this wait is as long on the stand-in as on the program; it is over as soon as it is there, or the program has ended */
export const begun = (a, f, ms = 8000) => maybe(a, f, ms / Math.max(a.pace, 0.1));
/** … and the screen behind it, once nothing moves */
export async function seen(a, name, f, ms) { const came = f ? await maybe(a, f, ms) : true; if (!a.exit()) await a.rest(); a.snap(name); return came; }
/** A PICTURE IN THE MIDDLE OF A TURN, `ms` behind a key: the program prints on, so nobody waits for its quiet. OF THE STAND-IN THAT TIME SAYS NOTHING: 700 ms of the scene are 70 of the machine's, and a loaded one had not brought the key to it by then, or its call
 *  had no answer yet (first try of a hosted run, 12-30). There the picture is taken at rest, or, where a command still runs or a row stands for a moment alone, once `stands` holds */
export async function amid(a, name, ms, stands = null) { await a.pause(ms); if (!a.real) await (stands ? begun(a, stands) : a.rest()); a.snap(name); }
const status = (a) => (a.record() || {}).status || '';
export const idle = (a, ms) => maybe(a, () => /^idle/.test(status(a)), ms), busy = (a) => /^busy/.test(status(a));
/** the words behind the last «$» of the screen; null = there is no box */
export function boxOf(a) { const rows = a.screen(), at = rows.findLastIndex((r) => /^\$/.test(r)); return at < 0 ? null : rows[at].slice(1).trim(); }
/** one Ctrl+C over words in the box, and the second in which another one would end the program */
export async function clearBox(a) { if (!boxOf(a)) return; a.key('ctrl+c'); await a.pause(1300); await a.rest(); }
/** a message, when the box is free for one → was the model asked for it? */
export async function send(a, words, key = 'enter') {
  if (a.exit()) return false; await a.rest(); const n = a.asked().length, free = boxOf(a) === '' && !a.dialog();
  if (!free) { a.verdict(`the box is free for «${words}»`, false); return false; }
  await a.type(words); await a.rest(); a.key(key); return maybe(a, () => a.asked().length > n);
}
/** the row of the open list whose words match, by its number (or letter), read back, then Enter */
export async function pick(a, words, name = null) {
  const rows = a.screen(), at = rows.findLastIndex((r) => /^(?:Select with numbers|Enter y\/n:)/.test(r)), row = at < 0 ? null : rows.slice(0, at).reverse().find((r) => /^(?:\d+|[yn])\. /.test(r) && words.test(r));
  if (!row) { a.verdict(`the list has a row ${words.source}`, false); return false; }
  const n = row.slice(0, row.indexOf('.')); await a.type(n); await a.rest(); if (name) a.snap(name);
  a.verdict(`the number of «${row.slice(0, 60)}» stands behind the question`, a.screen().some((r) => /^(?:Select with numbers|Enter y\/n:)/.test(r) && r.endsWith(`: ${n}`))); a.key('enter'); await a.rest(); return true;
}
/** the newest call that asks for a permission, once there is one more than `n`, its dialog beside it (`dialog` = false: at once, before one can stand) */
export async function asks(a, n, dialog = true) { const came = await maybe(a, () => a.came('PermissionRequest').length > n); if (dialog) { if (came) await maybe(a, a.dialog, 2500); await a.rest(); } return came ? a.came('PermissionRequest').at(-1) : null; }
/** is this in the newest request of the main conversation: in its last message of the person, or (`all`) anywhere in it? */
export function read(a, words, all = false) { const r = a.asked().at(-1); return !!r && (all ? JSON.stringify(r.body.messages) : r.u).includes(words); }
/** the results of tools in the newest request of the main conversation, as one text */
export const results = (a) => { const r = a.asked().at(-1); return r ? r.body.messages.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((c) => c.type === 'tool_result').map((c) => JSON.stringify(c.content)).join('\n') : ''; };
