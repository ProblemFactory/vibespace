'use strict';
/**
 * codex-record.js — ONE MAKING OF A CODEX CONVERSATION's RECORD (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * As src/record-pass.js `make` is for Claude's transcripts: the files are Codex's own, and the record is a copy of them that can be made again. Its rows are laid by the one that lays those of our own lines (src/record-maker.js `lay`), a stretch of turns at a time, each from the place behind the last one,
 * so a file of any size is read at the memory of a few megabytes of it, and the road from a place on is the only road there is.
 *   · THE FILES are a list (src/codex-record-source.js). A place holds as long as it stands in one of them, in front of where that one is left, with the same files in front of it and the same bytes: so a take-back in Codex's own terminal goes back into the newest place that stands, and reads on into the new file.
 *   · WHAT WAS TAKEN BACK that way is in no file of the list any more, and not in the record: it is what a window reads of the same files.
 *   · ONE THAT IS MISSING in front (a parent that was deleted) is said where the conversation begins, as a window says it (`gap`).
 *   · FEWER THAN WERE READ (`fewer`): one of them was taken away, or has less now. What stands is read, as a window reads it, beside the record that had more (`other`): that one is put aside (src/record-store.js `lose`) and kept.
 *   · A COMPRESSED ONE is read from its unpacked copy, made here where there is none, and held for as long as it is read.
 *   · NO FILE, NO RECORD: what the program itself would have to be asked for (`thread/read`) is never asked from here.
 * The database is handed to it, as to record-maker.js; it runs in the maker's thread.
 */
const path = require('path');
const FORM = require('./record-form.js');
const FILE = require('./record-file.js');
const MAKER = require('./record-maker.js');
const SOURCE = require('./codex-record-source.js');
const SP = require('./sent-provenance.js');
const { recordThreadOf } = require('./codex-merge.js');
const { codexLaterFile } = require('./discovery-facts.js');

const MOST = 256 * 1024 * 1024, BROKEN = new Set([11, 26]);   // MOST: as record-pass.js has it · SQLITE_CORRUPT, SQLITE_NOTADB
const chainOf = (files, gap) => [...(gap ? [gap.uuid] : []), ...files.map((f, i) => (i < files.length - 1 ? `${f.name}:${f.end}` : f.name))];
/** has the list less than this record was made of: a file of it is not among them, or one is shorter, and it is no take-back (that one brings a file which is later than all that were read; one that was passed over before is none). `was`: [[its own id, how far it was read, how its file is called], …] */
const calledOf = (f) => path.basename(f.fp).replace(/\.zst$/, '');
function fewer(was, files, given) {
  if (!Array.isArray(was) || !was.length) return false; const end = new Map(was.map(([name, n]) => [name, n])), last = was[was.length - 1][2];
  if (given.some((f) => !end.has(f.name) && codexLaterFile(calledOf(f), last))) return false;
  return was.some(([name]) => !files.some((f) => f.name === name)) || files.some((f) => end.has(f.name) && f.end < end.get(f.name));
}
/** each file as it can be read: a compressed one by its copy; `letGo()`: they may be tidied away */
async function plain(names, moves) {
  const ZP = require('./zst-plain.js'), letGo = ZP.hold(names.map((f) => f.fp)), out = [];
  try { for (const f of names) { if (!ZP.fileIsZst(f.fp)) { out.push(f); continue; } const t = setInterval(moves, 5000); try { await ZP.unpackedHere(f.fp); } finally { clearInterval(t); } out.push({ ...f, fp: ZP.plainJsonlPath(f.fp) }); } } catch (e) { letGo(); throw e; }
  return { names: out, letGo };
}

/** the records behind a stop, or all, laid in stretches, by the reader that a window has (src/normalizers.js `createMessageManager`, without the registry of the programs, which would load them all into this thread). `sign(place)`: the bytes in front of it */
function layAll(db, files, { from = null, conv = null, inputs = null, gap = null, makes = null, moves, most, done }) {
  const { CodexMessageManager } = require('./codex-message-manager.js'), { codexRefusalOf: refusalOf } = require('./harnesses/model-refusals.js'), newReader = (sid) => new CodexMessageManager(sid, { threadId: conv, refusalOf }), fdOf = (name) => files.find((f) => f.name === name).fd;
  let at = from, held = [], places = new Map(), gone = false, due = 0; const sum = { cards: from ? from.ord : 0, changed: 0, laid: 0, odd: 0, stretches: 0 };
  const lay = (last) => {
    let end = null, n = -1; const is = (p) => !!p && !!end && p.name === end.places.name && p.start === end.places.start;
    /** in the transaction of these cards, or a making that is broken off behind it leaves places that are none (n: the newest place of these; the reader may be in the middle of something at a later one, whatever the program says) */
    const behind = () => {
      end = MAKER.stopsOf(db)[0] || null; n = held.length - 1; while (n >= 0 && !is(places.get(held[n]))) n--;
      if (gone && (n >= 0 || last) && at) { const s = MAKER.stopsOf(db).find((x) => x.ord === at.ord); db.prepare('DELETE FROM stop WHERE ord < ?').run(s && (s.places.name !== at.places.name || s.places.start !== at.places.start) ? at.ord : at.ord + 1); }   // (behind them turns are told that stand in front of them: src/codex-record-source.js `void`)
    };
    const r = SP.withRows(inputs && Array.isArray(inputs.sent) ? inputs.sent : [], () => MAKER.lay(db, held, { newReader, from: at, src: 1, ownFile: true, makes, mine: files.some((f) => f.threadId !== String(conv)) ? (rec) => recordThreadOf(rec) === String(conv) : null, endsTurn: (rec) => places.has(rec), placeOf: (rec) => { const p = places.get(rec); return { ...p, sign: FILE.signBefore(fdOf(p.name), p.start) }; }, keep: last ? MAKER.STOPS : 1, done: (cards) => { behind(); if (last && done) done(cards); } }));
    sum.cards = r.cards; if (n < 0 && !last) { due = 2 * held.length; return; }   // (what was read is laid once more with what comes behind it, and not at each stretch)
    sum.changed += r.changed; sum.laid += r.laid; sum.odd += r.odd; sum.stretches++; held = held.slice(n + 1); gone = false; at = end; due = 2 * held.length; if (!held.length) places = new Map();
  };
  const turns = from ? (MAKER.knowsOf(db, from.ord).table._turns || {}).$m || [] : [];
  for (const s of SOURCE.read(files, { from: from && from.places, told: new Set(turns.map(([id]) => id)), most, moves })) {
    // (the one before: it is laid only now, for the last one is laid with the places that are kept, and with what the record says of its source)
    if (held.length && held.length >= due && places.has(held[held.length - 1])) lay(false);
    if (gap && !at && !held.length) held.push({ ...gap, timestamp: (s.records.find((r) => r.timestamp) || {}).timestamp });   // (a card of it has the time of what comes behind it: with no time of its own each making would give it another)
    for (const r of s.records) held.push(r); if (s.void) { places = new Map(); gone = true; } for (const [r, p] of s.places) places.set(r, p);
  }
  lay(true); return sum;
}

/** ONE MAKING. `files`: [{ fp, name, threadId, untilOrdinal?, endOffset? }], the oldest first, the one that is written now last; `gap`: the line that says why nothing stands in front of them where something should; `makes`: how the files that it made are read of its lines, for their cards (src/record-maker.js `lay`); the rest as record-pass.js `make` has it → { made, how: 'whole' | 'on' | 'none', cards, changed, … } | { no: why there is none } */
async function make({ open, dir, stem, made = 0, above = 0, files: given, gap = null, conv, inputs = null, makes = null, mark, easy = false, moves = () => { }, most }) {
  const fileOf = (n) => path.join(dir, FORM.fileOf(stem, n)); let src = null, db = null, was = null;
  const none = (e) => { if (e && (e.code === 'ENOENT' || e.code === 'ENOTDIR')) return { no: 'no-file', made }; throw e; }; let held = null; try { held = await plain(given, moves); } catch (e) { return none(e); }
  try { src = SOURCE.open(held.names); } catch (e) { held.letGo(); return none(e); }
  try {
    const { files } = src, last = files[files.length - 1], { now } = last, size = files.reduce((n, f) => n + f.end, 0), chain = chainOf(files, gap), read = files.map((f, i) => [f.name, f.end, calledOf(given[i])]), its = given[given.length - 1].fp; let other = false;
    if (!size) return { no: 'nothing-said', made }; if (size > MOST) return { no: 'too-large', made };
    const still = () => { if (FILE.signBefore(last.fd, now.size) !== now.tail) throw Object.assign(new Error('the file was written anew while it was read'), { code: 'ECHANGED' }); };
    const go = (from, next) => { const r = layAll(db, files, { from, conv, inputs, gap, makes, moves, most, done: (cards) => { still(); MAKER.setMeta(db, 'cards', cards); MAKER.setMeta(db, 'file', now); MAKER.setMeta(db, 'chain', chain); MAKER.setMeta(db, 'read', read); } }); return { made: next, ...(other ? { other } : {}), how: from ? 'on' : 'whole', cards: r.cards, changed: r.changed, laid: r.laid, stretches: r.stretches, ...(r.odd ? { odd: r.odd } : {}), file: its, dev: now.dev, size }; };
    if (made) try {
      db = open(fileOf(made)); was = MAKER.metaOf(db);
      const same = !!was.file && JSON.stringify(was.chain) === JSON.stringify(chain) && ['size', 'dev', 'ino', 'mtime'].every((k) => was.file[k] === now[k]);
      if (same && was.form === FORM.FORM && (easy || was.mark === mark)) return { made, how: 'none', cards: was.cards, changed: 0, file: its, dev: now.dev, size };
      other = fewer(was.read, files, given); if (!other && was.form === FORM.FORM && was.mark === mark && was.file) for (const s of MAKER.stopsOf(db)) {
        const f = files.find((x) => x.name === s.places.name); if (!f || s.places.start > f.end || FILE.signBefore(f.fd, s.places.start) !== s.places.sign) continue;
        try { return go(s, made); } catch (e) { if (e && (e.code === 'ENOPLACE' || e.code === 'EEARLIER')) continue; throw e; }
      }
    } catch (e) { if (was && !(e && BROKEN.has(e.errcode & 0xff))) throw e; }   // (it is no database any more: made anew beside it)
    if (db) { db.close(); db = null; }
    const next = Math.max(made, above) + 1; return MAKER.anew(open, fileOf(next), { mark, cards: 0 }, (x) => { db = x; try { return go(null, next); } catch (e) { db = null; throw e; } });
  } finally { if (db) db.close(); src.close(); held.letGo(); }
}
module.exports = { MOST, make };
