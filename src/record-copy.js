'use strict';
/**
 * record-copy.js — A CONVERSATION WHOSE PROGRAM'S OWN FILE IS GONE (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * A program clears its old transcripts away, or somebody does; what VibeSpace has of such a conversation is its record. A record is a copy that is made again at any time, and here nothing is left to make it of: so its cards are written among VibeSpace's own lines first (data/own-lines, src/server/own-lines-store.js
 * keepCopy: the secrets taken out, synced, backed up and deleted with the rest), one line a card, and from then on its record is made of those.
 *   · `linesOf`  the cards of a record as such lines, a page at a time: the name, the turn and the words of each, and how much of it stood in the file alone (`cut`).
 *   · `make`     the record of such lines. The names and the turns are those the cards had. No place in a file is told: there is none. A record that our own lines have not (the person wants none kept, or it could not be) is laid with them.
 *   · WHAT STANDS IS NEVER WRITTEN OVER BY LESS (`against`): a record that brings nothing new writes nothing; one that has all of a copy takes its place; else only the cards that nobody has are written, as a PART: the first of each stretch says behind which card it stood (`behind`). So a line that a program takes back
 *     in its file costs a line here, and not the conversation once more. A tool's card that waits for its answer in the one and has it in the other counts as less.
 *   · ONE ORDER (`Order`): a part's stretch goes behind the card it stood behind, and there in front of what was said later; a conversation that was begun anew under its id, behind the older one.
 * It runs in the two threads of the records (src/record-worker.js): `linesOf` where a record is read, `make` where one is made.
 */
const fs = require('fs');
const path = require('path');
const FORM = require('./record-form.js');
const FILE = require('./record-file.js');
const MAKER = require('./record-maker.js');
const OWN = require('./own-lines.js');

const SID = 'r', PAGE = 1024 * 1024, TORN = new Set([11, 26]), { CARD, isCard } = OWN;   // (TORN: SQLITE_CORRUPT, SQLITE_NOTADB)
const isoOf = (t) => { const d = new Date(Number(t) || NaN); return Number.isNaN(d.getTime()) ? '' : d.toISOString(); };

/** how a conversation is called that nobody gave a name: the first words of the person's, of such lines */
const nameIn = (lines) => { for (const l of lines) { let r = null; try { r = JSON.parse(l); } catch { continue; } const b = isCard(r) && r.card.role === 'user' && !r.card.originKind && Array.isArray(r.card.content) ? r.card.content.find((x) => x && x.type === 'text' && String(x.text || '').trim()) : null; if (b) return String(b.text).replace(/\s+/g, ' ').trim().slice(0, 80); } return ''; };
/** a record's cards behind a place, as lines → { lines, next: the place to go on from, or null: that was all, torn?: …all that can be read: a page behind these is broken, run }. `spans`: only these (`against` → `rest`) */
function linesOf(db, { from = 0, most = PAGE, spans = null }) {
  const lines = [], of = db.prepare('SELECT ord, name, turn, ts, uuid, fat, body FROM card WHERE ord >= ? AND ord <= ? ORDER BY ord'); let size = 0, next = null, torn = false; const { file } = MAKER.metaOf(db);
  try { for (const [a, b, name, turn] of (spans || [[1, Number.MAX_SAFE_INTEGER]]).filter((x) => x[1] > from)) {
    for (const r of of.iterate(Math.max(a, from + 1), b)) {
      const l = `{"ts":${JSON.stringify(isoOf(r.ts))},"type":"acp","kind":"${CARD}","name":${JSON.stringify(r.name)},"turn":${Number(r.turn)}${spans && Number(r.ord) === a ? `,"behind":${JSON.stringify([name, turn])}` : ''}${r.uuid ? `,"uuid":${JSON.stringify(r.uuid)}` : ''}${r.fat > 0 ? `,"cut":${Number(r.fat)}` : ''},"card":${r.body}}`;
      lines.push(l); size += l.length; if (size >= most) { next = Number(r.ord); break; }
    }
    if (next !== null) break;
  } } catch (e) { if (!lines.length || !(e && TORN.has(e.errcode & 0xff))) throw e; next = null; torn = true; }
  return { lines, next, ...(torn ? { torn } : {}), run: file && file.head ? OWN.copyRun(file.head) : null };
}
const NAME = new RegExp(`^\\{"ts":"[^"]*","type":"acp","kind":"${CARD}","name":("(?:[^"\\\\]|\\\\.)*")`);
/** a card, as its record has it or as such a line: a tool's that has no answer yet */
const waits = (body) => body.includes('"role":"tool"') && !body.includes('"toolStatus":"');
/** the cards of a copy, or of another record: [name, does it wait for what its tool gives back] */
function* namesIn({ kept = null, than = null }) {
  if (than) { for (const r of than.prepare('SELECT name, body FROM card').iterate()) yield [r.name, waits(r.body)]; return; }
  const fd = FILE.open(kept); try { for (const ls of FILE.linesFrom(fd, { end: fs.fstatSync(fd).size })) for (const l of ls) { const m = NAME.exec(l.text || ''); if (m) yield [JSON.parse(m[1]), waits(l.text)]; } } finally { FILE.close(fd); }
}
/** A BRANCH's RECORD HAS ITS PARENT'S WORDS AMONG ITS OWN (src/codex-record.js; `theirs`, by the maker). They are the parent's: a copy has none of them, nor a record made of this one, or they would stand where a deletion of the parent does not look → the stretches that are its own, [[from, to, the card in front, its turn]], or null: every card is */
function ownOf(db) {
  const theirs = MAKER.metaOf(db).theirs || [], out = []; if (!theirs.length) return null; const card = db.prepare('SELECT name, turn FROM card WHERE ord = ?'); let from = 1;
  for (const [a, b] of [...theirs, [Number.MAX_SAFE_INTEGER, 0]]) { if (a > from) { const f = from > 1 ? card.get(from - 1) : null; out.push([from, a - 1, ...(f ? [f.name, Number(f.turn)] : ['', 0])]); } from = Number(b) + 1; } return out;
}
/** A RECORD BESIDE WHAT THERE IS OF THE SAME CONVERSATION (`kept`: the files of its copies, `than`: other records), card by card → { less: of each of them, has it something that this one lacks; rest: the stretches of its cards that none of them has, [[from, to, the card in front, its turn]]; all: that is every one of its cards; own: where others' stand among them, its own as such stretches }; where a page of it is broken, rest: null */
function against(db, { kept = [], than = [] }) {
  const own = ownOf(db), spans = own || [[1, Number.MAX_SAFE_INTEGER, '', 0]], its = new Map(), had = new Set(), less = [], rest = []; try { for (const [a, b] of spans) for (const r of db.prepare('SELECT name, body FROM card WHERE ord >= ? AND ord <= ?').iterate(a, b)) its.set(r.name, waits(r.body)); } catch (e) { if (!(e && TORN.has(e.errcode & 0xff))) throw e; return { less: [], rest: null, all: !own, ...(own ? { own } : {}) }; }
  for (const o of [...kept.map((f) => ({ kept: f })), ...than.map((d) => ({ than: d }))]) { let more = false; for (const [name, open] of namesIn(o)) { const mine = its.get(name); if (mine === undefined) more = true; else if (open && !mine) continue; else { had.add(name); if (mine && !open) more = true; } } less.push(more); }
  for (const [a, b, ...first] of spans) { let on = null, front = first; for (const r of db.prepare('SELECT ord, name, turn FROM card WHERE ord >= ? AND ord <= ? ORDER BY ord').iterate(a, b)) { const ord = Number(r.ord); if (had.has(r.name)) { on = null; front = [r.name, Number(r.turn)]; } else { if (!on) rest.push(on = [ord, ord, ...front]); on[1] = ord; } } }
  return { less, rest, all: had.size === 0, ...(own ? { own } : {}), ...(MAKER.metaOf(db).form !== FORM.FORM ? { old: true } : {}) };   // (old: of another form, which no window can read)
}
/** the order of cards that come from several tellings: each behind the one in front of it there; `ts`: what was said earlier stands in front; `step`: how many turns behind the one in front of it. → `rows()`: [ord as it was laid, place, turn] */
class Order {
  constructor() { this.next = [0]; this.ts = [0]; this.step = [0]; this.last = 0; }   // (0: the place in front of all)
  lay(front, ts, step) { const o = this.next.length; this.ts[o] = ts || 0; this.step[o] = step; let p = front; if (p !== this.last) for (let q = this.next[p]; q && ts && this.ts[q] && this.ts[q] <= ts; q = this.next[q]) p = q; this.next[o] = this.next[p]; this.next[p] = o; if (p === this.last) this.last = o; return o; }
  * rows() { let n = 0, turn = 0; for (let o = this.next[0]; o; o = this.next[o]) { turn += this.step[o]; yield [o, ++n, turn]; } }
}
/** a picture whose bytes stood in the file alone: the page says that it is no longer kept (`late`: that it cannot be read just now), and how large it was */
const unkept = (b, late = false) => (b && b.type === 'image' && b.away > 0 && !b.data ? { ...b, gone: true, ...(late ? { late } : {}), bytes: Math.round(b.away * 3 / 4) } : b);
/** in a copy, where a page of its record could not be read any more: what stood from there on is in no file */
const GAP = '{"ts":"","type":"acp","kind":"lines_missing","lines":1}', isGap = (r) => !!r && r.kind === 'lines_missing';
/** a source's cards, and its gap: a copy's lines, or those of a record that no copy has. A record of which a page is broken gives what stands in front of that, and then the gap */
function* cardsIn(src, open) {
  if (!src.rec) { const fd = FILE.open(src.file); try { for (const ls of FILE.linesFrom(fd, { end: fs.fstatSync(fd).size })) for (const l of ls) { let r = null; try { r = JSON.parse(l.text); } catch { continue; } if (isCard(r) || isGap(r)) yield r; } } finally { FILE.close(fd); } return; }
  let db = null; try { db = open(src.file); const spans = ownOf(db); for (let from = 0; from !== null;) { const page = linesOf(db, { from, spans }); for (const l of page.lines) yield JSON.parse(l); if (page.torn) yield JSON.parse(GAP); from = page.next; } } catch (e) { if (!(e && TORN.has(e.errcode & 0xff))) throw e; yield JSON.parse(GAP); } finally { if (db) db.close(); }
}
/** the record of a conversation's copies, the older one in front; of `recs`, records that none of those has, the older one in front as well; and of `parts`, the copies that are a part of one of those, behind them all. Where nobody has the card that a part's stretch stood behind, something is missing in between (`holes`) → as record-maker.js `make` says it */
function make({ open, dir, stem, made = 0, above = 0, files, recs = [], parts = [], mark }) {
  const fileOf = (n) => path.join(dir, FORM.fileOf(stem, n)), its = [...files, ...recs, ...parts].map((f) => { const s = fs.statSync(f); return [path.basename(f), s.size, Math.round(s.mtimeMs), s.ino]; }); let db = null;
  try {
    if (made) try { db = open(fileOf(made)); const was = MAKER.metaOf(db); if (was.form === FORM.FORM && was.mark === mark && JSON.stringify(was.copies) === JSON.stringify(its)) return { made, how: 'none', cards: was.cards, changed: 0 }; } catch { /* no database any more: it is made anew beside it */ } finally { if (db) { db.close(); db = null; } }
    const next = Math.max(made, above) + 1, f = fileOf(next), away = () => { for (const x of ['', '-wal', '-shm', '-journal']) fs.rmSync(f + x, { force: true }); };
    fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 }); away(); fs.closeSync(fs.openSync(f, 'wx', 0o600));
    try {
      db = open(f); MAKER.begin(db, { mark, copies: its, cards: 0 }); const put = db.prepare(`INSERT OR IGNORE INTO card (ord, ${FORM.CARD_COLUMNS.join(', ')}) VALUES (?, ${FORM.CARD_COLUMNS.map(() => '?').join(', ')})`), ordOf = db.prepare('SELECT ord FROM card WHERE name = ?'), order = new Order(); let n = 0, till = 0, holes = 0;
      const open1 = new Set(), again = db.prepare('UPDATE card SET body = ?, fat = ?, rest = ?, marks = ?, rev = ? WHERE name = ?');
      db.exec('BEGIN');
      for (const src of [...files.map((file) => ({ file })), ...recs.map((file) => ({ file, rec: true })), ...parts.map((file) => ({ file }))]) {
        let front = null, turn = 0;   // (front: the card in front of this one, in this telling, and its turn)
        for (const r of cardsIn(src, open)) {
          if (isGap(r)) { holes++; continue; }
          const own = Number(r.turn) || 0, row = FORM.rowOf({ ...alone(r.card), id: `${SID}:${r.name}`, turnIndex: own, ...(r.uuid ? { uuid: r.uuid } : {}) }, { sessionId: SID, ids: true, src: 1, all: true }); row.fat = Number(r.cut) || 0;
          if (Array.isArray(r.behind)) { const it = r.behind[0] ? ordOf.get(String(r.behind[0])) : { ord: 0 }; if (!it) holes++; front = it ? Number(it.ord) : row.ts ? 0 : order.last; turn = it ? Number(r.behind[1]) || 0 : own; }   // (nobody has that card: by its time)
          if (Number(put.run(n + 1, ...FORM.CARD_COLUMNS.map((k) => row[k])).changes)) {
            n++; front = front === null ? order.lay(order.last, row.ts, own + (n > 1 ? 1 : 0)) : order.lay(front, row.ts, Math.max(0, own - turn)); till = Math.max(till, Date.parse(r.ts) || 0); if (waits(row.body)) open1.add(row.name);
          } else { front = Number(ordOf.get(row.name).ord); if (open1.has(row.name) && !waits(row.body)) { open1.delete(row.name); again.run(row.body, row.fat, row.rest, row.marks, row.rev, row.name); } }
          turn = own;
        }
      }
      const move = db.prepare('UPDATE card SET ord = ?, turn = ? WHERE ord = ?'), turnOf = db.prepare('SELECT turn FROM card WHERE ord = ?'); let off = 0;   // (first out of the way, below nought, and then each to its place)
      for (const [ord, place, t] of order.rows()) if (ord !== place || Number(turnOf.get(ord).turn) !== t) { move.run(-place, t, ord); off++; } if (off) db.exec('UPDATE card SET ord = -ord WHERE ord < 0');
      MAKER.turns(db, 0); for (const [k, v] of Object.entries({ till, holes })) db.prepare('INSERT INTO facts (k, v) VALUES (?, ?)').run(k, JSON.stringify(v)); MAKER.setMeta(db, 'cards', n); db.exec('COMMIT');
      if (!n) { db.close(); db = null; away(); return { no: 'nothing-said', made }; }
      return { made: next, how: 'whole', cards: n, changed: 0 };
    } catch (e) { if (db) { db.close(); db = null; } try { away(); } catch { /* nobody's: it goes as the folder is opened */ } throw e; }
  } finally { if (db) db.close(); }
}
/** …and a card of a record whose own file is not there, or cannot be read just now (`late`), as a page draws it */
const alone = (c, late = false) => { const a = late && c.cut > 0 ? { ...c, cutLate: true } : c; return Array.isArray(c.content) && c.content.some((b) => unkept(b) !== b) ? { ...a, content: c.content.map((b) => unkept(b, late)) } : a; };
module.exports = { GAP, nameIn, linesOf, against, Order, alone, make };
