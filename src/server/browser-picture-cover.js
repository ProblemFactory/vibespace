'use strict';
// THE PICTURE's COVER on the hub (row B-98ea unit 2d, C2, lane lg-vault-file; 主开发 r9191 (6)): ONE worker a picture — started, handed
// the capture and the boxes, answered once, ended — with a deadline; the hub's loop never decodes a pixel (never block the event loop).
// → {ok, png, painted, width, height} | {ok:false, code, why} (code picture_too_large / picture_unreadable; a silent worker: slow).
const path = require('path');
const P = require('../browser-peer-picture.js');   // its heap bound in ONE place (PICTURE_BOUNDS.workerHeapMb, r9750 (f))
const COVER_MS = 3000;
function coverPicture(png, boxes, ratio, { timeoutMs = COVER_MS, workerFile = null, crop = null } = {}) {   // unit 2e: `crop` (CSS px) cut AFTER the cover, in the worker
  return new Promise((resolve) => {
    let w = null, done = false, timer = null;
    const end = (r) => { if (done) return; done = true; clearTimeout(timer); try { if (w) w.terminate(); } catch { /* ended */ } resolve(r); };
    try { const { Worker } = require('worker_threads'); w = new Worker(workerFile || path.join(__dirname, 'browser-picture-cover-worker.js'), { resourceLimits: { maxOldGenerationSizeMb: P.PICTURE_BOUNDS.workerHeapMb.cover } }); } catch { resolve({ ok: false, code: 'picture_unreadable', why: 'read_failed' }); return; }
    try { require('../worker-memory.js').trackWorker('picture-cover', w); } catch { /* the census's own */ }
    timer = setTimeout(() => end({ ok: false, code: 'picture_unreadable', why: 'slow' }), timeoutMs);
    w.on('message', (msg) => {
      if (msg && msg.ev === 'memory') return;   // the memory census's answer, not ours
      if (!msg || msg.seq !== 1) return;
      end(msg.ok ? { ok: true, png: Buffer.from(msg.png), painted: msg.painted, width: msg.width, height: msg.height } : { ok: false, code: msg.code || 'picture_unreadable', why: msg.why || null });
    });
    w.on('error', () => end({ ok: false, code: 'picture_unreadable', why: 'read_failed' }));
    w.on('exit', () => end({ ok: false, code: 'picture_unreadable', why: 'read_failed' }));
    w.postMessage({ type: 'cover', seq: 1, png, boxes, ratio, ...(crop ? { crop } : {}) });
  });
}
module.exports = { coverPicture, COVER_MS };
