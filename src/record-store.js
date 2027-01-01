'use strict';
/**
 * record-store.js — THE FOLDER IN WHICH THE RECORDS LIE (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 *   <dir>/index.db                which record of a conversation is in force, how much it takes, when it was used last (a counter, no clock), whose it is (`who`: the digest by which a deleted one is known)
 *   <dir>/<2>/<stem>.<made>.db    the records: a digest of whose it is, and how many times it was made anew
 *   · ONE HUB A FOLDER: index.db is held for as long as this one lives. A second hub finds it held, and keeps no records (`held`).
 *   · WHAT IS NOT IN THE INDEX IS NOBODY'S: a making that was broken off, a record that was replaced or dropped as the process ended. It goes at the next opening of the folder.
 *   · A NUMBER IS GIVEN ONCE (`above`): the answerer knows a record by its file's name, and one that was made room for and is made again is another one.
 *   · WHAT WAS MADE OF A RUNNING WINDOW'S OWN FILES (`raw`) GOES AS THE FOLDER IS OPENED: nothing is taken out of those yet, and the hub that would have made it anew at the window's end may have died. It is made again at the next turn's end.
 *   · ON A DISK THAT IS NEARLY FULL NONE IS MADE (`no-room`): below FLOOR free, or a tenth of a small disk, those used longest ago go until there is so much again.
 *   · THE CEILING is a fixed figure. Past `most` those used longest ago go until `down` stands: between the two nothing is removed, so what was made today is not taken tomorrow. A record can be made again; nothing else is lost with it.
 * The database is handed to it (`open`): it runs in the maker's thread alone (src/record-worker.js).
 */
const fs = require('fs');
const path = require('path');
const FORM = require('./record-form.js');
const MAKER = require('./record-maker.js');

const MOST = 1024 * 1024 * 1024, FLOOR = 2 * 1024 * 1024 * 1024, SIDE = ['', '-wal', '-shm', '-journal'];
const HELD = new Set([5, 6]), BROKEN = new Set([1, 11, 26]);   // SQLITE_BUSY, SQLITE_LOCKED · SQLITE_ERROR (an index of another form), SQLITE_CORRUPT, SQLITE_NOTADB
const gone = (f) => { for (const x of SIDE) fs.rmSync(f + x, { force: true }); };
const sizeOf = (f) => SIDE.reduce((n, x) => { try { return n + fs.statSync(f + x).size; } catch (e) { if (e && e.code === 'ENOENT') return n; throw e; } }, 0);

/** how many bytes of this disk lack until there is room for what is not ours (negative: there is) */
function lacksOf(dir) { try { const s = fs.statfsSync(dir); return Math.min(FLOOR, s.blocks * s.bsize / 10) - s.bavail * s.bsize; } catch { return -Infinity; } }
/** → the folder's store, or { no: 'held' }: another hub has it */
function create({ open, dir, most = MOST, down = Math.floor(most * 0.8), lacks = () => lacksOf(dir) }) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); const file = path.join(dir, 'index.db'); try { fs.closeSync(fs.openSync(file, 'wx', 0o600)); } catch (e) { if (!e || e.code !== 'EEXIST') throw e; }
  let db = null;
  const begin = () => { db = open(file, { held: true }); db.exec('BEGIN EXCLUSIVE; CREATE TABLE IF NOT EXISTS rec (stem TEXT PRIMARY KEY, program TEXT NOT NULL, made INTEGER NOT NULL, bytes INTEGER NOT NULL, used INTEGER NOT NULL, raw INTEGER NOT NULL, who TEXT NOT NULL) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS above (n INTEGER NOT NULL); COMMIT'); db.prepare('SELECT raw, who FROM rec').get(); if (!db.prepare('SELECT n FROM above').get()) db.exec('INSERT INTO above (n) VALUES (0)'); };
  try { begin(); } catch (e) { try { if (db) db.close(); } catch { /* it never opened */ } const c = e && Number.isInteger(e.errcode) ? e.errcode & 0xff : -1; if (HELD.has(c)) return { no: 'held' }; if (!BROKEN.has(c)) throw e; gone(file); fs.closeSync(fs.openSync(file, 'wx', 0o600)); begin(); }   // (no database any more: an empty one, and every record is nobody's)
  const get = db.prepare('SELECT * FROM rec WHERE stem = ?'), put = db.prepare('INSERT INTO rec (stem, program, made, bytes, raw, who, used) VALUES (?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(used), 0) + 1 FROM rec)) ON CONFLICT (stem) DO UPDATE SET made = excluded.made, bytes = excluded.bytes, raw = excluded.raw, used = excluded.used'), above = () => Number(db.prepare('SELECT n FROM above').get().n), away = db.prepare('DELETE FROM rec WHERE stem = ?');
  /** those used longest ago, but this one, go until `enough()` → which */
  const clear = (stem, enough) => { const went = []; for (const x of db.prepare('SELECT stem, made FROM rec WHERE stem <> ? ORDER BY used').all(stem)) { if (enough()) break; away.run(x.stem); others(x.stem); went.push({ stem: x.stem, made: x.made }); } return went; };
  const at = (stem, made) => path.join(dir, FORM.fileOf(stem, made)), total = () => db.prepare('SELECT COALESCE(SUM(bytes), 0) AS n FROM rec').get().n;
  /** every file of a conversation's records, but the one in force (`made`; none: all) */
  const others = (stem, made = null) => { let n = 0; const d = path.join(dir, stem.slice(0, 2)); let names = []; try { names = fs.readdirSync(d); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } for (const x of names) if (x.startsWith(`${stem}.`) && !(made !== null && x.startsWith(`${stem}.${made}.db`))) { fs.rmSync(path.join(d, x), { force: true }); n++; } return n; };
  db.prepare('DELETE FROM rec WHERE raw <> 0').run();
  { let top = 0; for (const d of fs.readdirSync(dir)) if (/^[0-9a-f]{2}$/.test(d)) for (const x of fs.readdirSync(path.join(dir, d))) { const f = FORM.fileIn(x.replace(/-(?:wal|shm|journal)$/, '')), r = f && get.get(f.stem); if (f) top = Math.max(top, f.made); if (f && !(r && r.made === f.made)) fs.rmSync(path.join(dir, d, x), { force: true }); }
    if (top > above()) db.prepare('UPDATE above SET n = ?').run(top);   // (an index that broke: the numbers it gave stand on the files)
    for (const r of db.prepare('SELECT stem, made FROM rec').all()) if (!fs.existsSync(at(r.stem, r.made))) away.run(r.stem); }
  return {
    /** one making, of the lines VibeSpace has or, `where.files`, of the program's own file (`only`: where there is a record already) → as record-maker.js says it, `made` in force by then; one that would take more than a quarter of the ceiling is none (`too-large`) */
    async make({ program, host = '', conv, folder = '', who = '', where, newReader, mark, all = false, artifactsOf = null, only = false, moves }) {
      const stem = FORM.stemOf({ program, host, conv, folder }), was = get.get(stem); if (only && !was) return { no: 'none', made: 0 };
      let went = lacks() > 0 ? clear(stem, () => lacks() <= 0) : []; if (lacks() > 0) return { no: 'no-room', made: was ? was.made : 0, ...(went.length ? { went } : {}) };
      const r = where.files ? await require('./record-pass.js').make({ open, dir, stem, made: was ? was.made : 0, above: above(), ...where, mark, moves }) : await MAKER.make({ open, dir, stem, made: was ? was.made : 0, above: above(), where, newReader, mark, all, artifactsOf });
      if (r.no) { if (was && (r.no === 'nothing-said' || r.no === 'too-large')) { away.run(stem); others(stem); return { ...r, made: 0 }; } return r; }   // (an emptied source, or one past the bound: what stood says more, or less, than there is)
      if (r.made > above()) db.prepare('UPDATE above SET n = ?').run(r.made);
      const bytes = sizeOf(at(stem, r.made)); if (bytes > most / 4) { away.run(stem); others(stem); return { no: 'too-large', made: 0 }; }
      put.run(stem, String(program), r.made, bytes, r.raw ? 1 : 0, String(who)); if (!was || was.made !== r.made) others(stem, r.made);   // (the index first: broken off here, the one before is nobody's, and goes at the next opening)
      if (total() > most) went = [...went, ...clear(stem, () => total() <= down)];
      return { ...r, stem, bytes, ...(went.length ? { went } : {}) };
    },
    /** where the record in force stands, for who reads it → { file, made } | null; used now */
    find({ program, host = '', conv, folder = '' }) { const stem = FORM.stemOf({ program, host, conv, folder }), r = get.get(stem); if (!r) return null; put.run(stem, r.program, r.made, r.bytes, r.raw, r.who); return { file: at(stem, r.made), made: r.made }; },
    /** all of these conversations' records, gone, whatever their number → how many had one */
    drop(whose) { let n = 0; for (const w of whose) { const stem = FORM.stemOf(w); n += Number(away.run(stem).changes) ? 1 : 0; others(stem); } return n; },
    /** whose records lie here, by their digests; and those of these digests, gone (they were deleted while this folder was not open) */
    whose: () => [...new Set(db.prepare("SELECT who FROM rec WHERE who <> ''").all().map((r) => r.who))],
    dropWho(digests) { const went = []; for (const d of digests) for (const r of db.prepare('SELECT stem, made FROM rec WHERE who = ?').all(d)) { away.run(r.stem); others(r.stem); went.push({ stem: r.stem, made: r.made }); } return went; },
    sizes: () => ({ n: db.prepare('SELECT COUNT(*) AS n FROM rec').get().n, bytes: total() }),
    close() { db.close(); },
  };
}
module.exports = { MOST, FLOOR, lacksOf, create };
