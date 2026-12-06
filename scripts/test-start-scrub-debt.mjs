#!/usr/bin/env node
// B-1279 (主开发 r9295 / r9296, lane bl-ci): THE DEBT OF STARTS OUTSIDE THE ONE SCRUB, ONE TABLE FOR BOTH LANES.
// Every scripts/test-*.mjs is read as TEXT (never run). A HUB START is a spawn / fork / execFile / execFileSync / spawnSync whose
// first arguments name the script 'server.js' — a git command that only names the file (git -C, ls-files, grep, archive) is never
// one; a CHROME START is a spawn / execFile / execFileSync / spawnSync of a Chrome binary name, or the shared starts launchChrome /
// startChrome / doorLaunchChrome where the file defines none of its own. A start is OUTSIDE when its environment is not built
// through driverEnv (scripts/lib/keeper-record-ends.mjs, THE ONE SCRUB: the session's names never, with runnerNames: false the
// runner's own VIBESPACE_* / AGENT_BROWSER_* dropped, a home under the run's own folder) — directly, or by a name EVERY
// declaration of which is one or spreads one: test-pid-identity's judge for the box rows it holds at zero (r8722 / r8939), as it
// stands. The table scripts/fixtures/start-scrub-debt.json holds ONE ROW A FILE {hub, chrome, lane}: lane bl-ci's kit-only suites,
// lane bl-tests-a's box-run ones — both lanes lower rows of one table (r9296 (a)).
// RED: a file above its row, or a file with a start outside and no row (a NEW start outside the scrub); a file below its row, a row
// whose file has none or is gone (lower or remove the row in the commit that cures it); a row of another lane than the two; the
// ratchet of the table's totals [rows, hub, chrome] that rises, or whose last entry is not the table's totals.
// Every rule has a PLANTED red below (the plants are built at run time, so this file's own text holds no start).
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (§113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';

const { ok, report } = checker({ whole: true });
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABLE_REL = 'scripts/fixtures/start-scrub-debt.json';
const LANES = Object.freeze(['bl-ci', 'bl-tests-a']);
// THE RATCHET of the table's totals [rows, hub starts, Chrome starts], one entry appended at each lowering, NEVER rising (the over
// ratchet's form, scripts/test-ci-gate.mjs)
const SCRUB_DEBT_RATCHET = Object.freeze([Object.freeze([292, 219, 299])]);   // 2026-12-06, lane bl-ci, 主开发 r9296: the first form, read at 55dac7d18

// ── THE JUDGE (test-pid-identity's, ported as it stands) ──
const SHARED = Object.freeze(['launchChrome', 'startChrome', 'doorLaunchChrome']);
const SPAWNERS = Object.freeze(['spawn', 'execFile', 'execFileSync', 'spawnSync']);
const START = new RegExp(`\\b(${['execFileSync', 'execFile', 'spawnSync', 'spawn', 'fork', ...SHARED].join('|')})\\(`, 'g');
const CHROME_ARG = /^\s*(CHROME|INNER_CHROME|HUMAN|chromeBin|CHROME_BIN|CHROME_PATH|chromePath|chromeExe|CHROME_EXE|chrome)\b\s*,/;
const callText = (s, i) => {
  let k = s.indexOf('(', i), depth = 0; const st = [];
  while (k < s.length) {
    const c = s[k], top = st[st.length - 1];
    if (top === "'" || top === '"') { if (c === '\\') { k += 2; continue; } if (c === top) st.pop(); k++; continue; }
    if (top === '`') { if (c === '\\') { k += 2; continue; } if (c === '`') { st.pop(); k++; continue; } if (s.startsWith('${', k)) { st.push('{'); k += 2; continue; } k++; continue; }
    if (c === "'" || c === '"' || c === '`') { st.push(c); k++; continue; }
    if (c === '/' && s.startsWith('//', k)) { const nl = s.indexOf('\n', k); k = nl < 0 ? s.length : nl; continue; }
    if (c === '{' && top === '{') st.push('{'); else if (c === '}' && top === '{') st.pop();
    if (c === '(') depth++; else if (c === ')') { depth--; if (depth === 0) return s.slice(i, k + 1); }
    k++;
  }
  return s.slice(i);
};
const envOf = (t) => {
  const m = /\benv\s*:\s*/.exec(t);
  if (!m) return /[{,]\s*env\s*[,}]/.test(t) ? 'env' : null;
  let k = m.index + m[0].length, depth = 0, out = '';
  for (; k < t.length; k++) { const c = t[k]; if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) { if (!depth) break; depth--; } else if (c === ',' && !depth) break; out += c; }
  return out.trim();
};
const declsOf = (s, nm) => [...s.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${nm}\\s*=\\s*`, 'g')), ...s.matchAll(new RegExp(`,\\s*${nm}\\s*=\\s*(?![=>])`, 'g'))];
const scrubbedName = (s, nm, seen = new Set()) => {
  if (seen.has(nm)) return false; seen.add(nm);
  const ds = declsOf(s, nm); if (!ds.length) return false;
  return ds.every((m) => { const init = s.slice(m.index + m[0].length, m.index + m[0].length + 600).split('\n')[0]; if (init.includes('driverEnv(')) return true; const sp = /^\{\s*\.\.\.(\w+)/.exec(init); return !!sp && scrubbedName(s, sp[1], new Set(seen)); });
};
const okEnv = (s, e) => { if (!e) return false; if (e.includes('driverEnv(')) return true; const ar = /^\(\)\s*=>\s*(\w+)$/.exec(e); if (ar) e = ar[1]; if (/^\w+$/.test(e)) return scrubbedName(s, e); const sp = /^\{\s*\.\.\.(\w+)/.exec(e); return !!sp && scrubbedName(s, sp[1]); };
/** a file's text → its starts OUTSIDE the one scrub: { hub, chrome, at: ['hub:L', 'chrome:L', …] } */
const startsOutside = (s) => {
  const out = { hub: 0, chrome: 0, at: [] };
  for (const m of s.matchAll(START)) {
    const fn = m[1], ls = s.lastIndexOf('\n', m.index - 1) + 1;
    if (s.slice(ls, m.index).trimStart().startsWith('//')) continue;
    if (new RegExp(`(async\\s+)?function\\s+${fn}\\b`).test(s.slice(Math.max(0, m.index - 20), m.index + fn.length))) continue;   // its own definition
    const t = callText(s, m.index), args = t.slice(t.indexOf('(') + 1);
    const hub = (fn === 'fork' || SPAWNERS.includes(fn)) && args.slice(0, 300).includes("'server.js'") && !/^\s*'git'/.test(args);
    const ownHelper = SHARED.includes(fn) && new RegExp(`(?:async\\s+)?function\\s+${fn}\\b|const\\s+${fn}\\s*=`).test(s);
    const chrome = (SHARED.includes(fn) && !ownHelper) || (SPAWNERS.includes(fn) && CHROME_ARG.test(args));
    if (!hub && !chrome) continue;
    const e = envOf(t);
    const wrap = /^\s*(\w+)\(/.exec(e || '');   // a call of a local wrapper whose body is driverEnv( — `const f = (…) => driverEnv(`
    if (wrap && new RegExp(`\\b(?:const|let)\\s+${wrap[1]}\\s*=\\s*(?:\\([^()]*\\)|\\w+)\\s*=>\\s*driverEnv\\(`).test(s)) continue;
    if (okEnv(s, e)) continue;
    const line = s.slice(0, m.index).split('\n').length;
    if (hub) { out.hub++; out.at.push(`hub:${line}`); } else { out.chrome++; out.at.push(`chrome:${line}`); }
  }
  return out;
};
/** the census's verdict, pure: counted { file → {hub, chrome, at} }, rows { file → {hub, chrome, lane} }, exists(file), ratchet → lists */
const findingsOf = (counted, rows, exists, ratchet) => {
  const above = [], below = [], lanes = [];
  for (const [f, c] of Object.entries(counted)) {
    const r = rows[f];
    if (!r) above.push(`${f}: ${c.hub} hub + ${c.chrome} Chrome start(s) outside the scrub, NO ROW (${c.at.join(' ')})`);
    else if (c.hub > r.hub || c.chrome > r.chrome) above.push(`${f}: ${c.hub} hub + ${c.chrome} Chrome now, its row ${r.hub} + ${r.chrome} (${c.at.join(' ')})`);
  }
  for (const [f, r] of Object.entries(rows)) {
    const c = counted[f] || { hub: 0, chrome: 0 };
    if (!exists(f)) below.push(`${f}: GONE — remove its row`);
    else if (c.hub < r.hub || c.chrome < r.chrome) below.push(`${f}: ${c.hub} hub + ${c.chrome} Chrome now, its row ${r.hub} + ${r.chrome} — lower the row in the same commit`);
    if (!LANES.includes(r.lane)) lanes.push(`${f}: lane ${JSON.stringify(r.lane)}`);
  }
  const totals = [Object.keys(rows).length, Object.values(rows).reduce((a, r) => a + r.hub, 0), Object.values(rows).reduce((a, r) => a + r.chrome, 0)];
  const ratchetBad = [];
  for (let i = 1; i < ratchet.length; i++) if (ratchet[i].some((v, j) => v > ratchet[i - 1][j])) ratchetBad.push(`entry ${i} rises: ${ratchet[i - 1].join('/')} → ${ratchet[i].join('/')}`);
  const last = ratchet[ratchet.length - 1] || [];
  if (last.join('/') !== totals.join('/')) ratchetBad.push(`its last entry ${last.join('/')} is not the table's totals ${totals.join('/')} (rows / hub / Chrome)`);
  return { above, below, lanes, ratchetBad, totals };
};

// ── THE TREE ──
const FILES = fs.readdirSync(path.join(REPO, 'scripts')).filter((f) => f.startsWith('test-') && f.endsWith('.mjs')).sort();
const counted = {};
for (const f of FILES) { const c = startsOutside(fs.readFileSync(path.join(REPO, 'scripts', f), 'utf8')); if (c.hub || c.chrome) counted[`scripts/${f}`] = c; }
const TABLE = JSON.parse(fs.readFileSync(path.join(REPO, TABLE_REL), 'utf8'));
const ROWS = TABLE.rows || {};
const F = findingsOf(counted, ROWS, (f) => fs.existsSync(path.join(REPO, f)), SCRUB_DEBT_RATCHET);
const byLane = (l) => Object.values(ROWS).filter((r) => r.lane === l).length;
console.log(`B-1279 THE DEBT OF STARTS OUTSIDE THE ONE SCRUB: ${FILES.length} suite files read; ${Object.keys(counted).length} with a start outside (${Object.values(counted).reduce((a, c) => a + c.hub, 0)} hub, ${Object.values(counted).reduce((a, c) => a + c.chrome, 0)} Chrome); the table ${F.totals.join(' / ')} (rows / hub / Chrome) — lane bl-ci ${byLane('bl-ci')} rows, lane bl-tests-a ${byLane('bl-tests-a')}`);
ok(F.above.length === 0, `no NEW start outside the one scrub: every file at or under its row of ${TABLE_REL}, none without a row`, F.above);
ok(F.below.length === 0, 'every row is its file\'s count: a cured file\'s row is lowered (or removed) in the commit that cures it', F.below);
ok(F.lanes.length === 0, `every row names its lane (${LANES.join(', ')}): both lanes lower rows of ONE table`, F.lanes);
ok(F.ratchetBad.length === 0, `the table's totals only FALL: SCRUB_DEBT_RATCHET ${SCRUB_DEBT_RATCHET.map((e) => e.join('/')).join(' → ')} ends at the table's ${F.totals.join('/')}`, F.ratchetBad);

// ── THE PLANTS: each rule red by name (texts built here, never spelled in this file) ──
const SP = ['sp', 'awn'].join(''), FK = ['fo', 'rk'].join(''), EF = ['execFile', 'Sync'].join(''), LC = ['launch', 'Chrome'].join(''), SV = ['server', 'js'].join('.');
const one = (text) => startsOutside(text);
const p = {
  spread: one(`const R = '/tmp/x';\n${SP}(process.execPath, ['${SV}', '--port', '1'], { env: { ...process.env, VIBESPACE_DATA_DIR: R } });\n`),
  none: one(`${FK}(path.join(T, '${SV}'), [], { stdio: 'ignore' });\n${SP}(process.execPath, ['${SV}']);\n`),
  scrub: one(`${SP}(process.execPath, ['${SV}'], { env: { ...driverEnv(process.env, { roots: [R], home: H, runnerNames: false }), PORT: '1' } });\n`),
  named: one(`const BASE = driverEnv(process.env, { roots: [R] });\nconst ENV = { ...BASE, X: '1' };\n${SP}(process.execPath, ['${SV}'], { env: ENV });\n`),
  // EVERY declaration (主开发 r8722's rule): one name declared twice, one through driverEnv and one from process.env — counted (a judge
  // that took ANY declaration would pass it)
  halfNamed: one(`{ const E2 = driverEnv(process.env, { roots: [R] }); }\n{ const E2 = { ...process.env };\n  ${SP}(process.execPath, ['${SV}'], { env: E2 }); }\n`),
  git: one(`${EF}('git', ['-C', REPO, 'ls-files', '${SV}'], { encoding: 'utf8' });\n`),
  chromeBare: one(`${SP}(CHROME, ['about:blank'], { stdio: 'ignore' });\n`),   // a Chrome binary's name makes the start (no switch spelled: test-architecture §47b reads switches in any file's text)
  chromeShared: one(`import { ${LC} } from './cdp-page-target.mjs';\nconst c = await ${LC}(bin, args, { env: { ...process.env } });\n`),
  chromeOwnHelper: one(`async function ${LC}(bin, args) { return null; }\nawait ${LC}(bin, args, { env: process.env });\n`),
  commented: one(`// ${SP}(process.execPath, ['${SV}'], { env: process.env });\n`),
};
ok(p.spread.hub === 1 && p.none.hub === 2 && p.halfNamed.hub === 1 && p.chromeBare.chrome === 1 && p.chromeShared.chrome === 1,
  'RED (planted): a hub handed { ...process.env }, a hub forked or spawned with no env at all, a hub handed a name declared twice — once through driverEnv, once from process.env (EVERY declaration must be one), a Chrome spawned with no env, the shared start handed { ...process.env } — each counted', p);
ok(p.scrub.hub === 0 && p.named.hub === 0 && p.git.hub === 0 && p.chromeOwnHelper.chrome === 0 && p.commented.hub === 0,
  'GREEN (planted): a hub through driverEnv, through a name spread from driverEnv, a git command that only names the hub\'s file, a file\'s OWN launchChrome, a start in a comment — none counted', p);
const plantRows = { 'scripts/test-a.mjs': { hub: 1, chrome: 0, lane: 'bl-ci' }, 'scripts/test-b.mjs': { hub: 0, chrome: 2, lane: 'bl-tests-a' } };
const plantCount = { 'scripts/test-a.mjs': { hub: 1, chrome: 0, at: ['hub:3'] }, 'scripts/test-b.mjs': { hub: 0, chrome: 2, at: ['chrome:4', 'chrome:9'] } };
const there = () => true;
const g0 = findingsOf(plantCount, plantRows, there, [[2, 1, 2]]);
const gNew = findingsOf({ ...plantCount, 'scripts/test-c.mjs': { hub: 1, chrome: 0, at: ['hub:7'] } }, plantRows, there, [[2, 1, 2]]);
const gUp = findingsOf({ ...plantCount, 'scripts/test-a.mjs': { hub: 2, chrome: 0, at: ['hub:3', 'hub:8'] } }, plantRows, there, [[2, 1, 2]]);
const gCured = findingsOf({ 'scripts/test-b.mjs': plantCount['scripts/test-b.mjs'] }, plantRows, there, [[2, 1, 2]]);
const gGone = findingsOf(plantCount, plantRows, (f) => f !== 'scripts/test-b.mjs', [[2, 1, 2]]);
const gLane = findingsOf(plantCount, { ...plantRows, 'scripts/test-a.mjs': { hub: 1, chrome: 0, lane: 'someone' } }, there, [[2, 1, 2]]);
const gRise = findingsOf(plantCount, plantRows, there, [[2, 1, 1], [2, 1, 2]]);   // it rises (Chrome 1 → 2) and ends at the totals: the rise rule alone
const gStale = findingsOf(plantCount, plantRows, there, [[3, 2, 2]]);
const gLowered = findingsOf({ 'scripts/test-b.mjs': plantCount['scripts/test-b.mjs'] }, { 'scripts/test-b.mjs': plantRows['scripts/test-b.mjs'] }, there, [[2, 1, 2], [1, 0, 2]]);
ok(!g0.above.length && !g0.below.length && !g0.lanes.length && !g0.ratchetBad.length && gLowered.ratchetBad.length === 0 && !gLowered.below.length,
  'GREEN (planted): a table at its files\' counts, and a cure that removes its row and appends a lower ratchet entry', { g0, gLowered });
ok(gNew.above.length === 1 && gUp.above.length === 1 && gCured.below.length === 1 && gGone.below.length === 1 && gLane.lanes.length === 1 && gRise.ratchetBad.length === 1 && gStale.ratchetBad.length === 1,
  'RED (planted): a new file with a start and no row, a file above its row, a cured file whose row stands, a row whose file is gone, a row of another lane, a ratchet that rises, a ratchet whose last entry is not the totals — each a finding', { gNew, gUp, gCured, gGone, gLane, gRise, gStale });
report();
