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
//      lost and started again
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
 *  (held before the job reaches the worker's answer) — a hold waits for the leg's RELEASE file, bounded 5 s */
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
  fn(m);
  if (rem && mode === 'die-after-unlink' && !fs.existsSync(${J(died)})) { fs.writeFileSync(${J(died)}, '1'); process.exit(7); }
})), postMessage: (x) => { if (mode === 'die-after-unlink' && x && x.ev === 'unlinked' && !fs.existsSync(${J(died)})) return; parentPort.postMessage(x); } };
const fsx = mode === 'hold-begun' ? { ...fs, unlinkSync: (p) => { fs.writeFileSync(${J(begun)}, '1'); waitRelease(); return fs.unlinkSync(p); } } : fs;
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
      landed = await w.durable(store, { timeoutMs: 2000 }); try { lockAtLanding = JSON.parse(fs.readFileSync(store, 'utf8')).lockStood; } catch { lockAtLanding = null; }
    } finally { try { w.stop(); } catch { } }
    ok(res && res.removed === true && ans.length === 1 && landed === true && lockAtLanding === true && st.starts() === 2, `A REMOVAL WAITS WHILE ITS LANE's THREAD IS LOST AND STARTED AGAIN: asked while the store's write was in flight on a thread that died, it waited for that store to land on the next thread (its bytes made with the lock still standing), then ran there — ONE answer, removed`, { res, ans: ans.length, landed, lockAtLanding, starts: st.starts() });
  }
} finally { try { fs.rmSync(T, { recursive: true, force: true }); } catch { } }

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
