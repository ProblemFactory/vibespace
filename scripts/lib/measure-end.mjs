// 主开发 r10665 — THE LAW FOR A MEASURE's END (a hand-run measure script's own end: scripts/measure-*.mjs). It ends at its own
// finish, at SIGINT / SIGTERM and at exit — ONCE — and in this order:
//   (1) it first STOPS WHAT WRITES UNDER ITS ROOT — what THIS run started: its own stops (a mediator, a dialogs manager, a writer of
//       its own), its browser keeper shut down, the store writer's owed writes landed (exitFlush: what the keeper still owed goes to
//       the disk now, never after the removal), its servers closed; then the processes rooted in its root ended;
//   (2) THEN it removes the root — the run's own (the tree's prefix, directly under a temp root: never another file system);
//   (3) and it SAYS BY NAME, on its own error stream, when the root still stands — never a silent catch.
// Why (test-measure-scripts-scrub, lane lg-rewind's gate e609a22fd-20261209092354-both, its UTC zone at load 94): a measure SIGTERMed
// right after its first print removed its root while its browser keeper's writes under ROOT/data were still in flight; the removal
// failed in silence and the run's root stood in the temp folder.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { endRootedProcesses } from '../scratch.mjs';
const require = createRequire(import.meta.url);
const { TMP_ROOTS, FIXTURE_CWD_PREFIX } = require('../../src/fixture-guard.js');

/** the run's own root: a folder of the tree's prefix directly under a temp root (PURE) */
export const ownRoot = (root) => { const r = path.resolve(String(root || '/')); return TMP_ROOTS.includes(path.dirname(r)) && path.basename(r).startsWith(FIXTURE_CWD_PREFIX); };

/** → the measure's end (once only). `started` is the measure's own record of what it started that writes under its root, filled as
 *  it starts each: { keeper, servers: [], stops: [[what, fn]] }. `writer` = the path of the store writer module its keeper writes
 *  through (flushed only when that module is loaded). `say` = its error stream. */
export function measureEnd(root, { name, started = {}, writer = null, say = (s) => process.stderr.write(s + '\n') } = {}) {
  let done = false;
  return () => {
    if (done) return; done = true;
    const errs = [];
    const step = (what, fn) => { try { fn(); } catch (e) { errs.push(`${what}: ${(e && (e.code || e.message)) || e}`); } };
    // (1) STOP WHAT WRITES UNDER THE ROOT — what this run started
    for (const [what, fn] of started.stops || []) step(what, fn);
    if (started.keeper) step('its browser keeper', () => started.keeper.shutdown());
    const w = (() => { try { return writer ? require.resolve(writer) : null; } catch { return null; } })();
    if (w && require.cache[w]) step('its store writer', () => require(w).storeWriter().exitFlush());
    for (const s of started.servers || []) step('its server', () => s.close());
    step('its rooted processes', () => endRootedProcesses(root));
    // (2) THEN REMOVE THE ROOT — the run's own, under the temp folder
    if (!ownRoot(root)) { say(`[${name}] its root ${root} is not a folder of the run's own under the temp folder: NOT removed`); return; }
    step('the removal', () => fs.rmSync(root, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 }));
    // (3) SAY BY NAME when it still stands
    if (fs.existsSync(root)) say(`[${name}] ITS ROOT STILL STANDS after its end: ${root}${errs.length ? ` — ${errs.join('; ')}` : ''}`);
    else if (errs.length) say(`[${name}] its root ${root} removed; at its end: ${errs.join('; ')}`);
  };
}
