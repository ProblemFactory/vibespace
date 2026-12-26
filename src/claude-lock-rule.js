'use strict';
// WHICH LOCK OF A CLAUDE IS A TERMINAL'S OWN: ONE RULE, for the hub's own computer (src/claude-lock-capture.js, which hands these on)
// and for a paired machine, whose own agent asks it there (row B-8656). The agent is signed and carries this file, so nothing is asked
// for here at its load, and later nothing but files that agent carries already. The upper half is the rule, PURE but for who a process
// is (src/cli-identity.js); the lower half is a paired machine's: its lock folders read once for every terminal that is asked about, and
// one answer in one closed shape.
//
// THE ANSWER NAMES A CONVERSATION'S ID, and never a path, a user or what another program's lock says.
const path = require('path');

/** PURE: which lock is this session's? `locks` = parsed lock objects (any
 *  order). `pidDepth(pid)` = how many parent hops from that pid reach THIS
 *  session's wrapper (0 / falsy = not ours, dead, or unknown). `isWriter(lock)`
 *  (captureLockId passes `lockWrittenByItsPid`) is asked only of a lock that
 *  already descends from the wrapper — the descendant may be any child of the
 *  CLI. No witness ⇒ null: a lock is never picked by cwd or by clock.
 *  TWO STEPS, IN THIS ORDER (round 4, reproduced on a scratch upgrade): first
 *  the NEAREST live wrapper-descendant lock written by its pid — that lock IS
 *  the session's CLI (a tie is refused: null, the chain asks again); only then
 *  is it judged: the fork seed (`excludeId`), an id another session holds
 *  (`claimed`) or a file older than the session (`createdAt`) ⇒ null. An
 *  UNREADABLE nearest lock (`{pid, unreadable}` from readClaudeLocks, still
 *  asked `isWriter` — with no procStart the pid must be a claude) is no answer
 *  this step either (round 5), never a reason to judge the next one down. The old
 *  one-pass filter skipped the excluded depth-1 lock and let a DEEPER one win:
 *  a restored record misread as a pending fork (its OWN id as the seed) took
 *  the lock of a `claude -p` its Bash tool ran and persisted that foreign id.
 *  A deeper lock is a child of the CLI, never the CLI — no exclusion falls
 *  through to it. */
function pickClaudeLock({ locks, createdAt, claimed, excludeId = null, pidDepth, isWriter = null, onSeed = null, onNearest = null }) {
  if (typeof pidDepth !== 'function') return null;
  const t0 = Number(createdAt) || 0;
  let best = null, bestDepth = Infinity, tie = false;
  for (const l of locks || []) {
    if (!l) continue;
    const unreadable = !!l.unreadable || typeof l.sessionId !== 'string' || !l.sessionId;
    if (unreadable && !Number.isInteger(Number(l.pid))) continue;
    const d = Number(pidDepth(l.pid)) || 0;
    if (d <= 0) continue;
    if (isWriter && !isWriter(l)) continue; // the live pid must be the process that WROTE this file (round 3)
    if (d < bestDepth) { best = l; bestDepth = d; tie = false; }
    else if (d === bestDepth && l.sessionId !== best.sessionId) tie = true; // a placeholder's missing id differs from any real one
  }
  if (onNearest) onNearest(best, tie);   // which one was judged, whatever comes of it (a paired machine says why it names none)
  if (!best || tie) return null;
  // round 5: the nearest lock exists but could not be read (torn mid-rewrite)
  // ⇒ no answer this step; the lock below it is a child's, never judged.
  // (The start floor below would refuse a placeholder too — it has no
  // startedAt — but the rule is stated here, not inherited from that one.)
  if (best.unreadable || typeof best.sessionId !== 'string' || !best.sessionId) return null;
  // the CLI's own lock, judged — never skipped in favour of a deeper one (round 4)
  if (onSeed && excludeId && best.sessionId === excludeId && Number(best.startedAt) >= t0) onSeed(best); // the fork proof's sighting (forkResumedParent)
  if (excludeId && best.sessionId === excludeId) return null;
  if (claimed && claimed.has(best.sessionId)) return null;
  if (!(Number(best.startedAt) >= t0)) return null;
  return best.sessionId;
}

/** The ownership walk: pid → its parents, up to `maxHops`, looking for the
 *  session's wrapper. A dead or unreadable pid answers 0 (liveness is part of
 *  the witness). `readPpid` is src/cli-identity.js's (procfs, or ONE ps table). */
function wrapperDepthOf(wrapperPid, readPpid, maxHops = 8) {
  const w = Number(wrapperPid);
  return (pid) => {
    let p = Number(pid);
    if (!Number.isInteger(w) || w <= 1 || !Number.isInteger(p) || p <= 1 || p === w) return 0;
    for (let d = 1; d <= maxHops; d++) {
      const q = readPpid(p);
      if (q == null || !Number.isInteger(q)) return 0;
      if (q === w) return d;
      if (q <= 1) return 0;
      p = q;
    }
    return 0;
  };
}

/** IS THE LIVE PID THE PROCESS THAT WROTE THIS LOCK? (round 3, reproduced:
 *  a stale lock under a pid name that now belongs to a `sleep` the CLI ran
 *  descends from the wrapper, starts inside the window, and was adopted — a
 *  restored pending fork cleared its flag on it.) The §4 rule, the one
 *  session-store's isLockClaude applies to discovery: the CLI stamps its own
 *  `/proc/<pid>/stat` field 22 into `procStart` (verified byte-equal on live
 *  locks), so where the lock carries it and the pid is readable they MUST be
 *  equal — a re-used pid name cannot fake a start instant; with no usable
 *  procStart (a macOS lock writes `procStartFt`; an older CLI none) the pid
 *  must BE a claude by cli-identity's one predicate. Pure /proc reads — no
 *  spawn per lock (the fork-tax law). */
function lockWrittenByItsPid(lock, { procStartOf, isCli } = {}) {
  const pid = Number(lock && lock.pid);
  if (!Number.isInteger(pid) || pid <= 1) return false;
  const ci = (procStartOf && isCli) ? null : require('./cli-identity');
  const startOf = procStartOf || ci.procStartTicks;
  const cli = isCli || ci.isCliProcess;
  const want = lock.procStart != null && /^\d+$/.test(String(lock.procStart)) ? String(lock.procStart) : null;
  if (want) {
    const have = startOf(pid);
    if (have != null) return String(have) === want;
  }
  return !!cli(pid, 'claude');
}

// ── A PAIRED MACHINE'S HALF (row B-8656) ──────────────────────────────────
// Its agent keeps, for each terminal it opened, the program at its root as the kernel names it: { pid, start } (discovery-facts
// ownRootsTable). A program is that terminal's own where its parents lead to that very root; the start is asked beside each number, and
// is no later than that of the program below it: a number that was used again is another program.
const LOCK_BYTES = 64 * 1024, LOCKS_MAX = 5000, HOPS_MAX = 8, BEGAN_MS = 8000;
const TOKEN_RE = /^l\d{1,20}$/, ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ticksOf = (start) => Number(String(start).slice(1));
/** one process as this machine's kernel names it → { ppid, start } · null: it is not there, or has ended */
function statHere(pid) {
  const r = require('./proc-identity.js').statRest(pid);
  return r && r[19] && r[0] !== 'Z' && r[0] !== 'X' ? { ppid: Number(r[1]) || 0, start: 'l' + r[19] } : null;
}
/** THE LOCKS THAT LIVE, read once for everybody → { whole, rows: [{ pid, start, chain: [{ pid, start }, the nearest first], id, startedAt, since, cwd, dir } | { …, unreadable }] }. WHOSE A LOCK IS stands on both sides of its read: the
 *  process is asked before the file and after it, and one that ended or changed hands between the two has no row (主开发 r17851). `whole`: every folder was read to its end (one that is not there has none) */
async function lockRowsOf(dirs, { statOf = statHere, fsp = require('fs').promises, isCli = null } = {}) {
  const rows = []; let whole = true;
  for (const dir of [...new Set(dirs)]) {
    let names = [];
    try { names = (await fsp.readdir(dir)).filter((f) => /^\d{1,10}\.json$/.test(f)); } catch (e) { if (!e || e.code !== 'ENOENT') whole = false; continue; }
    if (names.length > LOCKS_MAX) { whole = false; names = names.slice(0, LOCKS_MAX); }
    for (const name of names) {
      const pid = Number(name.slice(0, -5)), before = statOf(pid); if (!before) continue;
      let l = null;
      try { const fp = path.join(dir, name), st = await fsp.stat(fp); l = st.isFile() && st.size <= LOCK_BYTES ? JSON.parse(await fsp.readFile(fp, 'utf8')) : null; } catch (e) { if (e && e.code === 'ENOENT') continue; }
      const now = statOf(pid); if (!now || now.start !== before.start) continue;
      const said = l && typeof l === 'object' && typeof l.sessionId === 'string' && ID_RE.test(l.sessionId) ? l : null;
      if (said && Number.isInteger(said.pid) && said.pid !== pid) continue;   // it names another process than its own name does
      if (!lockWrittenByItsPid({ pid, procStart: said ? said.procStart : null }, { procStartOf: () => now.start.slice(1), isCli: isCli || require('./cli-identity').isCliProcess })) continue;
      const chain = [];
      for (let p = now.ppid, under = now.start; p > 1 && chain.length < HOPS_MAX;) { const st = statOf(p); if (!st || ticksOf(st.start) > ticksOf(under)) break; chain.push({ pid: p, start: st.start }); under = st.start; p = st.ppid; }
      rows.push({ pid, start: now.start, chain, dir, ...(said ? { id: said.sessionId, startedAt: Number(said.startedAt) || 0, since: Number(said.sessionSince) > 0 ? Number(said.sessionSince) : null, cwd: typeof said.cwd === 'string' ? said.cwd : '' } : { unreadable: true }) });
    }
  }
  return { whole, rows };
}
/** PURE — WHICH OF THEM IS THIS TERMINAL'S, by the one rule above. `root` = { pid, start } as recorded at its open, `openedAt` = when (ms, this machine's clock) → { state: 'own', row } · 'ambiguous': two as near as each other · 'unread': the nearest
 *  cannot be read just now, or a folder was not read to its end and none was found · 'none' */
function ownLockOf(root, openedAt, { whole, rows }) {
  const at = new Map(), same = (a) => a.pid === root.pid && a.start === root.start;
  for (const r of rows) { const d = same(r) ? 1 : r.chain.findIndex(same) + 2; if (d > 1 || same(r)) at.set(r, d); }   // (the root itself is one where its shell became the program)
  let near = null, two = false;
  const id = pickClaudeLock({ locks: [...at.keys()].map((r) => ({ ...r, sessionId: r.id, row: r })), createdAt: openedAt, claimed: null, pidDepth: (pid) => { for (const [r, d] of at) if (r.pid === pid) return d; return 0; }, onNearest: (l, tie) => { near = l; two = tie; } });
  if (two) return { state: 'ambiguous' };
  if (id) return { state: 'own', row: near.row };
  return { state: (near && near.unreadable) || (!near && !whole) ? 'unread' : 'none' };
}
/** DID THAT CONVERSATION BEGIN IN THE TERMINAL: by where its CLI writes it, judged by the one reader of that (session-store transcriptBegunSince), over the folder its lock stands in → { began: true | false | null, bornAt? (when that file was made), why?, at? } */
async function beganSince(row, openedAt, { began = null, walks = new Map(), later = setTimeout, drop = clearTimeout } = {}) {
  const out = { began: null }, born = {}, SS = began ? null : require('./session-store.js'), home = path.dirname(row.dir), projects = path.join(home, 'projects');
  const index = () => { if (!walks.has(home)) walks.set(home, SS.claudeTranscriptIndex({ projectsRoot: projects, remoteRoot: '' })); return walks.get(home); };   // one walk of a home's conversations for all who ask, and no other machine's copies
  const ask = began || ((id, cwd, since, because, birth) => SS.transcriptBegunSince(id, cwd, since, { because, birth, index, configDir: home, homeConfig: home, pathOf: (x, c) => (x && c ? path.join(projects, SS.cwdToProjectDir(c), x + '.jsonl') : null) }));
  let t = null;
  const said = await Promise.race([Promise.resolve().then(() => ask(row.id, row.cwd, openedAt, (kind, at) => { out.why = kind; if (Number(at) > 0) out.at = Math.round(Number(at)); }, (at) => { born.bornAt = Math.floor(Number(at)); })).catch(() => null), new Promise((r) => { t = later(() => r(null), BEGAN_MS); })]);
  drop(t);
  return typeof said === 'boolean' ? { began: said, ...born } : out;
}
/** THE CHILD'S WHOLE WORK (agentd --claude-locks-child): `asks` = [[pid, start, openedAt, dirs of its home's locks, were they all told], …] → [{ pid, start, state, cid?, since?, by?: [pid, start], began?, bornAt?, why?, at? }], in the same order. A home whose folder
 *  could not be told is not read whole */
async function answersOf(asks, io = {}) {
  const read = await lockRowsOf(asks.flatMap((a) => a[3]), io), walks = new Map();
  return Promise.all(asks.map(async ([pid, start, openedAt, dirs, told]) => {
    const v = ownLockOf({ pid, start }, openedAt, { whole: read.whole && told === true, rows: read.rows.filter((r) => dirs.includes(r.dir)) });
    return { pid, start, state: v.state, ...(v.row ? { cid: v.row.id, since: v.row.since, by: [v.row.pid, v.row.start], ...(await beganSince(v.row, openedAt, { ...io, walks })) } : {}) };
  }));
}
/** …and what the agent reads of its child's line, whatever it printed → Map('pid start' → that answer) | null: not known */
function answersRead(v) {
  if (!Array.isArray(v)) return null;
  return new Map(v.filter((a) => a && Number.isInteger(a.pid) && TOKEN_RE.test(String(a.start))).map((a) => [`${a.pid} ${a.start}`, a]));
}
/** IS THAT PROGRAM STILL THERE, asked as the answer goes out (off the loop): the same number and the same start */
async function stillThere(by, { readFile = (f) => require('fs').promises.readFile(f, 'utf8') } = {}) {
  if (!Array.isArray(by) || !Number.isInteger(by[0]) || !TOKEN_RE.test(String(by[1]))) return false;
  try { const t = String(await readFile(`/proc/${by[0]}/stat`)), r = t.slice(t.lastIndexOf(')') + 2).split(' '); return 'l' + r[19] === by[1] && r[0] !== 'Z' && r[0] !== 'X'; } catch { return false; }
}
/** WHAT CROSSES THE LINK, whatever stands behind it: { state, cid (that conversation: `id` is the request's own number there), since, began, bornAt?, why?, at?, openedAt }. `state` 'own' · 'ambiguous' · 'unread' · 'none' · 'no-procfs' (nobody can tell on this machine) · 'not-held' (this agent opened no terminal of
 *  that name, or holds it no more); `since` = when its program went on with this id (a clear, a branch), null: it started with it; `began` = did that conversation begin in this terminal, null: not known (`why`); `bornAt` = when its file was
 *  made, where it is written yet; `openedAt` = when this agent opened that terminal: all by this machine's clock. PURE */
const STATES = new Set(['own', 'ambiguous', 'unread', 'none', 'no-procfs', 'not-held']), WHYS = new Set(['no-birth', 'birth-moves']);
const ms = (v) => (Number.isSafeInteger(v) && v > 0 ? v : null);
function answerOf(a) {
  const state = a && STATES.has(a.state) ? (a.state === 'own' && !(typeof a.cid === 'string' && ID_RE.test(a.cid)) ? 'unread' : a.state) : 'unread', own = state === 'own';
  return { state, cid: own ? a.cid : null, since: own ? ms(a.since) : null, began: own && typeof a.began === 'boolean' ? a.began : null, ...(own && typeof a.began === 'boolean' && ms(a.bornAt) ? { bornAt: a.bornAt } : {}), ...(own && typeof a.began !== 'boolean' && WHYS.has(a.why) ? { why: a.why, ...(ms(a.at) ? { at: a.at } : {}) } : {}), openedAt: ms(a && a.openedAt) };
}
/** THE AGENT'S ONE WALK for every terminal that a hub waits for → walk(): Promise of a Map of answersRead, null: not known. `roots()` = its records of the terminals it opened (discovery-facts ownRootsTable: { birth, openedAt }, `askedAt` = when a hub asked last), `keeper` = discovery-facts
 *  ownWalkKeeper (one child at a time, its answer kept five seconds), `readApart(asks, cb)` starts the child that runs answersOf over that list. WHICH FOLDERS: the locks of `home`, of the folder that the agent's own environment names for Claude (`envDir`), and of the one that the login shell
 *  names (`loginDir()`, null: it did not answer; a start goes through that shell), asked once for a terminal, and again where not all of them could be told: what is not found then is «not read», never «none» */
const ASKED_MS = 2 * 60 * 1000, ASKED_MAX = 250;   // those a hub waits for now (it asks every half a minute at the slowest); their list is one word of the child's environment
function agentWalk({ roots, keeper, readApart, home, envDir = '', loginDir, now = Date.now, gather = () => new Promise((r) => setTimeout(r, 50)) }) {   // (`gather`: all that a hub asks about in one step are in one list)
  const homesOf = (rec) => rec.homes || (rec.homes = Promise.resolve().then(loginDir).catch(() => null).then((said) => {
    const named = [envDir, said].map((d) => String(d || '').trim()).filter(Boolean), told = said !== null && named.every((d) => path.isAbsolute(d));
    if (!told) rec.homes = null;
    return [[...new Set([path.join(home, '.claude'), ...named.filter((d) => path.isAbsolute(d))].map((d) => path.join(path.normalize(d), 'sessions')))], told];
  }));
  const list = async () => {
    await gather(); const out = [];
    for (const r of roots().filter((x) => now() - (x.askedAt || 0) < ASKED_MS).slice(-ASKED_MAX)) { const birth = await Promise.resolve(r.birth).catch(() => null); if (birth) out.push([birth.pid, birth.start, r.openedAt, ...await homesOf(r)]); }
    return out;
  };
  return keeper({ read: answersRead, now, runChild: (cb) => { list().then((asks) => readApart(asks, cb)).catch(cb); } });
}
/** THE AGENT'S ANSWER for one terminal: `rec` = its record of it (null: it holds none for this hub), `walk()` = the one walk of the machine, joined or kept (a Map of answersRead, null: not known). A program that ended between that walk and now
 *  is none (主开发 r17851) */
async function answerFor(rec, { walk, platform = process.platform, still = stillThere }) {
  const say = (a) => answerOf({ ...a, openedAt: rec ? rec.openedAt : null });
  if (!rec) return say({ state: 'not-held' });
  let birth = null; try { birth = await rec.birth; } catch { }
  if (!birth) return say({ state: platform === 'linux' ? 'unread' : 'no-procfs' });
  const all = await walk(), a = all && all.get(`${birth.pid} ${birth.start}`);
  if (!all) return say({ state: 'unread' });
  if (!a) return say({ state: 'unread' });   // (that walk was out already when it was asked about: nobody looked for it yet)
  return say(a.state === 'own' && !(await still(a.by)) ? { state: 'none' } : a);
}

module.exports = { pickClaudeLock, wrapperDepthOf, lockWrittenByItsPid, lockRowsOf, ownLockOf, answersOf, answersRead, agentWalk, answerOf, answerFor, stillThere, LOCKS_MAX, HOPS_MAX };
