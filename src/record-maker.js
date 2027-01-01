'use strict';
/**
 * record-maker.js — THE ROWS OF A CONVERSATION's RECORD ARE LAID HERE, AND NOWHERE ELSE (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * `lay` takes the records behind a place and gives the record as a whole reading would: the reader is laid back at that place (src/record-state.js), reads on, and everything from there on is replaced in ONE transaction: cards, turns, facts, places.
 * Killed at any moment the file stands one step earlier, and the next making goes on from there.
 *   · ABOVE THE PLACE a card changes by its name alone (a question answered, a result that came late); no place ever moves.
 *   · THE NEWEST STOPS are kept, `STOPS` of them: a source whose end was written anew is gone back into, never read from its beginning for that.
 *     LIMIT: gone back into an older stop, a card that was closed there already and was changed by a line behind it keeps that change; the standing check finds it.
 *   · A CARD THAT COMES BACK CUT is read again from its own lines first (`whole`), for a result is added to what stands on it.
 * `make` is the whole of one making: which lines (src/record-source.js), from where on, into which file. A record of another form, of another reader (`mark`) or of other runs is not mended: it is made anew BESIDE the one in force, under the next number, and only the owner
 * says which one is in force (src/server/conversation-record.js); one that was broken off is nobody's, and is written over. The database is handed to it (`open`): one thread alone opens one, src/record-worker.js.
 */
const fs = require('fs');
const path = require('path');
const FORM = require('./record-form.js');
const STATE = require('./record-state.js');
const SOURCE = require('./record-source.js');

const STOPS = 4, SID = 'r';

const NAMES = FORM.CARD_COLUMNS.join(', '), ASKS = FORM.CARD_COLUMNS.map(() => '?').join(', ');
/** a new record's tables; `meta`: whose it is, in words the owner reads */
function begin(db, meta = {}) {
  db.exec('BEGIN');
  try {
    for (const s of FORM.SCHEMA) db.exec(s);
    const put = db.prepare('INSERT INTO meta (k, v) VALUES (?, ?)'); for (const [k, v] of Object.entries({ form: FORM.FORM, ...meta })) put.run(k, JSON.stringify(v));
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
const metaOf = (db) => Object.fromEntries(db.prepare('SELECT k, v FROM meta').all().map((r) => [r.k, JSON.parse(r.v)]));
const setMeta = (db, k, v) => db.prepare('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v').run(k, JSON.stringify(v));
/** the places it may go on from, the newest first → [{ ord, places }]; `ord` = how many cards stand above it */
const stopsOf = (db) => db.prepare('SELECT ord, places FROM stop ORDER BY ord DESC').all().map((r) => ({ ord: r.ord, places: JSON.parse(r.places) }));

/** THE CARDS OF WHAT AN AGENT MADE (a file it wrote, a page) are no lines of its: they are derived from the lines, one behind the line that made each, and one that is written again says so on the card it has (src/normalizers.js artifactDeriver, by the same rows and the same placing).
 *  `from`: the rows as they stood at the place it goes on from; `hold(id)`: a card that stands above is brought in first */
function deliverables(mm, { artifactsOf, cwd = '' }, from, hold) {
  const AF = require('./artifacts.js'), N = require('./normalizers.js'); let rows = from || {};
  return { rows: () => rows, behind(rec) {
    let ops = []; try { ops = AF.quotedOps(artifactsOf(rec) || []); } catch { return; }   // (a link in the quote of an answer to a For-you item: whose ask it was no thread knows, so it says nothing)
    for (const o of ops) { const r = AF.apply(rows, { host: '', cwd, ...o, at: N.recordAt(rec), by: AF.opAuthor(o) }); if (r.skipped || !r.row) continue; rows = r.rows; if (!AF.cardWorthy(r.row)) continue; const b = AF.cardBlock(r.row); hold(N.artifactCardId(mm, b.key)); if (!N.patchArtifactCard(mm, b, { emit: false })) N.placeArtifactCard(mm, b); }
  } };
}
/** THE RECORDS BEHIND A PLACE ARE LAID. `newReader(sessionId)` → an empty normalizer of the program's; `from`: one of `stopsOf`, null = from the beginning; `endsTurn(rec)`: may a place stand behind it; `placeOf(rec)`: how the source calls the place behind it;
 *  `whole(name, row)`: a card's own records again, where its row is cut (none: as it is kept); `ids`: does the reader stamp a record's id; `all`: nobody else has the conversation, and each card is kept whole; `makes`: { artifactsOf, cwd }, how its deliverables are read. → { cards, laid, changed, stops } */
function lay(db, records, { newReader, from = null, endsTurn, placeOf, whole = () => null, ids = false, src = null, all = false, makes = null }) {
  const mm = newReader(SID), base = from ? from.ord : 0, byName = db.prepare('SELECT ord FROM card WHERE name = ? AND ord <= ?'), byNative = db.prepare('SELECT * FROM card WHERE native = ? AND ord <= ? ORDER BY ord DESC LIMIT 1');
  const has = (name) => !!byName.get(name, base);   // `ord` counts from 1: those above the place are 1 … base
  let at = new Map(), laid = 0, odd = 0, till = 0, holes = 0;   // (`till`: when the last line of all was said, whether a card came of it or not; `holes`: how many lines are in no file; `odd`: lines at which the reader threw: each costs itself, as in a live list)
  const left = from ? JSON.parse(Buffer.from(db.prepare('SELECT state FROM stop WHERE ord = ?').get(base).state).toString('utf8')) : null; if (left) { at = STATE.layBack(mm, left, { has }); till = Number(left.till) || 0; holes = Number(left.holes) || 0; } else mm._leftRows = { findId: () => -1 };
  const row = (c) => FORM.rowOf(c, { sessionId: SID, ids, src, all }), stands = db.prepare('SELECT rev FROM card WHERE ord = ?'), was = new Map([...at].map(([c, ord]) => [c, (stands.get(ord) || {}).rev]));   // as the FILE has it: behind an older stop it may say what a line did to it that is not there any more
  /** a card that stands above the place, whole, as a line behind it is going to change it */
  const bring = (r) => { const card = (r.fat > 0 && whole(r.name, r)) || FORM.cardOf(r, { sessionId: SID }); STATE.layCard(mm, card, at, r.ord); was.set(card, r.rev); laid++; };
  const named = db.prepare('SELECT * FROM card WHERE name = ? AND ord <= ?'), made = makes && typeof makes.artifactsOf === 'function' ? deliverables(mm, makes, left && left.made, (id) => { if (mm.messageIndex.has(id)) return; const r = named.get(FORM.nameOf(id, SID), base); if (r) bring(r); }) : null;
  let n = base; const place = () => { n = base; for (const c of mm.messages) if (!at.has(c) || at.get(c) > base) at.set(c, ++n); };
  const ends = []; for (let i = records.length - 1; i >= 0 && ends.length < 6 * STOPS; i--) if (endsTurn(records[i])) ends.push(i);
  const last = new Set(ends), stops = [];   // (a state may be as large as its cards are: STOPS of them are held, the oldest goes as the next one comes)
  records.forEach((rec, i) => {
    for (const id of STATE.wants(mm, rec)) {
      const r = byNative.get(id, base); if (r) bring(r);
    }
    try { mm._feedRecord(rec, false); } catch { odd++; } if (made) made.behind(rec); { const t = Date.parse(rec.ts); if (t) till = t; if (rec.kind === 'lines_missing') holes += Number(rec.lines) || 0; }
    if (last.has(i) && STATE.mayStop(mm)) { place(); stops.push({ ord: n, places: placeOf(rec), state: JSON.stringify({ ...STATE.stateOf(mm, { ordOf: (c) => at.get(c) }), till, holes, ...(made ? { made: made.rows() } : {}) }) }); if (stops.length > STOPS) stops.shift(); }
  });
  mm._finishHistory(); place();
  const put = db.prepare(`INSERT INTO card (ord, ${NAMES}) VALUES (?, ${ASKS})`), change = db.prepare(`UPDATE card SET ${FORM.CARD_COLUMNS.map((c) => `${c} = ?`).join(', ')} WHERE ord = ?`); let changed = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM card WHERE ord > ?').run(base); db.prepare('DELETE FROM stop WHERE ord > ?').run(base);
    let first = Infinity;
    for (const c of mm.messages) {
      const ord = at.get(c);
      if (ord <= base && FORM.revOf(c, { all }) === was.get(c)) continue;
      const r = row(c), v = FORM.CARD_COLUMNS.map((k) => r[k]); first = Math.min(first, r.turn);
      if (ord > base) put.run(ord, ...v); else { change.run(...v, ord); changed++; }
    }
    if (first < Infinity) turns(db, first);
    const keep = db.prepare('INSERT OR REPLACE INTO stop (ord, places, state) VALUES (?, ?, ?)'); for (const s of stops) keep.run(s.ord, JSON.stringify(s.places), Buffer.from(s.state, 'utf8'));
    db.prepare(`DELETE FROM stop WHERE ord NOT IN (SELECT ord FROM stop ORDER BY ord DESC LIMIT ${STOPS})`).run();
    const fact = db.prepare('INSERT INTO facts (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v'); for (const [k, v] of Object.entries({ status: mm.status(), todos: mm.taskState().todos, queue: mm.queueState ? mm.queueState() : [], till, holes })) fact.run(k, JSON.stringify(v ?? null));
    setMeta(db, 'cards', n);
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* the first word is the one that is told */ } throw e; }
  return { cards: n, laid, changed, odd, stops: stopsOf(db).length };
}
/** the turns from `n` on, made of their cards: where each begins, when, and the first words of the person's */
function turns(db, n) {
  db.prepare('DELETE FROM turn WHERE n >= ?').run(n);
  db.prepare('INSERT INTO turn (n, first, ts, till) SELECT turn, MIN(ord), MIN(NULLIF(ts, 0)), MAX(ts) FROM card WHERE turn >= ? GROUP BY turn').run(n);
  const say = db.prepare('UPDATE turn SET words = ? WHERE n = ?');
  for (const t of db.prepare("SELECT turn, body FROM card WHERE turn >= ? AND role = 'user' GROUP BY turn HAVING ord = MIN(ord)").all(n)) { const b = (JSON.parse(t.body).content || []).find((x) => x && x.type === 'text'); if (b) say.run(String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 120), t.turn); }
}

/** the program's own word that a turn is over: only there may a place stand */
const endsTurn = (rec) => rec.kind === 'prompt_end' && rec.replay !== true;
const MORE = 16;   // so many cut cards are read again in one making, one after the other; past them they are laid as they are kept
/** ONE MAKING. `open(file)` → its database · `dir`, `stem`, `made`: the record in force (0: none), `above`: a number that no record of this folder is past · `where`: whose lines (record-source.js) · `newReader`, `mark`: who reads them, and which of its versions; `all`: each card whole; `artifactsOf`: what its lines say was made → { made, how: 'whole' | 'on' | 'none', cards, changed } | { no: why there is none }.
 *  Where `made` is another number than before, that file is whole and closed, and the one before stands untouched */
async function make({ open, dir, stem, made = 0, above = 0, where, newReader, mark, all = false, artifactsOf = null }) {
  const fileOf = (n) => path.join(dir, FORM.fileOf(stem, n)); let db = null, was = null, stops = [];
  if (made) try { db = open(fileOf(made)); was = metaOf(db); if (was.form !== FORM.FORM || was.mark !== mark || !was.runs) was = null; else stops = stopsOf(db); } catch { was = null; }   // (another form, or no database any more: it is made anew beside it)
  try {
    const S = await SOURCE.read(where, { made: was && was.runs, stops, upto: was && was.upto }); if (S.no) return { no: S.no, made }; const raw = SOURCE.isRaw(S.key);
    const same = !!was && JSON.stringify(was.runs) === JSON.stringify(S.key); if (same && (S.same || (S.from && !S.records.length))) return { made, how: 'none', cards: was.cards, changed: 0, raw };
    let next = made;
    if (!same) {
      if (db) { db.close(); db = null; }
      next = Math.max(made, above) + 1; const file = fileOf(next); fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 }); for (const x of ['', '-wal', '-shm', '-journal']) fs.rmSync(file + x, { force: true });
      fs.closeSync(fs.openSync(file, 'wx', 0o600)); db = open(file); begin(db, { mark, runs: S.key, cards: 0 });
    }
    // a card whose row is cut is wanted whole: its lines are fetched, and the reading begins again. Nothing is written before it is over
    const has = new Map(), whole = (name, row) => { if (!row.native || has.size >= MORE) return null; if (!has.has(row.native)) throw Object.assign(new Error('a card is wanted whole'), { code: 'ECARDLINES', call: row.native, row }); return has.get(row.native); };
    for (;;) {
      try { const r = lay(db, S.records, { newReader, from: S.from, endsTurn, placeOf: (rec) => ({ n: rec.n }), whole, src: 1, all, makes: artifactsOf && { artifactsOf, cwd: S.cwd } }); setMeta(db, 'upto', S.upto); return { made: next, how: S.from ? 'on' : 'whole', cards: r.cards, changed: r.changed, raw, ...(r.odd ? { odd: r.odd } : {}) }; } catch (e) {
        if (!e || e.code !== 'ECARDLINES') throw e;
        const mm = newReader(SID); mm.convertHistory(await SOURCE.ofCall(where, e.call, { before: S.from && S.from.places.n })); const c = mm.messages.find((x) => x.toolCallId === e.call && FORM.nameOf(x.id, SID) === e.row.name) || null;
        if (c) { c.turnIndex = e.row.turn; c.srcLine = e.row.line; } has.set(e.call, c);
      }
    }
  } finally { if (db) db.close(); }
}
module.exports = { STOPS, begin, metaOf, setMeta, stopsOf, turns, lay, make };
