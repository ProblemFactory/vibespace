'use strict';
// THE SUITE's STAND-IN FOR THE MACHINE's PROCESS TABLE (scripts/test-stop-record.mjs; lane bl-jobs; 主开发 r7673): a suite walks no
// machine table and opens nothing it did not make. Installed in EVERY node process of the suite's scenes that reads /proc: the suite
// itself (a plain require — the engine runs there), each copy of the job wrapper (a header the suite writes into the copy: the engine
// builds the wrapper's environment from an allowlist, src/jobs.js wrapperEnv) and the engine's marked-walk child (NODE_OPTIONS in the
// suite's environment: src/server/marked-walk.js passes the whole environment). It answers the machine's /proc:
//   · the LISTING of /proc → the suite's OWN processes (the process trees of VS_STANDIN_ROOT's pids, walked through their own children
//     files, and of the table's `own`: what the scenes' jobs started and set free) and the table's made-up STRANGERS;
//   · a read of /proc/<pid>/… → OWN: the real read, LOGGED; a STRANGER: its made-up file from the table; ANYTHING ELSE: «no such file»
//     (the reader already takes an unreadable process as gone and a chain as ended), LOGGED as refused — never opened.
//   · B-25a2: the table's `adopt` ({ "<an own pid>": [made-up pids] }) lists made-up strangers as children of one of OUR processes — its
//     children file is read for real and gets them appended (a scene's made-up hub under the job's first process).
// Inert without VS_STANDIN_TABLE and VS_STANDIN_ROOT. Made-up values only; a stranger is never a real process.
const fs = require('fs');
const PID_RE = /^\/proc\/(\d+)(?:\/(.*))?$/;
// A MADE-UP STRANGER's NUMBER IS ONE NO KERNEL HANDS OUT (主开发 r7788, the kill law: no signal of this suite, its copies and its reds
// included, can reach a process the suite did not make). man 5 proc_sys_kernel, /proc/sys/kernel/pid_max: «the value in this file is
// one greater than the maximum PID», «PIDs greater than this value are not allocated», and «On 64-bit systems, pid_max can be set to
// any value up to 2^22 (PID_MAX_LIMIT, approximately 4 million)» (32768 at most on 32-bit). So no Linux machine ever holds a process
// numbered 2^22 or above: a read of such a number is the table's, and a signal to it reaches nothing, whatever a scene, a copy or a red
// does. A table's stranger BELOW it is never honoured (its reads are refused like any number the suite did not make).
const NEVER_A_PID_FROM = 2 ** 22;
const strangersOf = (list) => new Map((Array.isArray(list) ? list : []).filter((s) => s && Number.isSafeInteger(Number(s.pid)) && Number(s.pid) >= NEVER_A_PID_FROM).map((s) => [Number(s.pid), s]));
// B-25a2: ONLY A STRANGER OF THE TABLE (2^22 and above) IS EVER ADOPTED — a number a real process can hold is never presented as a
// child of ours (the kill law: a walk that took it for the job's would signal it)
const adoptOf = (adopt, strangers) => new Map(Object.entries(adopt && typeof adopt === 'object' ? adopt : {}).map(([p, kids]) => [Number(p), (Array.isArray(kids) ? kids : []).map(Number).filter((k) => strangers.has(k))]).filter(([p, kids]) => p > 1 && kids.length));
const gone = (p) => Object.assign(new Error(`ENOENT: no such file or directory, open '${p}'`), { code: 'ENOENT', errno: -2, syscall: 'open', path: p });
// THE BELT (主开发 r8947, lane bl-windows — the 431 proof's first-try red of §2, NOT placed): a table this stand-in could not PARSE is
// NOT READ — a read of a process it cannot judge then answers EIO, never «no such file». The release answered an EMPTY table on any parse
// failure, so a torn read hid every process the scenes set free at once (the short-read law broken inside a test's own stand-in). An
// ABSENT table stays the answer it was (empty): the suite removes its table only at its very end
const notRead = (p) => Object.assign(new Error(`EIO: the stand-in's table could not be read, so this process is not judged, read '${p}'`), { code: 'EIO', errno: -5, syscall: 'read', path: p });
/** THE DECISION for one path — reads nothing itself: → { real: true } (read it) | { text } (the table's) | throws «no such file» */
function makeJudge({ state, log = () => {} }) {
  return (p) => {
    const m = typeof p === 'string' && PID_RE.exec(p);
    if (!m) return { real: true };
    const pid = Number(m[1]), file = m[2] || '';
    let s = state(), st = s.strangers.get(pid);
    // a pid the cached moment does not know — a child born since the last walk — is asked FRESH once before it is refused (the
    // gate's first try: the witness a scene had just started was refused inside the cache's 40 ms); the fresh look reads only the
    // table and the children files of our own processes, never a stranger's
    if (!st && !s.own.has(pid)) { s = state(true); st = s.strangers.get(pid); }
    if (st) { log('table', pid, file); const v = (st.files || {})[file]; if (v === undefined) throw gone(p); return { text: String(v) }; }
    if (s.own.has(pid) && s.adopt && s.adopt.has(pid) && file === `task/${pid}/children`) { log('read', pid, file); return { real: true, add: s.adopt.get(pid) }; }   // B-25a2: with the table's adopted made-up children
    if (s.own.has(pid)) { log('read', pid, file); return { real: true }; }
    if (s.table === 'unread') { log('not-read', pid, file); throw notRead(p); }   // the belt: its table not read — not «gone»
    log('refused', pid, file); throw gone(p);
  };
}
function install({ table: tablePath, roots, logPath }) {
  if (fs.__vsStandin) return;
  fs.__vsStandin = true;
  const rf = fs.readFileSync, rl = fs.readlinkSync, rd = fs.readdirSync, prf = fs.promises.readFile, prd = fs.promises.readdir;
  let cache = null, cacheAt = 0;
  const table = () => { let raw; try { raw = rf.call(fs, tablePath, 'utf8'); } catch (e) { return { own: [], strangers: [], read: e && e.code === 'ENOENT' ? 'absent' : 'unread' }; } try { return { ...JSON.parse(raw), read: 'ok' }; } catch { return { own: [], strangers: [], read: 'unread' }; } };
  const kids = (p) => { try { return String(rf.call(fs, `/proc/${p}/task/${p}/children`, 'utf8')).trim().split(/\s+/).filter(Boolean).map(Number); } catch { return []; } };
  const tree = (root, into) => { const q = [root]; into.add(root); while (q.length && into.size < 4096) { const p = q.shift(); for (const c of kids(p)) if (!into.has(c)) { into.add(c); q.push(c); } } return into; };
  const state = (fresh = false) => {   // own and strangers, cached a moment (a walk reads many files); `fresh` walks again
    if (!fresh && cache && Date.now() - cacheAt < 40) return cache;
    const t = table(), own = new Set([process.pid]);
    for (const r of [...roots, ...(t.own || [])]) if (Number(r) > 1) tree(Number(r), own);
    const strangers = strangersOf(t.strangers);
    cache = { own, strangers, adopt: adoptOf(t.adopt, strangers), table: t.read, ownRows: Array.isArray(t.own) ? t.own.length : 0 }; cacheAt = Date.now();
    return cache;
  };
  const log = (what, pid, file) => { if (logPath) try { fs.appendFileSync(logPath, `${process.pid} ${what} ${pid} ${file || ''}\n`); } catch { } };
  const judge = makeJudge({ state, log });
  const listing = (opts) => { const s = state(), names = [...new Set([...s.own, ...s.strangers.keys()])].map(String); log('list', names.length); return opts && opts.withFileTypes ? names.map((name) => ({ name, isDirectory: () => true, isFile: () => false, isSymbolicLink: () => false })) : names; };
  const isProc = (p) => p === '/proc' || p === '/proc/';
  const asText = (t, a) => ((a[0] === 'utf8' || a[0] === 'utf-8' || a[0] === 'latin1' || (a[0] && a[0].encoding)) ? t : Buffer.from(t, 'latin1'));
  // r8947 (2): WHAT THIS STAND-IN SAW — for a leg that names its miss: the cached moment the last reads used (its table read ok / unread
  // / absent, its rows, whether it holds each pid, its age) and a fresh look beside it
  fs.__vsStandinView = (pids = []) => {
    const c = cache, at = cacheAt, f = state(true), v = (x) => ({ table: x.table, ownRows: x.ownRows, has: pids.map((p) => x.own.has(Number(p))) });
    // each pid straight from the process table — ONLY one the fresh look holds as OURS (never a stranger's file: r7673)
    const real = pids.map((p) => { if (!f.own.has(Number(p))) return { pid: Number(p), notOurs: true }; try { const t = String(rf.call(fs, `/proc/${p}/stat`, 'latin1')); const x = t.slice(t.lastIndexOf(') ') + 2).split(' '); return { pid: Number(p), state: x[0], pgid: Number(x[2]), start: Number(x[19]) }; } catch (e) { return { pid: Number(p), error: e && e.code }; } });
    return { cached: c ? { ...v(c), ageMs: Date.now() - at } : null, fresh: v(f), real };
  };
  fs.readdirSync = function (p, ...a) { if (isProc(p)) return listing(a[0]); const j = judge(p); return j.real ? rd.call(fs, p, ...a) : []; };
  const withAdopted = (v, add) => { if (!add || !add.length) return v; const t = Buffer.isBuffer(v) ? v.toString('latin1') : String(v), out = t + (t && !/\s$/.test(t) ? ' ' : '') + add.join(' ') + ' '; return Buffer.isBuffer(v) ? Buffer.from(out, 'latin1') : out; };
  fs.readFileSync = function (p, ...a) { const j = judge(p); return j.real ? withAdopted(rf.call(fs, p, ...a), j.add) : asText(j.text, a); };
  fs.readlinkSync = function (p, ...a) { const j = judge(p); return j.real ? rl.call(fs, p, ...a) : j.text; };
  fs.promises.readdir = async function (p, ...a) { if (isProc(p)) return listing(a[0]); const j = judge(p); return j.real ? prd.call(fs.promises, p, ...a) : []; };
  fs.promises.readFile = async function (p, ...a) { const j = judge(p); return j.real ? withAdopted(await prf.call(fs.promises, p, ...a), j.add) : asText(j.text, a); };
}
const E = process.env;
if (E.VS_STANDIN_TABLE && E.VS_STANDIN_ROOT) install({ table: E.VS_STANDIN_TABLE, roots: String(E.VS_STANDIN_ROOT).split(',').map(Number).filter((n) => n > 1), logPath: E.VS_STANDIN_LOG || '' });
module.exports = { makeJudge, install, PID_RE, NEVER_A_PID_FROM, strangersOf, adoptOf };
