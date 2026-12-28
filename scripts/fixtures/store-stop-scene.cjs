'use strict';
// ONE STOP OF THE STORE WRITER WITH A STORAGE THAT HANGS, on a thread of its own (scripts/test-store-writer-exit-hang.mjs; lane lg-store-writes, 主开发
// r18853 / r18881). The writer's exit blocks the thread it runs on, so each scene has its own and several run side by side: workerData =
// { dir (its folder, empty), writer (the writer module: the product's, or a copy), scene } → one message, what the stop did ({ error } if it threw)
const { Worker, parentPort, workerData } = require('node:worker_threads');
const fs = require('node:fs'), path = require('node:path');
const REPO = path.resolve(__dirname, '..', '..'), J = (x) => JSON.stringify(x);
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const until = async (fn, what, ms = 10000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) throw new Error(`waited ${ms} ms for ${what}`); await new Promise((r) => setTimeout(r, 5)); } };

// the stand-in thread: each job of a file is noted at its begin and its end; it is held before the worker's answer while <dir>/hold-<name> stands,
// takes as many ms as <dir>/slow-<name> says (more than the writer's second), its begin lifts the hold of the file that <dir>/lifts-<name> names, it
// waits for an event («end late.json 2»: the second end) that <dir>/waits-<name> gives it, one a job, fails (EIO) as many times as <dir>/fail-<name>
// says, and its thread dies at its begin where <dir>/die-<name> stands
const STAND_TEXT = `'use strict';
const { parentPort, workerData } = require('worker_threads'); const fs = require('fs'), P = require('path');
const S = new Int32Array(workerData.sab), Z = new Int32Array(new SharedArrayBuffer(4));
let failing = null; const at = (word, m) => P.join(P.dirname(m.file), word + P.basename(m.file));
const fsx = { ...fs, openSync: (p, ...a) => { if (failing && String(p).includes(failing)) throw Object.assign(new Error('the storage failed'), { code: 'EIO' }); return fs.openSync(p, ...a); } };
const note = (m, ev) => fs.appendFileSync(P.join(P.dirname(m.file), 'events'), ev + ' ' + P.basename(m.file) + '\\n');
const port = { on: (ev, fn) => parentPort.on(ev, ev !== 'message' ? fn : (m) => {
  if (!m || !m.file) { fn(m); return; }
  note(m, 'begin'); const hold = at('hold-', m); if (fs.existsSync(at('die-', m))) process.exit(7);
  for (let k = 0; k < 6000 && fs.existsSync(hold); k++) Atomics.wait(Z, 0, 0, 5);
  const says = (word) => { try { return fs.readFileSync(at(word, m), 'utf8'); } catch { return ''; } };
  if (says('lifts-')) { try { fs.unlinkSync(P.join(P.dirname(m.file), 'hold-' + says('lifts-'))); } catch { } }
  if (says('waits-')) { const q = JSON.parse(says('waits-')), [ev, name, n = 1] = String(q.shift() || '').split(' '); fs.writeFileSync(at('waits-', m), JSON.stringify(q));
    const seen = () => fs.readFileSync(P.join(P.dirname(m.file), 'events'), 'utf8').split('\\n').filter((l) => l === ev + ' ' + name).length; for (let k = 0; ev && k < 2000 && seen() < Number(n); k++) Atomics.wait(Z, 0, 0, 5); }
  if (says('slow-')) Atomics.wait(Z, 0, 0, Number(says('slow-')));
  const left = Number(says('fail-'));
  if (left > 0) { fs.writeFileSync(at('fail-', m), String(left - 1)); failing = P.basename(m.file); }
  fn(m); failing = null; note(m, 'end');
}), postMessage: (x) => parentPort.postMessage(x) };
require(${J(path.join(REPO, 'src/store-writer-worker.js'))}).serve(port, S, fsx);
`;
// the helper: steps [{ files: { name: text }, lift: [name] }] — a step is over when its files hold their text (or its backstop ran out): what is missing
// then is written down, its holds are lifted (`after` ms later, where the step says so)
const HELPER = `const { workerData: d } = require('worker_threads'); const fs = require('fs'), P = require('path'); const Z = new Int32Array(new SharedArrayBuffer(4));
Atomics.wait(new Int32Array(d.go), 0, 0);
const missing = (files) => Object.keys(files).filter((n) => { try { return fs.readFileSync(P.join(d.dir, n), 'utf8') !== files[n]; } catch { return true; } });
const out = [];
for (const s of d.steps) { const t0 = Date.now(); let m = missing(s.files); while (m.length && Date.now() - t0 < d.backstop) { Atomics.wait(Z, 0, 0, 5); m = missing(s.files); } out.push(m); if (s.after) Atomics.wait(Z, 0, 0, s.after); fs.writeFileSync(P.join(d.dir, 'steps'), JSON.stringify(out)); for (const n of s.lift) fs.unlinkSync(P.join(d.dir, 'hold-' + n)); }`;

/** one stop. `hang` = the files held; `slow`, `lifts`, `fail`, `waits`, `die` = the stand-in's others; `speed` = the writer's clock against the wall;
 *  `stands` = { at, files, wall }: that clock stands `at` ms behind the stop's begin until these files are on disk (`wall` ms at the longest); `signal` = the
 *  signal came so many ms (of that clock) before the exit began; `between` = a file whose write in flight ends before the last pass begins (what
 *  the shutdown does on its own thread in between); a change's `asks` = at its landing that file is asked for by name;
 *  `settled` = the changes on disk before anything hangs; `before` = the
 *  changes made while the hub serves (in flight when it stops); `owed` = those the stop finds; `again` = how often a landing changes its file
 *  once more; `removal` = a file whose removal is out when the stop begins; `steps` for the helper; `backstop` (ms): long where the law holds, short in a red (whose files never come while the hold stands) */
const stop = async (dir, SWx, { hang = [], slow = {}, lifts = {}, waits = {}, die = [], speed = 10, stands = null, signal = 0, between = null, fail = {}, settled = [], before = [], owed, steps, backstop = 20000, graceMs = 90000, removal = null, again = 0 }) => {
  const at = (n) => path.join(dir, n), said = [], t0 = performance.now(), STAND = at('stand.cjs'); fs.writeFileSync(STAND, STAND_TEXT);
  for (const [word, of] of Object.entries({ 'slow-': slow, 'lifts-': lifts, 'fail-': fail })) for (const n of Object.keys(of)) fs.writeFileSync(at(word + n), String(of[n]));
  for (const n of Object.keys(waits)) fs.writeFileSync(at('waits-' + n), J(waits[n])); for (const n of die) fs.writeFileSync(at('die-' + n), '1');
  let began = null, stood = 0, over = !stands;   // the clock: the wall's, times `speed`, less what it stood
  const clock = () => {
    const t = (performance.now() - t0) * speed - stood; if (over || began === null || t - began <= stands.at) return t;
    over = stands.files.every((n) => fs.existsSync(at(n))) || (stood + t - began - stands.at) / speed > (stands.wall || 20000);
    if (over) return t; stood += t - began - stands.at; return began + stands.at;
  };
  const w = SWx.create({ log: { warn: (l) => said.push(String(l)) }, workerPath: STAND, graceMs, now: clock });
  const go = new SharedArrayBuffer(4), helper = new Worker(HELPER, { eval: true, workerData: { go, dir, steps, backstop } });
  let more = again; const change = ([n, text, o = {}]) => w.dirty(at(n), { name: n, produce: () => { if (o.mark) fs.writeFileSync(at(o.mark), '1'); return o.append ? { append: text } : text + (again ? more : ''); }, debounceMs: 0, ...(again ? { onWritten: (good) => { if (good && more > 0) { more--; change([n, text, o]); } } } : {}), ...(o.asks ? { onWritten: () => { asked.push(...w.flushSync([at(o.asks)]).left.map((x) => x.why)); fs.writeFileSync(at('asked'), '1'); } } : {}), ...o.opts }), asked = [];
  try {
    await new Promise((r, j) => { helper.once('online', r); helper.once('error', j); });
    let removed = null;
    for (const c of settled) change(c); for (const c of settled) await until(() => !w.pending(at(c[0])), `${c[0]} on disk`);
    for (const n of hang) fs.writeFileSync(at('hold-' + n), '1');
    if (removal) { fs.writeFileSync(at(removal), 'pid'); w.removeAfter(at(removal), { answer: (r) => { removed = { ...r, there: fs.existsSync(at(removal)) }; } }); }
    for (const c of before) change(c);
    const events = () => (read(at('events')) || '').split('\n').filter(Boolean);
    for (const n of removal ? [removal] : before.map((c) => c[0])) await until(() => events().includes(`begin ${n}`), `${n} in flight`);
    if (signal) w.noteSignal({ at: clock() - signal });
    began = clock(); w.beginExit(); for (const c of owed) change(c);   // the exit has begun: no timer of the writer takes them
    Atomics.store(new Int32Array(go), 0, 1); Atomics.notify(new Int32Array(go), 0);
    const first = w.exitFlush({ only: 'rank0' }), atFirst = { left: first.left.map((x) => x.name), steps: (JSON.parse(read(at('steps')) || '[]')).length, onDisk: owed.map(([n]) => n).filter((n) => read(at(n)) !== null) };
    fs.writeFileSync(at('first-over'), '1');
    if (between) { const Z = new Int32Array(new SharedArrayBuffer(4)); for (let k = 0; k < 2000 && !events().includes(`end ${between}`); k++) Atomics.wait(Z, 0, 0, 5); }
    const last = w.exitFlush({ debtMs: 0 }); fs.writeFileSync(at('over'), '1');
    const files = Object.fromEntries([...before, ...owed].map(([n]) => [n, read(at(n))]));
    return { missing: JSON.parse(read(at('steps')) || '[]'), atFirst, left: last.all.left.map((x) => x.name), files, events: events(), asked, removed, there: removal ? fs.existsSync(at(removal)) : null, line: said.filter((l) => l.startsWith('[store-write] exit')).join(' | '), waits: said.filter((l) => / pass.* waited /.test(l)).map((l) => l.replace(/\d+\.\d s/, 'N s')) };
  } finally { try { w.stop(); } catch { } try { await helper.terminate(); } catch { } }
};
if (parentPort && workerData && workerData.scene) stop(workerData.dir, require(workerData.writer), workerData.scene).then((r) => parentPort.postMessage(r), (e) => parentPort.postMessage({ error: String((e && e.stack) || e) }));
module.exports = { stop };
