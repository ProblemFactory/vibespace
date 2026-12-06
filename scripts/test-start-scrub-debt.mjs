#!/usr/bin/env node
// B-1279 (主开发 r9295 / r9296, lane bl-ci): THE DEBT OF STARTS OUTSIDE THE ONE SCRUB, ONE TABLE FOR BOTH LANES.
// Every scripts/test-*.mjs is read as TEXT (never run). A HUB START is a spawn / fork / execFile / execFileSync / spawnSync whose
// first arguments name the script 'server.js' — a git command that only names the file (git -C, ls-files, grep, archive) is never
// one; a CHROME START is a spawn / execFile / execFileSync / spawnSync of a Chrome binary name, or the shared starts launchChrome /
// startChrome / doorLaunchChrome where the file defines none of its own. A start is OUTSIDE when its environment is not built
// through driverEnv (scripts/lib/keeper-record-ends.mjs, THE ONE SCRUB: the session's names never, with runnerNames: false the
// runner's own VIBESPACE_* / AGENT_BROWSER_* dropped, a home under the run's own folder) — directly, or by a name EVERY
// declaration of which is one or spreads one: test-pid-identity's judge for the box rows it holds at zero (r8722 / r8939), as it
// stands. The table scripts/fixtures/start-scrub-debt.json holds ONE ROW A FILE {hub, chrome}, in ONE BLOCK A LANE (r9477 (2b)): lane
// bl-ci's block (its kit-only suites, and test-ci-gate.mjs), lane bl-tests-a's (its box-run ones) — a lane's slice touches only its
// own block and its own ratchet line, so two lanes' slices pick in either order with nothing computed at the pick.
// RED: a file above its row, or a file with a start outside and no row (a NEW start outside the scrub); a file below its row, a row
// whose file has none or is gone (lower or remove the row in the commit that cures it); a block of another lane than the two, or
// a file in two blocks; a lane's ratchet [rows, hub, chrome] that rises, or whose last entry is not that lane's totals, or a lane
// with a block and no ratchet (or the reverse). THE TWO WAYS OUT of a start outside (主开发 r9481): a START goes through the one
// scrub; a PLANT (a text a leg reads) is built at run time from pieces, so the file's text holds no start — the judge never skips a
// literal (a child program written as a template and run is a real start).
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
// ONE RATCHET A LANE (主开发 r9477 (2b)), an entry a line; each lane appends ONE lower entry in the commit that lowers its rows
const SCRUB_DEBT_RATCHET = Object.freeze({
  'bl-ci': Object.freeze([
    [257, 147, 244],   // 2026-12-06, lane bl-ci, 主开发 r9477: the lane's first entry (record 3318's table read at the release; test-ci-gate.mjs's row moved in)
    [252, 127, 241],   // 2026-12-06, lane bl-ci, 主开发 r9481: the five plant-text suites' starts built at run time from pieces — their rows gone
    [212, 82, 218],   // 2026-12-06, lane bl-ci, 主开发 r9477 (4) / r9519: S1 — forty suites' hub and browser starts through the one scrub (driverEnv over the base each start took; the names set after it as they were) — their rows gone
  ]),
  'bl-tests-a': Object.freeze([
    [35, 72, 55],   // 2026-12-06, set by lane bl-ci for lane bl-tests-a, 主开发 r9477: the lane's first entry
    [33, 27, 32],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: the plant slice (test-architecture, test-pid-identity: the planted starts built at run time from pieces)
    [28, 20, 27],   // 2026-12-06, lane bl-tests-a, 主开发 r9478 / r9490: box slice desktop-app (a) (notify, rung-chrome, window, fixed, snap)
  ]),
});
const WAYS_OUT = 'two ways out: a START goes through the one scrub (driverEnv), a PLANT is built at run time from pieces so the file\'s text holds no start';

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
/** the census's verdict, pure: counted { file → {hub, chrome, at} }, blocks { lane → { file → {hub, chrome} } }, exists(file), ratchet
 *  { lane → [[rows, hub, chrome], …] } → lists */
const findingsOf = (counted, blocks, exists, ratchet) => {
  const above = [], below = [], lanes = [], ratchetBad = [], rows = {}, totals = {};
  for (const [lane, block] of Object.entries(blocks)) {
    if (!LANES.includes(lane)) lanes.push(`a block of lane ${JSON.stringify(lane)} — no lane of the census (${LANES.join(', ')})`);
    for (const [f, r] of Object.entries(block)) { if (rows[f]) lanes.push(`${f}: in two blocks (${rows[f].lane}, ${lane})`); rows[f] = { ...r, lane }; }
    totals[lane] = [Object.keys(block).length, Object.values(block).reduce((a, r) => a + r.hub, 0), Object.values(block).reduce((a, r) => a + r.chrome, 0)];
  }
  for (const [f, c] of Object.entries(counted)) {
    const r = rows[f];
    if (!r) above.push(`${f}: ${c.hub} hub + ${c.chrome} Chrome start(s) outside the scrub, NO ROW (${c.at.join(' ')}) — ${WAYS_OUT}`);
    else if (c.hub > r.hub || c.chrome > r.chrome) above.push(`${f}: ${c.hub} hub + ${c.chrome} Chrome now, its row (lane ${r.lane}) ${r.hub} + ${r.chrome} (${c.at.join(' ')}) — ${WAYS_OUT}`);
  }
  for (const [f, r] of Object.entries(rows)) {
    const c = counted[f] || { hub: 0, chrome: 0 };
    if (!exists(f)) below.push(`${f}: GONE — remove its row from lane ${r.lane}'s block`);
    else if (c.hub < r.hub || c.chrome < r.chrome) below.push(`${f}: ${c.hub} hub + ${c.chrome} Chrome now, its row (lane ${r.lane}) ${r.hub} + ${r.chrome} — lower the row in the same commit, and append lane ${r.lane}'s lower ratchet entry`);
  }
  for (const lane of new Set([...Object.keys(blocks), ...Object.keys(ratchet)])) {
    const R = ratchet[lane], T = totals[lane];
    if (!R || !R.length) { ratchetBad.push(`lane ${lane}: a block and no ratchet`); continue; }
    if (!T) { ratchetBad.push(`lane ${lane}: a ratchet and no block`); continue; }
    for (let i = 1; i < R.length; i++) if (R[i].some((v, j) => v > R[i - 1][j])) ratchetBad.push(`lane ${lane}: entry ${i} rises: ${R[i - 1].join('/')} → ${R[i].join('/')}`);
    const last = R[R.length - 1];
    if (last.join('/') !== T.join('/')) ratchetBad.push(`lane ${lane}: its last entry ${last.join('/')} is not its block's totals ${T.join('/')} (rows / hub / Chrome)`);
  }
  return { above, below, lanes, ratchetBad, totals, rows };
};

// ── THE TREE ──
const FILES = fs.readdirSync(path.join(REPO, 'scripts')).filter((f) => f.startsWith('test-') && f.endsWith('.mjs')).sort();
const counted = {};
for (const f of FILES) { const c = startsOutside(fs.readFileSync(path.join(REPO, 'scripts', f), 'utf8')); if (c.hub || c.chrome) counted[`scripts/${f}`] = c; }
const TABLE = JSON.parse(fs.readFileSync(path.join(REPO, TABLE_REL), 'utf8'));
const BLOCKS = TABLE.rows || {};
const F = findingsOf(counted, BLOCKS, (f) => fs.existsSync(path.join(REPO, f)), SCRUB_DEBT_RATCHET);
const byLane = (l) => (F.totals[l] || [0, 0, 0]).join(' / ');
console.log(`B-1279 THE DEBT OF STARTS OUTSIDE THE ONE SCRUB: ${FILES.length} suite files read; ${Object.keys(counted).length} with a start outside (${Object.values(counted).reduce((a, c) => a + c.hub, 0)} hub, ${Object.values(counted).reduce((a, c) => a + c.chrome, 0)} Chrome); the table by lane (rows / hub / Chrome): lane bl-ci ${byLane('bl-ci')}, lane bl-tests-a ${byLane('bl-tests-a')}`);
ok(F.above.length === 0, `no NEW start outside the one scrub: every file at or under its row of ${TABLE_REL}, none without a row`, F.above);
ok(F.below.length === 0, 'every row is its file\'s count: a cured file\'s row is lowered (or removed) in the commit that cures it', F.below);
ok(F.lanes.length === 0, `every row stands in its lane's ONE block (${LANES.join(', ')}), no file in two: each lane lowers only its own lines`, F.lanes);
ok(F.ratchetBad.length === 0, `each lane's totals only FALL: SCRUB_DEBT_RATCHET ${Object.entries(SCRUB_DEBT_RATCHET).map(([l, R]) => `${l} ${R.map((e) => e.join('/')).join(' → ')}`).join('; ')} — each ends at its block's totals`, F.ratchetBad);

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
const plantBlocks = { 'bl-ci': { 'scripts/test-a.mjs': { hub: 1, chrome: 0 } }, 'bl-tests-a': { 'scripts/test-b.mjs': { hub: 0, chrome: 2 } } };
const plantCount = { 'scripts/test-a.mjs': { hub: 1, chrome: 0, at: ['hub:3'] }, 'scripts/test-b.mjs': { hub: 0, chrome: 2, at: ['chrome:4', 'chrome:9'] } };
const there = () => true, R0 = { 'bl-ci': [[1, 1, 0]], 'bl-tests-a': [[1, 0, 2]] };
const g0 = findingsOf(plantCount, plantBlocks, there, R0);
const gNew = findingsOf({ ...plantCount, 'scripts/test-c.mjs': { hub: 1, chrome: 0, at: ['hub:7'] } }, plantBlocks, there, R0);
const gUp = findingsOf({ ...plantCount, 'scripts/test-a.mjs': { hub: 2, chrome: 0, at: ['hub:3', 'hub:8'] } }, plantBlocks, there, R0);
const gCured = findingsOf({ 'scripts/test-b.mjs': plantCount['scripts/test-b.mjs'] }, plantBlocks, there, R0);
const gGone = findingsOf(plantCount, plantBlocks, (f) => f !== 'scripts/test-b.mjs', R0);
const gLane = findingsOf(plantCount, { ...plantBlocks, someone: { 'scripts/test-d.mjs': { hub: 0, chrome: 0 } } }, there, { ...R0, someone: [[1, 0, 0]] });
const gTwice = findingsOf(plantCount, { 'bl-ci': { ...plantBlocks['bl-ci'], 'scripts/test-b.mjs': { hub: 0, chrome: 2 } }, 'bl-tests-a': plantBlocks['bl-tests-a'] }, there, { 'bl-ci': [[2, 1, 2]], 'bl-tests-a': [[1, 0, 2]] });
const gRise = findingsOf(plantCount, plantBlocks, there, { 'bl-ci': [[1, 1, 0]], 'bl-tests-a': [[1, 0, 1], [1, 0, 2]] });   // lane bl-tests-a rises (Chrome 1 → 2) and ends at its totals: the rise rule alone
const gStale = findingsOf(plantCount, plantBlocks, there, { 'bl-ci': [[2, 1, 0]], 'bl-tests-a': [[1, 0, 2]] });
const gNoRatchet = findingsOf(plantCount, plantBlocks, there, { 'bl-ci': [[1, 1, 0]] });
// one lane's cure: its row removed, ITS ratchet one entry lower — the other lane's lines untouched, green either order
const gLowered = findingsOf({ 'scripts/test-b.mjs': plantCount['scripts/test-b.mjs'] }, { 'bl-ci': {}, 'bl-tests-a': plantBlocks['bl-tests-a'] }, there, { 'bl-ci': [[1, 1, 0], [0, 0, 0]], 'bl-tests-a': [[1, 0, 2]] });
ok(!g0.above.length && !g0.below.length && !g0.lanes.length && !g0.ratchetBad.length && gLowered.ratchetBad.length === 0 && !gLowered.below.length && !gLowered.above.length,
  'GREEN (planted): a table at its files\' counts, block by block, and ONE lane\'s cure that removes its row and appends ITS lower ratchet entry (the other lane\'s lines untouched)', { g0, gLowered });
ok(gNew.above.length === 1 && gNew.above[0].includes('PLANT is built at run time from pieces') && gUp.above.length === 1 && gUp.above[0].includes('START goes through the one scrub') && gCured.below.length === 1 && gGone.below.length === 1
  && gLane.lanes.length === 1 && gTwice.lanes.length === 1 && gRise.ratchetBad.length === 1 && gStale.ratchetBad.length === 1 && gNoRatchet.ratchetBad.length === 1,
  'RED (planted): a new file with a start and no row, a file above its row (each red naming the two ways out), a cured file whose row stands, a row whose file is gone, a block of another lane, a file in two blocks, a lane\'s ratchet that rises, one whose last entry is not its block\'s totals, a lane with a block and no ratchet — each a finding', { gNew, gUp, gCured, gGone, gLane, gTwice, gRise, gStale, gNoRatchet });
report();
