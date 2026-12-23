// scripts/lib/hub-ends.mjs — WHAT A SUITE's HUB LEFT RUNNING IS ENDED BY WHAT THE RUN HOLDS, AND WHAT STILL RUNS IS READ, NEVER
// SWEPT BY A NAME (B-a2fc, 主开发 r16016). Fifteen suites closed with a pattern over a folder's name: every process of the machine whose
// command line held that text was signalled, with no word of what it was. The law forbids that outright. The shared end over the roots
// (scratch.mjs endRootedProcesses) already names what a LIVING hub started; the pattern covered two things beside it, each unsaid:
//   (1) the device agent of a hub the scene STOPPED HARD. The stop takes its lineage, and the next hub's agent writes over the one birth
//       record under the home — so the shared end leaves it alone, rightly. It is HELD here before the stop, by that record;
//   (2) whatever else outlived the hub. That is a finding, and it is a RED here, by name: read, never signalled.
//   const HUB = hubEnds([wt, fakeHome]);                    the roots a process of the hub names; or a function that gives them
//     · HUB.before(env, at)    before a scene stops a hub: its agent and what it leads, held by the agent's own birth record, whose
//                              place the hub's own environment names (its HOME, or VIBESPACE_AGENTD_ROOT) — under one of the roots
//     · HUB.end()              the held agents by number AND start, then the shared end over every root. For the exit's road
//     · HUB.rest(check)        end(), then the reading: no process still names a root in its command line. One row of the suite's own
//                              check, handed as (name, verdict) — a suite whose check takes them the other way round hands a wrapper
// Test: scripts/test-pid-identity-procs.mjs (real stand-ins: a stopped hub's agent, one written over, one that hides, the red control).
import { endRootedProcesses } from '../scratch.mjs';
import { createHeld, holdAgentBirth, endHeld, ownProcesses } from './keeper-record-ends.mjs';

const REST_MS = 5000;   // how long a process already signalled may take to be gone before it counts as standing
const nap = (ms) => { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch { } };

export function hubEnds(roots, { restMs = REST_MS } = {}) {
  const held = createHeld();
  const all = () => [...new Set([].concat(typeof roots === 'function' ? roots() : roots).filter(Boolean).map(String))];
  if (typeof roots !== 'function' && !all().length) throw new TypeError('hubEnds(roots): no root handed — an end that covers nothing would read as «nothing stands»');
  const HUB = {
    held,
    before(env, at = 'the stop') {
      try { return holdAgentBirth(held, { env, roots: all(), what: `the agent of the hub stopped at ${at}` }); }
      catch (e) { process.stderr.write(`hub-ends: the agent before ${at} was not held: ${e && e.message}\n`); return null; }
    },
    end() {
      const h = endHeld(held), named = [];
      for (const r of all()) { try { named.push(...endRootedProcesses(r)); } catch (e) { process.stderr.write(`hub-ends: the shared end of ${r}: ${e && e.message}\n`); } }
      return { held: h.signalled.map((x) => x.pid), named };
    },
    /** who still names a root in its command line → [{ pid, comm }] (a reading: no start in it, so nothing can be signalled by it) */
    standing() {
      const seen = new Map();
      for (const r of all()) for (const needle of [`${r}/`, `${r} `]) for (const p of ownProcesses({ roots: [r], needle })) seen.set(p.pid, p);
      return [...seen.values()];
    },
    rest(check) {
      if (typeof check !== 'function') throw new TypeError(`hubEnds.rest(check): the suite's own check is a ${typeof check}, not a function (name, verdict)`);
      const e = HUB.end(), t0 = Date.now();
      let left = HUB.standing();
      while (left.length && Date.now() - t0 < restMs) { nap(50); left = HUB.standing(); }
      check(`B-a2fc: nothing still runs that names a folder of this run (${all().length} roots read; ${held.ids.size} held of the hubs the scene stopped, ${e.held.length} of them ended here)${left.length ? ` — LEFT STANDING, not signalled: ${left.map((p) => `${p.pid} ${p.comm}`).join(', ')}` : ''}`, left.length === 0);
      return left;
    },
  };
  return HUB;
}
