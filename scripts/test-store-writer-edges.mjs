#!/usr/bin/env node
// test-store-writer-edges — the store writer's EDGE LAWS (主开发 r10513, the second follow of B-574d's writer features; lane
// lg-store-writes). FAST, in process: the writer (src/store-writer.js) on stand-in threads that run the REAL worker's answer (serve), and
// the worker's own functions (src/store-writer-worker.js) over a stub storage that says each device (no mount on any machine). Each law
// with its red (a copy). Every wait is on a FACT with a named bound, never a clock judged:
//   F1 a job in flight is always in the hands of a thread the lane hears, or of none — a thread that dies at every removal, the restart
//      limit at nought and at one: the removal answered once, no thread started past the limit, a later whole write lands (RED: the
//      hand-back before the decision — a thread started past the limit, the removal never answered)
//   F2 nothing read or removed in a folder just refused (the piece road's temp sweep)
//   F3 no folder made, no mode set, on a file system the store does not own — (a) a share over the folder's PARENT; (b) no reading of
//      its own and a folder that stood as another file system's root
//   F4 the exit's words are true — «still held by the storage» only of a job its thread began; a thread that never began it says so
//   owed legs: «absent» after a thread that died AFTER its unlink ran (its answer lost); a removal that waits while its lane's thread is
//      lost and started again; r15881 (8): a removal that failed with no code says the error's name, never its message
//   F5 (主开发 r14788 / r14791) THE JOURNAL LAW AT THE ONE WRITER — a store's bytes-maker that throws a message naming a path and a person's
//      words: every said line, the flush's left reason and the not-durable code read its NAME, never the message; the message rides
//      forPerson alone, bounded at 240 (RED: today's code-else-message); and every code a reader compares stays byte-equal — «absent»,
//      EEXIST, EFOLDER, EFOLDERMODE (jobs' SPEC_REFUSED set) and the left reasons conversation-deliver's pattern reads — each with its red
//   F6 a pipe where an append store's file is due: the append is refused at once and by name, nothing goes into the pipe, and the look at the
//      file's end after it (src/device-audit.js, a stop's own turn too) never waits (RED: the kind not looked at; an open that waits)
//   F7 the witness of the slow-storage suites (scripts/fixtures/store-slow-preload.cjs, preloaded in a child) knows an open to write by any
//      flag: a number, «r+» and a word alike, with the write and the close through it; an open to read is none (RED: words with w or a alone)
// Run: node scripts/test-store-writer-edges.mjs
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { gateOf } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } };
const SW = require(path.join(REPO, 'src/store-writer.js')), WK = require(path.join(REPO, 'src/store-writer-worker.js')), SF = require(path.join(REPO, 'src/store-folder.js'));
const REAL_WORKER = path.join(REPO, 'src/store-writer-worker.js');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'store-edges-'));
const J = (x) => JSON.stringify(x);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a wait on a FACT, bounded: true when `fn()` held before `ms` ran out */
const until = async (fn, ms) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await sleep(10); } return true; };
// a COPY of a writer module with its anchors edited (each found once, else a red of this suite), its relative requires made absolute
const copyOf = (rel, name, patches) => {
  let t = fs.readFileSync(path.join(REPO, rel), 'utf8');
  for (const [a, b] of patches) { const n = t.split(a).length - 1; if (n !== 1) { ok(false, `ANCHOR (${rel}): ${JSON.stringify(a).slice(0, 90)} found ${n} times — the copy is not the control it says`); return null; } t = t.replace(a, b); }
  t = t.replace(/require\('\.\/([^']+)'\)/g, (m0, q) => `require(${JSON.stringify(path.join(REPO, 'src', q))})`);
  const f = path.join(T, `${name}-${path.basename(rel)}`); fs.writeFileSync(f, t); return f;
};
const writerCopy = (name, patches) => { const f = copyOf('src/store-writer.js', name, patches); return f ? require(f) : null; };
/** a stand-in thread of this suite's own: the REAL worker's answer (serve) behind a port, its starts and the removals it saw counted in
 *  files; `mode`: die-every (dies at every removal, before it runs) · die-after-unlink (once: runs the unlink, its answer never sent, dies)
 *  · die-first-write (once: dies at its first whole write) · hold-begun (the unlink held INSIDE the job, the job begun) · hold-not-begun
 *  (held before the job reaches the worker's answer) · codeless (every unlink throws an error with no code) · hold-write (a whole write held before the worker's answer, its begun mark set) ·
 *  fail-plain (its storage throws an error with no code at a temp's open: the worker's plain record { code: null, message }) —
 *  a hold waits for the leg's RELEASE file, bounded 5 s */
// fail-plain's storage throws an error with NO code (a message naming a made-up path): the thread hands back a plain record ({ code: null })
const PLAIN_FAIL = ['', 'made', 'up', 'data', 'a plain failure with no code'].join('/');
const standIn = (dir, name, mode) => {
  const f = path.join(dir, name + '.cjs'), starts = path.join(dir, name + '.starts'), seen = path.join(dir, name + '.seen'), begun = path.join(dir, name + '.begun'), rel = path.join(dir, name + '.release'), died = path.join(dir, name + '.died');
  fs.writeFileSync(f, `'use strict';
const { parentPort, workerData } = require('worker_threads'); const fs = require('fs');
const W = require(${J(REAL_WORKER)}); const S = new Int32Array(workerData.sab), Z = new Int32Array(new SharedArrayBuffer(4));
fs.appendFileSync(${J(starts)}, 's\\n');
const mode = ${J(mode)};
const waitRelease = () => { const t0 = Date.now(); while (!fs.existsSync(${J(rel)}) && Date.now() - t0 < 5000) Atomics.wait(Z, 0, 0, 10); };
const port = { on: (ev, fn) => (ev !== 'message' ? parentPort.on(ev, fn) : parentPort.on('message', (m) => {
  const rem = !!(m && m.ev === 'unlink' && m.removal);
  if (rem) fs.appendFileSync(${J(seen)}, 'r\\n');
  if (rem && mode === 'die-every') process.exit(7);
  if (rem && mode === 'hold-not-begun') waitRelease();
  if (m && m.ev === 'write' && mode === 'die-first-write' && !fs.existsSync(${J(died)})) { fs.writeFileSync(${J(died)}, '1'); process.exit(7); }
  if (m && m.ev === 'write' && mode === 'hold-write') { fs.writeFileSync(${J(begun)}, '1'); waitRelease(); }
  fn(m);
  if (rem && mode === 'die-after-unlink' && !fs.existsSync(${J(died)})) { fs.writeFileSync(${J(died)}, '1'); process.exit(7); }
})), postMessage: (x) => { if (mode === 'die-after-unlink' && x && x.ev === 'unlinked' && !fs.existsSync(${J(died)})) return; parentPort.postMessage(x); } };
const fsx = mode === 'hold-begun' ? { ...fs, unlinkSync: (p) => { fs.writeFileSync(${J(begun)}, '1'); waitRelease(); return fs.unlinkSync(p); } }
  : mode === 'codeless' ? { ...fs, unlinkSync: (p) => { throw new RangeError(require('path').basename(p) + ' stays'); } }
  : mode === 'fail-plain' ? { ...fs, openSync: (p, ...a) => { if (String(p).includes('.tmp')) throw new Error(${J(PLAIN_FAIL)}); return fs.openSync(p, ...a); } } : fs;
W.serve(port, S, fsx);
`);
  const lines = (p) => { try { return fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
  return { path: f, starts: () => lines(starts), seen: () => lines(seen), begun: () => fs.existsSync(begun), release: () => fs.writeFileSync(rel, '1') };
};
const quiet = { warn() { } };

try {
  console.log('F1 a job in flight is always in the hands of a thread the lane hears, or of none (a thread that dies at every removal)');
  {
    const lossRun = async (SWm, tag, restartsMax) => {
      const dir = path.join(T, tag); fs.mkdirSync(dir); const lock = path.join(dir, 'jobs.lock'), store = path.join(dir, 'jobs.json'); fs.writeFileSync(lock, 'pid');
      const st = standIn(dir, 'die', 'die-every'); const w = SWm.create({ log: quiet, workerPath: st.path, restartsMax }); const answers = [];
      try {
        let answered = false; w.removeAfter(lock, { answer: (r) => { answers.push(r); answered = true; } });
        await until(() => answered || st.starts() > restartsMax + 1, 3000);   // the fact: the answer, or a thread started past the limit
        const settled = answered;
        await sleep(50);
        w.dirty(store, { name: tag, produce: () => '{"jobs":[]}', debounceMs: 0, urgent: true });
        const landed = await w.durable(store, { timeoutMs: settled ? 3000 : 500 });
        return { answers: answers.map((a) => a.why), starts: st.starts(), landed, stays: fs.existsSync(lock) };
      } finally { try { w.stop(); } catch { } }
    };
    for (const max of [0, 1]) {
      const g = await lossRun(SW, `loss-${max}`, max);
      ok(g.answers.length === 1 && g.answers[0] === 'no writer thread' && g.starts === max + 1 && g.landed === true && g.stays, `F1 the restart limit at ${max}: the removal answered ONCE («${g.answers.join('», «')}»), ${g.starts} thread(s) started (never past the limit), a later whole write on that lane LANDED (on the main thread), the file stays`, g);
    }
    const SWo = writerCopy('loss-old-order', [
      ['  function lost(l, why) {\n    l.worker = null;\n    const t = now();', '  function lost(l, why) {\n    l.worker = null;\n    requeueInflight(l);\n    const t = now();'],
      ['restarted (${l.restarts.length} of ${restartsMax} this hour)`); requeueInflight(l); return; }', 'restarted (${l.restarts.length} of ${restartsMax} this hour)`); schedule(); return; }'],
      ['    goMain(l, `the ${threadWord(l)} stopped ${l.restarts.length + 1} times within an hour (${why})`);\n    requeueInflight(l);\n  }', '    goMain(l, `the ${threadWord(l)} stopped ${l.restarts.length + 1} times within an hour (${why})`);\n  }']]);
    const r1 = SWo ? await lossRun(SWo, 'loss-r', 0) : null;
    ok(gateOf(r1) && r1.answers.length === 0 && r1.starts === 2 && r1.landed === false, 'F1 RED CONTROL (today\'s order: the job handed back before the decision): a thread started PAST the limit was handed the removal and died unheard — never answered, and no later whole write lands on that lane', r1);
  }

  console.log('F2 nothing is read or removed in a folder just refused (the piece road)');
  const MI = (sd, src) => ['22 1 8:1 / / rw,relatime shared:1 - ext4 /dev/sda1 rw', `45 22 0:52 / ${sd} rw,relatime shared:45 - fuse.rclone ${src} rw`].join('\n') + '\n';
  const ROOT_ONLY = '22 1 8:1 / / rw,relatime shared:1 - ext4 /dev/sda1 rw\n';
  {
    const sweepRun = (WKm, tag) => {
      const sd = path.join(T, tag, 'share'), reads = [];
      const sfs = { ...fs, mkdirSync: () => { throw Object.assign(new Error('it stands'), { code: 'EEXIST' }); }, statSync: () => ({ dev: BigInt(8), isDirectory: () => true }), chmodSync: () => { }, readMountinfo: () => MI(sd, 'other:share'), readdirSync: (p) => { reads.push(p); return []; }, openSync: () => { throw Object.assign(new Error('the leg ends here'), { code: 'ESTOP' }); } };
      const r = WKm.pieceJob({ ev: 'piece', id: 7, file: path.join(sd, 'big.json'), tmp: path.join(sd, 'big.json.tmp-7'), parts: ['{}'], first: true, last: true, dirMode: 0o700, folder: { dir: sd, real: sd, dev: '7', id: SF.identityOf(MI(sd, 'gdrive:vs'), sd) } }, null, sfs);
      return { err: r && r.done && r.done.err ? r.done.err.code : null, reads: reads.length };
    };
    const g = sweepRun(WK, 'sweep-g');
    ok(g.err === 'EFOLDER' && g.reads === 0, `F2 a folder refused on the piece road (${g.err}): its temp names are never read there (${g.reads} folder reads)`, g);
    const noGate = copyOf('src/store-writer-worker.js', 'sweep-ungated', [['    if (!cur.err) sweepTemps(fs, m.file, m.tmp);', '    sweepTemps(fs, m.file, m.tmp);']]);
    const r = noGate ? sweepRun(require(noGate), 'sweep-r') : null;
    ok(gateOf(r) && r.reads === 1, 'F2 RED CONTROL (the sweep not gated): the refused folder was read for temp names to remove', r);
  }

  console.log('F3 no folder made and no mode set on a file system the store does not own (stub devices: no mount on any machine)');
  {
    // (a) the writer READ the folder (dev 7); a share is now mounted over its PARENT and hides it
    const parentRun = (WKm, tag) => {
      const sd = path.join(T, tag, 'parent'), dir = path.join(sd, 'sub'), made = [], chmods = [];
      const sfs = { ...fs, statSync: (p) => { if (p === dir) throw Object.assign(new Error('hidden'), { code: 'ENOENT' }); return { dev: BigInt(9), isDirectory: () => true }; }, mkdirSync: (p) => { made.push(p); }, chmodSync: (p) => { chmods.push(p); }, readMountinfo: () => MI(sd, 'other:share'), openSync: () => { throw Object.assign(new Error('the leg ends here'), { code: 'ESTOP' }); } };
      let code = null;
      try { WKm.writeJob({ ev: 'write', id: 3, file: path.join(dir, 'spec.json'), tmp: path.join(dir, 'spec.json.tmp-3'), parts: ['{}'], dirMode: 0o700, folder: { dir, real: dir, dev: '7', id: SF.identityOf(ROOT_ONLY, dir) } }, sfs); } catch (e) { code = (e && e.code) || 'threw'; }
      return { code, made: made.length, chmods: chmods.length };
    };
    const a = parentRun(WK, 'parent-g');
    ok(a.code === 'EFOLDER' && a.made === 0 && a.chmods === 0, `F3 (a) a share mounted over the folder's PARENT: judged at the nearest level that stands BEFORE any level is made — refused (${a.code}), ${a.made} folder made, ${a.chmods} mode set`, a);
    const makeFirst = copyOf('src/store-writer-worker.js', 'levels-first', [['  if (read) { const d0 = nearestDev(dir, fs); if (d0 != null) folderCheck(fs, m, null, d0); }\n', '']]);
    const ar = makeFirst ? parentRun(require(makeFirst), 'parent-r') : null;
    ok(gateOf(ar) && ar.made === 1, 'F3 (a) RED CONTROL (the levels made before the judgement): a folder was made on the share mounted over its parent', ar);
    // (b) NO reading of its own (the folder was missing when its store read it); a share is then mounted at that very path
    const rootRun = (WKm, tag) => {
      const dir = path.join(T, tag, 'late'), chmods = [];
      const sfs = { ...fs, mkdirSync: () => { throw Object.assign(new Error('it stands'), { code: 'EEXIST' }); }, statSync: (p) => ({ dev: BigInt(p === dir ? 9 : 8), isDirectory: () => true }), chmodSync: (p) => { chmods.push(p); }, openSync: () => { throw Object.assign(new Error('the leg ends here'), { code: 'ESTOP' }); } };
      let code = null, message = '';
      try { WKm.writeJob({ ev: 'write', id: 4, file: path.join(dir, 'spec.json'), tmp: path.join(dir, 'spec.json.tmp-4'), parts: ['{}'], dirMode: 0o700, folder: { dir, real: dir, dev: null } }, sfs); } catch (e) { code = (e && e.code) || 'threw'; message = String(e && e.message); }
      return { code, message, chmods: chmods.length };
    };
    const b = rootRun(WK, 'late-g');
    ok(b.code === 'EFOLDERMODE' && /the root of another file system/.test(b.message) && b.chmods === 0, `F3 (b) no reading of its own and the folder stood as another file system's root: no mode set (${b.chmods} chmod), the write refused by name (${b.code})`, b);
    const setAny = copyOf('src/store-writer-worker.js', 'root-mode', [["  if (!read && !made && rootOfAnother(dir, fs)) throw", "  if (false) throw"]]);
    const br = setAny ? rootRun(require(setAny), 'late-r') : null;
    ok(gateOf(br) && br.chmods === 1, "F3 (b) RED CONTROL (no such check): the share's root was set to the store's mode", br);
  }

  console.log('F4 the exit\'s words are true: «still held by the storage» only of a job its thread began');
  {
    const heldRun = async (SWm, tag, mode) => {
      const dir = path.join(T, tag); fs.mkdirSync(dir); const lock = path.join(dir, 'jobs.lock'); fs.writeFileSync(lock, 'pid');
      const st = standIn(dir, 'hold', mode); const w = SWm.create({ log: quiet, workerPath: st.path, graceMs: 600 }); const ans = [];
      try {
        w.removeAfter(lock, { answer: (r) => ans.push(r) });
        const at = await until(mode === 'hold-begun' ? st.begun : () => st.seen() > 0, 4000);   // the fact: the thread holds the job (begun, or not yet)
        w.exitFlush();
        return { at, why: ans.map((a) => a.why), removed: ans.map((a) => a.removed) };
      } finally { st.release(); try { w.stop(); } catch { } }
    };
    const b1 = await heldRun(SW, 'held-begun', 'hold-begun');
    ok(b1.at && b1.why.length === 1 && b1.why[0] === 'its removal was still held by the storage at the exit' && b1.removed[0] === false, `F4 a job its thread BEGAN and the storage holds past the exit's bound: «${b1.why.join('')}»`, b1);
    const b2 = await heldRun(SW, 'held-not-begun', 'hold-not-begun');
    ok(b2.at && b2.why.length === 1 && b2.why[0] === "its thread had not begun it by the exit's bound" && b2.removed[0] === false, `F4 a job its thread had NOT begun by the bound says so: «${b2.why.join('')}»`, b2);
    const SWw = writerCopy('words-old', [["began ? 'its removal was still held by the storage at the exit' : \"its thread had not begun it by the exit's bound\"", "'its removal was still held by the storage at the exit'"]]);
    const b2r = SWw ? await heldRun(SWw, 'held-r', 'hold-not-begun') : null;
    ok(gateOf(b2r) && b2r.why[0] === 'its removal was still held by the storage at the exit', 'F4 RED CONTROL (one word for both): a job the thread never began was said «still held by the storage»', b2r);
  }

  console.log('the owed legs: «absent» after a thread that died after its unlink; a removal that waits while its thread is lost and started again');
  {
    const dir = path.join(T, 'absent'); fs.mkdirSync(dir); const lock = path.join(dir, 'jobs.lock'); fs.writeFileSync(lock, 'pid');
    const st = standIn(dir, 'after', 'die-after-unlink'); const w = SW.create({ log: quiet, workerPath: st.path }); const ans = [];
    let res = null;
    try { res = await Promise.race([w.removeAfter(lock, { answer: (r) => ans.push(r) }), sleep(4000).then(() => 'timeout')]); await sleep(50); } finally { try { w.stop(); } catch { } }
    ok(res && res.removed === false && res.why === 'absent' && ans.length === 1 && !fs.existsSync(lock) && st.starts() === 2, `«absent» CAN MEAN A REMOVAL THAT RAN: the thread unlinked the file and died before its answer was read; handed again, the next thread found it gone — ONE answer «${res && res.why}», the file gone`, { res, ans: ans.length, starts: st.starts() });
  }
  {
    const dir = path.join(T, 'restart'); fs.mkdirSync(dir); const lock = path.join(dir, 'jobs.lock'), store = path.join(dir, 'jobs.json'); fs.writeFileSync(lock, 'pid');
    const st = standIn(dir, 'first', 'die-first-write'); const w = SW.create({ log: quiet, workerPath: st.path }); const ans = [];
    let res = null, landed = null, lockAtLanding = null;
    try {
      w.dirty(store, { name: 'restart', produce: () => JSON.stringify({ lockStood: fs.existsSync(lock) }), debounceMs: 0, urgent: true });
      const pr = w.removeAfter(lock, { after: [store], answer: (r) => ans.push(r) });   // asked while the lane's whole write is in flight on a thread that will die
      res = await Promise.race([pr, sleep(4000).then(() => 'timeout')]);
      landed = await w.durable(store, { timeoutMs: 20000 }); try { lockAtLanding = JSON.parse(fs.readFileSync(store, 'utf8')).lockStood; } catch { lockAtLanding = null; }
    } finally { try { w.stop(); } catch { } }
    ok(res && res.removed === true && ans.length === 1 && landed === true && lockAtLanding === true && st.starts() === 2, `A REMOVAL WAITS WHILE ITS LANE's THREAD IS LOST AND STARTED AGAIN: asked while the store's write was in flight on a thread that died, it waited for that store to land on the next thread (its bytes made with the lock still standing), then ran there — ONE answer, removed`, { res, ans: ans.length, landed, lockAtLanding, starts: st.starts() });
  }

  console.log('F5 THE JOURNAL LAW AT THE ONE WRITER (主开发 r14788 / r14791): an error by its code, else its name — never its message; the message on forPerson alone');
  {
    // a message that names a path under a data folder and a person's words — built at run time, made up; longer than the person's bound
    const PLANT = ['', 'made', 'up', 'data', 'mounts', 'a person wrote this'].join('/'), LONG = PLANT + ' ' + 'x'.repeat(400);
    const lawRun = async (SWm, tag) => {
      const dir = path.join(T, tag); fs.mkdirSync(dir); const store = path.join(dir, 'made.json'), said = [];
      const w = SWm.create({ log: { warn: (l) => said.push(String(l)) }, workerPath: REAL_WORKER });
      try {
        w.dirty(store, { name: tag, produce: () => { throw new Error(LONG); }, debounceMs: 0, urgent: true });
        const landed = await w.durable(store, { timeoutMs: 3000 });   // its bytes-maker throws: the waiter hears false at the failure
        const nd = w.whyNotDurable(store) || {};
        const fl = w.flushSync([store]), left = ((fl && fl.left) || []).find((x) => x.file === store) || {};
        w.beginExit(); w.exitFlush();   // the exit's own pass and its line
        return { landed, code: nd.code, forPerson: nd.forPerson || '', leftWhy: left.why || '', leftPerson: left.forPerson || '', said: said.join('\n') };
      } finally { try { w.stop(); } catch { } }
    };
    const l = await lawRun(SW, 'law-words');
    ok(l.landed === false && l.code === 'Error' && l.leftWhy === 'its bytes could not be made (Error)' && /not written \(Error; attempt 1\)/.test(l.said) && /NOT written/.test(l.said) && !l.said.includes(PLANT)
      && l.forPerson.startsWith(PLANT) && l.forPerson.length === 240 && l.leftPerson.startsWith(PLANT) && l.leftPerson.length === 240,
      'F5 a store\'s bytes-maker throws a message naming a path and a person\'s words: the not-durable code, the flush\'s left reason, the «not written» line and the exit line read its NAME (Error) — the message in NO said line; it rides forPerson alone (whyNotDurable and the left entry), bounded at 240', { ...l, said: l.said.slice(0, 400) });
    const SWm1 = writerCopy('law-words-old', [["const codeOf = (e, word = 'an error') => String((e && (e.code || e.name)) || word).slice(0, 80);", "const codeOf = (e, word = 'an error') => String((e && (e.code || e.message)) || word).slice(0, 80);"]]);
    const lr = SWm1 ? await lawRun(SWm1, 'law-words-r') : null;
    ok(gateOf(lr) && lr.said.includes(PLANT), 'F5 RED CONTROL (today\'s words: the code, else the MESSAGE): the planted path and the person\'s words reach the said lines — the journal', lr ? { said: lr.said.slice(0, 300) } : lr);

    // (B) EVERY CODE A READER COMPARES STAYS BYTE-EQUAL — one leg each, each with its red
    const codeRun = async (SWm, tag, err, opts = {}) => {
      const dir = path.join(T, tag); fs.mkdirSync(dir); const store = path.join(dir, 'made.json');
      const w = SWm.create({ log: quiet, workerPath: REAL_WORKER });
      try {
        w.dirty(store, { name: tag, produce: () => { throw err(); }, debounceMs: 0, urgent: true, ...opts });
        await w.durable(store, { timeoutMs: 3000 });
        const nd = w.whyNotDurable(store) || {}; return { code: nd.code || null, detail: nd.detail || null, forPerson: nd.forPerson || null };
      } finally { try { w.stop(); } catch { } }
    };
    const SPEC_REFUSED = new Set(['EEXIST', 'EFOLDER', 'EFOLDERMODE']);   // src/jobs.js's set (r9665), read by its codes alone
    // r14810 PARITY WITH THE RELEASE: a CODED failure gives its code alone — no forPerson (the release showed a coded error's code, never its
    // message); the codeless one (the law above) carries the message. RED: 96eacbdb4's form — the field set for a coded failure too
    const cf = await codeRun(SW, 'code-coded', () => Object.assign(new Error(LONG), { code: 'EIO' }));
    ok(cf.code === 'EIO' && cf.forPerson === null, `F5 (r14810) a CODED failure: its code «${cf.code}» and NO forPerson — no door shows its message, as on the release`, cf);
    const SWc = writerCopy('code-coded-r', [['const forPersonOf = (e) => { if (e && e.code) return {}; const m', 'const forPersonOf = (e) => { const m']]);
    const cfr = SWc ? await codeRun(SWc, 'code-coded-r', () => Object.assign(new Error(LONG), { code: 'EIO' })) : null;
    ok(gateOf(cfr) && typeof cfr.forPerson === 'string' && cfr.forPerson.startsWith(PLANT), 'F5 (r14810) RED CONTROL (96eacbdb4\'s form: the field for a coded failure too): the coded failure\'s message rides forPerson — a door would show more than the release', cfr);
    const coded = (code, message = 'the made-up words') => () => Object.assign(new Error(message), { code });
    const eex = await codeRun(SW, 'code-eexist', coded('EEXIST'), { exclusive: true });
    ok(eex.code === 'EEXIST' && SPEC_REFUSED.has(eex.code), `F5 (B) an exclusive write whose file appeared: its code «${eex.code}», byte-equal (channel-store, channel-cold-store and jobs compare it)`, eex);
    const SWe = writerCopy('code-eexist-r', [["    s.notDurable = { why: 'failed', code: 'EEXIST' };", "    s.notDurable = { why: 'failed', code: 'EEXIST.' };"]]);
    const eexr = SWe ? await codeRun(SWe, 'code-eexist-r', coded('EEXIST'), { exclusive: true }) : null;
    ok(gateOf(eexr) && eexr.code !== 'EEXIST', 'F5 (B) RED CONTROL (the code moved): a reader comparing EEXIST no longer finds it', eexr);
    const efo = await codeRun(SW, 'code-efolder', coded('EFOLDER'));
    ok(efo.code === 'EFOLDER' && SPEC_REFUSED.has(efo.code), `F5 (B) a refused folder: its code «${efo.code}», byte-equal`, efo);
    const SWf = writerCopy('code-efolder-r', [["      x.notDurable = { why: 'failed', code: 'EFOLDER' }; held++;", "      x.notDurable = { why: 'failed', code: 'EFOLDER.' }; held++;"]]);
    const efor = SWf ? await codeRun(SWf, 'code-efolder-r', coded('EFOLDER')) : null;
    ok(gateOf(efor) && efor.code !== 'EFOLDER', 'F5 (B) RED CONTROL (the code moved): a reader comparing EFOLDER no longer finds it', efor);
    const MODE_WORDS = 'its folder could not be set to mode 0700 (EPERM)';   // the thread's own closed sentence (store-writer-worker.js folderMode)
    const efm = await codeRun(SW, 'code-efoldermode', coded('EFOLDERMODE', MODE_WORDS));
    ok(efm.code === 'EFOLDERMODE' && SPEC_REFUSED.has(efm.code) && efm.detail === MODE_WORDS, `F5 (B) a refused folder mode: its code «${efm.code}» byte-equal (jobs' SPEC_REFUSED set), its detail the thread's own sentence`, efm);
    const SWn = writerCopy('code-name-first', [["code: err ? codeOf(err) : null, ...forPersonOf(err)", "code: err ? String(err.name || err.code) : null, ...forPersonOf(err)"]]);
    const efmr = SWn ? await codeRun(SWn, 'code-efoldermode-r', coded('EFOLDERMODE', MODE_WORDS)) : null;
    ok(gateOf(efmr) && !SPEC_REFUSED.has(efmr.code), 'F5 (B) RED CONTROL (the name read before the code): a refused folder mode is no longer in jobs\' refused set — its start would wait instead of being refused by name', efmr);
    // «absent»: a removal of a file that is not there (mounts.js goneOf, jobs' lock and spec reads compare it)
    const absentRun = async (SWm, tag) => {
      const dir = path.join(T, tag); fs.mkdirSync(dir); const w = SWm.create({ log: quiet, workerPath: REAL_WORKER });
      try { return await Promise.race([w.removeAfter(path.join(dir, 'never.lock')), sleep(4000).then(() => ({ timeout: true }))]); } finally { try { w.stop(); } catch { } }
    };
    const ab = await absentRun(SW, 'absent-b');
    ok(ab && ab.removed === false && ab.why === 'absent', `F5 (B) a removal of a file not there answers «${ab && ab.why}», byte-equal`, ab);
    const SWa = writerCopy('absent-r', [["const REMOVAL_WORDS = { ENOENT: 'absent',", "const REMOVAL_WORDS = { ENOENT: 'gone',"]]);
    const abr = SWa ? await absentRun(SWa, 'absent-r') : null;
    ok(gateOf(abr) && abr.why !== 'absent', 'F5 (B) RED CONTROL (the word moved): a removal of a file not there is no longer «absent» to its readers', abr);
    // conversation-deliver.js's pattern on a flush's left reason (/still held by the storage|^the bound was spent$/): a write held past the bound
    const PATTERN = /still held by the storage|^the bound was spent$/;
    const heldWhy = async (SWm, tag) => {
      const dir = path.join(T, tag); fs.mkdirSync(dir); const store = path.join(dir, 'made.json'), st = standIn(dir, 'hold', 'hold-write');
      const w = SWm.create({ log: quiet, workerPath: st.path, graceMs: 600 });
      try {
        w.dirty(store, { name: tag, produce: () => '{}', debounceMs: 0 });
        const fl = w.flushSync([store]), left = ((fl && fl.left) || []).find((x) => x.file === store) || {};
        return { why: left.why || null, matches: PATTERN.test(String(left.why || '')) };
      } finally { st.release(); try { w.stop(); } catch { } }
    };
    const hw = await heldWhy(SW, 'held-why');
    ok(hw.matches, `F5 (B) a write held past a flush's bound: its left reason «${hw.why}» still matches the pattern conversation-deliver reads (the stash said in flight)`, hw);
    const SWh = writerCopy('held-why-r', [["why: `its write was still held by the storage at the bound (${((now() - (l.inflight ? l.inflight.startedAt : t0)) / 1000).toFixed(1)} s)`", "why: `its write was held at the bound (${((now() - (l.inflight ? l.inflight.startedAt : t0)) / 1000).toFixed(1)} s)`"]]);
    const hwr = SWh ? await heldWhy(SWh, 'held-why-r') : null;
    ok(gateOf(hwr) && !hwr.matches, 'F5 (B) RED CONTROL (the reason reworded): conversation-deliver\'s pattern no longer reads the held write — the stash said failed instead of in flight', hwr);
    // 主开发 r14809 (2) / (11): A FAILED WRITE NEVER HAS A NULL CODE — the thread's plain record ({ code: null, message }, no name) where its
    // storage threw an error with no code: the not-durable code is codeOf's closed word, the message on forPerson alone. RED: 96eacbdb4's
    // line (code, else name, else null) — the code null, and a door that reads the code drops the reason whole
    const plainRun = async (SWm, tag) => {
      const dir = path.join(T, tag); fs.mkdirSync(dir); const store = path.join(dir, 'made.json'), st = standIn(dir, 'plain', 'fail-plain'), said = [];
      const w = SWm.create({ log: { warn: (l) => said.push(String(l)) }, workerPath: st.path });
      try {
        w.dirty(store, { name: tag, produce: () => '{}', debounceMs: 0, urgent: true });
        const landed = await w.durable(store, { timeoutMs: 3000 });
        const nd = w.whyNotDurable(store) || {};
        return { landed, code: nd.code === undefined ? 'undefined' : nd.code, forPerson: nd.forPerson || '', said: said.join('\n') };
      } finally { try { w.stop(); } catch { } }
    };
    const pl = await plainRun(SW, 'plain-code');
    ok(pl.landed === false && pl.code === 'an error' && pl.forPerson === PLAIN_FAIL && !pl.said.includes(PLAIN_FAIL), `F5 (2) the thread's plain record with NO code: the not-durable code «${pl.code}» (a closed word, never null), the message on forPerson alone and in no said line`, pl);
    const SWp = writerCopy('plain-code-r', [["code: err ? codeOf(err) : null, ...forPersonOf(err)", "code: (err && (err.code || err.name)) || null, ...forPersonOf(err)"]]);
    const plr = SWp ? await plainRun(SWp, 'plain-code-r') : null;
    ok(gateOf(plr) && plr.code === null, 'F5 (2) RED CONTROL (96eacbdb4\'s line: the code, else the name, else null): the plain record\'s code is null — a door that reads the code says nothing of the failure', plr);
  }
  {
    // 主开发 r15881 (8): WHY A REMOVAL FAILED IS A CODE, ELSE THE ERROR's NAME — never its message (it may hold a path, and the answer reaches a journal line)
    const dir = path.join(T, 'codeless'); fs.mkdirSync(dir); const file = path.join(dir, 'a-made-up-name.json'); fs.writeFileSync(file, 'x');
    const whyOf = async (mod, name) => { const w = mod.create({ log: quiet, workerPath: standIn(dir, name, 'codeless').path }); try { return await Promise.race([w.removeAfter(file), sleep(4000).then(() => 'timeout')]); } finally { try { w.stop(); } catch { } } };
    const c = await whyOf(SW, 'named'), SWm = writerCopy('says-message', [["REMOVAL_WORDS[err.code] || codeOf(err) }", "REMOVAL_WORDS[err.code] || String(err.code || err.message || 'an error').slice(0, 80) }"]]), cr = SWm ? await whyOf(SWm, 'message') : null;   // stale-pins: kept — the red's own text
    ok(c.removed === false && c.why === 'RangeError', `A REMOVAL THAT FAILED WITH NO CODE says the error's name alone («${c.why}»)`, c);
    ok(gateOf(cr) && String(cr.why).includes('a-made-up-name'), 'RED CONTROL (its message): the file\'s own name is in the answer', cr);
  }

  console.log('F6 a pipe where an append store\'s file is due: refused at once, never waited on and never written to');
  if (process.platform === 'win32') console.log('  – SKIPPED BY NAME: Windows has no mkfifo');
  else {
    const { execFileSync, spawn } = await import('node:child_process'), DA = path.join(REPO, 'src/device-audit.js'), O = fs.constants;
    const appendTo = (WKm, name, held) => {   // `held`: somebody reads the pipe, so an open of any kind answers
      const f = path.join(T, name); execFileSync('mkfifo', [f]);
      const reader = held ? fs.openSync(f, O.O_RDONLY | O.O_NONBLOCK) : null, got = Buffer.alloc(16);
      let code = 'written', n = 0;
      try { WKm.writeJob({ ev: 'write', id: 5, file: f, append: true, parts: [Buffer.from('a line\n')], flushed: false }, fs); } catch (e) { code = (e && e.code) || 'threw'; }
      if (reader !== null) { try { n = fs.readSync(reader, got, 0, 16, null); } catch (e) { n = 0; } fs.closeSync(reader); }
      return { code, n };
    };
    const alone = appendTo(WK, 'pipe-alone', false), read = appendTo(WK, 'pipe-read', true);
    ok(alone.code === 'ENXIO' && read.code === 'ENOTFILE' && read.n === 0, `F6 nobody reads the pipe: refused at the open (${alone.code}); somebody does: refused by name (${read.code}), nothing written into it`, { alone, read });
    const anyKind = copyOf('src/store-writer-worker.js', 'any-kind', [['      if (!at.isFile()) throw Object.assign(', '      if (false) throw Object.assign(']]);
    const redRead = anyKind ? appendTo(require(anyKind), 'pipe-read-r', true) : null;
    ok(gateOf(redRead) && redRead.code === 'written' && redRead.n === 7, 'F6 RED CONTROL (what stands there is not looked at): the line is gone into the pipe, and told as written', redRead);
    // …and THE LOOK AT THE FILE'S END after that refusal, in a stop's own turn: a journal whose append failed reads the end before it writes again. In a child, so that a look that waits for ever is ended here
    const lookAt = async (da, name, forMs) => {
      const f = path.join(T, name), kid = path.join(T, `${name}.cjs`), begun = path.join(T, `${name}.begun`); execFileSync('mkfifo', [f]);
      fs.writeFileSync(kid, `const D = require(${J(da)}), fs = require('fs'); let o = null; const said = [];
const jr = D.journal({ file: ${J(f)}, word: 'a pipe', ask: (x) => { o = x; }, durable: async () => true, log: (m) => said.push(m) });
jr.append('a line\\n'); o.produce(); o.onWritten(false, Object.assign(new Error('refused'), { code: 'ENXIO' }));
fs.writeFileSync(${J(begun)}, '1'); o.produce({ sync: true });
fs.writeSync(1, JSON.stringify({ left: jr.pending().length, said: said.some((m) => /ENOTFILE/.test(m)) })); process.exit(0);`);
      const p = spawn(process.execPath, [kid], { stdio: ['ignore', 'pipe', 'ignore'] }); let out = '';
      let over = false; p.stdout.on('data', (d) => { out += d; }); const closed = new Promise((r) => { p.on('close', () => { over = true; r(true); }); });
      await until(() => over || fs.existsSync(begun), 30000); const at = fs.existsSync(begun), ended = await Promise.race([closed, sleep(forMs).then(() => false)]);
      if (!ended) { p.kill('SIGKILL'); await closed; }
      return { at, ended, ...(out ? JSON.parse(out) : {}) };
    };
    const look = await lookAt(DA, 'look', 30000);
    ok(look.at && look.ended && look.left === 1 && look.said === true, 'F6 at a stop the journal reads what stands at its path: a pipe is said as not a file, and the line stays owed', look);
    const waits = copyOf('src/device-audit.js', 'waits', [['const TAIL = fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK || 0);', 'const TAIL = fs.constants.O_RDONLY;']]);
    const lookR = waits ? await lookAt(waits, 'look-r', 300) : null;
    ok(gateOf(lookR) && lookR.at && !lookR.ended, 'F6 RED CONTROL (an open that waits): the look began and never came back — the stop would not end', lookR);
  }
  // ════════ F7 the slow-storage suites' witness: an open to write by any flag ════════
  {
    const { spawnSync } = await import('node:child_process'), WITNESS = 'scripts/fixtures/store-slow-preload.cjs';
    /** which calls the witness names of each file, by the file's name: four opened to write, written and closed, two opened to read */
    const seenBy = (preload, tag) => {
      const dir = path.join(T, tag); fs.mkdirSync(dir); const kid = path.join(dir, 'kid.cjs');
      for (const f of ['plus', 'read-word', 'read-number']) fs.writeFileSync(path.join(dir, f), 'stood\n');
      fs.writeFileSync(kid, `const fs = require('fs'), path = require('path'), C = fs.constants, at = (f) => path.join(${J(dir)}, f);
for (const [f, flags] of [['number', C.O_WRONLY | C.O_CREAT | C.O_EXCL | (C.O_NOFOLLOW || 0)], ['number-plus', C.O_RDWR | C.O_CREAT], ['plus', 'r+'], ['word', 'w']]) { const fd = fs.openSync(at(f), flags, 0o600); fs.writeSync(fd, 'x'); fs.closeSync(fd); }
for (const [f, flags] of [['read-word', 'r'], ['read-number', C.O_RDONLY | (C.O_NOFOLLOW || 0)]]) fs.closeSync(fs.openSync(at(f), flags));
process.exit(0);   // the witness's own beat would hold the child open; its last word is written at the exit`);
      const r = spawnSync(process.execPath, ['-r', preload, kid], { encoding: 'utf8', timeout: 30000, env: { ...process.env, STORE_SLOW_OUT: dir, STORE_SLOW_TAG: 'kid', STORE_SLOW_TREE: dir } });
      const f = fs.readdirSync(dir).find((n) => /^slow-kid-\d+\.json$/.test(n)), by = {};
      for (const s of (f ? JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).sites : [])) for (const [file, n] of Object.entries(s.files || {})) { const at = file.split(/[\\/]/).pop(); (by[at] = by[at] || {})[s.fn] = n; }
      return { rc: r.status, by, err: String(r.stderr || '').slice(-300) };
    };
    const whole = (x) => !!x && x.openSync === 1 && x.writeSync === 1 && x.closeSync === 1, WRITTEN = ['number', 'number-plus', 'plus', 'word'];
    const now = seenBy(path.join(REPO, WITNESS), 'witness');
    ok(now.rc === 0 && WRITTEN.every((f) => whole(now.by[f])), 'F7 the slow-storage witness names the open, the write and the close of a file opened to write by a number, by «r+» and by a word', now);
    ok(now.rc === 0 && !now.by['read-word'] && !now.by['read-number'], 'F7 a file opened to read is not named, by a word or by a number', now.by);
    const old = copyOf(WITNESS, 'words-alone', [["(typeof flags === 'number' ? (flags & WRITE_BITS) !== 0 : typeof flags === 'string' && /[wa+]/.test(flags))", "(typeof flags === 'string' && /[wa]/.test(flags))"]]);
    const red = old ? seenBy(old, 'witness-r') : null;
    ok(gateOf(red) && red.rc === 0 && whole(red.by.word) && !['number', 'number-plus', 'plus'].some((f) => red.by[f]), 'F7 RED CONTROL (words with w or a alone): three of the four files are written and none of their calls is named', red);
  }
} finally { try { fs.rmSync(T, { recursive: true, force: true }); } catch { } }

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
