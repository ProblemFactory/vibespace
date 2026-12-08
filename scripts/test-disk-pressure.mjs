#!/usr/bin/env node
// test-disk-pressure — B-0a39 «NO SILENT EVICTION» (主开发 r10351 (B), (C)): a pod's local disk outside its home is told to its person
// before its cluster ends the pod — PURE src/disk-pressure.js + ORCH src/server/disk-pressure-watch.js, in-process (the walk handed in;
// the real walk CHILD, src/server/disk-walk-child.js, started over a planted tree of this run's own). THE THREE LAWS, each with a RED copy:
//   ① WITH NO LIMIT HANDED THERE IS NO WALK AND NO ITEM — dormant: no timer armed, the walk never asked; RED: a copy without the guard
//   ② A FIGURE NOT READ IS SAID AS NOT READ — the log names the reason, the last reading and its time; the episode neither opens nor
//      closes on it; RED: a copy that takes a walk not read for a nought (the episode closes on it)
//   ③ THE WORDS NEVER SAY SAFE OR HOW MUCH IS LEFT — about X of the Y the cluster allows outside the home; a pod over its limit is ended
//      by its cluster with every conversation in it; RED: a copy whose words say what is left
// and: the episode on at 70 %, off below 60 % (two named constants); the cadence from the measure; the stamp (PID 1's start); the walk by
// change time on its own file system; the words in zh + ja; the chart's one entry and the server's wiring.
import './scratch.mjs';
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DP = require(path.join(ROOT, 'src/disk-pressure.js'));
const W = require(path.join(ROOT, 'src/server/disk-pressure-watch.js'));
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; } else { fail++; console.log('  ✗ ' + m + (d === undefined ? '' : `\n    ${JSON.stringify(d).slice(0, 600)}`)); } };
function editAnchor(text, from, to, file) {
  const n = String(text).split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
}
const G = 2 ** 30;
const SCR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-diskp-'));
// a copy of the two modules (their relative layout kept), each edit anchored by name
const copyOf = (tag, edits = {}) => {
  const d = path.join(SCR, tag);
  for (const rel of ['src/disk-pressure.js', 'src/server/disk-pressure-watch.js']) {
    let t = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const [from, to] of edits[rel] || []) t = editAnchor(t, from, to, rel);
    fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t);
  }
  return { DP: require(path.join(d, 'src/disk-pressure.js')), W: require(path.join(d, 'src/server/disk-pressure-watch.js')) };
};
const todosStub = () => { const items = [], statuses = []; return { items, statuses, add: (k, it) => { items.push({ k, ...it }); return { id: 'i' + items.length }; }, get: () => ({ status: 'open' }), setStatus: (id, s) => statuses.push([id, s]) }; };
const logStub = () => { const lines = []; return { lines, warn: (s) => lines.push(String(s)) }; };

try {
  console.log('① no limit handed: no walk, no item (an install that is not a pod pays nothing and is told nothing)');
  {
    const lim = (v) => DP.limitOf({ VIBESPACE_DISK_LIMIT: v });
    ok(lim(String(20 * G)) === 20 * G && DP.limitOf({}) === null && [undefined, '', 'abc', '0', '-5', '1.5', '1e9'].every((v) => lim(v) === null), 'the limit is the chart\'s own number of bytes — anything else is no limit, never a guessed one');
    let asked = 0;
    const w0 = W.create({ env: {}, walk: () => { asked++; return Promise.resolve({ ok: true, bytes: 1, byTop: {}, ms: 1 }); }, startMs: () => 1 });
    w0.start(); await w0.tick();
    ok(asked === 0 && w0.state().limit === null && w0.state().walks === 0, 'LAW 1: with no limit handed the watch is DORMANT — started and ticked, it never walks', w0.state());
    const red = copyOf('law1', { 'src/server/disk-pressure-watch.js': [['  if (!limit) return dormant;', '  if (false) return dormant;']] });
    let redAsked = 0; const wr = red.W.create({ env: {}, walk: () => { redAsked++; return Promise.resolve({ ok: true, bytes: 1, byTop: {}, ms: 1 }); }, startMs: () => 1 });
    await wr.tick(); wr.stop();
    ok(redAsked === 1, 'RED (the dormant guard taken out, in a copy): an install with no limit walks its root all the same (the law above bites)');
  }

  console.log('② the episode: on at 70 %, off below 60 %, one item an episode; a figure not read is said as not read');
  {
    ok(DP.DISK_ON_PCT === 70 && DP.DISK_OFF_PCT === 60, 'the two named constants: on at 70 %, off below 60 % (a new default the owner is told of)');
    let st = null, opens = 0, closes = 0;
    for (const p of [50, 69, 70, 85, 65, 60, 59.9, 75]) { const r = DP.diskStep(st, { used: p / 100 * 20 * G, limit: 20 * G, at: 1 }); st = r.state; opens += r.open ? 1 : 0; closes += r.close ? 1 : 0; }
    ok(opens === 2 && closes === 1 && st.on === true && st.episode === 2, 'diskStep: 69 % nothing, 70 % opens, 85/65/60 % hold, 59.9 % closes, 75 % opens the next episode', st);
    ok(DP.diskStep({ on: true, episode: 1 }, { used: null, limit: 20 * G }).close === false && DP.diskStep(null, { used: 19 * G, limit: 0 }).open === false, 'a sample with no figure or no limit changes nothing');
    const todos = todosStub(), lg = logStub(), T0 = Date.UTC(2026, 11, 8, 20, 0, 0);
    const seq = [{ ok: true, bytes: 15 * G, byTop: { '/tmp': 12 * G, '/usr': 2 * G, '/var': 1 * G }, ms: 640 }, { ok: false, why: 'no answer in 120 s', ms: 120000 }, { ok: true, bytes: 11 * G, byTop: { '/tmp': 9 * G }, ms: 600 }];
    let t = T0;
    const wd = W.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => todos, log: lg, walk: () => Promise.resolve(seq.shift()), startMs: () => T0 - 3600000, now: () => (t += 60000) });
    await wd.tick();
    const s1 = wd.state();
    await wd.tick();
    const s2 = wd.state(), notReadLine = lg.lines.find((l) => /was not read/.test(l)) || '', statusesAt2 = todos.statuses.length;
    await wd.tick();
    const s3 = wd.state(); wd.stop();
    ok(todos.items.length === 1 && todos.items[0].k === W.INBOX_KEY && todos.items[0].origin === 'server' && /^The disk outside the home is 75% used — about 15\.0 of the 20\.0 GB its cluster allows this instance$/.test(todos.items[0].text) && s1.episode.on === true,
      'at 75 % ONE item opens: about 15.0 of the 20.0 GB its cluster allows this instance', { text: todos.items[0] && todos.items[0].text, s1 });
    ok(/^\[disk\] the disk outside the home was not read \(no answer in 120 s\) — the last reading: about 15\.0 of 20\.0 GB at 2026-12-08T20:01:00\.000Z$/.test(notReadLine) && s2.last.used === 15 * G && s2.notRead.why === 'no answer in 120 s' && s2.episode.on === true && statusesAt2 === 0 && !/\b0\.0 GB\b/.test(notReadLine),
      'LAW 2: a walk NOT READ is said with its reason, the last reading and its time — the figure kept, never a nought, the episode neither opened nor closed', { notReadLine, s2 });
    ok(s3.episode.on === false && todos.statuses.length === 1 && todos.statuses[0][1] === 'done' && todos.items.length === 1, 'the next walk read at 55 %: the episode closes and its item resolves itself — one item for the whole episode', { s3, statuses: todos.statuses });
    const red = copyOf('law2', { 'src/server/disk-pressure-watch.js': [['      if (!w || !w.ok) {   // LAW 2', '      if (!w || !w.ok) w = { ok: true, bytes: 0, byTop: {}, ms: 0 };\n      if (!w || !w.ok) {   // LAW 2']] });
    const rt = todosStub(), rseq = [{ ok: true, bytes: 15 * G, byTop: {}, ms: 1 }, { ok: false, why: 'no answer', ms: 1 }];
    const wr = red.W.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => rt, log: logStub(), walk: () => Promise.resolve(rseq.shift()), startMs: () => 1 });
    await wr.tick(); await wr.tick(); wr.stop();
    ok(rt.statuses.length === 1 && wr.state().last.used === 0, 'RED (a walk not read taken for a nought, in a copy): the episode closes on a figure nobody read (the law above bites)', wr.state());
    ok(/no reading yet/.test(DP.notReadLine({ why: 'x' })) && !/\b0\.0\b/.test(DP.notReadLine({ why: 'x' })), 'with no reading at all, «no reading yet» — never a nought');
  }

  console.log('③ the words: about X of the Y, never safe, never how much is left; the largest folders with a recipe; zh + ja');
  {
    const it = DP.diskItem({ pct: 95.2, used: 19 * G, limit: 20 * G, folders: [{ path: '/tmp', bytes: 15 * G }, { path: '/usr', bytes: 2 * G }, { path: '/var', bytes: 1 * G }, { path: '/root', bytes: 0.5 * G }, { path: '/srv', bytes: 0.1 * G }, { path: '/etc', bytes: 0.01 * G }] });
    const all = `${it.text}\n${it.detail}`, lines = it.detail.split('\n');
    const NEVER = /\bsafe\b|\bleft\b|remain|still free|free space|room for|until (?:the )?(?:limit|eviction)/i;
    ok(lines.includes('A pod over its limit is ended by its cluster, with every conversation in it.') && /about 19\.0 of the 20\.0 GB/.test(it.text) && lines.includes('- 15.0 GB · /tmp') && lines.includes('  temporary files of programs and conversations — a conversation can clear what it made there') && lines.filter((l) => /^- /.test(l)).length === 5 && /VibeSpace removes nothing here/.test(it.detail),
      'the item: about X of the Y its cluster allows; a pod over its limit is ended with every conversation in it; the five largest folders, a recipe for each known one; nothing removed', lines);
    ok(!NEVER.test(all), 'LAW 3: the words never say safe or how much is left', all.match(NEVER));
    const red = copyOf('law3', { 'src/disk-pressure.js': [["  say('A pod over its limit is ended by its cluster, with every conversation in it.',", "  say(`${gb(limit - used)} GB left before the limit — safe for now.`, 'x');\n  say('A pod over its limit is ended by its cluster, with every conversation in it.',"]] });
    const ri = red.DP.diskItem({ pct: 50, used: 10 * G, limit: 20 * G });
    ok(NEVER.test(`${ri.text}\n${ri.detail}`), 'RED (words that say what is left, in a copy): the census names them (the law above bites)');
    const dict = (m) => (m && m.default) || m, flat = (d) => (d && typeof d === 'object' && !Array.isArray(d) ? (d.strings || d) : {});
    const zh = flat(dict(require(path.join(ROOT, 'src/lib/i18n-zh.js')))), ja = flat(dict(require(path.join(ROOT, 'src/lib/i18n-ja.js'))));
    const keys = [it.i18n.text.key, ...it.i18n.detail.map((r) => r.key)].filter((k) => k && !k.startsWith('- {size} GB'));
    const miss = keys.filter((k) => !(k in zh) || !(k in ja));
    ok(keys.length >= 7 && miss.length === 0, 'every new line of the item has zh + ja', miss);
  }

  console.log('④ the cadence (the measure: a warm walk about 2 µs an entry) and the stamp (PID 1\'s start)');
  {
    const M = 60000;
    ok(DP.nextWaitMs({ used: 5 * G, limit: 20 * G, lastWalkMs: 650 }) === 15 * M && DP.nextWaitMs({ used: 10 * G, limit: 20 * G, lastWalkMs: 650 }) === 5 * M && DP.nextWaitMs({ used: 15 * G, limit: 20 * G, lastWalkMs: 20000 }) === 2000000 && DP.nextWaitMs({ used: null, limit: 20 * G }) === 15 * M && DP.CADENCE.firstMs === 3 * M && DP.WALK_TIMEOUT_MS === 120000,
      'every 15 min under half the limit, every 5 min at or above half, never sooner than 100 × the last walk (a 20 s walk waits 33 min); the first after 3 min; a walk bounded at 120 s');
    const stat = '1 (my (odd) init) S 0 1 1 0 -1 4194560 100 0 0 0 0 0 0 0 20 0 1 0 12345 104857600 100', procStat = 'cpu  1 2 3\nbtime 1700000000\nprocesses 9\n';
    const read = (f) => (f === '/proc/1/stat' ? stat : f === '/proc/stat' ? procStat : '');
    ok(W.containerStartMs(read) === 1700000000000 + 123450 && W.containerStartMs(() => { throw new Error('no proc'); }) === null && W.containerStartMs(() => 'garbage') === null, 'the stamp: PID 1\'s starttime (field 22, USER_HZ ticks, a name with parens read past) after btime; unread ⇒ null (no walk)');
  }

  console.log('⑤ the walk: by change time, on its own file system, in total and by top folder — its own child process');
  {
    const tree = path.join(SCR, 'root');
    const plant = (dir, n) => { fs.mkdirSync(dir, { recursive: true }); for (let i = 0; i < n; i++) fs.writeFileSync(path.join(dir, `f${i}`), 'x'.repeat(1500)); };
    plant(path.join(tree, 'usr', 'lib'), 20);   // the image's own: older than the stamp
    await new Promise((z) => setTimeout(z, 40));
    const since = Date.now();
    await new Promise((z) => setTimeout(z, 40));
    plant(path.join(tree, 'tmp', 'store', 'objects'), 30); plant(path.join(tree, 'var', 'cache'), 10);   // written after it
    const ch = spawnSync(process.execPath, [path.join(ROOT, 'src/server/disk-walk-child.js'), tree, String(since)], { encoding: 'utf8', timeout: 30000 });
    const w = (() => { try { return JSON.parse(ch.stdout); } catch { return null; } })() || { byTop: {} }, tops = Object.keys(w.byTop || {}).sort();
    ok(ch.status === 0 && w.entries === 30 + 10 + 5 && tops.join() === [path.join(tree, 'tmp'), path.join(tree, 'var')].join() && w.bytes > 0 && w.other === 0 && w.unread === 0 && w.seen === 20 + 2 + 30 + 10 + 5,
      'the walk child (<root> <since>) counts what was written since the stamp (40 files, the 5 folders made after it) and nothing of the older part; by top folder; one JSON line', { status: ch.status, ...w, byTop: tops, err: String(ch.stderr).slice(0, 200) });
    let threw = null; try { require(path.join(ROOT, 'src/server/disk-walk-child.js')); } catch (e) { threw = String((e && e.message) || e); }
    ok(/runs only as its own process/.test(String(threw)), 'the walk child throws when another process requires it (never the hub\'s)', threw);
    ok(W.walkRoot === undefined && /const WALKER = path\.join\(__dirname, 'disk-walk-child\.js'\);/.test(fs.readFileSync(path.join(ROOT, 'src/server/disk-pressure-watch.js'), 'utf8')), 'the watch holds no walk of its own: it starts the child by its path');
  }

  console.log('⑥ the chart hands the limit once, the server starts the watch beside its memory twin');
  {
    const chart = fs.readFileSync(path.join(ROOT, 'deploy/helm/vibespace-user/templates/main.yaml'), 'utf8'), server = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
    ok(/\{\{- if \$diskLimit \}\}[\s\S]{0,600}- name: VIBESPACE_DISK_LIMIT\n\s+valueFrom: \{ resourceFieldRef: \{ containerName: vibespace, resource: limits\.ephemeral-storage \} \}\n\s+\{\{- end \}\}/.test(chart) && chart.split('VIBESPACE_DISK_LIMIT').length === 2,
      'the chart renders VIBESPACE_DISK_LIMIT from the downward API, only when the release sets the limit');
    ok(/const diskPressure = require\('\.\/src\/server\/disk-pressure-watch\.js'\)\.create\(\{ getUserTodos: \(\) => userTodos, log: console \}\);[^\n]*\ndiskPressure\.start\(\);/.test(server), 'the server creates the watch and starts it (dormant with no limit handed)');
  }
} finally { fs.rmSync(SCR, { recursive: true, force: true }); }
console.log(`\n${fail ? '✗' : '✓'} test-disk-pressure: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
