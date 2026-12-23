'use strict';
// THE PICTURE's TAKE WORKER (row B-98ea unit 2d's follow, lane lg-vault-file; 主开发 r9750 (d)): one linked holder's capture taken OFF the
// hub's loop — the socket on the lease's scoped url, every read's pierced document and the capture's base64 parsed here, never on the
// loop. src/server/browser-picture-take.js starts it for one picture (its heap bounded) and ends it after the answer or at its bound. It
// reads no file and writes none: the url and the tab arrive by MESSAGE; THE SAME bracket (browser-picture-take.js bracketRun) answers
// once, by its seq — the capture's bytes (transferred) and the boxes, or a refusal by its code; a frame claim for the tab's live watches
// goes to the hub by message (the watches live there).
const { isMainThread, parentPort } = require('worker_threads');
if (isMainThread) throw new Error('src/server/browser-picture-take-worker.js runs as a worker only (src/server/browser-picture-take.js starts it)');
require('../loopback-share.js').install();   // B-4893: a thread has a `net` of its own — the hub's wrap does not reach here, and this one dials the browser's door
const { answerMemory } = require('../worker-memory.js');
const T = require('./browser-picture-take.js');
parentPort.on('message', (msg) => {
  if (answerMemory(msg, parentPort)) return;   // the memory census (src/worker-memory.js)
  if (!msg || typeof msg !== 'object' || msg.type !== 'take') return;
  let n = 0;
  const noteCapture = (targetId) => { const id = ++n; parentPort.postMessage({ type: 'claim', id, targetId }); return (ok) => parentPort.postMessage({ type: 'claimed', id, ok: !!ok }); };
  T.bracketRun({ url: msg.url, targetId: msg.targetId, ...(msg.part ? { part: msg.part } : {}), WebSocketImpl: require('ws').WebSocket, noteCapture }).then((r) => {   // unit 2e: one part, by message
    if (!r || !r.ok) { parentPort.postMessage({ type: 'done', seq: msg.seq, result: r || { ok: false, code: 'picture_unreadable', why: 'read_failed' } }); return; }
    const bytes = new Uint8Array(r.png.buffer, r.png.byteOffset, r.png.byteLength).slice();
    parentPort.postMessage({ type: 'done', seq: msg.seq, result: { ok: true, ratio: r.ratio, cover: r.cover, ...(r.crop ? { crop: r.crop } : {}) }, png: bytes }, [bytes.buffer]);
  }, () => parentPort.postMessage({ type: 'done', seq: msg.seq, result: { ok: false, code: 'picture_unreadable', why: 'read_failed' } }));
});
