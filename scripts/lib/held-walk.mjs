// AN OLDER PAGE'S ROAD, PLACED (主开发 r14340 / r14343 / r14346, form (a); shared since r16875 (S4); r18016). The older pages of a long conversation come as the one read of the whole
// conversation draws them, where that read is home within the page's own wait, and else drawn by the hub from that page's lines alone. On a slow machine a scene that hopes for the one or the other is
// red with no fault in the product. A preload for a suite's own scratch hub (--require), written into the suite's own temp folder, never a product file. For ONE conversation: (1) the walk's landing is a
// line of `out`, so a scene waits for it (`walked`) and then pages; (2) while `alone(true)` stands, the walk's lane has no page for it, as when its worker is gone: every older page asked then is the hub's
// own 2,000 lines and says «lane». It acts on the hub's main thread alone: a worker or a child that inherits the flag finds itself no hub and does nothing.
import fs from 'node:fs';
import path from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** write the preload `<dir>/<name>.cjs` for the hub of `tree` and the conversation `conv` → { nodeArgs (the hub's start), lines(), walked(after, ms) → the line of the first landing behind the first `after` lines | null, alone(on) } */
export function heldWalk({ dir, name, tree, conv }) {
  const file = path.join(dir, `${name}.cjs`), out = path.join(dir, `${name}.jsonl`), flag = path.join(dir, `${name}.alone`);
  fs.writeFileSync(file, `'use strict';
// scripts/lib/held-walk.mjs: written by a suite into its own temp folder, loaded into its scratch hub alone — never a product file
const fs = require('fs'), path = require('path');
const WT = ${JSON.stringify(tree)}, OUT = ${JSON.stringify(out)}, FLAG = ${JSON.stringify(flag)}, CONV = ${JSON.stringify(conv)};
const isHub = (() => { try { return require('worker_threads').isMainThread && fs.realpathSync(path.resolve(process.argv[1] || '')) === fs.realpathSync(path.join(WT, 'server.js')); } catch { return false; } })();
const line = (o) => { try { fs.appendFileSync(OUT, JSON.stringify({ t: Date.now(), ...o }) + '\\n'); } catch {} };
if (isHub) setImmediate(() => {   // after server.js's own first turn: the hub's own module instance, wrapped at its export
  try {
    const C = require(path.join(WT, 'src/adapters/codex.js')), ask = C.transcriptConvertAsync;
    C.transcriptConvertAsync = function (fp, backend, q, opts) {
      if (!q || q.threadId !== CONV) return ask.call(this, fp, backend, q, opts);
      if (q.kind === 'range' && fs.existsSync(FLAG)) { line({ alone: true }); return Promise.resolve({ noPass: 'lane' }); }
      const t0 = Date.now(), p = ask.call(this, fp, backend, q, opts);
      if (q.kind === 'pass') p.then((r) => { if (r && r.done === true) line({ landed: 'pass', lines: r.lines, ms: Date.now() - t0 }); }, (e) => line({ walkFailed: true, why: String((e && (e.code || e.message)) || e) }));
      return p;
    };
    line({ ready: true });
  } catch (e) { line({ failed: String((e && e.message) || e) }); }
});
`);
  const lines = () => { try { return fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return { unread: l.slice(0, 120) }; } }); } catch { return []; } };
  const walked = async (after = 0, ms = 60000) => { for (const end = Date.now() + ms; ;) { const x = lines().slice(after).find((l) => l.landed); if (x || Date.now() > end) return x || null; await sleep(100); } };
  const alone = (on) => { if (on) fs.writeFileSync(flag, ''); else fs.rmSync(flag, { force: true }); };
  return { nodeArgs: ['--require', file], lines, walked, alone };
}
