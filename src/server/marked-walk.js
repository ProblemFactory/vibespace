'use strict';
/**
 * THE MARKED WALK, OFF THE HUB'S LOOP (row B-d8f4 (9), 主开发 r1745). Which processes carry a job's mark: the walk reads every
 * process's environment, and each read takes that process's memory lock — one in uninterruptible sleep holds it, so on the hub's
 * main thread it is not a 250 ms hold, it is the hub. So the walk NEVER runs on the hub's main thread and NEVER on the shared file
 * threadpool (an async read there parks one of its few threads for good): ONE CHILD through THE STARTER (src/server/child-starter.js,
 * called), which runs src/proc-identity.js membersOf ITSELF — the same function, so the same laws: the cut said and never counted, the
 * newest pid first, a D-state process never read. It is ENDED at a deadline; a walk that was ended, or that the starter could not
 * answer, is said by the caller and the stop goes on with what was found. It hands back PIDS, START TIMES AND PARENTS ONLY (numbers; the parent read in the same stat read — 主开发 r8131 (l)) — never an
 * environment's value, in no log and no message (the child prints no more; this side keeps no more).
 * walkMarked({mark, since, pgid, first, firstOnly, deadlineMs, procRoot, runImpl}) → Promise<{rows: [{pid, starttime, ppid?}], scan, ended}> (ppid: the
 *   parent read in the same stat read — 主开发 r8131 (l))
 *   ended: null (it answered) · 'deadline' (ended at its bound) · 'unknown' (the starter could not say) · 'no answer'
 */
const path = require('path');

const WALKER = path.join(__dirname, 'marked-walk-child.js');
const DEADLINE_MS = 3000;   // the child's start (~50 ms) + membersOf's own 250 ms bound, with room for a loaded machine
const ROWS_MAX = 4096;      // membersOf's own row bound — never more handed back

let standIn = null;   // a suite's stand-in for the starter's run of this walk (setRunImpl) — null in the product
/** a SUITE's seam: hand every walk of this process a stand-in for the starter's run (the same call, the same answer); null = the starter */
function setRunImpl(fn) { standIn = typeof fn === 'function' ? fn : null; }
const SHAPES_MAX = 512;   // B-6eab: the shape reads ONE walk makes at most — past it a process is answered «not read» (-1)
const FIRST_MAX = 256;    // the first pids ONE walk is handed — an engine with more asks in parts (B-6eab's follow, 主开发 r11626 M1)
const CHECKOUT = path.resolve(__dirname, '..', '..');   // this checkout: a hub of it by its shape is never a stop's (r9010 (e))
/** B-6eab (主开发 r11363): THE SHAPES THE HUB's KILL ROAD JUDGES BY, read HERE (in the walk's child, never on the hub's loop): for each
 *  pid and every parent up its chain by its stat line (≤ 64 hops; never pid 1, never `stop` — the hub itself), [pid, start, v]: v 1 =
 *  a VibeSpace hub of this checkout by its shape (PI.hubShapedIn: its exe link, command line and working folder — the command line's
 *  read takes that process's memory lock), 0 = not, -1 = NOT READ (in D state by its stat line, past SHAPES_MAX, or — the follow's K1,
 *  主开发 r11626 — a live process whose command line read failed or read EMPTY: the window of an exec, where a hub being started is;
 *  never «not a hub»). A zombie is no hub (0, nothing read). `onShape` (the follow's K5): each shape handed AS IT IS READ — one read
 *  that blocks loses only what comes after it. `PI` is the module object (a suite's stub of PI.hubShapedIn is honoured — a stub's
 *  true / false reads as 1 / 0: scripts/lib/mark-walk-in-process.mjs) */
function shapesOf(pids, PI, popts, stop = 0, onShape = null) {
  const out = [], seen = new Set(), tri = { ...(popts || {}), tri: true };
  let reads = 0;
  for (const p0 of pids) {
    for (let q = Number(p0), hop = 0; Number.isInteger(q) && q > 1 && q !== stop && hop < 64 && !seen.has(q); hop++) {
      seen.add(q);
      const r = PI.statRest(q, popts), start = r ? Number(r[19]) : NaN;
      if (!r || !Number.isFinite(start)) break;   // gone, or unreadable: nothing to answer (the engine reads a gone process as no hub)
      // r11925 (W1): the program's name read BEFORE its shape — an exec between the two reads can only leave the kept name the older one, so
      // the later compare fails to the safe side (asked again), never trusts the old answer under the new program's name
      const name = PI.commOf ? PI.commOf(q, popts) : null;
      let v = -1;
      if (r[0] === 'Z') v = 0;   // a zombie: ended, no hub (its command line reads empty)
      else if (r[0] !== 'D' && reads < SHAPES_MAX) { reads++; const h = PI.hubShapedIn(q, CHECKOUT, tri); v = h === -1 ? -1 : h ? 1 : 0; }
      const row = [q, start, v, typeof name === 'string' ? name : null, Number(r[1]) || 0, ...(r[0] === 'Z' ? [1] : [])];   // r11921 (S1): its program's name with its shape; B-54fd: the parent this chain went on to — it may end before the engine reads the answer; and a zombie by name: ended, never READ as no hub (what it had started may stand)
      out.push(row);
      if (onShape) { try { onShape(row); } catch { } }
      q = Number(r[1]);
    }
  }
  return out;
}
/** THE WALK's ONE ANSWER from the child's argv (the child and a suite's in-process stand-in both build it here): positional <mark>
 *  <since> <pgid> <first pids> [<procRoot>], then flags — `--first-only` (主开发 r8607 (4)), `--shapes` (B-6eab: shapes for every row
 *  and first pid), `--shapes-only` (no walk for the mark: shapes of the first pids alone), `--stop=<pid>` (the chain ends there) */
function walkAnswer(argv, PI, { onShape = null } = {}) {
  const flags = argv.filter((a) => /^--/.test(String(a))), pos = argv.filter((a) => !/^--/.test(String(a)));
  const [mark = '', since = '0', pgid = '0', first = '', procRoot = ''] = pos;
  const firstOnly = flags.includes('--first-only'), only = flags.includes('--shapes-only'), shapes = only || flags.includes('--shapes');
  const stop = Number((flags.find((a) => /^--stop=\d+$/.test(a)) || '').slice(7)) || 0, popts = procRoot ? { procRoot } : undefined;
  const firsts = String(first).split(',').map(Number).filter((n) => n > 0);
  const found = only ? [] : (PI.membersOf({ mark, since: Number(since) || 0, pgid: Number(pgid) || 0, first: firsts, firstOnly }, popts) || []);
  const s = found.scan || null;
  return { rows: [...found].map((id) => [Number(id.pid), Number(id.starttime), Number(id.ppid) || 0]), scan: s ? { scanned: s.scanned, total: s.total, unreadable: s.unreadable, others: s.others, ending: s.ending || 0, cut: !!s.cut, ...(s.unread ? { unread: String(s.unread) } : {}) } : null,
    ...(shapes ? { shapes: shapesOf([...firsts, ...[...found].map((id) => Number(id.pid))], PI, popts, stop, onShape) } : {}) };
}
function walkMarked({ mark = '', since = 0, pgid = 0, first = [], firstOnly = false, shapes = false, shapesOnly = false, stop = 0, deadlineMs = DEADLINE_MS, procRoot = null, runImpl = null } = {}) {
  const run = runImpl || standIn || ((c, a, o) => require('./child-starter.js').childStarter().run(c, a, o));
  // the arguments: the mark (a job id and a run's start — never a secret, never a person's text), numbers, pids — and a suite's stand-in root
  const firsts = (Array.isArray(first) ? first : []).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, FIRST_MAX).join(',');
  const args = ['--max-old-space-size=64', WALKER, String(mark), String(Number(since) || 0), String(Number(pgid) || 0), firsts, ...(typeof procRoot === 'string' && procRoot ? [procRoot] : []), ...(shapesOnly ? ['--shapes-only'] : shapes ? ['--shapes'] : []), ...((shapes || shapesOnly) && Number(stop) > 1 ? [`--stop=${Number(stop)}`] : []), ...(firstOnly ? ['--first-only'] : [])];   // B-6eab: its shape flags before it   // 主开发 r8607 (4): the candidates alone, the flag LAST (a stand-in reading the fixed places reads them unchanged)
  let p;
  try { p = Promise.resolve(run(process.execPath, args, { timeoutMs: deadlineMs, capture: true, handCut: true, maxBuffer: 1 << 20, wholeEnv: true, env: { PATH: process.env.PATH || '/usr/bin:/bin' } })); }
  catch { return Promise.resolve({ rows: [], scan: null, ended: 'unknown' }); }
  // the follow's K5 (主开发 r11626): the shapes the child handed one by one before it was cut — kept (numbers only), the rest unknown
  const shapeOk = (x) => Array.isArray(x) && Number.isInteger(x[0]) && x[0] > 1 && Number.isFinite(x[1]) && [1, 0, -1].includes(x[2]) && (x[3] == null || typeof x[3] === 'string') && (x[4] === undefined || Number.isInteger(x[4])) && (x[5] === undefined || x[5] === 1);
  const shapeRow = ([pid, start, v, comm, ppid, z]) => ({ pid, start, v, ...(typeof comm === 'string' ? { comm: comm.slice(0, 64) } : {}), ...(ppid > 1 ? { ppid } : {}), ...(z ? { z: true } : {}) });
  const handed = (lines) => { const out = []; for (const l of lines) { let o = null; try { o = JSON.parse(l); } catch { } if (o && typeof o === 'object' && !Array.isArray(o) && shapeOk(o.shape)) out.push(o.shape); } return out.slice(0, ROWS_MAX).map(shapeRow); };
  const cut = (ended, lines) => { const sh = (shapes || shapesOnly) ? handed(lines) : []; return { rows: [], scan: null, ended, ...(sh.length ? { shapes: sh } : {}) }; };
  return p.then((r) => {
    if (!r || r.unknown) return { rows: [], scan: null, ended: 'unknown' };
    const lines = String(r.stdout || '').trim().split('\n');
    if (r.timedOut) return cut('deadline', lines);
    let a = null; try { a = JSON.parse(lines[lines.length - 1]); } catch { }
    if (!a || typeof a !== 'object' || !Array.isArray(a.rows)) return cut('no answer', lines);
    const rows = a.rows.filter((x) => Array.isArray(x) && Number.isInteger(x[0]) && x[0] > 1 && Number.isFinite(x[1])).slice(0, ROWS_MAX).map(([pid, starttime, ppid]) => ({ pid, starttime, ...(Number.isInteger(ppid) && ppid > 1 ? { ppid } : {}) }));   // 主开发 r8131 (l): each row's parent, read with it
    const s = a.scan && typeof a.scan === 'object' ? a.scan : null, num = (v) => (Number.isFinite(v) ? v : 0);
    const scan = s ? { scanned: num(s.scanned), total: num(s.total), unreadable: num(s.unreadable), others: num(s.others), ending: num(s.ending), cut: !!s.cut, ...(typeof s.unread === 'string' ? { unread: s.unread.slice(0, 20) } : {}) } : null;   // numbers and an errno only
    // B-6eab: the shapes it read (numbers only) — none when it was not asked, or an answer without them (each one then stays unknown)
    const shp = (shapes || shapesOnly) && Array.isArray(a.shapes) ? a.shapes.filter(shapeOk).slice(0, ROWS_MAX).map(shapeRow) : null;
    return { rows, scan, ended: null, ...(shp ? { shapes: shp } : {}) };
  }, () => ({ rows: [], scan: null, ended: 'unknown' }));
}
/** the caller's words for an ended walk (said in the job's log and the hub's) */
const endedWords = (ended, deadlineMs = DEADLINE_MS) => (ended === 'deadline' ? `its walk for what carries its mark was ended at its ${Math.round(deadlineMs / 1000)} s bound` : ended === 'unknown' ? 'its walk for what carries its mark could not be started or answered' : ended ? 'its walk for what carries its mark gave no answer' : '');

module.exports = { walkMarked, walkAnswer, shapesOf, endedWords, setRunImpl, DEADLINE_MS, WALKER, SHAPES_MAX, FIRST_MAX };
