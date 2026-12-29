'use strict';
// scripts/lib/drive-gate-pool.cjs — A PROCESS OF ITS OWN for test-drive-gate ⑧ (row B-e5ba, 主开发 r19076): FOUR REAL FILE THREADS and a folder «on a drive» whose files answer nobody: named
// pipes, and the open of one stands in its thread until somebody writes. Thirty are opened. Then what a hub needs of its other threads is asked: a file of the own disk, an answer packed,
// a name looked up. With the gate (two threads at one drive) all three come; without it none does. Prints one line of JSON.
// Its other form (⑩, a third word «in-a-thread»): the thirty are opened by a HELPER THREAD, whose fs no gate of the main thread knows; MODULE is then src/own-thread-fs.js, installed there.
process.env.UV_THREADPOOL_SIZE = '4';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), dns = require('dns');
const [, , MODULE, D, OWN, WHERE] = process.argv, now = () => performance.now(), aside = WHERE === 'in-a-thread'; let t0 = now();
const gate = MODULE === 'none' || aside ? null : require(MODULE).create({ one: 2, all: 2, sayAfterMs: 100, log: { warn() { } }, readTable: () => `1 0 8:1 / / rw - ext4 /dev/sda1 rw\n2 1 0:50 / ${D} rw - nfs4 srv:/x rw\n` }).install();
let back = 0; if (!aside) for (let i = 0; i < 30; i++) fs.promises.open(path.join(D, 'pipe' + (i % 4)), 'r').then((h) => { back++; return h.close(); }, () => { });
const HELPER = `const { workerData: w, parentPort } = require('worker_threads'), fs = require('fs'), path = require('path'); if (w.module !== 'none') require(w.module).install();
  for (let i = 0; i < 30; i++) fs.promises.open(path.join(w.dir, 'pipe' + (i % 4)), 'r').then((h) => { parentPort.postMessage('back'); return h.close(); }, () => { });
  parentPort.postMessage('asked');`;
const did = {}, note = (k) => () => { did[k] = Math.round(now() - t0); };
const go = () => { t0 = now();
fs.promises.readFile(OWN).then(note('file')); zlib.gzip(Buffer.alloc(200000, 'x'), note('packed')); dns.lookup('localhost', note('name'));
setTimeout(() => {
  const f = gate ? gate.facts() : null;
  // the drive is back: somebody writes to each pipe, and whoever still waits comes through
  const ends = [0, 1, 2, 3].map((i) => fs.openSync(path.join(D, 'pipe' + i), fs.constants.O_RDWR | fs.constants.O_NONBLOCK));
  setTimeout(() => { console.log(JSON.stringify({ did, standing: f && f.standing, waiting: f && f.waiting, back, left: gate ? gate.facts().standing + gate.facts().waiting : null })); for (const e of ends) fs.closeSync(e); process.exit(0); }, 700);
}, 900); };
if (aside) new (require('worker_threads').Worker)(HELPER, { eval: true, workerData: { module: MODULE, dir: D } }).on('message', (m) => { if (m === 'back') back++; else setTimeout(go, 100); }); else go();
