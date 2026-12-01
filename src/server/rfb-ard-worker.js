'use strict';
// APPLE REMOTE DESKTOP's KEY AGREEMENT, OFF THE HUB's LOOP (lane nl-mounts, B-e16b, 主开发 r7231 (1)). One worker per sign-in:
// src/server/rfb-signin.js starts it for ONE handshake (at most ARD_IN_FLIGHT at once), hands it the machine's PUBLIC values only
// (its generator, its prime, its public value — judged on the loop first) and ends it at the answer or at the bound. It answers
// once: our public value and the shared secret, each in a buffer of its own that is TRANSFERRED (nothing kept here). It never
// sees the person's name or password: the sealing (MD5 of the secret → AES over the name and the password) is the loop's, a
// few microseconds. It reads no file, opens nothing and sends no request.
const { isMainThread, parentPort } = require('worker_threads');
if (isMainThread) throw new Error('src/server/rfb-ard-worker.js runs as a worker only (src/server/rfb-signin.js starts it)');
const { answerMemory } = require('../worker-memory.js');
const M = require('./rfb-ard-math.js');

const own = (b) => { const u = new Uint8Array(b.length); u.set(b); return u; };   // its own ArrayBuffer (never a pool slice): transferable whole
parentPort.on('message', (msg) => {
  if (answerMemory(msg, parentPort)) return;   // the memory census (src/worker-memory.js)
  if (!msg || typeof msg !== 'object' || msg.type !== 'dh') return;
  let r = null;
  try {
    const x = { generator: Buffer.from(msg.g || []), prime: Buffer.from(msg.p || []), serverKey: Buffer.from(msg.y || []) };
    const bad = M.ardJudge(x);   // judged again here: this worker never trusts its message
    if (bad) { parentPort.postMessage({ type: 'done', bad }); return; }
    r = M.ardAgree(x);
    const pub = own(r.pub), shared = own(r.shared);
    r.shared.fill(0);
    parentPort.postMessage({ type: 'done', pub, shared }, [pub.buffer, shared.buffer]);
  } catch {
    try { parentPort.postMessage({ type: 'done', bad: { kind: 'other', why: 'the hub\'s key agreement failed' } }); } catch { }
  }
});
