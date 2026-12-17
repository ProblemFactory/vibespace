// test-clock-forward — THE CLOCK-FORWARD PRELOAD (scripts/lib/clock-forward.mjs), its runner's seam (scripts/ci.mjs clockForwardArgv)
// and its reader (scripts/clock-forward-flips.mjs): each road planted, each with its RED (a copy without the road, made through
// scratch.mjs `anchored`) — 主开发 r13456 / r13461, lane bl-ci, the written-days class's finder.
//   §1 NOW moves by the span (Date.now, new Date(), Date() as a function); a written time stays (Date.parse, Date.UTC, new Date(<a
//      time>), new Date(0)); `instanceof Date` and Date.name hold.
//   §2 a file's times as the process reads them move with NOW (stat / lstat / bigint / promise / callback / a handle / the Date);
//      a file time the process sets reads back as set (sync and promise). RED: a copy without the read's move, one without the set-back.
//   §3 THE CARRY: a node child (spawnSync, execFileSync, a named import, fork, and one handed an env with no NODE_OPTIONS) reads the
//      moved NOW. RED: a copy without the carry — its child reads the real clock.
//   §4 a malformed span is refused by name (the child exits, its words name «?ms=»).
//   §5 the runner's seam: no VS_CLOCK_FORWARD_MS ⇒ no argv; a span ⇒ «--import <the tree's file>?ms=<n>»; a malformed one or a tree
//      without the file refused by name; ci.mjs's spawn carries it beside the egress reader and keeps the name out of the suite's env;
//      no hosted workflow sets it (NEVER AT A GATE).
//   §6 the reader: a row green normally and red when moved is a member, named with its legs; red-to-green said apart; a row in one
//      reading only is NOT IN BOTH, never a flip. RED: a copy that reads a missing row as red names it a member.
// Every time this suite hands the preload is made from the run's own clock (it writes no day).
import './scratch.mjs';   // FIRST: its re-home at import (a suite's HOME, never the person's)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { clockForwardArgv, CLOCK_FORWARD } from './ci.mjs';
import * as FL from './clock-forward-flips.mjs';

const { ok, report } = checker();
const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.dirname(HERE);
const PRE = path.join(HERE, 'lib', 'clock-forward.mjs');
const DAY = 864e5, SPAN = 15 * DAY;
const dir = scratchDir('clock-forward');
const urlOf = (file, ms) => `${pathToFileURL(file).href}?ms=${ms}`;
const WRITTEN = Math.floor((Date.now() - 400 * DAY) / 1000) * 1000;   // a «written» time, made from the run's own clock

const CHILD = path.join(dir, 'now.mjs');
fs.writeFileSync(CHILD, 'console.log(Date.now());\n');
const PROBE = path.join(dir, 'probe.mjs');
fs.writeFileSync(PROBE, `import fs from 'node:fs';
import path from 'node:path';
import cp, { spawnSync as namedSpawnSync } from 'node:child_process';
const [, , dir, writtenMs, child] = process.argv;
const W = Number(writtenMs), out = {};
out.now = Date.now(); out.newDate = new Date().getTime(); out.fnDate = Date.parse(Date());
out.parse = Date.parse(new Date(W).toISOString()); const dW = new Date(W); out.utc = Date.UTC(dW.getUTCFullYear(), dW.getUTCMonth(), dW.getUTCDate(), 12); out.at = new Date(W).getTime(); out.zero = new Date(0).getTime();
out.isDate = new Date() instanceof Date && new Date(W) instanceof Date; out.name = Date.name;
const f = path.join(dir, 'fresh-' + process.pid + '.txt');
fs.writeFileSync(f, 'x');
out.mSync = fs.statSync(f).mtimeMs; out.mLstat = fs.lstatSync(f).mtimeMs; out.mBig = Number(fs.statSync(f, { bigint: true }).mtimeMs);
out.mPromise = (await fs.promises.stat(f)).mtimeMs;
out.mCb = await new Promise((res) => fs.stat(f, (e, st) => res(e ? null : st.mtimeMs)));
{ const h = await fs.promises.open(f, 'r'); out.mHandle = (await h.stat()).mtimeMs; await h.close(); }
out.mDate = fs.statSync(f).mtime.getTime();
fs.utimesSync(f, new Date(W), new Date(W)); out.setSync = fs.statSync(f).mtimeMs;
await fs.promises.utimes(f, (W + 1000) / 1000, (W + 1000) / 1000); out.setPromise = fs.statSync(f).mtimeMs;
const num = (s) => Number(String(s || '').trim());
out.cSpawnSync = num(cp.spawnSync(process.execPath, [child], { encoding: 'utf8' }).stdout);
out.cNoNodeOptions = num(cp.spawnSync(process.execPath, [child], { encoding: 'utf8', env: { PATH: process.env.PATH || '' } }).stdout);
out.cNamed = num(namedSpawnSync(process.execPath, [child], { encoding: 'utf8' }).stdout);
out.cExecFileSync = num(cp.execFileSync(process.execPath, [child], { encoding: 'utf8' }));
out.cFork = await new Promise((res) => { const c = cp.fork(child, [], { silent: true }); let s = ''; c.stdout.on('data', (d) => { s += d; }); c.on('exit', () => res(num(s))); });
console.log(JSON.stringify(out));
`);
const run = (url) => {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, ['--import', url, PROBE, dir, String(WRITTEN), CHILD], { encoding: 'utf8' });
  const t1 = Date.now();
  let o = null; try { o = JSON.parse(String(r.stdout || '').trim().split('\n').pop()); } catch { }
  return { o, t0, t1, status: r.status, err: String(r.stderr || '') };
};
// a moved reading lies within the run's own window, moved by the span (a file system's time and Date()'s string to the second)
const moved = (r, v, slack = 1000) => typeof v === 'number' && Number.isFinite(v) && v >= r.t0 + SPAN - slack && v <= r.t1 + SPAN + slack;
const real = (r, v, slack = 1000) => typeof v === 'number' && Number.isFinite(v) && v >= r.t0 - slack && v <= r.t1 + slack;
const J = (x) => JSON.stringify(x);
const copyOf = (name, edits) => {   // a RED's copy of the preload: its edits through the one door (an anchor gone throws by name)
  let src = fs.readFileSync(PRE, 'utf8');
  for (const [from, to, why] of edits) src = anchored(src, from, to, `clock-forward RED: ${why}`);
  const f = path.join(dir, `clock-forward-${name}.mjs`); fs.writeFileSync(f, src); return f;
};

const R = run(urlOf(PRE, SPAN));
ok(R.status === 0 && R.o !== null, 'the probe ran under the preload (+15 days) and said what it read', J({ status: R.status, err: R.err.slice(0, 400) }));
const o = R.o || {};
console.log('§1 NOW moves by the span; a written time stays');
ok(moved(R, o.now, 0) && moved(R, o.newDate, 0) && moved(R, o.fnDate), '§1 Date.now(), new Date() and Date() as a function read NOW + 15 days', J({ now: o.now - R.t0, fn: o.fnDate - R.t0 }));
ok(o.parse === WRITTEN && o.at === WRITTEN && o.zero === 0 && o.utc === Date.UTC(new Date(WRITTEN).getUTCFullYear(), new Date(WRITTEN).getUTCMonth(), new Date(WRITTEN).getUTCDate(), 12), '§1 a written time stays written: Date.parse, new Date(<a time>), new Date(0), Date.UTC', J({ parse: o.parse, at: o.at, zero: o.zero }));
ok(o.isDate === true && o.name === 'Date', '§1 a moved Date is still a Date (instanceof, its name)', J({ isDate: o.isDate, name: o.name }));
console.log('§2 a file\'s times as read move with NOW; a time the process sets reads back as set');
ok(['mSync', 'mLstat', 'mBig', 'mPromise', 'mCb', 'mHandle', 'mDate'].every((k) => moved(R, o[k])), '§2 a fresh file\'s mtime reads NOW + 15 days by every road (stat, lstat, bigint, promise, callback, a handle, the Date)', J(['mSync', 'mLstat', 'mBig', 'mPromise', 'mCb', 'mHandle', 'mDate'].map((k) => [k, o[k] - R.t0])));
ok(Math.abs(o.setSync - WRITTEN) < 1 && Math.abs(o.setPromise - (WRITTEN + 1000)) < 1, '§2 a file time the process SETS reads back as set (sync with a Date, promise with seconds) — a written file time stays written', J({ setSync: o.setSync - WRITTEN, setPromise: o.setPromise - WRITTEN }));
{
  const noRead = run(urlOf(copyOf('noread', [['  const moveStats = (st) => {\n    if (!st || typeof st !== \'object\') return st;', '  const moveStats = (st) => {\n    return st;', 'the read\'s move dropped']]), SPAN));
  ok(noRead.status === 0 && real(noRead, noRead.o && noRead.o.mSync) && !moved(noRead, noRead.o && noRead.o.mSync), '§2 RED: a copy without the read\'s move — a fresh file reads the real clock, fifteen days behind the moved NOW', J({ status: noRead.status, mSync: noRead.o && noRead.o.mSync - noRead.t0 }));
  const noBack = run(urlOf(copyOf('noback', [['  const back = (t) => {', '  const back = (t) => { if (t !== null) return t;', 'the set-back dropped']]), SPAN));
  ok(noBack.status === 0 && noBack.o && Math.abs(noBack.o.setSync - (WRITTEN + SPAN)) < 1, '§2 RED: a copy without the set-back — a written file time reads back fifteen days late', J({ status: noBack.status, setSync: noBack.o && noBack.o.setSync - WRITTEN }));
}
console.log('§3 THE CARRY into node children');
ok(['cSpawnSync', 'cNoNodeOptions', 'cNamed', 'cExecFileSync', 'cFork'].every((k) => moved(R, o[k], 0)), '§3 a node child reads the moved NOW — spawnSync, one handed an env with no NODE_OPTIONS, a named import, execFileSync, fork (by argv: a re-home drops NODE_OPTIONS)', J(['cSpawnSync', 'cNoNodeOptions', 'cNamed', 'cExecFileSync', 'cFork'].map((k) => [k, o[k] - R.t0])));
{
  const noCarry = run(urlOf(copyOf('nocarry', [['    return list.some((x, i) => (x === \'--import\' && list[i + 1] === SELF) || x === `--import=${SELF}`) ? list : [\'--import\', SELF, ...list];', '    return list;', 'the carry dropped']]), SPAN));
  ok(noCarry.status === 0 && moved(noCarry, noCarry.o && noCarry.o.now, 0) && real(noCarry, noCarry.o && noCarry.o.cSpawnSync, 0) && real(noCarry, noCarry.o && noCarry.o.cExecFileSync, 0), '§3 RED: a copy without the carry — the process moves, a node child it spawns reads the real clock (a fork inherits the parent\'s --import by node\'s own default)', J({ status: noCarry.status, now: noCarry.o && noCarry.o.now - noCarry.t0, child: noCarry.o && noCarry.o.cSpawnSync - noCarry.t0 }));
}
console.log('§4 a malformed span is refused by name');
{
  const bad = run(urlOf(PRE, 'fifteen'));
  ok(bad.status !== 0 && /\?ms=<a whole number of milliseconds above 0>/.test(bad.err) && /«fifteen»/.test(bad.err), '§4 «?ms=fifteen»: the child stops, its words name the span\'s form and what it read', J({ status: bad.status, err: bad.err.split('\n').find((l) => /clock-forward/.test(l)) || bad.err.slice(0, 200) }));
}
console.log('§5 the runner\'s seam (scripts/ci.mjs) — never at a gate');
{
  const said = (env, file) => { try { return clockForwardArgv(env, file); } catch (e) { return String(e.message); } };
  const a = said({}), b = said({ VS_CLOCK_FORWARD_MS: String(SPAN) }), c = said({ VS_CLOCK_FORWARD_MS: '15d' }), d = said({ VS_CLOCK_FORWARD_MS: String(SPAN) }, path.join(dir, 'none.mjs'));
  ok(J(a) === '[]' && Array.isArray(b) && b[0] === '--import' && b[1] === `${pathToFileURL(CLOCK_FORWARD).href}?ms=${SPAN}` && CLOCK_FORWARD === PRE, '§5 no VS_CLOCK_FORWARD_MS ⇒ no argv; a span ⇒ «--import <this tree\'s preload>?ms=<n>»', J({ a, b }));
  ok(typeof c === 'string' && /VS_CLOCK_FORWARD_MS is «15d»/.test(c) && typeof d === 'string' && /holds no .*none\.mjs/.test(d), '§5 a malformed span, and a tree without the file, are refused by name', J({ c, d }));
  const ci = fs.readFileSync(path.join(HERE, 'ci.mjs'), 'utf8');
  ok(/\.\.\.\(egressOn \? egressArgv\(\) : \[\]\), \.\.\.clockArgv, path\.join\(root, 'scripts', s\.name \+ '\.mjs'\)/.test(ci) && /const clockArgv = clockForwardArgv\(\);[^\n]*\n\s*delete env\.VS_CLOCK_FORWARD_MS;/.test(ci), '§5 WIRING: runSuiteAsync puts the preload beside the egress reader and keeps VS_CLOCK_FORWARD_MS out of the suite\'s own env', null);
  const wf = path.join(REPO, '.github', 'workflows');
  const sets = (fs.existsSync(wf) ? fs.readdirSync(wf) : []).filter((f) => /\.ya?ml$/.test(f) && /VS_CLOCK_FORWARD_MS|clock-forward/.test(fs.readFileSync(path.join(wf, f), 'utf8')));
  ok(fs.existsSync(wf) && sets.length === 0, '§5 NEVER AT A GATE: no hosted workflow names VS_CLOCK_FORWARD_MS or the preload', sets);
}
console.log('§6 the reader (scripts/clock-forward-flips.mjs)');
{
  const normal = FL.rowsOf('test-a 0 10\ntest-b 0 20\ntest-c 1 30\ntest-d 0 40\n'), movedRows = FL.rowsOf('test-a 0 11\ntest-b 1 21\ntest-c 0 31\ntest-e 0 41\n');
  const logs = { moved: { 'test-b': '  ✓ one\n  ✗ §3 the bound is past: expiresAt null\n1 FAILED (1 passed)\n' }, normal: { 'test-c': '  ✗ §1 a leg red today\n' } };
  const legs = (which, row) => FL.legsOf((logs[which] || {})[row]);
  const f = FL.flipsOf(normal, movedRows, legs);
  ok(f.read === 3 && J(f.red) === J([{ row: 'test-b', rc: 1, legs: ['✗ §3 the bound is past: expiresAt null'] }]) && J(f.green) === J([{ row: 'test-c', rc: 1, legs: ['✗ §1 a leg red today'] }]) && J(f.onlyNormal) === '["test-d"]' && J(f.onlyMoved) === '["test-e"]',
    '§6 a row green normally and red when moved is a member, named with its legs; red-to-green said apart; a row in one reading only is NOT IN BOTH', J(f));
  const lines = FL.flipLines(f, 'moved against normal');
  ok(/1 RED only when moved/.test(lines[0]) && lines.some((l) => /RED when moved: test-b/.test(l)) && lines.some((l) => /NOT IN BOTH — read normally only: test-d/.test(l)), '§6 the lines: the members first, each with its legs; NOT IN BOTH said by name', lines);
  const src = anchored(fs.readFileSync(path.join(HERE, 'clock-forward-flips.mjs'), 'utf8'), '    if (!moved.has(row)) { out.onlyNormal.push(row); continue; }\n', '', 'clock-forward RED: a missing row read as a reading');
  const cf = path.join(dir, 'flips-red.mjs'); fs.writeFileSync(cf, src);
  const M = await import(pathToFileURL(cf).href);
  const fr = M.flipsOf(normal, movedRows, legs);
  ok(fr.red.some((x) => x.row === 'test-d'), '§6 RED: a copy that reads a missing row as a reading names it a member (the row above bites)', J(fr.red));
}
report();
