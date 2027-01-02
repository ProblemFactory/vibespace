#!/usr/bin/env node
// test-codex-record-chance.mjs — FAST (in-process, node:sqlite over scratch files; no program, no hub): THE RECORD OF A CODEX CONVERSATION THAT NOBODY THOUGHT OF (src/codex-record.js, src/codex-record-source.js, src/record-maker.js, src/record-state.js; row B-333c).
// Conversations drawn by a seed: turns whose lines come late, twice or not at all, a clock that goes back, turns taken back by an older Codex's count and by a file of their own, branches of them, the last turns told again, a line that is broken. What is right is what a window draws of the same files today.
//   ① one record goes on as its file grows, cut at any byte; another is made at once, a third a turn at a time: the same rows, and today's
//   ② the file that a branch goes on from is cut, or goes: that record again
//   ③ a branch's record says which of its cards are its own: none that its parent's files make, and every word that was said in the branch
//   ④ what a tool was handed and what it gave back, each long or short by chance: the cards that the record has a part of, read again of the files, are today's, one at a time and a page at a time
//   RED: each rule of the source that these conversations were the first to need, taken out, is met by a seed
// `node scripts/test-codex-record-chance.mjs 1-400`: other seeds than its own, and each that is wrong in a line of its own.
import { scratchDir, anchored } from './scratch.mjs';
import './lib/gone-when-killed.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk, textOf, nameOf, idOf } from './lib/codex-talk.mjs';
import { codexWorlds, codexRecords, stretched } from './lib/codex-worlds.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, HOME = scratchDir('codex-record-chance');
process.env.HOME = HOME; delete process.env.CODEX_HOME;   // BEFORE the product loads: its sessions are this scratch HOME's
const { S, store, today } = codexWorlds({ REPO, HOME, require }), { DatabaseSync } = require('node:sqlite'), MC = mutantCopies('codex-record-chance', REPO), open = (f) => { const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = OFF'); return db; }, { over, whole, record, parted, readAgain } = codexRecords({ REPO, HOME, require, MC, open }), COPY = require(path.join(REPO, 'src/record-copy.js')), N = require(path.join(REPO, 'src/normalizers.js'));
const dice = (seed) => { let x = seed >>> 0; return (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 4294967296) * n); }; };
const later = (r, ms) => ({ ...r, timestamp: new Date(Date.parse(r.timestamp) + ms).toISOString() });

/** where the turns of a file begin */
const begun = (recs) => { const word = recs.some((r) => r.payload.type === 'task_started') ? (r) => r.payload.type === 'task_started' : (r) => r.type === 'turn_context'; return recs.flatMap((r, i) => (i && word(r) ? [i] : [])); };
/** a file's records, with up to four faults in them; the first line stays what it is. `alone`: no other file is read with it. (Where there is one, a window merges the files one after the other, and lines that are an hour off come out otherwise than in one walk: a clock goes back by seconds there) */
function bent(recs, d, alone = true) {
  const out = recs.slice(), at = () => 1 + d(out.length - 1);
  for (let k = d(5); k > 0; k--) switch (d(6)) {
    case 0: { const [r] = out.splice(at(), 1); out.splice(Math.min(out.length, at()), 0, r); break; }   // anywhere else
    case 1: { const i = at(), [r] = out.splice(i, 1); if (d(2)) out.splice(Math.min(out.length, i + 1 + d(15)), 0, r); break; }   // a little later, or nowhere
    case 2: { const i = at(), next = begun(out).filter((k) => k > i)[1] || out.length; out.splice(Math.min(next, i + 1 + d(20)), 0, d(2) ? out[i] : later(out[i], 1 + d(100))); break; }   // a second time, in its turn or the next one
    case 3: { const i = at(), n = 1 + d(40), ms = -1000 * (1 + d(alone ? 3600 : 3)); for (let j = i; j < Math.min(out.length, i + n); j++) out[j] = later(out[j], ms); break; }
    case 4: { const i = at(); out.splice(i, 0, { ...later(out[i - 1], 1), type: 'event_msg', payload: { type: 'thread_rolled_back', num_turns: 1 + d(4) } }); break; }
    default: { const its = begun(out).slice(-4); if (!its.length) break; const n = out.length - its[d(its.length)]; out.push(...out.slice(-n).map((r, j) => ({ ...r, timestamp: new Date(Date.parse(out[out.length - 1].timestamp) + 60_000 + j).toISOString() }))); }
  }
  return out;
}
/** a conversation and the files it is made of: { who, more, mine: the name of the one that is written now, files: name → text, above: the names of the others that it reads, the newest last } */
function chance(seed, long = null) {
  const d = dice(seed), P = idOf(200 + 2 * seed), Q = idOf(201 + 2 * seed), ids = d(4) > 0, tasks = ids || !d(2), branches = d(3), forks = d(3) > 0, alone = !branches && !forks, all = []; let next = 1, hour = 10;
  const numbered = (recs, from) => recs.map((r, i) => ({ ...r, ordinal: from + i })), turns = (id, n, o = {}) => { const r = talk({ id, from: next, turns: n, calls: d(5), ids, tasks, orphans: !d(4), scripts: !d(3), searches: d(3) > 0, ...o }); next += n; return long ? stretched(r, long) : r; };
  /** one more file: `of`: the one that it goes on from, or none */
  const begins = (conv, of = null, recs = null) => {
    const i = of ? 1 + d(of.recs.length - 1) : 0, base = of ? { file: of.id, ordinal: of.recs[i].ordinal, byte: Buffer.byteLength(textOf(of.recs.slice(0, i))) } : null, own = all.some((f) => f.conv === conv) ? idOf(200 + 2 * seed, 0x900 + all.length) : '';
    const its = recs || bent(turns(conv, 1 + d(all.length ? 5 : 14), { ...(base ? { base } : {}), ...(conv === Q && base ? { meta: { forked_from_id: P, forked_from_ordinal_exclusive: base.ordinal } } : {}) }), d, alone);
    const f = { conv, id: own || conv, name: nameOf(conv, own, `2027-01-02T${hour++}-00-00`), recs: numbered(its, base ? base.ordinal : 0) }; all.push(f); return f;
  };
  begins(P); const of = (conv) => all.filter((f) => f.conv === conv), one = (l) => l[d(l.length)];
  for (let k = branches; k > 0; k--) begins(P, one(of(P)));
  let more = {};
  if (forks) {
    if (d(3)) begins(Q, one(of(P)));
    else { const from = of(P).at(-1), at = Date.parse(from.recs.at(-1).timestamp) + 60_000, ends = [...begun(from.recs), from.recs.length], again = from.recs.slice(1, ends[d(ends.length)]).map((r, i) => ({ ...r, timestamp: new Date(at + 1 + i).toISOString() })); more = { forkedFrom: [P] }; const [head, ...rest] = turns(Q, 1 + d(4)); begins(Q, null, [{ ...head, timestamp: new Date(at).toISOString() }, ...again, ...bent(rest, d, false)]); }   // an older one: it says its parent's turns again
    if (!d(3)) begins(Q, one(of(Q)));
  }
  const mine = all.at(-1), files = Object.fromEntries(all.map((f) => [f.name, textOf(f.recs)])); if (!d(5)) { const i = files[mine.name].indexOf('\n', d(files[mine.name].length)) + 1; if (i) files[mine.name] = `${files[mine.name].slice(0, i)}{"timestamp":"2027-01-02T09:\n\n${files[mine.name].slice(i)}`; }
  return { d, who: mine.conv, parent: forks && !more.forkedFrom ? P : null, more, mine: mine.name, files, above: all.filter((f) => f !== mine).map((f) => f.name) };
}
/** one making of the files as they stand, held against today's reading → null, or where they part. Where a file is missing in front, a window gives the line that says so the time of its reading. `gone`: one that an older wrapper names is gone: there is no record, and a window reads on its own road */
async function holds(w, { who, more }, files, C, gone = false) {
  await store(files); const r = await S.codexRecordFiles(who, more.forkedFrom || []); if (r.no) return gone && r.no === 'no-file' ? null : { no: r.no };
  await w.make(r.files, { gap: r.gap || null, ...(C ? { C } : {}) }); const want = whole(today(who, more), who); if (w.last.no) return want.length ? { no: w.last.no, want: want.length } : null;
  const rows = w.rows(); if (r.gap && want.length && rows.length) want[0] = { ...want[0], name: rows[0].name, ts: rows[0].ts, rev: rows[0].rev }; return parted(rows, want);
}
/** a branch's record, as it was made of all its files: [the parent's cards among its own, the branch's words that are not] */
async function whoseCards(X, C) {
  const w = record(X.who); await store(X.files); const r = await S.codexRecordFiles(X.who, []); if (r.no || !r.files.some((f) => f.threadId !== X.who)) return null; await w.make(r.files, { gap: r.gap || null, ...(C ? { C } : {}) }); if (w.last.no) return null;
  const times = (mine) => new Set(Object.entries(X.files).filter(([f]) => f.includes(X.who) === mine).flatMap(([, t]) => [...t.matchAll(/"timestamp":"([^"]+)"/g)].map((m) => Date.parse(m[1])))), its = times(true), theirs = times(false), spans = w.ask((db) => COPY.against(db, {}).own) || [[1, Infinity]], own = (c) => spans.some(([a, b]) => c.ord >= a && c.ord <= b), rows = w.rows();   // (when a card was said tells whose file it stands in)
  const a = rows.filter((c) => own(c) && theirs.has(c.ts) && !its.has(c.ts)), b = rows.filter((c) => !own(c) && its.has(c.ts) && !theirs.has(c.ts)); n3.branches++; return a.length || b.length ? { taken: a.map((c) => [c.ord, c.role, c.body.slice(0, 80)]), missed: b.map((c) => [c.ord, c.role, c.body.slice(0, 80)]) } : null;
}
const n3 = { branches: 0 };
/** (cut right in front of its end, a line is whole for a window and none yet for the record) */
const cutTo = (text, to) => (text[to] === '\n' ? to + 1 : to);
/** a seed → what parted, or null */
async function runs(seed, C, n = { makings: 0, on: 0, cut: 0, cards: 0 }) {
  const X = chance(seed), { d, who, mine, files } = X, text = files[mine], first = text.indexOf('\n') + 1, w = record(who), off = (when, x) => (x ? { seed, when, how: w.last && w.last.how, ...x } : null), cuts = Array.from({ length: 2 + d(5) }, () => first + d(text.length - first)).map((to) => cutTo(text, to)).sort((a, b) => a - b);
  for (const to of [...cuts, text.length]) { const x = await holds(w, X, { ...files, [mine]: text.slice(0, to) }, C); n.makings++; if (w.last && w.last.how === 'on') n.on++; if (x) return off(`grown to ${to} of ${text.length}`, x); }
  n.cards += w.last.cards || 0; for (const [word, how] of [['at once', {}], ['a turn at a time', { most: 1 }]]) { const x = await holds(record(who, how), X, files, C); if (x) return off(word, x); }
  if (X.parent && who !== X.parent) { const x = await whoseCards(X, C); if (x) return off('whose cards', x); }
  const its = (await S.codexRecordFiles(who, X.more.forkedFrom || [])).files.map((f) => path.basename(f.fp)), up = X.above.filter((f) => its.includes(f)); if (!up.length || C) return null;
  const name = up[d(up.length)], { [name]: old, ...rest } = files, now = d(2) ? { ...rest, [name]: old.slice(0, cutTo(old, d(old.length))) } : rest; n.cut++; for (const [word, r] of [['its parent\'s file is cut, or gone', w], ['the same, made at once', record(who)]]) { const x = await holds(r, X, now, C, true); if (x) return off(word, x); } return null;
}

const [from, to] = (process.argv[2] || '1-40').split('-').map(Number), n = { makings: 0, on: 0, cut: 0, cards: 0 }, bad = [];
for (let seed = from; seed <= to && bad.length < 20; seed++) { let x; try { x = await runs(seed, null, n); } catch (e) { x = { seed, threw: String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ') }; } if (x) bad.push(x); }
if (process.argv[2]) for (const x of bad) console.log(`  · ${J(x)}`);
ok(!bad.length && n.on > (to - from) && n.cut > (to - from) / 5, `seeds ${from} to ${to}: ${n.makings} makings of files that grow, ${n.on} of them gone on with, and ${n.cut} whose file in front was cut or went, ${n.cards} cards: today's, each of them`, { bad, n });
/** …with a place behind nearly each turn, and not one in 256 KB, for these are short · a seed → the cards that were read again and came otherwise, or null */
const NEAR = over('src/record-maker.js', 'const APART = 256 * 1024;', 'const APART = 1024;', 'places near each other');
async function again(seed, CW, n) {
  const e = dice(seed * 31 + 7), X = chance(seed, () => [0, 0, 400, 1500, 3000, 12000][e(6)]); await store(X.files); const r = await S.codexRecordFiles(X.who, X.more.forkedFrom || []); if (r.no) return null;
  const list = N.createMessageManager('codex', 'v', { threadId: X.who }); list.convertHistory(today(X.who, X.more)); const off = [];
  for (const how of [{}, { most: 1 }]) { const w = record(X.who, how); await w.make(r.files, { gap: r.gap || null, C: NEAR }); if (w.last.no) continue; for (const size of how.most ? [1, 7] : [50]) { const x = await readAgain(w, { files: r.files, conv: X.who, list: list.messages, n: size, ...(CW ? { CW } : {}) }); n.cut += x.cut; off.push(...x.off.slice(0, 3)); } }
  return off.length ? { seed, off: off.slice(0, 3) } : null;
}
{
  const m = { cut: 0 }, wrong = [], last = process.argv[2] ? to : 12; for (let seed = from; seed <= last && wrong.length < 20; seed++) { let x; try { x = await again(seed, null, m); } catch (e) { x = { seed, threw: String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ') }; } if (x) wrong.push(x); }
  if (process.argv[2]) for (const x of wrong) console.log(`  · ${J(x)}`);
  ok(!wrong.length && m.cut > 10 * (last - from), `…and what was handed and given back in seeds ${from} to ${last} is long or short by chance: ${m.cut} cards read again, each of them today's`, wrong.slice(0, 4));
  if (!process.argv[2]) { const OLD = MC.load('src/card-whole.js', anchored(fs.readFileSync(path.join(REPO, 'src/card-whole.js'), 'utf8'), ' && FORM.sideOf(k.body) === want.kept', '', 'by what it was cut of alone'), 'by what it was cut of alone'); const met = await again(35, OLD, { cut: 0 }), its = await again(35, null, { cut: 0 }); ok(!!met && met.off.every(([, why]) => why === 'another one') && !its, 'RED (known by what it was cut of alone): seed 35 meets it, a card that still runs', { met, its }); const far = await again(510, null, { cut: 0 }); ok(!far, 'seed 510: an answer that looks otherwise from the place in front of it, for its call stands farther up, is read from the beginning', far); }
}
// each of these rules, taken out: the seed that meets it
const SRC = 'src/codex-record-source.js';
if (!process.argv[2]) for (const [tag, seed, rel, a, b] of [
  ['each card of a branch\'s record is its own', 90, 'src/record-maker.js', 'if (others) theirs.add(card);', ''],
  ['one walk less than a window makes', 25, SRC, 'Array.from({ length: files.length + 1 }', 'Array.from({ length: files.length }'],
  ['the number of a card that went keeps its key', 93, 'src/codex-message-manager.js', ' this._freeId(card.id);', ''],
  ['a turn told again behind the place is not seen', 132, SRC, 'if (rows.turns.some(([k, id]) => k >= led && told.has(id)))', 'if (false)'],
  ['a place behind a turn that is told again', 336, SRC, '!again && ', ''],
  ['what a record speaks of is not asked for', 1114, 'src/record-state.js', 'return [...new Set(R.speaksOf(rec).filter(', 'return [...new Set([].filter('],
  ['a place in a turn that began in another file', 1348, SRC, '(!met.size || rows.file[began] === i)', 'true'],
  ['the turns of a program that does not write when one begins', 2190, SRC, ', ...(tasks ? {} : { turns: [...new Set([...told, ...met])].slice(-TURNS) })', '']]) {
  const met = await runs(seed, over(rel, a, b, tag.replace(/\W+/g, '-'))).catch((e) => ({ seed, threw: String(e && e.message) })), own = await runs(seed); ok(!!met && !met.threw && !own, `RED (${tag}): seed ${seed} meets it`, { met, own });
}
report();
