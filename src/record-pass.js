'use strict';
/**
 * record-pass.js — THE ROWS OF A TRANSCRIPT OF ANY SIZE (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * A program's own file may be a gigabyte, so its record is not made from a list of all its cards, as one of our own lines is (src/record-maker.js `lay`), but by the pass that reads such a file already (src/history-pass.js): the newest cards and those that a later record can still reach are whole, and every
 * other one leaves it for good. Here each goes into the record as it leaves.
 *   · A PLACE TO GO ON FROM is what the pass knows there, written down: its reader with the cards it holds, how often each name was given, a row of some bytes for each card that left, the chain of the file's rows. FIELDS names every field of those tables: one that is in no list would be lost in silence, and is
 *     red (scripts/test-record-pass.mjs). It stands where a run of records begins and nothing waits for the record behind it (`mayStop`), as near to the file's end as may be: in front of the newest messages of the person's.
 *   · WHAT A LATER RECORD DOES TO A CARD THAT LEFT is a mark alone (a rewind, an answer that was said anew): the pass says which row and from which line on, and the row is marked (record-form.js `marked`).
 *   · WHAT THE PASS HOLDS IS THE TRUTH OF EVERY MARK: one that a later row took back (a rewind that the program itself undid) goes from its row again.
 *   · A COMPACTION says of the person's messages above it which of them it carried over (src/rewind-cut.js carriedOver); the others say so (`compacted`), wherever they stand.
 *   · A CARD's PLACE in the record is dense, its number in the pass is not: a card that vanished while it was held left a gap, and one that was laid in front of another has its place between two numbers. Both are settled before anybody reads (`close`).
 * The database is handed to it, as to record-maker.js; it runs in the maker's thread.
 */
const v8 = require('v8');
const HP = require('./history-pass.js');
const { Chain, chainRow, isBoundary, carriedOver, isSummary } = require('./rewind-cut.js');
const FORM = require('./record-form.js');
const SEAM = require('./history-seam.js');
const FILE = require('./record-file.js');
const MAKER = require('./record-maker.js');
const fs = require('fs');
const path = require('path');

const SID = 'r', STOPS = 3, FLUSH = 500, MOST = 256 * 1024 * 1024;   // MOST: no record of a larger file, for as long as nobody is shown one
/** every field of the tables that a pass keeps beside its reader; `made`: it is made anew from the others */
const FIELDS = Object.freeze({ MintTable: ['n', 'multi', 'hi', 'lo', 'line', /* made: */ 'cap', 'hash'], Ledger: ['n', 'ord', 'line', 'role', 'flags', 'rw', 'rwAt', 'uH', 'uL', 'bH', 'bL', '_ids', /* made: */ 'cap'], Chain: ['n', 'ids', 'tip', 'said', 'gone', 'marks', 'wait', 'above'] });
const COLUMNS = FIELDS.Ledger.slice(1, 11);

function mintsOut(t) { const hi = new Uint32Array(t.n), lo = new Uint32Array(t.n), line = new Int32Array(t.n); let k = 0; for (let i = 0; i < t.cap; i++) if (t.line[i] !== -1) { hi[k] = t.hi[i]; lo[k] = t.lo[i]; line[k++] = t.line[i]; } return { n: t.n, hi, lo, line, multi: t.multi }; }
function mintsIn(p, wide) {
  const t = new HP.MintTable({ wide }); let { cap } = t; while (p.n * 4 > cap * 3) cap *= 2; if (cap !== t.cap) t._alloc(cap);
  for (let k = 0; k < p.n; k++) { const i = -1 - t._slot(p.hi[k], p.lo[k]); t.hi[i] = p.hi[k]; t.lo[i] = p.lo[k]; t.line[i] = p.line[k]; }
  t.n = p.n; t.multi = p.multi; return t;
}
/** what a pass knows where it stands → bytes; `beside`: what `lay` knows. A picture's bytes are no part of it: no later record reads them */
function save(pass, beside = {}) {
  const taken = []; for (const m of pass.mm.messages) if (Array.isArray(m.content)) m.content.forEach((b, i) => { const less = FORM.withoutBytes(b); if (less) { taken.push([m.content, i, b]); m.content[i] = less; } });
  let k, mints, ledger, chain; try { ({ mints, ledger, chain, ...k } = pass.keeps()); } finally { for (const [list, i, b] of taken) list[i] = b; }
  return v8.serialize({ ...k, beside, mints: mintsOut(mints), ledger: { n: ledger.n, ...Object.fromEntries(COLUMNS.map((f) => [f, ledger[f].slice(0, ledger.n)])), ids: mintsOut(ledger._ids) }, chain: { ...Object.fromEntries(FIELDS.Chain.map((f) => [f, chain[f]])), ids: chain.ids.slice(0, 2 * chain.n) } });
}
/** …and back, for `createPass({ from })` */
function load(bytes) {
  const { mints, ledger: l, chain: c, ...k } = v8.deserialize(bytes), ledger = new HP.Ledger(), chain = new Chain();
  if (l.n > ledger.cap) ledger._alloc(l.n); for (const f of COLUMNS) ledger[f].set(l[f]); ledger.n = l.n; ledger._ids = mintsIn(l.ids, true);
  const ids = new Uint32Array(Math.max(1024, c.ids.length)); ids.set(c.ids); Object.assign(chain, c, { ids });
  return { ...k, mints: mintsIn(mints, false), ledger, chain };
}

/** WHERE IT MAY GO ON LATER: in front of the newest messages of the person's, and of the newest run of records, for one turn may be longer than all that is read here; never where something was passed over right before it, nor at a row with no id, for what is told of those stands farther up → their places in `entries` */
function stopsIn(entries) {
  const out = new Set(), may = (e) => !e.over && typeof e.rec.uuid === 'string'; let key, last = -1;
  for (let i = 0; i < entries.length; i++) { const k = SEAM.runKeyOf(entries[i].rec); if (i && (k === null || k !== key) && may(entries[i])) last = i; key = k; }
  if (last > 0) out.add(last);
  for (let i = entries.length - 1; i > 0 && out.size < STOPS; i--) { const r = chainRow(entries[i].rec); if (r && r.said && may(entries[i])) out.add(i); }
  return [...out].sort((a, b) => a - b);
}

/** THE RECORDS BEHIND A PLACE ARE LAID. `batches(rows)`: they come as [{ line, start, rec, over?, twice? }, …] one part behind the other, the newest ones last (src/record-file.js `read`; `rows`: what this record knows of those that stand farther up); `from`: a stop of this record's ({ ord, places, knows: `load` of its state }), or null:
 *  from the file's beginning, into a file that nobody reads yet, so its rows are written as they come. From a stop on everything is one transaction. `still()`: is it the file that was looked at. → { cards, laid, changed, stops } */
function lay(db, batches, { from = null, conv = null, inputs = null, src = 1, sign = null, still = () => true, done = null } = {}) {
  const left = from ? from.knows : null, base = from ? from.ord : 0, first = left ? left.ord : 0, line0 = from ? from.places.line : 0, stops = [], moved = new Map(); let rows = [], laid = 0;
  const put = db.prepare(`INSERT INTO card (ord, ${FORM.CARD_COLUMNS.join(', ')}) VALUES (?, ${FORM.CARD_COLUMNS.map(() => '?').join(', ')})`), change = db.prepare(`UPDATE card SET ${FORM.CARD_COLUMNS.map((c) => `${c} = ?`).join(', ')} WHERE at = ?`), byAt = db.prepare('SELECT * FROM card WHERE at = ?');
  let changed = 0, turn = Infinity; const values = (r) => FORM.CARD_COLUMNS.map((k) => r[k]), again = (r) => { turn = Math.min(turn, r.turn); change.run(...values(r), r.at); changed++; };
  // what stands farther up in the file: the names of a run that is on its way stand beside the table until they are written
  const names = new Map(), seen = db.prepare('SELECT start FROM seen WHERE name = ? ORDER BY start'), name = db.prepare('INSERT OR IGNORE INTO seen (name, start) VALUES (?, ?)'), start0 = from ? from.places.start : Infinity;
  const known = { get: (k) => [...seen.all(k).map((r) => Number(r.start)).filter((x) => x < start0), ...(names.get(k) || [])], put: (k, at) => { const a = names.get(k); if (a) a.push(at); else names.set(k, [at]); } };
  /** is it what stands there already? A message that a compaction left behind says so in its row alone */
  const stands = (was, r) => !!was && (was.rev === r.rev || (!!(was.marks & FORM.MARKS.compacted) && was.rev === FORM.marked(r, { compacted: true }).rev));
  const write = () => { for (const [k, at] of names) for (const x of at) name.run(k, x); names.clear(); for (const r of rows) { if (r.at >= first) { turn = Math.min(turn, r.turn); put.run(base + (r.at - first) + 1, ...values(r)); laid++; } else if (!stands(byAt.get(r.at), r)) again(r); } rows = []; };
  const flush = () => { db.exec('BEGIN IMMEDIATE'); try { write(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } };
  const leaves = (c) => { rows.push(FORM.rowOf(c, { sessionId: SID, ids: true, src, at: c.__ord })); if (Number.isFinite(c.__pos)) moved.set(c.__ord, c.__pos); if (!from && rows.length >= FLUSH) flush(); };
  const pass = HP.createPass({ backend: 'claude', prefix: SID, threadId: conv, every: Infinity, inputs, rows: { reads() { }, leaves, bytes: () => 0 }, from: left }), { mm, ledger } = pass;
  if (!mm._listFacts) mm._listFacts = { behind: new Map(), end: null, shut: null }; const facts = mm._listFacts;   // (what a list says of itself that passes places over: src/read-once.js listFacts)
  /** THE LAST COMPACTION: { id, at: the number of the first card behind it, start: its byte, ids: whom it named (null: that is not known, and nobody is left behind), ats: …or the cards of the stretch it named, again: whose record stands behind it once more } */
  let border = left && left.beside.border ? { ...left.beside.border, again: new Set(left.beside.border.again) } : null; const met = (id) => { if (border && typeof id === 'string') border.again.add(id); };
  const borderOf = ({ rec, start }) => {
    const meta = rec.compactMetadata || rec.compact_metadata || {}, s = meta.preservedSegment || meta.preserved_segment || {}, head = s.headUuid || s.head_uuid, tail = s.tailUuid || s.tail_uuid;
    const held = carriedOver(rec, () => mm._ledger.withCards(mm.messages, { targetUuid: head, leafUuid: tail }).map((m) => ({ uuid: m.uuid === head || m.uuid === tail ? m.uuid : `@${m.__ord}` })));
    return { id: rec.uuid || null, at: pass.ord, start, ids: held && new Set([...held].filter((x) => x[0] !== '@')), ats: new Set([...(held || [])].filter((x) => x[0] === '@').map((x) => Number(x.slice(1)))), again: new Set() };
  };
  /** an answer that was said anew is taken back by its message's id, which no row of the pass holds: its parts are known here, by their names */
  const parts = db.prepare(`SELECT at FROM card WHERE (name = ? OR (name >= ? AND name < ?))${from ? ' AND at < ?' : ''}`), strike = ({ rec, line }) => {
    const t = rec.message, id = t && typeof t === 'object' ? (t.message && t.message.id) || t.id : null; if (typeof id !== 'string' || !id) return;
    const n = `m:${id}`, ats = new Set([...parts.all(n, `${n}.`, `${n}/`, ...(from ? [first] : [])).map((x) => Number(x.at)), ...rows.filter((x) => x.name === n || x.name.startsWith(`${n}.`)).map((x) => x.at)]);
    if (ats.size) for (let i = 0; i < ledger.n; i++) if (ats.has(ledger.ord[i])) ledger.strike(i, 'superseded', line);
  };
  const part = (es) => { if (!es.length) return; for (const e of es) if (e.over) facts.behind.set(e.rec, e.over); pass.feed(es); facts.behind.clear(); };
  const feed = (es) => { let a = 0; es.forEach((e, i) => { if (e.over) for (const r of e.over.rows) met(r.uuid); if (e.twice) met(e.rec.uuid); const edge = isBoundary(e.rec); if (!edge && e.rec.type !== 'tombstone') return; part(es.slice(a, i + 1)); a = i + 1; if (edge) border = borderOf(e); else strike(e); }); part(es.slice(a)); };
  let held = null; for (const es of batches(known)) { if (!from && !mm._stampTs) mm._listBegins(es.map((e) => e.rec)); if (held) feed(held); held = es; }   // (_listBegins: a row before the first one with a time has that one's)
  if (held) { let at = 0; for (const i of stopsIn(held)) { feed(held.slice(at, i)); at = i; if (pass.mayStop(held[i].rec)) { if (from) stops.length = 0; stops.push({ places: { line: held[i].line, start: held[i].start, mint: pass.ord }, state: save(pass, { border }) }); } } feed(held.slice(at)); }   // (gone on with: the newest place alone, for the older ones stand there, and of a conversation of fifty thousand cards each is four megabytes to be written behind every turn)
  if (held && held.end) { for (const r of held.end.rows) met(r.uuid); facts.end = held.end; mm._pastTheLast(); } pass.finish(); pass.stamp(); for (const c of mm.messages) leaves(c);
  if (sign) for (const s of stops) s.places.sign = sign(s.places.start);
  if (!still()) throw Object.assign(new Error('the file was written anew while it was read'), { code: 'ECHANGED' });
  db.exec('BEGIN IMMEDIATE');
  try {
    if (from) { const cut = db.prepare('SELECT MIN(turn) AS n FROM card WHERE at >= ?').get(first).n; if (cut !== null) turn = Math.min(turn, Number(cut)); db.prepare('DELETE FROM card WHERE at >= ?').run(first); db.prepare('DELETE FROM stop WHERE ord > ?').run(base); db.prepare('DELETE FROM seen WHERE start >= ?').run(start0); }
    write();
    // what was taken back, and what is not taken back any more: as the pass has it now; a card that it still holds has been written above
    const struck = new Map(), here = new Set(mm.messages.map((m) => m.__ord)), stood = new Set(db.prepare(`SELECT at FROM card WHERE marks & ${FORM.MARKS.rewound}`).all().map((r) => Number(r.at)));
    for (let i = 0; i < ledger.n; i++) if (ledger.rw[i]) struck.set(ledger.ord[i], i);
    for (const at of stood) if (!struck.has(at) && !here.has(at)) again(FORM.marked(byAt.get(at), { rewound: undefined }));
    for (const [at, i] of struck) if (!here.has(at) && (!stood.has(at) || ledger.rwAt[i] >= line0)) { const was = byAt.get(at), kind = ledger.markAt(i); if (was && JSON.parse(was.body).rewound !== kind) again(FORM.marked(was, { rewound: kind })); }
    behind(db, border && border.ids ? border : null, left ? left.beside.border : null, again);
    const cards = close(db, base, moved); if (turn < Infinity) MAKER.turns(db, turn);
    const keep = db.prepare('INSERT OR REPLACE INTO stop (ord, places, state) VALUES (?, ?, ?)'), above = db.prepare('SELECT COUNT(*) AS n FROM card WHERE at < ?'); for (const s of stops) keep.run(Number(above.get(s.places.mint).n), JSON.stringify(s.places), s.state);
    db.prepare(`DELETE FROM stop WHERE ord NOT IN (SELECT ord FROM stop ORDER BY ord DESC LIMIT ${STOPS})`).run();
    if (done) done(cards); db.exec('COMMIT');
    return { cards, laid, changed, turn, pass, stops: Number(db.prepare('SELECT COUNT(*) AS n FROM stop').get().n) };
  } catch (e) { try { db.exec('ROLLBACK'); } catch { /* the first word is the one that is told */ } throw e; }
}
/** WHOM THE LAST COMPACTION LEFT BEHIND (src/rewind-cut.js heldBehind, the same over a list): each message to the agent above it that it did not carry over, whose record does not stand behind it once more, and that has one above it. `border` null: there is none, or it does not say whom it kept: nobody is left behind, whatever an earlier one said.
 *  `judged` in the record = the compaction by which its rows were judged last: the same one, and only those are asked that do not say it yet, and those whose record came again since the place (`was`) */
function behind(db, border, was, again) {
  const now = border ? `${border.id} ${border.at}` : '', anew = (MAKER.metaOf(db).judged || '') !== now, C = FORM.MARKS.compacted; if (anew) MAKER.setMeta(db, 'judged', now);
  if (!border) { if (anew) for (const r of db.prepare(`SELECT * FROM card WHERE uuid IS NOT NULL AND marks & ${C}`).all()) again(FORM.marked(r, { compacted: undefined })); return; }
  const first = db.prepare('SELECT MIN(start) AS at FROM seen WHERE name = ?');
  const above = (id) => { const { at } = first.get(FILE.nameOf(id)); return at !== null && Number(at) < border.start; }, kept = new Set(border.ids), held = (r) => kept.has(r.uuid) || border.again.has(r.uuid) || !above(r.uuid);
  if (border.ats.size) for (const r of db.prepare('SELECT uuid, at FROM card WHERE uuid IS NOT NULL AND at < ?').all(border.at)) if (border.ats.has(Number(r.at))) kept.add(r.uuid);   // (by its record's id, which two cards may wear)
  const before = was && was.id === border.id && was.at === border.at ? was.again : null, judge = (r) => { const b = JSON.parse(r.body), gone = !held(r) && b.beforeClear !== true && !isSummary(b); if (gone !== (b.compacted === true)) again(FORM.marked(r, { compacted: gone ? true : undefined })); };
  if (anew) for (const r of db.prepare(`SELECT * FROM card WHERE uuid IS NOT NULL AND marks & ${C} AND at >= ?`).all(border.at)) again(FORM.marked(r, { compacted: undefined }));   // (left behind by a later one that is not in the file any more)
  for (const r of db.prepare(anew ? 'SELECT * FROM card WHERE uuid IS NOT NULL AND at < ?' : `SELECT * FROM card WHERE uuid IS NOT NULL AND NOT marks & ${C} AND at < ?`).all(border.at)) judge(r);
  if (!anew) for (const id of border.again) if (!before || !before.has(id)) for (const r of db.prepare('SELECT * FROM card WHERE uuid = ? AND at < ?').all(id, border.at)) judge(r);
}
/** the places behind `base` made dense, each card at its own (`moved`: a card's number → its place between two numbers) → how many cards there are */
function close(db, base, moved = new Map()) {
  const n = Number(db.prepare('SELECT COUNT(*) AS n FROM card').get().n), top = Number(db.prepare('SELECT COALESCE(MAX(ord), 0) AS n FROM card').get().n); if (top === n && !moved.size) return n;
  const all = db.prepare('SELECT ord, at FROM card WHERE ord > ? ORDER BY ord').all(base).map((r) => ({ ord: Number(r.ord), pos: moved.has(Number(r.at)) ? moved.get(Number(r.at)) : Number(r.at) })); if (moved.size) all.sort((a, b) => a.pos - b.pos);
  const move = db.prepare('UPDATE card SET ord = ? WHERE ord = ?'), off = all.map((r, i) => [r.ord, base + i + 1]).filter(([a, b]) => a !== b); if (moved.size) { for (const [a, b] of off) move.run(-b, a); for (const [, b] of off) move.run(b, -b); } else for (const [a, b] of off) move.run(b, a);
  return n;
}
const BROKEN = new Set([11, 26]);   // SQLITE_CORRUPT, SQLITE_NOTADB
/** ONE MAKING, as record-maker.js `make` is one for our own lines. `files`: where the program's own may stand, the first that is there; the rest as there; `easy`: one of another version that says all there is stays as it is; `moves()`: a part was read → with `file`, `dev`, `size`: where it was read, and how much, `other`: it has not all of what the record was made of (another file, an older state of it), `goesOn`: it has, { made, how: 'whole' | 'on' | 'none', cards, changed } | { no } */
async function make({ open, dir, stem, made = 0, above = 0, files, conv, inputs = null, mark, easy = false, moves }) {
  const fileOf = (n) => path.join(dir, FORM.fileOf(stem, n)), its = inputs && inputs.hideEmptyHooks === false ? `${mark} hooks` : mark; let fd = null, db = null, was = null, file = '', other = false, same1 = false;
  for (const f of files) try { fd = FILE.open(f); file = f; break; } catch (e) { if (!e || (e.code !== 'ENOENT' && e.code !== 'ENOTDIR')) throw e; }
  if (fd === null) return { no: 'no-file', made };
  try {
    const now = FILE.lookAt(fd); if (!now.size) return { no: 'nothing-said', made }; if (now.size > MOST) return { no: 'too-large', made };
    const go = (from, next) => { const r = lay(db, (rows) => FILE.read(fd, { from: from && from.places, size: now.size, rows, moves }), { from, conv, inputs, sign: (start) => FILE.signBefore(fd, start), still: () => FILE.signBefore(fd, now.size) === now.tail, done: (cards) => { MAKER.setMeta(db, 'cards', cards); MAKER.setMeta(db, 'file', now); } }); return { made: next, how: from ? 'on' : 'whole', cards: r.cards, changed: r.changed, file, dev: now.dev, size: now.size, ...(other ? { other } : {}), ...(same1 ? { goesOn: true } : {}) }; };
    if (made) try {
      db = open(fileOf(made)); was = MAKER.metaOf(db); const same = !!was.file && ['size', 'dev', 'ino', 'mtime'].every((k) => was.file[k] === now[k]); same1 = !!was.file && FILE.stillHas(fd, was.file, now.size); other = !!was.file && !same1;
      if (same && was.form === FORM.FORM && (easy || was.mark === its)) return { made, how: 'none', cards: was.cards, changed: 0, file, dev: now.dev, size: now.size, goesOn: true };
      if (was.form !== FORM.FORM || was.mark !== its || !was.file) was = null;
      if (was && !other) for (const s of stopsOf(db)) {
        if (s.places.start > now.size || FILE.signBefore(fd, s.places.start) !== s.places.sign) continue;
        let knows = null; try { knows = load(stateOf(db, s.ord)); } catch { continue; }   // (written by another Node, or a page of it is broken: the next older one)
        return go({ ...s, knows }, made);
      }
    } catch (e) { if (was && !(e && BROKEN.has(e.errcode & 0xff))) throw e; }   // (it is no database any more: made anew beside it)
    if (db) { db.close(); db = null; }
    const next = Math.max(made, above) + 1, f = fileOf(next), away = () => { for (const x of ['', '-wal', '-shm', '-journal']) fs.rmSync(f + x, { force: true }); }; fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 }); away();
    fs.closeSync(fs.openSync(f, 'wx', 0o600));
    try { db = open(f); MAKER.begin(db, { mark: its, cards: 0 }); return go(null, next); } catch (e) { if (db) { db.close(); db = null; } try { away(); } catch { /* nobody's: it goes as the folder is opened */ } throw e; }
  } finally { if (db) db.close(); FILE.close(fd); }
}
/** the places it may go on from, the newest first; and what one of them knows */
const stopsOf = (db) => db.prepare('SELECT ord, places FROM stop ORDER BY ord DESC').all().map((r) => ({ ord: Number(r.ord), places: JSON.parse(r.places) }));
const stateOf = (db, ord) => Buffer.from(db.prepare('SELECT state FROM stop WHERE ord = ?').get(ord).state);
module.exports = { FIELDS, STOPS, save, load, lay, make, stopsOf, stateOf, stopsIn };
