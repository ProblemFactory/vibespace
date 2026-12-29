'use strict';
// WHAT A PERSON DOES IN AN INTERACTIVE CONVERSATION, AND HOW IT GOES INTO THE PROGRAM (row B-1c52: the third mode, Chat (interactive)), PURE and
// SHARED: a message, a command, the way back of messages that wait, a Stop, the answer to an ask. Out come PLANS (src/interactive-words.js: what
// must stand, the bytes, what must stand after) and REPLIES to a held call; nothing here presses, sends or reads a screen.
// Read from recordings of 2.1.358 (scripts/fixtures/interactive-screens). What they rest on:
//   · THE BOX is the last row: «$» alone with the cursor behind it is an empty one; words stand behind «$», a hard blank and a blank. A status line of
//     the person's own that begins with «$» has a plain blank, and it stands above.
//   · THE SENDING KEY is Ctrl+X Enter, at rest and in a turn alike: at rest it sends, in a turn the message waits and nothing is cut off, over a dialog
//     it does nothing. (Ctrl+X Ctrl+S cuts a turn off.) So a wrong belief about the turn cannot send the wrong key. One text needs the other key: at rest
//     Enter behind a backslash makes a new line.
//   · A MESSAGE GOES IN LETTER BY LETTER: its first forty signs as a small paste, which answers no list of numbers, the rest in pieces of forty: so it
//     carries no mark of a pasted text. The whole must stand in the box before the key.
//   · A PICTURE'S PATH IN A PASTE BECOMES THE PICTURE (recorded of a path alone; with words in front nobody has looked). So no piece holds a whole one, wherever in it it stands: it
//     ends one sign before the ending is whole, and the rest goes in as letters. The model reads the path.
//   · NOTHING IS ERASED WITH CTRL+C: in a turn it is a Stop, and at rest a second one ends the program. ⌫, one a sign, and the box must be empty after it.
//   · A STOP IS ONE KEY (Esc) AND NO PLAN: a plan presses nothing while the program prints without a pause, and just then somebody wants it to stop.
//     Never two: at rest a second Esc opens the list of old messages.
const { HIDDEN_RE } = require('./hidden-chars.js');

const HEAD = '$\u00a0 ', PIECE = 40, GAP_MS = 6, LETTERS_MAX = 16000, WRITES_MAX = 1900, COMMAND_MAX = 2000, LOOKS_MAX = 8;
const SEND = '\x18\r', SEND_AT_REST = '\x18\x13', ENTER = '\r', UP = '\x1b[A', STOP = '\x1b', BACK = '\x7f';
const paste = (s) => `\x1b[200~${s}\x1b[201~`, signs = (s) => Array.from(s);
/** the box is empty and has the cursor */
const EMPTY = Object.freeze([{ row: { end: 0 }, is: '$' }, { cursor: { end: 0 }, x: 1 }]);
const stands = (words) => ({ typed: words, head: HEAD });
/** a message waits, by the program's own row */
const WAITING = Object.freeze({ somewhere: 'Queued  ·  ', how: 'begins' });

// ── what somebody wrote ──
/** the letters that can go in: line ends are line feeds, a tab is the four blanks the program makes of it, and a sign nobody sees stays out (the program takes some out itself and then sends nothing; a control sign would be a key).
 *  → { text, out: how many signs stayed out } */
function lettersOf(written) {
  let out = 0; const s = String(written ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(HIDDEN_RE, (c) => { if (c === '\u200c' || c === '\u200d') return c; out++; return ''; });
  return { text: s.trim(), out };
}
const COMMAND = /^\/([A-Za-z][\w:.-]*)(?=\s|$)/;   // «/home/x is empty» is none: the program tells a path from a command
const ENDS = new Set(['exit', 'quit', ':q', ':q!', ':wq', ':wq!']), OWN_DOOR = { exit: 'ends', quit: 'ends', logout: 'sign-in', login: 'sign-in' };
/** what the program would take it for → { kind: 'text' } | { kind: 'command', name, more } | { kind: 'refused', code }. `more` = words stand behind the name: a command with something to do, or «/tmp is full», which a program that knows no such command would throw away */
function kindOf(written) {
  const { text } = lettersOf(written), m = COMMAND.exec(text); if (!text) return { kind: 'refused', code: 'nothing' };
  if (ENDS.has(text.toLowerCase())) return { kind: 'refused', code: 'ends' };   // the one word alone ends the program
  if (!m) return { kind: 'text' }; const own = OWN_DOOR[m[1].toLowerCase()]; return own ? { kind: 'refused', code: own } : { kind: 'command', name: m[1], more: text.length > m[0].length };
}

// ── plans ──
const PICTURE = /\.(?:png|jpe?g|gif|webp|bmp|tif|heic|heif|avif|svg)/i;
/** the next piece of these signs: PIECE of them at the most, and no whole picture's path */
function pieceOf(left) { const most = left.slice(0, PIECE).join(''), m = PICTURE.exec(most); return m ? most.slice(0, m.index + m[0].length - 1) : most; }
/** A MESSAGE → { steps, text: what stands in the box } | { refuse: code }. `rest` = no turn is open, as far as known · `as` = 'text': what looks like a command goes as words · 'command': it is one, with the words behind it. Not said, such a text goes nowhere (`which`): only who wrote it knows */
function message(written, { rest = false, as = '' } = {}) {
  const kind = kindOf(written), { text: bare, out } = lettersOf(written); if (kind.kind === 'refused') return { refuse: kind.code };
  if (kind.kind === 'command' && as !== 'text') return kind.more && as !== 'command' ? { refuse: 'which' } : command(bare, { rest });
  const text = /^[!/]/.test(bare) && (bare[0] === '!' || kind.kind === 'command') ? ` ${bare}` : bare;   // a blank in front: «!ls» would run on this machine, and «/api is down» would go nowhere
  if (text.length > LETTERS_MAX) return { refuse: 'too-long' };
  const lines = text.split('\n'), first = pieceOf(signs(lines[0])), write = [], steps = [{ stands: [...EMPTY], write: [paste(first)], then: [stands(first)], ms: 3000 }];
  for (const [i, line] of lines.entries()) { let left = signs(line); if (i) write.push('\n'); else left = left.slice(signs(first).length); while (left.length) { const p = pieceOf(left); write.push(p); left = left.slice(signs(p).length); } }
  if (write.length > WRITES_MAX) return { refuse: 'too-long' };
  let there = first, more = [];   // what stands in the box so far · the pieces of the next step
  const step = () => { if (more.length) { const so = there + more.join(''); steps.push({ stands: [stands(there)], write: more, gap: GAP_MS, then: [stands(so)], ms: 5000 }); there = so; more = []; } };
  for (const p of write) { if (steps.length < LOOKS_MAX && PICTURE.test(more.join('').slice(-PIECE) + p)) step(); more.push(p); } step();   // what would end a picture's path waits until the rest of it stands there: a busy program reads two pieces as one
  const byChord = text.endsWith('\\') && rest;
  steps.push({ stands: [stands(text)], write: [byChord ? SEND_AT_REST : SEND], then: [...EMPTY], ms: 3000 });
  return { steps, sends: steps.length, text, ...(out ? { out } : {}) };
}
/** A COMMAND of the program, by letters and Enter as a person types it, at rest alone. The last step looks whether the box is there again: where it is not, a page of the program's own stands («/model»), and `page` says which step that is */
function command(text, { rest = false } = {}) {
  if (!rest) return { refuse: 'command-in-turn' }; if (text.includes('\n') || text.length > COMMAND_MAX) return { refuse: 'command-lines' };
  return { steps: [
    { stands: [...EMPTY], write: signs(text), gap: GAP_MS, then: [stands(text)], ms: 3000 },
    { stands: [stands(text)], write: [ENTER], then: [{ nowhere: (HEAD + text).slice(0, 200), how: 'begins' }], ms: 3000 },
    { stands: [], write: [], then: [...EMPTY], ms: 2000 },
  ], sends: 2, text, command: true, page: 3 };
}
/** A PAGE BEFORE THE START, answered by its letter: `rows` = all of its rows (src/interactive-claude.js KNOWN_PAGES). Each must stand there letter for letter, with the question below them and the cursor behind it; the letter is read back, and then Enter, once. A page that is another one gets no key of ours */
const YN = 'Enter y/n:', YN_HELP = 'enter to confirm · esc to cancel';
function page(rows, say) {
  const letter = say === 'yes' ? 'y' : 'n', all = [{ rows: { end: 2 }, are: [...rows] }, { row: { end: 0 }, is: YN_HELP }], at = (row, x) => [...all, { row: { end: 1 }, is: row }, { cursor: { end: 1 }, x }], read = at(`${YN} ${letter}`, YN.length + 2);
  return { steps: [{ stands: at(YN, YN.length + 1), write: [letter], then: read, ms: 3000 }, { stands: read, write: [ENTER], then: [{ nowhere: rows[0], how: 'is' }], ms: 10000 }], sends: 2 };
}
/** words that stand in the program's box, letter for letter, leave it. As many ⌫ as it has letters: more than its signs, and one over an empty box does nothing */
function erased(words) {
  const n = words.length, write = []; for (let k = 0; k < n; k += 30) write.push(BACK.repeat(Math.min(30, n - k)));
  return { stands: [stands(words)], write, gap: GAP_MS, then: [...EMPTY], ms: 3000 };
}
/** THE MESSAGES THAT WAIT COME BACK, all of them: the arrow up puts them into the box, a line each, and they are erased there. What they said stands with whoever asked, and nowhere else */
function takeBack(texts) {
  const words = texts.join('\n'); if (!texts.length || !words.trim()) return { refuse: 'nothing-waits' }; if (words.length > LETTERS_MAX) return { refuse: 'too-long-back' };
  return { steps: [{ stands: [...EMPTY, WAITING], write: [UP], then: [stands(words)], ms: 3000 }, erased(words)], text: words };
}
/** WHICH OF THEM STAND ON ITS LINE NOW, where others came up than were asked for: the running turn takes the oldest first, and one may have come behind them (`since`). `rows` = the last rows of the screen as the wrapper sent them along. A row's end is no letter, so only
 *  the signs are compared here; the plan that erases them looks at each letter → those, [] = the box is empty, or null: somebody else's words */
function standing(texts, rows, since = '') {
  if (rows.at(-1) === '$') return []; const at = rows.findLastIndex((r) => r.startsWith(HEAD)), bare = (s) => s.replace(/\s+/g, ''), there = at < 0 ? '' : bare(rows.slice(at).join('').slice(HEAD.length)); if (!there) return null;
  for (const all of since && !texts.includes(since) ? [texts, [...texts, since]] : [texts]) for (let k = 0; k < all.length; k++) if (bare(all.slice(k).join('')) === there) return all.slice(k);
  return null;
}
/** does a page of the program's own stand there: a list, or a yes and no */
const ownPage = (rows) => rows.slice(-8).some((r) => /^(?:Select with numbers|Enter y\/n:)/.test(r));
/** WHICH ONE OF THEM STANDS THERE ALONE, behind a Stop: the program gives back the message of the turn that had said nothing yet, whichever it was → that text · '' = no words stand there: its line was seen empty, or a page of its own stands in its place · null = others do. (`rows` = its last ones: of a text that takes more than those its first row does not come along, and it is no empty line for that) */
function oneOf(texts, rows) { if (rows.at(-1) === '$' || ownPage(rows)) return ''; return texts.find((t) => (standing([t], rows) || []).length === 1) ?? null; }
/** a look at its line, and no key */
const LOOK = Object.freeze([{ stands: [], write: [], then: [...EMPTY], ms: 300 }]);
/** …and a message the program gives back by itself, at a Stop before its first word: it stands in the box already */
const givenBack = (words) => (words && words.length <= LETTERS_MAX ? { steps: [erased(words)], text: words } : { refuse: 'nothing-waits' });

// ── the replies to an ask ──
const QUESTION = 'AskUserQuestion', PLAN = 'ExitPlanMode';
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
/** what kind of ask it is, for a card */
const askKind = (tool) => (tool === QUESTION ? 'question' : tool === PLAN ? 'plan' : 'permission');
/** WHAT THE PROGRAM ITSELF PROPOSES BESIDE A PLAIN YES, for this conversation: 'folder' (this folder, and it asks again for each command), 'edits' (every change of a file goes without a question: a wider mode).
 *  Only what stands in its own call, each as recorded; no rule of ours: one that was handed back did not hold */
function offersOf(offers) {
  const list = Array.isArray(offers) ? offers.filter(plain) : [], one = (f) => list.find(f) || null;
  const folder = one((u) => u.type === 'addDirectories' && u.destination === 'session' && Array.isArray(u.directories) && u.directories.length > 0 && u.directories.every((d) => typeof d === 'string'));
  const edits = one((u) => u.type === 'setMode' && u.mode === 'acceptEdits' && u.destination === 'session');
  return { ...(folder ? { folder } : {}), ...(edits ? { edits } : {}) };
}
const PLAN_MODES = Object.freeze(['default', 'acceptEdits']);   // …a plan goes on in: named by us, else the program goes on by itself in a mode nobody chose
const words = (s) => lettersOf(s).text.slice(0, 8000);
/** THE REPLY TO ONE ASK, made of the program's own call and of what was PRESSED: a page says which button it was, never what the program is told.
 *  `ask` = { tool, input, offers }, whole · `given` = { say: 'yes' | 'folder' | 'edits' | 'no' | 'stop', words?, mode?, answers?: [{ picks: [n], own }] } → { reply: { allow, input?, updates?, message?, interrupt? } } | { refuse: code }.
 *  How the program spells it is its adapter's (ClaudeCodeAdapter.buildHookDecision), the one place that builds an answer */
function answer(ask, given) {
  const kind = askKind(ask.tool), input = plain(ask.input) ? ask.input : {}, press = plain(given) ? given : {}, { say } = press;
  if (say === 'stop') return { reply: { allow: false, interrupt: true } };
  if (say === 'no') return { reply: { allow: false, message: words(press.words) } };
  if (kind === 'question') {
    const qs = Array.isArray(input.questions) ? input.questions : [], got = Array.isArray(press.answers) ? press.answers : []; if (say !== 'yes' || !qs.length) return { refuse: 'no-such-answer' };
    const answers = {};
    for (const [i, q] of qs.entries()) {
      const g = plain(got[i]) ? got[i] : {}, picks = Array.isArray(g.picks) ? g.picks : [], options = Array.isArray(q.options) ? q.options : [], own = words(g.own);
      if (!picks.every((n) => Number.isInteger(n) && plain(options[n])) || (picks.length + (own ? 1 : 0) > 1 && !q.multiSelect)) return { refuse: 'no-such-answer' };
      const said = [...new Set(picks)].sort((a, b) => a - b).map((n) => String(options[n].label)); if (own) said.push(own); if (!said.length) return { refuse: 'not-answered' };
      answers[q.question] = said.join(', ');   // several, as the program's own dialog joins them
    }
    return { reply: { allow: true, input: { ...input, answers } } };
  }
  if (kind === 'plan') return say === 'yes' && PLAN_MODES.includes(press.mode) ? { reply: { allow: true, input, updates: [{ type: 'setMode', mode: press.mode, destination: 'session' }] } } : { refuse: 'no-such-answer' };
  if (say === 'yes') return { reply: { allow: true } };
  const its = say === 'folder' || say === 'edits' ? offersOf(ask.offers)[say] : null; return its ? { reply: { allow: true, updates: [its] } } : { refuse: 'no-such-answer' };
}

module.exports = { HEAD, STOP, EMPTY, LETTERS_MAX, lettersOf, kindOf, message, page, takeBack, standing, ownPage, oneOf, LOOK, givenBack, askKind, offersOf, PLAN_MODES, answer };
