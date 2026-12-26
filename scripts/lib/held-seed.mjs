// THE OPEN SEEDED BY CONSTRUCTION (主开发 r14340 / r14343 / r14346, form (a); shared since r16875 (S4), when test-chat-first-hold §4j hoped for
// it as test-ax-budget ④f had): an open of a long conversation draws its older pages from the one read of the
// whole conversation only where that read was ready within the product's quarter second; on a slow runner it is not, and a scene that hopes
// for it is red with no fault in the product. A preload for a suite's own scratch hub (--require), written into the suite's own temp folder,
// never a product file. For ONE conversation: the attach's seed is asked with a bound of `heldMs` in place
// of the product's, so the open waits for the walk and for its own feed of the resident whatever the runner's speed; the walk's landing and
// the seed's own answer (seeded, or its why) and time are lines of `out`. It acts on the hub's main thread alone: a worker or a child that
// inherits the flag finds itself no hub and does nothing. NO PROOF of the quarter second: a suite that takes it says so in its output.
import fs from 'node:fs';
import path from 'node:path';

export const SEED_HELD_MS = 60000;
/** THE OTHER OPEN, PLACED: a page source that takes the page's word «a person sees this window» (`seen`) out of the frame of the next view's open, so
 *  its load asks no seed and the hub draws every older page of it by itself, said «unseeded» — and the source that puts the page back → how many it took */
export const UNSEEN_OPEN = `(() => { const was = window.__vsSend0 = window.__vsSend0 || WebSocket.prototype.send; window.__unseen = 0; WebSocket.prototype.send = function (d) { if (typeof d === 'string' && d.includes('"type":"attach"') && d.includes('"viewOnly":true') && d.includes('"seen":true')) { window.__unseen++; d = d.replace('"seen":true', '"seen":false'); } return was.call(this, d); }; return 1; })()`;
export const SEEN_AGAIN = `(() => { if (window.__vsSend0) { WebSocket.prototype.send = window.__vsSend0; window.__vsSend0 = null; } return window.__unseen || 0; })()`;
/** write the preload `<dir>/<name>.cjs` for the hub of `tree` and the conversation `conv` → { nodeArgs (the hub's start), lines() } */
export function heldSeed({ dir, name, tree, conv, heldMs = SEED_HELD_MS }) {
  const file = path.join(dir, `${name}.cjs`), out = path.join(dir, `${name}.jsonl`);
  fs.writeFileSync(file, `'use strict';
// scripts/lib/held-seed.mjs: written by a suite into its own temp folder, loaded into its scratch hub alone — never a product file
const fs = require('fs'), path = require('path');
const WT = ${JSON.stringify(tree)}, OUT = ${JSON.stringify(out)}, CONV = ${JSON.stringify(conv)}, HELD_MS = ${heldMs};
const isHub = (() => { try { return require('worker_threads').isMainThread && fs.realpathSync(path.resolve(process.argv[1] || '')) === fs.realpathSync(path.join(WT, 'server.js')); } catch { return false; } })();
const line = (o) => { try { fs.appendFileSync(OUT, JSON.stringify({ t: Date.now(), ...o }) + '\\n'); } catch {} };
if (isHub) setImmediate(() => {   // after server.js's own first turn: the hub's own module instances, wrapped at their exports
  try {
    const C = require(path.join(WT, 'src/adapters/codex.js')), ask = C.transcriptConvertAsync;
    C.transcriptConvertAsync = function (fp, backend, q, opts) {
      const t0 = Date.now(), p = ask.call(this, fp, backend, q, opts);
      if (q && q.threadId === CONV && (q.kind === 'pass' || q.kind === 'seed')) p.then((r) => { if (q.kind === 'pass' ? !!(r && r.done === true) : !!(r && r.seed)) line({ landed: q.kind, lines: q.kind === 'pass' ? r.lines : null, ms: Date.now() - t0 }); }, (e) => line({ walkFailed: q.kind, why: String((e && (e.code || e.message)) || e) }));
      return p;
    };
    const T = require(path.join(WT, 'src/transcript-service.js')), seed = T.attachSeed;
    T.attachSeed = async function (args) {
      if (!args || args.conv !== CONV) return seed.call(this, args);
      const t0 = Date.now(); let r = null;
      try { r = await seed.call(this, { ...args, boundMs: HELD_MS }); }
      finally { line({ seed: r && r.seed ? 'seeded' : (r && r.why) || 'threw', ms: Date.now() - t0, heldMs: HELD_MS, productMs: T.SEED_BOUND_MS }); }
      return r;
    };
    line({ ready: true, heldMs: HELD_MS, productMs: T.SEED_BOUND_MS });
  } catch (e) { line({ failed: String((e && e.message) || e) }); }
});
`);
  const lines = () => { try { return fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return { unread: l.slice(0, 120) }; } }); } catch { return []; } };
  return { nodeArgs: ['--require', file], lines };
}
