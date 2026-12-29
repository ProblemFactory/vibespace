'use strict';
// ONE STOP OF THE STORE WRITER WITH A STORAGE THAT HANGS, on a thread of its own (scripts/test-store-writer-exit-hang.mjs; lane lg-store-writes, 主开发
// r18853 / r18881). The writer's exit blocks the thread it runs on, so each scene has its own and several run side by side: workerData =
// { dir (its folder, empty), writer (the writer module: the product's, or a copy), scene } → one message, what the stop did ({ error } if it threw)
// NOTHING HERE IS JUDGED BY THE MACHINE'S PACE (主开发 r19095: red on a hosted machine of four busy cores, whose healthy write took longer than the
// writer's second). THE CLOCK the writer is given is the scene's own (`clockOf`): it runs only while everything that is out is something the scene holds
// or makes slow. What is out it reads where the writer reads it, in each thread's shared cells: a job posted and not answered, its thread perhaps not
// begun. And «end» is noted before the answer can be read, for the exit ends a thread aside as soon as it has read it; «told» behind it
const WT = require('node:worker_threads'), { Worker, parentPort, workerData } = WT;
const fs = require('node:fs'), path = require('node:path');
const REPO = path.resolve(__dirname, '..', '..'), J = (x) => JSON.stringify(x);
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const PATIENCE = 120000;   // ms of the wall: how long anything waits for a fact that must come; it ends a scene that is broken, never one that is slow
const until = async (fn, what, ms = PATIENCE) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) throw new Error(`waited ${ms} ms for ${what}`); await new Promise((r) => setTimeout(r, 5)); } };

// the stand-in thread: each job of a file is noted at its begin, at its end (its file is touched no more, nobody can read the answer yet) and once the
// answer can be read («told»). It is held before the worker's answer while <dir>/hold-<name> stands, takes as many ms OF THE WRITER'S CLOCK as
// <dir>/slow-<name> says (more than its second), its begin lifts the hold of the file that <dir>/lifts-<name> names, it waits for an event
// («told late.json 2»: the second one) that <dir>/waits-<name> gives it, one a job, fails (EIO) as many times as <dir>/fail-<name> says, and its thread
// dies at its begin where <dir>/die-<name> stands. The worker answers into cells of its own, handed on behind the note. `starts`: ms the thread sleeps first
const STAND_TEXT = `'use strict';
const { parentPort, workerData } = require('worker_threads'); const fs = require('fs'), P = require('path');
const S = new Int32Array(workerData.sab), Z = new Int32Array(new SharedArrayBuffer(4)), CLK = new Int32Array(workerData.clk);
const OWN = new Int32Array(new SharedArrayBuffer(workerData.sab.byteLength)); OWN.set(S); let posts = null;
if (workerData.starts) Atomics.wait(Z, 0, 0, workerData.starts);
let failing = null; const at = (word, m) => P.join(P.dirname(m.file), word + P.basename(m.file));
const fsx = { ...fs, openSync: (p, ...a) => { if (failing && String(p).includes(failing)) throw Object.assign(new Error('the storage failed'), { code: 'EIO' }); return fs.openSync(p, ...a); } };
const note = (m, ev) => fs.appendFileSync(P.join(P.dirname(m.file), 'events'), ev + ' ' + P.basename(m.file) + '\\n');
const port = { on: (ev, fn) => parentPort.on(ev, ev !== 'message' ? fn : (m) => {
  if (!m || !m.file) { fn(m); return; }
  note(m, 'begin'); const hold = at('hold-', m); if (fs.existsSync(at('die-', m))) process.exit(7);
  const t0 = Date.now(), wait = (more, ms = 5) => { while (more() && Date.now() - t0 < ${PATIENCE}) Atomics.wait(Z, 0, 0, ms); };
  wait(() => fs.existsSync(hold));
  const says = (word) => { try { return fs.readFileSync(at(word, m), 'utf8'); } catch { return ''; } };
  if (says('lifts-')) { try { fs.unlinkSync(P.join(P.dirname(m.file), 'hold-' + says('lifts-'))); } catch { } }
  if (says('waits-')) { const q = JSON.parse(says('waits-')), [ev, name, n = 1] = String(q.shift() || '').split(' '); fs.writeFileSync(at('waits-', m), JSON.stringify(q));
    const seen = () => fs.readFileSync(P.join(P.dirname(m.file), 'events'), 'utf8').split('\\n').filter((l) => l === ev + ' ' + name).length; if (ev) wait(() => seen() < Number(n)); }
  if (says('slow-')) { const c0 = Atomics.load(CLK, 0); wait(() => Atomics.load(CLK, 0) - c0 < Number(says('slow-')), 2); }
  const left = Number(says('fail-'));
  if (left > 0) { fs.writeFileSync(at('fail-', m), String(left - 1)); failing = P.basename(m.file); }
  Atomics.store(S, 0, m.id); posts = []; fn(m); failing = null; note(m, 'end');
  new Uint8Array(S.buffer, 8).set(new Uint8Array(OWN.buffer, 8)); Atomics.store(S, 1, OWN[1]); Atomics.store(S, 0, 0); Atomics.notify(S, 1);
  const said = posts; posts = null; for (const x of said) parentPort.postMessage(x);
  note(m, 'told');
}), postMessage: (x) => (posts ? posts.push(x) : parentPort.postMessage(x)) };
require(${J(path.join(REPO, 'src/store-writer-worker.js'))}).serve(port, OWN, fsx);
`;
// the helper: steps [{ files: { name: text }, events: ['begin a.json 2'], stood, never: [name], lift: [name] }] — a step is over when its files hold their text
// and its events have come; with `stood`, when after that the exit STANDS WAITING on what hangs, too (a file on disk says nothing of it: its writer may not have
// looked yet). What is missing then is written down, its holds are lifted. `never` = what cannot come in
// a red while the hold stands, however long: it is waited for a moment (NEVER_MS), and only once everything else of the step is there
const NEVER_MS = 700;
const HELPER = `const { workerData: d } = require('worker_threads'); const fs = require('fs'), P = require('path'); const Z = new Int32Array(new SharedArrayBuffer(4));
Atomics.wait(new Int32Array(d.go), 0, 0);
const read = (n) => { try { return fs.readFileSync(P.join(d.dir, n), 'utf8'); } catch { return null; } };
const missing = (s) => [...Object.keys(s.files || {}).filter((n) => read(n) !== s.files[n]), ...(s.events || []).filter((e) => { const [ev, name, n = 1] = e.split(' '); return (read('events') || '').split('\\n').filter((l) => l === ev + ' ' + name).length < Number(n); })];
const wait = (more, ms) => { const t0 = Date.now(); while (more() && Date.now() - t0 < ms) Atomics.wait(Z, 0, 0, 5); };
const out = [];
for (const s of d.steps) { const never = new Set(s.never || []); wait(() => missing(s).some((n) => !never.has(n)), ${PATIENCE}); if (s.stood) wait(() => !Atomics.load(new Int32Array(d.stood), 0), ${PATIENCE}); if (never.size) wait(() => missing(s).length, ${NEVER_MS}); out.push(missing(s)); fs.writeFileSync(P.join(d.dir, 'steps'), JSON.stringify(out)); for (const n of s.lift) fs.unlinkSync(P.join(d.dir, 'hold-' + n)); }`;

/** one stop. `hang` = the files held; `slow`, `lifts`, `fail`, `waits`, `die` = the stand-in's others; `speed` = the writer's clock against the wall;
 *  `late` = the files whose write is meant to outlast the writer's second though nothing holds it (it waits for another's), and from which one on; `starts` = ms every thread of
 *  the writer sleeps before it hears anything: a machine that starts threads late;
 *  `dawdles` = the exit is slow to look on once a write that nothing holds is answered: { ms }, or { behind, until }: behind that file's answer, until that
 *  other's stands too;
 *  `stands` = { at, files, gone, never }: that clock stands `at` ms behind the stop's begin until these files are on disk and those gone (`never`: in a red
 *  they do not come: a moment of the wall in which nothing healthy is out); `signal` = the
 *  signal came so many ms (of that clock) before the exit began; `between` = a file whose write in flight ends before the last pass begins (what
 *  the shutdown does on its own thread in between); a change's `asks` = at its landing that file is asked for by name;
 *  `settled` = the changes on disk before anything hangs; `before` = the
 *  changes made while the hub serves (in flight when it stops); `owed` = those the stop finds; `again` = how often a landing changes its file
 *  once more; `removal` = a file whose removal is out when the stop begins; `steps` for the helper */
const stop = async (dir, SWx, { hang = [], slow = {}, lifts = {}, waits = {}, die = [], late = {}, starts = 0, dawdles = null, speed = 10, stands = null, signal = 0, between = null, fail = {}, settled = [], before = [], owed, steps, graceMs = 90000, removal = null, again = 0 }) => {
  const at = (n) => path.join(dir, n), said = [], STAND = at('stand.cjs'); fs.writeFileSync(STAND, STAND_TEXT);
  for (const [word, of] of Object.entries({ 'slow-': slow, 'lifts-': lifts, 'fail-': fail })) for (const n of Object.keys(of)) fs.writeFileSync(at(word + n), String(of[n]));
  for (const n of Object.keys(waits)) fs.writeFileSync(at('waits-' + n), J(waits[n])); for (const n of die) fs.writeFileSync(at('die-' + n), '1');
  // every thread the writer starts, as the writer knows it: what it was given (posted) against its count of answers (its cells)
  const clk = new Int32Array(new SharedArrayBuffer(4)), stood = new Int32Array(new SharedArrayBuffer(4)), out = new Set(), given = new Map(); let fresh = false;   // fresh: a healthy job was given out since the exit last looked with none out
  WT.Worker = class extends Worker {
    constructor(file, o = {}) { const mine = file === STAND; super(file, mine ? { ...o, workerData: { ...o.workerData, clk: clk.buffer, starts } } : o); if (mine) { this.cells = new Int32Array(o.workerData.sab); this.jobs = []; out.add(this); this.once('exit', () => out.delete(this)); } }
    postMessage(m, ...a) { if (this.jobs && m && m.file) { const n = path.basename(m.file); this.jobs.push(n); Atomics.store(stood, 0, 0); if (!held(n)) fresh = true; given.set(n, (given.get(n) || 0) + 1); } return super.postMessage(m, ...a); }
    terminate() { out.delete(this); return super.terminate(); }
  };
  const flying = () => [...out].flatMap((t) => t.jobs.slice(Atomics.load(t.cells, 1)));
  const held = (n) => n in slow || given.get(n) >= late[n] || die.includes(n) || fs.existsSync(at('hold-' + n));   // meant to take its time
  // the exit stands: it waits on the cells of a thread whose job is held, and nothing healthy is out. So from there to the next job it gives out
  const realWait = Atomics.wait;
  Atomics.wait = (ia, ...a) => { if ([...out].some((t) => t.cells.buffer === ia.buffer && t.jobs.slice(Atomics.load(t.cells, 1)).some(held)) && flying().every(held)) Atomics.store(stood, 0, 1); return realWait(ia, ...a); };
  // the clock: the wall's, times `speed`, while nothing healthy is out (`stands` as said above)
  let began = null, v = 0, last = performance.now(), wasOut = false, over = !stands, idle = 0, since = null;
  const dawdle = () => {
    const Z = new Int32Array(new SharedArrayBuffer(4)), t0 = Date.now(); if (dawdles.ms) realWait(Z, 0, 0, dawdles.ms);
    if (dawdles.until && given.has(dawdles.behind)) while (flying().includes(dawdles.until) && Date.now() - t0 < PATIENCE) realWait(Z, 0, 0, 5);
    last = performance.now();
  };
  const clock = () => {
    if (dawdles && fresh && flying().every(held)) { fresh = false; dawdle(); }
    const t = performance.now(); let healthy = flying().some((n) => !held(n)); since = healthy ? since ?? t : null; if (healthy && t - since > PATIENCE) healthy = false;   // (a thread that never answers is the scene's end, not its hang)
    let d = healthy || wasOut ? 0 : (t - last) * speed;
    if (!over && began !== null && v + d > began + stands.at) {
      over = (stands.files || []).every((n) => fs.existsSync(at(n))) && (stands.gone || []).every((n) => !fs.existsSync(at(n))) || (!healthy && !wasOut && (idle += t - last) > (stands.never ? NEVER_MS : PATIENCE));
      if (!over) d = Math.max(0, began + stands.at - v);
    }
    last = t; wasOut = healthy; v += d; Atomics.store(clk, 0, Math.floor(v)); return v;
  };
  const w = SWx.create({ log: { warn: (l) => said.push(String(l)) }, workerPath: STAND, graceMs, now: clock });
  const go = new SharedArrayBuffer(4), helper = new Worker(HELPER, { eval: true, workerData: { go, dir, steps, stood: stood.buffer } });
  let more = again; const change = ([n, text, o = {}]) => w.dirty(at(n), { name: n, produce: () => { if (o.mark) fs.writeFileSync(at(o.mark), '1'); return o.append ? { append: text } : text + (again ? more : ''); }, debounceMs: 0, ...(again ? { onWritten: (good) => { if (good && more > 0) { more--; change([n, text, o]); } } } : {}), ...(o.asks ? { onWritten: () => { asked.push(...w.flushSync([at(o.asks)]).left.map((x) => x.why)); fs.writeFileSync(at('asked'), '1'); } } : {}), ...o.opts }), asked = [];
  try {
    await new Promise((r, j) => { helper.once('online', r); helper.once('error', j); });
    let removed = null;
    for (const c of settled) change(c); for (const c of settled) await until(() => !w.pending(at(c[0])), `${c[0]} on disk`);
    for (const n of hang) fs.writeFileSync(at('hold-' + n), '1');
    if (removal) { fs.writeFileSync(at(removal), 'pid'); w.removeAfter(at(removal), { answer: (r) => { removed = { ...r, there: fs.existsSync(at(removal)) }; } }); }
    for (const c of before) change(c);
    const events = () => (read(at('events')) || '').split('\n').filter((l) => l && !l.startsWith('told '));
    for (const n of removal ? [removal] : before.map((c) => c[0])) await until(() => events().includes(`begin ${n}`), `${n} in flight`);
    if (signal) w.noteSignal({ at: clock() - signal });
    began = clock(); w.beginExit(); for (const c of owed) change(c);   // the exit has begun: no timer of the writer takes them
    Atomics.store(new Int32Array(go), 0, 1); Atomics.notify(new Int32Array(go), 0);
    const first = w.exitFlush({ only: 'rank0' }), atFirst = { left: first.left.map((x) => x.name), steps: (JSON.parse(read(at('steps')) || '[]')).length, onDisk: owed.map(([n]) => n).filter((n) => read(at(n)) !== null) };
    fs.writeFileSync(at('first-over'), '1');
    if (between) { const Z = new Int32Array(new SharedArrayBuffer(4)), t0 = Date.now(); while (flying().includes(between) && Date.now() - t0 < PATIENCE) Atomics.wait(Z, 0, 0, 5); }
    const last = w.exitFlush({ debtMs: 0 }); fs.writeFileSync(at('over'), '1');
    const files = Object.fromEntries([...before, ...owed].map(([n]) => [n, read(at(n))]));
    return { missing: JSON.parse(read(at('steps')) || '[]'), atFirst, left: last.all.left.map((x) => x.name), files, events: events(), asked, removed, there: removal ? fs.existsSync(at(removal)) : null, line: said.filter((l) => l.startsWith('[store-write] exit')).join(' | '), waits: said.filter((l) => / pass.* waited /.test(l)).map((l) => l.replace(/\d+\.\d s/, 'N s')) };
  } finally { WT.Worker = Worker; Atomics.wait = realWait; try { w.stop(); } catch { } try { await helper.terminate(); } catch { } }
};
if (parentPort && workerData && workerData.scene) stop(workerData.dir, require(workerData.writer), workerData.scene).then((r) => parentPort.postMessage(r), (e) => parentPort.postMessage({ error: String((e && e.stack) || e) }));
module.exports = { stop };
