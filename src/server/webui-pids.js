'use strict';
// THE HUB'S PID SET, ONE PASS OFF THE LOOP (lane hub-loop-stalls, unit 1 of (g), 主开发 r6456). The set (webuiPids: every live
// session's wrapper pid, its CLI child and that child's direct children) and each session's _childPid / _childIdentity were rebuilt
// by refreshWebuiPids IN ONE TURN: a readFileSync of EVERY live session's side file, in a row — at the restore's finish, 3 s after every
// create, at every kill, at the re-adoption. Measured (the boot suite's clock, a side file placed slow as a FIFO, no signal): one
// side file read in 400 ms held the start 836 ms (the registration's read + this one, the same turn) and the loop 396 ms at a create's
// +3 s and 414 ms at a kill. Now ONE PASS reads them by fs.promises, all at once; the new set is built aside and SWAPPED at the pass's
// end in one turn (the same Set object every reader holds); a session's _childPid / _childIdentity are set from its read when the
// pass lands, only on the very session object it read for. PASSES NEVER OVERLAP: a call during a pass asks for ONE more after it
// (any number of calls, one more pass), and its promise settles once the pass that began after it has landed.
// A READER THAT JUDGES on the set or on a child pid (signals, removes, sweeps, or calls a process «not ours») awaits settled():
// the pass in flight, if any — never a set older than the release's. The kill law is unchanged: a pid is signalled by its birth
// read again at the signal (proc-identity's signalIdentity).
// THE BOUND (READ_MS): a read not landed by then is NOT evidence — the session keeps what its last landed read put in the set
// (none on its first pass), said once by name; an unreadable or unparsable side file contributes nothing, as the release's catch.
// The /proc children of a child (readChildPids) stay procfs reads, made in the fold's ONE turn at the pass's end (every session's,
// as the release's procfs part) — not the data folder.
// r6494 (a): A SIDE FILE THAT HANGS FOR GOOD is read ONCE: a read still out is raced again by the next pass, never asked twice (each
// read waits on a worker thread of the program's small pool — four by default: a new read a pass would take all four, and every
// asynchronous file call of the hub would wait). (b) What is said once, and the reads still out, are pruned to the live conversations
const fs = require('fs');
const path = require('path');

const READ_MS = 5000;

/** PURE: one pass's reads → the set's next contribution per session. `live` = [[id, session], …] as the pass began; `reads` = Map
 *  id → {meta} (landed) | {unread} (absent, unreadable, unparsable: nothing, as the release) | {late} (past the bound: its last landed
 *  contribution kept); `held` = Map id → [pids] from the last landed read; `childrenOf(pid)` → that pid's direct children.
 *  → { held: the next Map, pids: Set, facts: Map id → {childPid, childStart, childBoot} (only where this read names a child) } */
function foldPass(live, reads, held, childrenOf) {
  const next = new Map(), facts = new Map();
  for (const [id] of live) {
    const r = reads.get(id);
    if (!r || r.late) { if (held.has(id)) next.set(id, held.get(id)); continue; }
    const meta = r.meta, pids = [];
    if (meta && meta.childPid) {
      pids.push(meta.childPid);
      facts.set(id, { childPid: meta.childPid, childStart: meta.childStart, childBoot: meta.childBoot });
      for (const p of childrenOf(meta.childPid)) pids.push(p);   // claude forks from the node-pty spawn
    }
    if (meta && meta.pid) pids.push(meta.pid);
    next.set(id, pids);
  }
  const pids = new Set();
  for (const list of next.values()) for (const p of list) pids.add(p);
  return { held: next, pids, facts };
}

let current = null;   // the hub's one pass (create) — the module's settled() / pending() answer for it

/** → { refresh, settled, pending, passes } over the hub's live sessions and its one set. */
function create({ activeSessions, buffersDir, set, readChildPids = () => [], identityFromToken = null, fsp = fs.promises, readMs = READ_MS, log = console } = {}) {
  let held = new Map(), inFlight = null, again = false, passes = 0, asked = 0, answered = 0;
  const waiters = [];   // unit 2 of (g) (r6494's said): { want, r } — a caller waits for the pass that answers ITS call, never every pass queued after it
  const lateSaid = new Set(), out = new Map();   // out: id → its read still out (raced again, never asked twice)
  const idOf = identityFromToken || ((pid, start, boot) => require('../proc-identity').identityFromToken(pid, start, boot));
  const readOne = (id) => {
    let t = null, read = out.get(id);
    if (!read) {
      read = fsp.readFile(path.join(buffersDir, id + '.json'), 'utf-8')
        .then((text) => { try { return { meta: JSON.parse(text) }; } catch { return { unread: 'unparsable' }; } }, () => ({ unread: 'unreadable' }));
      out.set(id, read);
      const mine = read;
      read.then(() => { if (out.get(id) === mine) out.delete(id); });   // landed: the next pass reads afresh
    }
    const late = new Promise((res) => { t = setTimeout(() => res({ late: true }), readMs); if (t && t.unref) t.unref(); });
    return Promise.race([read, late]).finally(() => clearTimeout(t));
  };
  const childrenOf = (p) => { try { return readChildPids(p) || []; } catch { return []; } };
  const stamp = (live, facts) => {
    for (const [id, s] of live) {
      const f = facts.get(id);
      if (!f || !s || activeSessions.get(id) !== s) continue;   // replaced or gone while the pass read: a later pass reads the new one
      s._childPid = f.childPid;
      s._childIdentity = f.childStart ? idOf(f.childPid, f.childStart, f.childBoot) : null;   // its birth (B-5ee1); null = a legacy wrapper's record
    }
  };
  async function onePass() {
    const live = [...activeSessions];
    const reads = new Map();
    await Promise.all(live.map(async ([id]) => { reads.set(id, await readOne(id)); }));
    const folded = foldPass(live, reads, held, childrenOf);   // never named «out»: that is the reads still out
    // unit 2 of (g), follow (主开发 r6695 (4)): A SEED MADE WHILE THIS PASS READ is not dropped by its swap — a session live now that was
    // not in this pass's snapshot keeps what the seed folded (the late registration's, the finish's); the next pass reads it as any other
    const inSnap = new Set(live.map(([id]) => id));
    for (const [id, pids] of held) if (!inSnap.has(id) && activeSessions.has(id)) folded.held.set(id, pids);
    held = folded.held;
    set.clear();
    for (const pids of held.values()) for (const p of pids) set.add(p);   // THE SWAP: one turn, the same Set object
    stamp(live, folded.facts);
    for (const [id, r] of reads) {
      if (r && r.late && !lateSaid.has(id)) { lateSaid.add(id); try { log.warn(`[webui-pids] ${id}: its side file was not read within ${readMs} ms — the set keeps what its last read named`); } catch { } }
      else if (r && !r.late) lateSaid.delete(id);
    }
    const liveIds = new Set(live.map(([id]) => id));   // r6494 (b): nothing kept for a conversation that has left
    for (const id of [...lateSaid]) if (!liveIds.has(id)) lateSaid.delete(id);
    for (const id of [...out.keys()]) if (!liveIds.has(id)) out.delete(id);
    passes++;
  }
  const wake = () => { for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].want <= answered) { const w = waiters[i]; waiters.splice(i, 1); w.r(); } };
  async function run() {
    try {
      while (again) {
        again = false;
        const covers = asked;   // this pass answers every call made before it began
        try { await onePass(); } catch (e) { try { log.warn(`[webui-pids] a pass failed: ${(e && e.message) || e}`); } catch { } }
        answered = covers; wake();
      }
    } finally { inFlight = null; wake(); }
  }
  /** unit 2 of (g): the pass that answers every call made up to now (none asked or all answered: at once) — under a storm of calls a
   *  reader waits for the passes asked BEFORE it, never for those asked after it (r6494's said) */
  const settledFor = (want) => (answered >= want ? Promise.resolve() : new Promise((r) => waiters.push({ want, r })));
  /** a pass now — or, during one, ONE more after it; → the promise of the pass that answers THIS call */
  function refresh() { asked++; again = true; if (!inFlight) inFlight = run(); return settledFor(asked); }
  /** unit 2 of (g) (r6456 (3), r6494's said): FACTS ALREADY IN HAND — a read another made (the restore's registration, before listen):
   *  [[id, session, side-file record | null]] folded into the set NOW, with no read; a session not live under that id is skipped; the
   *  children read in this one turn (procfs), as a pass's fold */
  function seed(entries) {
    const live = (Array.isArray(entries) ? entries : []).filter(([id, s]) => s && activeSessions.get(id) === s);
    if (!live.length) return 0;
    const reads = new Map(live.map(([id, , meta]) => [id, meta && typeof meta === 'object' ? { meta } : { unread: 'not read' }]));
    const seeded = foldPass(live.map(([id, s]) => [id, s]), reads, held, childrenOf);
    for (const [id, pids] of seeded.held) held.set(id, pids);
    for (const id of [...held.keys()]) if (!activeSessions.has(id)) held.delete(id);
    set.clear();
    for (const pids of held.values()) for (const p of pids) set.add(p);   // the swap, as a pass's: one turn, the same Set
    stamp(live, seeded.facts);
    return live.length;
  }
  const self = { refresh, seed, settled: () => settledFor(asked), pending: () => !!inFlight, passes: () => passes, state: () => ({ said: lateSaid.size, out: out.size }) };
  current = self;
  return self;
}

/** for a reader in another module: the pass in flight (none: resolved now) / whether one is */
const settled = () => (current ? current.settled() : Promise.resolve());
const pending = () => !!(current && current.pending());
/** B-60a0 U3 (主开发 r13950 (3)): a pass now, asked from another module — a chat wrapper started a NEW CLI inside itself (a jump's kill):
 *  its side file names the new child, and each session's _childPid / _childIdentity follow it when the pass lands */
const refresh = () => (current ? current.refresh() : Promise.resolve());

module.exports = { create, foldPass, settled, pending, refresh, READ_MS };
