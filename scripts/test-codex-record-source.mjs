#!/usr/bin/env node
// test-codex-record-source.mjs — FAST (in-process over scratch files; no program, no hub): THE FILES OF A CODEX CONVERSATION AS ONE STREAM, FOR ITS RECORD (src/codex-record-source.js, src/codex-merge.js `mergeWalk`; row B-333c).
// What is right is what a window reads of the same files today: `CodexSessionMessages.raw()` with no running window's lines beside them. Every leg holds the stream against it, record for record, and whose file each one is from.
//   ① the real program's files (scripts/fixtures): one file, one taken back three times, its fork, one whose first turn was taken back, helpers with their parent's lines, a file with unknown lines; and made-up ones: an older program's with no ids, a superseded file that is repeated, a clock that was set back
//   ② stretches of any size give the same list, and each place stands behind the end of a turn
//   ③ GONE ON WITH from each place of each, as more is written and as the history is left for a later file: what comes is what the whole list has behind it
//   ④ a place that holds no more is refused by name
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk, textOf, nameOf, idOf } from './lib/codex-talk.mjs';
import { codexWorlds } from './lib/codex-worlds.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, HOME = scratchDir('codex-record-source');
process.env.HOME = HOME; delete process.env.CODEX_HOME;   // BEFORE the product loads: its sessions are this scratch HOME's
const { S, F, store, today, filesOf, some, one, WORLDS, A1, A2, A3, A4 } = codexWorlds({ REPO, HOME, require }), at = (f) => path.join(REPO, f), G = require(at('src/codex-merge.js')), SOURCE = 'src/codex-record-source.js', NOW = require(at(SOURCE));
ok(S.CODEX_SESSIONS_DIR.startsWith(HOME), 'the sessions it reads are the scratch HOME\'s', S.CODEX_SESSIONS_DIR);
const MC = mutantCopies('codex-record-source', REPO), copy = (from, to, tag) => MC.load(SOURCE, anchored(fs.readFileSync(at(SOURCE), 'utf8'), from, to, tag), tag);

const told = (recs) => recs.map((r) => `${G.recordThreadOf(r) || ''} ${J(r)}`);
/** the stream → { all, places: [{ behind: how many records stand in front of it, place }], sizes } */
function stream(files, { M = NOW, ...o } = {}) {
  const src = M.open(files), all = [], places = [], sizes = []; try { for (const s of M.read(src.files, o)) { s.records.forEach((r, i) => { if (s.places.has(r)) places.push({ behind: all.length + i + 1, place: JSON.parse(J(s.places.get(r))) }); }); all.push(...s.records); sizes.push(s.records.length); } } finally { src.close(); }
  return { all, places, sizes };
}
const parted = (a, b) => { const x = told(a), y = told(b), i = y.findIndex((r, k) => r !== x[k]); return x.length === y.length && i < 0 ? null : { at: i < 0 ? y.length : i, of: [x.length, y.length], got: (x[i < 0 ? y.length : i] || '').slice(0, 260), want: (y[i] || '').slice(0, 260) }; };

console.log('① WHAT A WINDOW READS OF THEM');
const kept = new Map();
for (const [word, files, ids] of WORLDS) {
  await store(files); const got = []; for (const [id, more] of ids) { const fs1 = await filesOf(id, more), s = stream(fs1); got.push({ id, more, files: fs1, want: today(id, more), ...s }); } kept.set(word, got);
  const no = got.map((g) => parted(g.all, g.want)).find(Boolean); ok(!no && got.every((g) => g.want.length > 1), `${word}: the same records in the same order, each from the same file (${got.map((g) => `${g.want.length} of ${g.files.length} file${g.files.length > 1 ? 's' : ''}`).join(', ')})`, no || '');
}
{
  const wrong = async (M, ...words) => { const out = []; for (const w of words) for (const g of kept.get(w)) { await store(WORLDS.find((x) => x[0] === w)[1]); out.push(!parted(stream(g.files, { M }).all, g.want)); } return out; }, W = WORLDS.map((w) => w[0]);
  const Lines = copy('return sorted ? at : at.sort((a, b) => ts[a] - ts[b] || a - b);', 'return at;', 'as-the-lines-stand'), Twice = copy('for (const r of turn) walk.take(r);', 'for (const r of turn) walk.merged.push(r);', 'each-line-as-it-is'), Turn = copy('add: (fp) => its.add(of(fp))', 'add: () => {}', 'forgets-what-it-met');
  const Whole = MC.load(SOURCE, [['it.end = i < files.length - 1 ? Math.min(now.size, cutAt(fd, now.size, f)) : now.size;', 'it.end = now.size;'], ['Number.isInteger(f.untilOrdinal) && ', 'false && ']].reduce((text, [a, b]) => anchored(text, a, b, 'never-left'), fs.readFileSync(at(SOURCE), 'utf8')), 'never-left');
  const red = { lines: await wrong(Lines, W[5], W[12]), twice: await wrong(Twice, W[0], W[8], W[11]), met: await wrong(Turn, W[9]), whole: await wrong(Whole, W[1], W[2]) };
  ok(red.lines.includes(false) && red.lines[red.lines.length - 1] === false && !red.twice.some(Boolean) && !red.met.some(Boolean) && !red.whole.some(Boolean), 'RED: read as the lines stand, without the merge\'s walk, without what it met, or past where a file was left', red);
}

console.log('② STRETCHES OF ANY SIZE, AND THE PLACES');
await store({}); const held = async (word, fn) => { await store(WORLDS.find((w) => w[0] === word)[1]); return kept.get(word).map(fn); };
{
  const rows = []; for (const [word] of WORLDS) rows.push(...await held(word, (g) => { const s = stream(g.files, { most: 1 }); return { word, no: parted(s.all, g.want), n: s.sizes.length, places: s.places, want: g.want }; }));
  ok(rows.every((r) => !r.no), 'a turn at a time: the same list', rows.filter((r) => r.no).map((r) => [r.word, r.no]));
  const long = rows.find((r) => r.word === WORLDS[8][0]); ok(long.n >= 40 && long.places.length === 40, `…of the long one in ${long.n} stretches, with a place behind each of its 40 turns`, [long.n, long.places.length]);
  ok(rows.filter((r) => r.word !== WORLDS[11][0]).every((r) => r.places.every((p) => NOW.endsTurn(r.want[p.behind - 1]) || (r.want[p.behind] || {}).type === 'turn_context')), 'each place stands behind the word that a turn is over, or in front of the next one');
  const old = rows.find((r) => r.word === WORLDS[9][0]); ok(old.places.length >= 23 && !old.want.some((r) => r.payload.type === 'task_complete'), `an older program did not write that word: ${old.places.length} places of its 24 turns`, old.places.length);
  const twice = await held(WORLDS[11][0], (g) => { const src = NOW.open(g.files); try { return [...NOW.read(src.files, { most: 1 })].map((s) => [s.places.size, s.void]); } finally { src.close(); } }); ok(twice[0].some((x) => x[1]) && !twice[0][0][1] && twice[0].slice(-3).every((x) => x[0] === 1 && !x[1]), 'where a turn is told again it is said that no place in front of it is one', twice[0]);
}

console.log('③ GONE ON WITH FROM EACH PLACE');
{
  const no = [], n = {}; for (const [word] of WORLDS) await held(word, (g) => { for (const p of g.places) { const s = stream(g.files, { from: p.place }); n[word] = (n[word] || 0) + 1; const bad = parted(s.all, g.want.slice(p.behind)); if (bad && !(s.all.length === 0 && p.behind === g.want.length)) no.push([word, p.behind, bad]); } });
  ok(!no.length && Object.values(n).reduce((a, b) => a + b, 0) > 80, `from each of ${Object.values(n).reduce((a, b) => a + b, 0)} places comes what the whole list has behind it`, no.slice(0, 3));
  const cold = async (M, word) => { const out = await held(word, (g) => g.places.filter((p) => { const s = stream(g.files, { M, from: p.place }); return !!parted(s.all, g.want.slice(p.behind)) && p.behind < g.want.length; }).length); return out.reduce((a, b) => a + b, 0); };
  const Blind = copy('if (p === led) { settle();', 'if (p === led) { turn = []; settle();', 'not-led-up'), unled = await cold(Blind, WORLDS[8][0]); ok(unled > 0, `RED: not led up to the place by the turn in front of it: ${unled} of them part (the settings that a turn begins with are told once)`, unled);
}
{
  // the same file as it grows, and the history left for a later file: a place of an earlier reading holds, or is refused by name
  const C1 = F.codexThreadIdOf(A1), steps = [[A1], [A1, A2], [A1, A2, A3], [A1, A2, A3, A4]], grown = async (M) => { const had = [], bad = []; let good = 0, refused = 0; for (const ns of steps) {
    await store(some(...ns)); const files = await filesOf(C1), want = today(C1);
    for (const p of had) { try { const s = stream(files, { M, from: p.place }), i = want.length - s.all.length; if (i < 0 || parted([...want.slice(0, i), ...s.all], want) || J(want.slice(0, i)) !== J(p.front)) bad.push([ns.length, p.place, parted([...want.slice(0, i), ...s.all], want), parted(want.slice(0, i), p.front)]); else good++; } catch (e) { if (e.code !== 'ENOPLACE') throw e; refused++; } }
    const now = stream(files, { M }); for (const p of now.places) had.push({ place: p.place, front: now.all.slice(0, p.behind) });
  } return { good, refused, bad }; };
  const { good, refused, bad } = await grown(NOW), headless = await grown(copy("seen.add(recordFingerprint({ type: 'session_meta', payload: { id } }))", '0', 'each-head-anew'));
  ok(headless.bad.length > 0, 'RED: the head of a later file told once more', headless.bad.length);
  ok(!bad.length && good >= 4 && refused >= 2, `taken back three times: ${good} places of earlier readings still hold, ${refused} are refused by name`, bad.slice(0, 3));
}
{
  const any = async (M, word, o = {}) => (await held(word, (g) => stream(g.files, { M, ...o }).places.some((p) => { try { return !!parted(stream(g.files, { M, from: p.place }).all, g.want.slice(p.behind)) && p.behind < g.want.length; } catch (e) { return e.code; } }))).some(Boolean);
  const Any = copy('if (last !== n - 1) return;', '', 'a-place-anywhere'), Void = copy('places.clear(); gone = true;', '', 'told-again-unsaid'), Near = copy('while (froms.length > 1 && froms[1].n <= began) froms.shift();', 'froms = froms.slice(-1);', 'led-from-the-last-place');
  const red = [await any(Any, WORLDS[12][0]), await any(Void, WORLDS[11][0]), await any(Near, WORLDS[13][0])], now = [await any(NOW, WORLDS[12][0]), await any(NOW, WORLDS[11][0]), await any(NOW, WORLDS[13][0])];
  ok(red.every(Boolean) && !now.some(Boolean), 'RED: a place where lines in front of it were not read yet; a place in front of turns that are told again; led up to a place from the one before it, though the turn that runs is older than that', { red, now });
}

console.log('④ A PLACE THAT HOLDS NO MORE');
{
  const id = idOf(6), T = talk({ id, turns: 6 }), name = nameOf(id), set = async (recs) => { await store(one(id, textOf(recs))); return filesOf(id); }, code = (files, o) => { try { return stream(files, o).all.length; } catch (e) { return e.code || e.message; } };
  const files = await set(T), { places } = stream(files), last = places[places.length - 2].place, late = { ...T[T.length - 1], timestamp: new Date(last.ts - 1).toISOString(), ordinal: T.length };
  const got = [code(files, { from: last }), code(files, { from: { ...last, name: idOf(7) } }), code(files, { from: { ...last, above: ['another:12'] } }), code(files, { from: { ...last, start: 1e9 } }), code(await set([...T, late]), { from: last })];
  ok(got[0] > 5 && J(got.slice(1)) === J(['ENOPLACE', 'ENOPLACE', 'ENOPLACE', 'EEARLIER']), `another file, other files in front of it, behind the end; and a line behind it that is older (${name.length > 9 ? got.slice(1).join(', ') : ''})`, got);
}
report();
