#!/usr/bin/env node
// test-clause-c — CLAUSE C: ci.mjs's own SUITES and EXCLUDED literals are no input of the walk (主开发 r14928 round 394, r14971 R4 / R5,
// r14987: the unit is clause C alone; lane bl-ci, 2026-12-21). In-process. Behind the switch VS_CI_CLAUSE_C (OFF): on, fileExpansion
// leaves out the literals inside ci.mjs's two tables — their spans the tables' OWN ARRAY NODES in the parse (tableSpansOf), none when
// either is not found exactly once — so a suite that reads ci.mjs is not walked into every file a row names. Off is the release's walk.
//   §0 THE SWITCH DOES NOT LEAK (R5): ci.mjs reads it once at its load and removes it from the environment.
//   §1 PLANTED TABLES: each table's own array node, a table that ends «] ;» ending there and the code after it outside; not found
//      exactly (missing, not an array literal, a text that does not parse): NO span. THE RED COPY: round 394's text form (from the head
//      to the first «\n];») over the same copy runs past its table and drops the real literal after it.
//   §2 THE REAL ci.mjs: both tables found; ON is OFF less exactly the literals inside the two spans, op for op in order; OFF takes every
//      literal the walk's reader sees (the release's walk).
//   §3 ROUND 394's TWO MUSTS, the switch ON: a change in affected-model.mjs lists test-ci-heavy-queue-window; one in
//      lib/keeper-record-ends.mjs lists test-browser-login-reds.
// Files are named without their scripts/ folder (B-1279): a quoted scripts/ path here would be an edge of this suite.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = (rel) => `scripts/${rel}`;
delete process.env.VS_CI_CLAUSE_C;
const OFF = await import('./ci.mjs');
process.env.VS_CI_CLAUSE_C = '1';   // THE SWITCH, this process only — before the second instance loads
const ON = await import('./ci.mjs?clause-c-on');
let pass = 0, fail = 0;
const ok = (c, msg, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : '')); } };

console.log('§0 THE SWITCH DOES NOT LEAK (R5)');
ok(!('VS_CI_CLAUSE_C' in process.env), 'ci.mjs read the switch and removed it from this process\'s environment: no child it starts inherits it');

console.log('§1 PLANTED TABLES');
const ROW = "  { name: 'test-a', reads: ['scripts/zz-row.mjs'] },\n";
const AFTER = "const code = 'scripts/zz-after.mjs';\n";
const planted = `export const SUITES = [\n${ROW}];\nexport const EXCLUDED = [\n  { name: 'test-b' },\n] ;\n${AFTER}const later = [\n  1,\n];\n`;
const inAny = (spans, text, lit) => spans.some(([a, b]) => text.indexOf(lit) >= a && text.indexOf(lit) < b);
const sp = ON.tableSpansOf(planted);
ok(sp.length === 2 && inAny(sp, planted, "'scripts/zz-row.mjs'") && !inAny(sp, planted, "'scripts/zz-after.mjs'"), 'both tables are their own array nodes: a row\'s literal inside, the code after a table that ends «] ;» outside', sp);
// round 394's text form, quoted from the never-lined probe: from each head to the first «\n];» after it
const textForm = (text) => ['export const SUITES = [', 'export const EXCLUDED = ['].flatMap((h) => { const a = text.indexOf(h), b = a < 0 ? -1 : text.indexOf('\n];', a); return a >= 0 && b > a ? [[a, b]] : []; });
ok(inAny(textForm(planted), planted, "'scripts/zz-after.mjs'"), 'THE RED COPY: the text form over the same copy runs past EXCLUDED and drops the real literal after it (the leg above can fail)');
ok(ON.tableSpansOf(planted.replace('export const EXCLUDED', 'export const LEFT_OUT')).length === 0, 'EXCLUDED not found: NO span at all');
ok(ON.tableSpansOf("export const SUITES = Object.freeze([\n  { name: 'test-a' },\n]);\nexport const EXCLUDED = [\n];\n").length === 0, 'SUITES not an array literal of its own (a call around it): NO span');
ok(ON.tableSpansOf(`${planted}this is no javascript (\n`).length === 0, 'a text that does not parse: NO span');

console.log('§2 THE REAL ci.mjs');
const CI = S('ci.mjs'), text = fs.readFileSync(path.join(REPO, CI), 'utf8');
const spans = ON.tableSpansOf(text);
ok(spans.length === 2 && spans[0][1] < spans[1][0], `both tables found by the parse, SUITES before EXCLUDED (${spans.map(([a, b]) => `${b - a} chars`).join(', ')})`);
const offOps = OFF.fileExpansion(REPO, CI, new Map()), onOps = ON.fileExpansion(REPO, CI, new Map());
const named = (p) => { try { fs.statSync(path.join(REPO, p)); return true; } catch { return false; } };
const hits = [...text.matchAll(OFF.LITERAL_INPUT)].filter((m) => named(m[2]));
const isLit = (op) => op[0] === 'prefix' || (op[0] === 'enq' && op[2] === 'literal');
let h = 0;
const expected = offOps.filter((op) => { if (!isLit(op)) return true; const m = hits[h++]; return !spans.some(([a, b]) => m.index >= a && m.index < b); });
const inside = hits.filter((m) => spans.some(([a, b]) => m.index >= a && m.index < b)).length;
ok(offOps.filter(isLit).length === hits.length, `OFF takes every literal the walk's reader sees: ${hits.length} (the release's walk)`);
ok(inside > 0 && JSON.stringify(onOps) === JSON.stringify(expected) && offOps.length - onOps.length === inside, `ON is OFF less exactly the ${inside} literals inside the two tables, op for op in order`, { off: offOps.length, on: onOps.length, inside });

console.log("§3 ROUND 394's TWO MUSTS, the switch ON");
const memo = new Map();
for (const [changed, suite] of [[S('affected-model.mjs'), 'test-ci-heavy-queue-window'], [S('lib/keeper-record-ends.mjs'), 'test-browser-login-reds']]) {
  const row = ON.SUITES.find((s) => s.name === suite);
  // the static reach judges only a boot-only dependency; a file behind a walked literal is the suite's own (reach: false says so)
  const listed = !!row && ON.affectedSuites({ suites: [row], changed: [changed], root: REPO, memo, reach: false }).selected.some((s) => s.name === suite);
  ok(listed, `a change in ${changed} lists ${suite} with clause C on`);
}

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
