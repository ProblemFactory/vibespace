'use strict';
/**
 * PURE (imports nothing) — WHAT A PROGRAM TELLS ITS TERMINAL OF ITSELF (row B-1c52, unit 3): one line of its output that a terminal does not draw, OSC 7501,
 *
 *     ESC ] 7501 ; state=<working | blocked | idle | done | error> : app=<name> [: kind=<permission | question | auth>] [: id=<a part of it>] ESC \
 *     ESC ] 7501 ; state=clear [: id=<that part>] ESC \
 *
 * READ, NOT MEASURED: the form, and when a word is said, are read in Codex's public source (0.163.0 to 0.177.3; the kind since 0.164.0). Codex says each state once, to any terminal, unasked, and does not say it again as
 * it draws anew. Its questions at a start (trust, hooks, an update) are parts of their own beside the root word, blocked while they stand and cleared after; `clear` without an id takes the root's word back alone.
 *
 * WHO KEEPS IT: the terminal's wrapper (data/bin/pty-wrapper.js), which hears every byte and outlives the hub, in its own record: `told`, the words that stand now. Whose words count, src/backend-caps.js says
 * (`terminalWord`), and what follows from one is src/server/terminal-says.js. A program inside the terminal can print the same line: the word is shown, it reminds, and nothing acts by it.
 *
 * A WORD OF A FORM THAT IS NOT KNOWN IS NO WORD, and what was said before it does not go on standing for it: a state, or a field, that is not in the form above leaves «not known» (`saysIn` → undefined), never the word
 * before it. What names no program is passed over.
 */
const HEAD = '\x1b]7501;';
const CLEAR = `${HEAD}state=clear\x1b\\`;
const LONGEST = 512;            // letters of one word; a longer one is none, and what waits for its end is never more
const MOST = 12;                // words that stand at once, of all programs of one terminal (Codex: its own and those of three questions)
const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,39}$/;
const FIELDS = new Set(['state', 'app', 'kind', 'id', 'msg']);
const STRANGE = '?';            // a word of that program in a form that is not known
const CUT = '-';                // the road to the program was cut: what it says now nobody hears
// (neither can be said by a program: NAME_RE)

/** The words of one stream of output, whatever pieces it comes in → { feed(piece) → [what stood between head and end] } */
function reader() {
  let rest = '';
  const feed = (piece) => {
    const out = [], text = rest + piece; let i = 0; rest = '';
    for (;;) {
      const a = text.indexOf(HEAD, i);
      if (a < 0) { const tail = text.slice(Math.max(i, text.length - HEAD.length + 1)); for (let n = 0; n < tail.length; n++) if (HEAD.startsWith(tail.slice(n))) { rest = tail.slice(n); break; } return out; }
      const from = a + HEAD.length, body = text.slice(from, from + LONGEST + 2), end = body.search(/[\x00-\x1f\x7f]/);
      if (end < 0 && body.length <= LONGEST) { rest = text.slice(a); return out; }                        // its end has not come yet
      if (end >= 0 && body[end] === '\x1b' && end + 1 === body.length && end <= LONGEST) { rest = text.slice(a); return out; }   // …nor the second half of its end
      const whole = end >= 0 && (body[end] === '\x07' || (body[end] === '\x1b' && body[end + 1] === '\\'));
      if (whole) out.push(body.slice(0, end));
      i = from + Math.max(end, 0);                                                                        // (what broke it off may be the head of the next)
    }
  };
  return { feed };
}

/** One word → { app, id, state, kind } ('' where it names none; `state` STRANGE: it is that program's, in a form that is not known), or null: it is nobody's */
function wordOf(said) {
  const f = {}; let strange = false;
  for (const part of String(said).split(':')) {
    const at = part.indexOf('='), name = part.slice(0, at), value = part.slice(at + 1);
    if (at < 1 || Object.hasOwn(f, name) || !FIELDS.has(name)) { strange = true; continue; }
    if (name !== 'msg' && !NAME_RE.test(value)) { strange = true; continue; }
    f[name] = name === 'msg' ? '' : value;                                                                // (free words of the program: never kept)
  }
  if (!f.app && (strange || f.state !== 'clear')) return null;
  return strange || !f.state ? { app: f.app, id: f.id || '', state: STRANGE, kind: '' } : { app: f.app || '', id: f.id || '', state: f.state, kind: f.kind || '' };
}

/** the words that stand, once `word` was said at `at` → a new list, or the same one: nothing changed (a word said again keeps the time it was said first) */
function take(told, word, at) {
  const list = Array.isArray(told) ? told : [], mine = (x) => x.id === word.id && (x.app === word.app || (!word.app && word.state === 'clear'));
  if (word.state === 'clear') return list.some(mine) ? list.filter((x) => !mine(x)) : told;
  const was = list.find(mine); if (was && was.state === word.state && was.kind === word.kind) return told;
  return [...list.filter((x) => x !== was), { ...word, at }].slice(-MOST);
}
/** …all that is said in `text` */
const takeAll = (told, says, at) => says.map(wordOf).filter(Boolean).reduce((l, w) => take(l, w, at), told);
const toldIn = (text, at) => takeAll(null, reader().feed(String(text || '')), at);
/** …once the road to the program was cut: each stands, as one that nobody knows */
const cutOff = (told) => told.map((x) => ({ ...x, state: CUT, kind: '' }));
/** has the wrapper written down yet what was heard last? */
const holds = (told, last) => { if (!last) return true; const x = (Array.isArray(told) ? told : []).find((y) => y.id === last.id && (!last.app || y.app === last.app)); return last.state === 'clear' ? !x || x.state === CUT : !!x && x.state === last.state && x.kind === last.kind; };

const STATE = Object.freeze({ working: 'working', blocked: 'waiting', idle: 'idle', done: 'idle', error: 'idle' });
/** the kinds of src/terminal-says.js WAITS: a permission, an answer. A wait whose kind is not told, or not known, waits all the same */
const KIND = Object.freeze({ permission: 'permission', question: 'input', auth: 'input' });
const inTable = (table, word) => (typeof word === 'string' && Object.hasOwn(table, word) ? table[word] : null);
/** WHAT PROGRAM `app` SAYS NOW, as src/terminal-says.js saysOf has it: { is, kind, at } · null: it says nothing · undefined: it said something that nobody knows (what stood before is not over by that) */
function saysIn(told, app) {
  const mine = (Array.isArray(told) ? told : []).filter((x) => x && x.app === app), root = mine.find((x) => !x.id), at = (x) => (Number.isSafeInteger(x.at) && x.at > 0 ? x.at : null);
  const waits = [root, ...mine].find((x) => x && x.state === 'blocked'); if (waits) return { is: 'waiting', kind: inTable(KIND, waits.kind), at: at(waits) };   // (a question beside a program that rests)
  if (mine.some((x) => !inTable(STATE, x.state))) return undefined;
  return root ? { is: STATE[root.state], kind: null, at: at(root) } : null;
}

module.exports = { CLEAR, LONGEST, MOST, STRANGE, CUT, reader, wordOf, take, takeAll, toldIn, cutOff, holds, saysIn };
