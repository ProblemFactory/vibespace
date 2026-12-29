'use strict';
// THE DISPLAY's OWN LEFTOVERS (lane bl-windows, 主开发 r7304 / r7311 — the dead display sockets): an X server ended
// HARD (SIGKILL, alone or with its group) leaves its socket <root>/.X11-unix/X<n> and its lock file <root>/.X<n>-lock;
// every later reader of the display folder pays for them (the hub's start-time probe), and nothing in the tree ever
// removed one. SHARED: the product's display teardown (src/desktop-serve.js — the daemon bundles it), the singleton
// Desktop's stop (src/vnc.js) and the suites that start their own X servers call THIS one rule.
// THE LAW (r7304), every clause a check below:
//   · ONLY the display THE CALLER started, by the number IT recorded at the start — never a listing of the folder,
//     never a number nobody recorded (no sweep anywhere);
//   · ONLY after its server is gone — its pid dead, or alive under another start time (a recycled pid), READ AGAIN here;
//   · never through a LINK (r7311 (1)): the socket entry must BE a socket, the lock a regular file, the socket's folder
//     a plain folder — each read without following (lstat; the lock opened O_NOFOLLOW and its type read from the open
//     handle); a link planted at a name is «kept: not ours», never read through and never removed;
//   · never another's: a lock that names another pid (or is no lock at all) keeps BOTH files — the number is someone
//     else's now; an entry another user owns is not ours;
//   · never one somebody listens on: the socket must REFUSE a connect (a live server — a recycled number — answers);
//   · each entry is looked at AGAIN (same device and inode) right before it is removed.
// OFF THE LOOP (r7311 (2)): every step is asynchronous (fs.promises, net); the connect test is bounded by CONNECT_MS.
// It answers what it did, by name — { display, socket, lock, removed, said } — 'removed' · 'absent' · 'kept: <why>';
// a call it cannot judge removes nothing: { refused: 'bad-display' | 'no-server-record' }.
const fs = require('fs');
const net = require('net');
const path = require('path');

const X_ROOT = '/tmp';
const CONNECT_MS = 250;      // the connect test's bound: a refused connect answers at once, a live server at once; no answer in 250 ms keeps the socket
const GONE_STEP_MS = 100;    // waitServerGone's look interval

/** ':12' | '12' | 12 → 12; anything else → null (never a pattern, never a range). */
function displayNumber(d) {
  const s = typeof d === 'number' ? String(d) : String(d == null ? '' : d).replace(/^:/, '');
  if (!/^\d{1,5}$/.test(s)) return null;
  const n = Number(s);
  return n <= 65535 ? n : null;
}

/** The start time /proc states for `pid` now (stat field 22); null ONLY when the entry is truly absent (ENOENT / ESRCH — the
 *  process is gone); any other failure (EMFILE, EACCES, EIO, a planted EISDIR) is `{ unread: <code> }` — NEVER «gone»
 *  (主开发 r7369 (1): an unread process table is «not read»). */
async function startOf(pid, procRoot = '/proc') {
  try {
    const s = await fs.promises.readFile(path.join(procRoot, String(pid), 'stat'), 'latin1');
    const f = s.slice(s.lastIndexOf(')') + 2).split(' ');
    if (/[ZXx]/.test(f[0]) && !(f[0] === 'Z' && Number(f[17]) > 1)) return null;   // r19368: it has ended, its last thread too, though nobody collected it (src/proc-identity.js endedRow; node's own modules alone here)
    return f[19] || null;
  } catch (e) { return e && (e.code === 'ENOENT' || e.code === 'ESRCH') ? null : { unread: (e && e.code) || 'error' }; }
}

/** The server's state now: 'gone' (no process at `pid`, or one under another start time — a recycled pid) · 'alive' ·
 *  'unread:<code>' (its process table could not be read: never taken for gone). A dead but UNREAPED server (a zombie keeps its
 *  stat and its start) is gone too, once its last thread has ended: where nobody collects it its files were kept for good (r19368). */
async function serverState({ pid, start, procRoot = '/proc' } = {}) {
  const now = await startOf(pid, procRoot);
  if (now && typeof now === 'object') return `unread:${now.unread}`;
  return now == null || String(now) !== String(start) ? 'gone' : 'alive';
}

/** Wait (bounded) until the server is gone → 'gone'; at the bound its last state ('alive' or 'unread:<code>') — an unread table
 *  never ends the wait early. */
async function waitServerGone({ pid, start, waitMs = 3000, stepMs = GONE_STEP_MS, procRoot = '/proc' } = {}) {
  const until = Date.now() + Math.max(0, waitMs);
  for (;;) {
    const st = await serverState({ pid, start, procRoot });
    if (st === 'gone') return 'gone';
    if (Date.now() >= until) return st;
    await new Promise((r) => setTimeout(r, stepMs));
  }
}

/** The bounded connect test: 'listened' | 'refused' | 'no-answer' (no answer within `ms`) | the error's code. `open` = the legs'
 *  seam (a connect that never completes). */
function connectTest(sockPath, ms = CONNECT_MS, { open = (o) => net.connect(o) } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const end = (v) => { if (done) return; done = true; clearTimeout(t); try { c.destroy(); } catch { /* closed */ } resolve(v); };
    const c = open({ path: sockPath });
    const t = setTimeout(() => end('no-answer'), ms);
    c.once('connect', () => end('listened'));
    c.once('error', (e) => end(e && e.code === 'ECONNREFUSED' ? 'refused' : String((e && e.code) || 'error')));
  });
}

const sameEntry = (a, b) => !!(a && b && a.dev === b.dev && a.ino === b.ino);
async function lstatOrNull(p) { try { return await fs.promises.lstat(p); } catch (e) { return e && e.code === 'ENOENT' ? null : { error: e.code || 'error' }; } }

/** The lock's own pid, read WITHOUT following: → { absent } | { pid, st } | { kept: why }. */
async function readLock(lockPath, uid) {
  let h = null;
  try {
    h = await fs.promises.open(lockPath, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  } catch (e) {
    if (e && e.code === 'ENOENT') return { absent: true };
    if (e && e.code === 'ELOOP') return { kept: 'kept: not ours (a link at the lock\'s name)' };
    return { kept: `kept: unreadable lock (${(e && e.code) || 'error'})` };
  }
  try {
    const st = await h.stat();
    if (!st.isFile()) return { kept: 'kept: not ours (the lock is no regular file)' };
    if (uid != null && st.uid !== uid) return { kept: 'kept: not ours (another user\'s lock)' };
    const buf = Buffer.alloc(64);
    const { bytesRead } = await h.read(buf, 0, 64, 0);
    const m = /^\s*(\d+)\s*$/.exec(buf.subarray(0, bytesRead).toString('latin1'));
    if (!m) return { kept: 'kept: not a display lock (no pid in it)' };
    return { pid: Number(m[1]), st };
  } finally { await h.close(); }   // a failed close rejects the judgement: its callers say it (never an empty catch)
}

/**
 * Remove the ended display's OWN socket and lock — the law in the header.
 * `display` = the number the caller recorded at its server's start; `serverPid` / `serverStart` = that server's
 * identity recorded at the same moment. `root` = the folder the X server's files live under ('/tmp' — the legs' seam).
 */
async function removeEndedDisplayFiles({ display, serverPid, serverStart, root = X_ROOT, procRoot = '/proc', connectMs = CONNECT_MS, connect = connectTest, uid = typeof process.getuid === 'function' ? process.getuid() : null } = {}) {
  const n = displayNumber(display);
  if (n == null) return { refused: 'bad-display', display: display == null ? null : String(display), removed: [], said: `display ${String(display)}: not a recorded display number — nothing removed` };
  if (!(Number(serverPid) > 1) || serverStart == null || serverStart === '') return { refused: 'no-server-record', display: n, removed: [], said: `display :${n}: no recorded server identity — nothing removed` };
  const out = { display: n, socket: null, lock: null, removed: [] };
  const say = () => { out.said = `display :${n} — socket ${out.socket} · lock ${out.lock}`; return out; };
  const keepBoth = (why) => { out.socket = out.socket || why; out.lock = out.lock || why; return say(); };
  const state = await serverState({ pid: serverPid, start: serverStart, procRoot });
  if (state.startsWith('unread:')) return keepBoth(`kept: not read (its process table: ${state.slice(7)})`);
  if (state !== 'gone') return keepBoth('kept: its server lives');
  const dir = path.join(root, '.X11-unix');
  const sockPath = path.join(dir, `X${n}`);
  const lockPath = path.join(root, `.X${n}-lock`);
  // the lock first: one that names another pid makes the number someone else's — both are kept
  const lock = await readLock(lockPath, uid);
  if (lock.kept) return keepBoth(lock.kept);
  if (lock.pid != null && lock.pid !== Number(serverPid)) return keepBoth(`kept: another's lock (pid ${lock.pid})`);
  // the socket: its folder a plain folder, the entry itself a socket of ours, nobody listening
  const dst = await lstatOrNull(dir);
  let sockSt = null;
  if (!dst) out.socket = 'absent';
  else if (dst.error || !dst.isDirectory()) return keepBoth(dst.error ? `kept: its folder unreadable (${dst.error})` : 'kept: not ours (its folder is no plain folder)');
  else {
    sockSt = await lstatOrNull(sockPath);
    if (!sockSt) out.socket = 'absent';
    else if (sockSt.error) return keepBoth(`kept: unreadable socket (${sockSt.error})`);
    else if (!sockSt.isSocket()) return keepBoth('kept: not ours (no socket at its name)');
    else if (uid != null && sockSt.uid !== uid) return keepBoth('kept: not ours (another user\'s socket)');
    else {
      const c = await connect(sockPath, connectMs);
      if (c === 'listened') return keepBoth('kept: listened on (a live server holds the number)');
      if (c === 'no-answer') return keepBoth(`kept: no answer in ${connectMs} ms`);
      if (c !== 'refused') return keepBoth(`kept: its connect test answered ${c}`);
    }
  }
  // removal: each entry looked at again — the same entry, still not a link — right before it goes
  if (sockSt && !out.socket) {
    const again = await lstatOrNull(sockPath);
    if (again && !again.error && again.isSocket() && sameEntry(again, sockSt)) {
      try { await fs.promises.unlink(sockPath); out.socket = 'removed'; out.removed.push(sockPath); } catch (e) { out.socket = e && e.code === 'ENOENT' ? 'absent' : `kept: could not remove (${(e && e.code) || 'error'})`; }
    } else out.socket = again ? 'kept: replaced since it was looked at' : 'absent';
  }
  if (lock.absent) out.lock = 'absent';
  else {
    const again = await lstatOrNull(lockPath);
    if (again && !again.error && again.isFile() && sameEntry(again, lock.st)) {
      try { await fs.promises.unlink(lockPath); out.lock = 'removed'; out.removed.push(lockPath); } catch (e) { out.lock = e && e.code === 'ENOENT' ? 'absent' : `kept: could not remove (${(e && e.code) || 'error'})`; }
    } else out.lock = again ? 'kept: replaced since it was looked at' : 'absent';
  }
  return say();
}

module.exports = { removeEndedDisplayFiles, waitServerGone, serverState, startOf, displayNumber, connectTest, X_ROOT, CONNECT_MS, GONE_STEP_MS };
