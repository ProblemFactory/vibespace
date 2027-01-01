#!/usr/bin/env node
// test-job-log-reads — 主开发 r11030 (1) / r11096, lane bl-jobs: THE LOG's READS LEAVE THE LOOP. A person's data folder can stand on a
// network file system, where a stat, an open and a read on the loop are a hold the person feels. The three readers of a run's
// current.log in src/jobs.js — the until scan's cursor read, the tail a show / poll / the panel serves (logTailOf, read before the
// snapshot), the last line kept at a run's end (_lastLineRead / _keepLastLine) — go by the runtime's asynchronous calls through ONE
// bounded line a job (_logAsk). Driven in process over a STAND-IN FILE LAYER (the engine's `logFs` seam) and over the REAL reader on
// real files; each law with its red, the red a copy of the engine (scripts/mutant-copy.mjs) missing that law. No leg waits on a
// sleep: each waits on its FACT, bounded (waitFact).
//   ① A HELD READ holds no turn of the loop (RED: the release's synchronous reader)
//   ② (b) NOT READ IS NEVER EMPTY (RED: '' for a failed read)
//   ③ (c) A LOG THAT SHRANK OR CHANGED ITS FILE is read again ONCE, then SAID (RED: the first window taken)
//   ④ (d) ONE JOB's READS ONE AT A TIME, IN ORDER; an end met during a read (REDs: no line of reads; no read after the end)
//   ⑤ (e) NO READ STARTS FOR A WAITER THAT HAS LEFT (RED: never asked)
//   ⑥ r11096 MUST A: NOTHING READ BEFORE A CLEAR IS KEPT OR SERVED AFTER IT — the table, 3 readers × 3 moments (RED: this tip's keep)
//   ⑦ r11096 R1: A STALLED DISK — answered at a said bound, no second read behind one out, a named count out across all jobs, the
//      line bounded, a late answer dropped, the other jobs judged meanwhile (REDs: no bound; no count across jobs)
//   ⑧ r11096 R4: THE ANSWER's TAIL IS THE ANSWER's RUN (RED: the run's move unread)
//   ⑨ r11096 R2 + R3: «not read» kept in the run history and the archived list; a last line never read is read again or said
//   ⑩ r11096 R6: the windows (a log larger than both, a character cut at the window's start — RED: the cut served), the until scan's
//      stale guards and its one read a run, the rotated branch, the REAL reader's roads; R7: the scan's chain ends in a catch
//   ⑪ r11096 MUST B: THE CENSUS — no script (and no route) asks a snapshot for a tail without a read, except where it asserts «not read»
// Run: node scripts/test-job-log-reads.mjs
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { trackedFiles } from './tracked-files.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { JobManager } = require(path.join(ROOT, 'src/jobs.js'));
const M = require(path.join(ROOT, 'src/job-model.js'));

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
function editAnchor(text, from, to, file) {
  const n = String(text).split(String(from)).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 100)} — found ${n} times, one meant: the copy is built over what stands`);
  return String(text).replace(from, to);
}
/** WAIT ON THE FACT (r11096 R6: no wait on a sleep) — true once `fn()` holds, false at the bound */
const waitFact = async (fn, ms = 3000) => { const t0 = Date.now(); for (;;) { try { if (fn()) return true; } catch { } if (Date.now() - t0 > ms) return false; await new Promise((r) => setImmediate(r)); } };
const turn = () => new Promise((r) => { const t0 = performance.now(); setImmediate(() => r(performance.now() - t0)); });
const dirs = [];
const mkDir = (name) => { const d = scratch(name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(path.join(d, 'bin'), { recursive: true }); dirs.push(d); return d; };
process.on('exit', () => { for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
const T0 = Date.now();
// the asker's bound is an UNREF'd timer (the hub never stays up for it): while a leg awaits a stalled read, this one handle keeps the
// suite's own process turning until the bound answers (a process with nothing else would end at the await)
const keepAlive = setInterval(() => { }, 60000);
process.on('exit', () => clearInterval(keepAlive));

/** THE STAND-IN FILE LAYER: `files` path → { buf, ino, sizes?: [the handle's stat sizes, in turn], after?: [the path's stats after the
 *  read, in turn], fail?: an error code for open, readFail?: an error code for read }. `hold(path, tag)` holds an open until it
 *  resolves (a promise that never resolves = a disk that never answers). Counts opens, reads alive at once (their most) and closes */
function standIn(files, { hold = null } = {}) {
  const L = { opens: 0, live: 0, most: 0, closes: 0 };
  const enoent = () => Object.assign(new Error('ENOENT: no such file'), { code: 'ENOENT' });
  L.open = async (p) => {
    L.opens++; L.live++; L.most = Math.max(L.most, L.live);
    const tag = L.opens, f = files.get(p);   // the file AS IT STOOD when the read began
    try {
      if (hold) await hold(p, tag);
      if (!f) throw enoent();
      if (f.fail) throw Object.assign(new Error(`${f.fail}: the stand-in's failure`), { code: f.fail });
    } catch (e) { L.live--; throw e; }
    const buf = f.buf, ino = f.ino;
    return {
      stat: async () => ({ size: f.sizes && f.sizes.length ? f.sizes.shift() : buf.length, ino, dev: 1 }),
      read: async (b, off, len, pos) => { if (f.readFail) throw Object.assign(new Error(f.readFail), { code: f.readFail }); const n = Math.max(0, Math.min(len, buf.length - pos)); if (n) buf.copy(b, off, pos, pos + n); return { bytesRead: n, buffer: b }; },
      close: async () => { L.live--; L.closes++; },
    };
  };
  L.stat = async (p) => { const f = files.get(p); if (!f) throw enoent(); if (f.after && f.after.length) { const a = f.after.shift(); if (a.gone) throw Object.assign(new Error(a.gone), { code: a.gone }); return a; } return { size: f.buf.length, ino: f.ino, dev: 1 }; };
  return L;
}
const gates = () => { const m = new Map(); const g = (tag) => m.get(tag) || m.set(tag, (() => { let r; const p = new Promise((x) => { r = x; }); return { p, r }; })()).get(tag); return g; };
const syncStandIn = (files, ms) => ({
  statSync: (p) => { const end = Date.now() + ms; while (Date.now() < end) { /* the hold: a stat on a mount that does not answer */ } return { size: files.get(p).buf.length }; },
  openSync: () => 7, closeSync: () => { },
  readSync: (fd, b, off, len, pos) => { const f = [...files.values()][0]; const n = Math.max(0, Math.min(len, f.buf.length - pos)); f.buf.copy(b, off, pos, pos + n); return n; },
});
const policy = { doneAfterHours: 24, failedAfterDays: 7 };
const engineOf = (Mod, dir, logFs, extra = {}) => new Mod.JobManager({ dataDir: dir, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, logFs, ...extra });
const started = (J) => { J.init(); for (const t of J._timers || []) clearInterval(t); return J; };   // ready, its timers off
const mkJob = (id, extra = {}) => ({ id, kind: 'task', name: 'made-up ' + id.slice(-2), note: '', state: 'up', desiredUp: true, owner: {}, access: { view: 'all', control: 'session' }, interaction: { pending: null, answers: [] }, runs: [{ startedAt: T0 - 60e3, trigger: 'manual' }], createdAt: T0 - 60e3, ...extra });
const logOf = (J, job, run = job.runs[job.runs.length - 1]) => path.join(J._ctlDir(job, run.startedAt), 'current.log');
const lines = (n, tag = 'line') => Buffer.from(Array.from({ length: n }, (_, i) => `${tag} ${i + 1}`).join('\n') + '\n');

// THE COPIES (each one law missing) — built once over the product as it stands
const MJ = mutantCopies('job-log-reads', ROOT);
const jsrc = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
const F = 'src/jobs.js';
const ASK_TAIL = "      const r = await this._logAsk(job, () => this._logWindow(logPath, { max: 16384 }), { left });\n";
const SYNC_READER = "  _logWindowSync(logPath, { max }) { const LF = this.d.logFsSync; const st = LF.statSync(logPath); const len = Math.min(st.size, max); const fd = LF.openSync(logPath, 'r'); const buf = Buffer.alloc(len); let got = 0; try { got = LF.readSync(fd, buf, 0, len, st.size - len); } finally { LF.closeSync(fd); } return { ok: true, buf, got, pos: st.size - len, size: st.size }; }\n";
const copy = (edits) => MJ.load(F, edits.reduce((t, [a, b]) => editAnchor(t, a, b, F), jsrc));
const C = {
  sync: copy([[ASK_TAIL, "      const r = (left && left()) ? { left: true } : this._logWindowSync(logPath, { max: 16384 });   // MUTANT: the release's synchronous reader\n"], ['  async logTailOf(job, { tail = 0, left = null } = {}) {\n', SYNC_READER + '  async logTailOf(job, { tail = 0, left = null } = {}) {\n']]),
  empty: copy([['        if (!r.ok) return { notRead: r.words };\n', "        if (!r.ok) return { text: '' };   // MUTANT: the release's catch — a failed read answered as an empty window\n"]]),
  once: copy([['        if (!why) return { ok: true, buf, got, pos, size: st.size };\n', '        return { ok: true, buf, got, pos, size: st.size };   // MUTANT: the first window taken as read\n']]),
  noLine: copy([['    while (!line.out && line.waiting.length) {\n', '    while (line.waiting.length) {   // MUTANT: a read started behind one out\n']]),
  noEnd: copy([['      const now = lastRun(), moved = now !== run, ended = !endedBefore && !!run.endedAt;\n', '      const now = lastRun(), moved = now !== run, ended = false;   // MUTANT: no read after an end met during the read\n']]),
  noLeft: copy([['      if (gone) { a.answer({ left: true }); continue; }\n', '      // MUTANT: a waiter that left is read for\n']]),
  keepAfterClear: copy([['      if (clearMarkOf(job) !== clear0 || coveredByClear(job, run)) return;   // MUST A: cleared while it was out — nothing kept\n', '      // MUTANT (this tip 7678a7119): a clear met while the read was out is not looked at\n']]),
  noBound: copy([['bound = boundMs != null ? boundMs : (this.d.logReadBoundMs || LOG_READ_BOUND_MS);', 'bound = 1e9;   // MUTANT (this tip): no bound']]),
  noCap: copy([['    const most = this.d.logReadsOutMax || LOG_READS_OUT_MAX;\n', '    const most = Infinity;   // MUTANT (this tip): no count across jobs\n']]),
  firstStamp: copy([['const coveredByClear = (job, run) => { const m = clearMarkOf(job); return m > 0 && !((Number(run && run.startedAt) || 0) > m); };', 'const coveredByClear = (job, run) => !!(job && job.clearedAt) && !((Number(run && run.startedAt) || 0) > job.clearedAt);   // MUTANT (this tip 8abd00067): the FIRST stamp only']]),
  atTimer: copy([['      a.timer = setTimeout(() => { const waited = line.waiting.includes(a); setImmediate(() => {', '      a.timer = setTimeout(() => { const waited = line.waiting.includes(a); [0].forEach(() => {   // MUTANT (8abd00067): the verdict AT the timer, before this turn\'s I/O']]),
  waitAtVerdict: copy([['      a.timer = setTimeout(() => { const waited = line.waiting.includes(a); setImmediate(() => {', '      a.timer = setTimeout(() => { setImmediate(() => { const waited = line.waiting.includes(a);   // MUTANT (this tip bc36b5910): «still waiting» read at the deferred verdict']]),
  doorKept: copy([["    if (!r.ok) return { notRead: r.words, ...(r.code === 'EWAITED' || r.code === 'ELINE' ? { waited: true } : {}) };\n", "    if (!r.ok) return { notRead: r.words, ...(r.code === 'EWAITED' ? { waited: true } : {}) };   // MUTANT (this tip bc36b5910): a refusal at the door kept «not read»\n"]]),
  keepWaited: copy([['      if (asked >= (this.d.logOwedPerSweep || LOG_OWED_PER_SWEEP)) return;\n', '      // MUTANT (this tip): every owed run asked at once\n'], ['      if (l && l.waited) { delete run._lastAsked; return; }   // r11226 S2: «not read» is kept only for a read that was OUT — this one only waited: owed again\n', '      // MUTANT (this tip): a read that only waited is kept «not read» for good\n']]),
  sameJob: copy([['        if (w && w.size) for (const j of [...w]) { if (j === id) continue; w.delete(j); this._logPump(j); }\n        if (w) w.delete(id);\n        this._logPump(id);\n', '        this._logPump(id);   // MUTANT (this tip): the same job first\n        if (w && w.size) for (const j of [...w]) { w.delete(j); this._logPump(j); }\n']]),
  noMove: copy([["      if (!moved && !ended) {\n", "      if (!ended) {   // MUTANT: the run's move unread\n"]]),
  cutChar: copy([['        const from = r.pos > 0 ? wholeCharStart(r.buf, r.got) : 0;   // R6', '        const from = 0;   // MUTANT: a window served from inside a character — R6']]),
};

console.log('① a HELD read holds no turn of the loop');
{
  const dir = mkDir('job-log-reads-held');
  let release = null; const held = new Promise((r) => { release = r; });
  const files = new Map(), LF = standIn(files, { hold: () => held });
  const J = engineOf({ JobManager }, dir, LF), job = mkJob('jb-1e1d0001'); J.jobs.set(job.id, job);
  files.set(logOf(J, job), { buf: lines(40), ino: 11 });
  const pending = J.logTailOf(job, { tail: 3 });
  const turns = []; const t0 = performance.now();
  while (performance.now() - t0 < 300) turns.push(await turn());
  release();
  const lt = await pending;
  const most = turns.reduce((m, t) => (t > m ? t : m), 0);
  ok(gateOf(turns.length > 20) && most < 100, 'the tail held 300 ms by the file layer: the loop kept turning (' + turns.length + ' turns, the longest ' + most.toFixed(1) + ' ms) while the read was held', { most, n: turns.length });
  ok(verdictOf(!!lt && lt.text === lines(40).toString('utf-8').split('\n').slice(-3).join('\n')), 'the held tail answers the log\'s last lines whole when it lands', lt);
  const dirR = mkDir('job-log-reads-held-red'), filesR = new Map();
  const JR = engineOf(C.sync, dirR, standIn(filesR), { logFsSync: syncStandIn(filesR, 150) }), jobR = mkJob('jb-1e1d0002'); JR.jobs.set(jobR.id, jobR);
  filesR.set(logOf(JR, jobR), { buf: lines(40), ino: 12 });
  const watch = turn(); const pr = JR.logTailOf(jobR, { tail: 3 }); const waited = await watch; await pr;
  ok(gateOf(waited >= 120), 'RED (the release\'s synchronous reader, a copy): the loop\'s turn waited ' + waited.toFixed(0) + ' ms for the held stat', { waited });
}

console.log('② (b) NOT READ IS NEVER EMPTY');
{
  const dir = mkDir('job-log-reads-notread');
  const files = new Map(), LF = standIn(files);
  const J = engineOf({ JobManager }, dir, LF), job = mkJob('jb-2b2b0001'); J.jobs.set(job.id, job);
  files.set(logOf(J, job), { buf: lines(5), ino: 21, fail: 'EIO' });
  const lt = await J.logTailOf(job, { tail: 5 });
  ok(verdictOf(!!lt && /could not be read \(EIO\)/.test(lt.notRead || '') && lt.text === undefined), 'a tail whose read FAILED answers its own words (EIO), never a window', lt);
  const snap = J.snapshot(job, { tail: 5, logRead: lt });
  ok(verdictOf(snap.logTail === null && /could not be read \(EIO\)/.test(snap.logNotRead || '')), 'the snapshot carries it: logTail null and logNotRead says why — never \'\' («no output»)', { logTail: snap.logTail, logNotRead: snap.logNotRead });
  const view = M.agentJobView(snap, { mine: true }), granted = M.grantedJobView(M.agentJobView(snap, { mine: false }));
  ok(verdictOf(view.logNotRead === snap.logNotRead && granted.logNotRead === snap.logNotRead), 'the agent\'s view and a grant\'s view keep the words', { view: view.logNotRead, granted: granted.logNotRead });
  const none = J.snapshot(job, { tail: 5 });
  ok(verdictOf(none.logTail === null && /not read for this answer/.test(none.logNotRead || '')), 'a snapshot asked a tail with none read for it says so (no read on the loop, never empty)', { logNotRead: none.logNotRead });
  job.untilOutput = 'READY';
  J._untilScan(job, job.runs[0]); await waitFact(() => !job.runs[0]._untilReading);
  J._untilScan(job, job.runs[0]); await waitFact(() => !job.runs[0]._untilReading);
  const said = J.events.filter((e) => e.jobId === job.id && /until-marker scan: the log could not be read \(EIO\)/.test(e.what));
  ok(verdictOf(said.length === 1 && !job._untilCursor && !job._untilHit), 'the until scan\'s failed read is SAID once on the job\'s journal, its cursor kept (never «no new lines»)', { said: said.length, cursor: job._untilCursor });
  const run = job.runs[0];
  const last = await J._lastLineRead(job, run);
  ok(verdictOf(!!last && /EIO/.test(last.notRead || '') && last.line === undefined), 'the last line\'s read that failed answers its words, never \'\'', last);
  J._keepLastLine(job, run); await waitFact(() => !!run.lastLineNot);
  ok(verdictOf(run.lastLine === null && /EIO/.test(run.lastLineNot || '') && J.snapshot(job).run.lastLineNot === run.lastLineNot), 'a last line that could not be read is kept as its words (lastLineNot), never an empty line', { lastLine: run.lastLine, lastLineNot: run.lastLineNot });
  const dirR = mkDir('job-log-reads-notread-red'), filesR = new Map();
  const JR = engineOf(C.empty, dirR, standIn(filesR)), jobR = mkJob('jb-2b2b0002'); JR.jobs.set(jobR.id, jobR);
  filesR.set(logOf(JR, jobR), { buf: lines(5), ino: 22, fail: 'EIO' });
  const ltR = await JR.logTailOf(jobR, { tail: 5 });
  ok(gateOf(!!ltR && ltR.text === '' && JR.snapshot(jobR, { tail: 5, logRead: ltR }).logTail === ''), 'RED (a copy answering \'\' for a failed read): the snapshot reads «no output» where the log was not read', ltR);
}

console.log('③ (c) a log that SHRANK or CHANGED ITS FILE while it was read: read again once, then said');
{
  const dir = mkDir('job-log-reads-changed');
  const files = new Map(), LF = standIn(files);
  const J = engineOf({ JobManager }, dir, LF), job = mkJob('jb-3c3c0001'); J.jobs.set(job.id, job);
  const p = logOf(J, job), body = lines(30);
  files.set(p, { buf: body, ino: 31, sizes: [body.length + 200] });
  const lt = await J.logTailOf(job, { tail: 2 });
  ok(verdictOf(LF.opens === 2 && !!lt && lt.text === body.toString('utf-8').split('\n').slice(-2).join('\n')), 'a window that came SHORT is read again once: the second read answers the log\'s last lines whole', { opens: LF.opens, lt });
  LF.opens = 0; files.set(p, { buf: body, ino: 32, after: [{ size: body.length, ino: 99, dev: 1 }] });
  const lt2 = await J.logTailOf(job, { tail: 2 });
  ok(verdictOf(LF.opens === 2 && !!lt2 && typeof lt2.text === 'string'), 'a log whose FILE CHANGED under its name while it was read is read again once', { opens: LF.opens, lt2 });
  LF.opens = 0; files.set(p, { buf: body, ino: 33, after: [{ size: 10, ino: 33, dev: 1 }, { size: 5, ino: 33, dev: 1 }] });
  const lt3 = await J.logTailOf(job, { tail: 2 });
  ok(verdictOf(LF.opens === 2 && !!lt3 && /changed while it was read, twice/.test(lt3.notRead || '') && lt3.text === undefined), 'a log that SHRANK on both reads is SAID (its words name the fall), never taken for a window', { opens: LF.opens, lt3 });
  const dirR = mkDir('job-log-reads-changed-red'), filesR = new Map(), LFR = standIn(filesR);
  const JR = engineOf(C.once, dirR, LFR), jobR = mkJob('jb-3c3c0002'); JR.jobs.set(jobR.id, jobR);
  filesR.set(logOf(JR, jobR), { buf: body, ino: 34, after: [{ size: 10, ino: 34, dev: 1 }, { size: 5, ino: 34, dev: 1 }] });
  const ltR = await JR.logTailOf(jobR, { tail: 2 });
  ok(gateOf(LFR.opens === 1 && !!ltR && typeof ltR.text === 'string'), 'RED (a copy taking the first window as read): one read, and a log that shrank under it is served as its tail', { opens: LFR.opens, ltR });
}

console.log('④ (d) one job\'s reads one at a time, in order; a run that ended during its read answers with its last lines');
{
  const dir = mkDir('job-log-reads-order'), g = gates();
  const files = new Map(), LF = standIn(files, { hold: (p, tag) => g(tag).p });
  const J = engineOf({ JobManager }, dir, LF), job = mkJob('jb-4d4d0001'); J.jobs.set(job.id, job);
  const p = logOf(J, job); files.set(p, { buf: lines(10, 'first'), ino: 41 });
  const got = [];
  const a1 = J.logTailOf(job, { tail: 1 }).then(() => got.push('a1')), a2 = J.logTailOf(job, { tail: 1 }).then(() => got.push('a2'));
  await waitFact(() => LF.opens === 1);
  ok(verdictOf(LF.opens === 1 && LF.live === 1), 'while the first read is held, the second has NOT started (one read of a job at a time)', { opens: LF.opens });
  g(2).r(); g(1).r(); await Promise.all([a1, a2]);
  ok(verdictOf(got.join() === 'a1,a2' && LF.most === 1), 'the answers land in the order they were asked, never two reads alive at once', { got, most: LF.most });
  const job2 = mkJob('jb-4d4d0002'); J.jobs.set(job2.id, job2);
  const p2 = logOf(J, job2); files.set(p2, { buf: lines(5, 'before'), ino: 42 });
  const o = LF.opens, pend = J.logTailOf(job2, { tail: 2 });
  await waitFact(() => LF.opens === o + 1);
  job2.runs[0].endedAt = Date.now(); job2.state = 'failed';
  files.set(p2, { buf: Buffer.concat([lines(5, 'before'), Buffer.from('the last words\n')]), ino: 42 });
  g(o + 1).r(); g(o + 2).r();
  const lt = await pend;
  ok(verdictOf(LF.opens - o === 2 && !!lt && /the last words/.test(lt.text || '')), 'a run that ENDED while its tail was read is read once more: the answer that says it ended carries its last lines', { reads: LF.opens - o, lt });
  const g2 = gates(), filesR = new Map(), LFR = standIn(filesR, { hold: (pp, tag) => g2(tag).p });
  const JR = engineOf(C.noLine, mkDir('job-log-reads-order-red'), LFR), jobR = mkJob('jb-4d4d0005'); JR.jobs.set(jobR.id, jobR);
  filesR.set(logOf(JR, jobR), { buf: lines(3), ino: 45 });
  const gotR = [];
  const r1 = JR.logTailOf(jobR, { tail: 1 }).then(() => gotR.push('a1')), r2 = JR.logTailOf(jobR, { tail: 1 }).then(() => gotR.push('a2'));
  await waitFact(() => LFR.opens === 2, 500);
  g2(2).r(); await r2; g2(1).r(); await r1;
  ok(gateOf(gotR.join() === 'a2,a1' && LFR.most === 2), 'RED (a copy starting a read behind one out): two reads alive at once, the later answer lands first', { gotR, most: LFR.most });
  const g3 = gates(), filesE = new Map(), LFE = standIn(filesE, { hold: (pp, tag) => g3(tag).p });
  const JE = engineOf(C.noEnd, mkDir('job-log-reads-end-red'), LFE), jobE = mkJob('jb-4d4d0006'); JE.jobs.set(jobE.id, jobE);
  const pE = logOf(JE, jobE); filesE.set(pE, { buf: lines(5, 'before'), ino: 46 });
  const pendE = JE.logTailOf(jobE, { tail: 2 }); await waitFact(() => LFE.opens === 1);
  jobE.runs[0].endedAt = Date.now(); filesE.set(pE, { buf: Buffer.concat([lines(5, 'before'), Buffer.from('the last words\n')]), ino: 46 });
  g3(1).r(); const ltE = await pendE;
  ok(gateOf(!!ltE && !/the last words/.test(ltE.text || '')), 'RED (a copy with no read after an end met during the read): the answer of an ended run lacks its last lines', ltE);
}

console.log('⑤ (e) no read starts for a waiter that has left');
{
  let release = null; const held = new Promise((r) => { release = r; });
  const files = new Map(), LF = standIn(files, { hold: (p, tag) => (tag === 1 ? held : null) });
  const J = engineOf({ JobManager }, mkDir('job-log-reads-left'), LF), job = mkJob('jb-5e5e0001'); J.jobs.set(job.id, job);
  files.set(logOf(J, job), { buf: lines(4), ino: 51 });
  const gone0 = await J.logTailOf(job, { tail: 2, left: () => true });
  ok(verdictOf(!!gone0 && gone0.left === true && LF.opens === 0), 'a waiter that has LEFT before its read: no read is started (no open)', { gone0, opens: LF.opens });
  let leftNow = false;
  const first = J.logTailOf(job, { tail: 2 }), second = J.logTailOf(job, { tail: 2, left: () => leftNow });
  await waitFact(() => LF.opens === 1); leftNow = true; release();
  const [f1, f2] = await Promise.all([first, second]);
  ok(verdictOf(LF.opens === 1 && !!f1 && typeof f1.text === 'string' && !!f2 && f2.left === true), 'a waiter that left while it waited its turn: asked again when its turn comes — no read for it', { opens: LF.opens, f2 });
  const filesR = new Map(), LFR = standIn(filesR);
  const JR = engineOf(C.noLeft, mkDir('job-log-reads-left-red'), LFR), jobR = mkJob('jb-5e5e0002'); JR.jobs.set(jobR.id, jobR);
  filesR.set(logOf(JR, jobR), { buf: lines(4), ino: 52 });
  await JR.logTailOf(jobR, { tail: 2, left: () => true });
  ok(gateOf(LFR.opens === 1), 'RED (a copy that never asks): a waiter that left is read for', { opens: LFR.opens });
}

console.log('⑥ MUST A — nothing read before a clear is kept or served after it: 3 readers × 3 moments');
{
  // the REAL clear (clearJobs) on a started engine; the moments: BEFORE the read is asked, WHILE it is out, AFTER it landed (before
  // the answer is built or the line kept). Each cell: what is KEPT, what is SERVED, what the JOURNAL says
  const g = gates(), files = new Map(), LF = standIn(files, { hold: (p, tag) => g(tag).p });
  const J = started(engineOf({ JobManager }, mkDir('job-log-reads-clear'), LF));
  const fresh = (id, extra) => { const j = mkJob(id, extra); J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: Buffer.from('Subject: the made-up salaries\nthe last words of the run\n'), ino: 61 }); return j; };
  const words = (o) => /salaries|last words/.test(JSON.stringify(o));
  const clear = (j) => J.clearJobs([j.id], { by: 'owner' });
  const cell = [];
  // the TAIL
  { const j = fresh('jb-6a6a0001'); clear(j); const o = LF.opens; const lt = await J.logTailOf(j, { tail: 5 }); const s = J.snapshot(j, { tail: 5, logRead: lt });
    cell.push(['tail · before', lt && lt.withheld === true && LF.opens === o && s.logWithheld === true && !words(s)]); }
  { const j = fresh('jb-6a6a0002'); const o = LF.opens; const pend = J.logTailOf(j, { tail: 5 }); await waitFact(() => LF.opens === o + 1); clear(j); g(o + 1).r(); const lt = await pend; const s = J.snapshot(j, { tail: 5, logRead: lt });
    cell.push(['tail · while out', lt && lt.withheld === true && s.logWithheld === true && !words(s)]); }
  { const j = fresh('jb-6a6a0003'); const o = LF.opens; const pend = J.logTailOf(j, { tail: 5 }); await waitFact(() => LF.opens === o + 1); g(o + 1).r(); const lt = await pend; clear(j); const s = J.snapshot(j, { tail: 5, logRead: lt });
    cell.push(['tail · after it landed', !!lt && words(lt) && s.logWithheld === true && !words(s)]); }
  // the LAST LINE (kept at an end)
  { const j = fresh('jb-6a6a0004', { state: 'failed' }); j.runs[0].endedAt = Date.now(); clear(j); const o = LF.opens; J._keepLastLine(j, j.runs[0]);
    cell.push(['last line · before', LF.opens === o && j.runs[0].lastLine === null && !j.runs[0].lastLineNot && !words(J.snapshot(j))]); }
  { const j = fresh('jb-6a6a0005', { state: 'failed' }); j.runs[0].endedAt = Date.now(); const o = LF.opens; J._keepLastLine(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); clear(j); g(o + 1).r(); await waitFact(() => LF.live === 0);
    await new Promise((r) => setImmediate(r));
    cell.push(['last line · while out', j.runs[0].lastLine === null && !j.runs[0].lastLineNot && !words(J.snapshot(j)) && !words(J.events.filter((e) => e.jobId === j.id))]); }
  { const j = fresh('jb-6a6a0006', { state: 'failed' }); j.runs[0].endedAt = Date.now(); const o = LF.opens; J._keepLastLine(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); g(o + 1).r(); await waitFact(() => j.runs[0].lastLine != null); const kept = j.runs[0].lastLine; clear(j);
    cell.push(['last line · after it landed', words(kept) && j.runs[0].lastLine == null && !j.runs[0].lastLineNot && !words(J.snapshot(j))]); }
  // the UNTIL SCAN (its carried line is the run's log text)
  { const j = fresh('jb-6a6a0007', { untilOutput: 'NEVER-SEEN' }); clear(j); const o = LF.opens; J._untilScan(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); g(o + 1).r(); await waitFact(() => !j.runs[0]._untilReading);
    cell.push(['until scan · before', !!j._untilCursor && !j._untilHit && !J.events.some((e) => e.jobId === j.id && /until/.test(e.what))]); }
  { const j = fresh('jb-6a6a0008', { untilOutput: 'NEVER-SEEN' }); const o = LF.opens; J._untilScan(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); clear(j); g(o + 1).r(); await waitFact(() => !j.runs[0]._untilReading);
    cell.push(['until scan · while out', !j._untilCursor && !j._untilCarry && !j._untilHit]); }
  { const j = fresh('jb-6a6a0009', { untilOutput: 'NEVER-SEEN' }); files.set(logOf(J, j), { buf: Buffer.from('Subject: the made-up salaries'), ino: 69 }); const o = LF.opens; J._untilScan(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); g(o + 1).r(); await waitFact(() => !!j._untilCarry); const carried = j._untilCarry; clear(j);
    cell.push(['until scan · after it landed', /salaries/.test(carried || '') && !j._untilCarry]); }
  for (const [n, c] of cell) ok(verdictOf(!!c), `MUST A — ${n}: nothing read before the clear is kept or served after it (the journal holds none of the words)`);
  // RED: this tip's keep (7678a7119) — a clear met while the read was out is not looked at: the cleared run's last line COMES BACK
  const g2 = gates(), filesR = new Map(), LFR = standIn(filesR, { hold: (p, tag) => g2(tag).p });
  const JR = started(engineOf(C.keepAfterClear, mkDir('job-log-reads-clear-red'), LFR)), jr = mkJob('jb-6a6a0010', { state: 'failed' }); jr.runs[0].endedAt = Date.now(); JR.jobs.set(jr.id, jr);
  filesR.set(logOf(JR, jr), { buf: Buffer.from('Subject: the made-up salaries\n'), ino: 70 });
  JR._keepLastLine(jr, jr.runs[0]); await waitFact(() => LFR.opens === 1); JR.clearJobs([jr.id], { by: 'owner' }); g2(1).r(); await waitFact(() => jr.runs[0].lastLine != null, 1000);
  ok(gateOf(/salaries/.test(jr.runs[0].lastLine || '')), 'RED (this tip\'s keep, a copy): a clear pressed while the last line was read — the line COMES BACK onto the cleared run', jr.runs[0].lastLine);
}

console.log('⑥b r11226 THE MUST — «a clear» is the LATEST clear: the nine cells again, the clear a LATER one that finds no words left');
{
  // the REAL clear (clearJobs) on a started engine; the moments: BEFORE the read is asked, WHILE it is out, AFTER it landed (before
  // the answer is built or the line kept). Each cell: what is KEPT, what is SERVED, what the JOURNAL says
  const g = gates(), files = new Map(), LF = standIn(files, { hold: (p, tag) => g(tag).p });
  const J = started(engineOf({ JobManager }, mkDir('job-log-reads-clear-later'), LF));
  const fresh = (id, extra) => { const j = mkJob(id, extra); J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: Buffer.from('Subject: the made-up salaries\nthe last words of the run\n'), ino: 61 }); return j; };
  const words = (o) => /salaries|last words/.test(JSON.stringify(o));
  const clear = (j) => J.clearJobs([j.id], { by: 'owner' });
  // r11226: the job was cleared ONCE before this run began (its words gone, its stamp backdated); the cell's clear is a LATER clear that
  // finds no words left — it moves only `reclearedAt`. The scene forms by the fact (the first stamp kept, the later one moved)
  const formed = [];
  const fresh0 = fresh;
  const freshL = (id, extra) => { const j = fresh0(id, extra); J.clearJobs([j.id], { by: 'owner' }); j.clearedAt = T0 - 120e3; delete j.reclearedAt; return j; };
  const clearL = (j) => { const r = J.clearJobs([j.id], { by: 'owner' }); formed.push(j.clearedAt === T0 - 120e3 && Number(j.reclearedAt) > j.clearedAt); return r; };
  const cell = [];
  // the TAIL
  { const j = freshL('jb-6b6b0001'); clearL(j); const o = LF.opens; const lt = await J.logTailOf(j, { tail: 5 }); const s = J.snapshot(j, { tail: 5, logRead: lt });
    cell.push(['tail · before', lt && lt.withheld === true && LF.opens === o && s.logWithheld === true && !words(s)]); }
  { const j = freshL('jb-6b6b0002'); const o = LF.opens; const pend = J.logTailOf(j, { tail: 5 }); await waitFact(() => LF.opens === o + 1); clearL(j); g(o + 1).r(); const lt = await pend; const s = J.snapshot(j, { tail: 5, logRead: lt });
    cell.push(['tail · while out', lt && lt.withheld === true && s.logWithheld === true && !words(s)]); }
  { const j = freshL('jb-6b6b0003'); const o = LF.opens; const pend = J.logTailOf(j, { tail: 5 }); await waitFact(() => LF.opens === o + 1); g(o + 1).r(); const lt = await pend; clearL(j); const s = J.snapshot(j, { tail: 5, logRead: lt });
    cell.push(['tail · after it landed', !!lt && words(lt) && s.logWithheld === true && !words(s)]); }
  // the LAST LINE (kept at an end)
  { const j = freshL('jb-6b6b0004', { state: 'failed' }); j.runs[0].endedAt = Date.now(); clearL(j); const o = LF.opens; J._keepLastLine(j, j.runs[0]);
    cell.push(['last line · before', LF.opens === o && j.runs[0].lastLine === null && !j.runs[0].lastLineNot && !words(J.snapshot(j))]); }
  { const j = freshL('jb-6b6b0005', { state: 'failed' }); j.runs[0].endedAt = Date.now(); const o = LF.opens; J._keepLastLine(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); clearL(j); g(o + 1).r(); await waitFact(() => LF.live === 0);
    await new Promise((r) => setImmediate(r));
    cell.push(['last line · while out', j.runs[0].lastLine === null && !j.runs[0].lastLineNot && !words(J.snapshot(j)) && !words(J.events.filter((e) => e.jobId === j.id))]); }
  { const j = freshL('jb-6b6b0006', { state: 'failed' }); j.runs[0].endedAt = Date.now(); const o = LF.opens; J._keepLastLine(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); g(o + 1).r(); await waitFact(() => j.runs[0].lastLine != null); const kept = j.runs[0].lastLine; clearL(j);
    cell.push(['last line · after it landed', words(kept) && j.runs[0].lastLine == null && !j.runs[0].lastLineNot && !words(J.snapshot(j))]); }
  // the UNTIL SCAN (its carried line is the run's log text)
  { const j = freshL('jb-6b6b0007', { untilOutput: 'NEVER-SEEN' }); clearL(j); const o = LF.opens; J._untilScan(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); g(o + 1).r(); await waitFact(() => !j.runs[0]._untilReading);
    cell.push(['until scan · before', !!j._untilCursor && !j._untilHit && !J.events.some((e) => e.jobId === j.id && /until/.test(e.what))]); }
  { const j = freshL('jb-6b6b0008', { untilOutput: 'NEVER-SEEN' }); const o = LF.opens; J._untilScan(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); clearL(j); g(o + 1).r(); await waitFact(() => !j.runs[0]._untilReading);
    cell.push(['until scan · while out', !j._untilCursor && !j._untilCarry && !j._untilHit]); }
  { const j = freshL('jb-6b6b0009', { untilOutput: 'NEVER-SEEN' }); files.set(logOf(J, j), { buf: Buffer.from('Subject: the made-up salaries'), ino: 69 }); const o = LF.opens; J._untilScan(j, j.runs[0]); await waitFact(() => LF.opens === o + 1); g(o + 1).r(); await waitFact(() => !!j._untilCarry); const carried = j._untilCarry; clearL(j);
    cell.push(['until scan · after it landed', /salaries/.test(carried || '') && !j._untilCarry]); }
  ok(gateOf(formed.length === 9 && formed.filter(Boolean).length === 8 && !formed[5]), `the scene formed: in 8 of the 9 cells the later clear found no words (the first stamp kept, only reclearedAt moved); in «last line · after it landed» the kept line is words for it to take, so it restamps — ${formed.filter(Boolean).length} of ${formed.length}`, formed);
  for (const [n, c] of cell) ok(verdictOf(!!c), `r11226 THE MUST — a LATER clear that finds no words (the first before this run) — ${n}: nothing read before it is kept or served after it`);
  // THE MUST's RED: this tip (8abd00067) — its cover read only the FIRST stamp: the run that began after it is served after the later clear
  const filesF = new Map(), LFF = standIn(filesF);
  const JF = started(engineOf(C.firstStamp, mkDir('job-log-reads-first-stamp-red'), LFF)), jf = mkJob('jb-6b6b0010'); JF.jobs.set(jf.id, jf);
  filesF.set(logOf(JF, jf), { buf: Buffer.from('Subject: the made-up salaries\nthe last words of the run\n'), ino: 72 });
  JF.clearJobs([jf.id], { by: 'owner' }); jf.clearedAt = T0 - 120e3; delete jf.reclearedAt; JF.clearJobs([jf.id], { by: 'owner' });
  const ltF = await JF.logTailOf(jf, { tail: 5 });
  ok(gateOf(/salaries/.test(JSON.stringify(JF.snapshot(jf, { tail: 5, logRead: ltF })))), 'RED (this tip\'s cover, a copy: the first stamp only): after a later clear that found no words, the run\'s tail is SERVED', ltF);
}

console.log('⑥c r11226 — AFTER A RESTART (what the run kept in memory gone): the three readers, after a first clear and after a later one');
{
  const files = new Map(), LF = standIn(files);
  const words = (o) => /salaries|last words/.test(JSON.stringify(o));
  const one = async (kind, reader, id) => {
    const dir = mkDir('job-log-reads-restart-' + id), J = started(engineOf({ JobManager }, dir, LF)), j = mkJob(id, { state: 'failed', ...(reader === 'until' ? { untilOutput: 'NEVER-SEEN' } : {}) }); j.runs[0].endedAt = T0 - 30e3; J.jobs.set(j.id, j);
    const clear = () => J.clearJobs([j.id], { by: 'owner' });
    if (kind === 'later') { clear(); j.clearedAt = T0 - 120e3; delete j.reclearedAt; }
    clear();
    // THE RESTART: the record as it is saved (runtime-only keys dropped) in a NEW engine over the same folder
    const J2 = started(engineOf({ JobManager }, dir, LF)), j2 = JSON.parse(JSON.stringify(j, (k, v) => (k.startsWith('_') ? undefined : v))); J2.jobs.set(j2.id, j2);
    files.set(logOf(J2, j2), { buf: Buffer.from('Subject: the made-up salaries\nthe last words of the run\n'), ino: 73 });
    const o = LF.opens;
    if (reader === 'tail') { const lt = await J2.logTailOf(j2, { tail: 5 }); return lt && lt.withheld === true && !words(J2.snapshot(j2, { tail: 5, logRead: lt })); }
    if (reader === 'last') { J2._lastLinesOwed(); await new Promise((r) => setImmediate(r)); return LF.opens === o && j2.runs[0].lastLine == null && !words(J2.snapshot(j2)); }
    J2._untilScan(j2, j2.runs[0]); await waitFact(() => !j2.runs[0]._untilReading);
    return !j2._untilHit && !words(j2._untilCarry || '') && !J2.events.some((e) => e.jobId === j2.id && words(e));
  };
  let n = 0;
  for (const kind of ['first', 'later']) for (const reader of ['tail', 'last', 'until']) {
    const c = await one(kind, reader, `jb-6c6c00${String(++n).padStart(2, '0')}`);
    ok(verdictOf(!!c), `r11226 after a restart, ${kind === 'first' ? 'a first clear' : 'a LATER clear that found no words'} — the ${reader === 'tail' ? 'tail' : reader === 'last' ? 'last line (R3\'s owed read)' : 'until scan'}: nothing read before it is kept or served`);
  }
}

console.log('⑦ R1 — a stalled disk: every asker answered at a said bound; a named count out; the line bounded; a late answer dropped');
{
  const never = new Promise(() => { });   // a disk that never answers
  const stalled = new Set();
  const files = new Map(), LF = standIn(files, { hold: (p) => (stalled.has(p) ? never : null) });
  const J = engineOf({ JobManager }, mkDir('job-log-reads-stall'), LF, { logReadBoundMs: 150, logLineMax: 3 });
  const jobs = ['jb-7a7a0001', 'jb-7a7a0002', 'jb-7a7a0003', 'jb-7a7a0004'].map((id) => { const j = mkJob(id); J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: lines(3, id.slice(-1)), ino: 71 }); return j; });
  const [A, B, Cj, D] = jobs;
  stalled.add(logOf(J, A)); stalled.add(logOf(J, B)); stalled.add(logOf(J, Cj));
  const t0 = Date.now();
  const a1 = J.logTailOf(A, { tail: 2 });
  const a2 = J.logTailOf(A, { tail: 2 });
  const b1 = J.logTailOf(B, { tail: 2 }), c1 = J.logTailOf(Cj, { tail: 2 });
  await waitFact(() => LF.opens >= 2);
  const outAtOnce = LF.live;
  const [ra1, ra2, rb1, rc1] = await Promise.all([a1, a2, b1, c1]);
  const took = Date.now() - t0;
  ok(verdictOf([ra1, ra2, rb1, rc1].every((r) => !!r && /not read within 0\.2 s/.test(r.notRead || ''))), `(i) every asker of a stalled log is ANSWERED at its said bound («${(ra1 && ra1.notRead) || ''}», after ${took} ms) — none left hanging`, { ra1, ra2, rb1, rc1 });
  ok(verdictOf(LF.opens === 2 && outAtOnce === 2), `(ii)+(iii) no second read of A behind its read out, and the readers of ALL jobs held ${outAtOnce} reads out at once (the named count: 2) — job C\'s read never started`, { opens: LF.opens, outAtOnce });
  const more = []; for (let i = 0; i < 4; i++) more.push(J.logTailOf(A, { tail: 2 }));
  const fourth = await Promise.race([more[3], new Promise((r) => setImmediate(() => r(null)))]);
  ok(verdictOf(!!fourth && /already wait/.test(fourth.notRead || '')), '(iv) the line of one job is bounded: past its 3 askers the next is told «not read» AT ONCE', fourth);
  await Promise.all(more);
  stalled.clear();
  // (v) + the other jobs: A's and B's reads hold both slots for ever; a job whose read can start once a slot frees — D's in its bound,
  // answered «not read»; the late answers of A and B (never, here) would be dropped by the same guards: the keep below shows it
  const rd = await J.logTailOf(D, { tail: 2 });
  ok(verdictOf(!!rd && /not read within/.test(rd.notRead || '')), 'two stalled reads hold the two slots: another job\'s asker is answered «not read» at its bound, never left hanging', rd);
  // a stalled LAST LINE: «not read within» kept; the late answer, when the disk answers, is DROPPED (the run keeps the words given)
  const g = gates(), files2 = new Map(), LF2 = standIn(files2, { hold: (p, tag) => g(tag).p });
  const J2 = engineOf({ JobManager }, mkDir('job-log-reads-stall2'), LF2, { logReadBoundMs: 100 }), E = mkJob('jb-7a7a0005', { state: 'failed' }); E.runs[0].endedAt = Date.now(); J2.jobs.set(E.id, E);
  files2.set(logOf(J2, E), { buf: Buffer.from('the late words\n'), ino: 75 });
  J2._keepLastLine(E, E.runs[0]); await waitFact(() => !!E.runs[0].lastLineNot);
  const said = E.runs[0].lastLineNot; g(1).r(); await waitFact(() => LF2.live === 0);
  ok(verdictOf(/not read within 0\.1 s/.test(said || '') && E.runs[0].lastLineNot === said && E.runs[0].lastLine === null), '(v) a last line not read within its bound is SAID; the read that returns later is DROPPED — nothing of it kept', { said, lastLine: E.runs[0].lastLine });
  // the other jobs judged meanwhile: a stalled job's line never holds another job's read while a slot is free
  // BY PLACEMENT: S's read is held by the leg until O's answer is in (no bound to beat — 60 s, a hang guard), then released
  const g3 = gates(), files3 = new Map(), LF3 = standIn(files3, { hold: (p, tag) => (tag === 1 ? g3(1).p : null) });
  const J3 = engineOf({ JobManager }, mkDir('job-log-reads-stall3'), LF3, { logReadBoundMs: 60000 }), S = mkJob('jb-7a7a0006'), O = mkJob('jb-7a7a0007'); J3.jobs.set(S.id, S); J3.jobs.set(O.id, O);
  files3.set(logOf(J3, S), { buf: lines(2, 's'), ino: 76 }); files3.set(logOf(J3, O), { buf: lines(2, 'o'), ino: 77 });
  const ps = J3.logTailOf(S, { tail: 1 }); await waitFact(() => LF3.opens === 1);
  const ro = await J3.logTailOf(O, { tail: 2 });   // a log ends in its newline: the tail of 2 is its last line
  ok(verdictOf(!!ro && /o 2/.test(ro.text || '') && LF3.live === 1), 'another job is read and answered while one job\'s read stalls (its line holds only itself)', ro);
  g3(1).r(); await ps;
  // REDs: this tip — no bound (an asker of a stalled log hangs), no count across jobs (each stalled job takes a thread)
  const filesR = new Map(), LFR = standIn(filesR, { hold: () => never });
  const JR = engineOf(C.noBound, mkDir('job-log-reads-stall-red'), LFR, { logReadBoundMs: 150 }), R = mkJob('jb-7a7a0008'); JR.jobs.set(R.id, R); filesR.set(logOf(JR, R), { buf: lines(2), ino: 78 });
  let answered = false; JR.logTailOf(R, { tail: 1 }).then(() => { answered = true; });
  // road (1), 主开发 r15147 (3): by ORDER, not by a clock of the leg's — the shipped engine is asked AFTER the copy, over a log as stalled, with the
  // same bound: once it has answered, an asker of the copy with a bound would have been answered before it
  const filesS = new Map(), LFS = standIn(filesS, { hold: () => never });
  const JS = engineOf({ JobManager }, mkDir('job-log-reads-stall-after'), LFS, { logReadBoundMs: 150 }), SA = mkJob('jb-7a7a0009'); JS.jobs.set(SA.id, SA); filesS.set(logOf(JS, SA), { buf: lines(2), ino: 79 });
  const after = await JS.logTailOf(SA, { tail: 1 });
  ok(gateOf(!!after && /not read within/.test(after.notRead || '') && !answered), 'RED (this tip, a copy with no bound): the asker of a stalled log is NOT answered when the shipped engine, asked after it with the same bound, has answered', { after, answered });
  const filesN = new Map(), LFN = standIn(filesN, { hold: () => never });
  const JN = engineOf(C.noCap, mkDir('job-log-reads-cap-red'), LFN, { logReadBoundMs: 100 });
  for (const id of ['jb-7b7b0001', 'jb-7b7b0002', 'jb-7b7b0003', 'jb-7b7b0004']) { const j = mkJob(id); JN.jobs.set(j.id, j); filesN.set(logOf(JN, j), { buf: lines(2), ino: 80 }); JN.logTailOf(j, { tail: 1 }); }
  await waitFact(() => LFN.opens === 4, 500);
  ok(gateOf(LFN.live === 4), `RED (this tip, a copy with no count across jobs): ${LFN.live} reads out at once — each stalled job a thread of the pool`, { live: LFN.live });
}

console.log('⑧ R4 — the answer\'s tail is the answer\'s run');
{
  const run = (C0) => (async () => {
    const g = gates(), files = new Map(), LF = standIn(files, { hold: (p, tag) => g(tag).p });
    const J = engineOf(C0, mkDir('job-log-reads-run-' + (C0 === C.noMove ? 'red' : 'g')), LF), j = mkJob('jb-8a8a0001', { kind: 'service' }); J.jobs.set(j.id, j);
    files.set(logOf(J, j), { buf: lines(3, 'old run'), ino: 81 });
    const pend = J.logTailOf(j, { tail: 2 }); await waitFact(() => LF.opens === 1);   // a log ends in its newline: the tail of 2 is its last line
    const r2 = { startedAt: T0 - 1000, trigger: 'restart-policy' }; j.runs.push(r2); files.set(logOf(J, j, r2), { buf: lines(2, 'new run'), ino: 82 });
    g(1).r(); g(2).r();
    return pend;
  })();
  const lt = await run({ JobManager });
  ok(verdictOf(!!lt && /new run 2/.test(lt.text || '') && !/old run/.test(lt.text || '')), 'a service restarted while its tail was read: the answer carries the NEW run\'s lines (the run the answer shows), read once more', lt);
  const ltR = await run(C.noMove);
  ok(gateOf(!!ltR && /old run/.test(ltR.text || '')), 'RED (a copy that ignores the run\'s move): «running» with the tail of the run before', ltR);
}

console.log('⑨ R2 + R3 — «not read» in the run history and the archived list; a last line never read is read again, or said');
{
  const wiring = fs.readFileSync(path.join(ROOT, 'src/server/jobs-wiring.js'), 'utf-8');
  ok(verdictOf(/lastLine: r\.lastLine \|\| '', \.\.\.\(r\.lastLineNot \? \{ lastLineNot: String\(r\.lastLineNot\) \} : \{\}\)/.test(wiring)), 'R2: the run history (jobs-wiring runsOf) carries a run\'s «last line not read», as the snapshot does');
  const files = new Map(), LF = standIn(files);
  const J = started(engineOf({ JobManager }, mkDir('job-log-reads-owed'), LF));
  const j = mkJob('jb-9a9a0001', { state: 'failed' }); j.runs[0].endedAt = T0 - 30e3; J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: Buffer.from('the words never read\n'), ino: 91 });
  J._lastLinesOwed(); await waitFact(() => j.runs[0].lastLine != null);
  const once = LF.opens; J._lastLinesOwed(); J._lastLinesOwed();
  ok(verdictOf(j.runs[0].lastLine === 'the words never read' && LF.opens === once && once === 1), 'R3: a run that ended with no line and no «not read» (a hub stopped inside the read) is read ONCE more at the sweep — once', { lastLine: j.runs[0].lastLine, opens: LF.opens });
  const src = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
  ok(verdictOf(/this\._lastLinesOwed\(\);/.test(src) && /lastLineNot = 'its last line was not read before the job was archived'/.test(src)), 'R3: the sweep asks the owed lines each pass, and a job archived before its line was read keeps «not read» in the archive');
  const arch = mkJob('jb-9a9a0002', { state: 'done', desiredUp: false }); arch.runs[0].endedAt = T0 - 3 * 86400e3; arch.runs[0].exit = 0; arch.runs[0].cause = 'ok'; J.jobs.set(arch.id, arch);
  await waitFact(() => !!J._turned, 2000); await (J.archiveRead() || null);   // the archive's own first read, as the pass awaits it (主开发 r15636, r16173: one not read yet refuses every sweep)
  await J.archiveReady({ now: T0 + 3 * 86400e3 });   // row B-1ec1 slice A (主开发 r14247): the archive's records read as the pass reads them
  J.archiveSweep({ now: T0 + 3 * 86400e3 });
  const rec = J.archivedById ? (J._archivePending || J.archive || []).find((r) => r && r.id === arch.id) : null;
  const ar = rec && rec.runs && rec.runs[rec.runs.length - 1];
  ok(verdictOf(!!ar && /not read before the job was archived/.test(ar.lastLineNot || '') && /not read before/.test(J.snapshotArchived(rec).run.lastLineNot || '')), 'R2 + R3: an archived job whose last line was never read says so in the archived list, never an empty line', ar);
}

console.log('⑩ R6 — the windows, the until scan\'s guards, the rotated branch, the REAL reader\'s roads; R7 — the scan\'s catch');
{
  const files = new Map(), LF = standIn(files);
  const J = engineOf({ JobManager }, mkDir('job-log-reads-windows'), LF), j = mkJob('jb-aaaa0001'); J.jobs.set(j.id, j);
  const big = Buffer.concat([lines(20000, 'row'), Buffer.from('the very last row\n')]);
  files.set(logOf(J, j), { buf: big, ino: 101 });
  const lt = await J.logTailOf(j, { tail: 2 });
  ok(verdictOf(big.length > 65536 + 16384 && !!lt && lt.text === 'the very last row\n'), `a log larger than both windows (${big.length} bytes): the tail is the last 16 KiB's last lines`, lt && lt.text);
  const u = mkJob('jb-aaaa0002', { untilOutput: 'MARK-AT-THE-END' }); J.jobs.set(u.id, u);
  const ubody = Buffer.concat([lines(15000, 'pad'), Buffer.from('MARK-AT-THE-END\n')]); files.set(logOf(J, u), { buf: ubody, ino: 102 });
  const cursors = [];
  await J.pressReady(u);   // row B-1ec1 slice A (主开发 r14247): the run's records answered, as the pass that scans reads them (its pre-read) — the marker's door meets an answer
  for (let i = 0; i < 6 && !u._untilHit; i++) { J._untilScan(u, u.runs[0]); await waitFact(() => !u.runs[0]._untilReading); cursors.push(u._untilCursor); }
  for (const t of u._killSteps || []) clearTimeout(t);
  ok(verdictOf(u._untilHit === true && cursors[0] === 65536 && cursors.length === Math.ceil(ubody.length / 65536)), `the until scan reads 64 KB a tick across a ${ubody.length}-byte log and meets its marker at the end (cursors ${cursors.join(', ')})`, cursors);
  const cjk = Buffer.from('前'.repeat(10000) + '\nthe last line after the wide ones\n');
  const c = mkJob('jb-aaaa0003'); J.jobs.set(c.id, c); files.set(logOf(J, c), { buf: cjk, ino: 103 });
  const startByte = cjk.length - 16384, cut = (cjk[startByte] & 0xC0) === 0x80;
  const ltc = await J.logTailOf(c, { tail: 5 });
  ok(gateOf(cut) && verdictOf(!!ltc && !/�/.test(ltc.text || '') && /the last line after the wide ones/.test(ltc.text || '')), 'a character of several bytes cut at the window\'s start: the tail starts at the next whole character (no replacement mark)', { cut, head: (ltc && ltc.text || '').slice(0, 8) });
  const JR = engineOf(C.cutChar, mkDir('job-log-reads-cut-red'), standIn(files)), cr = { ...c }; JR.jobs.set(cr.id, cr); files.set(logOf(JR, cr), { buf: cjk, ino: 103 });
  const ltr = await JR.logTailOf(cr, { tail: 5 });
  ok(gateOf(!!ltr && /�/.test(ltr.text || '')), 'RED (a copy serving the window from inside a character): the tail starts with a replacement mark', (ltr && ltr.text || '').slice(0, 8));
  // the until scan's stale guards and its one read a run
  const g = gates(), files2 = new Map(), LF2 = standIn(files2, { hold: (p, tag) => g(tag).p });
  const J2 = engineOf({ JobManager }, mkDir('job-log-reads-guards'), LF2);
  const guard = async (id, meanwhile) => { const s = mkJob(id, { untilOutput: 'READY' }); J2.jobs.set(s.id, s); files2.set(logOf(J2, s), { buf: Buffer.from('READY\n'), ino: 104 }); const o = LF2.opens; J2._untilScan(s, s.runs[0]); J2._untilScan(s, s.runs[0]); await waitFact(() => LF2.opens === o + 1); const one = LF2.opens === o + 1; meanwhile(s); g(o + 1).r(); await waitFact(() => !s.runs[0]._untilReading); for (const t of s._killSteps || []) clearTimeout(t); return { one, hitAgain: J2.events.filter((e) => e.jobId === s.id && /until-marker hit/.test(e.what)).length, s }; };
  const met = await guard('jb-aaaa0004', (s) => { s._untilHit = true; });
  const moved = await guard('jb-aaaa0005', (s) => { s._untilCursor = 3; });
  const began = await guard('jb-aaaa0006', (s) => { s.runs.push({ startedAt: T0, trigger: 'manual' }); });
  ok(verdictOf(met.one && moved.one && began.one), 'the until scan holds ONE read a run in flight (a second tick asks nothing)');
  ok(verdictOf(met.hitAgain === 0 && moved.hitAgain === 0 && moved.s._untilCursor === 3 && began.hitAgain === 0), 'its stale guards: a marker already met, a cursor moved, a run another began — the late answer judges nothing', { met: met.hitAgain, moved: moved.s._untilCursor, began: began.hitAgain });
  const rot = mkJob('jb-aaaa0007', { untilOutput: 'READY' }); rot._untilCursor = 5000; rot._untilCarry = 'old carry'; J2.jobs.set(rot.id, rot); files2.set(logOf(J2, rot), { buf: Buffer.from('short\n'), ino: 105 });
  const or = LF2.opens; J2._untilScan(rot, rot.runs[0]); await waitFact(() => LF2.opens === or + 1); g(or + 1).r(); await waitFact(() => !rot.runs[0]._untilReading);
  ok(verdictOf(rot._untilCursor === 0 && rot._untilCarry === ''), 'the rotated branch: a log shorter than the cursor resets the cursor and the carry (read from its head next tick)', { cursor: rot._untilCursor });
  // the REAL reader (fs.promises) on real files
  const RD = mkDir('job-log-reads-real'), JF = engineOf({ JobManager }, RD, null), rj = mkJob('jb-aaaa0008'); JF.jobs.set(rj.id, rj);
  const rp = logOf(JF, rj); fs.mkdirSync(path.dirname(rp), { recursive: true });
  const miss = await JF._logWindow(rp, { max: 16384 });
  fs.writeFileSync(rp, 'a real line\nand its last one\n');
  const whole = await JF._logWindow(rp, { max: 16384 });
  ok(verdictOf(miss.ok === true && miss.missing === true && whole.ok === true && whole.buf.toString('utf-8', 0, whole.got) === 'a real line\nand its last one\n'), 'the REAL reader: a log not there is «missing» (a fact, never a failure); a real file is read whole', { miss: miss.missing, got: whole.got });
  const fe = new Map(), LFe = standIn(fe); fe.set('/made-up/current.log', { buf: Buffer.from('x\n'), ino: 106, readFail: 'EIO' });
  const JE = engineOf({ JobManager }, mkDir('job-log-reads-readfail'), LFe), re = await JE._logWindow('/made-up/current.log', { max: 16384 });
  ok(verdictOf(re.ok === false && /EIO/.test(re.words) && LFe.closes === 1), 'a read that THROWS answers its words and the file is CLOSED (no handle left)', { re, closes: LFe.closes });
  const fg = new Map(), LFg = standIn(fg); fg.set('/made-up/gone.log', { buf: Buffer.from('y\n'), ino: 107, after: [{ gone: 'ENOENT' }] });
  const JG = engineOf({ JobManager }, mkDir('job-log-reads-gone'), LFg), rg = await JG._logWindow('/made-up/gone.log', { max: 16384 });
  ok(verdictOf(rg.ok === true && LFg.opens === 2 && LFg.closes === 2), 'the check AFTER the read: a file gone under its name is read again once (both handles closed)', { opens: LFg.opens, closes: LFg.closes });
  // R7: a throw inside the scan's judgement is SAID, never left to the process
  const logs = [], ft = new Map(), JT = engineOf({ JobManager }, mkDir('job-log-reads-catch'), standIn(ft), { log: (...a) => logs.push(a.join(' ')) });
  const tj = mkJob('jb-aaaa0009', { untilOutput: 'READY' }); JT.jobs.set(tj.id, tj); ft.set(logOf(JT, tj), { buf: Buffer.from('READY\n'), ino: 108 });
  let unhandled = 0; const onU = () => { unhandled++; }; process.on('unhandledRejection', onU);
  JT._untilSeen = () => { throw new Error('a made-up fault in the judgement'); };
  JT._untilScan(tj, tj.runs[0]); await waitFact(() => logs.some((l) => /until-marker scan failed/.test(l)));
  await new Promise((r) => setImmediate(r)); process.off('unhandledRejection', onU);
  ok(verdictOf(logs.some((l) => /its until-marker scan failed \(a made-up fault in the judgement\)/.test(l)) && unhandled === 0 && !tj.runs[0]._untilReading), 'R7: a throw inside the until scan\'s judgement is SAID on the hub\'s log, the run free to be read again — never left to the process', logs);
}

console.log('⑪ MUST B — the census: no script and no route asks a snapshot for a tail without a read, except where it asserts «not read»');
{
  /** each `.snapshot(` / `.snapshotArchived(` call of a text whose arguments ask a `tail:` and hand no `logRead` — unless the next
   *  lines assert «not read» (logNotRead) → [line numbers] */
  const askedBare = (text) => {
    const out = [];
    for (const m of text.matchAll(/\.snapshot(?:Archived)?\(/g)) {
      let i = m.index + m[0].length, depth = 1;
      while (i < text.length && depth > 0) { const ch = text[i]; if (ch === '(') depth++; else if (ch === ')') depth--; i++; }
      const args = text.slice(m.index + m[0].length, i - 1);
      // r11226 S6: THE SHORT FORM TOO — a tail handed by a bare name (`{ tail }`), or inside an options VARIABLE (`snapshot(job, opts)`,
      // its object read back in the same text: `opts = { … }`, unless `opts.logRead =` is set before the call)
      let opt = args;
      const second = args.split(',').slice(1).join(',').trim();
      if (/^[A-Za-z_$][\w$]*$/.test(second)) {
        const before = text.slice(Math.max(0, m.index - 2000), m.index);
        const d = [...before.matchAll(new RegExp(`\\b${second}\\s*=\\s*\\{([^}]*)\\}`, 'g'))].pop();
        if (!d || new RegExp(`\\b${second}\\.logRead\\s*=`).test(before)) continue;
        opt = d[1];
      }
      if (!/\btail\b\s*(?::|,|\}|$)/.test(opt) || /\blogRead\b/.test(opt)) continue;
      if (/logNotRead/.test(text.slice(i, i + 400))) continue;   // the leg asserts «not read» itself
      out.push(text.slice(0, m.index).split('\n').length);
    }
    return out;
  };
  const files = trackedFiles(ROOT, 'scripts/*.mjs', 'src/*.js', 'src/server/*.js', 'src/routes/*.js', 'server.js');
  const bare = [];
  for (const f of files) { let t; try { t = fs.readFileSync(path.join(ROOT, f), 'utf-8'); } catch { continue; } if (!/\.snapshot(?:Archived)?\(/.test(t)) continue; for (const n of askedBare(t)) bare.push(`${f}:${n}`); }
  ok(verdictOf(bare.length === 0) && gateOf(files.length > 100), `no tracked script or route asks a snapshot for a tail without a read (${files.length} files read)`, bare);
  const SNAP = '.snap' + 'shot(';   // the planted texts are built here, so the census over this very file never meets them
  ok(gateOf(askedBare(`const s = J${SNAP}job, { tail });\nok(s.logTail === "x");`).length === 1 && askedBare(`const o = { tail: 5 };\nconst s = J${SNAP}job, o);`).length === 1 && askedBare(`const o = { tail: 5, logRead: lt };\nconst s = J${SNAP}job, o);`).length === 0 && askedBare(`const s = J${SNAP}job, { tail, logRead });`).length === 0), 'r11226 S6 CONTROLS: a tail by a bare name and one inside an options variable are caught; each with its read is not');
  ok(gateOf(askedBare('const s = J.snapshot(job, { tail: 5 });\nok(s.logTail === "x");').length === 1 && askedBare('const s = J.snapshot(job, { tail: 5, logRead: lt });').length === 0 && askedBare('const s = J.snapshot(job, { tail: 5 });\nok(s.logNotRead);').length === 0), 'CONTROLS: a planted bare tail is caught; one with its read, and one that asserts «not read», are not');
}

console.log('⑫ r11226 S1–S5 — the bound measures the read; nothing kept on a wait in our own line; a free slot to another job; an archived job looked up again; the stall said once');
{
  // S1: THE BOUND MEASURES THE READ, NEVER THE HUB's LOOP — the stand-in's open waits on a REAL I/O (a stat of this suite's own file):
  // the read answers in the loop's poll phase. The leg holds the loop past the bound in a CHECK-phase stretch (never a timer's own callback)
  // THE PLACEMENT: the stand-in's open hands its REAL I/O to the threadpool and then HOLDS the loop four bounds in that same stretch (a
  // microtask, never a timer's own callback): the stat answers during the hold; when the loop comes back, its timers phase comes BEFORE the
  // poll phase that carries the answer
  const real = (Mod, tag) => { const files = new Map(), LF = standIn(files, { hold: () => { const p = fs.promises.stat(path.join(ROOT, 'package.json')); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400); return p; } }); const J = engineOf(Mod, mkDir('job-log-reads-s1-' + tag), LF, { logReadBoundMs: 100 }), j = mkJob(`jb-1c1c000${tag === 'g' ? 1 : 2}`); J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: lines(2, 's1'), ino: 121 }); return { J, j, LF }; };
  const drive = ({ J, j }) => J.logTailOf(j, { tail: 2 });
  const g1 = await drive(real({ JobManager }, 'g')), r1 = await drive(real(C.atTimer, 'r'));
  ok(verdictOf(!!g1 && /s1 2/.test(g1.text || '')), 'S1: a read that answered while the hub\'s loop was held past the bound is TAKEN — the verdict waits past this turn\'s I/O', g1);
  ok(gateOf(!!r1 && /not read within/.test(r1.notRead || '')), 'RED (this tip, a copy: the verdict at the timer): the read that had answered is counted «not read (the disk did not answer)»', r1);

  // S2: «NOT READ» IS KEPT ONLY FOR A READ THAT WAS OUT — six ended runs owed their last line (a first start after the update), a disk
  // that never answers, two slots
  const never = new Promise(() => { });
  const s2 = async (Mod, tag) => {
    const files = new Map(), LF = standIn(files, { hold: () => never });
    const J = engineOf(Mod, mkDir('job-log-reads-s2-' + tag), LF, { logReadBoundMs: 100 });
    const js = [1, 2, 3, 4, 5, 6].map((k) => { const j = mkJob(`jb-2c2c${tag === 'g' ? 0 : 1}00${k}`, { state: 'failed' }); j.runs[0].endedAt = T0 - 30e3; J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: lines(1, 'w' + k), ino: 130 + k }); return j; });
    J._lastLinesOwed();
    await waitFact(() => js.every((j) => !j.runs[0]._lastAsked || !!j.runs[0].lastLineNot));
    return { opens: LF.opens, kept: js.filter((j) => j.runs[0].lastLineNot).map((j) => j.runs[0].lastLineNot), owed: js.filter((j) => !j.runs[0].lastLineNot && !j.runs[0]._lastAsked).length };
  };
  const g2 = await s2({ JobManager }, 'g'), r2 = await s2(C.keepWaited, 'r');
  ok(verdictOf(g2.opens === 2 && g2.kept.length === 2 && g2.kept.every((w) => /the disk did not answer/.test(w)) && g2.owed === 4), `S2: of six owed lines, four asked a sweep; the two reads that were OUT keep «not read (the disk did not answer)», the two that only WAITED keep nothing and stay owed, with the two not asked — ${g2.kept.length} kept, ${g2.owed} owed`, g2);
  ok(gateOf(r2.kept.length === 6 && r2.opens === 2), `RED (this tip, a copy): all six asked at once, and the four never started are kept «not read» for good (${r2.kept.length} kept, ${r2.opens} reads ever started)`, r2);

  // S3: A FREE SLOT GOES TO THE LONGEST-WAITING OTHER JOB — A and B hold both slots, A asks again, C waits for a slot; A's read returns
  const s3 = async (Mod, tag) => {
    const g = gates(), files = new Map(), LF = standIn(files, { hold: (p, t) => g(t).p }), order = [];
    const J = engineOf(Mod, mkDir('job-log-reads-s3-' + tag), LF, { logReadBoundMs: 60000 });
    const [A, B, Cj] = ['a', 'b', 'c'].map((x, k) => { const j = mkJob(`jb-3c3c${tag === 'g' ? 0 : 1}00${k + 1}`); J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: lines(1, x), ino: 140 + k }); return j; });
    const open0 = LF.open; LF.open = (p, ...r) => { order.push(p); return open0(p, ...r); };
    const asks = [J.logTailOf(A, { tail: 2 }), J.logTailOf(B, { tail: 2 })];
    await waitFact(() => LF.opens === 2);
    asks.push(J.logTailOf(A, { tail: 2 }), J.logTailOf(Cj, { tail: 2 }));
    g(1).r(); await waitFact(() => LF.opens === 3);
    const third = order[2];
    for (let t = 2; t <= 4; t++) g(t).r();
    await Promise.all(asks);
    return { third: third === logOf(J, Cj) ? 'C' : third === logOf(J, A) ? 'A' : '?' };
  };
  const g3 = await s3({ JobManager }, 'g'), r3 = await s3(C.sameJob, 'r');
  ok(verdictOf(g3.third === 'C'), `S3: the slot A's read gave back went to C, the job waiting longest, before A's second asker (${g3.third})`, g3);
  ok(gateOf(r3.third === 'A'), `RED (this tip, a copy): the same job took the slot again (${r3.third})`, r3);

  // S4: AN ARCHIVED JOB CLEARED WHILE ITS TAIL WAS OUT — the clear writes a cleared COPY; after the read the record is looked up again
  {
    const RC = require(path.join(ROOT, 'src/record-clear.js'));
    const J = engineOf({ JobManager }, mkDir('job-log-reads-s4'), standIn(new Map()));
    const old = mkJob('jb-4c4c0001', { name: 'payroll salaries sync', state: 'done' }); old.archivedAt = T0;
    const cleared = RC.clearedRecord(old, { kind: 'job', by: 'owner', at: T0 + 1000 });
    J.archivedById = (id) => (id === old.id ? cleared : null);   // the archive as it stands after the clear
    const lt = { text: 'Subject: the made-up salaries' }, words = (o) => /salaries/.test(JSON.stringify(o));
    const now = J.archivedAfterRead(old, lt);
    ok(verdictOf(now.rec === cleared && !!now.logRead && now.logRead.withheld === true && !words(J.snapshotArchived(now.rec, { tail: 5, logRead: now.logRead }))), 'S4: the archived job cleared while its tail was out — the answer is built from the record as it stands after the read: the tail withheld, no word of the name', now.logRead);
    ok(gateOf(words(J.snapshotArchived(old, { tail: 5, logRead: lt }))), 'RED (this tip\'s road: the record and the tail from before the clear): the answer carries the tail and the name the clear took');
    const AR = fs.readFileSync(path.join(ROOT, 'src/agent-routes.js'), 'utf-8'), WI = fs.readFileSync(path.join(ROOT, 'src/server/jobs-wiring.js'), 'utf-8');
    ok(verdictOf(/a\.jm\.archivedAfterRead\(arc, lt0\)/.test(AR) && /jm\.archivedAfterRead\(rec, lt0\)/.test(WI)), 'S4 WIRING: the agent\'s route and the panel\'s route both build an archived answer through archivedAfterRead');
  }

  // S5: THE STALL IS SAID ONCE FOR THE HUB — every slot held by a read past its bound: ONE line (the job by its id, no path); ONE when a
  // slot comes back
  {
    const logs = [], g = gates(), files = new Map(), LF = standIn(files, { hold: (p, t) => g(t).p });
    const J = engineOf({ JobManager }, mkDir('job-log-reads-s5'), LF, { logReadBoundMs: 100, log: (l) => logs.push(String(l)) });
    const js = ['x', 'y', 'z'].map((x, k) => { const j = mkJob(`jb-5c5c000${k + 1}`); J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: lines(1, x), ino: 150 + k }); return j; });
    await Promise.all(js.map((j) => J.logTailOf(j, { tail: 1 })));   // x and y out past their bound, z waited for a slot
    await J.logTailOf(js[0], { tail: 1 });   // a later asker of x, its read still out
    const stall = () => logs.filter((l) => /reads are out and have not returned/.test(l)), back = () => logs.filter((l) => /a read returned/.test(l));
    const said = stall().length;
    g(1).r(); await waitFact(() => back().length === 1);
    g(2).r(); await waitFact(() => LF.live === 0);
    ok(verdictOf(said === 1 && stall().length === 1 && back().length === 1 && ![...stall(), ...back()].some((l) => /\//.test(l)) && /jb-5c5c000/.test(stall()[0] || '')), `S5: the stall said ONCE for the hub (${said}) and once when a slot came back (${back().length}) — the job by its id, no path`, { stall: stall(), back: back() });
  }
}

console.log('⑬ r11345 — a refusal at the door is a wait; whether an asker still waited is decided at the instant its bound fires');
{
  const never = new Promise(() => { });
  // THE LINE-FULL ROAD (the MUST): the job's line already holds its LOG_LINE_MAX (8) askers — one read out on a disk that has not
  // answered yet, eight waiting — when its ended run's last line is asked: refused at the door (`ELINE`, no read started). Nothing is
  // kept: the line stays owed, the owed sweep asks it again, and once the disk answers it is READ
  const full = async (Mod, tag) => {
    const g = gates(), files = new Map(), LF = standIn(files, { hold: (p, t) => (t === 1 ? g(1).p : null) });
    const J = engineOf(Mod, mkDir('job-log-reads-full-' + tag), LF, { logReadBoundMs: 60000 });
    const j = mkJob(`jb-6d6d${tag === 'g' ? 0 : 1}001`, { state: 'failed' }); j.runs[0].endedAt = T0 - 30e3; J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: lines(3, 'f'), ino: 161 });
    const run = j.runs[0], shows = Array.from({ length: 9 }, () => J.logTailOf(j, { tail: 1 }));   // one out, eight waiting: the line full
    await waitFact(() => LF.opens === 1);
    J._keepLastLine(j, run);   // the run's end asks its last line
    await waitFact(() => !run._lastAsked || !!run.lastLineNot);
    const door = { kept: run.lastLineNot || null, owed: !run._lastAsked && run.lastLine == null && !run.lastLineNot, started: LF.opens - 1 };
    g(1).r(); await Promise.all(shows);   // the disk answers: the line drains
    // the owed sweep — it asks (or skips) at once; its OWN asks counted (a run's `_lastAsked` is no witness: a copy that keeps «not read»
    // never clears it after the first ask)
    let sweptAsks = 0; const keep0 = J._keepLastLine.bind(J); J._keepLastLine = (jj, rr) => { sweptAsks++; return keep0(jj, rr); };
    J._lastLinesOwed();
    J._keepLastLine = keep0;
    const swept = sweptAsks > 0;
    if (swept) await waitFact(() => run.lastLine != null || !!run.lastLineNot);
    return { door, swept, last: run.lastLine == null ? null : run.lastLine, notAfter: run.lastLineNot || null };
  };
  const gF = await full({ JobManager }, 'g'), rF = await full(C.doorKept, 'r');
  ok(verdictOf(gF.door.kept === null && gF.door.owed && gF.door.started === 0 && gF.swept && /f 3/.test(gF.last || '') && !gF.notAfter), `MUST: the line full (eight askers waiting): the last line refused at the door is a WAIT — no read started, nothing kept, owed; the owed sweep asks it again and it is READ («${gF.last}»)`, gF);
  ok(gateOf(/already wait/.test(rF.door.kept || '') && !rF.swept && rF.last === null), `RED (this tip, a copy): the refusal kept «not read» for good and the owed sweep skips it («${rF.door.kept}»)`, rF);

  // THE WAIT DECIDED AT THE BOUND (the SHOULD): A (a show) is out, B (the run's last line) waits behind it in the job's line. THE
  // PLACEMENT, by due times (no race): A's open sets its answer due a bound and a half from now, then HOLDS the hub's loop four bounds (S1's
  // hold); when the loop comes back, A's bound, B's bound and A's answer are all due in ONE timers phase and run in that order — so A's
  // read answers AFTER B's bound fired and BEFORE B's deferred verdict, and B's read goes OUT in that very turn
  const atBound = async (Mod, tag) => {
    const BOUND = 40, files = new Map();   // short: the order is by due times, whatever the bound
    const LF = standIn(files, { hold: (p, t) => (t === 1 ? new Promise((r) => { setTimeout(r, BOUND * 1.5); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, BOUND * 4); }) : never) });
    const J = engineOf(Mod, mkDir('job-log-reads-bound-' + tag), LF, { logReadBoundMs: BOUND });
    const j = mkJob(`jb-7d7d${tag === 'g' ? 0 : 1}001`, { state: 'failed' }); j.runs[0].endedAt = T0 - 30e3; J.jobs.set(j.id, j); files.set(logOf(J, j), { buf: lines(2, 'b'), ino: 171 });
    const run = j.runs[0], show = J.logTailOf(j, { tail: 2 });   // A: out first
    J._keepLastLine(j, run);   // B: waits behind A
    const a = await show;
    await waitFact(() => LF.opens === 2 && (!run._lastAsked || !!run.lastLineNot));
    return { a: a && (a.text || a.notRead), opens: LF.opens, kept: run.lastLineNot || null, owed: !run._lastAsked && run.lastLine == null && !run.lastLineNot };
  };
  const gB = await atBound({ JobManager }, 'g'), rB = await atBound(C.waitAtVerdict, 'r');
  ok(verdictOf(/b 2/.test(gB.a || '') && gB.opens === 2 && gB.kept === null && gB.owed), `SHOULD: an asker still WAITING when its bound fired is a wait though its read went out in that very turn — nothing kept, owed (${gB.opens} reads started)`, gB);
  ok(gateOf(/the disk did not answer/.test(rB.kept || '') && !rB.owed && rB.opens === 2), `RED (this tip, a copy: «still waiting» read at the deferred verdict): kept «${rB.kept}» for good after a read of nought milliseconds`, rB);
}

console.log('⑭ row B-1ec1 slice A (主开发 r14077 / r14113) — a run\'s process record and its bound read OFF the loop on a line of their own, once, kept with the run; not read stays unknown');
{
  const T1 = Date.now() - 120e3;
  // a stand-in file layer for the records (the engine's recFs seam): a HELD read never answers — a data folder that does not answer
  const recOf = (held) => { const R = { reads: 0, out: 0, most: 0 }; R.readFile = async (p) => { R.reads++; R.out++; R.most = Math.max(R.most, R.out); if (held && held(p)) return new Promise(() => { }); try { return await fs.promises.readFile(p, 'utf-8'); } finally { R.out--; } }; return R; };
  const MOD = { JobManager };
  const ON_LOG_LINE = copy([["this._recAsk(() => (this.d.recFs || fs.promises).readFile(f, 'utf-8')", "this._logAsk(job, () => (this.d.recFs || fs.promises).readFile(f, 'utf-8')"]]);   // MUTANT: the records on the log line
  const WIDE = copy([['const REC_READS_OUT_MAX = 1,', 'const REC_READS_OUT_MAX = 8,']]);   // MUTANT: no cap of one
  const ANY_WHOLE = copy([["const recWhole = (name, v) => name === 'bound.json' || (name === 'pid.json' && ", "const recWhole = (name, v) => name === 'bound.json' || name === 'pid.json' || ("]]);   // MUTANT: a stamp with no start kept
  const NO_WAIT = copy([["if (recWaits(pa)) return this._stopWaitsForRecord(job, r0, force, pa, by);", "if (false) return this._stopWaitsForRecord(job, r0, force, pa, by);"]]);   // MUTANT: the Stop does not wait
  const OLD_NOPID = copy([["  _noPidFile(job, run) { const a = this._recKept(job, run, 'pid.json'); return a.state === 'missing' && a.askedAt >= spawnOf(run) + (this.d.startLookMs || START_LOOK_MS); }", "  _noPidFile(job, run) { try { fs.statSync(path.join(this._ctlDir(job, run.startedAt), 'pid.json')); return false; } catch (e) { return !!(e && e.code === 'ENOENT'); } }"]]);   // MUTANT: the tip's stat
  const OLD_BESIDE = copy([["      if (a && a.state === 'unreadable') { const what = recWaits(a) ?", "      if (false) { const what = recWaits(a) ?"]]);   // MUTANT: not read taken for «nothing beside»
  const OLD_DOOR = copy([["    if (!st && act && !this._waitsForDisk(run) && recWaits(this._recKept(job, run, 'pid.json'))) return 'unread';", ""]]);   // MUTANT: not read taken for «not the hub»

  // (a) THE LINE: five runs' first record reads HELD; a person's log read asked meanwhile is served at once; one record read out in all
  const sceneA = async (Mod, tag) => {
    const dir = mkDir('slicea-line-' + tag), R = recOf(() => true);
    const J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 60000 }));
    const jobs = [0, 1, 2, 3, 4].map((i) => { const j = mkJob('jb-1ec1a00' + i, { runs: [{ startedAt: T1 + i, trigger: 'manual' }] }); J.jobs.set(j.id, j); return j; });
    for (const j of jobs) J._readStamp(j);
    const lp = logOf(J, jobs[0]); fs.mkdirSync(path.dirname(lp), { recursive: true }); fs.writeFileSync(lp, 'line 1\nline 2\n');
    const asked = J._logAsk(jobs[0], () => J._logWindow(lp, { max: 4096 })), line = J._logLines && J._logLines.get(jobs[0].id);
    const behind = !!(line && line.out && line.waiting.length);   // road (1), 主开发 r15147 (3): judged by the line itself — the person's read stands in it behind a read that never returns; nothing is waited for
    const r = behind ? null : await Promise.race([asked, new Promise((x) => { const t = setTimeout(() => x(null), 1500); t.unref?.(); })]);
    const out = { served: !!r && r.ok !== false, behind, most: R.most, out: J._recOut || 0 };
    try { J.shutdown(); } catch { }
    return out;
  };
  // (b) A RECORD KEPT ONLY WHOLE: absent (answered), then a stamp with no start (not kept), then whole (kept: never read again)
  const sceneB = async (Mod, tag) => {
    const dir = mkDir('slicea-whole-' + tag), J = started(engineOf(Mod, dir, undefined, {}));
    const j = mkJob('jb-1ec1b001', { runs: [{ startedAt: T1, trigger: 'manual' }] }); J.jobs.set(j.id, j); const run = j.runs[0];
    const ctl = J._ctlDir(j, run.startedAt), pf = path.join(ctl, 'pid.json'); fs.mkdirSync(ctl, { recursive: true });
    const settle = () => waitFact(() => !run._recAsk || !run._recAsk.size, 3000);
    const s0 = J._recKept(j, run, 'pid.json').state; await settle(); const s1 = J._recKept(j, run, 'pid.json'); await settle(); const np1 = J._noPidFile(j, run);
    fs.writeFileSync(pf, JSON.stringify({ pid: process.pid, starttime: 0 })); J._recKept(j, run, 'pid.json'); await settle(); const s2 = J._recKept(j, run, 'pid.json'); await settle();
    fs.writeFileSync(pf, JSON.stringify({ pid: process.pid, starttime: 12345, bootId: 'b' })); J._recKept(j, run, 'pid.json'); await settle(); const s3a = J._recKept(j, run, 'pid.json'), s3 = s3a.state, s3start = s3a.value && s3a.value.starttime;
    fs.rmSync(pf); const s4 = J._recKept(j, run, 'pid.json').state;
    try { J.shutdown(); } catch { }
    return { s0, s1: s1.state, np1, s2: s2.state, s2notWhole: !!s2.notWhole, s3, s3start, s4 };
  };
  // (c) A STOP BEFORE THE FIRST ANSWER: it waits, said at once; at the read's bound, said by name that the job could not be reached
  const sceneC = async (Mod, tag) => {
    const dir = mkDir('slicea-stop-' + tag), R = recOf(() => true);
    const J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 150 }));
    const j = mkJob('jb-1ec1c001', { kind: 'service', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j);
    const said = [], T0f = J._touch.bind(J); J._touch = (jb, ev) => { if (ev && ev.what) said.push(ev.what); return T0f(jb, ev); };
    const r = J.stop(j) || {};
    if (r.waits) await waitFact(() => said.some((w) => /could not reach the job/.test(w)), 2000);   // road (1): a press that does not wait is never told so later — the red ends at its press
    const out = { waits: r.waits || null, words: r.words || r.error || '', pending: !!j._stopRequested, down: j.desiredUp === false, reached: said.filter((w) => /could not reach the job/.test(w)).length };
    try { J.shutdown(); } catch { }
    return out;
  };
  // (d) THE READERS WHILE NOT READ: the failed start's judge, the start beside a run, the main door
  const sceneD = async (Mod, tag) => {
    const dir = mkDir('slicea-unread-' + tag), R = recOf(() => true);
    const J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 60000, startLookMs: 1 }));
    const j = mkJob('jb-1ec1d001', { runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1, ask: 'started' }] }); J.jobs.set(j.id, j); const run = j.runs[0];
    const out = { noPid: J._noPidFile(j, run), beside: J._besideLive(j, 'boot'), door: J._hubIsMain(j, run, { act: true }) };
    try { J.shutdown(); } catch { }
    return out;
  };
  // (e) 主开发 r14118 S1: A STOP THAT WAITED NEVER CHANGES THE HUB's OWN JOB. Two processes of this suite's own making (detached: a group
  // of their own, ended by the scene) stand for two runs' wrappers; the engine's fast seam (`hubParentPid`) names the first as this hub's
  // parent. Every record read waits until the scene opens the folder. Every signal of the engine is COUNTED and NEVER DELIVERED (the one
  // signal door, proc-identity's signalIdentity, held for the scene). Presses while unread: the hub's own job's Stop, its restart (a second
  // job of the same run's process), its removal with a stop (a third), and another job's Stop
  const PI = require(path.join(ROOT, 'src/proc-identity.js'));
  const { spawn } = require('node:child_process');
  const AS_BUILT = copy([["    { const was = run._stopWaits; run._stopWaits = { verb: 'stop', force: !!force, by, caller: null, at: now(), ...(was && was.owed ? { owed: was.owed } : {}) }; }", "    delete job._startAfterStop; delete job._press;\n    if (job.kind === 'service' || job.kind === 'cron') job.desiredUp = false;\n    job._stopRequested = true; if (force) job._stopForce = true; delete run._recStopSaid;"]]);   // MUTANT: the wait road as built (the job marked)
  const sceneE = async (Mod, tag) => {
    const kids = [0, 1].map(() => spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' }));
    const sig0 = PI.signalIdentity, sigs = [];
    PI.signalIdentity = (id, s) => { sigs.push({ pid: Number(id && id.pid), s }); return { ok: true }; };   // counted, never delivered
    let open = null; const opened = new Promise((r) => { open = r; });
    const R = { readFile: async (f) => { await opened; return fs.promises.readFile(f, 'utf-8'); } };
    const dir = mkDir('slicea-s1-' + tag);
    let J = null;
    try {
      await waitFact(() => kids.every((k) => !!PI.identityOf(k.pid)), 2000);
      const [hubW, other] = kids.map((k) => PI.identityOf(k.pid));
      J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 60000, hubParentPid: hubW.pid }));
      const said = [], T0f = J._touch.bind(J); J._touch = (jb, ev) => { if (ev && ev.what) said.push(jb.id + ' ' + ev.what); return T0f(jb, ev); };
      const mk = (id, st) => { const j = mkJob(id, { kind: 'service', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j); const ctl = J._ctlDir(j, T1); fs.mkdirSync(ctl, { recursive: true }); fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(st)); return j; };
      const H = mk('jb-1ec1e001', hubW), H2 = mk('jb-1ec1e002', hubW), H3 = mk('jb-1ec1e003', hubW), O = mk('jb-1ec1e004', other), V = mk('jb-1ec1e005', hubW);
      const VL = J._vaultLive.bind(J); J._vaultLive = (j) => j === V || VL(j);   // V: a job whose vault value is taken back while its record is not read
      let saves = 0; const S0 = J._save.bind(J); J._save = (...x) => { saves++; return S0(...x); };
      const pH = J.stop(H) || {}, pR = J.restart(H2) || {}, pRm = J.rm(H3, { stop: true }) || {}, pO = J.stop(O) || {}, pV = J.vaultRevoked(V.id, 'its vault value was taken back');
      const atPress = { saves, marked: [H, H2, H3, O, V].filter((j) => j._stopRequested || j.desiredUp === false || j._startAfterStop).map((j) => j.id), sigs: sigs.length };
      open();
      const settled = await waitFact(() => [H, H2, H3, O, V].every((j) => j.runs[0]._rec && j.runs[0]._rec['pid.json'] && j.runs[0]._rec['pid.json'].state === 'data' && !j.runs[0]._stopWaits), 3000);
      if (Mod === MOD) await waitFact(() => sigs.some((x) => x.pid === other.pid), 3000);   // road (1): the red is judged by what its press marked (atPress); the other job's SIGTERM goes at its stop intent's landing (_termRun's pending road)
      const toPid = (n) => sigs.filter((x) => x.pid === n).length;
      return { pH: pH.waits || pH.error || null, pR: pR.pending ? 'pending' : pR.error || null, pRwords: pR.words || '', pRm: pRm.code || pRm.error || null, pO: pO.waits || null, atPress, settled,
        refusedH: said.filter((w) => w.startsWith(H.id + ' ') && /refused — this job is the running VibeSpace/.test(w)).length,
        refusedH2: said.filter((w) => w.startsWith(H2.id + ' ') && /refused — this job is the running VibeSpace/.test(w)).length,
        hubSigs: toPid(hubW.pid), otherSigs: toPid(other.pid),
        pV, vSaid: said.some((w) => w.startsWith(V.id + ' ') && /it still runs: its process record has not been read yet/.test(w)), vStopped: said.some((w) => w.startsWith(V.id + ' stopped')),
        refusedV: said.filter((w) => w.startsWith(V.id + ' ') && /refused — this job is the running VibeSpace/.test(w)).length, V: { stopping: !!V._stopRequested, down: V.desiredUp === false },
        H: { stopping: !!H._stopRequested, down: H.desiredUp === false, state: H.state }, H2: { startAfter: !!H2._startAfterStop, down: H2.desiredUp === false, stopping: !!H2._stopRequested },
        H3: { kept: J.jobs.has(H3.id), stopping: !!H3._stopRequested, down: H3.desiredUp === false }, O: { stopping: !!O._stopRequested, down: O.desiredUp === false } };
    } finally {
      PI.signalIdentity = sig0;
      if (J) { for (const j of J.jobs.values()) for (const x of j._killSteps || []) clearTimeout(x); try { J.shutdown(); } catch { } }
      for (const k of kids) { try { k.kill('SIGKILL'); } catch { } }
    }
  };
  // (f) 主开发 r14118 S3: A BOUND RECORD NEVER WRITTEN (job-wrapper.js writeBound's failed write, never written again) IS NOT READ EVERY
  // PASS — an ANSWERED absent asked past its run's look (the start's look and REC_BOUND_LOOK_MS more) is FINAL; inside the look an absent
  // is asked again, and the record that lands then is kept
  const FINAL_GONE = copy([["const recHeld = (k) => !!k && ((k.state === 'data' && !k.notWhole) || !!k.final);", "const recHeld = (k) => !!k && ((k.state === 'data' && !k.notWhole) || false);"]]);   // MUTANT: no final absent
  const sceneF = async (Mod, tag) => {
    const dir = mkDir('slicea-bound-' + tag), R = recOf(null);
    const J = started(engineOf(Mod, dir, undefined, { recFs: R, startLookMs: 1000, recBoundLookMs: 1000 }));
    const now0 = Date.now();
    const old = mkJob('jb-1ec1f001', { runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }), young = mkJob('jb-1ec1f002', { runs: [{ startedAt: now0, trigger: 'manual', spawnedAt: now0 }] });
    for (const j of [old, young]) { J.jobs.set(j.id, j); fs.mkdirSync(J._ctlDir(j, j.runs[0].startedAt), { recursive: true }); }
    const settle = (run) => waitFact(() => !run._recAsk || !run._recAsk.size, 3000);
    const reads = async (j, n) => { const r0 = R.reads; for (let i = 0; i < n; i++) { J._ctlJson(j, j.runs[0], 'bound.json'); await settle(j.runs[0]); } return R.reads - r0; };
    const oldReads = await reads(old, 5), youngReads = await reads(young, 3);
    fs.writeFileSync(path.join(J._ctlDir(young, young.runs[0].startedAt), 'bound.json'), JSON.stringify({ mb: 0, by: 'none', why: 'made-up' }));
    J._ctlJson(young, young.runs[0], 'bound.json'); await settle(young.runs[0]);
    const youngKept = !!J._ctlJson(young, young.runs[0], 'bound.json');
    const st = J._recKept(old, old.runs[0], 'bound.json');
    try { J.shutdown(); } catch { }
    return { oldReads, youngReads, youngKept, oldState: st.state, oldFinal: !!st.final };
  };
  // (g) 主开发 r14118 S4: MORE LIVE RUNS THAN THE LINE HOLDS — 100 live runs met by the pass at once, each with its process record and its
  // bound record to read (200 reads; the line takes REC_LINE_MAX waiting and one out; the rest are refused at once, ELINE: «not read»,
  // asked again at the next pass). Counted: the passes until every run's bound record is read and adopted; at every pass, no run judged
  const ELINE_ABSENT = copy([["        : a.state === 'missing' ? { state: 'missing', askedAt,", "        : a.state !== 'data' ? { state: 'missing', askedAt,"]]);   // MUTANT: «not read» (a full line) taken for an answered absent
  const sceneG = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const dir = mkDir('slicea-many-' + tag), R = recOf(null);
    let J = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      const st = PI.identityOf(kid.pid);
      J = started(engineOf(Mod, dir, undefined, { recFs: R, startLookMs: 1 }));
      const jobs = Array.from({ length: 100 }, (_, i) => { const at = T1 + i, j = mkJob('jb-1ec1g' + String(i).padStart(3, '0'), { runs: [{ startedAt: at, trigger: 'manual', spawnedAt: T1, ask: 'started' }] }); J.jobs.set(j.id, j); const ctl = J._ctlDir(j, at); fs.mkdirSync(ctl, { recursive: true }); fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(st)); fs.writeFileSync(path.join(ctl, 'bound.json'), JSON.stringify({ mb: 0, by: 'none', why: 'made-up' })); return j; });
      const passes = [];
      for (let n = 1; n <= 8; n++) {
        await J._sweep();
        await waitFact(() => !(J._recQ && J._recQ.length) && !J._recOut, 3000);
        const judged = jobs.filter((j) => j.state !== 'up' || j.runs[0].endedAt || j.runs.length > 1).length;
        passes.push({ n, bound: jobs.filter((j) => j.runs[0].memoryBound).length, judged });
        if (judged || jobs.every((j) => j.runs[0].memoryBound)) break;
      }
      return { passes, all: jobs.every((j) => j.runs[0].memoryBound), judged: passes[passes.length - 1].judged, most: R.most };
    } finally {
      if (J) { try { J.shutdown(); } catch { } }
      try { kid.kill('SIGKILL'); } catch { }
    }
  };
  // (h) 主开发 r14210 M1: THE STARTER's ANSWER LOST, the stamp on disk, its first ask NOT ANSWERED YET — the third road AWAITS the record:
  // the run is not failed, nothing signalled; when the record reads, the start is proven by its stamp. A process of this suite's own making
  // stands for the wrapper (detached); every signal of the engine counted and never delivered
  const OLD_THIRD = copy([["    return this._recWait(job, run, 'pid.json').then((a) => this._startStamped(job, run, specPath, trigger, r, a))\n", "    return Promise.resolve(this._ctlJson(job, run, 'pid.json')).then((st0) => this._startStamped(job, run, specPath, trigger, r, st0 ? { state: 'data', value: st0 } : { state: 'missing' }))\n"]]);   // MUTANT: the tip's synchronous read on the third road
  const sceneH = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const sig0 = PI.signalIdentity, sigs = []; PI.signalIdentity = (id, s) => { sigs.push(s); return { ok: true }; };   // counted, never delivered
    let open = null; const opened = new Promise((r) => { open = r; });
    const R = { readFile: async (f) => { await opened; return fs.promises.readFile(f, 'utf-8'); } };
    const dir = mkDir('slicea-m1-' + tag); let J = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 60000 }));
      const j = mkJob('jb-1ec1h001', { kind: 'service', state: 'starting', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1, ask: 'asked' }] }); J.jobs.set(j.id, j);
      const ctl = J._ctlDir(j, T1); fs.mkdirSync(ctl, { recursive: true }); fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid)));
      const pend = Promise.resolve(J._startAnswered(j, j.runs[0], path.join(ctl, 'spec.json'), 'manual', { unknown: true, why: 'a planted lost answer' }));
      const atAsk = { failed: j.state === 'failed' || !!j.runs[0].endedAt, sigs: sigs.length };
      open(); const a = await pend;
      return { atAsk, ask: j.runs[0].ask, state: j.state, ended: !!j.runs[0].endedAt, late: (J._lateStarts && J._lateStarts.size) || 0, sigs: sigs.length, answer: a && (a.ok ? 'ok' : a.error) };
    } finally { PI.signalIdentity = sig0; if (J) { try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (i) 主开发 r14210 M2: THE WAY OUT — a record that ANSWERED a failure (torn bytes; EACCES) is not «not read yet»: one Stop ends that run on
  // purpose by the base's road (nothing signalled from the record); a record NOT ANSWERED YET: the Stop waits
  const ANY_WAITS = copy([["if (recWaits(pa)) return this._stopWaitsForRecord(job, r0, force, pa, by);", "if (pa.state === 'unreadable') return this._stopWaitsForRecord(job, r0, force, pa, by);"]]);   // MUTANT: the tip's wait on any record unreadable
  const sceneI = async (Mod, tag) => {
    const R = { readFile: async (f) => { if (f.includes('jb-1ec1i001')) return '{"pid": 12'; if (f.includes('jb-1ec1i002')) throw Object.assign(new Error('permission denied'), { code: 'EACCES' }); return new Promise(() => { }); } };
    const dir = mkDir('slicea-m2-' + tag), J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 300 }));   // C's read never answers: its line's one slot is cut at its bound (A's and B's way out reads their bound records after it)
    const mk = (id) => { const j = mkJob(id, { kind: 'service', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j); return j; };
    const A = mk('jb-1ec1i001'), B = mk('jb-1ec1i002'), C = mk('jb-1ec1i003');   // torn, EACCES, never answers
    for (const j of [A, B, C]) J._recKept(j, j.runs[0], 'pid.json');   // the first asks
    const answered = await waitFact(() => [A, B].every((j) => { const k = j.runs[0]._rec && j.runs[0]._rec['pid.json']; return k && k.state === 'unreadable' && !k.waiting; }), 2000);
    const sA = J.stop(A) || {}, sB = J.stop(B) || {}, sC = J.stop(C) || {};
    if (!sA.waits || !sB.waits) await waitFact(() => !!A.runs[0].endedAt && !!B.runs[0].endedAt, 3000);   // the way out ends the run after its forward; road (1): two Stops that wait end nothing — judged at the press
    const out = { answered, a: { waits: sA.waits || null, ended: !!A.runs[0].endedAt }, b: { waits: sB.waits || null, ended: !!B.runs[0].endedAt }, c: { waits: sC.waits || null, ended: !!C.runs[0].endedAt } };
    try { J.shutdown(); } catch { }
    return out;
  };
  // (j) 主开发 r14210 M3: «WHOLE» IS A RULE OF WHAT IS KEPT — a stamp that parses with no start (a refused wrapper's where there is no
  // procfs) is ANSWERED as data to its reader, as the base did, and not kept (asked again)
  const WHOLE_ANSWER = copy([["      r[name] = a.state === 'data' ? { state: 'data', value: a.value, askedAt, askedMono, ...((name === 'exit.json' ? gone : recWhole(name, a.value)) ? {} : { notWhole: true }) }", "      r[name] = a.state === 'data' && (name === 'exit.json' ? gone : recWhole(name, a.value)) ? { state: 'data', value: a.value, askedAt, askedMono } : a.state === 'data' ? { state: 'unreadable', code: 'not whole yet', askedAt, askedMono }"]]);   // MUTANT: the tip — such a stamp answered «not whole yet» (row B-1ec1 slice C: the anchor restated — every answer carries askedMono)
  const sceneJ = async (Mod, tag) => {
    const dir = mkDir('slicea-m3-' + tag), J = started(engineOf(Mod, dir, undefined, {}));
    const j = mkJob('jb-1ec1j001', { runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j); const run = j.runs[0];
    const ctl = J._ctlDir(j, T1); fs.mkdirSync(ctl, { recursive: true }); fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid: 4321, bootId: 'b' }));
    J._recKept(j, run, 'pid.json'); await waitFact(() => !run._recAsk.size, 2000);
    const st = J._readStamp(j), k = run._rec['pid.json'];
    J._recKept(j, run, 'pid.json'); const askedAgain = run._recAsk.size === 1;
    await waitFact(() => !run._recAsk.size, 2000);
    try { J.shutdown(); } catch { }
    return { stamp: !!st && st.pid === 4321, kept: !!(k && k.state === 'data' && !k.notWhole), askedAgain };
  };
  // (k) 主开发 r14210 M4: AFTER A RESTART a down service whose last run KEPT a process: the clear AWAITS its run's two records (never a cut
  // on a first «not read yet»), signals the kept process (a process of this suite's own making, detached) and clears; nothing saved as a cut
  const NO_AWAIT_CLEAR = copy([["    { const w = this._recAwait([[job, run, 'bound.json'], [job, run, 'pid.json']]); if (w) { const ans = await w; if (ans.some((a) => recWaits(a) && a.code !== 'ETIMEDOUT')) return; } }   // an answer already in hand awaits nothing (the clear's own order, as the base's)\n", ""]]);   // MUTANT: the tip's clear (no wait)
  const sceneK = async (Mod, tag) => {
    // the kept process: a sleep ORPHANED by a detached sh (its own group, never under this hub — the hub test spares what runs under the hub)
    const sh = spawn('sh', ['-c', 'sleep 60 >/dev/null 2>&1 & echo $!'], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] });
    let shOut = ''; sh.stdout.on('data', (b) => { shOut += b; });
    const dir = mkDir('slicea-m4-' + tag); let J = null, id = null;
    try {
      await waitFact(() => /^\d+\s*$/.test(shOut), 2000);
      const kpid = Number(shOut.trim()); await waitFact(() => !!PI.identityOf(kpid), 2000);
      id = PI.identityOf(kpid);
      J = started(engineOf(Mod, dir, undefined, {}));
      const run = { startedAt: T1, trigger: 'manual', spawnedAt: T1, endedAt: T1 + 1000, left: { kept: true, n: 1, pids: [[id.pid, id.starttime]], boot: id.bootId } };
      const j = mkJob('jb-1ec1k001', { kind: 'service', state: 'down', desiredUp: true, runs: [run] }); J.jobs.set(j.id, j);
      const ctl = J._ctlDir(j, T1); fs.mkdirSync(ctl, { recursive: true }); fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid: 999999, starttime: 1, bootId: id.bootId }));   // its wrapper: long gone
      await J._clearKept(j, run);
      const killed = run.left.cut ? PI.aliveIdentity(id) !== true : await waitFact(() => PI.aliveIdentity(id) !== true, 3000);   // road (1): a clear that saved its cut signals nothing — judged when it returns
      return { cut: run.left.cut ? run.left.cut.why : null, cleared: !!(run.left.cleared || run.left.gone), killed };
    } finally { if (J) { try { J.shutdown(); } catch { } } if (id && PI.aliveIdentity(id) === true) PI.signalIdentity(id, 'SIGKILL'); }   // this suite's own sleep, by its identity
  };
  // (l) 主开发 r14247: A PRESS's OWN DOOR CAN WAIT — a Stop right after its run's record appears, pressed AS ITS DOOR PRESSES IT (pressReady
  // first): on a healthy file layer it stops AT ONCE (the base's verdict, its signal counted, never delivered); with the file layer held it
  // waits past the line's bound and says so (nothing signalled). RED: the door without its helper — the healthy press waits on «not read yet»
  const NO_HELPER = copy([["    return run ? this._recAwait([[job, run, 'pid.json'], [job, run, 'bound.json'], [job, run, 'stopping.json'], [job, run, 'exit.json']], { fresh: true }) : null;", "    return null;"]]);   // MUTANT: no helper at the door
  const sceneL = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const sig0 = PI.signalIdentity, sigs = []; PI.signalIdentity = (id, s) => { sigs.push(s); return { ok: true }; };   // counted, never delivered
    let held = false; const R = { readFile: async (f) => (held ? new Promise(() => { }) : fs.promises.readFile(f, 'utf-8')) };
    const dir = mkDir('slicea-press-' + tag); let J = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 200 }));
      const mk = (id) => { const j = mkJob(id, { kind: 'service', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j); const ctl = J._ctlDir(j, T1); fs.mkdirSync(ctl, { recursive: true }); fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid))); return j; };
      const A = mk('jb-1ec1l001');
      await (J.pressReady(A) || null); const sA = J.stop(A) || {};
      const healthy = { waits: sA.waits || null, stopping: !!A._stopRequested };
      await waitFact(() => sigs.length > 0, Mod === MOD ? 3000 : 300); healthy.sigs = sigs.length;
      held = true; const B = mk('jb-1ec1l002');
      await (J.pressReady(B) || null); const sB = J.stop(B) || {};
      return { healthy, held: { waits: sB.waits || null, words: sB.words || '', stopping: !!B._stopRequested } };
    } finally { PI.signalIdentity = sig0; if (J) { for (const j of J.jobs.values()) for (const x of j._killSteps || []) clearTimeout(x); try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (m) row B-1ec1 slice B (主开发 r14412 (b) 1): AN EXIT RECORD IS KEPT ONLY ONCE WHOLE AND ITS WRAPPER PROVEN GONE — read while its wrapper
  // still lives (its late wait) the record is that read's answer, not kept; rewritten (the leg changes its code to tell the two apart) and the
  // wrapper proven gone, the pass asks it again and ends the run on the REWRITE. RED: a copy that keeps an exit record at its first whole read
  const KEEP_FIRST = copy([["      r[name] = a.state === 'data' ? { state: 'data', value: a.value, askedAt, askedMono, ...((name === 'exit.json' ? gone : recWhole(name, a.value)) ? {} : { notWhole: true }) }", "      r[name] = a.state === 'data' ? { state: 'data', value: a.value, askedAt, askedMono, ...((name === 'exit.json' ? true : recWhole(name, a.value)) ? {} : { notWhole: true }) }"]]);   // MUTANT: kept at its first whole read (row B-1ec1 slice C: the anchor restated — every answer carries askedMono)
  const deadKid = async (kid) => { try { kid.kill('SIGKILL'); } catch { } await waitFact(() => !PI.identityOf(kid.pid), 3000); };
  const sceneM = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const dir = mkDir('sliceb-keep-' + tag); let J = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, {}));
      const j = mkJob('jb-1ec1m001', { kind: 'task', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, T1), ef = path.join(ctl, 'exit.json'); fs.mkdirSync(ctl, { recursive: true });
      fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid)));
      fs.writeFileSync(ef, JSON.stringify({ code: 0, endedAt: Date.now() }));   // the wrapper's end record, written FIRST (its late wait follows)
      await (J.pressReady(j) || null);   // a reader while the wrapper still lives
      const first = run._rec && run._rec['exit.json'], keptAlive = !!(first && first.state === 'data' && !first.notWhole);
      fs.writeFileSync(ef, JSON.stringify({ code: 7, endedAt: Date.now() }));   // its late wait's rewrite (here its code: the two told apart)
      await deadKid(kid);
      await J._sweep();   // the pass: the wrapper proven gone, its exit record asked after the proof, the end judged on it
      const k = run._rec && run._rec['exit.json'];
      return { keptAlive, ended: !!run.endedAt, exit: run.exit, keptAfter: !!(k && k.state === 'data' && !k.notWhole) };
    } finally { if (J) { try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (n) row B-1ec1 slice B (主开发 r14412 (b) 2): A STOPPING RECORD IS NEVER KEPT — each stop of the wrapper writes its own (its drain's, then its
  // own stop's): each press reads it afresh, as its door makes it. RED: a copy that keeps it — the second press reads the first stop's record
  const KEEP_STOPPING = copy([["const recWhole = (name, v) => name === 'bound.json' || (", "const recWhole = (name, v) => name === 'bound.json' || name === 'stopping.json' || ("]]);   // MUTANT: the stopping record kept
  const sceneN = async (Mod, tag) => {
    const dir = mkDir('sliceb-stopping-' + tag), J = started(engineOf(Mod, dir, undefined, {}));
    try {
      const j = mkJob('jb-1ec1n001', { kind: 'task', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, T1), sf = path.join(ctl, 'stopping.json'); fs.mkdirSync(ctl, { recursive: true });
      const byNow = () => { const k = run._rec && run._rec['stopping.json']; return (k && k.value && k.value.by) || null; };
      fs.writeFileSync(sf, JSON.stringify({ by: 'drain', at: Date.now() }));
      await (J.pressReady(j) || null); const firstBy = byNow();
      fs.writeFileSync(sf, JSON.stringify({ by: 'signal', at: Date.now() }));   // the wrapper's own stop, after its drain
      await (J.pressReady(j) || null);
      return { firstBy, secondBy: byNow() };
    } finally { try { J.shutdown(); } catch { } }
  };
  // (o) row B-1ec1 slice B (主开发 r14412 (b) 3): NOT READ IS NEVER «NO EXIT RECORD» — its wrapper proven gone and its exit record's read held (a
  // data folder that does not answer within the line's bound): the pass does not end the run «with no code»; the folder answers — the next pass
  // ends it on its record. RED: a copy that reads «not answered» as absent — the run ended with no code while its record stood on disk
  const AS_ABSENT = copy([["    if (recWaits(a)) return { state: 'waiting' };", "    if (recWaits(a)) return { state: 'missing', value: null };"], ["  _exitOwed(run, exA) { return !!exA && (", "  _exitOwed(run, exA) { return false && ("]]);   // MUTANT: not read taken for absent
  const sceneO = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const gate = { open: false, waiters: [] }, R = { readFile: async (f, enc) => { if (/exit\.json$/.test(String(f)) && !gate.open) await new Promise((r) => gate.waiters.push(r)); return fs.promises.readFile(f, enc || 'utf-8'); } };
    const open = () => { gate.open = true; for (const w of gate.waiters.splice(0)) w(); };
    const dir = mkDir('sliceb-unread-' + tag); let J = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 300 }));
      const j = mkJob('jb-1ec1o001', { kind: 'task', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, T1); fs.mkdirSync(ctl, { recursive: true });
      fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid)));
      fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify({ code: 5, endedAt: Date.now() }));
      await deadKid(kid);
      await J._sweep();   // the wrapper proven gone, its exit record's read held past the bound
      const held = { ended: !!run.endedAt, exit: run.exit === undefined ? 'unset' : run.exit };
      open();   // the folder answers
      await J._sweep();
      return { held, after: { ended: !!run.endedAt, exit: run.exit } };
    } finally { open(); if (J) { try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (p) row B-1ec1 slice B (主开发 r14412 (c)): NO SYNCHRONOUS READ AFTER THE BOOT — a press, and the pass's judge of a gone wrapper's
  // update_window end, read the exit and stopping records and the wrapper file's time OFF the loop (counted at the fs: nought). RED: a copy whose
  // update window stats the wrapper file on the loop (the base's form)
  const STAT_ON_LOOP = copy([["    const k = this._wrapperAt;   // row B-1ec1 slice B:", "    try { fs.statSync(path.join(this.d.dataDir, 'bin', 'job-wrapper.js')); } catch { }   /* MUTANT: the base's stat on the loop */\n    const k = this._wrapperAt;   // row B-1ec1 slice B:"]]);
  const sceneP = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const dir = mkDir('sliceb-noloop-' + tag); let J = null;
    const rf = fs.readFileSync, sf = fs.statSync, hits = [], watch = (f) => /(?:exit|stopping)\.json$|job-wrapper\.js$/.test(String(f));
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, {}));
      fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), '// made-up wrapper\n');   // written after the boot: inside the update window
      { const t = (Date.now() + 1) / 1000; fs.utimesSync(path.join(dir, 'bin', 'job-wrapper.js'), t, t); }   // its time stated past the boot's (the coarse file clock may lag it): the end is the update's
      fs.readFileSync = function (f, ...a) { if (watch(f)) hits.push('read ' + path.basename(String(f))); return rf.call(this, f, ...a); };
      fs.statSync = function (f, ...a) { if (watch(f)) hits.push('stat ' + path.basename(String(f))); return sf.call(this, f, ...a); };
      const at = Date.now(), j = mkJob('jb-1ec1p001', { kind: 'service', runs: [{ startedAt: at, trigger: 'manual', spawnedAt: at }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, at); fs.mkdirSync(ctl, { recursive: true });
      fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid)));
      fs.writeFileSync(path.join(ctl, 'stopping.json'), JSON.stringify({ by: 'drain', at }));
      await (J.pressReady(j) || null);   // a press's records
      fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify({ code: null, endedAt: Date.now(), reason: 'update_window' }));
      await deadKid(kid);
      await J._sweep();   // the pass: the gone wrapper's update_window end — its exit record and the wrapper file's time awaited off the loop
      return { hits, ended: !!run.endedAt, cause: run.cause || null };
    } finally { fs.readFileSync = rf; fs.statSync = sf; if (J) { try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (q) row B-1ec1 slice B follow (主开发 r14441 / r14450 R1, r14484 (2)): THE WRAPPER FILE's TIME IS NEVER KEPT PAST WHAT CAN MOVE IT — (1) an
  // update rewrites the file while this hub runs (its time moves FORWARD): a first update_window end read it older than the boot (a fault of the
  // install, «wrapper-mismatch»); the file rewritten, the next pass's end (no time passed: inside the short cache) asks again — a time before
  // the boot is never cached — and is the update's («update_window»); (2) AN ANSWERED ERROR SERVES NO PASS: no file at the first end's pass —
  // owed, not judged; the file written, the next pass asks again and judges the update's end. Tasks (a service's mismatch end takes its restart
  // ladder). REDS: a copy keeping the time for the hub's life once it stood outside the window; a copy caching a time before the boot a quarter
  // window; a copy serving an answered error to the pass that asked it (the first follow's two forms)
  const KEEP_WRAPPER_AT = copy([["    if (k && ((k.at > 0 && !!k.pass && k.pass === this._passNo) || (k.at > (this._bootAt || 0) && now() - k.askedAt < UPDATE_WINDOW_MS / 4) || (k.at === 0 && !!k.pass && k.pass === this._passNo && k.askedAt - (k.errSince || k.askedAt) >= UPDATE_WINDOW_MS / 4))) return null;", "    if (k && (k.kept || (k.at > 0 && !!k.pass && k.pass === this._passNo) || (k.at > (this._bootAt || 0) && now() - k.askedAt < UPDATE_WINDOW_MS / 4) || (k.at === 0 && !!k.pass && k.pass === this._passNo && k.askedAt - (k.errSince || k.askedAt) >= UPDATE_WINDOW_MS / 4))) return null;"], ["      const was = this._wrapperAt; this._wrapperAt = { at, askedAt, pass, ...(at > 0 ? {} : { errSince: was && was.at === 0 && was.errSince ? was.errSince : askedAt }) };   // r14487: an unbroken run of errors keeps its first one's time", "      const was = this._wrapperAt; this._wrapperAt = { at, askedAt, pass, kept: !(at > (this._bootAt || 0) && now() - at < UPDATE_WINDOW_MS), ...(at > 0 ? {} : { errSince: was && was.at === 0 && was.errSince ? was.errSince : askedAt }) };   // r14487: an unbroken run of errors keeps its first one's time"]]);   // MUTANT: kept for the hub's life
  const OLD_CACHED = copy([["    if (k && ((k.at > 0 && !!k.pass && k.pass === this._passNo) || (k.at > (this._bootAt || 0) && now() - k.askedAt < UPDATE_WINDOW_MS / 4) || (k.at === 0 && !!k.pass && k.pass === this._passNo && k.askedAt - (k.errSince || k.askedAt) >= UPDATE_WINDOW_MS / 4))) return null;", "    if (k && ((k.at > 0 && !!k.pass && k.pass === this._passNo) || (k.at > 0 && now() - k.askedAt < UPDATE_WINDOW_MS / 4) || (k.at === 0 && !!k.pass && k.pass === this._passNo && k.askedAt - (k.errSince || k.askedAt) >= UPDATE_WINDOW_MS / 4))) return null;"]]);   // MUTANT: a time before the boot cached a quarter window (the first follow's form)
  const ERROR_SERVED = copy([["    if (k && ((k.at > 0 && !!k.pass && k.pass === this._passNo) || (k.at > (this._bootAt || 0) && now() - k.askedAt < UPDATE_WINDOW_MS / 4) || (k.at === 0 && !!k.pass && k.pass === this._passNo && k.askedAt - (k.errSince || k.askedAt) >= UPDATE_WINDOW_MS / 4))) return null;", "    if (k && ((!!k.pass && k.pass === this._passNo) || (k.at > (this._bootAt || 0) && now() - k.askedAt < UPDATE_WINDOW_MS / 4) || (k.at === 0 && !!k.pass && k.pass === this._passNo && k.askedAt - (k.errSince || k.askedAt) >= UPDATE_WINDOW_MS / 4))) return null;"]]);   // MUTANT: an answered error served to the pass that asked it (the first follow's form)
  const sceneQ = async (Mod, tag, absent) => {
    const kids = [0, 1].map(() => spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' }));
    const dir = mkDir('sliceb-wrapperat-' + tag), wf = path.join(dir, 'bin', 'job-wrapper.js'); let J = null;
    try {
      if (!absent) { fs.writeFileSync(wf, '// the installed wrapper\n'); const old = (Date.now() - 3600e3) / 1000; fs.utimesSync(wf, old, old); }   // older than the boot (absent: no file — its stat answers ENOENT)
      for (const k of kids) await waitFact(() => !!PI.identityOf(k.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, {}));
      const end = async (i) => {
        const at = Date.now() + i, j = mkJob('jb-1ec1q00' + i, { kind: 'task', runs: [{ startedAt: at, trigger: 'manual', spawnedAt: at }] }); J.jobs.set(j.id, j);
        const run = j.runs[0], ctl = J._ctlDir(j, at); fs.mkdirSync(ctl, { recursive: true });
        fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kids[i].pid)));
        fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify({ code: null, endedAt: Date.now(), reason: 'update_window' }));
        await deadKid(kids[i]); await J._sweep();
        return run;
      };
      const r0 = await end(0), first = r0.cause || null;
      if (J._wrapperAtP) await J._wrapperAtP;   // an ask its judge left in flight (the file still as it was) answered before the update lands — the next pass's ask is its own
      fs.writeFileSync(wf, '// the update\'s wrapper\n'); { const t = (Date.now() + 1) / 1000; fs.utimesSync(wf, t, t); }   // an update writes the file while this hub runs: its time moves forward (stated past the boot's — the coarse file clock may lag it)
      if (absent) { await J._sweep(); return { first, second: r0.cause || null }; }   // (2): the owed end, judged by the next pass
      const second = (await end(1)).cause || null;   // (1): the next pass's end, no time passed
      return { first, second };
    } finally { if (J) { try { J.shutdown(); } catch { } } for (const k of kids) { try { k.kill('SIGKILL'); } catch { } } }
  };
  // (q) scene three (主开发 r14487): AN ERROR ANSWERED FOR A WHOLE QUARTER OF THE WINDOW IS JUDGED AS THE BASE JUDGED A FAILED STAT — no wrapper
  // file at every pass: its end owed while the file has its time to be put back by an update; once errors have answered for a quarter of the
  // window (their first one's time moved back: the clock's stand-in), the pass that asks judges it — no update window, the fault of the install.
  // RED: a copy whose error never serves (the second follow's form) — the end owed for ever, its row up and silent
  const ERROR_OWED_FOREVER = copy([["    if (k && ((k.at > 0 && !!k.pass && k.pass === this._passNo) || (k.at > (this._bootAt || 0) && now() - k.askedAt < UPDATE_WINDOW_MS / 4) || (k.at === 0 && !!k.pass && k.pass === this._passNo && k.askedAt - (k.errSince || k.askedAt) >= UPDATE_WINDOW_MS / 4))) return null;", "    if (k && ((k.at > 0 && !!k.pass && k.pass === this._passNo) || (k.at > (this._bootAt || 0) && now() - k.askedAt < UPDATE_WINDOW_MS / 4))) return null;   /* MUTANT: an error never serves (the second follow's form) */"]]);
  const sceneQ3 = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const dir = mkDir('sliceb-wrapperat3-' + tag); let J = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, {}));   // no wrapper file, ever: its stat answers ENOENT at every pass
      const at = Date.now(), j = mkJob('jb-1ec1q003', { kind: 'task', runs: [{ startedAt: at, trigger: 'manual', spawnedAt: at }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, at); fs.mkdirSync(ctl, { recursive: true });
      fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid)));
      fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify({ code: null, endedAt: Date.now(), reason: 'update_window' }));
      await deadKid(kid); await J._sweep();
      const first = run.cause || null;   // an error answered, not yet for a quarter of the window: owed
      if (J._wrapperAtP) await J._wrapperAtP;   // an ask its judge left in flight answered first
      if (J._wrapperAt && J._wrapperAt.errSince) J._wrapperAt.errSince -= 3600e3;   // the clock's stand-in: errors answered for a whole quarter of the window
      await J._sweep();
      return { first, second: run.cause || null };
    } finally { if (J) { try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (r) row B-1ec1 slice B follow (主开发 r14450 R2): A REAP THAT DEFERS FOR ITS EXIT RECORD IS NOT COUNTED AND NEVER DROPPED ON «NOT READ» — its
  // exit record's read held (a data folder that does not answer within the line's bound) through more passes than the reap's tries: the reap
  // stays in its line with its own cause, no drop said. RED: a copy counting the deferral — dropped after its tries, «its scope did not answer a
  // read» said of a scope never read
  const COUNT_EXIT = copy([["      if (this._exitAhead(r)) return;", '      if (false) return;   /* MUTANT: the exit record\'s wait counted */']]);
  const sceneR = async (Mod, tag) => {
    const gate = { open: false, waiters: [] }, R = { readFile: async (f, enc) => { if (/exit\.json$/.test(String(f)) && !gate.open) await new Promise((r) => gate.waiters.push(r)); return fs.promises.readFile(f, enc || 'utf-8'); } };
    const open = () => { gate.open = true; for (const w of gate.waiters.splice(0)) w(); };
    const dir = mkDir('sliceb-reapexit-' + tag); let J = null;
    try {
      J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 50, reapTries: 2 }));   // road (1): the one read it bounds is held shut by the leg
      const said = [], T0f = J._touch.bind(J); J._touch = (jb, ev) => { if (ev && ev.what) said.push(ev.what); return T0f(jb, ev); };
      const j = mkJob('jb-1ec1r001', { kind: 'task', state: 'error', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1, endedAt: T1 + 1000 }] }); J.jobs.set(j.id, j);
      const run = j.runs[0]; fs.mkdirSync(J._ctlDir(j, T1), { recursive: true });
      J._runScope = () => ({ dir: path.join(dir, 'made-up-scope'), unit: 'made-up.scope', cg: '' });   // the scope its bound named (a stand-in: never read here)
      await J._reapScope(j, run);   // its first try: the exit record's read held past the bound — deferred, enqueued
      for (let i = 0; i < 4; i++) await J._sweep();   // four passes: twice the reap's tries
      return { kept: J._reapLater.has(run), dropped: said.filter((w) => /not reaped/.test(w)).length, why: (run._reap && run._reap.last && run._reap.last.why) || null };
    } finally { open(); if (J) { try { J.shutdown(); } catch { } } }
  };
  // (s) row B-1ec1 slice B follow (主开发 r14450 R3 a, r14455 form 2): THE VAULT's TAKING-BACK GOES BY A PRESS's ROAD — the person's ✕ through the
  // real door: the approval taken back, the job's records awaited (the engine's vaultReady), then vaultRevoked as it stands. On a healthy disk,
  // its wrapper in a drain (its stopping record says so): nothing is said of an unread record and the wrapper is signalled as a press signals it
  // (alone, the drain's: never «during» its own stop). RED: a copy of the door calling vaultRevoked at once — «its stopping record could not be
  // read (not read yet)» said of a record nobody had asked
  const VDOOR_F = 'src/server/vault-job-door.js', VDOOR_SRC = fs.readFileSync(path.join(ROOT, VDOOR_F), 'utf-8'), VDOOR = require(path.join(ROOT, VDOOR_F));
  const DOOR_AT_ONCE = MJ.load(VDOOR_F, editAnchor(VDOOR_SRC, "    const p = jm && typeof jm.vaultReady === 'function' ? jm.vaultReady(ids) : null;", '    const p = null;   /* MUTANT: the door calls vaultRevoked at once */', VDOOR_F), 'door-at-once');
  const sceneS = async (Door, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const dir = mkDir('sliceb-vault-' + tag); let J = null, j = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(MOD, dir, undefined, {}));
      j = mkJob('jb-1ec1a5a0', { kind: 'service', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, T1); fs.mkdirSync(ctl, { recursive: true });
      fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid)));
      await J._recAwait([[j, run, 'pid.json']], { fresh: true });   // its process record kept (its passes keep it): the stop meets the stopping record, never slice A's wait
      fs.writeFileSync(path.join(ctl, 'stopping.json'), JSON.stringify({ by: 'drain', at: Date.now() }));   // its wrapper drains what its job left
      const VL = J._vaultLive.bind(J); J._vaultLive = (x) => x === j || VL(x);   // a job whose vault value the person takes back
      const logged = [], L0 = J._runLogLine.bind(J); J._runLogLine = (f, l) => { logged.push(String(l)); return L0(f, l); };
      const intents = [], I0 = J._stopIntent.bind(J); J._stopIntent = (...x) => { intents.push(x[3]); return I0(...x); };
      const sent = []; J._signalWrapper = (jb, sig) => { sent.push('alone ' + sig); return true; }; J._killGroup = (jb, sig) => { sent.push('group ' + sig); return true; };   // the signal counted, never sent
      const ROW = 'secrets:made-up-key#secret';
      const d = Door.create({ vault: { state: () => 'unlocked', secretNames: () => [], secretGet: () => ({ ok: false }), noteUse() { }, blocked: () => false, onUnlock() { }, audit() { } }, grants: () => ({ rowsFor: (dr, id) => (id === ROW ? [{ door: dr, resource: id, to: [{ kind: 'conversation', id: 'made-up', jobs: [j.id] }], except: [] }] : []), set: () => ({ ok: true }), onChange() { } }), log: () => { } });
      d.bindJobs(J);
      const rv = await d.revoke(ROW, j.id, { by: 'user' });
      await waitFact(() => sent.length > 0, 3000);
      return { ok: !!(rv && rv.ok), stopped: !!(rv && rv.stopped), unread: logged.filter((l) => /its stopping record could not be read/.test(l)).length, alone: !!(intents[0] && intents[0].alone), during: !!(intents[0] && intents[0].during), sent: sent.join(',') };
    } finally { if (J) { for (const x of (j && j._killSteps) || []) clearTimeout(x); try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (t) row B-1ec1 slice B follow (主开发 r14450 R3 b): THE UNTIL-MARKER's GRACE ENDS BY A PRESS's ROAD — a pass read the stopping record absent,
  // then its wrapper began a drain (its stopping record written); the marker hit, the grace's end reads the record afresh (pressReady, inside its
  // bound): the wrapper is signalled alone, as it drains — its group never hears the signal twice (round 10). RED: a copy whose grace ends on the
  // answer one pass old — «missing» from before the drain: the group signalled
  const GRACE_STALE = copy([["const w = this.pressReady(job); if (w) w.then(end, end); else end(); }, grace);", 'end(); }, grace);   /* MUTANT: the grace\'s end on the last answer */']]);
  const sceneT = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const dir = mkDir('sliceb-grace-' + tag), g0 = process.env.VIBESPACE_JOBS_GRACE_MS; let J = null, j = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, {}));
      j = mkJob('jb-1ec1a7a0', { kind: 'task', untilOutput: 'a made-up marker', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, T1); fs.mkdirSync(ctl, { recursive: true });
      fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid)));
      await (J.pressReady(j) || null);   // a pass's read: the stopping record absent (its answer stored, never kept)
      fs.writeFileSync(path.join(ctl, 'stopping.json'), JSON.stringify({ by: 'drain', at: Date.now() }));   // then its wrapper begins a drain
      const intents = [], I0 = J._stopIntent.bind(J); J._stopIntent = (...x) => { intents.push(x[3]); return I0(...x); };
      const sent = []; J._signalWrapper = () => { sent.push('alone'); return true; }; J._killGroup = () => { sent.push('group'); return true; };   // the signal counted, never sent
      process.env.VIBESPACE_JOBS_GRACE_MS = '30';
      J._untilHitDoor(j, run);   // the marker seen: its grace armed (30 ms here)
      await waitFact(() => sent.length > 0, 3000);
      return { sent: sent.join(','), alone: !!(intents[0] && intents[0].alone) };
    } finally { if (g0 === undefined) delete process.env.VIBESPACE_JOBS_GRACE_MS; else process.env.VIBESPACE_JOBS_GRACE_MS = g0; if (J) { for (const x of (j && j._killSteps) || []) clearTimeout(x); try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (u) row B-1ec1 slice B follow (主开发 r14450 R4): ONE PRESS, ONE RUN, AFTER THE AWAIT TOO — a restart that waited for its run's process record
  // is taken at its answer; while its records are awaited (the stopping record's read held) its run ends and another run stands: the restart
  // starts nothing (said). RED: a copy looking at the run only before the await (this tip's form) — the restart taken over a run it never waited for
  const GO_NO_LOOK = copy([["    if (this.jobs.get(job.id) !== job || this._unreadStopped || this.readOnly) return;\n    { const last = job.runs && job.runs[job.runs.length - 1]; if (w.verb === 'restart' && last !== run && this._runLive(job, last)) { const what = 'the restart that waited for its process record: its run ended and another run stands — nothing more is started'; this.d.log(`[jobs] ${job.id}: ${what}`); this._touch(job, { what }); return; } }   // 主开发 r14210 should 4\n", "    if (this.jobs.get(job.id) !== job || this._unreadStopped || this.readOnly) return;\n"], ["    const pr = this.pressReady(job);   // row B-1ec1 slice B: the press as its door makes it", "    { const last = job.runs && job.runs[job.runs.length - 1]; if (w.verb === 'restart' && last !== run && this._runLive(job, last)) { const what = 'the restart that waited for its process record: its run ended and another run stands — nothing more is started'; this.d.log(`[jobs] ${job.id}: ${what}`); this._touch(job, { what }); return; } }   // 主开发 r14210 should 4\n    const pr = this.pressReady(job);   // row B-1ec1 slice B: the press as its door makes it"]]);   // MUTANT: the run looked at before the await alone
  const sceneU = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const gate = { open: false, waiters: [] }, R = { readFile: async (f, enc) => { if (/stopping\.json$/.test(String(f)) && !gate.open) await new Promise((r) => gate.waiters.push(r)); return fs.promises.readFile(f, enc || 'utf-8'); } };
    const open = () => { gate.open = true; for (const w of gate.waiters.splice(0)) w(); };
    const dir = mkDir('sliceb-onerun-' + tag); let J = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 60000 }));
      const said = [], T0f = J._touch.bind(J); J._touch = (jb, ev) => { if (ev && ev.what) said.push(ev.what); return T0f(jb, ev); };
      const j = mkJob('jb-1ec1a9a0', { kind: 'service', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, T1), st = PI.identityOf(kid.pid); fs.mkdirSync(ctl, { recursive: true });
      fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(st));
      let restarts = 0; J.restart = () => { restarts++; return { ok: true }; };   // the act counted, never done
      J._stopWaitAnswered(j, run, { verb: 'restart', force: false, caller: null }, { state: 'data', value: st });   // the record a waiting restart waited for answered
      await waitFact(() => gate.waiters.length > 0, 2000);   // its records awaited: the stopping record's read held
      run.endedAt = T1 + 500; j.runs.push({ startedAt: T1 + 1000, trigger: 'manual', spawnedAt: T1 + 1000 });   // meanwhile its run ended and another run stands
      open();
      await waitFact(() => restarts > 0 || said.some((w) => /another run stands/.test(w)), 3000);
      return { restarts, said: said.filter((w) => /its run ended and another run stands — nothing more is started/.test(w)).length };
    } finally { open(); if (J) { try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (v) row B-1ec1 slice B follow (主开发 r14450 R5): AN ANSWER ASKED BEFORE THE PROOF IS NEVER THE ONE THE JUDGE USES, WHATEVER IT SAID — read while
  // its wrapper still lives, the exit record answers torn (the wrapper inside its own rewrite); rewritten whole and the wrapper proven gone, the
  // pass asks it again and ends the run on it: no hold, nothing said of torn bytes. RED: a copy starting a hold from the torn answer read before
  // the proof — «its exit record could not be read (torn bytes)» said of a file whole by then
  const HOLD_PRE_PROOF = copy([["    if (road !== 'boot' && !a.afterProof) return { state: 'waiting' };", '    /* MUTANT: a hold from an answer asked before the proof */']]);
  const sceneV = async (Mod, tag) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
    const dir = mkDir('sliceb-preproof-' + tag); let J = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, {}));
      const said = [], T0f = J._touch.bind(J); J._touch = (jb, ev) => { if (ev && ev.what) said.push(ev.what); return T0f(jb, ev); };
      const j = mkJob('jb-1ec1v001', { kind: 'task', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, T1), ef = path.join(ctl, 'exit.json'); fs.mkdirSync(ctl, { recursive: true });
      fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid)));
      fs.writeFileSync(ef, '{"code": 0, "endedAt": 17');   // the wrapper inside its own rewrite: torn bytes
      await (J.pressReady(j) || null);   // a reader while the wrapper still lives: its exit record ANSWERED torn
      const pre = run._rec && run._rec['exit.json'], tornFirst = !!(pre && pre.state === 'unreadable' && pre.code === 'torn bytes');
      fs.writeFileSync(ef, JSON.stringify({ code: 7, endedAt: Date.now() }));   // its rewrite lands whole
      await deadKid(kid);
      await J._sweep();   // the wrapper proven gone: its exit record asked again after the proof, the end judged on it
      return { tornFirst, ended: !!run.endedAt, exit: run.exit, tornSaid: said.filter((w) => /could not be read \(torn bytes\)/.test(w)).length };
    } finally { if (J) { for (const e of (J._exitHolds || new Map()).values()) { try { e.hold.stop(); } catch { } } try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  // (v2) 主开发 r15624 — NO CLOCK ORDERS AN ASK AND THE PROOF. Leg (v) read red three times, the last on a quiet machine: the release compared the ask's
  // time with the proof's, both whole milliseconds, and ask, answer, death and proof can fall into one. The scenes hold the wall clock STILL from the
  // ask on, or set it BACK five seconds between the ask and the proof; the stand-in's death is its own exit event. BY_CLOCK = the release's lines:
  //   torn    — answered torn before the proof, whole after it: ended on the whole record, nothing said (the release: a hold, its sentence said)
  //   absent  — asked before the proof, absent then, and still OUT when the proof is made: «no end record» is not kept, the run's end keeps its
  //             code (the release: kept as final, the run ended without it)
  //   for good — torn before and after (its hold reads again after half a minute, not waited for): said once, for the read asked after the proof
  //             alone. RED: a copy whose hold is not found again
  const RELEASE_LINES = [["      const gone = name === 'exit.json' && afterProof;\n", "      const gone = name === 'exit.json' && !!run._goneAt && askedAt >= run._goneAt;   // MUTANT: the release's\n"],
    ["    if (road !== 'boot' && !a.afterProof) return { state: 'waiting' };", "    if (road !== 'boot' && run._goneAt && !(Number(a.askedAt) >= run._goneAt)) return { state: 'waiting' };   /* MUTANT: the release's */"],
    ['      if (gone && run) run._goneProven = true;', '      if (gone && run && !run._goneAt) run._goneAt = now();   /* MUTANT: the release\'s */']], BY_CLOCK = copy(RELEASE_LINES);
  const HOLD_NOT_FOUND = copy([['    holds.set(f, entry);\n    entry.hold.start(a);\n    this._touch(job, { what: `its wrapper is gone and', "    holds.set(f + '#' + holds.size, entry);   // MUTANT: the next asker does not find it\n    entry.hold.start(a);\n    this._touch(job, { what: `its wrapper is gone and"]]);
  const proven = (run) => run._goneProven === true || !!run._goneAt;
  const comes = async (f, ms = 20000) => { for (const t0 = performance.now(); performance.now() - t0 < ms;) { if (f()) return true; await new Promise((r) => setImmediate(r)); } return false; };   // a hang guard on the monotonic clock: the wall clock stands still here
  const sceneProof = async (Mod, tag, kind, clock) => {
    const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' }), died = new Promise((r) => kid.once('exit', r));
    const wall = Date.now, out = { asked: false, home: null };
    // the end record's FIRST read of the «absent» scene: what stood on disk at the ask, handed home when the scene says so
    const R = { readFile: async (f, enc) => {
      const read = fs.promises.readFile(f, enc || 'utf-8').then((text) => ({ text }), (error) => ({ error }));
      if (kind === 'absent' && /exit\.json$/.test(String(f)) && !out.asked) { const got = await read; out.asked = true; await new Promise((r) => { out.home = r; }); if (got.error) throw got.error; return got.text; }
      const got = await read; if (got.error) throw got.error; return got.text;
    } };
    const dir = mkDir('proof-' + tag); let J = null;
    try {
      await waitFact(() => !!PI.identityOf(kid.pid), 2000);
      J = started(engineOf(Mod, dir, undefined, { recFs: R, recReadBoundMs: 60000 }));
      const j = mkJob('jb-1ec1w001', { kind: 'task', runs: [{ startedAt: T1, trigger: 'manual', spawnedAt: T1 }] }); J.jobs.set(j.id, j);
      const run = j.runs[0], ctl = J._ctlDir(j, T1), ef = path.join(ctl, 'exit.json'); fs.mkdirSync(ctl, { recursive: true });
      const said = [], T0f = J._touch.bind(J);   // each telling, with whether the answer it stands on was asked after the proof
      J._touch = (jb, ev) => { if (ev && /could not be read \(torn bytes\)/.test(ev.what || '')) said.push(run._rec['exit.json'].afterProof === true); return T0f(jb, ev); };
      fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(PI.identityOf(kid.pid)));
      const whole = JSON.stringify({ code: 7, endedAt: wall() });
      if (kind !== 'absent') fs.writeFileSync(ef, '{"code": 0, "endedAt": 17');
      const t = wall(); Date.now = () => t;   // the wall clock stands still from here on
      const press = J.pressReady(j);   // a reader while the wrapper still lives
      if (kind === 'absent') await comes(() => out.asked); else await press;
      const k0 = run._rec && run._rec['exit.json'], before = kind === 'absent' ? (out.asked ? 'out' : 'not asked') : k0 ? k0.code : null;
      if (kind !== 'for good') fs.writeFileSync(ef, whole);   // its last write, then its end
      try { kid.kill('SIGKILL'); } catch { }
      await died; if (clock === 'back') Date.now = () => t - 5000;
      const alive = proven(run), pass = J._sweep(); const made = await comes(() => proven(run));   // the proof is made…
      if (kind === 'absent') { out.home?.(); await press; }   // …and the read from before it comes home behind it
      await pass; const first = { ended: !!run.endedAt, exit: run.endedAt ? run.exit : 'none yet', said: said.length };
      await J._sweep();   // the next pass
      return { formed: !alive && made && before === (kind === 'absent' ? 'out' : 'torn bytes'), before, first, ended: !!run.endedAt, exit: run.exit, said: said.length, fromBefore: said.filter((x) => !x).length };
    } finally { Date.now = wall; out.home?.(); if (J) { for (const e of (J._exitHolds || new Map()).values()) { try { e.hold.stop(); } catch { } } try { J.shutdown(); } catch { } } try { kid.kill('SIGKILL'); } catch { } }
  };
  const a = await sceneA(MOD, 'real'), aL = await sceneA(ON_LOG_LINE, 'red-line'), aW = await sceneA(WIDE, 'red-wide');
  ok(a.served && a.most === 1, `(a) r14113: five runs' first record reads HELD (a data folder that does not answer) — a person's log read asked meanwhile is SERVED at once, and ONE record read is out in all (${a.most})`, a);
  ok(!aL.served && aL.behind, 'RED (the records on the log line, a copy): the log read waits behind a run\'s held record read — the law above bites', aL);
  ok(aW.most > 1, `RED (no cap of one, a copy): ${aW.most} record reads out at once on a folder that hangs — the law above bites`, aW);
  const b = await sceneB(MOD, 'real'), bR = await sceneB(ANY_WHOLE, 'red');
  ok(b.s0 === 'unreadable' && b.s1 === 'missing' && b.np1 === true && b.s2 === 'data' && b.s2notWhole && b.s3 === 'data' && b.s3start === 12345 && b.s4 === 'data', '(b) A RUN\'s PROCESS RECORD is unknown until it answers; an ANSWERED absent asked past the look is the failed start\'s (A4); a stamp with no start is ANSWERED as data to its reader and NOT kept (asked again: r14210 M3); the whole one is kept and never read again (its file gone, still the kept record)', b);
  ok(bR.s3start === 0, 'RED (any record kept, a copy): a stamp with no start kept for good — the whole one written after is never read — the law above bites', bR);
  const c = await sceneC(MOD, 'real'), cR = await sceneC(NO_WAIT, 'red');
  ok(c.waits === 'record' && /its process record has not been read yet/.test(c.words) && /a VibeSpace restart before then forgets it/.test(c.words) && !c.pending && !c.down && c.reached === 1, '(c) r14077 / r14118 S1: A STOP BEFORE ITS RUN\'s RECORD ANSWERS waits, said at once (a restart forgets it, said) and marks NOTHING of the job (not stopping, its service not down); at the read\'s bound it says ONCE by name that the job could not be reached — nothing signalled', c);
  ok(cR.waits !== 'record', 'RED (a Stop that does not wait, a copy): its press is never told it waits for the record — the law above bites', cR);
  const d = await sceneD(MOD, 'real'), dN = await sceneD(OLD_NOPID, 'red-nopid'), dB = await sceneD(OLD_BESIDE, 'red-beside'), dD = await sceneD(OLD_DOOR, 'red-door');
  ok(d.noPid === false && d.beside === true && d.door === 'unread', '(d) r14077: WHILE NOT READ the failed start is never judged, the start beside a run reads «may still run», and the main door answers «not read», never «not the hub»', d);
  ok(dN.noPid === true, 'RED (the tip\'s stat, a copy): a record not read yet taken for «no pid file» — a live run judged a failed start', dN);
  ok(dB.beside === false, 'RED (not read taken for «nothing beside», a copy): a second child would start beside a run whose record is not read', dB);
  ok(dD.door === false, 'RED (not read taken for «not the hub», a copy): a door would let a stop through on a record not read', dD);
  const e = await sceneE(MOD, 'real'), eR = await sceneE(AS_BUILT, 'red');
  ok(e.pH === 'record' && e.pR === 'pending' && /the restart waits/.test(e.pRwords) && e.pRm === 'record_unread' && e.pO === 'record' && e.pV === false && e.vSaid && !e.vStopped && e.atPress.saves === 0 && e.atPress.marked.length === 0 && e.atPress.sigs === 0,
    '(e) 主开发 r14118 S1: WHILE THE RECORD IS NOT READ every press WAITS, said — a Stop, a restart, a removal with a stop (refused by name: the job and its record kept), a vault value taken back (it still runs, said: never «stopped») — and marks NOTHING of any job (no stop asked, no service down, no start remembered), saves nothing, signals nothing', e);
  ok(e.settled && e.refusedH === 1 && e.refusedH2 === 1 && e.hubSigs === 0 && !e.H.stopping && !e.H.down && e.H.state === 'up' && !e.H2.startAfter && !e.H2.down && !e.H2.stopping && e.H3.kept && !e.H3.stopping && !e.H3.down && e.refusedV === 1 && !e.V.stopping && !e.V.down,
    '(e) S1: WHEN THE RECORD READS WHOLE each press is taken by its own road from its top — the main door refuses the hub\'s own job BY NAME (its Stop, its restart, the removal\'s stop, the vault\'s owed stop): nothing signalled, the job not stopping, its service not down, no start remembered, the removed one kept', e);
  ok(e.otherSigs === 1 && e.O.stopping && e.O.down, '(e) S1: the same press on ANOTHER job stops it ONCE, as an ordinary press (one signal, its service down)', e);
  ok(eR.atPress.marked.includes('jb-1ec1e001') && (eR.H.stopping || eR.H.down), 'RED (the wait road as built, a copy): a Stop that waited marked the hub\'s own job stopping and its service down — the law above bites', eR);
  const f = await sceneF(MOD, 'real'), fR = await sceneF(FINAL_GONE, 'red');
  ok(f.oldReads === 1 && f.oldState === 'missing' && f.oldFinal && f.youngReads === 3 && f.youngKept, `(f) 主开发 r14118 S3: a bound record ANSWERED absent past its run's look is FINAL (asked once in five asks: ${f.oldReads}); inside the look an absent is asked again (${f.youngReads} of 3) and the record that lands then is kept`, f);
  ok(fR.oldReads === 5, `RED (no final absent, a copy): a bound record never written is read at every ask (${fR.oldReads} of 5) — the law above bites`, fR);
  const g = await sceneG(MOD, 'real'), gR = await sceneG(ELINE_ABSENT, 'red');
  const want = Math.ceil(100 / (64 + 1));   // r14210: the pass AWAITS its records — each pass reads up to 65 process records, then up to 65 bound records of the runs whose stamp answered
  ok(g.all && g.judged === 0 && g.passes.every((x) => x.judged === 0) && g.passes.length === want && g.most === 1, `(g) 主开发 r14118 S4: 100 live runs, more than the line holds — every bound record read and adopted in ${g.passes.length} passes (${want} by the line's count: the pass awaits 65 process records, then their 65 bound records), ONE read out at a time, and at no pass a run judged before its own record read (${g.passes.map((x) => x.bound).join(' → ')} adopted)`, g);
  ok(gR.judged > 0, `RED («not read» taken for an answered absent, a copy): ${gR.judged} of 100 live runs judged failed starts at a full line — the law above bites`, gR);
  const h = await sceneH(MOD, 'real'), hR = await sceneH(OLD_THIRD, 'red');
  ok(!h.atAsk.failed && h.atAsk.sigs === 0 && h.ask === 'stamped' && h.state === 'up' && !h.ended && h.late === 0 && h.sigs === 0 && h.answer === 'ok', '(h) 主开发 r14210 M1: THE STARTER\'s ANSWER LOST, its record not answered yet — the third road AWAITS it: not failed while it waits, then proven by its stamp (started, up), no late look, nothing signalled', h);
  ok(hR.ended || hR.state === 'failed', 'RED (the tip\'s synchronous read on the third road, a copy): a run that DID start judged a failed start on a record never read (its late look armed) — the law above bites', hR);
  const i = await sceneI(MOD, 'real'), iR = await sceneI(ANY_WAITS, 'red');
  ok(i.answered && !i.a.waits && i.a.ended && !i.b.waits && i.b.ended && i.c.waits === 'record' && !i.c.ended, '(i) 主开发 r14210 M2: THE WAY OUT — a record that ANSWERED a failure (torn bytes; EACCES) is no wait: ONE Stop ends that run on purpose (the base\'s road, nothing signalled from the record); a record not answered yet: the Stop waits', i);
  ok(iR.a.waits === 'record' && iR.b.waits === 'record' && !iR.a.ended, 'RED (the tip\'s wait on any unreadable record, a copy): a torn record\'s Stop waits for ever — the person wedged — the law above bites', iR);
  const jj = await sceneJ(MOD, 'real'), jR = await sceneJ(WHOLE_ANSWER, 'red');
  ok(jj.stamp && !jj.kept && jj.askedAgain, '(j) 主开发 r14210 M3: a stamp that parses with no start is ANSWERED as data to its reader (a refused wrapper\'s, where there is no procfs: its run is judged as the base judged it) and NOT kept — asked again', jj);
  ok(!jR.stamp, 'RED (the tip: «not whole yet» answered, a copy): the reader gets no stamp — a refused wrapper\'s run never ended — the law above bites', jR);
  const k = await sceneK(MOD, 'real'), kR = await sceneK(NO_AWAIT_CLEAR, 'red');
  ok(!k.cut && k.cleared && k.killed, `(k) 主开发 r14210 M4: AFTER A RESTART the clear AWAITS its run's two records — the kept process signalled and cleared, no cut saved (${JSON.stringify(k)})`, k);
  ok(!!kR.cut && /not read yet/.test(kR.cut) && !kR.killed, 'RED (the tip\'s clear, no wait, a copy): a first «not read yet» saved as a cut — the wanted service stays down behind the doubt door — the law above bites', kR);
  const l = await sceneL(MOD, 'real'), lR = await sceneL(NO_HELPER, 'red');
  ok(!l.healthy.waits && l.healthy.stopping && l.healthy.sigs >= 1 && l.held.waits === 'record' && /has not been read yet/.test(l.held.words) && !l.held.stopping, '(l) 主开发 r14247: A PRESS\'s OWN DOOR CAN WAIT — a Stop right after its run\'s record appears, pressed through pressReady, stops AT ONCE on a healthy file layer (the base\'s verdict); with the file layer held it waits past the line\'s bound and says so, nothing signalled', l);
  ok(lR.healthy.waits === 'record', 'RED (the door without its helper, a copy): a Stop pressed right after its run\'s record appears says «the stop waits» on a healthy disk — the law above bites', lR);
  const mB = await sceneM(MOD, 'real'), mR = await sceneM(KEEP_FIRST, 'red');
  ok(!mB.keptAlive && mB.ended && mB.exit === 7 && mB.keptAfter, '(m) row B-1ec1 slice B (主开发 r14412 (b) 1): AN EXIT RECORD IS KEPT ONLY ONCE WHOLE AND ITS WRAPPER PROVEN GONE — read while its wrapper lived it was that read\'s answer (not kept); rewritten, the wrapper proven gone, the pass asked it again, kept it and ended the run on the rewrite (code 7)', mB);
  ok(mR.keptAlive && mR.exit === 0, 'RED (a copy keeping an exit record at its first whole read): the end names the first record — its rewrite never read — the law above bites', mR);
  const nB = await sceneN(MOD, 'real'), nR = await sceneN(KEEP_STOPPING, 'red');
  ok(nB.firstBy === 'drain' && nB.secondBy === 'signal', '(n) row B-1ec1 slice B (主开发 r14412 (b) 2): A STOPPING RECORD IS NEVER KEPT — each press reads it afresh: the drain\'s, then the wrapper\'s own stop\'s', nB);
  ok(nR.firstBy === 'drain' && nR.secondBy === 'drain', 'RED (a copy keeping the stopping record): the second press reads the first stop\'s record — the law above bites', nR);
  const oB = await sceneO(MOD, 'real'), oR = await sceneO(AS_ABSENT, 'red');
  ok(!oB.held.ended && oB.held.exit === 'unset' && oB.after.ended && oB.after.exit === 5, '(o) row B-1ec1 slice B (主开发 r14412 (b) 3): NOT READ IS NEVER «NO EXIT RECORD» — its wrapper gone and its exit record not answered within the bound: the run NOT ended; the folder answered: the run ended on its record (code 5)', oB);
  ok(oR.held.ended && oR.held.exit === null, 'RED (a copy reading «not answered» as absent): the run ended with no code while its record stood on disk — its real end lost — the law above bites', oR);
  const pB = await sceneP(MOD, 'real'), pR = await sceneP(STAT_ON_LOOP, 'red');
  ok(pB.hits.length === 0 && pB.ended && pB.cause === 'update_window', '(p) row B-1ec1 slice B (主开发 r14412 (c)): NO SYNCHRONOUS READ AFTER THE BOOT — a press and the pass\'s judge of a gone wrapper\'s update_window end read the exit and stopping records and the wrapper file\'s time off the loop (nought at the fs), the end judged the update\'s (主开发 r14450 R1)', pB);
  ok(pR.hits.some((h) => h === 'stat job-wrapper.js'), 'RED (a copy stating the wrapper file on the loop, the base\'s form): the fs counts it — the law above bites', pR);
  const qB = await sceneQ(MOD, 'real', false), qR = await sceneQ(KEEP_WRAPPER_AT, 'red', false), qO = await sceneQ(OLD_CACHED, 'red-old', false), qA = await sceneQ(MOD, 'absent', true), qAR = await sceneQ(ERROR_SERVED, 'red-absent', true);
  ok(qB.first === 'wrapper-mismatch' && qB.second === 'update_window', '(q) row B-1ec1 slice B follow (主开发 r14441 / r14450 R1): THE WRAPPER FILE\'s TIME IS NEVER KEPT PAST WHAT CAN MOVE IT — an end read it older than the boot (a fault of the install); the file rewritten by an update, the next pass\'s end (inside the short cache) asked it again — a time before the boot is never cached: the update\'s end', qB);
  ok(qR.first === 'wrapper-mismatch' && qR.second === 'wrapper-mismatch', 'RED (a copy keeping the time for the hub\'s life once it stood outside the window): the later end judged on the stale time — said a fault of the install, never the update\'s window — the law above bites', qR);
  ok(qO.first === 'wrapper-mismatch' && qO.second === 'wrapper-mismatch', 'RED (a copy caching a time before the boot a quarter window — the first follow\'s form): the next end judged on the old time — the law above bites', qO);
  ok(qA.first === null && qA.second === 'update_window', '(q) …AN ANSWERED ERROR SERVES NO PASS (主开发 r14484 (2)) — no file at its pass: the end owed, not judged; the file written, the next pass asked again: the update\'s end', qA);
  ok(qAR.first === 'wrapper-mismatch' && qAR.second === 'wrapper-mismatch', 'RED (a copy serving an answered error to the pass that asked it — the first follow\'s form): the end judged on «no file», a fault of the install — the law above bites', qAR);
  const q3 = await sceneQ3(MOD, 'real'), q3R = await sceneQ3(ERROR_OWED_FOREVER, 'red');
  ok(q3.first === null && q3.second === 'wrapper-mismatch', '(q) …AN ERROR ANSWERED FOR A WHOLE QUARTER OF THE WINDOW IS JUDGED AS THE BASE JUDGED A FAILED STAT (主开发 r14487) — no file at every pass: owed while the file has its time to be put back; past a quarter, no update window — the fault of the install, by its existing words', q3);
  ok(q3R.first === null && q3R.second === null, 'RED (a copy whose error never serves — the second follow\'s form): the end owed for ever, its row up and silent — the law above bites', q3R);
  const rB = await sceneR(MOD, 'real'), rR = await sceneR(COUNT_EXIT, 'red');
  ok(rB.kept && rB.dropped === 0 && rB.why === 'exit', '(r) row B-1ec1 slice B follow (主开发 r14450 R2): A REAP THAT DEFERS FOR ITS EXIT RECORD IS NOT COUNTED — its exit record held past the bound through four passes (twice its tries): the reap stays in its line with its own cause (the exit record), no drop said', rB);
  ok(!rR.kept && rR.dropped === 1, 'RED (a copy counting the deferral): the reap dropped after its tries, «its scope did not answer a read» said of a scope never read — the law above bites', rR);
  const sB = await sceneS(VDOOR, 'real'), sR = await sceneS(DOOR_AT_ONCE, 'red');
  ok(sB.ok && sB.stopped && sB.unread === 0 && sB.alone && !sB.during && sB.sent === 'alone SIGTERM', '(s) row B-1ec1 slice B follow (主开发 r14450 R3 a, r14455): THE VAULT\'s TAKING-BACK GOES BY A PRESS\'s ROAD — the door awaits the job\'s records, then the stop as it stands: nothing said of an unread record, the draining wrapper signalled alone as a press signals it, «stopped» answered of a stop made', sB);
  ok(sR.unread === 1 && sR.during, 'RED (a copy of the door calling vaultRevoked at once): «its stopping record could not be read (not read yet)» said on a healthy disk, the stop taken as during its own — the law above bites', sR);
  const tB = await sceneT(MOD, 'real'), tR = await sceneT(GRACE_STALE, 'red');
  ok(tB.sent === 'alone' && tB.alone, '(t) row B-1ec1 slice B follow (主开发 r14450 R3 b): THE UNTIL-MARKER\'s GRACE ENDS BY A PRESS\'s ROAD — its stopping record read afresh at the grace\'s end: a drain begun since the pass\'s read, the wrapper signalled alone, never its group', tB);
  ok(tR.sent === 'group', 'RED (a copy whose grace ends on the answer one pass old): «missing» from before the drain — the group signalled while it drains (the signal heard twice: round 10) — the law above bites', tR);
  const uB = await sceneU(MOD, 'real'), uR = await sceneU(GO_NO_LOOK, 'red');
  ok(uB.restarts === 0 && uB.said === 1, '(u) row B-1ec1 slice B follow (主开发 r14450 R4): ONE PRESS, ONE RUN, AFTER THE AWAIT TOO — its run ended and another stood while its records were awaited: the waiting restart starts nothing, said once', uB);
  ok(uR.restarts === 1, 'RED (a copy looking at the run only before the await): the restart taken over a run it never waited for — the law above bites', uR);
  const vB = await sceneV(MOD, 'real'), vR = await sceneV(HOLD_PRE_PROOF, 'red');
  ok(vB.tornFirst && vB.ended && vB.exit === 7 && vB.tornSaid === 0, '(v) row B-1ec1 slice B follow (主开发 r14450 R5): AN ANSWER ASKED BEFORE THE PROOF IS NEVER THE ONE THE JUDGE USES, WHATEVER IT SAID — its torn read inside the wrapper\'s rewrite asked again after the proof: the run ended on the whole record (code 7), nothing said of torn bytes', vB);
  ok(vR.tornFirst && !vR.ended && vR.tornSaid === 1, 'RED (a copy holding from the torn answer read before the proof): «its exit record could not be read (torn bytes)» said of a file whole by then, the run not judged — the law above bites', vR);
  for (const clock of ['still', 'back']) {
    const words = clock === 'still' ? 'the wall clock standing still' : 'the wall clock set back between them';
    const tB = await sceneProof(MOD, 'torn-' + clock, 'torn', clock), tR = await sceneProof(BY_CLOCK, 'torn-red-' + clock, 'torn', clock);
    ok(tB.formed && tB.first.ended && tB.exit === 7 && tB.said === 0, `(v2) 主开发 r15624: NO CLOCK ORDERS AN ASK AND THE PROOF — answered torn before the proof, ${words}: asked again behind it, ended on the whole record (code 7), nothing said of torn bytes`, tB);
    ok(tR.formed && !tR.first.ended && tR.first.said === 1, `RED (the release's two times compared, ${words}): the answer from before the proof starts a hold, its sentence said of a file whole by then — the law above bites`, tR);
    const aB = await sceneProof(MOD, 'absent-' + clock, 'absent', clock), aR = await sceneProof(BY_CLOCK, 'absent-red-' + clock, 'absent', clock);
    ok(aB.formed && !aB.first.ended && aB.ended && aB.exit === 7, `(v2) … and a read out while the proof is made is one from before it, ${words}: its «no end record» is not kept, the next pass asks again and the run's end keeps its code (7)`, aB);
    ok(aR.formed && aR.first.ended && aR.first.exit !== 7, `RED (the release's two times compared, ${words}): «no end record» kept for good — the run ended without its code while the record stood on disk — the law above bites`, aR);
  }
  const onceB = await sceneProof(MOD, 'for-good', 'for good', 'still'), onceR = await sceneProof(HOLD_NOT_FOUND, 'for-good-red', 'for good', 'still');
  ok(onceB.formed && onceB.first.said === 1 && onceB.said === 1 && onceB.fromBefore === 0 && !onceB.ended, '(v2) … a record torn before and after the proof: the sentence is said once, for the read asked after it; held, the run is judged on nothing', onceB);
  ok(onceR.formed && onceR.said > 1, 'RED (a copy whose hold is not found again): the sentence said at every ask — the law above bites', onceR);
  // THE LAW OVER THE FILE: the proof is a mark, never a time, and nothing that decides on it compares two times
  const byClock = (src) => {
    const code = src.split('\n').map((l) => l.replace(/^\s*(?:\*|\/\*\*|\/\/).*$/, '').replace(/\/\/.*$/, '')).join('\n'), found = [];
    const body = (head) => { const a = code.indexOf(head), z = code.indexOf('\n  }\n', a); if (a < 0 || z < 0) throw new Error(`not in the file: ${head}`); return code.slice(a, z); };
    const sets = code.match(/\._gone(?:Proven|At)\s*=(?!=)[^;]*;/g) || [];
    if (sets.length !== 1 || !/= true;$/.test(sets[0])) found.push(`the proof is set as ${sets.join(' ') || 'nothing'}`);
    for (const l of code.split('\n')) if (/\._gone(?:Proven|At)\b/.test(l) && /(?:<|>)=?\s*(?:Number\()?(?:run|r)\._gone|\._gone(?:Proven|At)\)?\s*(?:<|>)/.test(l)) found.push('compared with a time: ' + l.trim().slice(0, 120));
    // …under whatever name: neither the exit answer nor what decides that one is OWED holds a time or an order; the read's one order is the bound record's look
    const orders = (x) => (x.match(/(?<!=)>|</g) || []).length, owedAt = code.indexOf('  _exitOwed(run, exA) { '), answer = body('  _exitAnswer(job, run, road, given = null) {'), owed = owedAt < 0 ? '' : code.slice(owedAt, code.indexOf('\n', owedAt));
    if (/askedAt|askedMono|now\(\)/.test(answer) || orders(answer)) found.push('the exit answer reads a time');
    if (!owed || /askedAt|askedMono|now\(\)/.test(owed) || orders(owed)) found.push('what is owed reads a time');
    const reads = body('  _recRead(job, run, name, { lift = false } = {}) {');
    if (!/const gone = name === 'exit\.json' && afterProof;/.test(reads)) found.push('what is kept is not decided by the ask\'s own note');
    if (orders(reads) !== 1 || !/name === 'bound\.json' && askedAt >= spawnOf\(run\)/.test(reads)) found.push('the read orders more than the bound record\'s look');
    if (!(reads.indexOf('const afterProof = run._goneProven === true;') > 0 && reads.indexOf('const afterProof') < reads.indexOf('this._recAsk('))) found.push('the note is not made at the ask');
    return found;
  };
  const law = byClock(jsrc), lawR = byClock(RELEASE_LINES.reduce((t, [a, b]) => editAnchor(t, a, b, F), jsrc));
  ok(law.length === 0, '(v2) THE LAW OVER src/jobs.js: the proof is a mark with no time, the ask notes it before it is queued, and neither the keeping nor the exit answer compares two times', law);
  ok(lawR.length >= 5, 'RED (the release\'s lines): each of them is named', lawR);
  const other = byClock(editAnchor(jsrc, '  _exitOwed(run, exA) { return !!exA && (', '  _exitOwed(run, exA) { return !!exA && (run._provenWhen > exA.readWhen || ', F));
  ok(other.length === 1 && other[0] === 'what is owed reads a time', 'RED (two times compared under other names where an answer is judged owed): named', other);
}

console.log('⑮ row B-1ec1 slice C (主开发 r14702) — after the boot\'s first turn nothing of the data folder is read on the loop: the boot\'s late door awaits its records on the line; the archive\'s first read is asked off it');
{
  const PI = require(path.join(ROOT, 'src/proc-identity.js'));
  const { spawn } = require('node:child_process');
  // 主开发 r14941 (c): a FIXED start with no clock read (2025-12-21T00:00:00Z) — a run started long ago serves every leg that uses it, and a
  // start time is no span: the one clock subtraction slice C added was taken by the wall-clock census as a span seed by name
  const T2 = 1766275200000;
  // stand-in file layers (the engine's recFs and archiveFs seams), each scene FORMED BY CONSTRUCTION: a read that matches `held` never
  // answers until `gate` opens (open: the disk's own answer) — a data folder that does not answer, never a timing
  const layer = (held = () => false) => { let open = null; const L = { reads: 0, names: [], gate: new Promise((r) => { open = r; }) }; L.open = () => open(); L.readFile = async (p) => { L.reads++; L.names.push(path.basename(p)); if (held(p)) await L.gate; return fs.promises.readFile(p, 'utf-8'); }; return L; };
  const never = (held = () => false) => { const L = { reads: 0, names: [] }; L.readFile = async (p) => { L.reads++; L.names.push(path.basename(p)); if (held(p)) return new Promise(() => { }); return fs.promises.readFile(p, 'utf-8'); }; return L; };
  // ONE stamp of a process that has ENDED (spawned, read, killed): its run's wrapper is gone by construction
  const kid = spawn(process.execPath, ['-e', 'setTimeout(() => { }, 60000)'], { detached: true, stdio: 'ignore' });
  await waitFact(() => !!PI.identityOf(kid.pid), 3000);
  const goneStamp = PI.identityOf(kid.pid);
  try { kid.kill('SIGKILL'); } catch { }
  await waitFact(() => !PI.identityOf(kid.pid), 3000);
  const MOD = { JobManager };
  const saidOf = (J) => { const said = [], T0f = J._touch.bind(J); J._touch = (jb, ev) => { if (ev && ev.what) said.push(ev.what); return T0f(jb, ev); }; return said; };
  const replaysOf = (J) => { const n = { replays: 0 }; J._bootReplayOne = () => { n.replays++; }; return n; };   // counted, never made (no child)
  // the records ASKED on the line (a held read keeps the line's one slot for good: what is asked after it waits, so asks are counted at the ask)
  const asksOf = (J) => { const a = []; const rr = J._recRead.bind(J); J._recRead = (jb, r, name, o) => { a.push(name); return rr(jb, r, name, o); }; return a; };
  const lateJob = (J, id, kind = 'service') => { const j = mkJob(id, { kind, runs: [{ startedAt: T2, trigger: 'manual', spawnedAt: T2 }] }); J.jobs.set(j.id, j); const run = j.runs[0]; const ctl = J._ctlDir(j, T2); fs.mkdirSync(ctl, { recursive: true }); fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(goneStamp)); (run._rec || (run._rec = {}))['pid.json'] = { state: 'data', value: goneStamp }; return { j, run }; };   // its process record kept whole at the boot's read
  const UNREAD = /its end record has not been read yet \(this machine's data folder has not answered\)/;
  const archRec = (id) => ({ id, kind: 'task', name: 'made-up ' + id.slice(-2), state: 'done', desiredUp: false, owner: {}, access: { view: 'all', control: 'session' }, runs: [{ startedAt: T2, endedAt: T2 + 1000, exit: 0 }], archivedAt: T2 + 2000, archivedWhy: 'done' });

  // (w) THE LATE DOOR OF A SET-ASIDE RECORD (主开发 r14702, NOT READ IS NEVER «NO EXIT RECORD»): its wrapper gone, its exit record and memory
  // sample HELD — lifted at a listing's answer after the boot's first turn, the door AWAITS them on the records' line; past the bound the
  // record stays set aside, the run not ended, nothing replayed, slice B's sentence said once. (5) ONE LIFT IN FLIGHT: a second listing's
  // lift while the first awaits asks nothing and keeps the record set aside. RED: the tip's door after the first turn (its reads on the
  // loop: the disk answers «no exit record») — the run ended as died with its environment and the service replayed
  const TIP_DOOR = copy([['    try { r = this._bootAdoptOne(job, { listing, stampA, late: late || {} }); }', '    try { r = this._bootAdoptOne(job, { listing, stampA }); }   /* MUTANT: the tip\'s door after the first turn — its reads on the loop */']]);
  const LIFT_TWICE = copy([['      if (run && run._lateLift) continue;   // row B-1ec1 slice C (主开发 r14702 (5))', '      if (false) continue;   /* MUTANT: a second lift over the first */ // row B-1ec1 slice C (主开发 r14702 (5))']]);
  const sceneW = async (Mod, tag) => {
    const R = never((p) => /(exit|pressure)\.json$/.test(p)); let J = null;
    try {
      J = started(engineOf(Mod, mkDir('slicec-aside-' + tag), undefined, { recFs: R, recReadBoundMs: 150 }));
      await waitFact(() => !!J._turned, 2000);   // the boot's first turn
      const said = saidOf(J), n = replaysOf(J), asks = asksOf(J), { j, run } = lateJob(J, 'jb-1ec1w001');
      (J._setAside || (J._setAside = new Set())).add(j);   // set aside at the boot (no listing in hand)
      J._liftSetAside({ rows: new Map(), askedAt: Date.now() });   // a listing's answer after the boot's first turn
      const lifting = !!run._lateLift, p1 = run._lateLift, asked1 = asks.length;
      J._liftSetAside({ rows: new Map(), askedAt: Date.now() });   // (5) a second listing's lift while the first awaits
      const asked2 = asks.length, keptMeanwhile = !!(J._setAside && J._setAside.has(j));
      if (p1) await p1; else await waitFact(() => !!run.endedAt, 2000);   // the product's own promise (its reads' bound): never a nap; the fact's bound ≥ 1 s (the wall-clock ratchet), never judged by its length
      return { lifting, asked1, asked2, keptMeanwhile, ended: !!run.endedAt, aside: !!(J._setAside && J._setAside.has(j)), replays: n.replays, unread: said.filter((w) => UNREAD.test(w)).length };
    } finally { if (J) try { J.shutdown(); } catch { } }
  };
  const w = await sceneW(MOD, 'real'), wR = await sceneW(TIP_DOOR, 'red'), w2 = await sceneW(LIFT_TWICE, 'red-twice');
  ok(w.lifting && w.asked1 === 2 && !w.ended && w.aside && w.replays === 0 && w.unread === 1, '(w) 主开发 r14702: A SET-ASIDE RECORD LIFTED AFTER THE BOOT\'s FIRST TURN — the door awaits its exit record and memory sample on the records\' line (2 asked); not answered within the bound: the run NOT ended, the record still set aside, nothing replayed, «its end record has not been read yet (…)» said once', w);
  ok(w.asked2 === w.asked1 && w.keptMeanwhile, '(w) (5) ONE LIFT IN FLIGHT A RECORD: a second listing\'s lift while the first awaits asks nothing and the record stays set aside', w);
  ok(wR.ended && wR.replays === 1 && wR.unread === 0, 'RED (the tip\'s door after the first turn, a copy): the exit record read on the loop as «none» — the run ended as died with its environment and the service REPLAYED while its record could not be read — the law above bites', wR);
  ok(!w2.aside && !w2.ended, 'RED (a second lift over the first, a copy): the record left neither set aside nor judged — the pass would judge it beside its lift — the law above bites', w2);

  // (x) THE LATE DOOR OF A HELD STAMP's LIFT: the same door, its run OWED (not set aside: any machine) — the pass skips it and lifts it
  // again (_lateDoorsAgain), said once a run. RED: the tip's door — ended at the lift
  const sceneX = async (Mod, tag) => {
    const R = never((p) => /(exit|pressure)\.json$/.test(p)); let J = null;
    try {
      J = started(engineOf(Mod, mkDir('slicec-stamp-' + tag), undefined, { recFs: R, recReadBoundMs: 150 }));
      await waitFact(() => !!J._turned, 2000);
      const said = saidOf(J), n = replaysOf(J), asks = asksOf(J), { j, run } = lateJob(J, 'jb-1ec1x001');
      J._stampLift(j, run, goneStamp);   // the boot's hold of its process record lifted (read at last), after the first turn
      if (run._lateLift) await run._lateLift;
      const owed1 = !!(J._lateDoors && J._lateDoors.has(run)), asked1 = asks.length;
      J._lateDoorsAgain();   // a later pass lifts it again
      const again = !!run._lateLift; if (run._lateLift) await run._lateLift;
      return { owed1, asked1, again, asked2: asks.length, owed2: !!(J._lateDoors && J._lateDoors.has(run)), ended: !!run.endedAt, replays: n.replays, unread: said.filter((x) => UNREAD.test(x)).length };
    } finally { if (J) try { J.shutdown(); } catch { } }
  };
  const x = await sceneX(MOD, 'real'), xR = await sceneX(TIP_DOOR, 'red');
  ok(x.owed1 && x.asked1 === 2 && x.again && x.asked2 === 4 && x.owed2 && !x.ended && x.replays === 0 && x.unread === 1, '(x) 主开发 r14702: A HELD STAMP LIFTED AFTER THE FIRST TURN — its records awaited on the line; not answered: the run OWED (not ended, nothing replayed), lifted again at a later pass (asked again: 4 reads), said once', x);
  ok(xR.ended && xR.replays === 1, 'RED (the tip\'s door, a copy): ended at the lift on a record never read — the law above bites', xR);

  // (4) 主开发 r14721 point 7: EACH FACT READ AGAIN AFTER THE AWAIT, ALONE — a set-aside record's lift awaits its records (a held layer);
  // meanwhile ONE fact changes; the folder then answers «no exit record»: nothing judged, saved or replayed. RED, one copy a fact: that one
  // fact not read again — the run judged (and its service replayed) over the change
  const FACTS = [
    ['stopping', (J) => { J.shutdown(); }, '    return !this._unreadStopped   // (4) the engine not stopping', '    return true   /* MUTANT: the engine\'s stop not read again */'],
    ['read-only', (J) => { J.readOnly = true; }, '      && !this.readOnly   // (4) the engine not read-only', '      && true   /* MUTANT: read-only not read again */'],
    ['removed', (J, j) => { J.jobs.delete(j.id); }, '      && this.jobs.get(job.id) === job   // (4) the job not removed', '      && true   /* MUTANT: the job\'s removal not read again */'],
    ['ended', (J, j, run) => { run.endedAt = Date.now(); }, '      && !!run && !run.endedAt   // (4) the run not ended', '      && !!run   /* MUTANT: the run\'s end not read again */'],
    ['not-last', (J, j) => { const nr = { startedAt: T2 + 5, trigger: 'manual', spawnedAt: T2 + 5 }; nr._rec = { 'pid.json': { state: 'data', value: goneStamp } }; j.runs.push(nr); }, '      && job.runs[job.runs.length - 1] === run;   // (4) the run still the job\'s live last run', '      && true;   /* MUTANT: the job\'s last run not read again */'],
    ['not-mine', (J, j) => { J._setAside.delete(j); }, '          if (!this._lateStill(job, run) || !mine) return;   // (4): read again after the await', '          if (!this._lateStill(job, run)) return;   /* MUTANT: the lift\'s own record not read again */'],
  ];
  const sceneFact = async (Mod, tag, change) => {
    const R = layer((p) => /(exit|pressure)\.json$/.test(p)); let J = null;
    try {
      J = started(engineOf(Mod, mkDir('slicec-fact-' + tag), undefined, { recFs: R, recReadBoundMs: 60000 }));
      await waitFact(() => !!J._turned, 2000);
      const n = replaysOf(J), { j, run } = lateJob(J, 'jb-1ec1f001');
      (J._setAside || (J._setAside = new Set())).add(j);
      J._liftSetAside({ rows: new Map(), askedAt: Date.now() });
      const p = run._lateLift;
      change(J, j, run); let saves = 0; const s0 = J._save.bind(J); J._save = (...a) => { saves++; return s0(...a); };
      R.open(); if (p) await p;   // the folder answers: no exit record
      return { waited: !!p, replays: n.replays, saves };
    } finally { R.open(); if (J) try { J.shutdown(); } catch { } }
  };
  for (const [fact, change, anchor, mutant] of FACTS) {
    const g = await sceneFact(MOD, fact, change), r = await sceneFact(copy([[anchor, mutant]]), fact + '-red', change);
    ok(g.waited && g.replays === 0 && g.saves === 0, `(4) 主开发 r14721: READ AGAIN AFTER THE AWAIT — «${fact}»: the lift judges, saves and replays NOTHING`, g);
    ok(r.replays >= 1, `RED (a copy not reading «${fact}» again): the run judged and its service replayed over it — the law above bites`, r);
  }
  // must 2 (主开发 r14721, the law of slices A and B): A SHARED ANSWER FROM BEFORE THE LIFT's PROOF IS NEVER JUDGED — a press's read of the
  // set-aside job's exit record asked BEFORE its wrapper's last write (it reads no record); the write lands; the listing proves the wrapper
  // gone; the lift shares the press's ask, finds it older than its proof, asks AGAIN and judges the record (code 9). RED: the shared answer
  // judged — «no exit record»: the run ended as died with its environment
  const STALE_JUDGED = copy([['          if (!fresh(exit) || !fresh(pressure)) { this._lateDoor(job, run, { listing, stampA, aside }); return; }', '          /* MUTANT: a shared answer from before the proof judged */']]);
  // a layer whose read is TAKEN when asked (its bytes then) and DELIVERED at the gate: an answer older than what the disk holds now
  // (主开发 r14731: `taken` says when a held read's inner read has TAKEN its bytes — the leg awaits it before the wrapper's last write)
  const snap = (held = () => false) => { let open = null, tookIt = null; const L = { reads: 0, names: [], gate: new Promise((r) => { open = r; }), taken: new Promise((r) => { tookIt = r; }) }; L.open = () => open(); L.readFile = async (p) => { L.reads++; L.names.push(path.basename(p)); const v = fs.promises.readFile(p, 'utf-8').then((text) => ({ text }), (error) => ({ error })); if (held(p)) { await v; tookIt(); await L.gate; } const r = await v; if (r.error) throw r.error; return r.text; }; return L; };
  const sceneW2 = async (Mod, tag) => {
    const S = snap((p) => /exit\.json$/.test(p)); let J = null;
    try {
      J = started(engineOf(Mod, mkDir('slicec-proof-' + tag), undefined, { recFs: S, recReadBoundMs: 60000 }));
      await waitFact(() => !!J._turned, 2000);
      const n = replaysOf(J), { j, run } = lateJob(J, 'jb-1ec1a0b1', 'task');
      const press = J._recRead(j, run, 'exit.json');   // a press's own read of the set-aside job
      await S.taken;   // ITS INNER READ HAS TAKEN ITS BYTES (no record then): by construction, before the wrapper's last write
      fs.writeFileSync(path.join(J._ctlDir(j, T2), 'exit.json'), JSON.stringify({ code: 9, endedAt: Date.now() }));   // its last write lands after that read
      (J._setAside || (J._setAside = new Set())).add(j);
      J._liftSetAside({ rows: new Map(), askedAt: Date.now() });   // the listing that proves the wrapper gone (its look after the press's ask)
      const shared = !!run._lateLift;
      S.open(); const pa = await press;   // the press's read answers what it took when asked
      const formed = !!pa && pa.state === 'missing';
      while (run._lateLift) await run._lateLift;   // the lift's own promises (asked again where its answer was older than its proof)
      return { formed, shared, ended: !!run.endedAt, exit: run.exit === undefined ? 'unset' : run.exit, cause: run.cause || null, replays: n.replays };
    } finally { S.open(); if (J) try { J.shutdown(); } catch { } }
  };
  const w2b = await sceneW2(MOD, 'real'), w2R = await sceneW2(STALE_JUDGED, 'red');
  const w2row = (x, cond, name) => (x.formed ? ok(cond, name, x) : ok(false, `NOT FORMED — ${name}: the press's shared answer was not «missing» (its read did not take its bytes before the wrapper's last write)`, x));
  w2row(w2b, w2b.shared && w2b.ended && w2b.exit === 9, '(w) 主开发 r14721 must 2: A SHARED ANSWER FROM BEFORE THE LIFT\'s PROOF IS ASKED AGAIN, NEVER JUDGED — the press\'s read older than the listing\'s proof (no record then); asked again, the run ended on its record (code 9)');
  w2row(w2R, w2R.ended && w2R.exit === null && w2R.cause === 'env-restart', 'RED (a copy judging the shared answer): «no exit record» — the run ended as died with its environment while its record (code 9) stood — the law above bites');

  // (6) 主开发 r14721 point 7: A LIFT NEVER TAKES THE LINE PAST HALF — the line at three of its half (one read out, three waiting): the lift
  // asks nothing and its record stays set aside for a later pass. RED: a copy with no cap
  const NO_LIFT_CAP = copy([['      if (((this._recQ && this._recQ.length) || 0) + 2 > half) return keep();   // (6) a lift never takes the line past half: a later pass', '      /* MUTANT: no half-line cap of a lift */']]);
  const sceneW3 = async (Mod, tag) => {
    const R = layer(() => true); let J = null;
    try {
      J = started(engineOf(Mod, mkDir('slicec-cap-' + tag), undefined, { recFs: R, recReadBoundMs: 60000, recLineMax: 8 }));
      await waitFact(() => !!J._turned, 2000);
      replaysOf(J); const asks = asksOf(J);
      for (const k of [1, 2, 3, 4]) { const { j: f, run: fr } = lateJob(J, 'jb-1ec1c00' + k); J._recRead(f, fr, 'stopping.json'); }   // one out, three waiting
      const before = asks.length, { j, run } = lateJob(J, 'jb-1ec1c009');
      (J._setAside || (J._setAside = new Set())).add(j);
      J._liftSetAside({ rows: new Map(), askedAt: Date.now() });
      return { asked: asks.length - before, lifting: !!run._lateLift, aside: J._setAside.has(j) };
    } finally { R.open(); if (J) try { J.shutdown(); } catch { } }
  };
  const w3 = await sceneW3(MOD, 'real'), w3R = await sceneW3(NO_LIFT_CAP, 'red');
  ok(w3.asked === 0 && !w3.lifting && w3.aside, '(6) 主开发 r14721: A LIFT NEVER TAKES THE LINE PAST HALF — at three of its half the lift asks nothing; its record stays set aside for a later pass', w3);
  ok(w3R.asked === 2 && w3R.lifting, 'RED (a copy with no cap): the lift asks past half the line — the law above bites', w3R);

  // (y) 主开发 r14721 point 7: THE LATE JUDGE PARKED when the line is past half: no ask, owed to a later pass. RED: a copy with no cap
  const NO_JUDGE_CAP = copy([['      if (((this._recQ && this._recQ.length) || 0) + 1 > half) { (this._lateDoors || (this._lateDoors = new Map())).set(run, { job, judge: { stamp } }); return; }', '      /* MUTANT: no half-line cap of the late judge */']]);
  const sceneY2 = async (Mod, tag) => {
    const R = layer(() => true); let J = null;
    try {
      J = started(engineOf(Mod, mkDir('slicec-park-' + tag), undefined, { recFs: R, recReadBoundMs: 60000, recLineMax: 8 }));
      await waitFact(() => !!J._turned, 2000);
      replaysOf(J); const asks = asksOf(J);
      for (const k of [1, 2, 3, 4, 5]) { const { j: f, run: fr } = lateJob(J, 'jb-1ec1e00' + k); J._recRead(f, fr, 'stopping.json'); }   // one out, four waiting
      const before = asks.length, { j, run } = lateJob(J, 'jb-1ec1e009', 'task');
      J._bootJudgeLate(j, run, { ...goneStamp, bootId: 'b' }, null);
      const dj = J._lateDoors && J._lateDoors.get(run);
      return { asked: asks.length - before, parked: !!(dj && dj.judge), ended: !!run.endedAt };
    } finally { R.open(); if (J) try { J.shutdown(); } catch { } }
  };
  const y2 = await sceneY2(MOD, 'real'), y2R = await sceneY2(NO_JUDGE_CAP, 'red');
  ok(y2.asked === 0 && y2.parked && !y2.ended, '(y) 主开发 r14721: THE LATE JUDGE PARKED past half the line — no ask, the run owed to a later pass (not ended)', y2);
  ok(y2R.asked === 1 && !y2R.parked, 'RED (a copy with no cap): the late judge asks past half the line — the law above bites', y2R);

  // must 1 (主开发 r14731): THE STASH JUDGE KEEPS WHAT IT CANNOT JUDGE — while the archive is not read, a hand-back naming an archived job NOT
  // cleared is KEPT (the ladder's own verdict: held, its text unchanged, judged again at every read); once the archive has been read, that
  // entry is delivered as it is (null) and a CLEARED job's is held as the sentence. RED: a copy answering the cleared sentence while held
  const JUDGE_SENTENCE = copy([['      if (!j && (this.archiveUnknown() || this._unread.archive)) { unknown = true; continue; }', '      if (!j && (this.archiveUnknown() || this._unread.archive)) { cleared = true; break; }   /* MUTANT: the cleared sentence over an archive not read */']]);
  const sceneZ3 = async (Mod, tag) => {
    const dir = mkDir('slicec-stash-' + tag); fs.writeFileSync(path.join(dir, 'jobs-archive.json'), JSON.stringify([archRec('jb-1ec1c0d1'), { ...archRec('jb-1ec1c0d2'), clearedAt: T2 + 3000 }]));
    const entry = (id) => ({ text: `task "made-up" (${id}): done exit=0 — poll ${id}`, fromName: 'Background Work · made-up' });
    const A = layer(() => true); let J = null;
    try {
      J = started(engineOf(Mod, dir, undefined, { archiveFs: A, recReadBoundMs: 150 }));
      await waitFact(() => !!(J._unread.archive && J._unread.archive.first), 3000);
      const held = J.judgeHeldEntry(entry('jb-1ec1c0d1'));   // an archived job nobody cleared, judged while the archive is not read
      A.open(); await waitFact(() => !!J.archive && !J._archiveAskP, 3000);
      return { held, plain: J.judgeHeldEntry(entry('jb-1ec1c0d1')), cleared: J.judgeHeldEntry(entry('jb-1ec1c0d2')) };
    } finally { A.open(); if (J) try { J.shutdown(); } catch { } }
  };
  const z3 = await sceneZ3(MOD, 'real'), z3R = await sceneZ3(JUDGE_SENTENCE, 'red');
  ok(!!z3.held && z3.held.keep === true && z3.held.text === undefined, '(z3) 主开发 r14731 must 1: WHILE THE ARCHIVE IS NOT READ an archived job nobody cleared is KEPT — the ladder\'s own verdict, its text unchanged (judged again at every read)', z3);
  ok(z3.plain === null && !!z3.cleared && typeof z3.cleared.text === 'string' && !/jb-1ec1c0d2/.test(z3.cleared.text), '(z3) …ONCE THE ARCHIVE HAS BEEN READ the same entry is delivered as it is (null), and a CLEARED job\'s is held as the sentence', z3);
  ok(!!z3R.held && typeof z3R.held.text === 'string' && !z3R.held.keep, 'RED (a copy answering the cleared sentence while not read): an uncleared archived job\'s words written over for good — the law above bites', z3R);

  // (z4) 主开发 r14721 point 7: THE FIRST ANSWER's ROAD — a notice of a job not live judged while the archive is not read WAITS, and the
  // forwards' pass is refused with its wait set; at the answer the waiting notices are judged and the forwards' pass runs. RED: a first
  // answer that judges nothing that waited
  const LANDS_NOTHING = copy([['    if (this._unjudged && [...this.pendingNotifs.values()].some((l) => (l || []).some((n) => n && this._unjudged.has(n)))) {', '    return; if (this._unjudged && [...this.pendingNotifs.values()].some((l) => (l || []).some((n) => n && this._unjudged.has(n)))) {   /* MUTANT: the first answer judges nothing that waited */']]);
  const sceneZ4 = async (Mod, tag) => {
    const dir = mkDir('slicec-land-' + tag); fs.writeFileSync(path.join(dir, 'jobs-archive.json'), JSON.stringify([archRec('jb-1ec1d0e1')]));
    const A = layer(() => true); let J = null;
    try {
      J = started(engineOf(Mod, dir, undefined, { archiveFs: A, recReadBoundMs: 60000 }));
      await waitFact(() => !!J._turned && !!J._archiveAskP, 2000);
      let judged = 0, fwd = 0; const jn = J._judgeNotifs.bind(J); J._judgeNotifs = () => { judged++; return jn(); }; J.forwardsReconcile = () => { fwd++; return Promise.resolve(null); };
      const n = { jobId: 'jb-1ec1d0e1', text: 'made-up' }; J.pendingNotifs.set('c-1ec1', [n]); J._judgeNotifsIn([n]);
      const waited = J._unjudged.has(n);
      J.d.getPorts = () => ({ heldWords: () => null, replayedOnce: () => true });
      await J._forwardsPass('slice-c');
      const fwdWaits = !!J._fwdWaitsArchive;
      A.open(); await waitFact(() => !J._archiveAskP, 3000);
      return { waited, fwdWaits, judged, fwd };
    } finally { A.open(); if (J) try { J.shutdown(); } catch { } }
  };
  const FWD_NEVER = copy([["    this._fwdAtAnswer();   // 主开发 r14731 (e): every road of an answer clears the forwards' wait", '    /* MUTANT: the forwards\' wait never answered */']]);
  const z4 = await sceneZ4(MOD, 'real'), z4R = await sceneZ4(LANDS_NOTHING, 'red'), z4F = await sceneZ4(FWD_NEVER, 'red-fwd');
  ok(z4.waited && z4.fwdWaits && z4.judged >= 1 && z4.fwd >= 1, '(z4) 主开发 r14721 / r14731 (e): THE FIRST ANSWER\'s ROAD — a notice that waited for the archive is judged at its answer, and the forwards\' pass it refused runs then (its wait cleared on the answer\'s road)', z4);
  ok(z4R.waited && z4R.judged === 0, 'RED (a first answer that judges nothing that waited, a copy): the notice waits for good — the law above bites', z4R);
  ok(z4F.fwdWaits && z4F.fwd === 0, 'RED (a copy whose answer never clears the forwards\' wait): the refused pass never runs — the law above bites', z4F);

  // (z5) 主开发 r14721 point 7: THE ROUTES WHILE THE ARCHIVE IS HELD (the real wiring, its fake app): the archived list, a read by id and a
  // ✕ on an archived id each answer 503 records-unread with the first hold's own words and code — never an empty list, never «no such
  // job». RED: an engine that never says «not read» (a copy): the list answers EMPTY
  const HELD_LAW = '  archiveHeld() { return this.archiveUnknown() || !!(this._unread && this._unread.archive); }';
  const NEVER_UNKNOWN = copy([[HELD_LAW, '  archiveHeld() { return false; }   /* MUTANT: an archive never «not known» */']]);
  const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
  const JOBS_PATH = path.join(ROOT, 'src/jobs.js'), WIRING_PATH = path.join(ROOT, 'src/server/jobs-wiring.js');
  const wiringOver = (Mod) => {   // the REAL wiring file over an engine (a copy, for a red)
    if (Mod === MOD) return require(WIRING_PATH);
    const keepW = require.cache[WIRING_PATH], keepJ = require.cache[JOBS_PATH];
    try { delete require.cache[WIRING_PATH]; require.cache[JOBS_PATH] = { id: JOBS_PATH, filename: JOBS_PATH, loaded: true, exports: Mod, children: [], paths: [] }; return require(WIRING_PATH); }
    finally { if (keepW) require.cache[WIRING_PATH] = keepW; else delete require.cache[WIRING_PATH]; if (keepJ) require.cache[JOBS_PATH] = keepJ; else delete require.cache[JOBS_PATH]; }
  };
  const RID = 'jb-1ec1e0f1';
  /** the real wiring's routes over a data folder whose archive holds ONE record, its first read through `archiveFs` → {W, call, said (every page broadcast), close} */
  const WHOLE = JSON.stringify([archRec(RID)]);
  const routesWorld = (Mod, tag, { archiveFs = null, bound, WM = null, retry = null, text = WHOLE }) => {
    const dir = mkDir('slicec-routes-' + tag); fs.writeFileSync(path.join(dir, 'jobs-archive.json'), text);
    const routes = new Map(), reg = (m) => (p, h) => routes.set(m + ' ' + p, h), todos = new UserTodoManager({ dataDir: dir, expirySweepMs: 0 });
    const said = [], W = (WM || wiringOver(Mod)).create({ app: { get: reg('GET'), post: reg('POST'), patch: reg('PATCH'), put: reg('PUT'), delete: reg('DELETE'), use() { } }, dataDir: dir, broadcastAll: (m) => { said.push(m); }, userTodos: todos, log: () => { }, serverSetting: () => undefined, taskGroups: null, activeSessions: new Map(),
      deliver: { peerReachable: () => false, liveForWake: () => false, deliverToConversation: async () => ({ ok: false }), parkEndedWake: () => ({ parked: true }) } });
    W.jm.d.archiveFs = archiveFs; W.jm.d.recReadBoundMs = bound; if (retry) W.jm.d.unreadRetry = retry;
    const call = (key, req = {}) => new Promise((resolve) => { const res = { statusCode: 200, headersSent: false, status(c) { this.statusCode = c; return this; }, json(b) { this.headersSent = true; resolve({ status: this.statusCode, body: b }); return this; }, on() { } }; const t = setTimeout(() => resolve({ status: 'unanswered' }), 3000); t.unref?.(); routes.get(key)({ query: {}, params: {}, headers: {}, body: {}, ...req }, res); });
    return { W, dir, call, said, close: () => { try { W.shutdown?.(); } catch { } try { todos.stop(); } catch { } } };
  };
  const askedAll = async (call) => ({ live: await call('GET /api/jobs'), list: await call('GET /api/jobs', { query: { archived: '1' } }), byId: await call('GET /api/jobs/:id', { params: { id: RID } }), rm: await call('POST /api/jobs/:id/:act', { params: { id: RID, act: 'rm' } }) });
  const sceneZ5 = async (Mod, tag) => {
    const X = routesWorld(Mod, tag, { archiveFs: never(() => true), bound: 150 });   // the archive's read never answers
    try {
      X.W.initAfterListen();
      const began = await waitFact(() => !!(X.W.jm._unread.archive && X.W.jm._unread.archive.first), 3000);   // false: the engine had not started inside the bound (the detail says it)
      return { began, ...await askedAll(X.call) };
    } finally { X.close(); }
  };
  const FIRST_WORDS = /could not be read \(this machine's data folder has not answered\)\. No record is lost: nothing is written over it\.$/;
  const heldAnswer = (x) => !!x && x.status === 503 && !!x.body && x.body.code === 'records-unread' && x.body.first === true && x.body.why === "this machine's data folder has not answered" && FIRST_WORDS.test(x.body.error || '') && !/every few minutes|For you says/.test(x.body.error || '');
  const z5 = await sceneZ5(MOD, 'real'), z5R = await sceneZ5(NEVER_UNKNOWN, 'red');
  ok(heldAnswer(z5.list) && heldAnswer(z5.byId) && heldAnswer(z5.rm), '(z5) 主开发 r14721 points 5, 7: WHILE THE ARCHIVE IS HELD the archived list, a read by id and a ✕ on an archived id each answer 503 records-unread with the first hold\'s own code and words (without «every few minutes» and «For you») — never an empty list, never «no such job»', z5);
  ok(z5.live.status === 200 && Array.isArray(z5.live.body.jobs) && z5.live.body.archivedCount === null, '(z5) 主开发 r16091: …and the LIVE list still answers, its archived count null — not known, never 0', z5.live);
  ok(z5R.list.status === 200 && Array.isArray(z5R.list.body && z5R.list.body.jobs) && z5R.list.body.jobs.length === 0, 'RED (an engine that never says «not read», a copy): the archived list answers EMPTY over an archive not read — the law above bites', z5R);

  // (z5b) 主开发 r16091 (hosted run 51228988017: «archivedCount 0» said for an archive that holds records, its first read out): THE LIVE LIST'S COUNT WHILE
  // THE FIRST READ IS OUT (held by the leg's hand, inside its bound — no hold yet) is null and the list never waits for it; the read's
  // answer brings the figure and tells the pages ONCE. RED: the release's wiring (the count of what is in memory) says 0
  const COUNT_IN_MEMORY = MJ.load('src/server/jobs-wiring.js', editAnchor(fs.readFileSync(WIRING_PATH, 'utf8'), 'archivedCount: archivedCount(),', 'archivedCount: jm.archivedCount(), /* MUTANT: the count of what is in memory */', 'src/server/jobs-wiring.js'), 'count-in-memory');
  const sceneCount = async (tag, WM) => {
    const A = layer(() => true), X = routesWorld(MOD, 'count-' + tag, { archiveFs: A, bound: 60000, WM }), jm = X.W.jm;
    try {
      X.W.initAfterListen();
      const began = await waitFact(() => !!jm._turned && !!jm._archiveAskP && A.reads === 1, 3000);
      const live = await X.call('GET /api/jobs'), out = !jm.archive && !!jm._archiveAskP && !jm._unread.archive, n0 = X.said.length;   // answered with the read still out
      A.open(); await waitFact(() => !!jm.archive && !jm._archiveAskP, 3000);
      const told = X.said.slice(n0).filter((m) => m && m.type === 'jobs-updated');
      return { began, live, out, told, after: await X.call('GET /api/jobs'), reads: A.reads };
    } finally { A.open(); X.close(); }
  };
  const c5 = await sceneCount('real', null), c5R = await sceneCount('red', COUNT_IN_MEMORY);
  ok(c5.out && c5.live.status === 200 && Array.isArray(c5.live.body.jobs) && c5.live.body.archivedCount === null, '(z5b) 主开发 r16091: WHILE THE ARCHIVE\'S FIRST READ IS OUT the live list answers at once and its archived count is null — not known', c5);
  ok(c5.told.length === 1 && Array.isArray(c5.told[0].archived) && c5.after.body.archivedCount === 1 && c5.reads === 1, '(z5b) …the read\'s answer tells the pages ONCE, and the list asked then says the figure (1) — one read of the file', c5);
  ok(c5R.out && c5R.live.status === 200 && c5R.live.body.archivedCount === 0 && c5R.after.body.archivedCount === 1, 'RED (the wiring handing the count of what is in memory, a copy): 0 archived is said for an archive that holds one — the law above bites', c5R);

  // (z5c) 主开发 r16091 (2): AFTER A READ THAT FAILED (an I/O error: the engine holds an empty list that stands for nothing) the count is null, and the
  // archived list, a read by id and a ✕ answer 503 with the failed hold's OWN sentence (its code, the pace of its read again, For you) and
  // without `first`; the read again brings the record back. RED: an engine whose hold is only «not read yet»
  const ONLY_NOT_READ = copy([[HELD_LAW, '  archiveHeld() { return this.archiveUnknown(); }   /* MUTANT: a failed read told as «none» */']]);
  const FAILED_WORDS = /could not be read \(EIO\); VibeSpace reads it again every few minutes, and For you says what to check\. No record is lost: nothing is written over it\.$/;
  const failedAnswer = (x) => !!x && x.status === 503 && !!x.body && x.body.code === 'records-unread' && x.body.why === 'EIO' && !('first' in x.body) && FAILED_WORDS.test(x.body.error || '');
  const sceneFailed = async (Mod, tag) => {
    const X = routesWorld(Mod, 'failed-' + tag, { archiveFs: { readFile: async () => { throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); } }, bound: 3000, retry: { firstMs: 3600e3, maxMs: 3600e3 } }), jm = X.W.jm;
    try {
      X.W.initAfterListen();
      const began = await waitFact(() => !!jm._unread.archive && !jm._unread.archive.first && !jm._archiveAskP, 3000);
      const held = { began, ...await askedAll(X.call) };
      await jm._unreadRetry('archive');   // the read again, off its timer: the real file answers
      return { held, after: await X.call('GET /api/jobs'), byId: await X.call('GET /api/jobs/:id', { params: { id: RID } }) };
    } finally { X.close(); }
  };
  const f5 = await sceneFailed(MOD, 'real'), f5R = await sceneFailed(ONLY_NOT_READ, 'red');
  ok(f5.held.live.status === 200 && f5.held.live.body.archivedCount === null, '(z5c) 主开发 r16091 (2): AFTER A READ THAT FAILED the live list answers, its archived count null — not known', f5.held.live);
  ok(failedAnswer(f5.held.list) && failedAnswer(f5.held.byId) && failedAnswer(f5.held.rm), '(z5c) …the archived list, a read by id and a ✕ each answer 503 records-unread with the failed hold\'s own sentence — never «none», never «no such job»', f5.held);
  ok(f5.after.body.archivedCount === 1 && f5.byId.status === 200 && f5.byId.body.job && f5.byId.body.job.id === RID, '(z5c) …and the read again brings the figure and the record back', { after: f5.after, byId: f5.byId.status });
  ok(f5R.held.live.body.archivedCount === 0 && f5R.held.list.status === 200 && f5R.held.list.body.jobs.length === 0 && f5R.held.byId.status === 404 && f5R.held.byId.body.error === 'no such job' && f5R.held.rm.status === 404, 'RED (an engine whose hold is only «not read yet», a copy): 0 archived, an empty list and «no such job» for a record that is there — the law above bites', f5R.held);

  // (z5d) 主开发 r16110 (a) (round 544, both readers): THE ONE TURN BETWEEN «READY» AND THE ENGINE'S FIRST TURN — nothing has asked the archive yet, so
  // the hold says no, and the LIST is what asks the first read: asked before the hold it is «not known» (503), never 200 with nothing. The
  // turn is the real one (what the start's promise resumes runs before the first turn's setImmediate). RED: the wiring asking the hold first
  const LIST_FIRST = '      if (archiveHeld()) return res.status(503).json(archiveAnswer());\n      return listAnswer(res, { archived: true }, all, ';
  const HOLD_FIRST = MJ.load('src/server/jobs-wiring.js', editAnchor(fs.readFileSync(WIRING_PATH, 'utf8'), LIST_FIRST, '      return listAnswer(res, { archived: true }, all, /* MUTANT: the list is not judged after it asked */', 'src/server/jobs-wiring.js').replace('      const all = jm.archivedList();', '      if (archiveHeld()) return res.status(503).json(archiveAnswer());\n      const all = jm.archivedList();'), 'hold-first');
  const sceneTurn = async (tag, WM) => {
    const A = layer(() => true), X = routesWorld(MOD, 'turn-' + tag, { archiveFs: A, bound: 60000, WM }), jm = X.W.jm;
    try {
      await X.W.initAfterListen();
      const between = !!jm.ready && !jm._turned && !jm.archive && !jm._archiveAskP;
      return { between, list: await X.call('GET /api/jobs', { query: { archived: '1' } }), reads: A.reads };
    } finally { A.open(); X.close(); }
  };
  const t5 = await sceneTurn('real', null), t5R = await sceneTurn('red', HOLD_FIRST);
  ok(t5.between && t5.reads === 1 && t5.list.status === 503 && t5.list.body.code === 'records-unread' && t5.list.body.first === true, '(z5d) 主开发 r16110: IN THE TURN BETWEEN «READY» AND THE FIRST TURN the archived list asks the first read and answers «not known» — never an empty list', t5);
  ok(t5R.between && t5R.list.status === 200 && t5R.list.body.jobs.length === 0, 'RED (the wiring asking the hold before the list, a copy): 200 with nothing for an archive that holds one — the law above bites', t5R);

  // (z5e) 主开发 r16110 (c): A READ-ONLY ENGINE (a second VibeSpace on one data folder: the lock is a live engine's) OVER A TORN ARCHIVE holds it too, in
  // memory: count null, the list 503 — and writes nothing: the torn bytes stand, nothing beside them. The live engine's repair, read again,
  // lifts it. RED: an engine that holds a torn archive only where it may write
  const TORN = '[{"id":"jb-1ec1e0f1","ki';
  const WRITERS_ONLY = copy([["        } else this._unreadHold('archive', SR.afterSetAside(a, null));", "        } else if (!this.readOnly) this._unreadHold('archive', SR.afterSetAside(a, null));   /* MUTANT: a read-only engine holds nothing */"]]);
  const sceneReadOnly = async (Mod, tag) => {
    const X = routesWorld(Mod, 'readonly-' + tag, { bound: 3000, retry: { firstMs: 3600e3, maxMs: 3600e3 }, text: TORN }), jm = X.W.jm, file = path.join(X.dir, 'jobs-archive.json');
    try {
      jm._takeLockOff = async () => false;   // the lock: another process's live engine holds it
      X.W.initAfterListen();
      const began = await waitFact(() => !!jm._turned && !jm._archiveAskP && !!jm.archive, 3000);
      const held = { began, readOnly: jm.readOnly, live: await X.call('GET /api/jobs'), list: await X.call('GET /api/jobs', { query: { archived: '1' } }) };
      const kept = fs.readFileSync(file, 'utf8') === TORN && fs.readdirSync(X.dir).filter((n) => /^jobs-archive/.test(n)).join() === 'jobs-archive.json';
      fs.writeFileSync(file, WHOLE); await jm._unreadRetry('archive');
      return { held, kept, after: await X.call('GET /api/jobs') };
    } finally { X.close(); }
  };
  const o5 = await sceneReadOnly(MOD, 'real'), o5R = await sceneReadOnly(WRITERS_ONLY, 'red');
  ok(o5.held.readOnly === true && o5.held.live.status === 200 && o5.held.live.body.archivedCount === null && o5.held.list.status === 503 && o5.held.list.body.code === 'records-unread', '(z5e) 主开发 r16110 (c): A READ-ONLY ENGINE OVER A TORN ARCHIVE says «not known» — its count null, its archived list 503', o5.held);
  ok(o5.kept && o5.after.body.archivedCount === 1, '(z5e) …it wrote nothing (the torn bytes stand, nothing beside them), and the file made whole by the live engine is read again: the figure is back', { kept: o5.kept, after: o5.after });
  ok(o5R.held.readOnly === true && o5R.held.live.body.archivedCount === 0 && o5R.held.list.status === 200 && o5R.held.list.body.jobs.length === 0, 'RED (an engine that holds a torn archive only where it may write, a copy): 0 archived and an empty list — the law above bites', o5R.held);

  // (z6) 主开发 r14721 point 7: THE SWEEP's OWN ARCHIVE TURN ASKS THE ARCHIVE and awaits its first read inside the bound (its read out):
  // the pass waits for it. RED: a copy whose archive turn asks nothing
  const PASS_NO_ASK = copy([['{ const w0 = this.archiveRead(); if (w0) { await w0; if (this.readOnly || this._unreadStopped) return; } }', '{ }   /* MUTANT: the sweep\'s archive turn asks nothing */']]);
  const sceneZ6 = async (Mod, tag) => {
    const A = layer(() => true); let J = null;
    try {
      J = started(engineOf(Mod, mkDir('slicec-turn-' + tag), undefined, { archiveFs: A, recReadBoundMs: 60000 }));
      await waitFact(() => !!J._turned && !!J._archiveAskP, 2000);   // the first read out (inside its bound)
      let asked = 0; const ar = J.archiveRead.bind(J); J.archiveRead = () => { asked++; return ar(); };
      let done = false; const pass = J._sweepPass().then(() => { done = true; }, () => { done = true; });
      await waitFact(() => asked > 0 || done, 3000);
      for (let k = 0; k < 3; k++) await new Promise((r) => setImmediate(r));
      const waitedForIt = asked > 0 && !done;
      A.open(); await pass;
      return { asked, waitedForIt };
    } finally { A.open(); if (J) try { J.shutdown(); } catch { } }
  };
  const z6 = await sceneZ6(MOD, 'real'), z6R = await sceneZ6(PASS_NO_ASK, 'red');
  ok(z6.asked >= 1 && z6.waitedForIt, '(z6) 主开发 r14721: THE SWEEP\'s OWN ARCHIVE TURN ASKS THE ARCHIVE and waits for its first read inside the bound', z6);
  ok(z6R.asked === 0, 'RED (a copy whose archive turn asks nothing): the sweep never asks the archive — the law above bites', z6R);

  // (6) A PERSON's PRESS KEEPS ITS PLACE AHEAD OF EVERY LIFT: one read out (held), two lifts' asks wait, a press's ask comes last — it goes
  // out NEXT. RED: a copy queueing a lift's ask in the line's plain order
  const LIFT_ORDER = copy([['      { const i = lift ? -1 : q.findIndex((x) => x.lift); if (i < 0) q.push(a); else q.splice(i, 0, a); }   // a lift\'s ask waits behind every other', '      q.push(a);   /* MUTANT: a lift\'s ask in the line\'s plain order */']]);
  const sceneL6 = async (Mod, tag) => {
    const R = layer(() => true); let J = null;
    try {
      J = started(engineOf(Mod, mkDir('slicec-order-' + tag), undefined, { recFs: R, recReadBoundMs: 60000 }));
      const { j: j1, run: r1 } = lateJob(J, 'jb-1ec1l601'), { j: j2, run: r2 } = lateJob(J, 'jb-1ec1l602'), { j: j3, run: r3 } = lateJob(J, 'jb-1ec1l603');
      J._recRead(j1, r1, 'exit.json', { lift: true });   // out at once, held
      J._recRead(j2, r2, 'exit.json', { lift: true }); J._recRead(j2, r2, 'pressure.json', { lift: true });   // two lifts' asks wait
      J._recRead(j3, r3, 'stopping.json');   // a press's ask, last in time
      R.open(); await waitFact(() => R.reads >= 4, 3000);
      return { order: R.names.slice(0, 4) };
    } finally { R.open(); if (J) try { J.shutdown(); } catch { } }
  };
  const l6 = await sceneL6(MOD, 'real'), l6R = await sceneL6(LIFT_ORDER, 'red');
  ok(l6.order[1] === 'stopping.json', `(6) 主开发 r14702: A PERSON's PRESS KEEPS ITS PLACE AHEAD OF EVERY LIFT — its ask, last in time, goes out next (${l6.order.join(' → ')})`, l6);
  ok(l6R.order[1] !== 'stopping.json', `RED (a lift's ask in the line's plain order, a copy): the press waits behind the lifts (${l6R.order.join(' → ')}) — the law above bites`, l6R);

  // (y) THE LATE JUDGE's MEMORY SAMPLE (an exit hold lifted by the pass, no record): AWAITED on the line, never read on the loop; not answered
  // within the bound: «whether memory ended it is not known», its code worded. RED: the tip's late judge reading it on the loop
  const JUDGE_SYNC = copy([['    if (!exit && !(stamp && !stamp.bootId) && pressure === undefined && run && !run.endedAt) {', '    if (false) {   /* MUTANT: the late judge\'s sample read on the loop */']]);
  const sceneY = async (Mod, tag) => {
    const R = never((p) => /pressure\.json$/.test(p)); let J = null;
    try {
      J = started(engineOf(Mod, mkDir('slicec-judge-' + tag), undefined, { recFs: R, recReadBoundMs: 150 }));
      await waitFact(() => !!J._turned, 2000);
      replaysOf(J); const { j, run } = lateJob(J, 'jb-1ec1y001', 'task');
      J._bootJudgeLate(j, run, { ...goneStamp, bootId: 'b' }, null);
      const waiting = !!run._lateLift && !run.endedAt; if (run._lateLift) await run._lateLift;
      return { waiting, ended: !!run.endedAt, why: (run.memoryJudge && run.memoryJudge.why) || null, asked: R.names.filter((m) => m === 'pressure.json').length };
    } finally { if (J) try { J.shutdown(); } catch { } }
  };
  const y = await sceneY(MOD, 'real'), yR = await sceneY(JUDGE_SYNC, 'red');
  ok(y.waiting && y.ended && y.asked === 1 && /its memory sample could not be read \(this machine's data folder has not answered\) — whether memory ended it is not known/.test(y.why || ''), '(y) 主开发 r14702: THE LATE JUDGE AWAITS THE RUN\'s MEMORY SAMPLE on the records\' line (asked once, never on the loop); not answered within the bound: the run ended «whether memory ended it is not known», its code worded', y);
  ok(!yR.waiting && yR.asked === 0, 'RED (the tip\'s late judge, a copy): the sample read on the loop, never asked on the line — the law above bites', yR);

  // (z) THE ARCHIVE's FIRST READ, OFF THE LOOP (主开发 r14702 (1), (2), (3)): asked at the boot's first turn; its read HELD past the bound —
  // the archive is held: not read is UNKNOWN (no list, nothing by id, a view «unknown» never «gone», a write refused, a road that can wait
  // answered at once, the read never doubled); the read answers at last — the hold lifted, the archive whole, its file untouched. RED (two
  // copies): the tip's read on the loop after the first turn; a hold its read's answer never lifts
  const LOOP_READ = copy([['    if (this._turned) { this._archiveAsk(); return []; }', '    /* MUTANT: the archive read on the loop after the first turn */']]);
  const NEVER_LIFTS = copy([['      if (held) { this._unread.archive = null; this._unreadSweepSaid = false; }', '      if (held) return null;   /* MUTANT: a hold its read\'s answer never lifts */']]);
  const sceneZ = async (Mod, tag) => {
    const dir = mkDir('slicec-arch-' + tag), af = path.join(dir, 'jobs-archive.json'); fs.writeFileSync(af, JSON.stringify([archRec('jb-1ec1z001')]));
    const A = layer(() => true); let J = null;
    try {
      J = started(engineOf(Mod, dir, undefined, { archiveFs: A, recReadBoundMs: 150 }));
      await waitFact(() => !!J._turned, 2000);
      const asked = A.reads;
      await waitFact(() => !!(J._unread.archive && J._unread.archive.first) || !!J.archive, 3000);
      const held = { first: !!(J._unread.archive && J._unread.archive.first), list: J.archivedList().length, byId: !!J.archivedById('jb-1ec1z001'), unknown: J.archiveUnknown(), view: J.viewVerdict('c-1ec1', 'jb-1ec1z001', { sub: true, viewer: null }), write: J._writeArchive([]).ok, read: J.archiveRead(), reads: A.reads };
      A.open(); await waitFact(() => !J._archiveAskP, 3000);   // its read answered and taken (the product's own ask settled)
      const after = { list: J.archivedList().length, held: !!J._unread.archive, reads: A.reads, onDisk: JSON.parse(fs.readFileSync(af, 'utf8')).length };
      return { asked, held, after };
    } finally { A.open(); if (J) try { J.shutdown(); } catch { } }
  };
  const z = await sceneZ(MOD, 'real'), zL = await sceneZ(LOOP_READ, 'red-loop'), zN = await sceneZ(NEVER_LIFTS, 'red-lift');
  ok(z.asked === 1 && z.held.first && z.held.list === 0 && !z.held.byId && z.held.unknown && z.held.view === 'unknown' && z.held.write === false && z.held.read === null && z.held.reads === 1, '(z) 主开发 r14702 (1) (2) (3): THE ARCHIVE\'s FIRST READ asked OFF the loop at the boot\'s first turn; held past the bound: UNKNOWN — no list, nothing by id, a subscriber\'s view «unknown» (never «gone»), a write refused by name, a road that can wait answered at once (held), the read never doubled', z);
  ok(z.after.list === 1 && !z.after.held && z.after.reads === 1 && z.after.onDisk === 1, '(z) …its read answers at last: the hold LIFTED, the archive whole (1 record), its file untouched', z);
  ok(zL.held.list === 1, 'RED (the tip\'s read on the loop after the first turn, a copy): the archive read while its read on the line was held — the law above bites', zL);
  ok(zN.after.held && zN.after.list === 0, 'RED (a hold its read\'s answer never lifts, a copy): archiving stopped for the hub\'s life after one slow read — the law above bites', zN);

  // (z1) NOT ANSWERED AND ANSWERED-FAILED STAY TWO THINGS (主开发 r14702 (1)): no file is an empty archive AT ONCE, never held; torn bytes take
  // today's road (set aside, never the first read's hold). RED: a copy holding at the ask, before any answer
  const HOLD_AT_ASK = copy([['    this._archiveInBound = bounded;', '    this._archiveInBound = bounded; this._archiveFirstHold(bound);   /* MUTANT: held at the ask, before any answer */']]);
  const sceneZ1 = async (Mod, tag, bytes) => {
    const dir = mkDir('slicec-arch1-' + tag), logs = [];
    if (bytes != null) fs.writeFileSync(path.join(dir, 'jobs-archive.json'), bytes);
    let J = null;
    try {
      J = started(engineOf(Mod, dir, undefined, { recReadBoundMs: 150, log: (...a) => logs.push(a.join(' ')) }));
      await waitFact(() => !!J.archive, 3000);
      return { archive: J.archive ? J.archive.length : null, first: !!(J._unread.archive && J._unread.archive.first), holdSaid: logs.filter((m) => /jobs-archive\.json could not be read \(this machine's data folder has not answered/.test(m)).length, aside: fs.readdirSync(dir).some((n) => n.startsWith('jobs-archive.json.corrupt-')) };
    } finally { if (J) try { J.shutdown(); } catch { } }
  };
  const z1 = await sceneZ1(MOD, 'none', null), z1t = await sceneZ1(MOD, 'torn', '[{"id": "jb-1ec1'), z1R = await sceneZ1(HOLD_AT_ASK, 'red-none', null);
  ok(z1.archive === 0 && !z1.first && z1.holdSaid === 0, '(z1) 主开发 r14702 (1): NO FILE answers an EMPTY archive at once — never held, no hold said', z1);
  ok(!z1t.first && z1t.holdSaid === 0 && z1t.aside, '(z1) …TORN BYTES take today\'s own road (set aside beside the archive), never the first read\'s hold', z1t);
  ok(z1R.holdSaid === 1, 'RED (a copy holding at the ask, a copy): «could not be read» said of an archive that answered «no file» — the law above bites', z1R);

  // (z2) THE JOB-LOGS CLEAN REMOVES NOTHING WHILE THE ARCHIVE IS NOT READ (主开发 r14702 (3), by name): an archived job's run folder is never
  // «no such job, its logs may go». RED: a copy whose hold reads as an EMPTY archive — the walk handed a keep set without the archived job
  const HOLD_AS_EMPTY = copy([['    this._unread.archive = { code, why, at: now(), first: true };', '    this._unread.archive = { code, why, at: now(), first: true }; this.archive = [];   /* MUTANT: the hold read as an empty archive */']]);
  const sceneZ2 = async (Mod, tag) => {
    const dir = mkDir('slicec-clean-' + tag); fs.writeFileSync(path.join(dir, 'jobs-archive.json'), JSON.stringify([archRec('jb-1ec1z201')]));
    const A = never(() => true); let J = null;
    try {
      J = started(engineOf(Mod, dir, undefined, { archiveFs: A, recReadBoundMs: 150 }));
      await waitFact(() => !!(J._unread.archive && J._unread.archive.first), 3000);
      let handed = null; J._logsRemover = () => ({ sweep: async (o) => { handed = o; return { removed: 0 }; }, note: async () => ({}) });
      J._logsState = { catchUp: null, last: null, heldSaid: [] };
      let r = null; try { r = await J._logsPass(Date.now(), 'slice-c'); } catch (e) { r = { threw: (e && e.message) || String(e) }; }
      return { heldBy: (r && r.heldBy) || null, handed: !!handed, keepsIt: !!handed && (JSON.stringify(handed.keep || {}).includes('jb-1ec1z201') || !!handed.archiveFile) };
    } finally { if (J) try { J.shutdown(); } catch { } }
  };
  const z2 = await sceneZ2(MOD, 'real'), z2R = await sceneZ2(HOLD_AS_EMPTY, 'red');
  ok(z2.heldBy === 'archive-unread' && !z2.handed, '(z2) 主开发 r14702 (3): THE JOB-LOGS CLEAN REMOVES NOTHING while the archive is not read — the walk is not handed at all', z2);
  ok(z2R.handed && !z2R.keepsIt, 'RED (a copy whose hold reads as an empty archive): the walk handed a keep set WITHOUT the archived job and no archive file to read — its logs would go — the law above bites', z2R);
}

for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 17, label: 'r11096 / r11226 / r11345 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
console.log(`\n${fail ? `${fail} FAILED, ${pass} passed` : `ALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
