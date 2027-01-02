'use strict';
/**
 * record-store.js — THE FOLDER IN WHICH THE RECORDS LIE (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 *   <dir>/index.db                which record of a conversation is in force, how much it takes, when it was used last (a counter, no clock), whose it is (`who`: the digest by which a deleted one is known); of a program with a file of its own: where that stood and on which
 *                                 device, and how much was read of it (`src`, `dev`, `size`), and what its row in the list says (`whose`: { conv, cwd, name, folder })
 *   <dir>/<2>/<stem>.<made>.db    the records: a digest of whose it is, and how many times it was made anew
 *   · ONE HUB A FOLDER: index.db is held for as long as this one lives. A second hub finds it held, and keeps no records (`held`).
 *   · WHAT IS NOT IN THE INDEX IS NOBODY'S: a making that was broken off, a record that was replaced or dropped as the process ended. It goes at the next opening of the folder.
 *     Where the index itself is made anew, for it broke, those of a program's own file say of themselves whose they are (`about`): they may be the last that stand.
 *   · A NUMBER IS GIVEN ONCE (`above`): the answerer knows a record by its file's name, and one that was made room for and is made again is another one.
 *   · WHAT WAS MADE OF A RUNNING WINDOW'S OWN FILES (`raw`) GOES AS THE FOLDER IS OPENED: nothing is taken out of those yet, and the hub that would have made it anew at the window's end may have died. It is made again at the next turn's end.
 *   · ON A DISK THAT IS NEARLY FULL NONE IS MADE (`no-room`): below FLOOR free, or a tenth of a small disk, those used longest ago go until there is so much again.
 *   · WHERE THE PROGRAM'S OWN FILE IS GONE its record is the last that stands of it, until VibeSpace's own lines have it (src/record-copy.js): it is told (`missing`), and room is never made of it. A file that is not there is GONE only where the nearest folder above it that stands is
 *     on the device that its folder was on, as that is numbered now: a drive that is away, a bare place that holds nothing, and a folder that somebody made on it, whatever was begun or gone on with there since, say nothing (`isGone`).
 *   · WHERE ITS FILE HAS NOT ALL THAT WAS READ OF IT (another one under that name, an older state laid back, an emptied one), the record of the one before is LOST to it (`lost`): it lies beside, under a name of its own, until our own lines have it. So does one that is replaced by the record of our own lines before they have it (`copied`).
 *   · THE CEILING is a fixed figure. Past `most` those used longest ago go until `down` stands: between the two nothing is removed, so what was made today is not taken tomorrow. Where those that never go take most of it, the others go once for every fifth of it that is made, and not at each making. A record can be made again; nothing else is lost with it.
 *   · WHAT NOBODY ASKED FOR (`idle`: src/server/idle-copies.js, and the full search over the conversations that no program gives a file of) takes its part of the room and no more: none is made once SHARE of the ceiling is taken or less than IDLE_FREE of the disk is free, nothing goes to make room for it, and it is the first to go for what somebody opens.
 *     `once`: one past that is made, to be read and let go again (`letGo`). The first that opens it, or a turn of it, makes it one like any other.
 * The database is handed to it (`open`): it runs in the maker's thread alone (src/record-worker.js).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const FORM = require('./record-form.js');
const MAKER = require('./record-maker.js');
const COPY = require('./record-copy.js');
const FILE = require('./record-file.js');

const MOST = 1024 * 1024 * 1024, FLOOR = 2 * 1024 * 1024 * 1024, SIDE = ['', '-wal', '-shm', '-journal'];
const SHARE = 0.6, IDLE_FREE = 4 * 1024 * 1024 * 1024;
const HELD = new Set([5, 6]), BROKEN = new Set([1, 11, 26]), TORN = new Set([11, 26]);   // SQLITE_BUSY, SQLITE_LOCKED · SQLITE_ERROR (an index of another form), SQLITE_CORRUPT, SQLITE_NOTADB
const gone = (f) => { for (const x of SIDE) fs.rmSync(f + x, { force: true }); };
const sizeOf = (f) => SIDE.reduce((n, x) => { try { return n + fs.statSync(f + x).size; } catch (e) { if (e && e.code === 'ENOENT') return n; throw e; } }, 0);

/** how many bytes of this disk lack until there is room for what is not ours (negative: there is) */
const lacksOf = (dir) => { const d = diskOf(dir); return Math.min(FLOOR, d.size / 10) - d.free; };
/** how large it is, and how much of it is free; nobody can say: enough */
function diskOf(dir) { try { const s = fs.statfsSync(dir); return { size: s.blocks * s.bsize, free: s.bavail * s.bsize }; } catch { return { size: 0, free: Infinity }; } }
/** → what stands there · null: nothing · undefined: no answer */
const there = (f) => { try { return fs.statSync(f); } catch (e) { return e && (e.code === 'ENOENT' || e.code === 'ENOTDIR') ? null : undefined; } };
/** the folder of all folders of such files; does it hold anything; the device that a file's folder is on (a file's own number is another one on a layered file system) */
const rootOf = (src) => path.dirname(path.dirname(src)), devOf = (src) => Number((there(path.dirname(src)) || {}).dev) || 0, holdsAny = (d) => { let h = null; try { h = fs.opendirSync(d); return h.readSync() !== null; } catch { return false; } finally { if (h) h.closeSync(); } };
/** is the file of this record (`src`, `dev`) gone? `speaks(root, was, now)`: does a file that was read on the drive `was` stand under that root on `now` with all that was read of it: then it is the same drive, and its number moved (a network's does with each start) */
function isGone(r, speaks = () => false) {
  if (!r.src || there(r.src) !== null) return false; const folder = path.dirname(r.src), root = path.dirname(folder);
  for (const d of [folder, root]) {
    try { fs.lstatSync(d); } catch (e) { if (e && e.code === 'ENOENT') continue; return false; }
    const s = there(d); if (!s) return false;   // (a link that leads nowhere just now, a drive that gives no answer)
    return Number(s.dev) === Number(r.dev) ? d === folder || holdsAny(root) : speaks(root, Number(r.dev), Number(s.dev));
  }
  return false;
}
/** whose words stand in a record beside its own conversation's, by their digests: a branch that holds nothing of its parent's is read from the parent's file (src/codex-record.js). Where that one is deleted this record goes too, and is made anew of what there is */
const fromOf = (r) => JSON.parse(r.whose).from || [];
/** does this one's file have less now than was read of it */
const isLess = (r) => { const s = r.src && !r.lost ? there(r.src) : null; return !!s && s.size < Number(r.size); };
/** the index, a column each: one that an older index lacks is added to it */
const COLUMNS = { stem: 'TEXT PRIMARY KEY', program: 'TEXT NOT NULL', made: 'INTEGER NOT NULL', bytes: 'INTEGER NOT NULL', used: 'INTEGER NOT NULL', raw: 'INTEGER NOT NULL DEFAULT 0', who: "TEXT NOT NULL DEFAULT ''", src: "TEXT NOT NULL DEFAULT ''", dev: 'INTEGER NOT NULL DEFAULT 0', size: 'INTEGER NOT NULL DEFAULT 0', cards: 'INTEGER NOT NULL DEFAULT 0', lost: 'INTEGER NOT NULL DEFAULT 0', whose: "TEXT NOT NULL DEFAULT '{}'", idle: 'INTEGER NOT NULL DEFAULT 0' };
/** → the folder's store, or { no: 'held' }: another hub has it. Where it cannot be opened the index is let go: nobody would hold it but this one, that knows nothing of it */
function create(o) { const its = { db: null }; try { return folder(o, its); } catch (e) { try { if (its.db) its.db.close(); } catch { /* it never opened */ } throw e; } }
function folder({ open, dir, most = MOST, down = Math.floor(most * 0.8), lacks = () => lacksOf(dir), free = () => diskOf(dir).free }, held) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); const file = path.join(dir, 'index.db'); let db = null, anew = true; try { fs.closeSync(fs.openSync(file, 'wx', 0o600)); } catch (e) { if (!e || e.code !== 'EEXIST') throw e; anew = false; }
  const begin = () => { db = held.db = open(file, { held: true }); db.exec(`BEGIN EXCLUSIVE; CREATE TABLE IF NOT EXISTS rec (${Object.entries(COLUMNS).map(([k, t]) => `${k} ${t}`).join(', ')}) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS above (n INTEGER NOT NULL); COMMIT`); const has = new Set(db.prepare('PRAGMA table_info(rec)').all().map((r) => r.name)); for (const [k, t] of Object.entries(COLUMNS)) if (!has.has(k)) db.exec(`ALTER TABLE rec ADD COLUMN ${k} ${t}`); if (!db.prepare('SELECT n FROM above').get()) db.exec('INSERT INTO above (n) VALUES (0)'); db.prepare('SELECT * FROM rec').all(); };   // (each row read once: a page that is broken is met here, and nowhere later)
  try { begin(); } catch (e) { try { if (db) db.close(); } catch { /* it never opened */ } const c = e && Number.isInteger(e.errcode) ? e.errcode & 0xff : -1; if (HELD.has(c)) return { no: 'held' }; if (!BROKEN.has(c)) throw e; gone(file); fs.closeSync(fs.openSync(file, 'wx', 0o600)); anew = true; begin(); }   // (no database any more: an empty one)
  const get = db.prepare('SELECT * FROM rec WHERE stem = ?'), putAs = db.prepare('INSERT INTO rec (stem, program, made, bytes, raw, who, src, dev, size, cards, lost, whose, idle, used) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(used), 0) + 1 FROM rec)) ON CONFLICT (stem) DO UPDATE SET made = excluded.made, bytes = excluded.bytes, raw = excluded.raw, src = excluded.src, dev = excluded.dev, size = excluded.size, cards = excluded.cards, lost = excluded.lost, whose = excluded.whose, idle = excluded.idle, used = excluded.used'), put = (r) => putAs.run(r.stem, r.program, r.made, r.bytes, r.raw, r.who, r.src, r.dev, r.size || 0, r.cards || 0, r.lost || 0, r.whose, r.idle || 0), above = () => Number(db.prepare('SELECT n FROM above').get().n), away = db.prepare('DELETE FROM rec WHERE stem = ?');
  /** those that nobody asked for, then those used longest ago, but this one, go until `enough()` → which. Never one that is lost to its file, nor, unless nothing can be read of it any more, one whose program's own file is not seen to stand in this very look with all that was read of it (`hung`: that drive gives no answer, and is not asked) */
  const clear = (stem, enough, hung) => { const went = []; for (const x of db.prepare('SELECT stem, made, src, lost, dev, whose FROM rec WHERE stem <> ? ORDER BY idle = 0, used').all(stem)) { if (enough()) break; if (x.src ? x.lost || hung || !['yes', 'broken'].includes(stillHas(x, x.src)) : x.dev && (hung || !listHas(x))) continue; goes(x.stem); went.push({ stem: x.stem, made: x.made }); } return went; };
  /** a conversation's row goes, and its files; the index's log too, for the row stood in it with the conversation's name: a deletion leaves no word of it behind → was there one */
  const goes = (stem) => { const was = Number(away.run(stem).changes) > 0; others(stem); if (was) db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get(); return was; };
  const at = (stem, made) => path.join(dir, FORM.fileOf(stem, made)), total = () => db.prepare('SELECT COALESCE(SUM(bytes), 0) AS n FROM rec').get().n;
  /** every file of a conversation's records, but the one in force (`made`; none: all) */
  const others = (stem, made = null) => { let n = 0; const d = path.join(dir, stem.slice(0, 2)); let names = []; try { names = fs.readdirSync(d); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } for (const x of names) if (x.startsWith(`${stem}.`) && !(made !== null && x.startsWith(`${stem}.${made}.db`))) { fs.rmSync(path.join(d, x), { force: true }); n++; } return n; };
  const files = (who = null) => (who === null ? db.prepare("SELECT * FROM rec WHERE src <> ''").all() : db.prepare("SELECT * FROM rec WHERE who = ? AND src <> ''").all(String(who)));
  /** who speaks for a drive, asked once for all that ask in one look */
  const speakers = () => { const said = new Map(); let all = null; return (root, was, now) => { const k = `${was} ${now} ${root}`; if (!said.has(k)) said.set(k, (all || (all = files())).some((x) => !x.lost && Number(x.dev) === was && rootOf(x.src) === root && devOf(x.src) === now && stillHas(x, x.src) === 'yes')); return said.get(k); }; };
  const among = (w) => ({ ...((w.from || []).length ? { branch: true } : {}), ...(w.helper ? { helper: true } : {}) }), ofFile = (who = null, look = false) => { const speaks = speakers(); return files(who).map((r) => ({ stem: r.stem, program: r.program, who: r.who, made: r.made, bytes: r.bytes, src: r.src, folder: JSON.parse(r.whose).folder || '', ...among(JSON.parse(r.whose)), file: at(r.stem, r.made), cards: r.cards, lost: !!r.lost, ...(look ? { gone: !r.lost && isGone(r, speaks), less: isLess(r) } : {}) })); };
  /** …and those of a list of files (`list`), which the index names no file for: `src` is where the last one stood. Standing there it is not gone; else only the hub knows, for it may be packed or filed away, or its drive is. (`among`: others' words stand in it, `branch`; `helper`: and no line says which) */
  const ofList = (who = null) => db.prepare(`SELECT * FROM rec WHERE src = '' AND dev <> 0${who === null ? '' : ' AND who = ?'}`).all(...(who === null ? [] : [String(who)])).map((r) => { const its = JSON.parse(r.whose), { at: stood = '' } = its; return { stem: r.stem, program: r.program, who: r.who, made: r.made, bytes: r.bytes, src: stood, folder: '', file: at(r.stem, r.made), cards: r.cards, lost: false, list: true, less: false, ...among(its), ...(stood && (there(stood) || {}).size > 0 ? { gone: false } : {}) }; });
  /** its file has not all of it any more, or our own lines have not: what this record was made of stands nowhere else. The same database under a name of its own, before the first one goes */
  const lose = (was) => { const stem = crypto.createHash('sha256').update(`${was.stem} ${was.made}`).digest('hex').slice(0, 32), from = at(was.stem, was.made), to = at(stem, was.made); fs.mkdirSync(path.dirname(to), { recursive: true, mode: 0o700 }); for (const x of SIDE) { fs.rmSync(to + x, { force: true }); try { fs.linkSync(from + x, to + x); } catch (e) { if (e && e.code === 'ENOENT') continue; fs.copyFileSync(from + x, to + x); const h = fs.openSync(to + x, 'r+'); try { fs.fsyncSync(h); } finally { fs.closeSync(h); } } } put({ ...was, stem, lost: 1 }); };
  /** the drive on which that file stands has another number now: whatever was read of it under the same root stands on this one. Not where a file of the old number stands on it yet: those are two drives, and only this one file moved */
  const renumber = (r, dev) => { if (Number(r.dev) === Number(dev)) return; const same = files().filter((x) => x.stem !== r.stem && !x.lost && Number(x.dev) === Number(r.dev) && rootOf(x.src) === rootOf(r.src)); if (!same.some((x) => devOf(x.src) === Number(r.dev))) for (const x of same) db.prepare('UPDATE rec SET dev = ? WHERE stem = ?').run(dev, x.stem); };
  /** does the file at this place have all that this record was made of → 'yes' · 'no' · 'broken': the record cannot be read any more · null: nobody can say now */
  const stillHas = (r, f) => { let d = null, fd = null; try { d = open(at(r.stem, r.made)); const was = MAKER.metaOf(d).file; fd = FILE.open(f); return !was ? null : FILE.stillHas(fd, was, FILE.lookAt(fd).size) ? 'yes' : 'no'; } catch (e) { return e && Number.isInteger(e.errcode) && TORN.has(e.errcode & 0xff) ? 'broken' : null; } finally { if (fd !== null) FILE.close(fd); if (d) d.close(); } };
  /** …and a list's last one, where it stood (`at`): not less than was read of it, as far as its length says (packed it has another) */
  const listHas = (r) => { const f = JSON.parse(r.whose).at || '', s = f ? there(f) : null; if (!s || !s.size) return false; if (f.endsWith('.zst')) return true; let d = null; try { d = open(at(r.stem, r.made)); const was = MAKER.metaOf(d).file; return !was || s.size >= Number(was.size); } catch (e) { return !!e && Number.isInteger(e.errcode) && TORN.has(e.errcode & 0xff); } finally { if (d) d.close(); } };
  /** a record says of itself whose it is; and what one says, for an index that was made anew */
  const note = (stem, made, about) => { const d = open(at(stem, made)); try { MAKER.setMeta(d, 'about', { stem, ...about }); } finally { d.close(); } };
  const readBack = (f, x) => {   // (`list`: one of a list's, whose last file is named where it says whose it is)
     let d = null; try { d = open(x); const { form, about, cards, file: was } = MAKER.metaOf(d); return form === FORM.FORM && about && about.src && was ? { stem: f.stem, made: f.made, program: about.program, who: about.who, src: about.list && about.stem === f.stem ? '' : about.src, whose: about.whose, dev: devOf(about.src) || was.dev, size: was.size, cards: Number(cards) || 0, bytes: sizeOf(x), raw: 0, lost: about.stem === f.stem ? 0 : 1 } : null; } catch { return null; } finally { if (d) d.close(); } };
  if (anew) for (const d of fs.readdirSync(dir)) if (/^[0-9a-f]{2}$/.test(d)) for (const x of fs.readdirSync(path.join(dir, d))) { const f = FORM.fileIn(x), was = f && get.get(f.stem), r = f && !(was && was.made > f.made) && readBack(f, path.join(dir, d, x)); if (r) put(r); }
  db.prepare('DELETE FROM rec WHERE raw <> 0').run();
  { let top = 0; for (const d of fs.readdirSync(dir)) if (/^[0-9a-f]{2}$/.test(d)) for (const x of fs.readdirSync(path.join(dir, d))) { const f = FORM.fileIn(x.replace(/-(?:wal|shm|journal)$/, '')), r = f && get.get(f.stem); if (f) top = Math.max(top, f.made); if (f && !(r && r.made === f.made)) fs.rmSync(path.join(dir, d, x), { force: true }); }
    if (top > above()) db.prepare('UPDATE above SET n = ?').run(top);   // (an index that broke: the numbers it gave stand on the files)
    for (const r of db.prepare('SELECT stem, made FROM rec').all()) if (!fs.existsSync(at(r.stem, r.made))) away.run(r.stem); }
  let least = 0;   // (what the last clearing left, and a fifth, where it could not clear enough)
  return {
    /** one making, of the lines VibeSpace has or, `where.files`, of the program's own file, and where that is gone of what our own lines have of it (`where.copies`), with what records of it are not among those (`where.recs`) and the copies that are parts (`where.parts`; `where.copied`: the records that our own lines have all of) → as record-maker.js says it, `made` in force by then; one that would take more than a quarter of the ceiling is none (`too-large`).
     *  `only`: where there is a record already; `easy`: one of another version is not made anew for that alone. With `its`: what stands of this conversation's own file by then (as `ofFile` says it) */
    async make({ program, host = '', conv, folder = '', who = '', whose = null, where, newReader, mark, all = false, artifactsOf = null, only = false, easy = false, hung = false, idle = '', moves }) {
      const stem = FORM.stemOf({ program, host, conv, folder }), was = get.get(stem), its = { open, dir, stem, made: was ? was.made : 0, above: above(), mark }; if (only && !was) return { no: 'none', made: 0 };
      const quiet = !!idle && !was; if (quiet && idle !== 'once' && (total() > most * SHARE || free() < IDLE_FREE)) return { no: 'full', made: 0 };
      let went = !quiet && lacks() > 0 ? clear(stem, () => lacks() <= 0, hung) : []; if (!where.copies && lacks() > 0) return { no: 'no-room', made: was ? was.made : 0, ...(went.length ? { went } : {}) };
      const list = where.by === 'rollout'; let r = where.files ? await (list ? require('./codex-record.js') : require('./record-pass.js')).make({ ...its, ...where, ...(list ? { makes: artifactsOf && { artifactsOf, cwd: (whose && whose.cwd) || '' } } : {}), easy, moves }) : null; if (r && r.no === 'no-file' && where.copies && where.copies.length + (where.recs || []).length + (where.parts || []).length) r = COPY.make({ ...its, files: where.copies, recs: where.recs || [], parts: where.parts || [] });
      if (!where.files) r = await MAKER.make({ open, dir, stem, made: was ? was.made : 0, above: above(), where, newReader, mark, all, artifactsOf });
      // A LIST OF FILES (Codex's) is no file that could be held against its record by its length, its place or its first bytes: packed it is shorter, filed away it stands elsewhere, and what was read is the sum of them. So the index names none (`src`), and only where the last one stood, for `missing`.
      // One of a paired machine's (`whose.far`) names nothing at all: its files are copies that come and go, nobody says of it that its program has it no more, and it goes as the records do that can be made again
      const stoodAt = list && r.file && !(whose && whose.far) ? r.file : ''; if (list) delete r.file; const stoodWas = was && !was.src ? JSON.parse(was.whose).at || '' : ''; if (list && was && r.no === 'nothing-said') { if (stoodWas) lose({ ...was, src: stoodWas }); goes(stem); return { ...r, made: 0, its: [...ofFile(who, true), ...ofList(who)] }; }
      if (r.no && where.files) { if (was && was.src && r.no === 'nothing-said') { lose(was); goes(stem); return { ...r, made: 0, its: ofFile(who, true) }; } return r; }   // (an emptied file: what stood is lost to it. One past the bound: what was made of it stands)
      if (r.no) { if (was && (r.no === 'nothing-said' || r.no === 'too-large')) { goes(stem); return { ...r, made: 0 }; } return r; }   // (an emptied source, or one past the bound: what stood says more, or less, than there is)
      if (r.made > above()) db.prepare('UPDATE above SET n = ?').run(r.made);
      if (was && was.src && was.made !== r.made && (r.other || (!r.file && !(where.copied || []).includes(stem)))) lose(was);
      if (stoodWas && was.made !== r.made && r.other) lose({ ...was, src: stoodWas });   // (a list with fewer files than were read)
      const bytes = sizeOf(at(stem, r.made)); if (bytes > most / 4) { goes(stem); return { no: 'too-large', made: 0 }; } if (quiet && idle !== 'once' && total() + bytes > most * SHARE) { others(stem); return { no: 'full', large: true, made: 0 }; }   // (this one is too large for what is left; a smaller one may not be)
      if (r.file && r.how !== 'none') note(stem, r.made, { program: String(program), who: String(who), src: r.file, whose: JSON.stringify(whose || {}) }); if (stoodAt && r.how !== 'none') note(stem, r.made, { program: String(program), who: String(who), src: stoodAt, list: true, whose: JSON.stringify({ ...(whose || {}), at: stoodAt }) }); const dev = r.file || stoodAt ? devOf(r.file || stoodAt) || r.dev : 0; if (r.file && was && was.src === r.file && r.goesOn) renumber(was, dev);
      put({ stem, program: String(program), made: r.made, bytes, raw: r.raw ? 1 : 0, who: String(who), src: r.file || '', dev, size: r.size || 0, cards: r.cards || 0, whose: JSON.stringify({ ...(whose || {}), ...(stoodAt ? { at: stoodAt } : {}) }), idle: !idle ? 0 : was ? was.idle : idle === 'once' ? 2 : 1 }); if (idle) db.prepare('UPDATE rec SET used = ? WHERE stem = ?').run(was ? was.used : Number(db.prepare('SELECT MIN(used) AS n FROM rec').get().n) - 1, stem); if (!was || was.made !== r.made) others(stem, r.made);   // (the index first: broken off here, the one before is nobody's, and goes at the next opening)
      if (quiet) return { ...r, stem, bytes, ...(where.files ? { its: [...ofFile(who, true), ...ofList(who)] } : {}), ...(idle === 'once' ? { once: true } : {}) };
      least = Math.min(least, total() + most - down); if (total() > Math.max(most, least)) { went = [...went, ...clear(stem, () => total() <= down, hung)]; least = total() > down ? total() + most - down : 0; }
      return { ...r, stem, bytes, ...(where.files ? { its: [...ofFile(who, true), ...ofList(who)] } : {}), ...(went.length ? { went } : {}) };
    },
    /** where the record in force stands, for who reads it → { file, made } | null; used now */
    find({ program, host = '', conv, folder = '' }) { const stem = FORM.stemOf({ program, host, conv, folder }), r = get.get(stem); if (!r) return null; put({ ...r, idle: 0 }); return { file: at(stem, r.made), made: r.made }; },
    /** all of these conversations' records, gone, whatever their number → how many had one */
    drop(whose) { let n = 0; for (const w of whose) { const stem = FORM.stemOf(w); if (goes(stem)) n++; } return n; },
    /** whose records lie here, by their digests; and those of these digests, gone (they were deleted while this folder was not open) */
    whose: () => [...new Set(db.prepare("SELECT who, whose FROM rec WHERE who <> ''").all().flatMap((r) => [r.who, ...fromOf(r)]))],
    /** the conversations in whose records words of these stand, where nothing but the record is known to have them any more: their own are kept before those go */
    branches: (digests) => db.prepare('SELECT * FROM rec').all().filter((r) => fromOf(r).some((d) => digests.includes(d)) && !digests.includes(r.who)).map((r) => ({ ...JSON.parse(r.whose), lost: !!r.lost, program: r.program })).filter((r) => r.conv && (r.lost || (r.at && !there(r.at)))).map((r) => ({ program: r.program, conv: r.conv, cwd: r.cwd || '', name: r.name || '', lost: r.lost, at: r.at || '' })),
    dropWho(digests) { const went = []; for (const d of digests) for (const r of db.prepare('SELECT stem, made, who, whose FROM rec').all().filter((x) => x.who === d || fromOf(x).includes(d))) { goes(r.stem); went.push({ stem: r.stem, made: r.made }); } return went; },
    /** the records whose program's own file is gone, those whose file has less than was read of it (`less`, `src`), and those that are lost to it → { gone: [{ program, stem, made, lost, conv, cwd, name, folder }], rest: the stems of all others, lists: [{ stem, program, conv, … }], those made of a list of files whose last one does not stand where it stood (`src`), or is empty there: packed, filed away or gone, which the hub knows } (`moves()`: one was looked at) */
    missing({ moves = () => { } } = {}) { const speaks = speakers(), out = [], rest = [], other = []; for (const r of files()) { moves(); const less = isLess(r), dev = r.lost || less ? 0 : devOf(r.src); if (dev && dev !== Number(r.dev) && there(r.src) && stillHas(r, r.src) === 'yes') other.push([dev, r.stem]); if (r.lost || less || isGone(r, speaks)) out.push({ program: r.program, stem: r.stem, made: r.made, lost: !!r.lost, ...(less ? { less, src: r.src } : {}), ...JSON.parse(r.whose) }); else rest.push(r.stem); } for (const x of other) db.prepare('UPDATE rec SET dev = ? WHERE stem = ?').run(...x); const lists = db.prepare("SELECT stem, program, made, cards, bytes, dev, whose FROM rec WHERE src = '' AND dev <> 0").all().map((r) => ({ ...JSON.parse(r.whose), ...r })).filter((r) => { moves(); const s = r.at ? there(r.at) : undefined; return s === null || (!!s && !s.size); }).map((r) => ({ stem: r.stem, program: r.program, made: Number(r.made), cards: Number(r.cards), bytes: Number(r.bytes), src: r.at, conv: r.conv, cwd: r.cwd || '', name: r.name || '' })); return { gone: out, rest, lists }; },   // (one that stands on another drive than it did says so from now on, and not before all were asked: it speaks for the old number)
    /** the records that were made of a conversation's own file, in whatever folder that stood → [{ stem, who, made, bytes, src, folder, file, cards, lost }] (none named: everybody's); with `look`, `gone`: is it, `less`: has it less than was read of it */
    ofFile: (who = null, look = false) => [...ofFile(who, look), ...ofList(who)],
    /** its file stands here now → {}, with all that was read of it; what stands there has not all of that → { went }: the record is lost to it */
    moved({ stem, src }) {
      const r = get.get(stem), s = r && !r.lost ? there(src) : null; if (!s) return {}; if (!r.src && !s.size) { lose({ ...r, src }); goes(stem); return { went: [{ stem, made: r.made }] }; } if (!r.src) { put({ ...r, dev: devOf(src) || r.dev, whose: JSON.stringify({ ...JSON.parse(r.whose), at: src }) }); return {}; }   // (a list's: where the last one stands by now; emptied, the record is lost to it)
      const has = stillHas(r, src); if (has !== 'no') { const dev = devOf(src) || Number(s.dev); if (has === 'yes' && rootOf(src) === rootOf(r.src)) renumber(r, dev); put({ ...r, src, dev }); return {}; }
      lose(r); goes(stem); return { went: [{ stem, made: r.made }] };
    },
    /** one that was made to be read once, unless somebody asked for it meanwhile */
    letGo({ stem, made }) { const r = get.get(stem); if (!r || r.idle !== 2 || r.made !== made) return []; goes(stem); return [{ stem, made }]; },
    /** what an idle making starts from: whose have one, and is there room for more */
    room: () => ({ full: total() > most * SHARE || free() < IDLE_FREE, stems: db.prepare('SELECT stem FROM rec').all().map((r) => r.stem) }),
    dropStem(stem) { const r = get.get(stem); if (!r) return []; goes(stem); return [{ stem, made: r.made }]; },
    sizes: () => ({ n: db.prepare('SELECT COUNT(*) AS n FROM rec').get().n, bytes: total() }),
    close() { db.close(); },
  };
}
module.exports = { MOST, FLOOR, SHARE, IDLE_FREE, lacksOf, isGone, create };
