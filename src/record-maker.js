'use strict';
/**
 * record-maker.js — THE ROWS OF A CONVERSATION's RECORD ARE LAID HERE, AND NOWHERE ELSE (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * `lay` takes the records behind a place and gives the record as a whole reading would: the reader is laid back at that place (src/record-state.js), reads on, and everything from there on is replaced in ONE transaction: cards, turns, facts, places.
 * Killed at any moment the file stands one step earlier, and the next making goes on from there.
 *   · ABOVE THE PLACE a card changes by its name alone (a question answered, a result that came late); no place ever moves.
 *   · THE NEWEST STOPS are kept, `STOPS` of them: a source whose end was written anew is gone back into, never read from its beginning for that.
 *     LIMIT: gone back into an older stop, a card that was closed there already and was changed by a line behind it keeps that change; the standing check finds it.
 *   · A CARD THAT COMES BACK CUT is read again from its own lines first (`whole`), for a result is added to what stands on it. Of a program that keeps a file of its own (`ownFile`) a call is kept whole for as long as its end has not come, and what comes back cut stays as it was cut.
 * `make` is the whole of one making: which lines (src/record-source.js), and which of them VibeSpace itself sent (`where.sent`: no line says so), from where on, into which file. A record of another form, of another reader (`mark`) or of other runs is not mended: it is made anew BESIDE the one in force, under the next number, and only the owner
 * says which one is in force (src/server/conversation-record.js); one that was broken off is nobody's, and is written over. The database is handed to it (`open`): one thread alone opens one, src/record-worker.js.
 */
const fs = require('fs');
const path = require('path');
const FORM = require('./record-form.js');
const STATE = require('./record-state.js');
const SOURCE = require('./record-source.js');
const SP = require('./sent-provenance.js');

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
/** what the reader knew at one of them, as it was written down (src/record-state.js `stateOf`) */
const knowsOf = (db, ord) => JSON.parse(FORM.unpacked(db.prepare('SELECT state FROM stop WHERE ord = ?').get(ord).state).toString('utf8'));
/** A NEW FILE, beside the one in force: whatever a making that was broken off left under its name goes first, and it goes itself where this one breaks off. `fn(db)` lays it; the database stays open for whoever asked → what `fn` says */
function anew(open, file, meta, fn) {
  const away = () => { for (const x of ['', '-wal', '-shm', '-journal']) fs.rmSync(file + x, { force: true }); }; fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 }); away();
  fs.closeSync(fs.openSync(file, 'wx', 0o600)); let db = null;
  try { db = open(file); begin(db, meta); return fn(db); } catch (e) { if (db) db.close(); try { away(); } catch { /* nobody's: it goes as the folder is opened */ } throw e; }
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
 *  `whole(name, row)`: a card's own records again, where its row is cut (none: as it is kept); `ids`: does the reader stamp a record's id; `all`: nobody else has the conversation, and each card is kept whole; `makes`: { artifactsOf, cwd }, how its deliverables are read; `keep`: how many places to keep of these; `lost`: something in front of them all is in no file; `mine(rec)`: is a record of this very conversation's own, where others stand among them (a branch is read from its parent's file): the cards that came of those others are told, as stretches (`theirs`); `done(cards)`: in the same transaction. → { cards, laid, changed, stops } */
function lay(db, records, { newReader, from = null, endsTurn, placeOf, whole = () => null, ids = false, src = null, all = false, ownFile = false, makes = null, keep = STOPS, lost = 0, mine = null, done = null }) {
  const mm = newReader(SID), base = from ? from.ord : 0, byName = db.prepare('SELECT ord FROM card WHERE name = ? AND ord <= ?'), byNative = db.prepare('SELECT * FROM card WHERE native = ? AND ord <= ? ORDER BY ord DESC LIMIT 1');
  const has = (name) => !!byName.get(name, base) || (ownFile && !!byNative.get(`own:${name}`, base));   // `ord` counts from 1: those above the place are 1 … base. (A call without a name takes a number of its record's too: src/codex-message-manager.js `_ownCall`)
  let at = new Map(), laid = 0, odd = 0, till = 0, holes = Number(lost) || 0;   // (`till`: when the last line of all was said, whether a card came of it or not; `holes`: how many lines are in no file; `odd`: lines at which the reader threw: each costs itself, as in a live list)
  const left = from ? knowsOf(db, base) : null; if (left) { at = STATE.layBack(mm, left, { has }); till = Number(left.till) || 0; holes = Number(left.holes) || 0; } else mm._leftRows = { findId: () => -1 };
  const cuts = new Map(), row = (c) => { const r = FORM.rowOf(c, { sessionId: SID, ids, src, all: all || (ownFile && c.status === 'pending') }), cut = cuts.get(c); return cut ? FORM.cutAs(r, cut) : r; }, stands = db.prepare('SELECT rev FROM card WHERE ord = ?'), was = new Map([...at].map(([c, ord]) => [c, (stands.get(ord) || {}).rev]));   // as the FILE has it: behind an older stop it may say what a line did to it that is not there any more
  /** a card that stands above the place, whole, as a line behind it is going to change it */
  const bring = (r) => { const again = r.fat > 0 ? whole(r.name, r) : null, card = again || FORM.cardOf(r, { sessionId: SID }); if (r.fat > 0 && !again && ownFile) cuts.set(card, { fat: r.fat, rest: r.rest }); delete card.cut; delete card.rev; STATE.layCard(mm, card, at, r.ord); was.set(card, r.rev); laid++; };
  const here = (r) => mm.messageIndex.has(`${SID}:${r.name}`), inPlace = () => mm.messages.sort((a, b) => (at.get(a) ?? Infinity) - (at.get(b) ?? Infinity));   // (a card of now has no place yet, and stays behind all that have one)
  /** the rows of helpers, and the last turns, for a line that speaks of them so (record-state.js `reach`) */
  /** WHICH CARDS A COUNT OF TURNS STRUCK (`counted`, a fact: { by: the place of its notice, its: the places of those, from … to }): they stand above it, in rows that no place takes back. Gone on with from a place in front of the count, which is read once more then, they are first as they were: else those that it struck the last time are no turns any more, and it takes another one */
  const counted = ownFile ? JSON.parse((db.prepare("SELECT v FROM facts WHERE k = 'counted'").get() || { v: '[]' }).v) : [], strikes = [];
  const unstruck = (its) => { const own = new Map([...at].map(([c, o]) => [o, c])), between = db.prepare('SELECT * FROM card WHERE ord >= ? AND ord <= ? ORDER BY ord DESC'); for (const [a, b] of its) for (const r of between.all(a, Math.min(b, base))) { let c = own.get(r.ord); if (!c) { bring(r); c = mm.messageIndex.get(`${SID}:${r.name}`); } delete c.rewound; } inPlace(); };
  const striking = (q, feed) => { if (!q || !q.turns || !ownFile) return feed(); const had = new Set(mm.messages.filter((c) => c.rewound)); feed(); const its = mm.messages.filter((c) => c.rewound && !had.has(c)); if (its.length) strikes.push({ by: mm.messages[mm.messages.length - 1], its }); };
  const reached = (q) => {
    if (q.helpers) { for (const r of db.prepare("SELECT * FROM card WHERE native >= 'collab:' AND native < 'collab;' AND ord <= ? ORDER BY ord DESC").all(base)) if (!here(r)) bring(r); inPlace(); }
    if (q.turns) {
      const begins = (c) => c.role === 'user' && !c.rewound && c.originKind !== 'program-note', own = new Map([...at].map(([c, o]) => [o, c])); let left = q.turns; for (const c of mm.messages) if (!(at.get(c) <= base) && begins(c)) left--;
      for (const r of left > 0 ? db.prepare('SELECT * FROM card WHERE ord <= ? ORDER BY ord DESC').iterate(base) : []) { const c = own.get(r.ord); if (!c) bring(r); if (begins(c || mm.messageIndex.get(`${SID}:${r.name}`)) && --left === 0) break; }
      inPlace();
    }
  };
  for (const x of counted) if (x.by > base) unstruck(x.its);
  const named = db.prepare('SELECT * FROM card WHERE name = ? AND ord <= ?'), made = makes && typeof makes.artifactsOf === 'function' ? deliverables(mm, makes, left && left.made, (id) => { if (mm.messageIndex.has(id)) return; const r = named.get(FORM.nameOf(id, SID), base); if (r) bring(r); }) : null;
  let n = base; const place = () => { n = base; for (const c of mm.messages) if (!at.has(c) || at.get(c) > base) at.set(c, ++n); };
  const ends = []; for (let i = records.length - 1; i >= 0 && ends.length < 6 * keep; i--) if (endsTurn(records[i])) ends.push(i);
  const theirs = new Set(), before = mine ? (metaOf(db).theirs || []).filter(([a]) => a <= base).map(([a, b]) => [a, Math.min(b, base)]) : []; let others = false;
  if (mine) { const place = mm._place; Object.defineProperty(mm, '_place', { configurable: true, value(card, o) { if (others) theirs.add(card); return place.call(this, card, o); } }); }   // (noted as it is laid, for it may be moved, and another one taken out, by the same record)
  const last = new Set(ends), stops = [];   // (a state may be as large as its cards are: STOPS of them are held, the oldest goes as the next one comes)
  records.forEach((rec, i) => {
    for (const id of STATE.wants(mm, rec)) {
      const r = byNative.get(id, base); if (r) bring(r);
    }
    const q = STATE.reach(mm, rec); if (q && base) reached(q); others = !!mine && !mine(rec);
    striking(q, () => { try { mm._feedRecord(rec, false); } catch { odd++; } }); if (made) made.behind(rec); { const t = Date.parse(rec.ts || rec.timestamp); if (t) till = t; if (rec.kind === 'lines_missing') holes += Number(rec.lines) || 0; }
    if (last.has(i) && STATE.mayStop(mm)) { place(); stops.push({ ord: n, places: placeOf(rec), state: JSON.stringify({ ...STATE.stateOf(mm, { ordOf: (c) => at.get(c), bare: ownFile }), till, holes, ...(made ? { made: made.rows() } : {}) }) }); if (stops.length > keep) stops.shift(); }
  });
  mm._finishHistory(); place();
  const put = db.prepare(`INSERT INTO card (ord, ${NAMES}) VALUES (?, ${ASKS})`), change = db.prepare(`UPDATE card SET ${FORM.CARD_COLUMNS.map((c) => `${c} = ?`).join(', ')} WHERE ord = ?`); let changed = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM card WHERE ord > ?').run(base); db.prepare('DELETE FROM stop WHERE ord > ?').run(base); db.prepare('DELETE FROM part WHERE ord > ?').run(base);
    let first = Infinity;
    for (const c of mm.messages) {
      const ord = at.get(c);
      const r = row(c); if (ord <= base && r.rev === was.get(c)) continue;
      const v = FORM.CARD_COLUMNS.map((k) => r[k]); first = Math.min(first, r.turn);
      if (ord > base) put.run(ord, ...v); else { change.run(...v, ord); changed++; }
    }
    if (first < Infinity) turns(db, first);
    const keep = db.prepare('INSERT OR REPLACE INTO stop (ord, places, state) VALUES (?, ?, ?)'); for (const s of stops) keep.run(s.ord, JSON.stringify(s.places), FORM.packed(Buffer.from(s.state, 'utf8'))); if (ownFile) parts(db, stops);
    db.prepare(`DELETE FROM stop WHERE ord NOT IN (SELECT ord FROM stop ORDER BY ord DESC LIMIT ${STOPS})`).run();
    const fact = db.prepare('INSERT INTO facts (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v'); for (const [k, v] of Object.entries({ status: mm.status(), chat: typeof mm.chatSaid === 'function' ? mm.chatSaid() : null, todos: mm.taskState ? mm.taskState().todos : null, queue: mm.queueState ? mm.queueState() : [], till, holes })) fact.run(k, JSON.stringify(v ?? null));
    if (counted.length || strikes.length) { const spans = (cards) => { const out = []; for (const o of cards.map((c) => at.get(c)).sort((a, b) => a - b)) { const l = out[out.length - 1]; if (l && l[1] === o - 1) l[1] = o; else out.push([o, o]); } return out; }; fact.run('counted', JSON.stringify([...counted.filter((x) => x.by <= base), ...strikes.map((x) => ({ by: at.get(x.by), its: spans(x.its) }))])); }
    setMeta(db, 'cards', n); if (mine) { const spans = before.map((x) => x.slice()); for (const o of [...theirs].map((c) => at.get(c)).filter((x) => x > base).sort((a, b) => a - b)) { const l = spans[spans.length - 1]; if (l && l[1] >= o - 1) l[1] = o; else spans.push([o, o]); } setMeta(db, 'theirs', spans); } if (done) done(n);
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* the first word is the one that is told */ } throw e; }
  return { cards: n, laid, changed, odd, stops: stopsOf(db).length };
}
/** THE PLACES THAT STAY once the maker needs them no more, without its state: a card that was cut is read again from the one in front of it. Not nearer to each other than APART bytes of the file, for a place names the files in front of its own */
const APART = 256 * 1024;
function parts(db, stops) {
  const front = db.prepare('SELECT places FROM part WHERE ord <= ? ORDER BY ord DESC LIMIT 1'), put = db.prepare('INSERT OR REPLACE INTO part (ord, places) VALUES (?, ?)');
  for (const s of stops) { const f = front.get(s.ord), was = f && JSON.parse(f.places); if (!was || was.name !== s.places.name || Math.abs(s.places.start - was.start) >= APART) put.run(s.ord, JSON.stringify(s.places)); }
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
/** ONE MAKING. `open(file)` → its database · `dir`, `stem`, `made`: the record in force (0: none), `above`: a number that no record of this folder is past · `where`: whose lines (record-source.js) · `newReader`, `mark`: who reads them, and which of its versions; `all`: each card whole; `artifactsOf`: what its lines say was made → { made, how: 'whole' | 'on' | 'none', cards, changed } | { no: why there is none, unheard: nobody here has a line of it }.
 *  Where `made` is another number than before, that file is whole and closed, and the one before stands untouched */
async function make({ open, dir, stem, made = 0, above = 0, where, newReader, mark, all = false, artifactsOf = null }) {
  const fileOf = (n) => path.join(dir, FORM.fileOf(stem, n)); let db = null, was = null, stops = [];
  if (made) try { db = open(fileOf(made)); was = metaOf(db); if (was.form !== FORM.FORM || was.mark !== mark || !was.runs) was = null; else stops = stopsOf(db); } catch { was = null; }   // (another form, or no database any more: it is made anew beside it)
  try {
    const S = await SOURCE.read(where, { made: was && was.runs, stops, upto: was && was.upto }); if (S.no) return { no: S.no, ...(S.unheard ? { unheard: true } : {}), made }; const raw = SOURCE.isRaw(S.key);
    const same = !!was && JSON.stringify(was.runs) === JSON.stringify(S.as || S.key); if (same && S.as && JSON.stringify(S.as) !== JSON.stringify(S.key)) setMeta(db, 'runs', S.key); if (same && (S.same || (S.from && !S.records.length))) return { made, how: 'none', cards: was.cards, changed: 0, raw };
    let next = made;
    if (!same) {
      if (db) { db.close(); db = null; }
      next = Math.max(made, above) + 1; db = anew(open, fileOf(next), { mark, runs: S.key, cards: 0 }, (x) => x);
    }
    // a card whose row is cut is wanted whole: its lines are fetched, and the reading begins again. Nothing is written before it is over
    const has = new Map(), whole = (name, row) => { if (!row.native || has.size >= MORE) return null; if (!has.has(row.native)) throw Object.assign(new Error('a card is wanted whole'), { code: 'ECARDLINES', call: row.native, row }); return has.get(row.native); };
    for (;;) {
      try { const r = SP.withRows(where.sent || [], () => lay(db, S.records, { newReader, from: S.from, endsTurn, placeOf: (rec) => ({ n: rec.n }), whole, src: 1, all, lost: S.lost, makes: artifactsOf && { artifactsOf, cwd: S.cwd } })); setMeta(db, 'upto', S.upto); return { made: next, how: S.from ? 'on' : 'whole', cards: r.cards, changed: r.changed, raw, ...(r.odd ? { odd: r.odd } : {}) }; } catch (e) {
        if (!e || e.code !== 'ECARDLINES') throw e;
        const mm = newReader(SID); mm.convertHistory(await SOURCE.ofCall(where, e.call, { before: S.from && S.from.places.n })); const c = mm.messages.find((x) => x.toolCallId === e.call && FORM.nameOf(x.id, SID) === e.row.name) || null;
        if (c) { c.turnIndex = e.row.turn; c.srcLine = e.row.line; } has.set(e.call, c);
      }
    }
  } finally { if (db) db.close(); }
}
module.exports = { STOPS, begin, anew, knowsOf, metaOf, setMeta, stopsOf, turns, lay, make };
