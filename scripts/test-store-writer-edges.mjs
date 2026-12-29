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
//   F4 the exit's words are true — «still held by the storage» only of a job its thread began; a thread that never began it says so, set aside or not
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
//   F8 (B-574d U2b) a file another program writes too (`look`): what it wrote since is handed to the store before the store hears of its
//      landing, and the store's text is renamed over it all the same; torn bytes are kept beside it once; a file that cannot be read, or torn
//      bytes with no place for a copy: nothing is renamed — on the whole, the piece and the main-thread road (RED: a rename with no look)
//   F9 (主开发 r18853) A HANG IS NO PACE: a file whose write hung for 38 minutes lands its newest state thirty seconds after that write,
//      not 38 minutes after it — the real writer by a clock of the leg's own, no wait of it slept (RED: the write's time counted whole)
//   F10 (主开发 r18853) WHAT THE DRIVE HAS NOT TAKEN: after a write has been out for a minute the writer says how many files hold changes that are
//      not on disk and since when, those behind it counted, to its listener and in the journal; it is over when the last of them landed, not
//      at the first (RED); a file whose writes fail for a minute is one, a file whose store could not make its bytes is none; the listener hears it when
//      «no answer» becomes «refused», with the storage's code, which no door's bound takes away; a removal that hangs begins it too; not counted is what
//      nobody loses by, nor a write that has ended while this loop stood still (RED each)
//   F11 (主开发 r18896) A DOOR ASKS BEFORE IT WOULD WAIT: longestOutMs() says for how long the longest write out has had no answer, at once: on
//      the queue of the whole writes, on the answer queue, and set aside (RED: one queue asked; what is set aside not asked)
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
 *  hung-write (the FIRST whole write held so, and its answer says it took HANG_MS longer: a drive that was away) ·
 *  fail-plain (its storage throws an error with no code at a temp's open: the worker's plain record { code: null, message }) —
 *  a hold waits for the leg's RELEASE file, bounded 5 s */
// fail-plain's storage throws an error with NO code (a message naming a made-up path): the thread hands back a plain record ({ code: null })
const PLAIN_FAIL = ['', 'made', 'up', 'data', 'a plain failure with no code'].join('/');
const HANG_MS = 38 * 60 * 1000;
const standIn = (dir, name, mode) => {
  const f = path.join(dir, name + '.cjs'), starts = path.join(dir, name + '.starts'), seen = path.join(dir, name + '.seen'), begun = path.join(dir, name + '.begun'), rel = path.join(dir, name + '.release'), died = path.join(dir, name + '.died');
  fs.writeFileSync(f, `'use strict';
const { parentPort, workerData } = require('worker_threads'); const fs = require('fs');
const W = require(${J(REAL_WORKER)}); const S = new Int32Array(workerData.sab), Z = new Int32Array(new SharedArrayBuffer(4));
fs.appendFileSync(${J(starts)}, 's\\n');
const mode = ${J(mode)}; let hungId = 0;
const waitRelease = () => { const t0 = Date.now(); while (!fs.existsSync(${J(rel)}) && Date.now() - t0 < 5000) Atomics.wait(Z, 0, 0, 10); };
const port = { on: (ev, fn) => (ev !== 'message' ? parentPort.on(ev, fn) : parentPort.on('message', (m) => {
  const rem = !!(m && m.ev === 'unlink' && m.removal);
  if (rem) fs.appendFileSync(${J(seen)}, 'r\\n');
  if (rem && mode === 'die-every') process.exit(7);
  if (rem && mode === 'hold-not-begun') waitRelease();
  if (m && m.ev === 'write' && mode === 'die-first-write' && !fs.existsSync(${J(died)})) { fs.writeFileSync(${J(died)}, '1'); process.exit(7); }
  if (m && m.ev === 'write' && mode === 'hold-write') { fs.writeFileSync(${J(begun)}, '1'); waitRelease(); }
  if (m && m.ev === 'write' && mode === 'hung-write' && !hungId) { hungId = m.id; fs.writeFileSync(${J(begun)}, '1'); waitRelease(); }
  fn(m);
  if (rem && mode === 'die-after-unlink' && !fs.existsSync(${J(died)})) { fs.writeFileSync(${J(died)}, '1'); process.exit(7); }
})), postMessage: (x) => { if (mode === 'die-after-unlink' && x && x.ev === 'unlinked' && !fs.existsSync(${J(died)})) return; parentPort.postMessage(x && x.ev === 'written' && x.id === hungId ? { ...x, ms: x.ms + ${HANG_MS} } : x); } };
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
    const heldRun = async (SWm, tag, mode, { owed = false } = {}) => {   // owed: a store waits behind it, so the stop sets the removal aside (its clock ten times the wall's)
      const dir = path.join(T, tag); fs.mkdirSync(dir); const lock = path.join(dir, 'jobs.lock'); fs.writeFileSync(lock, 'pid');
      const st = standIn(dir, 'hold', mode); const w = SWm.create({ log: quiet, workerPath: st.path, graceMs: 600, ...(owed ? { now: () => performance.now() * 10 } : {}) }); const ans = [], file = path.join(dir, 'owed.json');
      try {
        w.removeAfter(lock, { answer: (r) => ans.push(r) });
        const at = await until(mode === 'hold-begun' ? st.begun : () => st.seen() > 0, 4000);   // the fact: the thread holds the job (begun, or not yet)
        if (owed) { w.beginExit(); w.dirty(file, { name: 'f4.owed', produce: () => 'o', debounceMs: 0 }); }
        w.exitFlush();
        return { at, why: ans.map((a) => a.why), removed: ans.map((a) => a.removed), ...(owed ? { file: fs.existsSync(file) } : {}) };
      } finally { st.release(); try { w.stop(); } catch { } }
    };
    const b1 = await heldRun(SW, 'held-begun', 'hold-begun');
    ok(b1.at && b1.why.length === 1 && b1.why[0] === 'its removal was still held by the storage at the exit' && b1.removed[0] === false, `F4 a job its thread BEGAN and the storage holds past the exit's bound: «${b1.why.join('')}»`, b1);
    const b2 = await heldRun(SW, 'held-not-begun', 'hold-not-begun');
    ok(b2.at && b2.why.length === 1 && b2.why[0] === "its thread had not begun it by the exit's bound" && b2.removed[0] === false, `F4 a job its thread had NOT begun by the bound says so: «${b2.why.join('')}»`, b2);
    const SWw = writerCopy('words-old', [["S && f && f.removal === r && Atomics.load(S, 0) === f.id ? 'its removal was still held by the storage at the exit' : \"its thread had not begun it by the exit's bound\"", "'its removal was still held by the storage at the exit'"]]);
    const b2r = SWw ? await heldRun(SWw, 'held-r', 'hold-not-begun') : null;
    ok(gateOf(b2r) && b2r.why[0] === 'its removal was still held by the storage at the exit', 'F4 RED CONTROL (one word for both): a job the thread never began was said «still held by the storage»', b2r);
    const b3 = await heldRun(SW, 'held-aside', 'hold-not-begun', { owed: true }), b3r = SWw ? await heldRun(SWw, 'held-aside-r', 'hold-not-begun', { owed: true }) : null;
    ok(b3.at && b3.file && J(b3.why) === J(["its thread had not begun it by the exit's bound"]), 'F4 …and so does one that the stop set aside, for a file owed behind it: the file is written, the word is as true', b3);
    ok(gateOf(b3r) && b3r.file && b3r.why[0] === 'its removal was still held by the storage at the exit', 'F4 RED CONTROL (one word for both, aside)', b3r);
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

  // ════════ F8 a file another program writes too: looked at just before the rename ════════
  {
    const dir = path.join(T, 'f8'); fs.mkdirSync(dir);
    const buf = (s) => { const b = Buffer.from(s); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
    const copies = (f) => fs.readdirSync(dir).filter((n) => n.startsWith(path.basename(f) + '.corrupt-'));
    /** one job of the thread's own functions over `stands` (null: no file) → what it answered and what the file holds then */
    const job = (name, stands, was, { W = WK, pieces = false, io = fs } = {}) => {
      const file = path.join(dir, name + '.json'); if (stands != null) fs.writeFileSync(file, stands);
      const m = { id: 1, file, tmp: file + '.tmp-t-w', parts: [buf('{"ours":2}')], look: { was, aside: '.corrupt-' }, first: true, last: true }; let found = null, err = null;
      if (pieces) { const r = W.pieceJob(m, null, io); err = r.done.err; found = r.done.found; } else try { const r = W.writeJob(m, io); found = (r && r.found) || null; } catch (e) { err = e; }
      let holds = null; try { holds = fs.readFileSync(file, 'utf8'); } catch { }
      return { found: found && found.torn ? { torn: typeof found.torn, fresh: found.fresh } : found, err: err ? [err.code, err.look || null] : null, holds, copies: copies(file).length };
    };
    const ours = '{"ours":2}', theirs = '{"theirs":1}', torn = '{"theirs":';
    const eio = { ...fs, readFileSync: (f, ...a) => { if (String(f).endsWith('.json')) throw Object.assign(new Error('a stand-in read'), { code: 'EIO' }); return fs.readFileSync(f, ...a); } };
    const noPlace = { ...fs, writeFileSync: (f, ...a) => { if (String(f).includes('.corrupt-')) throw Object.assign(new Error('a stand-in write'), { code: 'EROFS' }); return fs.writeFileSync(f, ...a); } };
    for (const [road, o] of [['whole', {}], ['pieces', { pieces: true }]]) {
      const n = (x) => `${road}-${x}`;
      const r = { same: job(n('same'), '{"was":0}', '{"was":0}', o), none: job(n('none'), null, null, o), gone: job(n('gone'), null, '{"was":0}', o), other: job(n('other'), theirs, '{"was":0}', o), torn: job(n('torn'), torn, '{"was":0}', o) };
      ok(J([r.same, r.none, r.gone]) === J(Array(3).fill({ found: null, err: null, holds: ours, copies: 0 })), `F8 ${road}: the text its store knew, or no file: it lands and nothing is handed back`, r);
      ok(J(r.other) === J({ found: { text: theirs }, err: null, holds: ours, copies: 0 }), `F8 ${road}: another program's text is handed back whole, and the store's lands over it`, r.other);
      ok(J(r.torn) === J({ found: { torn: 'string', fresh: true }, err: null, holds: ours, copies: 1 }), `F8 ${road}: torn bytes are kept beside the file, then the store's text lands`, r.torn);
      const again = job(n('torn'), torn, ours, o); ok(J(again) === J({ found: { torn: 'string', fresh: false }, err: null, holds: ours, copies: 1 }), `F8 ${road}: the same torn bytes met again: still one copy`, again);
      const no = [job(n('eio'), theirs, '{"was":0}', { ...o, io: eio }), job(n('unkept'), torn, '{"was":0}', { ...o, io: noPlace })];
      ok(J(no) === J([{ found: null, err: ['EIO', 'unread'], holds: theirs, copies: 0 }, { found: null, err: ['ETORNUNKEPT', 'torn'], holds: torn, copies: 0 }]), `F8 ${road}: a file that cannot be read, torn bytes with no place for a copy: nothing is renamed, said by its code`, no);
    }
    const blind = copyOf('src/store-writer-worker.js', 'no-look', [['  if (!m.look) return null;\n', '  return null;\n']]);
    const red = blind ? job('red', theirs, '{"was":0}', { W: require(blind) }) : null;
    ok(gateOf(red) && red.found === null && red.holds === ours, 'F8 RED CONTROL (a rename with no look): what the other program wrote is gone, and nobody hears of it', red);
    // the store itself, over the real thread and with no thread: what was there reaches it BEFORE its landing does, `was` is taken with the bytes, and what it learnt rides its next write
    const store = async (tag, opts) => {
      const file = path.join(dir, tag + '.json'), said = []; fs.writeFileSync(file, '{"n":0}');
      let disk = '{"n":0}', text = '{"n":1}'; const w = SW.create({ log: quiet, ...opts });
      const ask = () => w.dirty(file, { name: 'f8.write', debounceMs: 0, urgent: true, produce: () => { said.push('made ' + text); sent = text; return text; }, onWritten: (good, e) => { if (good) disk = sent; said.push(good ? 'landed' : `failed ${e.code} ${e.look}`); },
        look: { was: () => disk, aside: '.corrupt-', found: (f) => { said.push('found ' + (f.text || 'torn')); if (f.text) { text = '{"n":1,"and":"theirs"}'; ask(); } } } });
      let sent = null; fs.writeFileSync(file, '{"theirs":1}'); ask();
      const over = await until(() => said.filter((x) => x === 'landed').length === 2 && !w.pending(file), 10000), holds = fs.readFileSync(file, 'utf8'); w.stop();
      return { over, said, holds };
    };
    const want = J({ over: true, said: ['made {"n":1}', 'found {"theirs":1}', 'landed', 'made {"n":1,"and":"theirs"}', 'landed'], holds: '{"n":1,"and":"theirs"}' });
    const viaThread = await store('thread', {}), viaMain = await store('main', { workerPath: path.join(T, 'no-such-thread.js'), restartsMax: 0 });
    ok(J(viaThread) === want, 'F8 over the real thread: the store hears of the other text before its landing, and what it merged is its next write', viaThread);
    const mine = { ...viaMain, said: viaMain.said.slice(viaMain.said[1] === 'failed EDROPPED undefined' ? 2 : 0) };   // (the thread that never started: its job is said dropped, and made again)
    ok(J(mine) === want, 'F8 with no thread (written here): the same', viaMain);
  }
  console.log('F9 a hang is no pace: a file whose write hung lands its newest state thirty seconds after that write, not as long again');
  {
    const P = require(path.join(REPO, 'src/store-pace.js')), WHOLE = '(Number.isFinite(writeMs) ? Math.max(0, writeMs) : 0);';   // the release's line: the time as it was
    // the pure arithmetic: as it was up to thirty seconds, the ceiling from there on
    const says = (M) => [1200, 30000, HANG_MS].map((lastMs) => [M.dueAt({ dirtySince: 0, lastEndAt: 1000, bytes: 4096, debounceMs: 100, lastMs }), M.maxAgeMs(4096, lastMs), M.overdueAt({ dirtySince: 0, due: 0, bytes: 4096, lastMs })]);
    ok(J(says(P)) === J([[2200, 1700, 1700], [31000, 30500, 30500], [31000, 30500, 30500]]), 'F9 when it is due, its max age and when it is overdue take ONE reading of the last write\'s time: whole up to thirty seconds, never more', says(P));
    // the scene: the write of «one» hangs, the file changes behind it («two»), the write lands; then the leg's clock walks. `poke` = an act on another
    // file: once it is on disk, and one turn of the timers later (the writer's own tick was armed before it), the writer has chosen its next
    // write by that clock: a due file is then in flight or landed
    const scene = async (SWm, tag) => {
      const dir = path.join(T, 'hang-' + tag); fs.mkdirSync(dir); const st = standIn(dir, 'hung', 'hung-write'), file = path.join(dir, 'hung.json'), other = path.join(dir, 'other.json');
      let clock = 1000, text = 'one', n = 0; const w = SWm.create({ log: quiet, workerPath: st.path, now: () => clock }), row = () => w.stats().find((s) => s.file === file);
      const poke = async () => { const t = `p${++n}`; w.dirty(other, { name: 'f9.other', produce: () => t, debounceMs: 0, urgent: true }); return await w.durable(other, { timeoutMs: 5000 }) && fs.readFileSync(other, 'utf8') === t; };
      const change = (t) => { text = t; w.dirty(file, { name: 'f9.hung', produce: () => text, debounceMs: 0 }); };
      const at = async (ms) => { clock = back + ms; const poked = await poke(); await sleep(0); const r = row(), asked = r.inflight || !r.dirty; if (asked) await until(() => !w.pending(file), 5000); return { poked, asked, holds: fs.readFileSync(file, 'utf8') }; };
      let back = 0;
      try {
        change('one'); const begun = await until(() => st.begun(), 5000);
        change('two'); clock += HANG_MS; back = clock; st.release();
        const landed = await until(() => row().writes === 1, 5000), own = row().lastMs, gapMs = row().gapMs, early = await at(29999), thirty = await at(30000);
        clock = back + own - 5; await poke();   // up to its moment first: the writer's timer is a real one, and a clock that jumps over it would leave it asleep
        return { begun, landed, lastMs: own >= HANG_MS, gapMs, early, thirty, whole: await at(own + 5) };
      } finally { try { w.stop(); } catch { } }
    };
    const is = (asked, holds) => ({ poked: true, asked, holds }), g = await scene(SW, 'now');
    ok(J(g) === J({ begun: true, landed: true, lastMs: true, gapMs: 30000, early: is(false, 'one'), thirty: is(true, 'two'), whole: is(true, 'two') }), 'F9 a file whose write hung for 38 minutes: its newest state is written thirty seconds after that write landed, and not before', g);
    const pc = copyOf('src/store-pace.js', 'whole', [['(Number.isFinite(writeMs) ? Math.min(ceilMs, Math.max(0, writeMs)) : 0);', WHOLE]]);
    const RW = pc ? writerCopy('whole', [["const P = require('./store-pace.js');", `const P = require(${J(pc)});`]]) : null, r = RW ? await scene(RW, 'red') : null;
    ok(gateOf(r) && J(r) === J({ begun: true, landed: true, lastMs: true, gapMs: r.gapMs, early: is(false, 'one'), thirty: is(false, 'one'), whole: is(true, 'two') }) && r.gapMs >= HANG_MS, 'F9 RED CONTROL (the write\'s time counted whole, the release\'s line): thirty seconds after its landing nothing is asked, the file waits as long again as its write hung', r);
    ok(gateOf(pc) && J(says(require(pc))) === J([[2200, 1700, 1700], [31000, 30500, 30500], [1000 + HANG_MS, 500 + HANG_MS, 500 + HANG_MS]]), 'F9 RED CONTROL: the same three, the hang counted whole', pc ? says(require(pc)) : null);
  }
  console.log('F10 what the drive has not taken: how many files, since when, until the last of them landed');
  {
    const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')), WALL = 5e9;
    // the leg's own clock stands still but where the leg moves it; the writer looks every 5 ms of the wall and calls 5 ms of the clock «a minute»
    const rig = (SWm, tag) => {
      const dir = path.join(T, 'taken-' + tag), S = STAND.make(path.join(dir, 'ctl')), said = [], heard = [], c = { t: 1000 }, at = (n) => path.join(dir, n), read = (n) => { try { return fs.readFileSync(at(n), 'utf8'); } catch { return null; } };
      const w = SWm.create({ log: { warn: (l) => said.push(String(l)) }, workerPath: S.path, now: () => c.t, wall: () => WALL + c.t, takenMs: { after: 5, every: 5 } });
      w.onNotTaken((f) => heard.push(f ? { files: f.files, since: f.sinceMs - WALL, why: f.why + (f.code ? ' ' + f.code : '') } : { over: true, b: read('b.json'), c: read('c.json') }));
      const put = (n, text, o = {}) => w.dirty(at(n), { name: n.replace('.json', '.write').replace('.txt', '.append'), produce: () => (o.append ? { append: text } : text), debounceMs: 0, ...o });
      return { S, w, said: () => said.filter((l) => /the storage/.test(l) && !/reach the disk/.test(l)), heard, c, put, read };
    };
    const away = async (SWm, tag, last = 5000) => {   // last: the wait for the true end (a red says its end too early: short)
      const { S, w, said, heard, c, put, read } = rig(SWm, tag);
      try {
        for (const n of ['a.json', 'b.json', 'log.txt']) S.holdUntil(n);
        put('a.json', 'a'); put('log.txt', 'l\n', { append: true }); await until(() => S.applied('a.json').length && S.applied('log.txt').length, 5000);
        put('b.json', 'b'); put('c.json', 'c'); put('told.json', 't', { answers: true }); await until(() => read('told.json') === 't' && !w.pending(path.join(path.dirname(S.path), '..', 'told.json')), 5000);
        const before = w.notTaken(); c.t += 60;   // «an hour» of them: only now is any of it old
        await until(() => heard.length >= 1, 5000); const now = w.notTaken();
        S.unhold('a.json'); S.unhold('log.txt'); await until(() => heard.length >= 2 && S.applied('b.json').length, 5000);   // the drive is back, the next write is out: young, by a clock that stands
        const mid = heard.slice(1).find((h) => h.over || h.files === 2) || await until(() => heard.some((h) => h.over || h.files === 2), 5000) && heard.find((h) => h.over || h.files === 2);
        S.unhold('b.json'); await until(() => heard.some((h) => h.over && h.c === 'c'), last);
        return { before, now: now && { files: now.files, since: now.sinceMs - WALL, why: now.why }, first: heard[0], mid, last: heard[heard.length - 1], after: w.notTaken(), said: said() };
      } finally { try { w.stop(); } catch { } }
    };
    const g = await away(SW, 'now'), SRC = 'src/store-writer.js';
    ok(g.before === null && J(g.first) === J({ files: 4, since: 1000, why: 'no answer' }) && J(g.now) === J(g.first), 'F10 two writes out for a minute, two files behind one of them: four files, since the first went out; a file that landed on its own lane is none', g);
    ok(J(g.mid) === J({ files: 2, since: 1000, why: 'no answer' }) && J(g.last) === J({ over: true, b: 'b', c: 'c' }) && g.after === null, 'F10 the drive back: the count falls, the time stands, and it is over only with the last of them on disk', g);
    ok(g.said.length === 2 && /^\[store-write\] 4 files hold changes the storage has not taken since \d\d:\d\d \(/.test(g.said[0]) && / and 1 more\)/.test(g.said[0]) && /takes changes again after 0 s — 4 files it had not taken are on disk$/.test(g.said[1]), 'F10 the journal says it twice: at its begin, at its end', g.said);
    const first = writerCopy('taken-first', [['      if (!n) {   // «again» only where something landed', '      if (!files.size) {']]), r = first ? await away(first, 'first', 300) : null;
    ok(gateOf(r) && !!r.mid && r.mid.over === true && r.mid.b === null, 'F10 RED CONTROL (over at the first landing): told «over» while two files still hold their changes', r);
    const alone = writerCopy('taken-alone', [['      for (const s of stores.values()) if (s.dirty && s.produce && laneGuess(s) === l) add(l.inflight.startedAt, [s.file]);\n', '']]), r2 = alone ? await away(alone, 'alone', 300) : null;
    ok(gateOf(r2) && J(r2.first) === J({ files: 2, since: 1000, why: 'no answer' }), 'F10 RED CONTROL (the files behind it not counted): two of the four', r2);
    // a drive that answers no: the same fact; a store that cannot make its bytes: none
    const { S, w, heard, c, put, read } = rig(SW, 'fails');
    try {
      S.failOn('bad.json', true); put('bad.json', 'x'); w.dirty(path.join(path.dirname(S.path), '..', 'unmade.json'), { name: 'unmade.write', produce: () => { throw new RangeError('no bytes'); }, debounceMs: 0 });
      await until(() => w.stats().every((s) => s.failures === 1), 5000); c.t += 60; await until(() => heard.length >= 1, 5000);
      const one = heard[0]; S.failOn('bad.json', false); c.t += 5000; put('poke.json', 'p'); await until(() => heard.some((h) => h.over), 5000);
      ok(J(one) === J({ files: 1, since: 1000, why: 'refused EIO' }) && heard[heard.length - 1].over === true && read('bad.json') === 'x', 'F10 a file whose writes failed for a minute is one of them until it lands; one whose store could not make its bytes is none; it is «refused», with the storage\'s own code', heard);
    } finally { try { w.stop(); } catch { } }
    // a write that failed once and then had nothing left to write is no failing file: long after, its next change is not «since then»
    const healed = async (SWm, tag, told = false) => {
      const { S, w, heard, c, read } = rig(SWm, tag), file = path.join(path.dirname(S.path), '..', 'healed.json'); let text = 'v';
      const ask = () => w.dirty(file, { name: 'healed.write', produce: () => text, debounceMs: 0, keyOf: true });
      try {
        w.landedRead(file, 'u'); S.failOn('healed.json', true); ask(); await until(() => w.stats().some((s) => s.failures === 1), 5000);
        S.failOn('healed.json', false); text = 'u'; ask(); w.flushSync([file]);   // back to what is on disk, at once (no wait for its retry, the clock still): nothing is written
        c.t += 5000; S.holdUntil('healed.json'); text = 'w'; ask(); await until(() => S.applied('healed.json').includes('hold'), 5000); await (told ? until(() => heard.length > 0, 3000) : sleep(40));   // some looks, the clock still: the write is young
        const during = heard.slice(); S.unhold('healed.json'); await until(() => read('healed.json') === 'w', 5000);
        return { during, wrote: read('healed.json') };
      } finally { try { w.stop(); } catch { } }
    };
    // a person's door asks for a file that is refused, and its own bound passes: that says why the DOOR has no landing, and takes no code away from the fact
    const door = async (SWm, tag) => {
      const { S, w, heard, c, put } = rig(SWm, tag), file = path.join(path.dirname(S.path), '..', 'bad.json');
      try { S.failOn('bad.json', true); put('bad.json', 'x'); await until(() => w.stats().every((s) => s.failures === 1), 5000); c.t += 60; await until(() => heard.length >= 1, 5000); const landed = await w.durable(file, { timeoutMs: 5 }), still = w.notTaken(); await sleep(30); return { landed, code: still.code || null, told: heard.length }; } finally { try { w.stop(); } catch { } }
    };
    const fromDoor = writerCopy('taken-door', [['...(no ? { code: no.failingCode } : {})', '...(no && no.notDurable && no.notDurable.code ? { code: no.notDurable.code } : {})']]), [dr, drr] = await Promise.all([door(SW, 'door'), fromDoor ? door(fromDoor, 'door-red') : null]);
    ok(J(dr) === J({ landed: false, code: 'EIO', told: 1 }), 'F10 a door whose own bound passes takes no code away, and nobody is told anew', dr);
    ok(gateOf(drr) && drr.code === null && drr.told === 2, 'F10 RED CONTROL (the code read where the door writes its own why): it is gone, and told as gone', drr);
    // a file whose folder was removed fails for as long as the hub lives: its code comes last, and stands only where it is every one's
    const gone = async (SWm, tag) => {
      const { S, w, heard, c, put } = rig(SWm, tag);
      try { put('no-folder/x.json', 'x', { name: 'x.write' }); await until(() => w.stats().every((s) => s.failures === 1), 5000); c.t += 60; await until(() => heard.length >= 1, 5000); S.holdUntil('a.json'); put('a.json', 'a'); await until(() => S.applied('a.json').length, 5000); c.t += 60; await until(() => heard.length >= 2, 5000); return heard.map((h) => `${h.files} ${h.why}`); } finally { S.unhold('a.json'); try { w.stop(); } catch { } }
    };
    const anyNo = writerCopy('taken-any-no', [[' || (bad.length === files.length ? bad[0] : null);', ' || bad[0];']]), [gn, gr] = await Promise.all([gone(SW, 'gone'), anyNo ? gone(anyNo, 'gone-red') : null]);
    ok(J(gn) === J(['1 refused ENOENT', '2 no answer']), 'F10 the folder of one was removed, and later the drive goes away: «refused ENOENT» alone, then «no answer» for both', gn);
    ok(gateOf(gr) && gr[1] === '2 refused ENOENT', 'F10 RED CONTROL (whichever no came first): the drive that is away is told as a folder that is gone', gr);
    // of one folder's files alone (row B-e5ba): a mailbox may be kept on another drive, and that drive's no is no word of the one that holds the data
    const folders = async (SWm, tag) => {
      const { S, w, heard, c, put } = rig(SWm, tag), dir = path.join(path.dirname(S.path), '..'), own = path.join(dir, 'data'), of = (x) => (x ? `${x.files} ${x.why} ${x.sinceMs - WALL}` : 'none');
      try {
        for (const d of ['data', 'mail']) fs.mkdirSync(path.join(dir, d), { recursive: true });
        S.failOn('cursor.json', true); put('mail/cursor.json', 'x'); await until(() => w.stats().every((s) => s.failures === 1), 5000); c.t += 60; await until(() => heard.length >= 1, 5000); const mail = `${of(w.notTaken())} / ${of(w.notTaken(own))}`;
        S.holdUntil('list.json'); put('data/list.json', 'y'); await until(() => S.applied('list.json').length, 5000); c.t += 60; await until(() => heard.some((h) => h.files === 2), 5000); return [mail, `${of(w.notTaken())} / ${of(w.notTaken(own))}`];
      } finally { try { w.stop(); } catch { } }
    };
    const every = writerCopy('taken-every', [['under === null ? () => true : (f) => f.startsWith(path.resolve(under) + path.sep)', '() => true']]), [fo, foRed] = await Promise.all([folders(SW, 'folders'), every ? folders(every, 'folders-red') : null]);
    ok(J(fo) === J(['1 refused 1000 / none', '2 refused 1000 / 1 no answer 1060']), 'F10 asked for one folder: a file elsewhere is none of it, and its own count, its own reason and its own time stand', fo);
    ok(gateOf(foRed) && foRed[0] === '1 refused 1000 / 1 refused 1000', 'F10 RED CONTROL (every file counted): another drive\'s no is told of this folder', foRed);
    // «no answer» becomes «refused»: the drive comes back, and it is full. The count and the time stand; who listens hears the reason, for that is what a person can cure
    const turns = async (SWm, tag, bound) => {
      const { S, w, heard, c, put } = rig(SWm, tag); w.onNotTaken(() => { throw new Error('a listener of this suite'); });
      try {
        S.holdUntil('turn.json'); put('turn.json', 'x'); await until(() => S.applied('turn.json').length, 5000); c.t += 60; await until(() => heard.length >= 1, 5000);
        S.failOn('turn.json', true); S.unhold('turn.json'); await until(() => heard.length >= 2, bound); return { heard: heard.slice(), now: w.notTaken().why };
      } finally { try { w.stop(); } catch { } }
    };
    const itself = writerCopy('taken-itself', [["      if (is !== toldTaken) { toldTaken = is; for", "      if (is !== was) { for"], ['    const begins = !untaken && files.size > 0;', '    const was = JSON.stringify(notTaken()), begins = !untaken && files.size > 0;']]);
    const [tn, tr] = await Promise.all([turns(SW, 'turns', 5000), itself ? turns(itself, 'turns-red', 300) : null]);
    ok(J(tn.heard) === J([{ files: 1, since: 1000, why: 'no answer' }, { files: 1, since: 1000, why: 'refused EIO' }]), 'F10 the drive answers at last, with a no: the listener hears «refused» and its code, the same file, the same time (and one that throws keeps nobody from hearing)', tn);
    ok(gateOf(tr) && tr.heard.length === 1 && tr.now === 'refused', 'F10 RED CONTROL (the look compares the fact with itself): it is «refused», and whoever listens goes on with «no answer»', tr);
    // a removal that hangs is a write nobody answers too, whatever comes behind it and whenever
    const removal = async (SWm, tag, bound) => {
      const { S, w, heard, c, put } = rig(SWm, tag), lock = path.join(path.dirname(S.path), '..', 'jobs.lock');
      try { fs.writeFileSync(lock, 'pid'); S.holdUntil('jobs.lock'); w.removeAfter(lock); await until(() => S.applied('jobs.lock').length, 5000); c.t += 60; await sleep(30); put('behind.json', 'b'); await until(() => heard.length >= 1, bound); return heard.slice(); } finally { S.unhold('jobs.lock'); try { w.stop(); } catch { } }
    };
    const unarmed = writerCopy('taken-unarmed', [['...(fm ? { folder: fm } : {}) }); watchTaken(); }', '...(fm ? { folder: fm } : {}) }); }']]), onceOnly = writerCopy('taken-once', [['      next = Math.min(next, takenMs.every);', '']]);
    const [rm, rm1, rm2] = await Promise.all([removal(SW, 'removal', 5000), unarmed ? removal(unarmed, 'removal-red', 300) : null, onceOnly ? removal(onceOnly, 'removal-red-2', 300) : null]);
    ok(J(rm) === J([{ files: 1, since: 1000, why: 'no answer' }]), 'F10 a removal hangs, and a file changes behind it a minute later: told, since the removal went out', rm);
    ok(gateOf(rm1) && rm1.length === 0 && gateOf(rm2) && rm2.length === 0, 'F10 RED CONTROL (a removal arms no look; the look is not taken again while nothing stands behind it): nobody is told', { rm1, rm2 });
    // what a person loses nothing by: a file whose bytes are not ready, one made again at the next start, one whose write has ended while this loop stood still, one its owner let go
    const nothing = async (SWm, tag) => {
      const { S, w, said, heard, c, put, read } = rig(SWm, tag), at = (n) => path.join(path.dirname(S.path), '..', n);
      try {
        S.holdUntil('stood.json'); put('stood.json', 's'); await until(() => S.applied('stood.json').length, 5000);
        await new Promise((r) => setImmediate(() => {   // this loop stands until the write is over. From here the loop's next turn begins with its timers, so the look comes before the answer
          const Z = new Int32Array(new SharedArrayBuffer(4)), t0 = Date.now(); c.t += 60; S.unhold('stood.json'); while (read('stood.json') !== 's' && Date.now() - t0 < 5000) Atomics.wait(Z, 0, 0, 5); Atomics.wait(Z, 0, 0, 100); r();
        }));
        await until(() => !w.pending(at('stood.json')), 5000); const stood = heard.length;
        w.dirty(at('unready.json'), { name: 'unready.write', produce: () => w.LATER, debounceMs: 0 }); await until(() => w.stats().some((s) => s.name === 'unready.write' && s.later), 5000);
        S.holdUntil('a.json'); put('a.json', 'a'); await until(() => S.applied('a.json').length, 5000); put('again.json', 'x', { rederived: true }); c.t += 60; await until(() => heard.length > stood, 5000);
        const one = heard[stood]; w.forget(at('a.json')); await until(() => heard.some((h) => h.over), 5000);
        return { stood, files: one && one.files, said: said() };
      } finally { S.unhold('a.json'); try { w.stop(); } catch { } }
    };
    const all = writerCopy('taken-all', [["const noneOwed = (s) => !s || s.forgotten || s.later || s.rederived || folderHeld(s);", "const noneOwed = (s) => !s || s.forgotten || folderHeld(s);"], ['const out = (c) => !!c.inflight && !jobEnded(c);', 'const out = (c) => !!c.inflight;']]), [no, na] = await Promise.all([nothing(SW, 'nothing'), all ? nothing(all, 'nothing-red') : null]);
    ok(no.stood === 0 && no.files === 1 && /nothing waits for the storage any more after 0 s — 1 file it had not taken is no longer asked of it \(gone, final, or its folder refused\)$/.test(no.said[no.said.length - 1]), 'F10 counted are the files a person would lose something of; and «takes changes again» is not said where nothing landed', no);
    ok(gateOf(na) && na.stood > 0, 'F10 RED CONTROL (each write that is out, each file that is owed): told of a write that had ended', na);
    const stale = writerCopy('taken-stale', [['    s.failingSince = null; s.failingCode = null;   // landed, or nothing to write: what is on disk is this\n', '']]), [h, hr] = await Promise.all([healed(SW, 'healed'), stale ? healed(stale, 'healed-red', true) : null]);
    ok(J(h) === J({ during: [], wrote: 'w' }), 'F10 a file that failed once and then had nothing to write is no failing file at its next change', h);
    ok(gateOf(hr) && hr.during.length > 0 && hr.during[0].since === 1000, 'F10 RED CONTROL (its failure remembered): its next change is told as not taken since that failure', hr);
  }
  console.log('F11 a door asks before it would wait: for how long has the longest write out had no answer');
  {
    const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
    const asks = async (SWm, tag) => {
      const dir = path.join(T, 'out-' + tag), S = STAND.make(path.join(dir, 'ctl')), c = { t: 1000, runs: 0 }, at = (n) => path.join(dir, n), w = SWm.create({ log: quiet, workerPath: S.path, now: () => c.t + (c.runs ? Date.now() - c.runs : 0), takenMs: null });   // its clock stands, but for the door's own wait (runs): a flush ends by its bound, not by the stand-in's minute
      const put = (n, o = {}) => w.dirty(at(n), { name: 'f11.' + n, produce: () => n, debounceMs: 0, ...o }), done = (n) => until(() => !w.pending(at(n)), 5000);
      const held = async (n, o) => { S.holdUntil(n); put(n, o); return until(() => S.applied(n).length, 5000); };
      try {
        put('other'); put('told', { answers: true }); await done('other'); await done('told');
        const out = { calm: w.longestOutMs() }; await held('whole'); c.t += 400; out.young = w.longestOutMs(); c.t += 600; out.old = w.longestOutMs();
        S.unhold('whole'); await done('whole'); out.back = w.longestOutMs();
        await held('told', { answers: true }); c.t += 1000; out.answer = w.longestOutMs();
        put('next', { answers: true }); c.runs = Date.now(); w.flushSync([at('next')], { budgetMs: 5000 }); c.runs = 0; out.next = w.pending(at('next')); out.aside = w.longestOutMs();   // another file's door meets it, a second old: it goes aside, the answer queue goes on
        S.unhold('told'); await done('told'); out.end = w.longestOutMs();
        fs.mkdirSync(at('far')); S.holdUntil('point'); put('far/point'); await until(() => S.applied('point').length, 5000); c.t += 1000; out.far = [w.longestOutMs(), w.longestOutMs(at('near')), w.longestOutMs(at('far')), w.longestOutMs(at('fa'))]; S.unhold('point'); await done('far/point');   // a file in a storage's own folder: no word of the data drive
        return out;
      } finally { try { w.stop(); } catch { } }
    };
    const want = { calm: 0, young: 400, old: 1000, back: 0, answer: 1000, next: false, aside: 1000, end: 0, far: [1000, 0, 1000, 0] }, g = await asks(SW, 'now');
    ok(J(g) === J(want), 'F11 a write that hangs is told by its age, on either queue and set aside; none is told once it landed; and, asked of one folder, what lies in another says nothing of it', g);
    const ALL = '...LANES.flatMap((l) => [l, ...(l.sidelined || [])]).filter((c) => c.S && c.inflight && Atomics', one = writerCopy('out-one-queue', [[ALL, '...[LW].flatMap((l) => [l, ...(l.sidelined || [])]).filter((c) => c.S && c.inflight && Atomics']]), noSide = writerCopy('out-no-aside', [[ALL, '...LANES.flatMap((l) => [l]).filter((c) => c.S && c.inflight && Atomics']]);
    const [r1, r2] = await Promise.all([one ? asks(one, 'one-queue') : null, noSide ? asks(noSide, 'no-aside') : null]);
    ok(gateOf(r1) && J(r1) === J({ ...want, answer: 0, aside: 0 }) && gateOf(r2) && J(r2) === J({ ...want, aside: 0 }), 'F11 RED CONTROL (the answer queue not asked; what is set aside not asked): a drive that hangs is taken for one that answers', { r1, r2 });
  }
} finally { try { fs.rmSync(T, { recursive: true, force: true }); } catch { } }

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
