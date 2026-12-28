'use strict';
// A STAND-IN STORE-WRITER THREAD for in-process suites (channel-store-off-loop: test-channel-store-loop-free and
// test-channel-store-writer-laws). It runs the REAL writeJob (src/store-writer-worker.js) after the milliseconds named in
// `<ctl>/hold-<basename>` (if that file exists; the word «until» there = held until that file is REMOVED — a hold the suite lifts by a fact, never
// a sleep; bounded at 60 s so a suite that never lifts it cannot hang its thread, 主开发 r10680); `<ctl>/fail-<basename>` = that file's write fails (EIO, the storage
// refusing); `<ctl>/die-<basename>` = the thread EXITS as that file's write reaches it (once: the switch is removed — the writer's
// thread lost in flight; the writer restarts it); `<ctl>/dieafter-<basename>` = the thread exits right AFTER that file's write, before
// its answer (once: the file renamed, the reply lost); `<ctl>/rate-<basename>` = a SLOW STORAGE placed: that file's write takes that many ms
// per MiB it wrote, after its bytes (r5729: a record's cost on slow storage grows with its size); every hold or refusal it applies is appended to `<ctl>/applied-<basename>`
// (`applied(base)`, a control's witness — 主开发 r5135 law 1). `make(ctl)` writes the worker script into `ctl` and returns its path with the switches:
//   const S = make(dir); SW.create({ workerPath: S.path, ... }); S.hold('adapters.json', 600); S.unhold(...); S.failOn(..., true)
const fs = require('fs');
const path = require('path');
const WORKER = path.join(__dirname, '..', '..', 'src', 'store-writer-worker.js');

function make(ctl) {
  fs.mkdirSync(ctl, { recursive: true });
  const file = path.join(ctl, 'stand.cjs');
  fs.writeFileSync(file, `'use strict';
const { parentPort, workerData } = require('worker_threads'); const fs = require('fs'); const path = require('path');
const { writeJob } = require(${JSON.stringify(WORKER)});
const S = new Int32Array(workerData.sab), Z = new Int32Array(new SharedArrayBuffer(4)), CTL = ${JSON.stringify(ctl)};
parentPort.on('message', (m) => {
  if (!m || (m.ev !== 'write' && m.ev !== 'unlink')) return;
  Atomics.store(S, 0, m.id); const t0 = process.hrtime.bigint(); let err = null, own = null, found = null; const was = m.ev === 'write' && fs.existsSync(m.file);
  const b = path.basename(m.file), hold = path.join(CTL, 'hold-' + b), die = path.join(CTL, 'die-' + b), dieAfter = path.join(CTL, 'dieafter-' + b);
  if (m.ev === 'write' && fs.existsSync(die)) { try { fs.unlinkSync(die); } catch { } process.exit(7); }
  if (fs.existsSync(hold)) { try { fs.appendFileSync(path.join(CTL, 'applied-' + b), 'hold '); } catch { } let ms = 0; try { const seq = fs.readFileSync(hold, 'utf8').split(' ').filter(Boolean); if (seq[0] === 'until') { const end = Date.now() + 60000; while (fs.existsSync(hold) && Date.now() < end) Atomics.wait(Z, 0, 0, 10); } else ms = Number(seq[0]) || 0; if (seq.length > 1) fs.writeFileSync(hold, seq.slice(1).join(' ')); } catch { } Atomics.wait(Z, 0, 0, ms); }
  if (fs.existsSync(path.join(CTL, 'fail-' + b))) { try { fs.appendFileSync(path.join(CTL, 'applied-' + b), 'fail '); } catch { } err = { code: 'EIO', message: 'the storage failed' }; }
  else if (m.ev === 'unlink') { try { fs.unlinkSync(m.file); } catch { } }
  else { try { const r = writeJob(m) || {}; own = r.own || null; found = r.found || null; } catch (e) { err = { code: e.code || null, message: e.message, ...(e.look ? { look: e.look } : {}) }; try { fs.unlinkSync(m.tmp); } catch { } } }
  if (m.ev === 'write' && m.ownOnly && !own && !was) { try { const st = fs.statSync(m.file, { bigint: true }); own = { dev: st.dev, ino: st.ino }; } catch { } }   // as the real thread answers: a file THIS job made and then failed on
  if (m.ev === 'write' && !err) { let rate = 0; try { rate = Number(fs.readFileSync(path.join(CTL, 'rate-' + b), 'utf8')) || 0; } catch { } if (rate > 0) { let n = 0; try { n = fs.statSync(m.file).size; } catch { } const w = Math.round(rate * n / 1048576); if (w > 0) Atomics.wait(Z, 0, 0, w); try { fs.appendFileSync(path.join(CTL, 'applied-' + b), 'rate:' + w + ' '); } catch { } } }
  if (m.ev === 'write' && fs.existsSync(dieAfter)) { try { fs.unlinkSync(dieAfter); } catch { } process.exit(8); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  if (err && S.byteLength >= 48) { const c = Buffer.from(String(err.code || 'EWRITE').slice(0, 32), 'latin1'); new Uint8Array(S.buffer, 16, 32).set(c); Atomics.store(S, 3, c.length); } else Atomics.store(S, 3, 0);
  Atomics.store(S, 2, err ? 2 : 1); Atomics.store(S, 1, S[1] + 1); Atomics.store(S, 0, 0); Atomics.notify(S, 1);
  parentPort.postMessage({ ev: m.ev === 'unlink' ? 'unlinked' : 'written', id: m.id, ms, err, file: m.file, own, ...(found && !err ? { lookFound: found } : {}) });   // own, lookFound: as the real thread's answer (B-f276 1c — row B-f37d A1: a fresh store's journal is made by a whole write on one lane, appended on the other)
});
`);
  return {
    path: file,
    hold: (base, ms) => fs.writeFileSync(path.join(ctl, 'hold-' + base), String(ms)),
    // a SEQUENCE of holds (r5209's leg): each write of the file takes the next number, the last one stays — holdSeq(base, [0, 400])
    // 主开发 r14846 (a): its LAST may be the word until: that write held until unhold(base) removes the file (the thread reads the word
    // as holdUntil's); never before the last (a lifted hold would write the rest back)
    holdSeq: (base, list) => { if (list.slice(0, -1).includes('until')) throw new Error('holdSeq: until only as the last of a sequence'); fs.writeFileSync(path.join(ctl, 'hold-' + base), list.map((x) => (x === 'until' ? 'until' : String(Number(x) || 0))).join(' ')); },
    unhold: (base) => { try { fs.unlinkSync(path.join(ctl, 'hold-' + base)); } catch { } },
    // 主开发 r10680: a hold that stands until unhold(base) removes its file — the thread waits on the file, never on a clock (bound 60 s)
    holdUntil: (base) => fs.writeFileSync(path.join(ctl, 'hold-' + base), 'until'),
    // r5729: a SLOW STORAGE placed for one file — its write takes `msPerMiB` per MiB written (0 or null = off); witnessed as 'rate:<ms>'
    rate: (base, msPerMiB) => { const f = path.join(ctl, 'rate-' + base); if (msPerMiB > 0) fs.writeFileSync(f, String(msPerMiB)); else try { fs.unlinkSync(f); } catch { } },
    die: (base) => fs.writeFileSync(path.join(ctl, 'die-' + base), '1'),
    dieAfter: (base) => fs.writeFileSync(path.join(ctl, 'dieafter-' + base), '1'),
    failOn: (base, on) => { const f = path.join(ctl, 'fail-' + base); if (on) fs.writeFileSync(f, '1'); else try { fs.unlinkSync(f); } catch { } },
    // 主开发 r5135 law 1: what the thread APPLIED to a file's writes (every process whose writer runs this thread appends here) —
    // a control's witness that its placed hold or refusal was in force: ['hold', 'fail', …] in the order applied
    applied: (base) => { try { return fs.readFileSync(path.join(ctl, 'applied-' + base), 'utf8').split(' ').filter(Boolean); } catch { return []; } },
    clearApplied: (base) => { try { fs.unlinkSync(path.join(ctl, 'applied-' + base)); } catch { } },
  };
}

module.exports = { make };
