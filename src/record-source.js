'use strict';
/**
 * record-source.js — WHAT A CONVERSATION's RECORD IS MADE OF, for an agent whose words VibeSpace alone has (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * Its lines stand in two places, and are the same lines: what is kept of the runs that are over (src/server/own-lines-store.js), and, while a window runs it, that window's own files (`.over.1`, `.over`, `.buf`: the wrapper's whole run). Each carries its number, `<run>.<N>`,
 * for good, so a place in it is one number, and what stands behind that place can be read wherever it stands by then.
 *   · A NEW RUN IS NO CONTINUATION. Its program says the whole conversation again, or a part of it, and what one run lost the next one has (src/own-lines.js `chain`): so the record is made anew from all of them. Within a run nothing is ever written anew.
 *   · A RUN COUNTS FROM ITS `session` LINE ON, which stands behind all that is said again: until then the conversation is the runs before it.
 *   · THE END OF THE WINDOW WRITES ITS LINES ANEW: the pieces of one text become one line, with the first one's number, and what is a secret is taken out. So does a run that is judged once more behind an opened vault. The record is made anew then, for what was taken out of the
 *     lines must not stand in the rows (`keyOf`: how large that file is and when it was laid). A card's name is the number of the line that opened it, so it stays.
 *   · AN OLDER WRAPPER numbered nothing. What is kept of it is counted from its file, which nobody writes again; while its window still runs there is no record (`no`).
 *   · A PROGRAM THAT HAS A TRANSCRIPT OF ITS OWN BESIDE OUR LINES fills the places where none of ours is (`where.fill`, FILLS): asked at a whole making alone. While a window runs the conversation nothing of that moves, and the making goes on by our own numbers; of one that nobody runs the
 *     transcript's size stands in the key, for it may have grown in the program's own terminal.
 * Reads alone, and only what it is handed: no store of the hub, no clock. It runs in the maker's thread (src/record-worker.js).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const OWN = require('./own-lines.js');
const RING = require('./ring-read.js');
const LINES = require('./server/own-lines-store.js');
const { numberIn, numberOf, overOf } = require('./said-journal.js');

const MOST = 256 * 1024 * 1024;   // …and past that much there is no record: the conversation opens as it does without one
/** is this a line of the wrapper's records? (`isRecordLine` of src/server/journal-head.js, without the hub's half of that file) */
const parse = (raw) => { const l = RING.lineOf(raw); if (l[0] !== '{') return null; try { const r = JSON.parse(l); return r && typeof r.kind === 'string' ? r : null; } catch { return null; } };   // (the part of a line at a file's end: its whole one stands behind it, or comes)
/** the name of a run that numbered nothing, in the form of one that does */
const nameFor = (run) => (/^[a-z0-9]{8}$/.test(String(run)) ? String(run) : BigInt(`0x${crypto.createHash('sha256').update(String(run)).digest('hex').slice(0, 12)}`).toString(36).padStart(8, '0').slice(-8));
const upTo = (rec, it) => (numberOf({ n: rec.thru }) || it).n;

/** the files of a window, in the order of what stands in them. READ THE OTHER WAY ROUND (`linesOf`): a line leaves the ring for the one before it, so whoever reads the older one first finds it in neither (src/server/journal-head.js `missing`) */
const filesOf = (buffersDir, window) => { const buf = path.join(buffersDir, `${window}.buf`), over = overOf(buf); return [`${over}.1`, over, buf]; };
/** the newest numbered line in a window's files → { run, n } | null */
async function endOf(files) { for (const f of [...files].reverse()) { let n = null; for await (const lines of LINES.pagesOf(f)) for (let i = lines.length - 1; i >= 0; i--) { const it = numberIn(lines[i]); if (it) { n = it; break; } } if (n) return n; } return null; }

/** THE RUNS OF A CONVERSATION AS THEY STAND NOW, the oldest first → { runs: [{ run, to, file | files }], cwd: the folder it works in, no? }. `window`: the one that runs it here, or null */
async function runsNow({ dataDir, buffersDir, program, conv, window = null }) {
  const runs = []; let size = 0, cwd = '';
  for (const { file, foot } of await LINES.runsOf(LINES.dirOf(dataDir, program, conv))) { size += foot.size; cwd = foot.cwd || cwd; runs.push({ run: foot.run, to: foot.to, lines: foot.lines, file, size: foot.size, laid: foot.laid, shapes: foot.shapes === true, full: foot.full === true }); }
  if (window) {
    try { cwd = String(JSON.parse(await fs.promises.readFile(path.join(buffersDir, `${window}.json`), 'utf8')).cwd || '') || cwd; } catch { /* no side file yet: the last run's, or none */ }
    const files = filesOf(buffersDir, window), end = await endOf(files); if (!end) return { runs, no: 'no-numbers' };
    const kept = runs.findIndex((r) => r.run === end.run), had = kept >= 0 ? runs.splice(kept, 1)[0] : null;   // (kept while it still ran: the two together, each line once)
    if (await begun(had ? [had.file, ...files] : files, end.run)) runs.push({ run: end.run, to: Math.max(end.n, had ? had.to : 0), kept: had, files, full: !!had && had.full }); else if (had) runs.splice(kept, 0, had);
  }
  return size > MOST ? { runs, cwd, no: 'too-large' } : { runs, cwd };
}
/** has the program said all that it says again? Once it has, for good */
const BEGUN = new Set();
async function begun(files, run) {
  if (BEGUN.has(run)) return true;
  for (const f of files) for await (const lines of LINES.pagesOf(f)) for (const l of lines) if (l.includes('"kind":"session"') && !l.includes('"replay":true')) { const it = numberIn(l); if (it && it.run === run && (parse(l) || {}).kind === 'session') { if (BEGUN.size > 2000) BEGUN.clear(); BEGUN.add(run); return true; } }
  return false;
}

const TAIL = 1024 * 1024;
/** the pages of a file from where its lines behind the number `after` begin, or from farther up: read from its end, for a place stands near it */
async function* pagesBehind(file, run, after) {
  if (after > 0) for (let back = TAIL, size = null; ; back *= 4) {
    if (size === null) try { size = (await fs.promises.stat(file)).size; } catch (e) { if (e && e.code === 'ENOENT') return; throw e; }
    if (back >= size) break; let first = null;
    for await (const lines of LINES.pagesOf(file, { from: size - back })) { for (const l of lines) { const it = numberIn(l); if (it && it.run === run) { first = it.n; break; } } if (first !== null) break; }
    if (first !== null && first <= after + 1) { yield* LINES.pagesOf(file, { from: size - back }); return; }
  }
  yield* LINES.pagesOf(file);
}
/** one run's lines behind its number `after`, each once → records, its foot last where it is over. `take(raw)`: only these (a line's text; none: all).
 *  Of a window that runs: first what is kept of the run already, then its own files, the newest first, each up to the first line of the one behind it */
async function linesOf(r, { after = 0, take = null } = {}) {
  const name = nameFor(r.run);
  /** a file's lines behind `from` and in front of `before` */
  const some = async (f, from, before, over) => {
    const out = []; let last = from, count = 0, first = Infinity;
    for await (const lines of pagesBehind(f, r.run, numbered(r) ? from : 0)) {
      for (const raw of lines) {
        const it = numberIn(raw); if (it && it.run !== r.run) continue;
        if (it && first === Infinity) first = it.n;
        if (it && it.n <= last) { if (!raw.includes('"thru"')) continue; }   // (one that is many: its last piece may stand behind)
        if (it && it.n >= before) return { out, first, last };
        const rec = !take || take(raw) || raw.includes(`"kind":"${OWN.FOOT}"`) ? parse(raw) : null; if (!rec) { if (it) last = Math.max(last, it.n); continue; }
        if (OWN.isFoot(rec)) { if (over) out.push(rec); continue; }
        if (!it) { if (!over) continue; count++; if (count <= from) continue; out.push({ ...rec, n: `${name}.${count}` }); continue; }
        const to = upTo(rec, it); if (to <= last) continue;
        last = to; out.push(rec);
      }
      await RING.turn();
    }
    return { out, first, last };
  };
  if (!r.files) return (await some(r.file, after, Infinity, true)).out;
  const kept = r.kept ? await some(r.kept.file, after, Infinity, false) : { out: [], last: after }, parts = []; let before = Infinity;
  for (const f of [...r.files].reverse()) { const x = await some(f, kept.last, before, false); parts.unshift(x.out); before = Math.min(before, x.first); if (before <= kept.last + 1) break; }
  return [...kept.out, ...parts.flat()];
}
const numbered = (r) => /^[a-z0-9]{8}$/.test(String(r.run)) && !!r.to;
/** the word of what is missing has a name too: the first number that is in no file, which no other line has */
function named(records) {
  const out = records.slice(); let next = null;
  for (let i = out.length - 1; i >= 0; i--) { const it = numberOf(out[i]); if (it) next = it; else if (out[i].kind === 'lines_missing' && next) { next = { run: next.run, n: next.n - out[i].lines }; out[i] = { ...out[i], n: `${next.run}.${next.n}` }; } }
  return out;
}

/** WHERE TO GO ON. `made`: of which runs the record was made (`key`), `stops`: its places, the newest first → a stop, or null: the whole of it. A run that is over is called by its file as it was laid; the one that runs by its name, for it only grows. PURE */
const LIVE = 'runs', keyOf = (runs) => runs.map((r) => (r.files ? `${r.run}:${LIVE}${r.full ? ':full' : ''}` : `${r.run}:${r.to || r.lines}:${r.size}:${r.laid}${r.shapes ? ':shapes' : ''}`));   // (one that has grown to its bound says so at its end: made anew once)
/** …and may a secret stand in it: is it made of a running window's own files, in which nothing is taken out yet, or of a run that was kept while the vault was closed, whose own values nobody could tell (`shapes` in its foot)? */
const isRaw = (key) => Array.isArray(key) && key.some((k) => { const p = String(k).split(':'); return p[1] === LIVE || p.includes('shapes'); });
/** how far the last run was read: the number of its last line that was laid */
const reach = (records, run, dflt) => { for (let i = records.length - 1; i >= 0; i--) { const it = numberOf(records[i]); if (it && it.run === nameFor(run.run)) return upTo(records[i], it); } return dflt; };
function wayOn(made, runs, stops, fill = []) {
  const now = [...keyOf(runs), ...fill], run = runs.length ? runs[runs.length - 1].run : ''; if (!made || JSON.stringify(made) !== JSON.stringify(now)) return null;
  return stops.find((s) => { const it = numberOf({ n: s.places.n }); return !!it && it.run === nameFor(run); }) || null;
}
/** who fills the places where none of our lines is, by the name that the program's harness gives: `fill(records, where)` → the lines with what its transcript alone has, and its mark for the key; `goesOn(mark, where)`: may a record of this mark stand as it is → true, or the mark that it has from now on */
const FILLS = { agy: () => require('./agy-record-source.js') };
/** …and the join itself, for a list that is read with no record (src/server/journal-head.js) → a function, or null: that program has nothing beside our lines */
const joinOf = (by) => (Object.hasOwn(FILLS, String(by)) ? FILLS[by]().join : null);
/** WHAT IS TO BE LAID → { from: a stop | null, records, key, upto: how far its last run reaches, same?: nothing new stands anywhere, no? }. `made`, `stops`: as above; `upto`: as the last making had it */
async function read(where, { made = null, stops = [], upto = null } = {}) {
  const { runs, no, cwd } = await runsNow(where); if (no || (!runs.length && !where.fill)) return { no: no || 'nothing-said', ...(no ? {} : { unheard: true }), key: [], from: null, records: [] };
  const last = runs[runs.length - 1] || { lines: 0 }, till = last.to || last.lines, F = where.fill ? FILLS[where.fill.by]() : null, of = { conv: where.conv, ...where.fill, live: !!last.files, bare: new Set(runs.filter((r) => !numbered(r)).map((r) => nameFor(r.run))) }, base = keyOf(runs), none = (why) => ({ no: why, key: [], from: null, records: [] });
  const stood = F && made && JSON.stringify(made.slice(0, -1)) === JSON.stringify(base) ? made[made.length - 1] : null, goes = stood ? await F.goesOn(stood, of) : false; if (goes && goes.no) return none(goes.no);
  const fill = F ? [goes ? stood : null] : [], as = [...base, ...fill], key = typeof goes === 'string' ? [...base, goes] : as, from = wayOn(made, runs, stops, fill);   // (`as`: the key of the record that stands, where nothing but its mark moves)
  if (made && JSON.stringify(made) === JSON.stringify(as) && upto === till) return { key, as, cwd, upto: till, same: true, from, records: [] };
  if (from) {
    const after = numberOf({ n: from.places.n }).n, its = named(OWN.holed((await linesOf(last, { after })).filter((r) => !OWN.isFoot(r)), { after }));
    if (!F || !its.some((r) => r.kind === 'lines_missing')) return { key, as, cwd, upto: last.to ? reach(its, last, after) : till, from, records: its };   // (where lines are missing behind that place and another has them, all of it is made once more: what was filled in there would go)
  }
  const all = []; for (const r of runs) all.push(...await linesOf(r));
  const its = OWN.chain(named(OWN.holed(all))), whole = { key, cwd, upto: last.to ? reach(all, last, 0) : till, from: null, records: its }; if (!F) return whole;
  const r = await F.fill(its, { ...of, was: stood, sent: where.sent || null }); return r.no || (!runs.length && !r.filled) ? { ...none(r.no || 'nothing-said'), ...(r.no ? {} : { unheard: true }) } : { ...whole, key: [...base, r.mark], records: r.records, lost: r.lost || 0 };   // (none of our lines, and a transcript: it was never said here, and its record is made of that alone)
}
/** THE LINES OF ONE CALL AGAIN, up to a place, for a card whose row is cut: as they were said, or, where that is all there is, as they were said again */
async function ofCall(where, id, { before = null } = {}) {
  const { runs } = await runsNow(where), said = JSON.stringify(String(id)), out = [], stop = before && numberOf({ n: before }), asks = new Set();   // (the answer to a question names the question alone)
  const its = (l) => { if (!l.includes(said)) return [...asks].some((q) => l.includes(q)); const m = /"requestId":"[^"]+"/.exec(l); if (m) asks.add(m[0]); return true; };
  for (const r of runs) for (const rec of await linesOf(r, { take: its })) { const it = numberOf(rec); if (OWN.isFoot(rec) || (stop && it && it.run === stop.run && it.n > stop.n)) continue; out.push(rec); }
  const own = out.filter((r) => r.replay !== true); return own.length ? own : out;
}
module.exports = { MOST, runsNow, linesOf, keyOf, isRaw, wayOn, read, joinOf, ofCall, nameFor };
