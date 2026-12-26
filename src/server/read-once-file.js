'use strict';
// WHICH LINES OF A CONVERSATION's FILE ARE A SECOND PLACE, KEPT ON THE HUB (E8, the loaded list's other half: the pages above it, the turn map, the search; row B-54e3, unit B
// commit (b), 主开发 r16307; lane lg-vault-file). The rule is src/read-once.js, the fact's maker src/transcript-folds.js `repeats`, its only asker the gap route (src/routes/sessions.js).
//   · THE LIST KNOWS ITS OWN RECORDS; what stands above it needs one fact of the whole file. NOBODY WAITS FOR IT: `placesOf` answers from memory, and where nothing is kept, or the
//     file has grown past what is, it sends a look behind the answer (codex.js backgroundRead: a lane of its own, one look at a time). The page's first ask is the map's, as the window
//     opens; so the fact is there, as a rule, when a person first scrolls past the list (a file held whole has none above it: there the first search sends the look). A page drawn before it stays as it is drawn, a record the list holds too under a name of its own.
//   · THE FACT ONLY GROWS, and it is one file's: what was told to a line holds in the longer file, so an answer from an older look leaves out too little, never a word. A file written
//     anew under its own number is another file: every ask has the fact judged by the line it was told to (`toldOf`: does it begin where it did; src/adapters/codex.js jsonlGapInfo), and
//     one that does not hold is none until the next look.
//   · TWO RULES ON A FILE. `list`: a record the asking window's list holds has its place there, and the pages above leave it out. `alone`: each record at its first line. By the second go a
//     jump's pages: the list is not on the screen, and the first lines are the order things were said in. A LIST THAT LET GO OF ITS BEGINNING (a floor: 主开发 r18016) holds what it holds now:
//     a record that stood in what it let go has no place in it any more, written again below or not (the list drew it at the one place its load gave it). Whoever draws the page goes by it: the whole
//     file's conversion draws a record at its first line and at no other, so one written twice above the list stands there, and one the list holds is the list's.
//   · WHO HAS NONE: a harness whose cards carry no record's id, a paired machine's file (its pages show every place, as ever), a conversation in several files.
const ONCE = require('../read-once.js');

const AGAIN_MS = 60000, KEEP = 256;
const KEPT = new Map();   // a file's path → { mark: { dev, ino, line, byte } what it was told of (null: nothing yet), with `runs`, the fact itself, on it; at: when its last look was sent, out: is one in flight, told: was its failure said }
/** THE FACT AND WHAT IT WAS TOLD OF ARE ONE OBJECT: an ask is judged by the pair it began with (`gap.read.told`), whatever came home meanwhile. `runs` is no field that is counted, so the line
 *  reader, in its worker, is handed the four numbers alone */
const factOf = (x) => Object.freeze(Object.defineProperty({ dev: x.fid.dev, ino: x.fid.ino, line: x.to, byte: x.byte }, 'runs', { value: x.runs }));
const cardUuid = (backend) => { try { return require('../harnesses').get(backend)?.Normalizer?.CARD_UUID === true; } catch { return false; } };
const steady = () => globalThis.performance.now();   // a clock that is set never makes a look wait

/** one look behind an answer. It tells nobody: its failure is one line in the journal, once a file */
function look(fp, backend, row) {
  row.at = steady(); row.out = true;
  Promise.resolve().then(() => require('../adapters/codex.js').transcriptFoldsAsync(fp, backend, { kind: 'repeats' }, null, { background: true })).then((x) => {
    if (x && x.fid && Array.isArray(x.runs) && Number.isFinite(x.to) && Number.isFinite(x.byte)) row.mark = factOf(x);
  }, (e) => {
    if (!row.told) console.warn(`[transcript] which records of a conversation's file are written twice could not be told (${(e && (e.code || e.name)) || 'failed'}): the pages above its list show each of their places`);
    row.told = true;
  }).then(() => { row.out = false; });
}

/** What is known of a file, for its facts to be judged with (transcript-service gapInfo `told`): null, nothing */
const toldOf = (fp) => (KEPT.get(fp) || {}).mark || null;
/** The places of the file `gap` was read from (transcript-service gapInfo: `gap.read` = its numbers, the lines the asking window's list was read from, and what of the fact holds in it) →
 *  { list, alone, known }, each src/read-once.js placesFor, `known` = is the list's own place told (without it `list` is `alone`); null: nothing in it is known to be written twice */
function placesOf({ fp, gap, backend, host = null } = {}) {
  const at = gap && gap.read;
  if (!fp || !at || !at.fid || gap.parts || host || !cardUuid(backend)) return null;
  const row = KEPT.get(fp) || { mark: null, at: -Infinity, out: false, told: false }, m = at.told, same = !!m && String(m.dev) === String(at.fid.dev) && String(m.ino) === String(at.fid.ino);
  KEPT.delete(fp); KEPT.set(fp, row);
  while (KEPT.size > KEEP) KEPT.delete(KEPT.keys().next().value);
  if (!row.out && !(same && m.line >= gap.totalLines) && steady() - row.at >= AGAIN_MS) look(fp, backend, row);
  if (!same || !m.runs.length) return null;
  const alone = ONCE.placesFor(m.runs, { to: m.line }), from = gap.ceiling === 'stamp' ? gap.tailStartLine : 0;   // from: the line the list begins at now, past the one it was loaded from where a floor stands
  return { list: at.held ? ONCE.placesFor(m.runs, { begin: at.held[0], end: at.held[1], now: Math.max(at.held[0], from), to: m.line }) : alone, alone, known: !!at.held };
}

const PAGES = 4;
/** A PAGE OF A WINDOW, each record at its one place (`once`): `read(at)` → the page from the line `at` on (null: the ask's own), `wear(page)` → { cards, said, took } its cards as the file's own
 *  rows left them, by the places the page itself is shown by (`once`, none where the page came without its records); what goes is left out behind that (`page.apart`, src/read-once.js onePlace), for a rewind names a message by the card it was said behind,
 *  and a rewind's notice counts those that stay (src/server/card-lines.js countAgain). A page whose every card went is read on, up to PAGES of them: a
 *  person who scrolled is not left before an empty one. → { page: the lines covered in all, cards, said }, or { page } where the reader answered none (a refusal by its name) */
async function pageOf(once, read, wear, { down = false, end = Infinity } = {}) {
  let first = null, page = null, back = null, said = null;
  for (let n = 1; ; n++) {
    const next = await read(page && (down ? page.toLine : page.fromLine));
    if (!next || !Array.isArray(next.messages)) return first ? { page, cards: [], said } : { page: next, cards: null, said: null };
    const by = next.apart ? once : null;
    back = await wear(next, by, by && next.apart.extra);
    first = first || next; said = said || back.said;
    page = first === next ? next : { ...first, ...next, ...(down ? { fromLine: first.fromLine } : { toLine: first.toLine }) };
    const cards = by ? require('./card-lines.js').countAgain(back.cards, ONCE.onePlace(back.cards, by, next.apart), back.took) : back.cards;
    const more = down ? next.toLine < end : next.fromLine > 0;
    if (more && once) {   // nothing but second places from there on: the page says that it is the last one that way, or the person would be offered one more, with nothing in it
      const l = ONCE.pageLines(once, down ? next.toLine : next.fromLine, 1, down ? { down, end } : {});
      if (l.from >= l.to) return { page: { ...page, ...(down ? { toLine: end } : { fromLine: 0 }) }, cards, said };
    }
    if (cards.length || !once || n >= PAGES || !more) return { page, cards, said };
  }
}

module.exports = { toldOf, placesOf, pageOf, AGAIN_MS, _keptForTest: KEPT };
