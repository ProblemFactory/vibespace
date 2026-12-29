'use strict';
/**
 * WHAT A STOPPED TURN'S COMMAND TOOL LEFT RUNNING (B-69a7, lane lg-rewind 2026-11-19; 主开发's rulings 09:50Z + round wz421di05)
 * — a FACT ABOUT A MACHINE, read where it lives: this machine (the hub) and a paired one (the device agent's READ-ONLY op; a
 *   person's press there is that agent's act left-behind-end, the same endListed — B-69a7 (b)
 * 'left-behind'), ONE implementation. MEASURED (claude 2.1.322, read as bytes): at a Stop the CLI kills the command's whole
 * process GROUP and every descendant linked to it by parent (SIGKILL) — what survives was RE-PARENTED away first (a double
 * fork, `setsid … &`). So the read is not «the tree below the CLI» but THE CONVERSATION'S OWN ENV MARK:
 *   · `mark` = CLAUDE_WEBUI_SESSION_ID=<conversation id> in the process's environ, nothing else (never a probe of another
 *     variable) — never another conversation's;
 *   · THE CONVERSATION'S OWN CHAIN IS KNOWN BY RECORD or nothing is said but «could not be read» (`own-unknown`, no row, no
 *     door): the pids its records name (`records`: the hub's wrapper meta; a paired machine's keeper / pipe-session meta —
 *     `pid`, `keeperPid`, `childPid`; `recordPids`: the hub's recorded CLI pid), at least one alive and carrying the mark. They,
 *     their marked ancestors (the dtach master) and `own` (the pty — never proof alone) are never named; what runs under
 *     them, or under a marked process older than the turn, is the CLI's own: `kept` (named, never offered for ending);
 *   · the same user only (`others` counted, never read; this user's process whose folder is closed, in D, with a thread in D,
 *     or whose parent chain broke mid-read is `unreadable` — the caller SAYS it, never «nothing left»);
 *   · started after THIS turn began (`ageMs` back from `now`, this machine's own clock);
 *   · NEVER what the hub (or the agent) spawned and holds: under a `keep` root (the hub's own records — jobs, agent browsers,
 *     desktop apps, the device agent), by its parent chain, it is theirs (`held`, counted); the reading process's own parent
 *     (its supervisor, by record: process.ppid) is never named; a process carrying a job's mark (VIBESPACE_JOB_ID — its
 *     presence only) is a JOB's (`jobs`: named as a job's, never offered).
 * ASYNC AND BOUNDED (the hub's loop is never held): batches of reads, at most `maxRows` processes and `maxMs` — each batch RACED
 * against the time left (a late answer changes nothing returned); environ reads take one of ENV_SLOTS process-wide slots (a
 * read the kernel holds keeps its slot: never more than ENV_SLOTS pool threads — half of a device agent's four; the hub runs 32)
 * and a closed read's waiters are dropped at its close; a cut read PROVES NOTHING
 * (`scan.cut`). ONLY pid, command name and start time leave this function (ROW_KEYS).
 * MACOS AND WINDOWS (B-69a7 part (c), lane bl-loop-a): no /proc there — macOS by /bin/ps (the mark off ps -E, its text dropped),
 * Windows by its chain only (what the CLI keeps; the rest «could not be read»; no door): the block above module.exports.
 */
const fs = require('fs');
const fsp = fs.promises;
const HZ = 100;   // USER_HZ: the unit of /proc/<pid>/stat field 22 (start time, ticks after boot)
const ROW_KEYS = Object.freeze(['pid', 'comm', 'start', 'startedAt']);
const MARK_RE = /^CLAUDE_WEBUI_SESSION_ID=[A-Za-z0-9_.:-]{1,128}$/;
const JOB_KEY = 'VIBESPACE_JOB_ID=';
const BATCH = 64, CHAIN = 64, THREADS = 64, RECORD_MAX = 1 << 20, ENV_SLOTS = 2;
/** /proc/<pid>/stat → {comm, state, ppid, start} (the command name sits in the LAST parentheses: a name may hold «) »; the state 'Z' for whatever has ended) */
function statOf(txt) {
  const a = String(txt || ''), i = a.lastIndexOf(')');
  if (i < 0) return null;
  const r = a.slice(i + 2).split(' ');
  return { comm: a.slice(a.indexOf('(') + 1, i), state: require('./proc-identity.js').endedIsZ(r[0]), ppid: Number(r[1]), start: Number(r[19]) };
}
/** THE NAME A PERSON READS FOR A PROCESS IS THE PROGRAM'S, NEVER A THREAD'S (主开发 10:15Z, the cut of .413): the stat's name in
 *  its parentheses is the MAIN THREAD's, and a program may rename it (Node 24 names it «MainThread»). → the base name of the
 *  program the kernel says the process runs (its exe link: «/usr/bin/node» or «… (deleted)»), bounded as the row's name;
 *  only when that cannot be read, the stat's name. PURE. */
function nameOf(statName, exeTarget) {
  const t = typeof exeTarget === 'string' ? exeTarget.replace(/ \(deleted\)$/, '') : '';
  const base = t ? t.slice(t.lastIndexOf('/') + 1) : '';
  return String(base || statName || '').slice(0, 32);
}
/** the exe link of a process found (read only for the rows the read names — off the loop, inside the read's bound); null when it cannot be read */
async function exeOf(procRoot, p) { try { return await fsp.readlink(`${procRoot}/${p}/exe`); } catch { return null; } }
const realUidOf = (txt) => { const m = /^Uid:\s+(\d+)/m.exec(String(txt || '')); return m ? Number(m[1]) : -1; };
const pidsOf = (l) => (Array.isArray(l) ? l : [l]).map((x) => Number(Array.isArray(x) ? x[0] : x)).filter((p) => Number.isInteger(p) && p > 1);
// THE ENVIRON SLOTS (process-wide): a read the kernel holds (a target's thread stuck in D) keeps its slot until it returns
let envBusy = 0;
let envQueue = [];
const envTake = (alive) => new Promise((res, rej) => {
  const w = { alive, rej, go: () => { if (!alive()) { envGive(); rej(new Error('closed')); } else res(); } };
  if (envBusy < ENV_SLOTS) { envBusy++; w.go(); } else envQueue.push(w);
});
function envGive() { const n = envQueue.shift(); if (n) n.go(); else envBusy = Math.max(0, envBusy - 1); }
/** a read that closed drops its waiters (they would hold its whole scope until the kernel let a slot go) */
function envPrune() { const gone = envQueue.filter((w) => !w.alive()); envQueue = envQueue.filter((w) => w.alive()); for (const w of gone) w.rej(new Error('closed')); }
/** a process's environ → {mark, job} | null (could not be read: a D thread, a closed folder, no slot in time) */
async function envFacts(procRoot, p, mark, alive = () => true) {
  let ts = [];
  try { ts = (await fsp.readdir(`${procRoot}/${p}/task`)).slice(0, THREADS); } catch { ts = []; }   // gone, or no thread list (the main state was read)
  for (const t of ts) { let s = null; try { s = statOf(await fsp.readFile(`${procRoot}/${p}/task/${t}/stat`, 'utf8')); } catch { s = null; } if (s && s.state === 'D') return null; }
  try { await envTake(alive); } catch { return null; }
  try {
    const kv = (await fsp.readFile(`${procRoot}/${p}/environ`, 'latin1')).split('\0');
    return { mark: kv.includes(mark), job: kv.some((x) => x.startsWith(JOB_KEY)) };
  } catch (e) { return e && (e.code === 'ENOENT' || e.code === 'ESRCH') ? { mark: false, job: false } : null; }
  finally { envGive(); }
}
// a record's pid → the birth written beside it (the 'l' + start-ticks token of src/proc-identity.js startToken, its copies in the
// keeper and the agent): `childStart` (the wrapper's and the keeper's CLI), `keeperStart`, `startTime` (a pipe session's CLI)
const RECORD_KEYS = Object.freeze([['pid', ['pidStart']], ['keeperPid', ['keeperStart']], ['childPid', ['childStart', 'startTime']]]);
/** the pids a record file names, each with its birth when written — a missing, unreadable, oversized or unparsable record names none */
async function recordPidsOf(files) {
  const out = [];
  for (const f of (Array.isArray(files) ? files : []).filter((x) => typeof x === 'string' && x)) {
    try {
      const st = await fsp.stat(f);
      if (!st.isFile() || st.size > RECORD_MAX) continue;
      const m = JSON.parse(await fsp.readFile(f, 'utf8'));
      for (const [k, bs] of RECORD_KEYS) { const p = Number(m && m[k]); if (Number.isInteger(p) && p > 1) out.push({ pid: p, birth: bs.map((b) => m[b]).find((x) => typeof x === 'string' && x) || null }); }
    } catch { /* names none */ }
  }
  return out;
}
const timeLeft = (t0, maxMs) => maxMs - (Date.now() - t0);
async function raced(work, rest) {   // the work raced against the time left → true when it finished inside the bound
  if (rest <= 0) return false;
  let tm = null;
  const done = await Promise.race([work.then(() => true, () => true), new Promise((r) => { tm = setTimeout(r, rest, false); })]);
  clearTimeout(tm);
  return done;
}
async function leftBehind({ mark, ageMs = 0, keep = [], own = [], records = [], recordPids = [], maxRows = 4096, maxMs = 1500, procRoot = '/proc', now = Date.now(), parent = process.ppid, platform = process.platform, run = runOf } = {}) {
  const out = { left: [], kept: [], jobs: [], scan: { scanned: 0, total: 0, unreadable: 0, others: 0, held: 0, cut: false } };
  if (typeof mark !== 'string' || !MARK_RE.test(mark)) { out.unread = 'no-mark'; return out; }
  if (platform === 'darwin') return leftBehindPs({ mark, ageMs, keep, own, records, recordPids, maxRows, maxMs, now, parent, run });   // B-69a7 (c): macOS by ps (below)
  if (platform === 'win32') return leftBehindWin({ ageMs, keep, records, recordPids, maxRows, maxMs, now, run });   // B-69a7 (c): Windows by its chain only (below)
  const t0 = Date.now();
  let closed = false;   // past the bound: a late read changes nothing the caller holds
  const alive = () => !closed;
  let btime = 0, names = [];
  try { btime = Number((/^btime (\d+)/m.exec(await fsp.readFile(`${procRoot}/stat`, 'utf8')) || [])[1]) || 0; names = await fsp.readdir(procRoot); } catch { btime = 0; }
  if (!btime) { out.unread = 'no-proc'; return out; }   // no /proc (a system neither Linux, macOS nor Windows): could not be read — said, never «nothing left»
  const since = Math.floor(((Number(now) - Math.max(0, Number(ageMs) || 0)) / 1000 - btime) * HZ) - HZ;   // a tick's rounding: one second of slack
  const me = typeof process.getuid === 'function' ? process.getuid() : -1;
  const pids = names.filter((e) => /^\d+$/.test(e)).map(Number).filter((p) => p > 1 && p !== process.pid).sort((a, b) => b - a);   // newest first
  out.scan.total = pids.length;
  const keepSet = new Set(pidsOf(keep)), ownSet = new Set(), never = new Set(pidsOf([parent])), stats = new Map(), envs = new Map();
  const stat = async (p) => { if (stats.has(p)) return stats.get(p); let s = null; try { s = statOf(await fsp.readFile(`${procRoot}/${p}/stat`, 'utf8')); } catch { s = null; } stats.set(p, s); return s; };
  const env = async (p) => { if (!envs.has(p)) envs.set(p, envFacts(procRoot, p, mark, alive)); return envs.get(p); };
  // THE CONVERSATION'S OWN CHAIN, BY RECORD: its records' pids (at least one alive and marked), their marked ancestors, the pty
  let known = false;
  const ownWalk = (async () => {
    const rec = [...pidsOf(recordPids).map((p) => ({ pid: p, birth: null })), ...(await recordPidsOf(records))], proven = [];
    for (const { pid: o, birth } of rec) {   // a record proves the chain only while its pid is alive, marked and of its recorded birth
      const s = await stat(o);
      if (!s || s.state === 'Z' || (typeof birth === 'string' && birth.startsWith('l') && birth !== 'l' + s.start)) continue;
      if (((await env(o)) || {}).mark === true) { known = true; proven.push(o); }
    }
    for (const o of [...proven, ...pidsOf(own)]) {
      let q = o;
      for (let k = 0; k < CHAIN && q > 1 && !ownSet.has(q); k++) {
        if (k && ((await env(q)) || {}).mark !== true) break;
        ownSet.add(q);
        const s = await stat(q); if (!s) break;
        q = s.ppid;
      }
    }
  })();
  if (!(await raced(ownWalk, timeLeft(t0, maxMs)))) { closed = true; envPrune(); out.scan.cut = true; return out; }
  if (!known) { closed = true; envPrune(); out.unread = 'own-unknown'; return out; }   // the chain is not known by record: nothing is named, no door
  const recordOf = async (p) => {   // whose is it by the RECORDS, along the parent chain (stat reads only): 'own' | 'held' | 'broken' | null
    let q = p;
    for (let k = 0; k < CHAIN && q > 1; k++) { if (ownSet.has(q)) return 'own'; if (keepSet.has(q)) return 'held'; const s = await stat(q); if (!s) return q === p ? null : 'broken'; q = s.ppid; }
    return null;
  };
  const underOlder = async (p) => {   // under a marked process older than the turn (the CLI, a paired machine's keeper)?
    let q = (await stat(p) || {}).ppid;
    for (let k = 0; k < CHAIN && q > 1; k++) { const s = await stat(q); if (!s) return false; if (s.start < since && ((await env(q)) || {}).mark === true) return true; q = s.ppid; }
    return false;
  };
  const put = (fn) => { if (!closed) fn(); };
  const one = async (p) => {
    out.scan.scanned++;
    const s = await stat(p);
    if (!s || s.state === 'Z' || !(s.start >= since) || ownSet.has(p) || never.has(p)) return;   // the conversation itself, the reader's own supervisor: never named
    let by = await recordOf(p);
    if (by === 'broken') { stats.delete(p); by = await recordOf(p); }   // a parent that exited mid-read: p has its new parent now
    if (by === 'held') { put(() => { out.scan.held++; }); return; }
    let uid = -1;
    try { uid = (await fsp.stat(`${procRoot}/${p}`)).uid; } catch { return; }
    if (me >= 0 && uid !== me) {
      let real = -1;
      try { real = realUidOf(await fsp.readFile(`${procRoot}/${p}/status`, 'utf8')); } catch { real = -1; }
      put(() => { if (real === me) out.scan.unreadable++; else out.scan.others++; });   // this user's, its folder closed (non-dumpable: ssh-agent)
      return;
    }
    const e = s.state === 'D' ? null : await env(p);
    if (e === null) { put(() => { out.scan.unreadable++; }); return; }
    if (!e.mark) return;
    if (by === 'broken') { put(() => { out.scan.unreadable++; }); return; }   // this conversation's, but whose chain it is in is not known
    const row = { pid: p, comm: nameOf(s.comm, await exeOf(procRoot, p)), start: s.start, startedAt: Math.round((btime + s.start / HZ) * 1000) };
    if (e.job) { put(() => { out.jobs.push(row); }); return; }   // a job's (its own mark beside the conversation's): never offered
    const kept = by === 'own' || (await underOlder(p));
    put(() => { (kept ? out.kept : out.left).push(row); });
  };
  let i = 0;
  while (i < pids.length) {
    const room = Math.min(BATCH, Math.max(0, Number(maxRows) || 0) - out.scan.scanned);
    if (room <= 0) { out.scan.cut = true; break; }
    const batch = pids.slice(i, i + room); i += batch.length;
    if (!(await raced(Promise.all(batch.map((p) => one(p).catch(() => { put(() => { out.scan.unreadable++; }); }))), timeLeft(t0, maxMs)))) { out.scan.cut = true; break; }
  }
  closed = true; envPrune();
  for (const l of [out.left, out.kept, out.jobs]) l.sort((a, b) => a.start - b.start);
  return out;
}
/** at the END press, each pid again — the same bound, slots and stuck check as the scan: the same start time, not under anything
 *  the hub holds NOW, still the conversation's mark and no job's → {pid, starttime, comm}; else 'gone' | 'held' | 'unread' */
async function stillLeft({ pid, start }, mark, { procRoot = '/proc', keep = [], maxMs = 1500, platform = process.platform, run = runOf, shared = null } = {}) {
  if (platform === 'darwin') return stillLeftPs({ pid, start }, mark, { keep, maxMs, run, shared });   // B-69a7 (c)
  if (platform === 'win32') return 'unread';   // B-69a7 (c): Windows has no door — nothing there is ever proven the conversation's at an act
  const keepSet = new Set(pidsOf(keep)), t0 = Date.now();
  let closed = false, v = 'unread';
  const work = (async () => {
    const s = statOf(await fsp.readFile(`${procRoot}/${pid}/stat`, 'utf8').catch(() => ''));
    if (!s || s.state === 'Z' || s.start !== Number(start)) { v = 'gone'; return; }
    let q = Number(pid), t = s;
    for (let k = 0; k < CHAIN && q > 1; k++) {
      if (keepSet.has(q)) { v = 'held'; return; }
      q = t.ppid; t = q > 1 ? statOf(await fsp.readFile(`${procRoot}/${q}/stat`, 'utf8').catch(() => '')) : null;
      if (q > 1 && !t) { v = 'unread'; return; }   // its chain broke mid-read: whether the hub holds it is not known
    }
    const e = s.state === 'D' ? null : await envFacts(procRoot, pid, mark, () => !closed);
    if (e === null) { v = 'unread'; return; }
    if (!e.mark) { v = 'gone'; return; }
    if (e.job) { v = 'held'; return; }
    v = { pid: Number(pid), starttime: s.start, comm: nameOf(s.comm, await exeOf(procRoot, pid)) };   // judged by pid, start time and mark; named by its program
  })();
  if (!(await raced(work, timeLeft(t0, maxMs)))) { closed = true; envPrune(); return 'unread'; }
  closed = true;
  return v;
}
/** THE PRESS's ONE IMPLEMENTATION (B-69a7 remainder (b) — this machine's door and a paired machine's agent run it): each listed row
 *  re-proven (stillLeft: the same start time, not under anything held NOW, still the conversation's mark and no job's) under ONE
 *  deadline, then the proven ones ended by src/proc-identity.js endTree (the pid alone — never a group — judged again at the
 *  signal, SIGTERM then SIGKILL) → {ended, still, gone, held, unread, unreadRows} */
const PRESS_MS = 1500;
async function endListed({ rows, mark, keep = [], still = stillLeft, end = null, graceMs = 3000, pressMs = PRESS_MS, procRoot = '/proc', platform = process.platform, run = runOf } = {}) {
  const PI = require('./proc-identity.js');
  const doEnd = end || (platform === 'darwin' ? ((m, o) => endPs(m, { ...o, run })) : ((m, o) => PI.endTree(m, o)));   // B-69a7 (c): macOS's end is async (endPs)
  const members = [], unread = [], t0 = Date.now(), shared = platform === 'darwin' ? {} : null;   // r5833 (2): one listing a press there
  let gone = 0, held = 0;
  for (const row of (Array.isArray(rows) ? rows : [])) {
    const rest = pressMs - (Date.now() - t0);
    const mine = Number(row && row.pid) > 1 && Number(row.pid) !== process.pid && Number(row.pid) !== process.ppid;   // the presser itself and its own parent (the read never names it: its `parent`) — that pid alone, never what it adopted
    const v = !mine ? 'gone' : rest > 0 ? await still(row, mark, { keep, maxMs: rest, procRoot, platform, run, shared }) : 'unread';
    if (v && typeof v === 'object') members.push({ ...v, bootId: PI.bootIdOf ? PI.bootIdOf() : undefined });
    else if (v === 'unread') unread.push(row); else if (v === 'held') held++; else gone++;
  }
  const r = members.length ? await doEnd(members, { graceMs }) : { ended: [], left: [], stale: 0 };
  const names = (l) => (Array.isArray(l) ? l : []).map((x) => (x && typeof x === 'object' ? x.comm : x)).filter(Boolean).map(String);
  return { ended: names(r.ended), still: names(r.left), gone: gone + (Number(r.stale) || 0), held, unread: unread.length, unreadRows: unread };
}
/** the device agent's END op (agentd 'left-behind-end', B-69a7 (b)): a person's press on a paired machine's line, run where the
 *  processes live — END_ROWS rows a press (each its pid / start / name only; the rest answered back unread, so the hub keeps them
 *  listed for the next press), the mark the conversation's own, the agent's own tree, its desktop apps and the
 *  conversation's recorded chain held out (no pid in its records = the chain not known: nothing is ended, own-unknown — as the
 *  read names nothing then); then endListed. THE RECORDS READ IS INSIDE THE PRESS'S ONE DEADLINE (主开发 r1056 1): raced against it
 *  as the read op races its own walk — past it every row is answered back unread (listed for another press); and ONE such read
 *  at a time: a press that finds the last one still out (a home on a hung mount) starts none, so presses never pile stuck pool
 *  threads up (the agent's file pool serves every conversation of that machine) */
const END_ROWS = 64;
let recordsOut = null;   // the press's records read still running (one at a time)
async function endLeftOp(msg, { procRoot = '/proc', keep = [], records = [], end = null, pressMs = PRESS_MS, recordsOf = recordPidsOf, platform = process.platform, run = runOf } = {}) {
  const mark = msg && msg.mark;
  if (typeof mark !== 'string' || !MARK_RE.test(mark)) return { ok: false, reason: 'no-mark' };
  const valid = (Array.isArray(msg.rows) ? msg.rows : []).slice(0, 4096)
    .map((x) => ({ pid: Number(x && x.pid), start: Number(x && x.start), comm: String((x && x.comm) || '').slice(0, 32) }))
    .filter((x) => Number.isInteger(x.pid) && x.pid > 1 && Number.isFinite(x.start));
  if (!valid.length) return { ok: false, reason: 'nothing-listed' };
  const rows = valid.slice(0, END_ROWS), over = valid.slice(END_ROWS);   // past the bound: not judged this press — answered back, still listed
  const t0 = Date.now();
  const allBack = () => { const back = valid.map(({ pid, start, comm }) => ({ pid, start, comm })); return { ok: true, ended: [], still: [], gone: 0, held: 0, unread: back.length, unreadRows: back }; };
  if (recordsOut) return allBack();   // the last press's records read is still out: no second one
  let named = null;
  const work = Promise.resolve().then(() => recordsOf(records)).then((l) => { named = Array.isArray(l) ? l : []; }, () => { named = []; });
  recordsOut = work;
  work.then(() => { if (recordsOut === work) recordsOut = null; });
  if (!(await raced(work, timeLeft(t0, pressMs)))) return allBack();   // not read inside the press's bound: nothing is judged, all stay listed
  const own = named.map((x) => x.pid);
  if (!own.length) return { ok: false, reason: 'own-unknown' };
  const r = await endListed({ rows, mark, keep: [process.pid, ...pidsOf(keep), ...own], procRoot, end, pressMs: timeLeft(t0, pressMs), platform, run });
  const back = r.unreadRows.concat(over).map(({ pid, start, comm }) => ({ pid, start, comm }));
  return { ok: true, ended: r.ended, still: r.still, gone: r.gone, held: r.held, unread: back.length, unreadRows: back };
}
/** the device agent's READ-ONLY op (agentd 'left-behind'): the same read on the machine where the facts live — the agent's own
 *  tree and its own records (`keep`: its desktop apps) held out; the conversation's chain known by the agent's own record
 *  files for `msg.sid` (`records`: the keeper's meta, the pipe session's meta) */
async function leftBehindOp(msg, { procRoot = '/proc', keep = [], records = [], canEnd = true, platform = process.platform, run = runOf, now = Date.now() } = {}) {
  const r = await leftBehind({ mark: msg && msg.mark, ageMs: msg && msg.ageMs, keep: [process.pid, ...pidsOf(keep)], records, procRoot, platform, run, now });
  const pick = (x) => Object.fromEntries(ROW_KEYS.map((k) => [k, x[k]]));
  return { left: r.left.map(pick), kept: r.kept.map(pick), jobs: r.jobs.map(pick), scan: r.scan, canEnd: canEnd !== false && platform !== 'win32' /* B-69a7 (b): this agent ends a press's rows (op left-behind-end) — false when its own allow list refuses that act; never on Windows (r5833 (5): no door there) */, ...(r.unread ? { unread: r.unread } : {}) };
}
// ── MACOS AND WINDOWS (B-69a7 part (c), lane bl-loop-a — 主开发 r5768 / r5773 / r5783), MEASURED on hosted macos-15 (15.8 arm64)
//    and windows-2022 by run 46140196223 (scripts/fixtures/left-behind/hosted-b69a7c.json) ──
// macOS has no /proc: ONE /bin/ps listing — pid, ppid, uid, lstart, state, comm (422 rows in 46 ms measured) — and the mark off
// `ps -E` (its own page: «-E Display the environment as well. This does not reflect changes in the environment after process
// launch»; shown to an ordinary user for that user's own processes, a platform binary's too: measured). AN ENVIRONMENT IS READ FOR
// ONE TOKEN AND NEVER KEPT (r5773): the -E line's tail past the plain line (so an argument that spells the mark is never one) is
// tested for the exact mark and a job key's presence and DROPPED inside psMarks — booleans leave, never a word of it; no line of an
// environment reaches a log, a journal, a record or a fixture; only this user's processes are asked. ps joins variables with
// spaces: another variable whose value holds the exact token would read as marked (said). lstart is to the SECOND: a row's `start`
// is epoch seconds here, a record's birth 'p' + lstart (src/proc-identity.js startToken). THE END DOOR: a row re-proven at the
// act (the same pid's lstart, the mark again, nothing held over it), then SIGTERM, SIGKILL after the grace, to that pid alone —
// endPs, async (proc-identity's macOS road is a synchronous ps: never on a loop).
// Windows shows no process's environment by any documented road (Win32_Process has none; the PEB's process parameters «may be
// altered in future versions of Windows» and document no Environment member): THE CHAIN ONLY. One CIM listing through
// powershell.exe — pid, parent pid, CreationDate, name, never a command line (4.1 s cold, 0.3 s warm measured: bounded at
// WIN_LIST_MS) — and a process is the conversation's CLI's only through parents LISTED and CREATED BEFORE their child (Win32_Process:
// «ParentProcessId may not refer to a running process … may incorrectly refer to a process that reuses a process identifier»; a
// measured orphan keeps its dead parent's pid). What the CLI keeps is named; the rest «could not be read» (`no-proc`); no door.
// THE JOB OBJECT ROAD (measured: a runner's process stood in a job, made a new one, assigned its own child, and a later grandchild
// joined it) is a later unit of its own, on the coordinator's word: it changes how the CLI is started on a person's machine.
const cp = require('child_process');
const PS = '/bin/ps';
const PS_LIST = Object.freeze(['-A', '-ww', '-o', 'pid=', '-o', 'ppid=', '-o', 'uid=', '-o', 'lstart=', '-o', 'state=', '-o', 'comm=']);
const LSTART = '[A-Z][a-z]{2} [A-Z][a-z]{2} +\\d{1,2} \\d{2}:\\d{2}:\\d{2} \\d{4}';
const PS_ROW = new RegExp(`^\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)\\s+(${LSTART})\\s+(\\S+)\\s+(.*)$`);
const PS_START = new RegExp(`^\\s*(\\d+)\\s+(${LSTART})\\s+(\\S+)`);
const ENV_BATCH = 128;
const WIN_LIST_MS = 10000;   // the measured cold listing (4.1 s) with room: a first read after a start is the slow one
const WIN_HELPERS = /^(?:conhost|openconsole)\.exe$/i;   // the console host Windows starts under a console program: never named «kept by the CLI»
const WIN_ENV_KEEP = Object.freeze(['SystemRoot', 'windir', 'SystemDrive', 'PATH', 'PATHEXT', 'TEMP', 'TMP', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'ProgramFiles', 'ProgramData', 'ProgramW6432', 'CommonProgramFiles', 'PSModulePath', 'ComSpec', 'NUMBER_OF_PROCESSORS', 'PROCESSOR_ARCHITECTURE', 'OS']);
const WIN_LIST = ["$ErrorActionPreference = 'Stop'",
  'Get-CimInstance -ClassName Win32_Process -Property ProcessId,ParentProcessId,CreationDate,Name | ForEach-Object {',
  '  $ft = 0; if ($_.CreationDate) { $ft = $_.CreationDate.ToFileTimeUtc() }',
  "  '{0} {1} {2} {3}' -f $_.ProcessId, $_.ParentProcessId, $ft, $_.Name",
  '}'].join('\n');
const WIN_ARGS = Object.freeze(['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(WIN_LIST, 'utf16le').toString('base64')]);
/** ps's env: the C locale (lstart's words) and the zone this process parses lstart in — those names only, never this process's env */
function psEnv() { const e = { LC_ALL: 'C', LANG: 'C' }; if (process.env.TZ) e.TZ = process.env.TZ; return e; }
/** THIS process's own locale and zone names (by name): the locale proc-identity startToken's ps printed a record's 'p' birth in — a
 *  record's birth is read again in the SAME locale it was written in (B-69a7 (c) follow, r5833 (6): on a Mac whose time words are
 *  not English the C-locale listing would never match it) */
function localeEnv() { const e = {}; for (const k of ['LANG', 'LC_ALL', 'LC_TIME', 'TZ']) if (process.env[k]) e[k] = process.env[k]; return e; }
/** powershell's env: the names a Windows program needs to start, by name — never this process's whole env */
function winEnv() { const e = {}; for (const k of WIN_ENV_KEEP) if (process.env[k]) e[k] = process.env[k]; return e; }
/** ONE bounded child, async (never on a loop): its stdout read, its stderr never kept → { ok, out, why: 'timeout' | 'failed' | null }.
 *  ps exits 1 when a pid it was asked of has gone, and still prints the others: an exit code is an answer. */
function runOf(file, args, { timeout = 0, env = {} } = {}) {
  return new Promise((res) => {
    if (!(timeout > 0)) { res({ ok: false, out: '', why: 'timeout' }); return; }
    try {
      cp.execFile(file, args, { env, timeout, windowsHide: true, maxBuffer: 16 << 20, encoding: 'utf8' }, (err, stdout) => {
        const why = !err || typeof err.code === 'number' ? null : err.killed || err.signal ? 'timeout' : 'failed';
        res({ ok: !why, out: why ? '' : String(stdout || ''), why });
      });
    } catch { res({ ok: false, out: '', why: 'failed' }); }
  });
}
/** PURE: a macOS `ps -A -o pid= -o ppid= -o uid= -o lstart= -o state= -o comm=` listing (the C locale) → { table: Map pid → { pid,
 *  ppid, uid, lstart (its words, spaces folded), start (epoch seconds, read in this process's zone), state, comm (the base name) },
 *  bad (lines that did not parse) } */
function psTable(stdout) {
  const table = new Map();
  let bad = 0;
  for (const l of String(stdout || '').split('\n')) {
    if (!l.trim()) continue;
    const m = PS_ROW.exec(l), ms = m ? Date.parse(m[4]) : NaN;
    if (!m || !Number.isFinite(ms)) { bad++; continue; }
    const comm = m[6].trim();
    table.set(Number(m[1]), { pid: Number(m[1]), ppid: Number(m[2]), uid: Number(m[3]), lstart: m[4].replace(/\s+/g, ' '), start: Math.floor(ms / 1000), state: m[5], comm: comm.slice(comm.lastIndexOf('/') + 1).slice(0, 32) });
  }
  return { table, bad };
}
/** PURE — THE MARK OFF ps -E, and nothing else of an environment: `plainOut` / `withEOut` = `ps [-E] -ww -o pid= -o command= -p …`.
 *  Each pid's environment is the -E line's TAIL past its plain line; its words are tested for the exact `mark` and a job key's
 *  presence, then dropped. → Map pid → { mark, job } | null (not shown: refused, no tail); a pid on neither output is absent (gone) */
function psMarks(plainOut, withEOut, mark) {
  const lines = (t) => { const m = new Map(); for (const l of String(t || '').split('\n')) { const x = /^\s*(\d+) (.*)$/.exec(l); if (x) m.set(Number(x[1]), x[2]); } return m; };
  const plain = lines(plainOut), withE = lines(withEOut), out = new Map();
  for (const [pid, w] of withE) {
    const p = plain.get(pid);
    if (p == null || w.length <= p.length || !w.startsWith(p)) { out.set(pid, null); continue; }
    let isMark = false, isJob = false;
    for (const word of w.slice(p.length).split(' ')) { if (word === mark) isMark = true; else if (word.startsWith(JOB_KEY)) isJob = true; }
    out.set(pid, { mark: isMark, job: isJob });
  }
  for (const pid of plain.keys()) if (!out.has(pid)) out.set(pid, null);
  return out;
}
/** PURE: the Windows listing (WIN_LIST: `pid ppid creation(100-ns, UTC) name`) → Map pid → { pid, ppid, created (BigInt), ms (epoch), name } */
function winTable(stdout) {
  const table = new Map();
  for (const l of String(stdout || '').split(/\r?\n/)) {
    const m = /^(\d+) (\d+) (\d+) (.*)$/.exec(l.trim());
    if (!m) continue;
    const created = BigInt(m[3]);
    table.set(Number(m[1]), { pid: Number(m[1]), ppid: Number(m[2]), created, ms: created > 0n ? Number(created / 10000n) - 11644473600000 : 0, name: m[4].slice(0, 32) });
  }
  return table;
}
const birthWords = (b) => String(b).slice(1).replace(/\s+/g, ' ').trim();
/** macOS: the read of leftBehind (its rules, a ps table for /proc — see the header above) */
async function leftBehindPs({ mark, ageMs, keep, own, records, recordPids, maxRows, maxMs, now, parent, run }) {
  const out = { left: [], kept: [], jobs: [], scan: { scanned: 0, total: 0, unreadable: 0, others: 0, held: 0, cut: false } };
  const t0 = Date.now();
  const L = await run(PS, PS_LIST, { timeout: timeLeft(t0, maxMs), env: psEnv() });
  if (!L.ok) { if (L.why === 'timeout') out.scan.cut = true; else out.unread = 'no-proc'; return out; }
  const { table } = psTable(L.out);
  if (!table.size) { out.unread = 'no-proc'; return out; }
  out.scan.total = table.size;
  const since = Math.floor((Number(now) - Math.max(0, Number(ageMs) || 0)) / 1000) - 1;   // seconds; one second of slack, as the /proc read's
  const me = typeof process.getuid === 'function' ? process.getuid() : -1;
  const keepSet = new Set(pidsOf(keep)), ownSet = new Set(), never = new Set(pidsOf([parent])), envs = new Map();
  const mine = (p) => { const r = table.get(p); return !!r && r.uid === me; };
  const envOf = async (pids) => {   // the mark of each of THIS user's pids not read yet, in batches — booleans only (psMarks drops the text)
    const need = [...new Set(pids)].filter((p) => p > 1 && !envs.has(p) && mine(p));
    for (let i = 0; i < need.length; i += ENV_BATCH) {
      const b = need.slice(i, i + ENV_BATCH), rest = timeLeft(t0, maxMs), list = b.join(',');
      const [p, w] = await Promise.all([run(PS, ['-ww', '-o', 'pid=', '-o', 'command=', '-p', list], { timeout: rest, env: psEnv() }), run(PS, ['-E', '-ww', '-o', 'pid=', '-o', 'command=', '-p', list], { timeout: rest, env: psEnv() })]);
      if (!p.ok || !w.ok) return false;
      const m = psMarks(p.out, w.out, mark);
      for (const pid of b) envs.set(pid, m.has(pid) ? m.get(pid) : { mark: false, job: false });   // on neither output: gone since the listing
    }
    return true;
  };
  const markOf = (p) => { const e = envs.get(p); return !!e && e.mark === true; };
  const chainOf = (p) => { const l = []; let q = p; for (let k = 0; k < CHAIN && q > 1 && table.has(q); k++) { l.push(q); q = table.get(q).ppid; } return l; };
  let named = null;
  const rw = recordPidsOf(records).then((l) => { named = l; }, () => { named = []; });
  if (!(await raced(rw, timeLeft(t0, maxMs)))) { out.scan.cut = true; return out; }
  const rec = [...pidsOf(recordPids).map((p) => ({ pid: p, birth: null })), ...named];
  // a record's 'p' birth is lstart in its WRITER's locale (an older startToken's ps): read those pids' lstart again in this process's own
  // locale — a text that differs proves nothing (own-unknown: unread, never «another process»). B-0bd4 U1 (L-mac): a 'u' birth was read
  // in the C locale and UTC — read again the SAME way (proc-identity's psBirthEnv), whatever this process's locale and zone
  const local = new Map();
  for (const [k, env] of [['p', localeEnv()], ['u', require('./proc-identity.js').psBirthEnv()]]) {
    const born = rec.filter((x) => typeof x.birth === 'string' && x.birth[0] === k && table.has(x.pid));
    if (!born.length) continue;
    const B = await run(PS, ['-o', 'pid=', '-o', 'lstart=', '-p', [...new Set(born.map((x) => x.pid))].join(',')], { timeout: timeLeft(t0, maxMs), env });
    if (!B.ok && B.why === 'timeout') { out.scan.cut = true; return out; }
    for (const l of B.out.split('\n')) { const x = /^\s*(\d+)\s+(.*\S)\s*$/.exec(l); if (x) local.set(k + Number(x[1]), x[2].replace(/\s+/g, ' ')); }
  }
  // a record proves the chain only while its pid is listed, not a zombie, of its recorded birth ('p' / 'u' + lstart, each read its own way) and marked
  const alive = rec.filter(({ pid, birth }) => { const r = table.get(pid); const k = typeof birth === 'string' ? birth[0] : ''; return !!r && r.state[0] !== 'Z' && !((k === 'p' || k === 'u') && birthWords(birth) !== local.get(k + pid)); }).map((x) => x.pid);
  if (!(await envOf([...alive, ...[...alive, ...pidsOf(own)].flatMap(chainOf)]))) { out.scan.cut = true; return out; }
  const proven = alive.filter(markOf);
  if (!proven.length) { out.unread = 'own-unknown'; return out; }
  for (const o of [...proven, ...pidsOf(own)]) {
    let q = o;
    for (let k = 0; k < CHAIN && q > 1 && !ownSet.has(q); k++) { if (k && !markOf(q)) break; ownSet.add(q); const r = table.get(q); if (!r) break; q = r.ppid; }
  }
  const recordOf = (p) => { let q = p; for (let k = 0; k < CHAIN && q > 1; k++) { if (ownSet.has(q)) return 'own'; if (keepSet.has(q)) return 'held'; const r = table.get(q); if (!r) return q === p ? null : 'broken'; q = r.ppid; } return null; };
  const underOlder = (p) => { let q = table.get(p).ppid; for (let k = 0; k < CHAIN && q > 1; k++) { const r = table.get(q); if (!r) return false; if (r.start < since && markOf(q)) return true; q = r.ppid; } return false; };
  const cand = [...table.values()].filter((r) => r.pid > 1 && r.pid !== process.pid && r.state[0] !== 'Z' && r.start >= since && !ownSet.has(r.pid) && !never.has(r.pid))
    .sort((a, b) => b.start - a.start || b.pid - a.pid);   // newest first
  const room = Math.max(0, Number(maxRows) || 0);
  if (cand.length > room) out.scan.cut = true;
  const asked = [];
  for (const r of cand.slice(0, room)) {
    out.scan.scanned++;
    const by = recordOf(r.pid);
    if (by === 'held') { out.scan.held++; continue; }
    if (me >= 0 && r.uid !== me) { out.scan.others++; continue; }   // another user's: counted, its environment never asked
    asked.push({ r, by });
  }
  for (let i = 0; i < asked.length; i += BATCH) {
    const batch = asked.slice(i, i + BATCH);
    if (!(await envOf([...batch.map((x) => x.r.pid), ...batch.flatMap((x) => chainOf(table.get(x.r.pid).ppid))]))) { out.scan.cut = true; break; }
    for (const { r, by } of batch) {
      const e = envs.get(r.pid);
      if (e === null || e === undefined) { out.scan.unreadable++; continue; }   // this user's, its environment not shown
      if (!e.mark) continue;
      if (by === 'broken') { out.scan.unreadable++; continue; }   // this conversation's, but whose chain it is in is not known
      const row = { pid: r.pid, comm: r.comm, start: r.start, startedAt: r.start * 1000 };
      if (e.job) { out.jobs.push(row); continue; }
      (by === 'own' || underOlder(r.pid) ? out.kept : out.left).push(row);
    }
  }
  for (const l of [out.left, out.kept, out.jobs]) l.sort((a, b) => a.start - b.start);
  return out;
}
/** Windows: THE CHAIN ONLY (see the header above) — what the conversation's recorded CLI keeps, by parents listed and created before
 *  their child; the rest «could not be read»; never a door */
async function leftBehindWin({ ageMs, keep, records, recordPids, maxRows, maxMs, now, run }) {
  const out = { left: [], kept: [], jobs: [], scan: { scanned: 0, total: 0, unreadable: 0, others: 0, held: 0, cut: false } };
  const t0 = Date.now(), bound = Math.max(Number(maxMs) || 0, WIN_LIST_MS);
  let named = null;
  const rw = recordPidsOf(records).then((l) => { named = l; }, () => { named = []; });
  if (!(await raced(rw, timeLeft(t0, bound)))) { out.scan.cut = true; return out; }
  const L = await run('powershell.exe', WIN_ARGS, { timeout: timeLeft(t0, bound), env: winEnv() });
  if (!L.ok) { if (L.why === 'timeout') out.scan.cut = true; else out.unread = 'no-proc'; return out; }   // run out: could not be read — never a hang, never a guess
  const table = winTable(L.out);
  if (!table.size) { out.unread = 'no-proc'; return out; }
  out.scan.total = table.size;
  const turnAt = Number(now) - Math.max(0, Number(ageMs) || 0), since = turnAt - 1000;
  // a record proves the chain only while its pid is listed AND was created before this turn began (a pid reused during it proves nothing)
  const own = new Set([...pidsOf(recordPids), ...named.map((x) => x.pid)].filter((p) => { const r = table.get(p); return !!r && r.ms > 0 && r.ms < turnAt; }));
  if (!own.size) { out.unread = 'own-unknown'; return out; }
  const keepSet = new Set(pidsOf(keep));
  const tieOf = (p) => {   // 'own' | 'held' | null — ONLY through a parent that is LISTED and was CREATED BEFORE its child
    let r = table.get(p);
    for (let k = 0; k < CHAIN && r; k++) {
      const up = table.get(r.ppid);
      if (!up || !(up.created > 0n && up.created < r.created)) return null;   // not listed, or created after its child (a reused pid): no tie
      if (own.has(up.pid)) return 'own';
      if (keepSet.has(up.pid)) return 'held';
      r = up;
    }
    return null;
  };
  const cand = [...table.values()].filter((r) => r.pid > 4 && r.pid !== process.pid && r.ms >= since && !own.has(r.pid)).sort((a, b) => b.ms - a.ms || b.pid - a.pid);
  const room = Math.max(0, Number(maxRows) || 0);
  if (cand.length > room) out.scan.cut = true;
  for (const r of cand.slice(0, room)) {
    out.scan.scanned++;
    const t = tieOf(r.pid);
    if (t === 'held') out.scan.held++;
    else if (t === 'own' && !WIN_HELPERS.test(r.name)) out.kept.push({ pid: r.pid, comm: r.name, start: r.ms, startedAt: r.ms });   // r5833 (5): a console host is the system's, left out of the names
  }
  out.kept.sort((a, b) => a.start - b.start);
  out.unread = 'no-proc';   // what the CLI does not hold could not be read: Windows shows no process's environment, so no mark
  return out;
}
/** ONE LISTING A PRESS (r5833 (2)): endListed hands every row's re-check one `shared` object — the first row lists, the rest read
 *  that same listing (a listing a row ran the press's bound out past about twenty rows); without it, a listing of its own → table | null */
function listingOf(run, timeout, shared) {
  const read = () => run(PS, PS_LIST, { timeout, env: psEnv() }).then((L) => (L.ok ? psTable(L.out).table : null));
  if (!shared) return read();
  if (!shared.table) shared.table = read();
  return shared.table;
}
/** macOS, at the END press: the row's pid again — the same lstart, not a zombie, nothing held over it, still the conversation's mark
 *  and no job's → { pid, starttime (epoch seconds), comm } | 'gone' | 'held' | 'unread' */
async function stillLeftPs({ pid, start }, mark, { keep = [], maxMs = 1500, run = runOf, shared = null } = {}) {
  const keepSet = new Set(pidsOf(keep)), t0 = Date.now(), p = Number(pid);
  const table = await listingOf(run, timeLeft(t0, maxMs), shared);
  if (!table) return 'unread';
  const r = table.get(p), me = typeof process.getuid === 'function' ? process.getuid() : -1;
  if (!r || r.state[0] === 'Z' || r.start !== Number(start)) return 'gone';
  if (me >= 0 && r.uid !== me) return 'gone';   // r5833 (1): not this user's now — refused before its environment is asked
  let q = p;
  for (let k = 0; k < CHAIN && q > 1; k++) { if (keepSet.has(q)) return 'held'; const x = table.get(q); if (!x) return 'unread'; q = x.ppid; }
  const rest = timeLeft(t0, maxMs);
  const [a, b] = await Promise.all([run(PS, ['-ww', '-o', 'pid=', '-o', 'command=', '-p', String(p)], { timeout: rest, env: psEnv() }), run(PS, ['-E', '-ww', '-o', 'pid=', '-o', 'command=', '-p', String(p)], { timeout: rest, env: psEnv() })]);
  if (!a.ok || !b.ok) return 'unread';
  const m = psMarks(a.out, b.out, mark);
  if (!m.has(p)) return 'gone';
  const e = m.get(p);
  if (e === null) return 'unread';
  if (!e.mark) return 'gone';
  if (e.job) return 'held';
  return { pid: p, starttime: r.start, comm: r.comm };
}
/** macOS's END (endListed's, there): each member's lstart read again AT the signal — the same ⇒ SIGTERM to that pid alone, SIGKILL
 *  after the grace to the ones still of that start; another start or gone ⇒ never signalled (stale). Never a group, never a name.
 *  → { ended: [comm], left: [comm], stale } (endTree's shape); a re-read that did not answer signals nothing (left, said) */
async function endPs(members, { graceMs = 3000, pollMs = 100, hardMs = 1000, run = runOf } = {}) {
  const list = (Array.isArray(members) ? members : []).filter((m) => m && Number.isInteger(Number(m.pid)) && Number(m.pid) > 1);
  const nameOfM = (m) => m.comm || String(m.pid);
  const startsOf = async (l) => {
    if (!l.length) return new Map();
    const r = await run(PS, ['-o', 'pid=', '-o', 'lstart=', '-o', 'state=', '-p', l.map((m) => Number(m.pid)).join(',')], { timeout: 3000, env: psEnv() });
    if (!r.ok) return null;
    const t = new Map();
    for (const line of r.out.split('\n')) { const x = PS_START.exec(line), ms = x ? Date.parse(x[2]) : NaN; if (x && Number.isFinite(ms) && x[3][0] !== 'Z') t.set(Number(x[1]), Math.floor(ms / 1000)); }
    return t;
  };
  const same = (t, m) => !!t && t.get(Number(m.pid)) === Number(m.starttime);
  const first = await startsOf(list);
  if (first === null) return { ended: [], left: list.map(nameOfM), stale: 0 };
  const sent = [];
  let stale = 0;
  for (const m of list) { if (!same(first, m)) { stale++; continue; } try { process.kill(Number(m.pid), 'SIGTERM'); sent.push(m); } catch { stale++; } }
  const still = async (l) => { const t = await startsOf(l); return t === null ? l : l.filter((m) => same(t, m)); };
  const wait = async (ms, l) => { const t1 = Date.now(); let v = l; while (v.length && Date.now() - t1 < ms) { await new Promise((r) => setTimeout(r, pollMs)); v = await still(v); } return v; };
  let live = await wait(graceMs, sent);
  if (live.length) {
    const t = await startsOf(live);
    for (const m of live) if (same(t, m)) { try { process.kill(Number(m.pid), 'SIGKILL'); } catch { /* gone */ } }
    live = await wait(hardMs, live);
  }
  const left = new Set(live.map((m) => Number(m.pid)));
  return { ended: sent.filter((m) => !left.has(Number(m.pid))).map(nameOfM), left: live.map(nameOfM), stale };
}
module.exports = { leftBehind, leftBehindOp, endListed, endLeftOp, PRESS_MS, END_ROWS, stillLeft, statOf, nameOf, recordPidsOf, ROW_KEYS, HZ, MARK_RE, ENV_SLOTS, psTable, psMarks, winTable, endPs, WIN_LIST_MS, PS_LIST, envSlotsBusy: () => envBusy, envSlotsWaiting: () => envQueue.length };
