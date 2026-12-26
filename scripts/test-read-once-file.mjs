#!/usr/bin/env node
// A RECORD IS READ ONCE, THE FACT OF A FILE (E8, row B-54e3, the second commit behind «two places of the file are two cards»; lane lg-vault-file, 主开发 r16307 / r16542) —
// in-process, over made-up claude transcripts written to files. The loaded list knows its own records' places (scripts/test-read-once.mjs); the walks ABOVE it need one fact of
// the file: which of its lines are a second place, and where each one's record stands first. THE JUDGE knows by its own making (scripts/lib/twice-written.mjs laterOf).
//   §1 THE PURE HALF: runs, a line's first line, the one place for a window whose list holds the lines [begin, end)
//   §2 THE MAKER (src/transcript-folds.js repeats) over every file: each second place and no other line, however small its pages; an id met inside a record, two ids of one hash
//   §3 IT ONLY GROWS: a file written a few lines at a time says at each step what the whole says, cut there; a line half written is not told of; a file replaced is told anew; a look that is not done holds its file
//   §4 THE BOUND of a line, and through the reader's own door
//   §5 RED COPIES
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { uid, mint, typed, said, near, stretch, again, file, line, laterOf, FILES, SHORTER } from './lib/twice-written.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const J = (x) => JSON.stringify(x);
const ONCE = require(path.join(REPO, 'src/read-once.js')), FOLDS = require(path.join(REPO, 'src/transcript-folds.js')), CX = require(path.join(REPO, 'src/adapters/codex.js'));
const MUT = mutantCopies('read-once-file', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const DIR = path.join(os.homedir(), 'files');
let fN = 0;
const write = (recs) => { const fp = path.join(DIR, `f${++fN}.jsonl`); fs.writeFileSync(fp, recs.map(line).join('')); return fp; };
const ALL = { ...FILES, ...SHORTER };
/** a fact's runs → [[a later line, its first one], …]; the judge's the same way */
const pairsOf = (runs) => { const out = []; for (let k = 0; k < runs.length; k += 3) for (let i = 0; i < runs[k + 2]; i++) out.push([runs[k] + i, runs[k + 1] + i]); return out; };
const owedBy = (recs, lines) => [...laterOf(recs, lines)].sort((a, b) => a[0] - b[0]);
/** the maker's answer; `page`: asked again and again, each time for so much of the file */
const factOf = (store, fp, page = null) => {
  if (!page) return { ...store.repeats(fp), pages: 0 };
  for (let pages = 1; pages < 5000; pages++) { const r = FOLDS.paged(store, { page }, () => ({ result: store.repeats(fp) })).result; if (!r.__foldMore) return { ...r, pages }; }
  throw new Error('its pages never end');
};

try {
  fs.mkdirSync(DIR, { recursive: true });
  console.log('§1 the pure half');
  {
    const runs = ONCE.runsOf([10, 2, 11, 3, 12, 4, 14, 5, 20, 2, 21, 3]);
    ok(J(runs) === J([10, 2, 3, 14, 5, 1, 20, 2, 2]) && J(pairsOf(runs)) === J([[10, 2], [11, 3], [12, 4], [14, 5], [20, 2], [21, 3]]) && J(ONCE.runsOf([])) === '[]', 'the pairs as runs: a stretch with a hole is two', runs);
    ok(J([9, 10, 12, 13, 14, 15, 20, 21, 22, 2].map((l) => ONCE.firstOf(runs, l))) === J([9, 2, 4, 13, 5, 15, 2, 3, 22, 2]) && ONCE.firstOf([], 7) === 7, 'a line\'s record stands first at …; a line that is told of nowhere is its own first');
    // THE ONE PLACE for every window: the least of its lines in [begin, end), else the first
    const wrong = []; let asked = 0;
    for (const recs of Object.values(ALL)) {
      const later = laterOf(recs), told = ONCE.runsOf([...later].sort((a, b) => a[0] - b[0]).flat()), lines = recs.map((_, i) => i), first = (l) => later.get(l) ?? l;
      for (let begin = 0; begin <= recs.length; begin += 3) for (const end of [begin, begin + 5, begin + 12, recs.length, Infinity]) {
        const place = ONCE.placesFor(told, { begin, end }), alone = ONCE.placesFor(told);
        for (const l of lines) { asked++; const mine = lines.filter((x) => first(x) === first(l)), due = mine.find((x) => x >= begin && x < end) ?? mine[0]; if (place.at(l) !== due || place.own(l) !== (due === l) || place.above(l) !== (due < begin) || alone.at(l) !== mine[0] || !alone.above(l)) wrong.push([begin, end, l, place.at(l), due]); }
      }
    }
    // …AND FOR A LIST THAT LET ITS HEAD GO SINCE, `now` the line it begins at: a record whose place was let go is held no more, though it stands again below
    const lost = []; let held = 0, gone = 0;
    for (const recs of Object.values(ALL)) {
      const later = laterOf(recs), told = ONCE.runsOf([...later].sort((a, b) => a[0] - b[0]).flat()), lines = recs.map((_, i) => i), first = (l) => later.get(l) ?? l, mineOf = lines.map((l) => lines.filter((x) => first(x) === first(l)));
      for (let begin = 0; begin <= recs.length; begin += 3) for (const end of [begin + 12, recs.length]) for (let now = begin; now <= recs.length + 1; now += 4) {
        const place = ONCE.placesFor(told, { begin, end, now });
        for (const l of lines) { const mine = mineOf[l], was = mine.find((x) => x >= begin && x < end) ?? mine[0], due = was >= now ? was : mine[0]; if (due !== was) gone++; if (was >= now && was !== mine[0]) held++; if (place.at(l) !== due || place.own(l) !== (due === l) || place.above(l) !== (due < now)) lost.push([begin, end, now, l, place.at(l), due]); }
      }
    }
    ok(lost.length === 0 && held > 1000 && gone > 1000, `…and for a list that let its head go since: the place its load gave the record where the list has it still (${held} times), else the first line (${gone} times it was another)`, lost.slice(0, 4));
    ok(wrong.length === 0 && asked > 5000, `a record's one place for a window, ${asked} times: the least of its lines the window's list was loaded from, else its first; a second place written after the load is not in that list. With no list: the first, all of them above`, wrong.slice(0, 4));
  }

  console.log('§2 the maker, over every file');
  {
    const bad = [], small = { bytes: 700, ms: 60000, chunk: 512 }; let most = 0, second = 0;
    for (const [name, recs] of Object.entries(ALL)) {
      const fp = write(recs), whole = factOf(FOLDS.create(), fp), bits = factOf(FOLDS.create(), fp, small), due = owedBy(recs);
      most = Math.max(most, bits.pages); second += due.length;
      if (J(pairsOf(whole.runs)) !== J(due) || whole.to !== recs.length || J(bits.runs) !== J(whole.runs) || bits.to !== whole.to) bad.push([name, whole.to, recs.length, pairsOf(whole.runs).slice(0, 4), due.slice(0, 4), bits.to]);
    }
    ok(bad.length === 0 && most > 10 && second > 150, `${Object.keys(ALL).length} files: every second place with its first line (${second} of them), and no line else; the same in up to ${most} pages`, bad.slice(0, 2));
    // AN ID INSIDE A RECORD is no place of that record; and one id met twice in one line is one line
    const A = near('a'), inner = mint({ type: 'tombstone', uuid: uid(), message: { uuid: A[0].uuid, role: 'user' } }), both = mint({ type: 'user', uuid: uid(), message: { role: 'user', content: 'both' } }); both.message.copy = { uuid: both.uuid };
    const nested = factOf(FOLDS.create(), write(file(A, [inner, both], near('b'))));
    ok(J(nested.runs) === '[]' && nested.to === 6, 'an id that stands inside another record, and one that stands twice in its own line: no second place', nested.runs);
    // TWO LINES THAT SHARE TWO IDS, one of them nested: one second place, told once
    const holds = typed('holds another'); holds.message.of = { uuid: uid() }; const shared = factOf(FOLDS.create(), write(file(near('s'), [holds], near('v'), () => again([holds]))));
    ok(J(shared.runs) === J([5, 2, 1]), 'two lines that share two ids: the second is told once', shared.runs);
    // TWO IDS OF ONE HASH: the column finds them together, the lines tell them apart
    // (varied in every digit by a fixed stream, as in scripts/test-slab-results.mjs §2: ids that differ in a few digits alone almost never share a mark)
    let xs = 0x2545f491; const hex = (n) => { let s = ''; while (s.length < n) { xs ^= xs << 13; xs ^= xs >>> 17; xs ^= xs << 5; s += (xs >>> 0).toString(16).padStart(8, '0'); } return s.slice(0, n); };
    const seen = new Map(); let pair = null; for (let i = 0; !pair && i < 400000; i++) { const id = `${hex(8)}-${hex(4)}-4${hex(3)}-8${hex(3)}-${hex(12)}`, h = FOLDS.hash32(id); if (seen.has(h)) pair = [seen.get(h), id]; else seen.set(h, id); }
    const twins = pair ? pair.map((uuid) => mint({ type: 'user', uuid, message: { role: 'user', content: 'the same words' } })) : [], alike = pair && factOf(FOLDS.create(), write(file(near('c'), twins, near('d'), () => again([twins[1]]))));
    ok(!!pair && J(pairsOf(alike.runs)) === J([[6, 3]]), 'two ids of one hash, their words the same: each its own record, and the one written again goes with its own', { pair, runs: alike && alike.runs });
  }

  console.log('§3 it only grows');
  {
    const bad = [], halves = []; let steps = 0;
    for (const name of ['three places', 'rows with no id', 'a copy with other words in it', 'parts of a stretch, out of their order; compacted', 'a message that ends with its call']) {
      const recs = ALL[name], whole = pairsOf(factOf(FOLDS.create(), write(recs)).runs);
      for (const by of [1, 3, 7]) {
        const fp = path.join(DIR, `g${++fN}.jsonl`), store = FOLDS.create(); fs.writeFileSync(fp, '');
        for (let n = 0; n < recs.length; n += by) {
          fs.appendFileSync(fp, recs.slice(n, n + by).map(line).join('')); steps++;
          const to = Math.min(recs.length, n + by), f = factOf(store, fp); if (f.to !== to || J(pairsOf(f.runs)) !== J(whole.filter(([l]) => l < to))) bad.push([name, by, to, f.to, pairsOf(f.runs).slice(-3), whole.filter(([l]) => l < to).slice(-3)]);
        }
        if (store.stats.rebuilt) bad.push([name, by, 'made anew', store.stats.rebuilt]);
      }
      // A LINE HALF WRITTEN is not told of until its newline stands
      const fp = path.join(DIR, `h${++fN}.jsonl`), store = FOLDS.create(), text = recs.map(line).join(''), half = text.length - 20; fs.writeFileSync(fp, text.slice(0, half));
      const f = factOf(store, fp); fs.appendFileSync(fp, text.slice(half)); const g = factOf(store, fp);
      if (f.to !== recs.length - 1 || g.to !== recs.length || J(pairsOf(g.runs)) !== J(whole) || J(pairsOf(f.runs)) !== J(whole.filter(([l]) => l < recs.length - 1))) halves.push([name, f.to, g.to]);
    }
    ok(bad.length === 0 && steps > 200, `${steps} writes of one, three and seven lines: after each the fact is the whole file's, cut there`, bad.slice(0, 3));
    ok(halves.length === 0, 'a line that is still being written is not told of; once its newline stands it is', halves);
    // ANOTHER FILE under the same name: nothing of the old one is told
    const fp = write(FILES['three places']), store = FOLDS.create(), old = factOf(store, fp); fs.writeFileSync(`${fp}.new`, file(near('e'), near('f')).map(line).join('')); fs.renameSync(`${fp}.new`, fp); const now = factOf(store, fp);
    ok(old.runs.length > 0 && J(now.runs) === '[]' && now.to === 4 && J(now.fid) !== J(old.fid), 'a file replaced is told anew, and says that it is another', now);
    // …and THE SAME NUMBER WITH OTHER LINES (one taken out at its head): told anew; whether an older answer still holds is asked of the line it was told to
    const recs = FILES['a stretch copied whole'], less = recs.slice(1), wp = write(recs), was = factOf(store, wp), still = (told) => CX.jsonlGapInfo(wp, null, { always: true, told }).still, mark = { line: was.to, byte: was.byte }, at = [still(mark)];
    fs.appendFileSync(wp, near('more').map(line).join('')); at.push(still(mark), still({ line: 9999, byte: 1 }), still(null)); fs.writeFileSync(wp, less.map(line).join('')); at.push(still(mark)); const anew = factOf(store, wp);
    ok(was.byte === recs.map(line).join('').length && J(at) === J([true, true, false, undefined, false]) && J(pairsOf(anew.runs)) === J(owedBy(less)) && J(anew.fid) === J(was.fid) && anew.to === less.length, 'a file with a line less under its own number is told anew; the line an answer was told to begins where it did while the file only grows, and no longer then', { at, to: anew.to });
  }

  // A PASS THAT IS NOT DONE KEEPS ITS FILE within its minute, though another file is read and the bytes are over the budget: two files read in turn never begin each other anew
  const between = (F) => {
    const A = write(FILES['three places']), B = write(file(near('i'), near('j'))), ask = (s) => F.paged(s, { page: { bytes: 700, ms: 60000, chunk: 512 } }, () => ({ result: s.repeats(A) })).result;
    const begun = (budget) => { const s = F.create({ budget }); for (let n = 0; n < 5000 && !(s.status(A) && s.status(A).rep); n++) if (!ask(s).__foldMore) throw new Error('no page ended among its groups'); return s; }, other = (s) => F.paged(s, {}, () => ({ result: s.index(B) }));
    const free = begun(1e12); other(free); const s = begun(free.bytes() - 1), to = s.status(A).rep.to; other(s); return [to, s.has(A), s.has(B)];
  };
  const kept = between(FOLDS), gone = between(MUT.load('src/transcript-folds.js', anchored(read('src/transcript-folds.js'), ' || (!!s.rep && s.rep.todo !== null);', ';', 'a pass never marked'), 'a-pass-never-marked'));
  ok(J(kept) === J([0, true, true]), 'a look for the second places that is not done holds its file while another is read', kept);
  ok(J(gone) === J([0, false, true]), 'RED (such a look not asked): the file is let go between two pages, and the look begins anew', gone);

  console.log('§4 the bound of a line, and the reader\'s own door');
  {
    const big = typed('x'.repeat(3000)), S = stretch('long'), recs = file(near('g'), [big], S, near('h'), () => again([big, ...S])), fp = write(recs);
    FOLDS._setForTest({ long: 2000 }); let f, p; try { f = factOf(FOLDS.create(), fp); p = factOf(FOLDS.create(), fp, { bytes: 900, ms: 60000, chunk: 512 }); } finally { FOLDS._setForTest({ long: null }); }
    ok(J(pairsOf(f.runs)) === J(owedBy(recs).filter(([l]) => l !== 15)) && J(p.runs) === J(f.runs), 'a line past the bound is judged by nobody, with a page and without: it is no second place, and the stretch behind it is', pairsOf(f.runs).slice(0, 2));
    const door = CX.transcriptFolds(write(FILES['three places']), 'claude', { kind: 'repeats' });
    ok(J(pairsOf(door.runs)) === J(owedBy(FILES['three places'])) && Number.isFinite(door.size) && door.fid.ino != null, 'asked through the reader of the transcripts: the same, with the file\'s numbers', door.fid);
  }

  console.log('§5 red copies');
  {
    const FS = 'src/transcript-folds.js', RO = 'src/read-once.js';
    const maker = (tag, a, b) => MUT.load(FS, anchored(read(FS), a, b, `${tag}: ${FS}`), tag), wrong = (F, names) => names.filter((n) => J(pairsOf(factOf(F.create(), write(ALL[n])).runs)) !== J(owedBy(ALL[n])));
    const byId = MUT.write(RO, anchored(read(RO), 'function sameRecord(a, b) {', 'function sameRecord(a, b) { return true;', `ids-alone: ${RO}`), 'ids-alone-rule', { esm: false });
    ok(wrong(maker('ids-alone', "require('./read-once.js')", `require(${J(byId)})`), ['a copy with other words in it']).length === 1, 'RED (two lines of one id are one record, whatever they say): the other words are passed over');
    const place = maker('rows-by-place', 'const x = there.find((y) => y[1] === t);', 'const x = there[0];');
    ok(wrong(place, ['rows with no id']).length === 1, 'RED (a row with no id goes by where it stands): the one new inside the copy is passed over');
    const grow = (F, by, name = 'three places') => { const recs = ALL[name], fp = path.join(DIR, `r${++fN}.jsonl`), store = F.create(); fs.writeFileSync(fp, ''); let bad = 0; for (let n = 0; n < recs.length; n += by) { fs.appendFileSync(fp, recs.slice(n, n + by).map(line).join('')); if (J(pairsOf(factOf(store, fp).runs)) !== J(owedBy(recs, Math.min(recs.length, n + by)))) bad++; } return bad; };
    const above = maker('new-lines-alone', 'for (let i = 0; i < lo; i++) { const h = c.hash[i]', 'for (let i = 0; i < 0; i++) { const h = c.hash[i]');
    ok(grow(FOLDS, 3) === 0 && grow(above, 3) > 0, 'RED (the new lines judged among themselves): a stretch whose first place was told before is not found');
    const behind = maker('rows-behind', '        if (first >= 0) tell(edge, first, R.to);\n', '');
    ok(grow(FOLDS, 1, 'rows with no id') === 0 && grow(behind, 1, 'rows with no id') > 0, 'RED (a row with no id written after its record was told): it stands twice');
    const whole = (F) => { const recs = ALL['rows with no id'], fp = path.join(DIR, `w${++fN}.jsonl`), text = recs.map(line).join(''), half = text.length - 20; fs.writeFileSync(fp, text.slice(0, half)); return factOf(F.create(), fp).to; };
    ok(whole(FOLDS) === ALL['rows with no id'].length - 1 && whole(maker('half-a-line', 'end = s.tail === 0x0a ? ent.totalLines : ent.totalLines - 1;', 'end = ent.totalLines;')) === ALL['rows with no id'].length, 'RED (the last line, whole or not): a line still being written is told of');
    const late = MUT.load(RO, anchored(read(RO), 'for (let k = 0; k < runs.length && runs[k] < end; k += 3) for (let i = Math.max(0, begin - runs[k]); i < runs[k + 2] && runs[k] + i < end; i++)', 'for (let k = 0; k < runs.length; k += 3) for (let i = Math.max(0, begin - runs[k]); i < runs[k + 2]; i++)', `no-end: ${RO}`), 'no-end');
    ok(ONCE.placesFor([20, 2, 5], { begin: 10, end: 15 }).at(3) === 3 && late.placesFor([20, 2, 5], { begin: 10, end: 15 }).at(3) === 21, 'RED (a list\'s end not asked): a record written again after the load is left out of the page above, and no list shows it');
  }
} catch (e) { ok(false, `the suite ended early: ${e && e.stack}`); }
report();
