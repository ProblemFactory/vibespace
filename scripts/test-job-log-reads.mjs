#!/usr/bin/env node
// test-job-log-reads — 主开发 r11030 (1), lane bl-jobs: THE LOG's READS LEAVE THE LOOP. A person's data folder can stand on a network
// file system, where a stat, an open and a read on the loop are a hold the person feels. The three readers of a run's current.log
// in src/jobs.js — the until scan's cursor read, the tail a show / poll / the panel serves (logTailOf, read before the snapshot), the
// last line kept at a run's end (_lastLineRead) — go by the runtime's asynchronous calls, bounded as before. Driven in process over
// a STAND-IN FILE LAYER (the engine's `logFs` seam: open → a handle with stat / read / close; stat), each law with its red, the red
// a copy of the engine (scripts/mutant-copy.mjs) missing that law:
//   ① A HELD READ holds no turn of the loop: the tail's read held 300 ms, the loop's turn measured beside it stays short; RED: the
//      release's synchronous reader (a copy) — the turn waits the whole hold
//   ② (b) NOT READ IS NEVER EMPTY: a read that fails answers its own words (snapshot: logTail null + logNotRead; the agent view and
//      the granted view keep them; a snapshot asked a tail with none read says so); the until scan says it once on the journal and
//      keeps its cursor; the last line kept at an end says it (lastLineNot); RED: a copy answering '' for a failed read
//   ③ (c) A LOG THAT SHRANK OR CHANGED ITS FILE between the size read and the read is read again ONCE (a short window, a size that
//      fell, another file under the name), then SAID; RED: a copy that takes the first window as read
//   ④ (d) ONE JOB's READS RUN ONE AT A TIME, IN ORDER (a waiter's answers keep their order); a run that ENDED while its tail was read
//      is read once more, so the answer carries its last lines; the until scan's answer for a run that ended meanwhile judges
//      nothing; REDs: a copy with no line of reads (the later answer lands first), a copy with no read after the end
//   ⑤ (e) NO READ STARTS FOR A WAITER THAT HAS LEFT — asked when its turn comes; RED: a copy that never asks
// Run: node scripts/test-job-log-reads.mjs
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { JobManager } = require(path.join(ROOT, 'src/jobs.js'));
const M = require(path.join(ROOT, 'src/job-model.js'));

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
// a red control's product edit, its anchor judged BY NAME: any count but one is a red row of this suite naming the anchor
function editAnchor(text, from, to, file) {
  const n = String(text).split(String(from)).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 100)} — found ${n} times, one meant: the copy is built over what stands`);
  return String(text).replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const turn = () => new Promise((r) => { const t0 = performance.now(); setImmediate(() => r(performance.now() - t0)); });
const dirs = [];
const mkDir = (name) => { const d = scratch(name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); dirs.push(d); return d; };
process.on('exit', () => { for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
const T0 = Date.now();

/** THE STAND-IN FILE LAYER: `files` path → { buf, ino, sizes?: [what the handle's stat answers, in turn], after?: [what the path's
 *  stat answers after the read, in turn], fail?: an error code for open }. `hold` (async, by path) holds an open until it resolves.
 *  It counts opens, the reads alive at once (their most), and the order reads began and ended */
function standIn(files, { hold = null } = {}) {
  const L = { opens: 0, live: 0, most: 0, began: [], ended: [] };
  const enoent = () => Object.assign(new Error('ENOENT: no such file'), { code: 'ENOENT' });
  L.open = async (p) => {
    L.opens++; L.live++; L.most = Math.max(L.most, L.live);
    const tag = L.opens; L.began.push(tag);
    const f = files.get(p);   // the file AS IT STOOD when the read began (a read held after it sees these bytes)
    try {
      if (hold) await hold(p, tag);
      if (!f) throw enoent();
      if (f.fail) throw Object.assign(new Error(`${f.fail}: the stand-in's failure`), { code: f.fail });
    } catch (e) { L.live--; L.ended.push(tag); throw e; }
    const buf = f.buf, ino = f.ino;
    return {
      stat: async () => ({ size: f.sizes && f.sizes.length ? f.sizes.shift() : buf.length, ino, dev: 1 }),
      read: async (b, off, len, pos) => { const n = Math.max(0, Math.min(len, buf.length - pos)); if (n) buf.copy(b, off, pos, pos + n); return { bytesRead: n, buffer: b }; },
      close: async () => { L.live--; L.ended.push(tag); },
    };
  };
  L.stat = async (p) => { const f = files.get(p); if (!f) throw enoent(); if (f.after && f.after.length) return f.after.shift(); return { size: f.buf.length, ino: f.ino, dev: 1 }; };
  return L;
}
/** the release's SYNCHRONOUS reader, over a stand-in that HOLDS the thread (the red of ①): statSync waits `ms` */
function syncStandIn(files, ms) {
  return {
    statSync: (p) => { const end = Date.now() + ms; while (Date.now() < end) { /* the hold: a stat on a mount that does not answer */ } const f = files.get(p); return { size: f.buf.length }; },
    openSync: () => 7, closeSync: () => { },
    readSync: (fd, b, off, len, pos) => { const f = [...files.values()][0]; const n = Math.max(0, Math.min(len, f.buf.length - pos)); f.buf.copy(b, off, pos, pos + n); return n; },
  };
}
const policy = { doneAfterHours: 24, failedAfterDays: 7 };
const engineOf = (Mod, dir, logFs, extra = {}) => new Mod.JobManager({ dataDir: dir, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, logFs, ...extra });
const mkJob = (id, extra = {}) => ({ id, kind: 'task', name: 'made-up ' + id.slice(-2), note: '', state: 'up', desiredUp: true, owner: {}, access: { view: 'all', control: 'session' }, interaction: { pending: null, answers: [] }, runs: [{ startedAt: T0 - 60e3, trigger: 'manual' }], createdAt: T0 - 60e3, ...extra });
const logOf = (J, job) => path.join(J._ctlDir(job, job.runs[job.runs.length - 1].startedAt), 'current.log');
const lines = (n, tag = 'line') => Buffer.from(Array.from({ length: n }, (_, i) => `${tag} ${i + 1}`).join('\n') + '\n');

// THE COPIES (each one law missing) — built once over the product as it stands
const MJ = mutantCopies('job-log-reads', ROOT);
const jsrc = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf-8');
const F = 'src/jobs.js';
const ONCE = "    const once = () => this._logSerial(job, () => (gone() ? { left: true } : this._logWindow(logPath, { max: 16384 })));\n";
const SYNC_READER = "  _logWindowSync(logPath, { max }) { const LF = this.d.logFsSync; const st = LF.statSync(logPath); const len = Math.min(st.size, max); const fd = LF.openSync(logPath, 'r'); const buf = Buffer.alloc(len); let got = 0; try { got = LF.readSync(fd, buf, 0, len, st.size - len); } finally { LF.closeSync(fd); } return { ok: true, buf, got, size: st.size }; }\n";
const copy = (edits) => MJ.load(F, edits.reduce((t, [a, b]) => editAnchor(t, a, b, F), jsrc));
const C = {
  sync: copy([[ONCE, "    const once = async () => (gone() ? { left: true } : this._logWindowSync(logPath, { max: 16384 }));   // MUTANT: the release's synchronous reader\n"], ['  async logTailOf(job, { tail = 0, left = null } = {}) {\n', SYNC_READER + '  async logTailOf(job, { tail = 0, left = null } = {}) {\n']]),
  empty: copy([['    if (!r.ok) return { notRead: r.words };\n    return { text: r.buf', "    if (!r.ok) return { text: '' };   // MUTANT: the release's catch — a failed read answered as an empty window\n    return { text: r.buf"]]),
  once: copy([['        if (!why) return { ok: true, buf, got, size: st.size };\n', '        return { ok: true, buf, got, size: st.size };   // MUTANT: the first window taken as read\n']]),
  noLine: copy([['    const p = (q.get(job.id) || Promise.resolve()).then(fn);\n', '    const p = Promise.resolve().then(fn);   // MUTANT: no line of reads — each read at once\n']]),
  noEnd: copy([['    if (!r.left && !endedBefore && run.endedAt) r = await once();\n', '    // MUTANT: no read after an end met during the read\n']]),
  noLeft: copy([[ONCE, "    const once = () => this._logSerial(job, () => this._logWindow(logPath, { max: 16384 }));   // MUTANT: a waiter that left is read for\n"]]),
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
  const want = lines(40).toString('utf-8').split('\n').slice(-3).join('\n');
  ok(verdictOf(lt && lt.text === want), 'the held tail answers the log\'s last lines whole', { lt, want });
  // RED: the release's synchronous reader over a layer that holds the thread 300 ms
  const dirR = mkDir('job-log-reads-held-red');
  const filesR = new Map(); const JR = engineOf(C.sync, dirR, standIn(filesR), { logFsSync: syncStandIn(filesR, 300) }), jobR = mkJob('jb-1e1d0002'); JR.jobs.set(jobR.id, jobR);
  filesR.set(logOf(JR, jobR), { buf: lines(40), ino: 12 });
  const watch = turn(); const pr = JR.logTailOf(jobR, { tail: 3 }); const waited = await watch; await pr;
  ok(gateOf(waited >= 250), 'RED (the release\'s synchronous reader, a copy): the loop\'s turn waited ' + waited.toFixed(0) + ' ms for the held stat', { waited });
}

console.log('② (b) NOT READ IS NEVER EMPTY');
{
  const dir = mkDir('job-log-reads-notread');
  const files = new Map(), LF = standIn(files);
  const J = engineOf({ JobManager }, dir, LF), job = mkJob('jb-2b2b0001'); J.jobs.set(job.id, job);
  files.set(logOf(J, job), { buf: lines(5), ino: 21, fail: 'EIO' });
  const lt = await J.logTailOf(job, { tail: 5 });
  ok(verdictOf(!!lt && typeof lt.notRead === 'string' && /EIO/.test(lt.notRead) && lt.text === undefined), 'a tail whose read FAILED answers its own words (EIO), never a window', lt);
  const snap = J.snapshot(job, { tail: 5, logRead: lt });
  ok(verdictOf(snap.logTail === null && /could not be read \(EIO\)/.test(snap.logNotRead || '')), 'the snapshot carries it: logTail null and logNotRead says why — never \'\' («no output»)', { logTail: snap.logTail, logNotRead: snap.logNotRead });
  const view = M.agentJobView(snap, { mine: true }), granted = M.grantedJobView(M.agentJobView(snap, { mine: false }));
  ok(verdictOf(view.logNotRead === snap.logNotRead && granted.logNotRead === snap.logNotRead), 'the agent\'s view and a grant\'s view keep the words', { view: view.logNotRead, granted: granted.logNotRead });
  const none = J.snapshot(job, { tail: 5 });
  ok(verdictOf(none.logTail === null && /not read for this answer/.test(none.logNotRead || '')), 'a snapshot asked a tail with none read for it says so (no read on the loop, never empty)', { logNotRead: none.logNotRead });
  // the until scan: said ONCE on the journal, the cursor kept
  job.untilOutput = 'READY';
  J._untilScan(job, job.runs[0]); await sleep(20);
  J._untilScan(job, job.runs[0]); await sleep(20);
  const said = J.events.filter((e) => e.jobId === job.id && /until-marker scan: the log could not be read \(EIO\)/.test(e.what));
  ok(verdictOf(said.length === 1 && !job._untilCursor && !job._untilHit), 'the until scan\'s failed read is SAID once on the job\'s journal, its cursor kept (never «no new lines»)', { said: said.length, cursor: job._untilCursor });
  // the last line kept at an end: its words, never ''
  const run = job.runs[0], last = await J._lastLineRead(job, run);
  ok(verdictOf(!!last && /EIO/.test(last.notRead || '') && last.line === undefined), 'the last line\'s read that failed answers its words, never \'\'', last);
  J._keepLastLine(job, run); await sleep(20);   // kept when its read (off the loop) lands
  ok(verdictOf(run.lastLine === null && /EIO/.test(run.lastLineNot || '') && J.snapshot(job).run.lastLineNot === run.lastLineNot), 'a last line that could not be read is kept as its words (lastLineNot), never an empty line', { lastLine: run.lastLine, lastLineNot: run.lastLineNot });
  // RED: the release's catch — a failed read answered as an empty window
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
  // the size read says 200 bytes more than the file holds by the read: a short window — read again, then whole
  files.set(p, { buf: body, ino: 31, sizes: [body.length + 200] });
  const lt = await J.logTailOf(job, { tail: 2 });
  ok(verdictOf(LF.opens === 2 && lt && lt.text === body.toString('utf-8').split('\n').slice(-2).join('\n')), 'a window that came SHORT is read again once: the second read answers the log\'s last lines whole', { opens: LF.opens, lt });
  // another file took the name while it was read (the path's inode moved): read again once
  LF.opens = 0; files.set(p, { buf: body, ino: 32, after: [{ size: body.length, ino: 99, dev: 1 }] });
  const lt2 = await J.logTailOf(job, { tail: 2 });
  ok(verdictOf(LF.opens === 2 && !!lt2 && typeof lt2.text === 'string'), 'a log whose FILE CHANGED under its name while it was read is read again once', { opens: LF.opens, lt2 });
  // the size fell under the cursor's read (a truncation): read again; twice changed → SAID, never a window
  LF.opens = 0; files.set(p, { buf: body, ino: 33, after: [{ size: 10, ino: 33, dev: 1 }, { size: 5, ino: 33, dev: 1 }] });
  const lt3 = await J.logTailOf(job, { tail: 2 });
  ok(verdictOf(LF.opens === 2 && !!lt3 && /changed while it was read, twice/.test(lt3.notRead || '') && lt3.text === undefined), 'a log that SHRANK on both reads is SAID (its words name the fall), never taken for a window', { opens: LF.opens, lt3 });
  // RED: a copy taking the first window as read
  const dirR = mkDir('job-log-reads-changed-red'), filesR = new Map(), LFR = standIn(filesR);
  const JR = engineOf(C.once, dirR, LFR), jobR = mkJob('jb-3c3c0002'); JR.jobs.set(jobR.id, jobR);
  filesR.set(logOf(JR, jobR), { buf: body, ino: 34, after: [{ size: 10, ino: 34, dev: 1 }, { size: 5, ino: 34, dev: 1 }] });
  const ltR = await JR.logTailOf(jobR, { tail: 2 });
  ok(gateOf(LFR.opens === 1 && !!ltR && typeof ltR.text === 'string'), 'RED (a copy taking the first window as read): one read, and a log that shrank under it is served as its tail', { opens: LFR.opens, ltR });
}

console.log('④ (d) one job\'s reads one at a time, in order; a run that ended during its read answers with its last lines');
{
  const dir = mkDir('job-log-reads-order');
  const gates = new Map(); const holdBy = (tag) => (gates.get(tag) || gates.set(tag, (() => { let r; const p = new Promise((x) => { r = x; }); return { p, r }; })()).get(tag));
  const files = new Map(), LF = standIn(files, { hold: (p, tag) => holdBy(tag).p });
  const J = engineOf({ JobManager }, dir, LF), job = mkJob('jb-4d4d0001'); J.jobs.set(job.id, job);
  const p = logOf(J, job); files.set(p, { buf: lines(10, 'first'), ino: 41 });
  const got = [];
  const a1 = J.logTailOf(job, { tail: 1 }).then((r) => got.push(['a1', r.text]));
  const a2 = J.logTailOf(job, { tail: 1 }).then((r) => got.push(['a2', r.text]));
  await sleep(10);
  ok(verdictOf(LF.opens === 1), 'while the first read is held, the second has NOT started (one read of a job at a time)', { opens: LF.opens });
  files.set(p, { buf: lines(12, 'later'), ino: 41 });   // the log grew; the second asker's read must see at least what the first saw
  holdBy(2).r(); holdBy(1).r();
  await Promise.all([a1, a2]);
  ok(verdictOf(got.map((g) => g[0]).join() === 'a1,a2' && LF.most === 1), 'the answers land in the order they were asked, never two reads alive at once', { got, most: LF.most });
  // an END met during the read: the tail is read ONCE more and carries the last lines
  const job2 = mkJob('jb-4d4d0002'); J.jobs.set(job2.id, job2);
  const p2 = logOf(J, job2); files.set(p2, { buf: lines(5, 'before'), ino: 42 });
  const opens0 = LF.opens;
  const pend = J.logTailOf(job2, { tail: 2 });
  await sleep(10);
  job2.runs[0].endedAt = Date.now(); job2.state = 'failed';
  files.set(p2, { buf: Buffer.concat([lines(5, 'before'), Buffer.from('the last words\n')]), ino: 42 });
  holdBy(opens0 + 1).r(); await sleep(5); holdBy(opens0 + 2).r();
  const lt = await pend;
  ok(verdictOf(LF.opens - opens0 === 2 && !!lt && /the last words/.test(lt.text || '')), 'a run that ENDED while its tail was read is read once more: the answer that says it ended carries its last lines', { reads: LF.opens - opens0, lt });
  // the until scan: a run that ended while its read was in flight judges nothing
  const job3 = mkJob('jb-4d4d0003', { untilOutput: 'READY' }); J.jobs.set(job3.id, job3);
  files.set(logOf(J, job3), { buf: Buffer.from('READY\n'), ino: 43 });
  const o3 = LF.opens; J._untilScan(job3, job3.runs[0]); await sleep(10);
  job3.runs[0].endedAt = Date.now();
  holdBy(o3 + 1).r(); await sleep(20);
  ok(verdictOf(!job3._untilHit && !J.events.some((e) => e.jobId === job3.id && /until-marker hit/.test(e.what))), 'the until scan\'s answer for a run that ENDED meanwhile judges nothing (no «until-marker hit» on an ended run)', { hit: !!job3._untilHit });
  // …and on a live run the same read meets the marker
  const job4 = mkJob('jb-4d4d0004', { untilOutput: 'READY' }); J.jobs.set(job4.id, job4);
  files.set(logOf(J, job4), { buf: Buffer.from('warming\nREADY\n'), ino: 44 });
  const o4 = LF.opens; J._untilScan(job4, job4.runs[0]); await sleep(5); holdBy(o4 + 1).r(); await sleep(20);
  ok(verdictOf(job4._untilHit === true && job4._untilCursor === 'warming\nREADY\n'.length), 'on a live run the until scan meets its marker when the read lands, its cursor moved by the bytes read', { hit: job4._untilHit, cursor: job4._untilCursor });
  for (const t of job4._killSteps || []) clearTimeout(t);
  // REDs
  const dirR = mkDir('job-log-reads-order-red'), gatesR = new Map(); const holdR = (tag) => (gatesR.get(tag) || gatesR.set(tag, (() => { let r; const pr = new Promise((x) => { r = x; }); return { p: pr, r }; })()).get(tag));
  const filesR = new Map(), LFR = standIn(filesR, { hold: (pp, tag) => holdR(tag).p });
  const JR = engineOf(C.noLine, dirR, LFR), jobR = mkJob('jb-4d4d0005'); JR.jobs.set(jobR.id, jobR);
  filesR.set(logOf(JR, jobR), { buf: lines(3), ino: 45 });
  const gotR = [];
  const r1 = JR.logTailOf(jobR, { tail: 1 }).then(() => gotR.push('a1')), r2 = JR.logTailOf(jobR, { tail: 1 }).then(() => gotR.push('a2'));
  await sleep(10); holdR(2).r(); await sleep(10); holdR(1).r(); await Promise.all([r1, r2]);
  ok(gateOf(gotR.join() === 'a2,a1' && LFR.most === 2), 'RED (a copy with no line of reads): two reads alive at once, the later answer lands first', { gotR, most: LFR.most });
  const JE = engineOf(C.noEnd, mkDir('job-log-reads-end-red'), standIn(filesR, { hold: (pp, tag) => holdR(100 + tag).p })), jobE = mkJob('jb-4d4d0006'); JE.jobs.set(jobE.id, jobE);
  const pE = logOf(JE, jobE); filesR.set(pE, { buf: lines(5, 'before'), ino: 46 });
  const pendE = JE.logTailOf(jobE, { tail: 2 }); await sleep(10);
  jobE.runs[0].endedAt = Date.now(); filesR.set(pE, { buf: Buffer.concat([lines(5, 'before'), Buffer.from('the last words\n')]), ino: 46 });
  holdR(101).r(); const ltE = await pendE;
  ok(gateOf(!!ltE && !/the last words/.test(ltE.text || '')), 'RED (a copy with no read after an end met during the read): the answer of an ended run lacks its last lines', ltE);
}

console.log('⑤ (e) no read starts for a waiter that has left');
{
  const dir = mkDir('job-log-reads-left');
  let release = null; const held = new Promise((r) => { release = r; });
  const files = new Map(), LF = standIn(files, { hold: (p, tag) => (tag === 1 ? held : null) });
  const J = engineOf({ JobManager }, dir, LF), job = mkJob('jb-5e5e0001'); J.jobs.set(job.id, job);
  files.set(logOf(J, job), { buf: lines(4), ino: 51 });
  const gone0 = await J.logTailOf(job, { tail: 2, left: () => true });
  ok(verdictOf(!!gone0 && gone0.left === true && LF.opens === 0), 'a waiter that has LEFT before its read: no read is started (no open)', { gone0, opens: LF.opens });
  // a waiter that leaves while it waits its turn behind another read
  let leftNow = false;
  const first = J.logTailOf(job, { tail: 2 });
  const second = J.logTailOf(job, { tail: 2, left: () => leftNow });
  await sleep(10); leftNow = true; release();
  const [f1, f2] = await Promise.all([first, second]);
  ok(verdictOf(LF.opens === 1 && !!f1 && typeof f1.text === 'string' && !!f2 && f2.left === true), 'a waiter that left while it waited its turn: asked again when its turn comes — no read for it', { opens: LF.opens, f2 });
  // RED
  const dirR = mkDir('job-log-reads-left-red'), filesR = new Map(), LFR = standIn(filesR);
  const JR = engineOf(C.noLeft, dirR, LFR), jobR = mkJob('jb-5e5e0002'); JR.jobs.set(jobR.id, jobR);
  filesR.set(logOf(JR, jobR), { buf: lines(4), ino: 52 });
  await JR.logTailOf(jobR, { tail: 2, left: () => true });
  ok(gateOf(LFR.opens === 1), 'RED (a copy that never asks): a waiter that left is read for', { opens: LFR.opens });
}

for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 6, label: 'r11030 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
console.log(`\n${fail ? `${fail} FAILED, ${pass} passed` : `ALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
