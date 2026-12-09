'use strict';
// THE PICTURE's COVER WORKER (row B-98ea unit 2d, C2, lane lg-vault-file; 主开发 r9191 (6)): one linked holder's capture covered off the
// hub's loop. src/server/browser-picture-cover.js starts it for one picture and ends it after the answer (or at its deadline). It reads no file,
// opens nothing and sends no request: the PNG and the boxes arrive by MESSAGE; THE SAME pure cover (src/browser-peer-png.js coverPng)
// answers once, by its seq — the covered picture, or a refusal by its code (a cover that throws is picture_unreadable: nothing leaves).
const { isMainThread, parentPort } = require('worker_threads');
if (isMainThread) throw new Error('src/server/browser-picture-cover-worker.js runs as a worker only (src/server/browser-picture-cover.js starts it)');
const { answerMemory } = require('../worker-memory.js');
const PNG = require('../browser-peer-png.js');
parentPort.on('message', (msg) => {
  if (answerMemory(msg, parentPort)) return;   // the memory census (src/worker-memory.js)
  if (!msg || typeof msg !== 'object' || msg.type !== 'cover') return;
  let r = null;
  try { r = PNG.coverPng(Buffer.from(msg.png || []), msg.boxes, msg.ratio, msg.crop || null); } catch { r = { ok: false, code: 'picture_unreadable', why: 'read_failed' }; }   // unit 2e: cover first, then the crop
  parentPort.postMessage(r.ok ? { seq: msg.seq, ok: true, png: r.png, painted: r.painted, width: r.width, height: r.height } : { seq: msg.seq, ok: false, code: r.code, why: r.why || null });
});
