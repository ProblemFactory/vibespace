'use strict';
/**
 * PURE (imports nothing) — WHAT A PROGRAM TELLS ITS TERMINAL OF ITSELF (row B-1c52, unit 3): one line of its output that a terminal does not draw, OSC 7501,
 *
 *     ESC ] 7501 ; state=<working | blocked | idle | done | error> : app=<name> [: kind=<permission | question | auth>] [: id=<a part of it>] ESC \
 *     ESC ] 7501 ; state=clear [: id=<that part>] ESC \
 *
 * MEASURED of Codex 0.177.3 in a terminal, offline (row B-1c52, 主开发 r18560; the words with their times: scripts/fixtures/codex-terminal-words.json). It says each state once, unasked, each in a piece of output of its own, and not again as it
 * draws anew. `done` at a turn's end, `idle` with the first letter behind it, and at once where a turn or an ask is ended with Esc; `error` for a request that was refused; `clear` as an editor of its own takes the terminal, and at its end. Its
 * questions at a start (trust, hooks) are parts with an id, blocked while they stand and cleared after, one behind the other; till the last is answered it has no main word. The word comes about a second before the dialog is drawn.
 * READ ALONE, in its public source: `auth`, the start's question about an update, the versions before (the word since 0.163.0, its kind since 0.164.0), that `clear` without an id takes the main word back alone. NOT SEEN: one that was started through
 * its background server, tmux.
 *
 * WHO KEEPS IT: the terminal's wrapper (data/bin/pty-wrapper.js), which hears every byte and outlives the hub, in its own record: `told`, the words that stand now. Whose words count, src/backend-caps.js says
 * (`terminalWord`), and what follows from one is src/server/terminal-says.js. A program inside the terminal can print the same line: the word is shown, it reminds, and nothing acts by it.
 *
 * A WORD OF A FORM THAT IS NOT KNOWN IS NO WORD, and what was said before it does not go on standing for it: a state, or a field, that is not in the form above leaves «not known» (`saysIn` → undefined), never the word
 * before it. What names no program is passed over.
 */
const HEAD = '\x1b]7501;';
const LONGEST = 512;            // letters of one word; a longer one is none, and what waits for its end is never more
const MOST = 12;                // words that stand at once, of all programs of one terminal (Codex: its own and those of three questions)
const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,39}$/;
const FIELDS = new Set(['state', 'app', 'kind', 'id', 'msg']);
const STRANGE = '?';            // a word of that program in a form that is not known (it cannot be said by a program: NAME_RE)
const OVER = '-';               // a part that was cleared: it stands for nothing, and gives its time to the page behind it (nor can this)
const PAGES_MS = 1000;          // the pages of one start come one behind the other (measured: 46 ms)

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

const over = (x, until) => ({ ...x, state: OVER, until });
/** the words that stand, once `word` was said at `at` → a new list, or the same one: nothing changed. A word said again keeps the time it was said first */
function take(told, word, at) {
  const list = Array.isArray(told) ? told : [], ofIt = (x) => x.id === word.id && (x.app === word.app || !word.app), group = (x) => x.id.split('/')[0];
  if (word.state === 'clear') return !list.some((x) => ofIt(x) && x.state !== OVER) ? told : word.id ? list.map((x) => (ofIt(x) ? over(x, at) : x)) : list.filter((x) => !ofIt(x));
  const was = list.find(ofIt), again = !!was && was.state === word.state && was.kind === word.kind;
  // a main word comes once the last page of a start is answered: with it goes what was cleared, and a page that stood as the road was cut (its end was said to nobody)
  const ends = (x) => !word.id && x !== was && x.app === word.app && (x.state === OVER || x.cut === true);
  if (again && !was.cut && !list.some(ends)) return told;
  // the pages of one start are one wait: a part that asks right behind another one's end has that one's time
  const before = word.id && word.state === 'blocked' && !again ? list.find((x) => x.app === word.app && x.state === OVER && group(x) === group(word) && Math.abs(at - x.until) <= PAGES_MS) : null;
  return [...list.filter((x) => x !== was && x !== before && !ends(x)), { ...word, at: again ? was.at : before ? before.at : at }].slice(-MOST);
}
/** …all that is said in `text` */
const takeAll = (told, says, at) => says.map(wordOf).filter(Boolean).reduce((l, w) => take(l, w, at), told);
/** …ONCE THE ROAD TO THE PROGRAM WAS CUT → the words that stand. What it says meanwhile nobody hears, and it does not say it again. A question goes on standing: a key that went to it just then may have answered it, but far more often
 *  none did, and one that is never told is worse than one that is told until the next word (the first letter typed there brings one). Whatever else it said may be over: that is taken back, and the terminal is not known until then */
const cutOff = (told) => { const stands = told.filter((x) => x.state === 'blocked'); return stands.length === told.length && stands.every((x) => x.cut) ? told : stands.map((x) => ({ ...x, cut: true })); };
/** the line that says such a word, or that it is over: the wrapper's own to whoever listens, where the record went on without a word of the program */
const lineOf = (x) => `${HEAD}state=${x.state === OVER ? 'clear' : x.state}:app=${x.app}${x.kind && x.state !== OVER ? `:kind=${x.kind}` : ''}${x.id ? `:id=${x.id}` : ''}\x1b\\`;
/** does the wrapper's record hold what was heard last of program `app` (`last`, with the moment it was heard, by the same clock), or something newer? (one that lies ahead of the clock `now` is no newer: the clock was set back) */
const holds = (told, last, app, now) => { if (!last) return true; const x = (Array.isArray(told) ? told : []).find((y) => y.app === app && y.id === last.id), newer = !!x && x.at > last.at && x.at <= now; return newer || (last.state === 'clear' ? !x || x.state === OVER : !!x && x.state === last.state && x.kind === last.kind); };

const STATE = Object.freeze({ working: 'working', blocked: 'waiting', idle: 'idle', done: 'idle', error: 'idle' });
/** the kinds of src/terminal-says.js WAITS: a permission, an answer. A wait whose kind is not told, or not known, waits all the same */
const KIND = Object.freeze({ permission: 'permission', question: 'input', auth: 'input' });
const inTable = (table, word) => (typeof word === 'string' && Object.hasOwn(table, word) ? table[word] : null);
/** WHAT PROGRAM `app` SAYS NOW, as src/terminal-says.js saysOf has it: { is, kind, at } · null: it says nothing · undefined: it said something that nobody knows (what stood before is not over by that) */
function saysIn(told, app) {
  const mine = (Array.isArray(told) ? told : []).filter((x) => x && x.app === app && x.state !== OVER), root = mine.find((x) => !x.id), at = (x) => (Number.isSafeInteger(x.at) && x.at > 0 ? x.at : null);
  const waits = [root, ...mine].find((x) => x && x.state === 'blocked'); if (waits) return { is: 'waiting', kind: inTable(KIND, waits.kind), at: at(waits) };   // (a question beside a program that rests)
  if (mine.some((x) => !inTable(STATE, x.state))) return undefined;
  return root ? { is: STATE[root.state], kind: null, at: at(root) } : null;
}

module.exports = { LONGEST, MOST, STRANGE, OVER, PAGES_MS, reader, wordOf, take, takeAll, cutOff, over, lineOf, holds, saysIn };
