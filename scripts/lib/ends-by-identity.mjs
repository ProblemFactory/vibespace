// THE KILL LAW IN A SUITE (主开发 r5980; B-346d's reading, find E): A SUITE SIGNALS A PROCESS ONLY BY ITS PID AND ITS START TIME,
// READ AGAIN AT THE SIGNAL — no exception for a teardown. The integrator's box rows run suites as the user of a real hub: a pid a
// suite recorded, that ended and came back as another process, can be ANY process of that user (a hub, its browsers, a
// conversation). So a suite never hands process.kill a bare pid. Three roads, each proven by src/proc-identity.js (the product's
// own: identity = {pid, starttime (field 22), bootId}; signalIdentity re-reads the start at the signal and signals nothing else):
//   · endChild(child, sig, {group})  — a ChildProcess the suite spawned and STILL HOLDS: the handle is the identity (an unreaped
//     child's pid is never reused; once its 'exit' is in, the pid is not ours and nothing is signalled). {group}: its own process
//     group (-pid), which exists while its leader is unreaped;
//   · procIds(judge) / endIds(ids, sig) — processes FOUND by a scan (their cwd, environ or argv name the suite's own root): the
//     start time is read BEFORE the judgment and again AFTER it (a process kept only when both agree), and again at the signal;
//   · endId({pid, starttime}, sig) — a RECORD that carries its start time (a keeper's record, a stand-in's own state file that
//     wrote it at its birth). A pid with no start time is never signalled: «unknown-identity», said once by proc-identity.
//   · holdGroup(child) / endGroup(record, sig) / signalGroup(record, sig) — a PROCESS GROUP (主开发 r12296, r12450): only through a
//     record holdGroup gave while the handle was unreaped and the child led its own session (spawned detached); never a number.
//     See their own head below.
// scratch.mjs's own rooted ends (endRootedProcesses, endDaemonsOf, endDaemonsAndWait) keep their names and judgments and signal
// by the same identity since this law (their start read before the judgment, again at the signal).
// Test: scripts/test-pid-identity.mjs (the stand-in of a recycled pid, never signalled; the census of the real-driver suites).
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const PI = require('../../src/proc-identity.js');

/** The identity of `pid` NOW (its start time read off /proc) — or null (gone, or no /proc). */
export const idOf = (pid) => PI.identityOf(Number(pid));

/** Signal a recorded identity — only while it is still that very process. → {ok, target?, why?} */
export function endId(id, signal = 'SIGKILL', { group = false } = {}) {
  if (!id || !Number.isInteger(Number(id.pid))) return { ok: false, why: 'unknown-identity' };
  return PI.signalIdentity({ ...id, pid: Number(id.pid) }, signal, { group });
}
/** The birth record a device agent writes at its start (`<state>/agentd.birth`: {pid, start, boot}) → the identity it names, or null: no
 *  record, or one that cannot be read whole. A record with no start names an identity nothing is ever signalled by (主开发 r16474) */
export function agentBirth(stateDir) {
  try { const b = JSON.parse(fs.readFileSync(String(stateDir) + '/agentd.birth', 'utf8')); return PI.identityFromToken(Number(b.pid), String(b.start || ''), String(b.boot || '')); } catch { return null; }
}
/** B-0bd4 U1 (主开发 r6740): a device agent ended by its OWN birth record — `<state>/agentd.birth` ({pid, start, boot}, written by the
 *  agent itself at its start beside its bare pid file) — never by the pid file's number. No record, or a record with no birth ⇒ NOTHING
 *  signalled (it is left to the gate's reaper), said in the answer's why. → {ok, target?, why?} */
export function endAgent(stateDir, signal = 'SIGKILL') {
  let b = null;
  try { b = JSON.parse(fs.readFileSync(String(stateDir) + '/agentd.birth', 'utf8')); } catch { return { ok: false, why: 'no-birth-record' }; }
  if (!b || !b.start || !(Number(b.pid) > 1)) return { ok: false, why: 'no-birth' };
  return endId(PI.identityFromToken(Number(b.pid), String(b.start), String(b.boot || '')), signal);
}
export const endIds = (ids, signal = 'SIGKILL', opts = {}) => (ids || []).map((id) => endId(id, signal, opts)).filter((r) => r.ok).map((r) => r.target);

/** ONE DEADLINE ON A SIGNAL's ROAD (主开发 r7620 (5)): every graced end of this process shares it — hub-boot's endGraced, scratch's
 *  endRootedProcesses, endIdsGraced below. The road's first signal starts it (`signalRoad(budgetMs)`: hub-boot's armed end, a suite's
 *  own signal listener) — the gate's TERM → KILL window is ten seconds —, and each grace then takes only what is left of it less
 *  1.5 s for the rest of the end (`graceOnRoad`). Off the road each grace is its own. */
const ROAD = (globalThis[Symbol.for('vibespace.signal-road')] ||= { end: 0 });   // ONE per process: scratch.mjs reads the same object (it imports nothing of src/)
export const ROAD_BUDGET_MS = 5000, ROAD_KEEP_MS = 1500;
export function signalRoad(budgetMs = ROAD_BUDGET_MS) { if (!ROAD.end) ROAD.end = Date.now() + Math.max(0, Number(budgetMs) || 0); return ROAD.end; }
export function graceOnRoad(graceMs) { const g = Math.max(0, Number(graceMs) || 0); return ROAD.end ? Math.min(g, Math.max(0, ROAD.end - Date.now() - ROAD_KEEP_MS)) : g; }

/** THE GRACE BEFORE THE HARD END, synchronous — for an exit hook (lane bl-windows, 主开发 r7304 / r7311 — the dead display sockets): an
 *  X server ended by SIGKILL leaves its socket and lock behind, one ended by SIGTERM removes them. SIGTERM to each identity, a bounded
 *  SYNCHRONOUS wait (Atomics.wait — an exit hook cannot await) that ENDS the moment every one is gone — no pid, another start time, or
 *  a zombie (a child of this very process nothing reaps inside the hook) — then the hard signal to what still lives, each only while
 *  it is still that process. → the identities that needed the hard signal. */
export function endIdsGraced(ids, { graceMs = 2000, group = false } = {}) {
  const list = (ids || []).filter((id) => endId(id, 'SIGTERM', { group }).ok);
  const alive = (id) => { const now = idOf(id.pid); if (!now || String(now.starttime) !== String(id.starttime)) return false; try { const st = fs.readFileSync(`/proc/${id.pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2)[0] !== 'Z'; } catch { return false; } };
  let live = list;
  const until = Date.now() + graceOnRoad(graceMs);   // r7620 (5): on a signal's road, only what is left of the road's one deadline
  while (live.length && Date.now() < until) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } catch { break; } live = live.filter(alive); }
  for (const id of live) endId(id, 'SIGKILL', { group });
  return live;
}

/** A ChildProcess this suite spawned and still holds — signalled through what the handle proves (see the head). */
export function endChild(child, signal = 'SIGKILL', { group = false } = {}) {
  if (!child || !Number.isInteger(child.pid) || child.exitCode !== null || child.signalCode !== null) return { ok: false, why: 'gone' };
  if (group) { try { process.kill(-child.pid, signal); return { ok: true, target: -child.pid }; } catch { /* leads no group: the child alone */ } }
  try { return child.kill(signal) ? { ok: true, target: child.pid } : { ok: false, why: 'gone' }; } catch { return { ok: false, why: 'gone' }; }
}

// ── THE GROUP's END (主开发 r12296, row B-a2fc, lane bl-tests-a; the design check wf_3221992a-eb6) ─────────────────────────────────
// A process GROUP is signalled only through a RECORD holdGroup gave — never a number:
//   C1 THE RECORD: given ONLY in one synchronous run while the handle is unreaped (exitCode and signalCode both null), its number a whole
//      number above 1, and its stat line reading group = session = that number (a child spawned detached leads its own session). It keeps
//      the leader's START (stat field 22) with its number (主开发 r12366 (1)). Its number, start, handle and root are NOT WRITABLE after
//      holdGroup (r12366 (2)); only `kept` is. Anything else: no record, said by name. Call it in the spawn's own run.
//   C2 THE VIEW: each call that reads /proc for a judgment first proves /proc/self names this very process; another namespace's process
//      file system is refused by name and nothing is signalled.
//   C3 LEADER HELD: while the handle still reads unreaped, the leader's OWN line is read right before the group signal, and again before
//      the polite road's SIGKILL: the same start, and its group still its own number. Else NOTHING is signalled, said (r12366 (1)).
//      WHY: the runtime reaps every exited child before it calls any exit listener, so inside an earlier child's exit listener a leader
//      can be reaped while its handle still reads unreaped; the handle alone is then no proof. A zombie leader reads the same start (it
//      pins the number as a live one does).
//      THE BOUND THAT REMAINS (named, not tested): between that read and the signal, one synchronous step, the leader would have to end,
//      be reaped, every member of its group end too (Linux keeps a number while it is used as a group or session id), the pid counter
//      wrap whole (pid_max), and the number's new holder lead a group of that number.
//   C4 LEADER REAPED: holdGroup's OWN exit listener, prepended, lists every process of session L (src/proc-identity.js membersOf with
//      `sid`: the one walker, its bounds; a cut scan proves nothing and says so) and keeps each identity. After the reap endGroup ends
//      ONLY those, each by identity (its start read the same at the signal); a zombie counts as gone. No snapshot kept: nothing ended,
//      said. Left out, named: a process an orphan forks AFTER the snapshot (the rooted ender and the reaper keep their roads for it).
//      THE BOUND THAT REMAINS (named, not tested): the listener runs after the exit listeners of children reaped in the same pass; in
//      that time session L stays pinned while any member lives; a stranger could be listed only if every member ended, the pid counter
//      wrapped whole and the number's new holder led a session of that number, all inside that one synchronous pass.
//   C5 NEVER group 0 or 1, a negative number from anything but a record, a group whose leader the suite did not spawn: a record not made
//      here is refused; endGroup reads the number above 1 again (a second lock behind the fields that cannot be written).
//   C6 SIGNALS (r12366 (3), r12371): endGroup ENDS a group, so it takes a CLOSED LIST of ending names — SIGTERM, SIGINT, SIGHUP, SIGQUIT
//      and SIGKILL. Nought ('0' too) is REFUSED by name: a probe never ends a group. The number 9 is SIGKILL's equal. Every other name or
//      number (a stop among them: a stop is never followed by a kill) is refused by name, in one sentence, nothing signalled. Each ending
//      name but SIGKILL is a polite end, followed after its grace on the road's one deadline by SIGKILL for what still stands.
//   C7 THE UNDER-KILLS (r12366 (4)), never a wrong kill:
//      SAID at run time — a session member born after the snapshot (C4: left alone, said); another user's member on the snapshot road
//      (C4: not ours, said); a snapshot cut, refused or never kept; another namespace's view; a leader whose line moved (C3).
//      ONLY NAMED here, never said when it happens — a member that left the session by its own setsid (no longer of session L: seen
//      on neither road); a member in a group of its own inside the session while the leader is held (C3 signals group L alone);
//      another user's member on the group road (C3: the kernel skips it and still answers success).
//   C8 THE ONE-SIGNAL ROAD (主开发 r12450): signalGroup(record, name) — ONE named signal of the same closed list, through the same
//      checks (the record, the name, the number above 1, the view, the leader's own line read right before: leaderMoved, shared with
//      endGroup), and NO grace and NO follow-up kill: for a test whose one polite signal is its own subject (a launcher's SIGTERM, a
//      stop it then watches). Its leader reaped: each identity the snapshot kept gets the one signal, by identity, and its ANSWER
//      SAYS TRULY WHICH (r12476 (1)): ok only when a signal was sent; none sent is why 'kept-gone' (every kept identity gone) or
//      'kept-none' (the snapshot kept none); a listing unread at the reap is 'snapshot-unread', nothing signalled; a cut one carries
//      `cut` in the answer. It does not read
//      the session again, so a member born after the snapshot is neither signalled nor said on this road (endGroup's «left» line is
//      endGroup's). Every under-kill of C7 holds for it too.
const GROUP_RECORDS = new WeakSet();
const sayGroup = (m) => { try { process.stderr.write(`  ${m}\n`); } catch { /* said where it can be */ } };
function ownView(procRoot) {
  let self = '';
  try { self = String(fs.readlinkSync(`${procRoot}/self`)); } catch (e) { return { ok: false, why: `${procRoot}/self could not be read (${(e && e.code) || e})` }; }
  return self === String(process.pid) ? { ok: true } : { ok: false, why: `${procRoot}/self names ${self}, not this process ${process.pid} (the process file system of another namespace)` };
}
const waitUntil = (done, ms) => { const until = Date.now() + ms; while (!done() && Date.now() < until) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } catch { break; } } return done(); };
/** C1: the group's record, or null (said by name). `procRoot` / `say`: seams for a stand-in table and its legs. */
export function holdGroup(child, { procRoot = '/proc', say = sayGroup } = {}) {
  const no = (why) => { say(`holdGroup: no record — ${why}`); return null; };
  if (!child || typeof child !== 'object') return no('no handle');
  if (child.exitCode !== null || child.signalCode !== null) return no('the handle is reaped (its exit is in)');
  const L = Number(child.pid);
  if (!Number.isInteger(L) || L <= 1) return no(`its number is not a whole number above 1 (${child.pid})`);
  const view = ownView(procRoot); if (!view.ok) return no(view.why);
  const r = PI.statRest(L, { procRoot });
  if (!r) return no(`the stat line of ${L} could not be read`);
  if (Number(r[2]) !== L || Number(r[3]) !== L) return no(`${L} leads no session of its own (group ${r[2]}, session ${r[3]}): spawn it detached`);
  const start = String(r[19] || '');
  if (!/^\d+$/.test(start)) return no(`the start of ${L} could not be read (${r[19]})`);
  const rec = { kept: null };   // C1 / r12366 (2): only `kept` is written after this run
  Object.defineProperties(rec, { L: { value: L, enumerable: true }, start: { value: start, enumerable: true }, child: { value: child, enumerable: true }, procRoot: { value: procRoot, enumerable: true } });
  GROUP_RECORDS.add(rec);
  child.prependListener('exit', () => {   // C4: holdGroup's own listener, before every other of this handle
    try {
      const v = ownView(procRoot);
      if (!v.ok) { rec.kept = { ids: [], cut: false, refused: v.why }; return; }
      const m = PI.membersOf({ sid: L }, { procRoot });
      rec.kept = { ids: m.map((x) => ({ pid: x.pid, starttime: x.starttime, bootId: x.bootId })), cut: !!(m.scan && m.scan.cut), unread: (m.scan && m.scan.unread) || null };   // r12476 (1): a listing that failed is kept as such
    } catch (e) { rec.kept = null; say(`holdGroup: the snapshot of session ${L} at its leader's reap failed (${(e && e.message) || e}) — nothing of it will be ended`); }
  });
  return rec;
}
/** C6 (r12371): the ENDING names endGroup takes — a closed list. */
export const ENDING_SIGNALS = Object.freeze(['SIGTERM', 'SIGINT', 'SIGHUP', 'SIGQUIT', 'SIGKILL']);
/** C6: a signal's ending NAME, or why it is refused: → { name } | { why, words } */
function signalName(signal) {
  if (signal === 0 || signal === '0') return { why: 'probe', words: 'a signal of 0 is a probe — a probe never ends a group' };
  if (signal === 9) return { name: 'SIGKILL' };
  if (typeof signal === 'string' && ENDING_SIGNALS.includes(signal)) return { name: signal };
  return { why: 'not-an-end', words: `«${String(signal)}» is not a name that ends a group (endGroup takes ${ENDING_SIGNALS.join(', ')}; the number 9 is SIGKILL's equal)` };
}
/** C3 (r12366 (1)): the leader's OWN line, read right before a group signal — '' while it is the one held (the same start, its group
 *  its own number), else why not. ONE check for endGroup and signalGroup. */
function leaderMoved({ L, start, procRoot }) {
  const r = PI.statRest(L, { procRoot });
  if (!r) return `the leader ${L}'s own line is gone (reaped while its handle still reads unreaped)`;
  if (String(r[19]) !== start) return `the number ${L} now carries another start (${r[19]}, held ${start})`;
  if (Number(r[2]) !== L) return `the leader ${L}'s group is now ${r[2]}, not its own number`;
  return '';
}
/** C3 / C4: end the group of a record — by the handle while it is unreaped and the leader's own line is the one held, else ONLY the
 *  snapshot's identities. A polite signal is followed, after its grace on the road's one deadline, by SIGKILL for what still stands.
 *  Never throws. `kill`: a leg's capture. → { ok, by, target, ended: [pids], left: [pids], why } */
export function endGroup(rec, signal = 'SIGKILL', { say = sayGroup, kill = (p, s) => process.kill(p, s), graceMs = 1500 } = {}) {
  const res = { ok: false, by: null, target: null, ended: [], left: [], why: null };
  try {
    if (!rec || !GROUP_RECORDS.has(rec)) { say('endGroup: no record of holdGroup — nothing signalled (the helper takes a record, never a number)'); return { ...res, why: 'no-record' }; }
    const sn = signalName(signal);
    if (!sn.name) { say(`endGroup: ${sn.words} — nothing signalled`); return { ...res, why: sn.why }; }
    const { L, child, procRoot } = rec;
    if (!Number.isInteger(L) || L <= 1) { say(`endGroup: the record's number is not a whole number above 1 (${L}) — nothing signalled`); return { ...res, why: 'no-record' }; }
    const name = sn.name, polite = name !== 'SIGKILL';
    if (child.exitCode === null && child.signalCode === null) {   // C3: the handle, AND the leader's own line read right before
      const view = ownView(procRoot); if (!view.ok) { say(`endGroup: ${view.why} — nothing signalled`); return { ...res, why: 'foreign-view' }; }
      const moved = () => leaderMoved(rec);
      const one = (s) => { const m = moved(); if (m) { say(`endGroup: ${m} — nothing signalled to group ${L}`); return 'moved'; } try { kill(-L, s); return 'sent'; } catch { return 'gone'; } };
      const first = one(name);
      if (first !== 'sent') return { ...res, why: first === 'moved' ? 'leader-moved' : 'gone' };
      if (polite && !waitUntil(() => PI.membersOf({ pgid: L }, { procRoot }).length === 0, graceOnRoad(graceMs)) && child.exitCode === null && child.signalCode === null) {
        if (one('SIGKILL') === 'moved') return { ...res, ok: true, by: 'the handle', target: -L, why: 'leader-moved' };
      }
      return { ...res, ok: true, by: 'the handle', target: -L };
    }
    const view = ownView(procRoot); if (!view.ok) { say(`endGroup: ${view.why} — nothing signalled`); return { ...res, why: 'foreign-view' }; }
    if (!rec.kept) { say(`endGroup: the leader of session ${L} was reaped with no snapshot kept — nothing ended`); return { ...res, why: 'no-snapshot' }; }
    if (rec.kept.refused) { say(`endGroup: the snapshot of session ${L} was refused at the reap (${rec.kept.refused}) — nothing ended`); return { ...res, why: 'no-snapshot' }; }
    if (rec.kept.cut) say(`endGroup: the snapshot of session ${L} at its leader's reap was CUT — it proves nothing of the rest`);
    const sig = (s, ids) => { for (const id of ids) { const r = PI.signalIdentity(id, s, { procRoot, kill }); if (r.ok) { if (!res.ended.includes(id.pid)) res.ended.push(id.pid); } else if (r.why === 'not-ours') say(`endGroup: ${id.pid} of session ${L} is another user's — not ours, not signalled`); } };
    sig(name, rec.kept.ids);
    if (polite) { const standing = () => rec.kept.ids.filter((id) => PI.judge(id, { procRoot }).verdict === 'same'); if (!waitUntil(() => standing().length === 0, graceOnRoad(graceMs))) sig('SIGKILL', standing()); }
    const now = PI.membersOf({ sid: L }, { procRoot });
    for (const m of now) if (!rec.kept.ids.some((k) => k.pid === m.pid && String(k.starttime) === String(m.starttime))) { res.left.push(m.pid); say(`endGroup: left ${m.pid} alone — of session ${L}, not in the snapshot kept at its leader's reap (born after it, or unread then)`); }
    if (now.scan && now.scan.cut) say(`endGroup: the scan of session ${L} now was cut — it proves nothing of the rest`);
    return { ...res, ok: true, by: 'the snapshot' };
  } catch (e) { say(`endGroup: ${(e && e.message) || e} — what was not signalled stands`); return { ...res, why: 'error' }; }
}
/** C8 THE ONE-SIGNAL ROAD (主开发 r12450): ONE named signal of the closed list to the group of a record — the same checks as endGroup,
 *  NO grace and NO follow-up kill. Its leader reaped: each identity its snapshot kept gets the one signal, by identity (the session is
 *  not read again); ok ONLY when one was sent (r12476 (1)). Never throws. `kill`: a leg's capture.
 *  → { ok, by, target, signalled: [pids], cut, why } */
export function signalGroup(rec, signal, { say = sayGroup, kill = (p, s) => process.kill(p, s) } = {}) {
  const res = { ok: false, by: null, target: null, signalled: [], cut: false, why: null };
  try {
    if (!rec || !GROUP_RECORDS.has(rec)) { say('signalGroup: no record of holdGroup — nothing signalled (the helper takes a record, never a number)'); return { ...res, why: 'no-record' }; }
    const sn = signalName(signal);
    if (!sn.name) { say(`signalGroup: ${sn.words} — nothing signalled`); return { ...res, why: sn.why }; }
    const { L, child, procRoot } = rec;
    if (!Number.isInteger(L) || L <= 1) { say(`signalGroup: the record's number is not a whole number above 1 (${L}) — nothing signalled`); return { ...res, why: 'no-record' }; }
    const view = ownView(procRoot); if (!view.ok) { say(`signalGroup: ${view.why} — nothing signalled`); return { ...res, why: 'foreign-view' }; }
    if (child.exitCode === null && child.signalCode === null) {   // C3: the handle, AND the leader's own line read right before
      const m = leaderMoved(rec);
      if (m) { say(`signalGroup: ${m} — nothing signalled to group ${L}`); return { ...res, why: 'leader-moved' }; }
      try { kill(-L, sn.name); } catch { return { ...res, why: 'gone' }; }
      return { ...res, ok: true, by: 'the handle', target: -L };
    }
    if (!rec.kept) { say(`signalGroup: the leader of session ${L} was reaped with no snapshot kept — nothing signalled`); return { ...res, why: 'no-snapshot' }; }
    if (rec.kept.refused) { say(`signalGroup: the snapshot of session ${L} was refused at the reap (${rec.kept.refused}) — nothing signalled`); return { ...res, why: 'no-snapshot' }; }
    if (rec.kept.unread) { say(`signalGroup: the listing of session ${L} could not be read at its leader's reap (${rec.kept.unread}) — nothing signalled`); return { ...res, by: 'the snapshot', why: 'snapshot-unread' }; }
    if (rec.kept.cut) { res.cut = true; say(`signalGroup: the snapshot of session ${L} at its leader's reap was CUT — it proves nothing of the rest`); }
    for (const id of rec.kept.ids) { const r = PI.signalIdentity(id, sn.name, { procRoot, kill }); if (r.ok) res.signalled.push(id.pid); else if (r.why === 'not-ours') say(`signalGroup: ${id.pid} of session ${L} is another user's — not ours, not signalled`); }
    if (!res.signalled.length) return { ...res, by: 'the snapshot', why: rec.kept.ids.length ? 'kept-gone' : 'kept-none' };   // r12476 (1): none sent is no ok
    return { ...res, ok: true, by: 'the snapshot' };
  } catch (e) { say(`signalGroup: ${(e && e.message) || e} — what was not signalled stands`); return { ...res, why: 'error' }; }
}

/** The processes a scan finds — `judge(pid)` true — as identities: the start read before the judgment and after it must agree.
 *  A JUDGE NEVER TESTS A BARE NAME (主开发 r6091 (c)): it tests what only this run made — a scratch path, a namespace or a mark of its
 *  own — because the scan reads every process of this user, a real hub's and its conversations' among them, and only this process
 *  itself is skipped (its parent and ancestors are judged like any other). */
export function procIds(judge, { procRoot = '/proc', self = process.pid } = {}) {
  const out = [];
  let names = []; try { names = fs.readdirSync(procRoot); } catch { return out; }
  for (const d of names) {
    if (!/^\d+$/.test(d)) continue;
    const pid = Number(d);
    if (pid === self) continue;
    const before = idOf(pid);
    if (!before) continue;
    let mine = false; try { mine = !!judge(pid); } catch { mine = false; }
    if (!mine) continue;
    const after = idOf(pid);
    if (after && String(after.starttime) === String(before.starttime)) out.push(before);
  }
  return out;
}


// ── THE CENSUS OF THE LAW (test-pid-identity reads it; its rule lives here, out of the suites' own text) ──
// THE RING: a suite that starts the REAL agent-browser driver (it names the driver door: DRIVER from ./scratch.mjs, the runner's
// driver variable, or the product's binary resolver). In the ring no site of the law's class stands. OUTSIDE THE RING (主开发 r5993):
// a RATCHET, never a sweep — each suite's count of the law's class is held in scripts/fixtures/kill-law-debt.json and may only fall;
// a site above its suite's count is RED (a new one), a suite below it is RED until its row is lowered (cured when next touched).
// THE LAW'S CLASS: process.kill(<a number>, <a signal but 0>) — a pid the suite read from a file, a listing, a port or a record.
// NOT the class: a signal through a child handle the suite holds (`child.kill(…)`, or `process.kill(±child.pid, …)` where `child`
// is bound in that file to a spawn / fork / execFile / exec call: the handle's own pid, unreaped while the handle has no exit),
// an existence probe (signal 0), the identity ends (endId / endIds / endChild here, scratch.mjs's rooted ends), or a process that
// signals ITSELF: the first argument is exactly the words process.pid (主开发 r16016). Its own number is never another's.
export const REAL_DRIVER_RE = new RegExp(["\\{[^}]*\\bDRIVER\\b[^}]*\\} from '\\./scratch\\.mjs'", 'VS_AGENT_BROWSER' + '_BIN', 'binary' + 'Resolver\\('].join('|'));
const SPAWNED_RE = /\b(\w+)\s*=\s*(?:await\s+)?(?:[\w.]+\.)?(?:spawn|fork|execFile|exec)\s*\(/g;
// r12296: the call read in its dotted spelling and in the bracket one (process['kill'](, none in any suite at its opening count)
const KILL_CALL_RE = /process\.kill\(|process\[\s*(['"])kill\1\s*\]\(/g;
// a child process started to END processes by a number or a pattern is a site too (主开发 r6091 M1)
const TOOL_RE = /\b(?:exec|execSync|execFile|execFileSync|spawn|spawnSync)\(\s*(['"`])\s*(?:kill|pkill|killall|fuser)\b/g;
/** The arguments of a call whose `(` ends at `i` (exclusive): split at its top-level commas, brackets balanced, quotes skipped. */
function argsAt(t, i) {
  const out = []; let depth = 0, cur = '', q = null;
  for (let j = i; j < t.length; j++) {
    const c = t[j];
    if (q) { cur += c; if (c === '\\') { cur += t[j + 1] || ''; j++; } else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; cur += c; continue; }
    if (c === '(' || c === '[' || c === '{') { depth++; cur += c; continue; }
    if (c === ')' || c === ']' || c === '}') { if (depth === 0) { out.push(cur.trim()); return out; } depth--; cur += c; continue; }
    if (c === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  return out;
}
/** The signal sites of one file's text: [{ text, cls: 'number' | 'handle' | 'group' | 'self' }] — EVERY `process.kill(` whatever its shape (one
 *  argument — SIGTERM by default — or a pid read inline through nested calls), and every started kill / pkill / killall / fuser. Not a
 *  site of the NUMBER class: the zero probe; the pid off a child handle bound in that file to a spawn / fork / execFile / exec ('handle').
 *  主开发 r16016: 'self' is a pass, and the narrowest one: the first argument, as written, is process.pid and nothing else. A name that
 *  was given it, process.ppid, or any expression that holds it stays a NUMBER; a minus before it is a GROUP. NOT SEEN: this call where
 *  `process` is not node's own. Several suites hand a made-up process to product text (test-job-hub-main, test-discovery-spawn,
 *  test-stop-tree, test-stop-record and others); none of them writes this call in it, and no suite writes process.pid.
 *  主开发 r12299: «handle» is NO PASS any more — a kill call aimed at a handle's plain pid is a lack the law already names, and after the
 *  reap it is a bare number: a class of its own with a ratchet of its own (handleLawCensus, scripts/fixtures/handle-kill-debt.json); its
 *  passes are the handle's own kill method and endChild.
 *  主开发 r12296: a call whose FIRST ARGUMENT BEGINS WITH A MINUS signals a process GROUP: it is 'group', never 'handle' (the census
 *  stripped the minus and passed a handle's group as its own pid), with a ratchet of its own (groupLawCensus); the only passes are
 *  endGroup, signalGroup (r12450) and endChild with group. NOT SEEN, each named (主开发 r12366 (4)): a bound copy of kill (process.kill.bind(…), a
 *  destructured kill), kill reached through another name for process, the call and apply methods of process.kill, the reflect form
 *  (Reflect's apply over process.kill), process.kill with a space before its parenthesis, a kill typed inside a shell string (sh -c with
 *  kill -- -N), the kill program by its full path (/bin/kill): TOOL_RE reads only a program word that IS kill / pkill / killall / fuser.
 *  A negative number built in a variable first (const g = -c.pid; process.kill(g)) reads as a NUMBER site, counted in the kill law's
 *  own ratchet. A RATCHET BY COUNT: a suite may swap one group site for another at the same count (it closes as later slices bring
 *  the rows to nought).
 *  OUTSIDE THE SUITES (this census reads scripts/test-*.mjs only), the files that hold group signals, named: scripts/xpra-window-boot.mjs
 *  (2), scripts/cdp-protocol-fetch.mjs (1), scripts/probes/stream-glass-to-glass.mjs (1) — each aimed at its own spawn handle — and
 *  scripts/fixtures/app-system-driver.cjs (4: it runs only inside the disposable container, test-x-display-leftovers' OUT_OF_REACH);
 *  scripts/ci.mjs's group signals (3) are rows of scripts/pid-identity-census.mjs, the census of src and ci.mjs (its own lines are its
 *  table's text); this file's endChild with group is a pass, its PLANTED strings are text.
 *  PURE. */
export function signalSites(text) {
  const t = String(text), spawned = new Set([...t.matchAll(SPAWNED_RE)].map((m) => m[1])), out = [];
  for (const m of t.matchAll(KILL_CALL_RE)) {
    const a = argsAt(t, m.index + m[0].length);
    if (a.length >= 2 && a[1] === '0') continue;
    const first = String(a[0] || '').replace(/\s+/g, '');
    if (first.startsWith('-')) { out.push({ text: t.slice(m.index, m.index + 80), cls: 'group' }); continue; }   // r12296: a GROUP, never «handle»
    if (a[0] === 'process.pid') { out.push({ text: t.slice(m.index, m.index + 80), cls: 'self' }); continue; }   // r16016: itself, exactly so written
    const h = /^(\w+)\.pid$/.exec(first);
    out.push({ text: t.slice(m.index, m.index + 80), cls: h && spawned.has(h[1]) ? 'handle' : 'number' });
  }
  for (const m of t.matchAll(TOOL_RE)) out.push({ text: t.slice(m.index, m.index + 80), cls: 'number' });
  return out;
}
/** The census over `files` ([[rel, text]]) against `debt` ({rel: count}): → { ring, ringSites, counts, over, under }. PURE. */
export function killLawCensus(files, debt = {}) {
  const out = { ring: [], ringSites: [], counts: {}, over: [], under: [] };
  for (const [rel, text] of files) {
    const n = signalSites(text).filter((s) => s.cls === 'number');
    if (REAL_DRIVER_RE.test(text)) { out.ring.push(rel); for (const s of n) out.ringSites.push(`${rel}: ${s.text}`); continue; }
    if (n.length) out.counts[rel] = n.length;
    const held = Number(debt[rel] || 0);
    if (n.length > held) out.over.push(`${rel}: ${n.length} > ${held} (${n.map((s) => s.text).slice(0, 2).join(' · ')})`);
    else if (n.length < held) out.under.push(`${rel}: ${n.length} < ${held} — lower its row`);
  }
  for (const rel of Object.keys(debt)) if (!files.some(([f]) => f === rel)) out.under.push(`${rel}: no such suite — drop its row`);
  return out;
}
/** 主开发 r12296 / r12299: ONE CLASS's census over `files` ([[rel, text]]) against `debt` ({rel: count}, its opening counts measured over
 *  every suite) — a row a suite, a count that only falls, a new suite at nought: → { counts, over, under }. PURE. The GROUP class
 *  (scripts/fixtures/group-kill-debt.json) and the plain HANDLE pid (scripts/fixtures/handle-kill-debt.json). */
export function classCensus(files, debt = {}, cls = 'group') {
  const out = { counts: {}, over: [], under: [] };
  for (const [rel, text] of files) {
    const g = signalSites(text).filter((s) => s.cls === cls);
    if (g.length) out.counts[rel] = g.length;
    const held = Number(debt[rel] || 0);
    if (g.length > held) out.over.push(`${rel}: ${g.length} > ${held} (${g.map((s) => s.text).slice(0, 2).join(' · ')})`);
    else if (g.length < held) out.under.push(`${rel}: ${g.length} < ${held} — lower its row`);
  }
  for (const rel of Object.keys(debt)) if (!files.some(([f]) => f === rel)) out.under.push(`${rel}: no such suite — drop its row`);
  return out;
}
export const groupLawCensus = (files, debt = {}) => classCensus(files, debt, 'group');
export const handleLawCensus = (files, debt = {}) => classCensus(files, debt, 'handle');
/** The census's planted texts (its controls): a ring suite with a bare signal to a recorded pid, the same through endId. The driver
 *  door's import is BUILT here, never written whole: a closure reader of the gate follows an import spelled in any text (string too). */
const DOOR_IMPORT = 'import { DRIVER } fr' + "om './scr" + "atch.mjs';\n";
export const PLANTED = Object.freeze({
  ringBare: DOOR_IMPORT + "try { process.kill(rec.pid, 'SIGKILL'); } catch { }\n",
  ringCured: DOOR_IMPORT + "endId({ pid: rec.pid, starttime: rec.starttime }, 'SIGKILL');\ntry { process.kill(rec.pid, 0); } catch { }\n",
  outsideNew: "const pid = Number(fs.readFileSync(f, 'utf8'));\nprocess.kill(pid, 'SIGTERM');\n",
  outsideHandle: "const c = spawn('sleep', ['9']);\nprocess.kill(c.pid, 'SIGTERM');\nc.kill('SIGKILL');\n",
  // r16016: a process that signals ITSELF, and what only looks like it (each a NUMBER, the last a GROUP)
  selfPid: "process.kill(process.pid, 'SIGKILL');\nprocess.kill(process.pid);\nprocess['kill'](process.pid, sig);\n",
  selfNot: Object.freeze({
    'a name given process.pid': "const me = process.pid;\nprocess.kill(me, 'SIGKILL');\n",
    'a number read from a file': "process.kill(Number(fs.readFileSync(f, 'utf8')), 'SIGKILL');\n",
    'process.ppid': "process.kill(process.ppid, 'SIGTERM');\n",
    'an expression that ends with it': "process.kill(pid || process.pid, 'SIGTERM');\n",
    'an expression that begins with it': "process.kill(process.pid + 1, 'SIGTERM');\n",
    'parentheses around it': "process.kill((process.pid), 'SIGTERM');\n",
    'the parent\'s own number written into a child\'s text': "const child = `process.kill(${process.pid}, 'SIGTERM')`;\n",
  }),
  selfGroup: "process.kill(-process.pid, 'SIGKILL');\n",
  ringOneArg: DOOR_IMPORT + "process.kill(rec.pid);\n",                                                         // SIGTERM by default
  ringInline: DOOR_IMPORT + "process.kill(Number(fs.readFileSync(path.join(root, 'state', 'agentd.pid'), 'utf8')), 'SIGKILL');\n",
  ringTool: DOOR_IMPORT + "execFileSync('pkill', ['-KILL', '-f', root + '/'], { stdio: 'ignore' });\n",
  // r12296: the GROUP class — a handle's group by its number, the bracket spelling, the two passes, a negative built first (a number)
  groupHandle: "const c = spawn('sleep', ['9'], { detached: true });\nprocess.kill(-c.pid, 'SIGKILL');\n",
  groupBracket: "process['kill'](-pgid, 'SIGTERM');\n",
  groupCured: "const c = spawn('sleep', ['9'], { detached: true });\nconst g = holdGroup(c);\nsignalGroup(g, 'SIGTERM');\nendGroup(g, 'SIGKILL');\nendChild(c, 'SIGKILL', { group: true });\n",
  groupBuiltFirst: "const g = -pgid;\nprocess.kill(g, 'SIGKILL');\n",
  // r12299: the plain HANDLE pid's passes — the handle's own kill method and endChild
  handleCured: "const c = spawn('sleep', ['9']);\nc.kill('SIGTERM');\nendChild(c, 'SIGKILL');\n",
});

/** THE BOX's LAW ON ENVIRONMENTS (主开发 r7706 / r7707 — a suite opens the environment of nothing it did not make): a file that WALKS
 *  the process table (lists /proc, globs /proc/<digits>/environ, or judges through procIds) and opens environments is a SITE; its
 *  count is the occurrences of an environment path in its code (comment lines out). The two shared rooted ends (scripts/scratch.mjs,
 *  scripts/hub-boot.mjs) are narrowed by r7706 — they open no stranger's environment — and are not counted; nor this file (its rule's
 *  own words). Every other walker is a row of scripts/fixtures/environ-walk-debt.json that may only FALL; a new walker is red by
 *  name; a scan that exists to find a LEAKED value is kept by name with its reason (and judges nothing born before the run). */
// r7906: the listing awaited or called back (readdir, fs.promises.readdir) as well as the synchronous one; the folder's literal with or
// without a trailing slash, in any quote (a template literal too); the walkers are read in EVERY scripts folder, .mjs / .js / .cjs
const WALK_RE = /readdir(?:Sync)?\(\s*(?:'\/proc\/?'|"\/proc\/?"|`\/proc\/?`|procRoot\b|PROC\w*)|\/proc\/\[0-9\]\*\/environ|\/proc\/\*\/environ|\bprocIds\(/;
export const ENVIRON_ENDERS = Object.freeze(['scripts/scratch.mjs', 'scripts/hub-boot.mjs', 'scripts/lib/ends-by-identity.mjs']);
export function environWalkSites(text) {
  const code = String(text).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
  return WALK_RE.test(code) ? (code.match(/\/environ\b/g) || []).length : 0;
}
/** → { counts: {file: n}, over: [], under: [], stale: [] } against `debt` = {file: {n, box, why, kept?}} — over: a walker beyond its
 *  row (or a NEW one); under: cured below its row (lower it); stale: a row whose file walks no more (remove it). */
export function environWalkCensus(files, debt = {}) {
  const out = { counts: {}, over: [], under: [], stale: [] };
  for (const [rel, text] of files) {
    if (ENVIRON_ENDERS.includes(rel)) continue;
    const n = environWalkSites(text);
    if (n) out.counts[rel] = n;
    const held = Number((debt[rel] && debt[rel].n) || 0);
    if (n > held) out.over.push(`${rel}: ${n} > ${held}${held ? '' : ' (a NEW walker of the process table opening environments)'}`);
    else if (n < held) out.under.push(`${rel}: ${n} < ${held} — lower its row${n ? '' : ' (it walks no more: remove its row)'}`);
  }
  for (const rel of Object.keys(debt)) if (!files.some(([f]) => f === rel)) out.stale.push(`${rel}: no such file — remove its row`);
  return out;
}
/** B-1279 (主开发 r8052): THE CEILING — the environment walkers' table as it stood when B-1279 began (the next train's tip a5140f6ba,
 *  40 rows, 75 sites). The table may only FALL: a row above its ceiling, or a row the ceiling never held, is red by name. A row cured
 *  away goes to ENVIRON_LEFT by name in the same commit, and A ROW THAT LEFT CANNOT COME BACK: a file both a row and left is red, and
 *  every ceiling file is a row or left (never quietly neither). The ceiling itself is never raised and never edited. */
// NAMES WITHOUT THEIR scripts/ FOLDER (B-1279): ci.mjs LITERAL_INPUT reads every quoted scripts/ path of a scripts/ file as
// that file's input, and this module is loaded by more than 60 heavy suites — quoted paths here made every suite named below
// (and ci-remote.mjs's own ci.mjs) part of the shared harness (test-reach-model). environCeiling compares names without it.
export const ENVIRON_CEILING = Object.freeze({
  'ci-remote.mjs': 1,
  'measure-browser-windows.mjs': 1,
  'measure-dialog-hold.mjs': 1,
  'test-app-display-secrets-chrome.mjs': 1,
  'test-browser-bind-stall.mjs': 1,
  'test-browser-continuity.mjs': 5,
  'test-browser-dialog-chrome.mjs': 1,
  'test-browser-environment-measure.mjs': 1,
  'test-browser-ephemeral-life.mjs': 1,
  'test-browser-ephemeral-wired.mjs': 1,
  'test-browser-ephemeral.mjs': 2,
  'test-browser-human-ui.mjs': 1,
  'test-browser-live-fit.mjs': 2,
  'test-browser-live-input.mjs': 1,
  'test-browser-live-ui.mjs': 2,
  'test-browser-live.mjs': 8,
  'test-browser-mediation-chrome.mjs': 9,
  'test-browser-paired-scope.mjs': 1,
  'test-browser-passkey-chrome.mjs': 1,
  'test-browser-profiles.mjs': 1,
  'test-browser-rejudge.mjs': 4,
  'test-browser-resources.mjs': 2,
  'test-browser-share.mjs': 1,
  'test-browser-takeover-queue-ui.mjs': 2,
  'test-browser-unresponsive.mjs': 1,
  'test-browser-x-picture.mjs': 1,
  'test-dead-bridge.mjs': 1,
  'test-desktop-app-keeper.mjs': 4,
  'test-desktop-app-window.mjs': 1,
  'test-desktop-remote.mjs': 1,
  'test-device-install-check.mjs': 1,
  'test-exit-forensics.mjs': 1,
  'test-hub-boot.mjs': 5,
  'test-integration-toggle.mjs': 1,
  'test-mount-daemon-start.mjs': 1,
  'test-reset-credit-ui.mjs': 1,
  'test-tailnet-reach-chrome.mjs': 1,
  'test-window-dialog.mjs': 1,
  'test-window-drag-ui.mjs': 2,
  'test-writer-sweep.mjs': 1,
});
/** the rows cured away (B-1279), by name — only ever grows */
export const ENVIRON_LEFT = Object.freeze([
  'test-browser-rejudge.mjs',   // B-1279 (1): ended by its fake's recorded identities
  'test-mount-daemon-start.mjs',   // B-1279 (1): its stand-in's recorded pids
  'test-browser-resources.mjs',   // B-1279, record 3112 (主开发 r8251 (B) / r8629 / r8720): named by its records and its daemons' own sockets, no environment opened
  'test-browser-ephemeral-life.mjs',   // B-1279 re-formed (3): every kind by the run's own records and trees (keeper records, the driver's answer, children held), its verdict line
  'test-browser-ephemeral-wired.mjs',   // B-1279 re-formed (4): every kind by the run's own records and trees (the hub keeper's records, the driver's answer, children held), its verdict line
  'test-browser-bind-stall.mjs',   // B-1279 re-formed (5): every kind by the run's own facts (its Chrome's handle and children, the driver's answer per session), its verdict line
  'test-browser-share.mjs',   // B-1279 re-formed (6): every kind by the run's own facts (the keepers' records, each lease's daemon by the driver's answer, children held), its verdict line
  'test-browser-dialog-chrome.mjs',   // B-1279 re-formed (7): every kind by the run's own facts (each world's keeper records, each lease's daemon by the driver's answer, children held), its verdict line
  'test-tailnet-reach-chrome.mjs',   // B-1279 re-formed (8): every kind by the run's own facts (its Chromes by handle with their children, the leg's daemon by the driver's answer with its tree), its verdict line
  'test-browser-live-fit.mjs',   // B-1279 re-formed (9): every kind by the run's own facts (the hub's tree, its keeper's records and session metas, the client's tree), its verdict line
  'test-browser-paired-scope.mjs',   // B-1279 re-formed (10): every kind by the run's own facts (its Chrome's handle and children, each world's, lease's and the paired agent's daemon by the driver's answer), its verdict line
  'test-browser-x-picture.mjs',   // B-1279 re-formed (11): every kind by the run's own facts (the hub's tree, its keeper's, desktop, VNC records and session metas, the viewers' trees), its verdict line
  'test-browser-human-ui.mjs',   // B-1279 re-formed (12): every kind by the run's own facts (the hub's tree, its keeper's, desktop, VNC records and session metas read every second, the suite's Chromes), its verdict line
  'test-browser-live.mjs',   // B-1279 re-formed (13): every kind by the run's own facts (every keeper's records read every second, the hubs' and clients' trees, each session's daemon by the driver's answer, the fake daemons' records), its verdict line
  'test-browser-mediation-chrome.mjs',   // B-1279 re-formed (14): every kind by the run's own facts (each world's keeper records read every second into its own set, the driver's answers over the run's socket folders, the Chromes' trees), its verdict line
  'test-browser-live-input.mjs',   // B-1279 re-formed (15): every kind by the run's own facts (each world's hub tree, keeper, desktop, VNC records and session metas read every second, the suite's Chromes), its verdict line
  'test-reset-credit-ui.mjs',   // B-1279 (5): its stub known by the stub's own log lines (pid, start, mode)
  'test-browser-live-ui.mjs',   // B-1279 (6): the fake CLI's own pid record; the shared end over its roots
  'test-browser-takeover-queue-ui.mjs',   // B-1279 (6): the same
  'measure-dialog-hold.mjs',   // B-1279 (14): the lease's daemon named by the driver's own session info
  'test-window-dialog.mjs',   // B-1279 (14): its private bus's portal — since r9407 by the bus's own answer (GetConnectionUnixProcessID)
  'test-exit-forensics.mjs',   // B-1279 (14): the keeper's processes by the keeper's own records
  'test-desktop-app-window.mjs',   // B-1279 (15): the server's own record of its Xvnc; the servers' trees on our display
  'test-desktop-remote.mjs',   // B-1279 (15): the device's own session record and those processes' trees
  'test-window-drag-ui.mjs',   // B-1279 (15): the server's own app record and trees; the fake CLI's own pid record
  'ci-remote.mjs',   // B-1279 (16): the teardown by the run's own session record, cwd and argv under the snapshot — no environment
  'test-browser-unresponsive.mjs',   // B-1279 (17): its daemon's children from that daemon's own task entries (no scan of /proc)
  'measure-browser-windows.mjs',   // B-1279 (18): each lease's daemon named by the driver's own session info
  'test-browser-profiles.mjs',   // B-1279 (18): «launched nothing» by the driver's session info and no socket under its roots
  'test-browser-environment-measure.mjs',   // B-1279 (18): the Chrome by lineage of the daemon the driver names
  'test-browser-passkey-chrome.mjs',   // B-1279 (18): the keeper's recorded browser; the Xvfb among its ancestors' children
  'test-dead-bridge.mjs',   // B-1279 (19): a job's processes by its wrapper's own pid record and that tree
  'test-integration-toggle.mjs',   // B-1279 (19): the dtach master as the parent of the wrapper its meta records
  'test-writer-sweep.mjs',   // B-1279 (19): a word in a message, never an environment read (reworded)
  'test-browser-ephemeral.mjs',   // B-1279 (20): the browsers on a directory among the run's own processes and its fake's records
  'test-browser-continuity.mjs',   // B-1279 (21): the fake CLI's own pid record; the red's diagnostics from the session's own meta
  'test-desktop-app-keeper.mjs',   // B-1279 (24, r8109): the run's own processes — its tree, the stores' recorded parts, the fixtures' own records
]);
/** → { above, unheld, back, lost }: `debt` = the table {file: {n, …}}; each a list of named reds (empty = the ceiling holds) */
export function environCeiling(debt = {}, { ceiling = ENVIRON_CEILING, left = ENVIRON_LEFT } = {}) {
  const out = { above: [], unheld: [], back: [], lost: [] };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // every name compared without its scripts/ folder: the table's rows carry it, the ceiling and the left list do not (above)
  const B = (f) => String(f).replace(/^scripts\//, '');
  const C = Object.fromEntries(Object.entries(ceiling || {}).map(([f, n]) => [B(f), n]));
  const D = Object.fromEntries(Object.entries(debt || {}).map(([f, r]) => [B(f), r]));
  const gone = new Set((left || []).map(B));
  for (const [rel, row] of Object.entries(D)) {
    const n = Number((row && row.n) || 0);
    if (!has(C, rel)) out.unheld.push(`${rel}: a row the ceiling never held — no new row is admitted (cure the walker instead)`);
    else if (n > Number(C[rel])) out.above.push(`${rel}: ${n} > its ceiling ${C[rel]}`);
    if (gone.has(rel)) out.back.push(`${rel}: a row that LEFT the table cannot come back`);
  }
  for (const rel of Object.keys(C)) if (!has(D, rel) && !gone.has(rel)) out.lost.push(`${rel}: neither a row nor left — a cured row goes to ENVIRON_LEFT by name`);
  for (const rel of gone) if (!has(C, rel)) out.unheld.push(`${rel}: left, but never a row of the ceiling`);
  return out;
}
/** r7707 (3): BORN SINCE THIS RUN — a value the run made (a planted key) can only stand in a process whose start (stat field 22) is
 *  no earlier than the run's own; a leak scan judges nothing older (it never opens a person's processes that predate the run). */
const RUN_START = (() => { try { const st = fs.readFileSync('/proc/self/stat', 'latin1'); return Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[19]) || 0; } catch { return 0; } })();
export function bornSinceRun(pid, procRoot = '/proc') { try { const st = fs.readFileSync(`${procRoot}/${pid}/stat`, 'latin1'); return Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[19]) >= RUN_START; } catch { return false; } }
export const ENVIRON_PLANTED = Object.freeze({
  walker: "for (const d of fs.readdirSync('/proc')) { try { if (fs.readFileSync(`/proc/${d}/environ`, 'utf8').includes(mark)) out.push(d); } catch { } }\n",
  ownChild: "const c = spawn('sleep', ['9']);\nconst env = fs.readFileSync(`/proc/${c.pid}/environ`, 'utf8');\n",
  // r7906: the shapes the census once missed — an awaited listing, and a trailing-slash literal in a template
  awaited: "for (const d of await fs.promises.readdir('/proc')) { try { if ((await fs.promises.readFile(`/proc/${d}/environ`, 'utf8')).includes(mark)) out.push(d); } catch { } }\n",
  slashed: "for (const d of fs.readdirSync(`/proc/`)) { try { if (fs.readFileSync(`/proc/${d}/environ`, 'utf8').includes(mark)) out.push(d); } catch { } }\n",
});
