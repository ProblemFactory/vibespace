// THE CLOCK-FORWARD READING'S FLIPS (主开发 r13456 / r13461, lane bl-ci) — the written-days class's finder, its reader.
//   node scripts/clock-forward-flips.mjs <the normal run's folder> <a moved run's folder> [<another moved run's folder> …]
// Each folder is a tb run's (RESULTS «<row> <rc> <ms>» a line; logs/<row>.log for each red row, as the kit's fetch brings them). The
// normal reading is the fast tier at the pick's tip; a moved reading is the same tier with every suite's clock moved forward by a
// span (scripts/lib/clock-forward.mjs, by the kit's --clock-forward). A row whose rc differs FLIPS: a row green in the normal
// reading and red when moved is a member of the class (a time it wrote crosses a product comparison with the real clock within the
// span), named with its legs — the moved log's ✗ lines; a row red normally and green when moved is said apart, its legs the normal
// log's ✗ lines. A row in one reading and not in the other is NOT IN BOTH (never read as a flip). Every flip is a row for the
// coordinator: the reader judges nothing, it lists. WHAT A FLIP CANNOT SHOW: a leg gone hollow (its verdict does not move — the
// scene legs of the class's cures are what make one red), a page's clock, another program's clock (the preload's own list).
// A READING MUST SAY IT MOVED (主开发 r13492): a moved folder's closing line (DONE) carries the kit runner's «a clock-forward reading
// of +<n> days», and the normal folder's carries none — else the reader refuses by name: «0 red only when moved» is never a silent
// all-clear over a folder that did not move.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** RESULTS' text → Map row → rc (a number; the last line of a row wins: a row read twice keeps its last reading) */
export function rowsOf(text) {
  const out = new Map();
  for (const line of String(text || '').split('\n')) {
    const m = /^(\S+)\s+(-?\d+)\s+\d+\s*$/.exec(line.trim());
    if (m) out.set(m[1], Number(m[2]));
  }
  return out;
}
/** a red row's log → its ✗ lines (each cut to 300 characters, at most 12, then how many more) */
export function legsOf(text) {
  const legs = String(text || '').split('\n').map((l) => l.trim()).filter((l) => l.startsWith('✗ ')).map((l) => (l.length > 300 ? l.slice(0, 299) + '…' : l));
  return legs.length > 12 ? [...legs.slice(0, 12), `… and ${legs.length - 12} ✗ lines more`] : legs;
}
/** the flips between a normal reading and a moved one (each a Map row → rc) — PURE; `legs(which, row)` reads a row's ✗ lines */
export function flipsOf(normal, moved, legs = () => []) {
  const out = { red: [], green: [], onlyNormal: [], onlyMoved: [], read: 0 };
  for (const [row, rc] of normal) {
    if (!moved.has(row)) { out.onlyNormal.push(row); continue; }
    out.read++;
    const m = moved.get(row);
    if (rc === 0 && m !== 0) out.red.push({ row, rc: m, legs: legs('moved', row) });
    else if (rc !== 0 && m === 0) out.green.push({ row, rc, legs: legs('normal', row) });
  }
  for (const row of moved.keys()) if (!normal.has(row)) out.onlyMoved.push(row);
  for (const k of ['red', 'green']) out[k].sort((a, b) => a.row.localeCompare(b.row));
  out.onlyNormal.sort(); out.onlyMoved.sort();
  return out;
}
/** the flips as lines: the members first, each with its legs */
export function flipLines(f, label) {
  const lines = [`[clock-forward] ${label}: ${f.read} rows read in both — ${f.red.length} RED only when moved (members of the class), ${f.green.length} green only when moved`];
  for (const x of f.red) { lines.push(`  RED when moved: ${x.row} (rc ${x.rc})`); for (const l of x.legs.length ? x.legs : ['(its log holds no ✗ line: read the row\'s log)']) lines.push(`      ${l}`); }
  for (const x of f.green) { lines.push(`  green only when moved: ${x.row} (red normally, rc ${x.rc})`); for (const l of x.legs) lines.push(`      ${l}`); }
  if (f.onlyNormal.length) lines.push(`  NOT IN BOTH — read normally only: ${f.onlyNormal.join(', ')}`);
  if (f.onlyMoved.length) lines.push(`  NOT IN BOTH — read moved only: ${f.onlyMoved.join(', ')}`);
  return lines;
}
/** a closing line's span: «a clock-forward reading of +<n> days» → n (days), or null */
export function spanOf(done) { const m = /a clock-forward reading of \+(\d+(?:\.\d+)?) days/.exec(String(done || '')); return m ? Number(m[1]) : null; }   // stale-pins: kept — the kit runner's closing words (testbox runner.mjs), never ci.mjs's
/** what refuses a reading (r13492): a normal folder that moved a clock, a moved folder that says no span — [] when none */
export function readingProblems(normalDone, moved) {
  const out = [];
  if (spanOf(normalDone) !== null) out.push(`the NORMAL reading's closing line says it moved a clock (+${spanOf(normalDone)} days) — no normal reading to read against`);
  for (const [name, done] of moved) if (spanOf(done) === null) out.push(`${name}: its closing line says no clock-forward reading — not a moved reading (refused: never a silent all-clear)`);
  return out;
}
/** one run's folder → { rows, legs(row), done } */
export function runOf(dir) {
  const text = fs.readFileSync(path.join(dir, 'RESULTS'), 'utf8');
  const legs = (row) => { try { return legsOf(fs.readFileSync(path.join(dir, 'logs', row + '.log'), 'utf8')); } catch { return []; } };
  let done = ''; try { done = fs.readFileSync(path.join(dir, 'DONE'), 'utf8'); } catch { }
  return { rows: rowsOf(text), legs, done };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [normalDir, ...movedDirs] = process.argv.slice(2);
  if (!normalDir || !movedDirs.length) {
    console.error('usage: node scripts/clock-forward-flips.mjs <the normal run\'s folder> <a moved run\'s folder> [<another moved run\'s folder> …]');
    process.exit(2);
  }
  const normal = runOf(normalDir), movedRuns = movedDirs.map((d) => [d, runOf(d)]);
  const problems = readingProblems(normal.done, movedRuns.map(([d, r]) => [path.basename(d), r.done]));
  if (problems.length) { for (const p of problems) console.error(`[clock-forward] REFUSED — ${p}`); process.exit(2); }
  let members = 0;
  for (const [dir, moved] of movedRuns) {
    const f = flipsOf(normal.rows, moved.rows, (which, row) => (which === 'moved' ? moved : normal).legs(row));
    members += f.red.length;
    for (const l of flipLines(f, `${path.basename(dir)} (+${spanOf(moved.done)} days) against ${path.basename(normalDir)}`)) console.log(l);
  }
  process.exit(members ? 1 : 0);
}
