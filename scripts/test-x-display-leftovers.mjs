#!/usr/bin/env node
// THE DISPLAY's OWN LEFTOVERS (lane bl-windows, 主开发 r7304 / r7311 — the dead display sockets): src/x-display-leftovers.js
// removes an ended X server's socket <root>/.X11-unix/X<n> and lock <root>/.X<n>-lock ONLY by the number and the identity
// recorded at its start, only once that server is gone, never through a link, never a socket somebody listens on, never by
// listing the folder. Fast: no real display server — a STAND-IN (a node child that binds the socket and writes the lock with
// its pid; on SIGTERM it removes both, keeps both, or ignores the signal; a SIGKILL keeps both), in a scratch root, never a
// fixed path under the temp folder. Every leg has its RED: a mutant copy of the helper (one clause cut) or the wiring without
// the call — and the red must be red.
//   ① ended on SIGTERM ⇒ nothing left, nothing removed («absent»)
//   ② ended HARD ⇒ its two files removed by its recorded number (RED: the removal cut)
//   ③ another number's dead files beside it are untouched (RED: a listing mutant takes them)
//   ④ its number listened on again (a live server, no lock) ⇒ kept (RED: the connect test cut)
//   ⑤ its server alive (same start) ⇒ kept; the pid recycled (another start) ⇒ gone ⇒ removed (REDs: start ignored · alive ignored)
//   ⑥ a lock naming another pid ⇒ both kept (RED: the lock's pid not compared)
//   ⑦ links (r7311 (1)): a link at the socket's name, at the lock's name, or as the socket's folder ⇒ «kept: not ours»; the
//      link and its target untouched (REDs: lstat → stat, O_NOFOLLOW cut)
//   ⑦b (r7369) an UNREAD process table ⇒ «kept: not read», the wait never ends early (RED: the catch-all); the SECOND LOOK keeps a
//      socket replaced after the connect test (RED: no second look); another user's lock / socket (REDs: owner checks cut); a folder
//      at the lock's name (RED: its type not judged); ⑦(c)'s folder-as-link RED
//   ⑧ off the loop (r7311 (2)): no synchronous call in the module; a connect that NEVER completes answers «no-answer» and the socket
//      is kept (RED: the timer cut — it hangs)
//   ⑨ refusals: a non-number display or no recorded identity ⇒ nothing touched
//   ⑩ WIRING desktop-serve: the keeper's Stop of an app whose display part dies without its files ⇒ its two files gone after
//      the teardown, the person's Stop answered first (RED: the call cut — the files stay)
//   ⑪ WIRING vnc.js: stop() of the Desktop's server that dies without its files ⇒ afterStop removes them (RED: the call cut)
//   ⑬ unit B's cure (r7620 (4) / (5)): the rooted end lists ONCE MORE after its grace — a rooted process whose own end starts a
//      rooted child inside the grace leaves none standing (RED: the late listing off); the graces share the road's ONE deadline
//   ⑫ THE STANDING GUARD (unit B, r7311 (7)): every file under scripts/ that STARTS a display server itself is a ledger row naming its
//      SIGTERM-first end (an anchor its text must hold); a new start with no row, or a row whose anchor is gone, is RED (planted reds)
// Run: node scripts/test-x-display-leftovers.mjs
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, anchored, freePort, endRootedProcesses } from './scratch.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const XL_PATH = path.join(repo, 'src/x-display-leftovers.js');
const XL = require(XL_PATH);
const D = require(path.join(repo, 'src/desktop-display.js'));
const K = require(path.join(repo, 'src/server/desktop-app-keeper.js'));
const M = require(path.join(repo, 'src/desktop-apps.js'));
const { VncManager } = require(path.join(repo, 'src/vnc.js'));

let pass = 0, fail = 0;
const ok = (c, name, extra) => {
  if (typeof c !== 'boolean') throw new TypeError(`ok(«${name}»): the verdict must be a boolean`);
  if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1200) : ''}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 5000, step = 25) => { const t = Date.now() + ms; while (Date.now() < t) { const v = await fn(); if (v) return v; await sleep(step); } return null; };
const exists = (p) => { try { fs.lstatSync(p); return true; } catch { return false; } };

const root = scratch('x-leftovers');
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(root, { recursive: true });
const R = path.join(root, 'r');   // the stand-in «/tmp»
fs.mkdirSync(R, { recursive: true });
const sockOf = (n, r = R) => path.join(r, '.X11-unix', `X${n}`);
const lockOf = (n, r = R) => path.join(r, `.X${n}-lock`);

// ── THE STAND-IN X SERVER: argv root n mode [nolock] — mode clean | keep | stubborn ──
const STAND_IN = path.join(root, 'stand-in-x.cjs');
fs.writeFileSync(STAND_IN, `#!${process.execPath}
const net = require('net'), fs = require('fs'), path = require('path');
let args = process.argv.slice(2);
let [rootDir, n, mode, noLock] = args;
// the Desktop's form: --root R --mode M, then the server's own [':N', '-displayfd', '3', ..., '-rfbunixpath', F]
let rfb = null;
if (rootDir === '--root') {
  rootDir = args[1]; mode = args[3]; noLock = ''; const a = args.slice(4);
  const i = a.indexOf('-rfbunixpath'); rfb = i >= 0 ? a[i + 1] : null;
  n = String(a[0]).startsWith(':') ? a[0].slice(1) : String(30000 + (process.pid % 1000));
}
const dir = path.join(rootDir, '.X11-unix'); fs.mkdirSync(dir, { recursive: true });
const sock = path.join(dir, 'X' + n), lock = path.join(rootDir, '.X' + n + '-lock');
if (noLock !== 'nolock') fs.writeFileSync(lock, String(process.pid).padStart(10) + '\\n');
const srv = net.createServer((c) => c.end());
srv.listen(sock, () => {
  const say = () => { try { fs.writeSync(3, n + '\\n'); } catch {} process.stdout.write('ready\\n'); };
  if (rfb) { const t = net.createServer((c) => c.end()); t.listen(rfb, say); } else say();
});
process.on('SIGTERM', () => {
  if (mode === 'stubborn') return;
  if (mode === 'clean') { try { fs.unlinkSync(sock); } catch {} try { fs.unlinkSync(lock); } catch {} }
  process.exit(0);   // 'keep': it dies on SIGTERM WITHOUT removing its files (a crash at the end, as a SIGKILL leaves them)
});
setInterval(() => {}, 1 << 30);
`, { mode: 0o755 });
const kids = new Set();
process.on('exit', () => { for (const k of kids) { try { k.kill('SIGKILL'); } catch { /* gone */ } } });
const standIn = (n, mode = 'clean', { nolock = false, r = R } = {}) => new Promise((resolve, reject) => {
  const c = spawn(process.execPath, [STAND_IN, r, String(n), mode, nolock ? 'nolock' : ''], { stdio: ['ignore', 'pipe', 'inherit'] });
  kids.add(c);
  const t = setTimeout(() => reject(new Error(`stand-in :${n} never ready`)), 5000);
  c.stdout.on('data', async (d) => { if (String(d).includes('ready')) { clearTimeout(t); resolve({ c, pid: c.pid, start: await XL.startOf(c.pid), n }); } });
  c.once('exit', () => kids.delete(c));
});
const endOf = (s, sig) => new Promise((r) => { if (s.c.exitCode !== null || s.c.signalCode) { r(); return; } s.c.once('exit', () => r()); s.c.kill(sig); });
const mutant = (name, edits) => {   // a mutant copy of the helper (builtins only — it runs from anywhere), one clause cut
  let src = fs.readFileSync(XL_PATH, 'utf8');
  for (const [a, b] of edits) src = anchored(src, a, b, name);
  const p = path.join(root, `mut-${name}.cjs`);
  fs.writeFileSync(p, src);
  return require(p);
};
const call = (H, s, extra = {}) => H.removeEndedDisplayFiles({ display: `:${s.n}`, serverPid: s.pid, serverStart: s.start, root: R, ...extra });

try {
  console.log('① ended on SIGTERM ⇒ nothing left, nothing removed');
  {
    const s = await standIn(11, 'clean');
    await endOf(s, 'SIGTERM');
    const r = await call(XL, s);
    ok(r.socket === 'absent' && r.lock === 'absent' && r.removed.length === 0 && !exists(sockOf(11)) && !exists(lockOf(11)), 'a server that removed its own files: both «absent», nothing removed', r);
  }
  console.log('② ended HARD ⇒ its own two files removed by its recorded number');
  {
    const s = await standIn(12, 'clean');
    await endOf(s, 'SIGKILL');
    ok(exists(sockOf(12)) && exists(lockOf(12)), 'the premise: a SIGKILL leaves the socket and the lock');
    const NOREMOVE = mutant('no-removal', [["try { await fs.promises.unlink(sockPath); out.socket = 'removed';", "try { out.socket = 'removed';"], ["try { await fs.promises.unlink(lockPath); out.lock = 'removed';", "try { out.lock = 'removed';"]]);
    await call(NOREMOVE, s);
    ok(exists(sockOf(12)) && exists(lockOf(12)), 'RED: with the removal cut the two files stay (the release: nothing removes them)');
    const s13 = await standIn(13, 'clean'); await endOf(s13, 'SIGKILL');   // ③'s neighbour, dead beside it
    const r = await call(XL, s);
    ok(r.socket === 'removed' && r.lock === 'removed' && !exists(sockOf(12)) && !exists(lockOf(12)), 'the helper removes exactly its two files', r);
    console.log('③ another number\'s dead files beside it are untouched');
    ok(exists(sockOf(13)) && exists(lockOf(13)), 'the dead :13 beside it is untouched — no number nobody handed in');
    const LISTING = mutant('listing', [["  // removal: each entry looked at again", "  for (const f of await fs.promises.readdir(dir)) { try { await fs.promises.unlink(path.join(dir, f)); } catch { /* gone */ } }\n  // removal: each entry looked at again"]]);
    const s14 = await standIn(14, 'clean'); await endOf(s14, 'SIGKILL');
    await call(LISTING, s14);
    ok(!exists(sockOf(13)), 'RED: a listing mutant takes another number\'s socket');
    for (const n of [13, 14]) { try { fs.unlinkSync(sockOf(n)); } catch { } try { fs.unlinkSync(lockOf(n)); } catch { } }
  }
  console.log('④ its number listened on again (a live server, no lock) ⇒ kept');
  {
    const s = await standIn(15, 'clean'); await endOf(s, 'SIGKILL');
    fs.unlinkSync(sockOf(15)); fs.unlinkSync(lockOf(15));
    const live = await standIn(15, 'clean', { nolock: true });   // a NEW server on the same number, no lock
    const r = await call(XL, s);
    ok(/^kept: listened on/.test(r.socket) && exists(sockOf(15)), 'a socket a live server listens on is kept, said', r);
    const NOCONNECT = mutant('no-connect', [["const c = await connect(sockPath, connectMs);", "const c = 'refused';"]]);
    await call(NOCONNECT, s);
    ok(!exists(sockOf(15)), 'RED: with the connect test cut, a LIVE server\'s socket is removed');
    await endOf(live, 'SIGKILL'); try { fs.unlinkSync(sockOf(15)); } catch { }
  }
  console.log('⑤ its server alive (the same start) ⇒ kept; a recycled pid (another start) ⇒ gone ⇒ removed');
  {
    const alive = await standIn(16, 'stubborn', { nolock: true });   // a live process with no socket of :17 (its own :16 aside)
    const dead = await standIn(17, 'clean'); await endOf(dead, 'SIGKILL');
    fs.writeFileSync(lockOf(17), String(alive.pid).padStart(10) + '\n');   // :17's lock names the live pid (the recorded server)
    const asAlive = await XL.removeEndedDisplayFiles({ display: ':17', serverPid: alive.pid, serverStart: alive.start, root: R });
    ok(asAlive.socket === 'kept: its server lives' && exists(sockOf(17)) && exists(lockOf(17)), 'its recorded server still that process ⇒ both kept', asAlive);
    const NOALIVE = mutant('no-alive', [["  if (state !== 'gone') return keepBoth('kept: its server lives');\n", ""]]);
    const rA = await NOALIVE.removeEndedDisplayFiles({ display: ':17', serverPid: alive.pid, serverStart: alive.start, root: R });
    ok(rA.socket === 'removed', 'RED: with the alive check cut, a live server\'s files are removed', rA);
    const dead2 = await standIn(17, 'clean'); await endOf(dead2, 'SIGKILL');
    fs.writeFileSync(lockOf(17), String(alive.pid).padStart(10) + '\n');
    const NOSTART = mutant('pid-only', [["return now == null || String(now) !== String(start) ? 'gone' : 'alive';", "return now == null ? 'gone' : 'alive';"]]);
    const rS = await NOSTART.removeEndedDisplayFiles({ display: ':17', serverPid: alive.pid, serverStart: '1', root: R });
    ok(rS.socket === 'kept: its server lives', 'RED: a pid-only check takes a recycled pid for the server and keeps', rS);
    const recycled = await XL.removeEndedDisplayFiles({ display: ':17', serverPid: alive.pid, serverStart: '1', root: R });
    ok(recycled.socket === 'removed' && recycled.lock === 'removed', 'the pid alive under ANOTHER start time is not the server: gone ⇒ removed', recycled);
    await endOf(alive, 'SIGKILL'); for (const n of [16]) { try { fs.unlinkSync(sockOf(n)); } catch { } }
  }
  console.log('⑥ a lock naming another pid ⇒ both kept');
  {
    const s = await standIn(18, 'clean'); await endOf(s, 'SIGKILL');
    fs.writeFileSync(lockOf(18), String(424242).padStart(10) + '\n');
    const r = await call(XL, s);
    ok(/^kept: another's lock \(pid 424242\)/.test(r.socket) && exists(sockOf(18)) && exists(lockOf(18)), 'the number is someone else\'s now: both kept', r);
    const NOLOCKPID = mutant('no-lock-pid', [["if (lock.pid != null && lock.pid !== Number(serverPid)) return keepBoth(`kept: another's lock (pid ${lock.pid})`);", ""]]);
    await call(NOLOCKPID, s);
    ok(!exists(sockOf(18)), 'RED: with the lock\'s pid not compared, another\'s display is removed');
    try { fs.unlinkSync(lockOf(18)); } catch { }
  }
  console.log('⑦ links (r7311 (1)): never read through, never removed');
  {
    const other = path.join(root, 'elsewhere'); fs.mkdirSync(other, { recursive: true });
    // (a) a link at the SOCKET's name, pointing at a real dead socket elsewhere
    const s = await standIn(19, 'clean', { r: other }); await endOf(s, 'SIGKILL');
    fs.mkdirSync(path.join(R, '.X11-unix'), { recursive: true });
    fs.symlinkSync(sockOf(19, other), sockOf(19)); fs.unlinkSync(lockOf(19, other));
    const ra = await call(XL, s);
    ok(/^kept: not ours/.test(ra.socket) && fs.lstatSync(sockOf(19)).isSymbolicLink() && exists(sockOf(19, other)), 'a link at the socket\'s name: «kept: not ours», the link and its target untouched', ra);
    const STAT = mutant('stat-follows', [["async function lstatOrNull(p) { try { return await fs.promises.lstat(p); }", "async function lstatOrNull(p) { try { return await fs.promises.stat(p); }"]]);
    await call(STAT, s);
    ok(!exists(sockOf(19)), 'RED: a helper that follows the link (stat) removes at the link\'s name');
    try { fs.unlinkSync(sockOf(19, other)); } catch { }
    // (b) a link at the LOCK's name, pointing at a file that names the server's pid
    const s2 = await standIn(20, 'clean'); await endOf(s2, 'SIGKILL');
    const bait = path.join(other, 'bait-lock'); fs.writeFileSync(bait, String(s2.pid).padStart(10) + '\n');
    fs.unlinkSync(lockOf(20)); fs.symlinkSync(bait, lockOf(20));
    const rb = await call(XL, s2);
    ok(/^kept: not ours \(a link at the lock's name\)/.test(rb.lock) && exists(sockOf(20)) && fs.lstatSync(lockOf(20)).isSymbolicLink() && exists(bait), 'a link at the lock\'s name: never read through, both kept, the target untouched', rb);
    const FOLLOW = mutant('lock-follows', [["fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK", "fs.constants.O_RDONLY | fs.constants.O_NONBLOCK"]]);
    const rbm = await call(FOLLOW, s2);
    ok(rbm.socket === 'removed', 'RED: a helper that opens the lock through its link reads the bait and removes the socket', rbm);
    try { fs.unlinkSync(lockOf(20)); } catch { }
    // (c) the socket's FOLDER is a link
    const R2 = path.join(root, 'r2'), real = path.join(root, 'real-dir'); fs.mkdirSync(R2, { recursive: true }); fs.mkdirSync(real, { recursive: true });
    const s3 = await standIn(21, 'clean', { r: real }); await endOf(s3, 'SIGKILL');
    fs.symlinkSync(path.join(real, '.X11-unix'), path.join(R2, '.X11-unix')); fs.unlinkSync(lockOf(21, real));
    const rc = await XL.removeEndedDisplayFiles({ display: ':21', serverPid: s3.pid, serverStart: s3.start, root: R2 });
    ok(/^kept: not ours \(its folder is no plain folder\)/.test(rc.socket) && exists(sockOf(21, real)), 'the socket\'s folder is a link: kept, the target folder\'s socket untouched', rc);
    const FOLDER = mutant('folder-follows', [["else if (dst.error || !dst.isDirectory()) return keepBoth(", "else if (dst.error) return keepBoth("]]);
    const rcm = await FOLDER.removeEndedDisplayFiles({ display: ':21', serverPid: s3.pid, serverStart: s3.start, root: R2 });
    ok(!exists(sockOf(21, real)), 'RED: with the folder check cut, the socket is removed THROUGH the folder link (the target folder\'s socket gone)', rcm);
  }
  console.log('⑦b r7369: an unread process table, the second look, another user\'s entries, a lock that is no regular file');
  {
    // (1) AN UNREAD PROCESS TABLE IS «NOT READ», NEVER «GONE»: <procRoot>/<pid>/stat is a FOLDER (EISDIR)
    const s = await standIn(23, 'clean'); await endOf(s, 'SIGKILL');
    const P = path.join(root, 'proc-unread'); fs.mkdirSync(path.join(P, '4242', 'stat'), { recursive: true });
    fs.writeFileSync(lockOf(23), String(4242).padStart(10) + '\n');
    const ru = await XL.removeEndedDisplayFiles({ display: ':23', serverPid: 4242, serverStart: '1', root: R, procRoot: P });
    ok(/^kept: not read \(its process table: EISDIR\)/.test(ru.socket) && exists(sockOf(23)) && exists(lockOf(23)), 'a process table that cannot be read is «kept: not read» — both files stay', ru);
    const wst = await XL.waitServerGone({ pid: 4242, start: '1', waitMs: 300, stepMs: 50, procRoot: P });
    ok(wst === 'unread:EISDIR', `the wait for its end never ends early on it (it answers ${wst} at its bound)`);
    const CATCHALL = mutant('unread-as-gone', [["  } catch (e) { return e && (e.code === 'ENOENT' || e.code === 'ESRCH') ? null : { unread: (e && e.code) || 'error' }; }", "  } catch { return null; }"]]);
    const rum = await CATCHALL.removeEndedDisplayFiles({ display: ':23', serverPid: 4242, serverStart: '1', root: R, procRoot: P });
    ok(rum.socket === 'removed', 'RED: with every failed read taken for «gone» (the release\'s catch-all), the files are removed', rum);
    // (2) THE SECOND LOOK: the socket replaced between the connect test and the removal is kept (a new entry at the name)
    const other = path.join(root, 'swap'); fs.mkdirSync(other, { recursive: true });
    const mkSwap = async () => { const t = await standIn(24, 'clean', { r: other }); await endOf(t, 'SIGKILL'); return sockOf(24, other); };
    const s2 = await standIn(25, 'clean'); await endOf(s2, 'SIGKILL');
    let swapIno = null;
    const swapThenRefuse = async (p) => { const n = await mkSwap(); fs.renameSync(n, p); swapIno = fs.lstatSync(p).ino; return 'refused'; };
    const rs = await call(XL, s2, { connect: swapThenRefuse });
    ok(rs.socket === 'kept: replaced since it was looked at' && exists(sockOf(25)) && fs.lstatSync(sockOf(25)).ino === swapIno, 'a socket replaced after the connect test: the NEW one is kept (the second look)', rs);
    try { fs.unlinkSync(sockOf(25)); } catch { }
    const s2b = await standIn(25, 'clean'); await endOf(s2b, 'SIGKILL');
    const NOLOOK = mutant('no-second-look', [["if (again && !again.error && again.isSocket() && sameEntry(again, sockSt)) {", "if (again && !again.error && again.isSocket()) {"]]);
    await call(NOLOOK, s2b, { connect: swapThenRefuse });
    ok(!exists(sockOf(25)), 'RED: without the second look the NEW socket is removed');
    try { fs.unlinkSync(lockOf(25)); } catch { }
    // (3) ANOTHER USER's lock, then another user's socket (the uid seam)
    const s3 = await standIn(26, 'clean'); await endOf(s3, 'SIGKILL');
    const someoneElse = process.getuid() + 1;
    const rl = await call(XL, s3, { uid: someoneElse });
    ok(/^kept: not ours \(another user's lock\)/.test(rl.lock) && exists(sockOf(26)) && exists(lockOf(26)), 'a lock another user owns: both kept', rl);
    const NOLOCKUID = mutant('no-lock-uid', [["    if (uid != null && st.uid !== uid) return { kept: 'kept: not ours (another user\\'s lock)' };\n", ""]]);
    const rlm = await call(NOLOCKUID, s3, { uid: someoneElse });
    ok(/^kept: not ours \(another user's socket\)/.test(rlm.socket), 'RED: with the lock\'s owner not compared, the judgement reaches the socket (kept only by its own owner check)', rlm);
    fs.unlinkSync(lockOf(26));
    const rsock = await call(XL, s3, { uid: someoneElse });
    ok(/^kept: not ours \(another user's socket\)/.test(rsock.socket) && exists(sockOf(26)), 'a socket another user owns: kept', rsock);
    const NOSOCKUID = mutant('no-socket-uid', [["    else if (uid != null && sockSt.uid !== uid) return keepBoth('kept: not ours (another user\\'s socket)');\n", ""]]);
    await call(NOSOCKUID, s3, { uid: someoneElse });
    ok(!exists(sockOf(26)), 'RED: with the socket\'s owner not compared, another user\'s socket is removed');
    // (4) A LOCK THAT IS NO REGULAR FILE: a folder at the lock's name
    const s4 = await standIn(27, 'clean'); await endOf(s4, 'SIGKILL');
    fs.unlinkSync(lockOf(27)); fs.mkdirSync(lockOf(27));
    const rf = await call(XL, s4).catch((e) => ({ rejected: e.code }));
    ok(/^kept: not ours \(the lock is no regular file\)/.test(rf.lock || '') && exists(sockOf(27)), 'a folder at the lock\'s name: «kept: not ours», the socket kept', rf);
    const NOFILE = mutant('lock-any-type', [["    if (!st.isFile()) return { kept: 'kept: not ours (the lock is no regular file)' };\n", ""]]);
    const rfm = await call(NOFILE, s4).catch((e) => ({ rejected: e.code }));
    ok(!/^kept: not ours \(the lock is no regular file\)/.test(rfm.lock || ''), 'RED: with the lock\'s type not judged, the folder is read as a lock (no named «kept»)', rfm);
    fs.rmdirSync(lockOf(27)); try { fs.unlinkSync(sockOf(27)); } catch { }
  }
  console.log('⑧ off the loop (r7311 (2)): no synchronous call; a connect that never completes answers «no answer» by its bound');
  {
    const code = fs.readFileSync(XL_PATH, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join('\n');
    const syncs = code.match(/\b\w+Sync\(/g) || [];
    ok(syncs.length === 0, 'the module calls nothing synchronous (fs.promises and net only)', syncs);
    ok(XL.CONNECT_MS === 250, `the connect test's bound is stated: ${XL.CONNECT_MS} ms`);
    const v = await Promise.race([XL.connectTest(path.join(root, 'no-such.sock'), 200), sleep(2000).then(() => 'hung')]);
    ok(v === 'ENOENT', `a connect to nothing answers by its code, never a hang (${v})`);
    // a connect that NEVER completes (the open seam hands a socket that never answers)
    const never = () => ({ once() { }, destroy() { } });
    const nv = await Promise.race([XL.connectTest('/never', 100, { open: never }), sleep(2000).then(() => 'hung')]);
    ok(nv === 'no-answer', `a connect that never completes answers «no-answer» at its bound (${nv})`);
    const NOTIMER = mutant('no-timer', [["const t = setTimeout(() => end('no-answer'), ms);", "const t = null;"]]);
    const nm = await Promise.race([NOTIMER.connectTest('/never', 100, { open: never }), sleep(1500).then(() => 'hung')]);
    ok(nm === 'hung', 'RED: with the timer cut, a connect that never completes hangs the judgement', nm);
    const s = await standIn(28, 'clean'); await endOf(s, 'SIGKILL');
    const rk = await call(XL, s, { connect: (p, ms) => XL.connectTest(p, ms, { open: never }) });
    ok(rk.socket === `kept: no answer in ${XL.CONNECT_MS} ms` && exists(sockOf(28)), 'the helper KEEPS a socket whose connect never answers', rk);
    try { fs.unlinkSync(sockOf(28)); fs.unlinkSync(lockOf(28)); } catch { }
  }
  console.log('⑨ refusals: nothing touched');
  {
    const s = await standIn(22, 'clean'); await endOf(s, 'SIGKILL');
    const bad = [];
    for (const d of ['x', ':-1', '1e3', ':70000', '', null]) { const r = await XL.removeEndedDisplayFiles({ display: d, serverPid: s.pid, serverStart: s.start, root: R }); if (r.refused !== 'bad-display') bad.push([d, r]); }
    const nr = await XL.removeEndedDisplayFiles({ display: ':22', serverPid: null, serverStart: s.start, root: R });
    const ns = await XL.removeEndedDisplayFiles({ display: ':22', serverPid: s.pid, serverStart: null, root: R });
    ok(bad.length === 0 && nr.refused === 'no-server-record' && ns.refused === 'no-server-record' && exists(sockOf(22)) && exists(lockOf(22)), 'a non-number display or no recorded identity: refused by name, both files untouched', { bad, nr, ns });
    try { fs.unlinkSync(sockOf(22)); fs.unlinkSync(lockOf(22)); } catch { }
  }
  console.log('⑩ WIRING desktop-serve: the Stop of an app whose display part dies without its files');
  {
    const N = 31;
    const home = path.join(root, 'home'), bin = path.join(root, 'bin'); fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(bin, { recursive: true });
    const APP = path.join(bin, 'stand-in-app'); fs.writeFileSync(APP, '#!/bin/sh\nexec sleep 600\n', { mode: 0o755 });
    const display = {
      ...D, xFilesRoot: R,
      pictureFile: (o) => D.pictureFile({ ...o, env: { TMPDIR: root } }),   // its own folder for a picture's file, never the shared /tmp
      hostFacts: async () => ({ hostId: null, bins: { fakex: '/bin/true' }, xpra: null, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }),
      RECIPES: Object.freeze({
        'fake-x': async (ctx) => {
          const sp = D.spawnDetached(process.execPath, [STAND_IN, R, String(N), 'keep'], { env: ctx.base, logFd: ctx.logFd, name: 'stand-in-x' });
          const c = await sp.spawned;
          await until(() => exists(sockOf(N)) && exists(lockOf(N)), 5000);
          ctx.onPart('x', c, { display: `:${N}`, port: 1, alsoServer: true });
          return { display: `:${N}`, port: 1, shared: false, wm: false };
        },
      }),
      waitForListen: async () => ({ ok: true }), listenerHeldBy: () => true,
      enumerateWindows: async () => ({ ok: true, why: null, windows: [] }), displaySize: async () => ({ ok: true, width: 1280, height: 800 }), applyWindowPlan: async () => ({ ok: true }),
    };
    const vncRow = M.DISPLAY_BACKENDS.find((b) => b.id === 'vnc-display');
    const BACKENDS = Object.freeze([Object.freeze({ ...vncRow, needs: Object.freeze([Object.freeze(['fakex'])]), recipes: Object.freeze({ fakex: 'fake-x' }) })]);
    const ROWS = Object.freeze([Object.freeze({ id: 'standin', label: 'Stand-in App', exec: APP, args: Object.freeze([]), category: 'app' })]);
    const lines = [], warned = []; const log = { log: (s) => lines.push(String(s)), warn: (s) => { lines.push(String(s)); warned.push(String(s)); }, error: (s) => lines.push(String(s)) };
    const scene = async (tag, { hold = false, onHold = null, settled = null } = {}) => {
      const keeper = K.create({ dataDir: path.join(root, `k-${tag}`), env: () => ({ PATH: `${bin}:${process.env.PATH}`, HOME: home }), broadcast: () => {}, display, backends: BACKENDS, registryRows: ROWS, log, tickMs: 3600e3, serverNotice: () => 1 });
      const r0 = await keeper.launch({ appId: 'standin' });
      const id = r0 && (r0.id || (r0.app && r0.app.id));
      const up = await until(() => { const r = keeper.get(id); return r && r.state === 'ready' ? r : null; }, 8000);
      // r7311 (3): THE PERSON's STOP IS NOT HELD — with `hold`, the judgement is HELD OPEN until the Stop has answered: a teardown
      // that awaited it would never answer (the race below says «held»); one that never awaits answers while it is still open
      let started = false, release = null;
      const real = XL.removeEndedDisplayFiles;
      if (hold) { const gate = new Promise((r) => { release = r; }); XL.removeEndedDisplayFiles = (a) => { started = true; return gate.then(() => real(a)); }; }
      const answered = await Promise.race([keeper.stop(id, { why: 'user' }).then(() => 'answered'), sleep(8000).then(() => 'held')]);
      const startedAtAnswer = started;
      if (hold) { if (onHold) onHold(); release(); XL.removeEndedDisplayFiles = real; }
      // B-7e49 (lane bl-ci): a scene that KEEPS its files waits on its own fact (`settled`: the judgement's warning), never the removal's
      // 3 s bound — the shutdown below still comes after the judgement said what it kept
      const gone = settled ? !!(await until(settled, 3000)) && !exists(sockOf(N)) && !exists(lockOf(N)) : await until(() => !exists(sockOf(N)) && !exists(lockOf(N)), 3000);
      try { keeper.shutdown(); } catch { }
      return { id, up: !!up, answered, startedAtAnswer, gone: !!gone };
    };
    // B-7e49 (主开发 r8972, lane bl-ci): a FACT then a quiet window — `afterFact` holds once the fact has stood 400 ms
    const FACT_QUIET_MS = 400;
    const afterFact = (fact) => { let at = 0; return () => { if (!fact()) return false; if (!at) at = Date.now(); return Date.now() - at >= FACT_QUIET_MS; }; };
    const real = XL.removeEndedDisplayFiles;
    // the red's road ends at the teardown's own judgement CALL (here the cut one, which removes nothing): the release removes nothing
    // after it — so its wait ends on that call, then the quiet window, never the removal's 3 s bound
    let cutAsked = 0;
    XL.removeEndedDisplayFiles = async () => { cutAsked++; return { removed: [], socket: 'kept: cut', lock: 'kept: cut', said: 'cut' }; };
    const red = await scene('red', { settled: afterFact(() => cutAsked > 0) });
    XL.removeEndedDisplayFiles = real;
    ok(red.up && cutAsked > 0 && !red.gone && exists(sockOf(N)) && exists(lockOf(N)), `RED: the teardown without the call — the display part's socket and lock stay (the release) — its wait ended on the teardown's own judgement call, then ${FACT_QUIET_MS} ms quiet`, red);
    try { fs.unlinkSync(sockOf(N)); fs.unlinkSync(lockOf(N)); } catch { }
    const green = await scene('green', { hold: true });
    ok(green.up && green.answered === 'answered' && green.startedAtAnswer === true, 'r7311 (3): the person\'s Stop ANSWERED while the judgement of its display\'s files was still held open — the teardown never awaits it (the reply\'s bound stays the grace: STOP_GRACE_MS + 1.5 s a part)', green);
    ok(green.gone, 'released, the judgement removes the display part\'s OWN two files (its server gone)', { green, lines: lines.filter((l) => /display :31/.test(l)) });
    ok(lines.some((l) => /display :31 — socket removed · lock removed/.test(l)), 'the hub\'s log says what it removed, by number', lines.slice(-6));
    // r7622 (the xpra measure read it): «kept: another's lock» is NOT a rung's ordinary reply — a WARNING, once a record. ONE line of the
    // stand-in gives it: while the judgement is held, the dead server's lock is rewritten to name another process
    try { fs.unlinkSync(sockOf(N)); fs.unlinkSync(lockOf(N)); } catch { }
    const w0 = warned.length;
    // B-7e49 (lane bl-ci): the scene settles on its OWN warning, then on a quiet window of 400 ms in which no further warning comes —
    // «said ONCE» stays judged over what the judgement says after its first line (a second line in that window is counted below)
    const quietAfter = (fact) => { let n = -1, at = 0; return () => { const k = warned.length; if (k !== n) { n = k; at = Date.now(); } return fact() && Date.now() - at >= 400; }; };
    const other = await scene('another', { hold: true, onHold: () => fs.writeFileSync(lockOf(N), String(424242).padStart(10) + '\n'), settled: quietAfter(() => warned.slice(w0).some((l) => /display :31 — .*kept: another's lock \(pid 424242\)/.test(l))) });
    const said = await until(() => { const w = warned.slice(w0).filter((l) => /display :31 — .*kept: another's lock \(pid 424242\)/.test(l)); return w.length ? w : null; }, 3000);
    ok(other.up && !!said && said.length === 1 && exists(sockOf(N)) && exists(lockOf(N)), 'r7622: a lock that names another process keeps both files and is said ONCE, as a WARNING (never the ordinary level: the xpra rung\'s ordinary reply after a Stop is «absent»)', { said, other });
    try { fs.unlinkSync(sockOf(N)); fs.unlinkSync(lockOf(N)); } catch { }
  }
  console.log('⑪ WIRING vnc.js: the Desktop\'s server dies on SIGTERM without its files');
  {
    const scene = async (tag) => {
      const dataDir = path.join(root, `vnc-${tag}`); fs.mkdirSync(dataDir, { recursive: true });
      const port = await freePort();
      // the Desktop's server binary: a wrapper that hands the stand-in its root and mode as its first words (vnc.js spawns it with a service env)
      const BINW = path.join(root, `desktop-server-${tag}`);
      fs.writeFileSync(BINW, `#!/bin/sh\nexec '${process.execPath}' '${STAND_IN}' --root '${R}' --mode keep "$@"\n`, { mode: 0o755 });
      const v = new VncManager({ dataDir, display: ':41', port, xvncBin: BINW, stopOnShutdown: true, xFilesRoot: R, storeWriter: { dirty: () => {} }, env: { TMPDIR: root } });
      v._startSession = async () => null;   // no desktop session program: the leg is the X server's end alone
      let started = null; try { started = await v.ensureRunning(); } catch (e) { started = { error: e.message }; }
      const premise = exists(sockOf(41)) && exists(lockOf(41)), file = { at: v.at(), stood: exists(String(v.at())) };
      const stopped = v.stop();
      const r = await Promise.race([v.afterStop, sleep(6000).then(() => 'no answer')]);
      return { started, premise, stopped, r, file };
    };
    const real = XL.removeEndedDisplayFiles;
    XL.removeEndedDisplayFiles = async () => ({ removed: [], socket: 'kept: cut', lock: 'kept: cut', said: 'cut' });
    const red = await scene('red');
    XL.removeEndedDisplayFiles = real;
    ok(red.premise && red.stopped === true && exists(sockOf(41)) && exists(lockOf(41)), 'RED: stop() without the call — the dead server\'s socket and lock stay (the release)', red);
    try { fs.unlinkSync(sockOf(41)); fs.unlinkSync(lockOf(41)); } catch { }
    const green = await scene('green');
    ok(green.premise && green.stopped === true && green.r && green.r.socket === 'removed' && green.r.lock === 'removed' && !exists(sockOf(41)) && !exists(lockOf(41)) && green.file.stood && !exists(green.file.at), 'stop() → its server gone → its OWN socket and lock removed by the number it took, and the file its picture listened at', green);
  }
  console.log('⑫ the standing guard: every start of a display server under scripts/ ends SIGTERM first');
  {
    // the servers' names built here, never spelled whole in this suite's code (the tier rule reads a suite's program names)
    const XN = ['X' + 'vfb', 'X' + 'vnc', 'X' + 'tigervnc'];
    const START = new RegExp(`\\b(?:spawn|spawnDetached|execFile)\\(\\s*['"](?:${XN.join('|')})['"]|\\.start(?:XServer|Xpra)\\(|spawnDetached\\(facts\\.bins\\.(?:${XN.join('|')})\\b`, 'g');
    // r7620 K6 (the tests round's MUST): a start through a VARIABLE is a start too — by the display server's own argument shape (its
    // first argument -displayfd: an X server's own word) …
    const DFD = '-' + 'displayfd';
    const SPAWNS = '(?:spawn|spawnDetached|execFile|spawnSync|execFileSync)';
    const START_SHAPE = new RegExp(`\\b${SPAWNS}\\(\\s*[A-Za-z_$][\\w$.]*\\s*,\\s*\\[\\s*['"]${DFD}['"]`);
    // … or a program found by a LOOKUP of a display server's name (command -v <it> · binOnPath('<it>')) and then STARTED through the
    // name it was given (a lookup that only asks whether it is installed is no start)
    const LOOKUP = new RegExp(`\\b([A-Za-z_$][\\w$]*)\\s*=[^;\\n]*?(?:command -v (?:${XN.join('|')})\\b|binOnPath\\(\\s*['"](?:${XN.join('|')})['"])`, 'g');
    const startsIn = (code) => {
      if ((code.match(START) || []).length || START_SHAPE.test(code)) return true;
      for (const m of code.matchAll(LOOKUP)) if (new RegExp(`\\b${SPAWNS}\\(\\s*${m[1].replace(/\$/g, '\\$')}\\s*,`).test(code)) return true;
      return false;
    };
    // OUT OF THE SCAN's REACH, named (r7620, said): the scan reads scripts/*.mjs; a fixture under scripts/fixtures/ that starts a
    // display server is listed here with where it runs, so the debt stays visible
    const OUT_OF_REACH = Object.freeze({ 'scripts/fixtures/app-system-driver.cjs': 'starts its display in the app-system driver\'s POD (the container\'s own namespace, its own /tmp): never on the box\'s /tmp' });
    // THE LEDGER: file → the anchor of its SIGTERM-first end (an X server ended so removes its own socket and lock)
    const LEDGER = Object.freeze({
      'scripts/capture-evdev-keymap.mjs': "xv.kill('SIGTERM')",
      'scripts/test-app-display-a11y-bus-tree.mjs': "k.kill('SIGTERM')",
      'scripts/test-app-display-secrets-chrome.mjs': "XVFB.kill('SIGTERM')",   // B-e5d3
      'scripts/measure-tier3.mjs': "process.kill(c.pid, 'SIGTERM')",   // r7620 K6: started through a lookup (binOnPath)
      'scripts/measure-window-targets.mjs': "process.kill(c.pid, 'SIGTERM')",   // r7620 K6: started through a lookup (binOnPath)
      'scripts/test-browser-display-chrome.mjs': 'endIdsGraced(xvfbId ? [xvfbId] : [])',   // r7620 K6: it ended its X server with the hard signal FIRST — now SIGTERM first, by its identity
      'scripts/test-browser-live.mjs': "endChild(c, 'SIGTERM', { group: true })",
      'scripts/test-browser-tier3-chrome.mjs': "endOwn(xserver.kid, 'the X server', 'SIGTERM')",   // r7620 K6: started through a variable · r15612: ended through its handle, the answer read
      'scripts/test-desktop-display.mjs': 'async function endOwnX(',   // r7311: its three hard ends
      'scripts/test-exit-forward-measure.mjs': "endChild(k, 'SIGTERM')",   // row B-0673 unit 1: the measure's own screen for a real back press
      'scripts/test-remoteapp-launch.mjs': "endChild(c, 'SIGTERM', { group: true })",   // r7311
      'scripts/test-window-dialog.mjs': "endChild(c, 'SIGTERM', { group: true })",   // r7311
      'scripts/test-window-target.mjs': "endChild(k, 'SIGTERM', { group: true })",   // r7311: lane E's viewer
      'scripts/test-window-targets.mjs': "endOwn(c, nameOf(c), 'SIGTERM')",   // r7620 K6: started through a lookup (binOnPath); B-a2fc (主开发 r16009): through the handle, its answer read
    });
    const codeOf = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    // B-7e49 (lane bl-ci): each file's verdict is judged once by its text — the planted variants below change one file, the rest
    // were read already (the census read every scripts/*.mjs again for each variant: six whole reads)
    const startsMemo = new Map();
    const judge = (files, ledger) => {
      const starts = files.filter(([, t]) => { let v = startsMemo.get(t); if (v === undefined) { v = startsIn(codeOf(t)); startsMemo.set(t, v); } return v; }).map(([f]) => f);
      return { unrowed: starts.filter((f) => !(f in ledger)), stale: Object.keys(ledger).filter((f) => !starts.includes(f)), noAnchor: Object.entries(ledger).filter(([f, a]) => { const e = files.find(([g]) => g === f); return e && !e[1].includes(a); }).map(([f]) => f), starts };
    };
    const files = fs.readdirSync(path.join(repo, 'scripts')).filter((n) => n.endsWith('.mjs')).map((n) => [`scripts/${n}`, fs.readFileSync(path.join(repo, 'scripts', n), 'utf8')]);
    const j = judge(files, LEDGER);
    ok(j.starts.length >= 13 && !j.unrowed.length && !j.stale.length && !j.noAnchor.length, `every one of the ${j.starts.length} files that start a display server ends it SIGTERM first (a ledger row and its anchor), none new, none stale`, j);
    ok(['scripts/test-browser-display-chrome.mjs', 'scripts/test-browser-tier3-chrome.mjs', 'scripts/test-window-targets.mjs'].every((f) => j.starts.includes(f)), 'r7620 K6: the starts through a VARIABLE are seen (test-browser-display-chrome, test-browser-tier3-chrome, test-window-targets)', j.starts);
    for (const [f, where] of Object.entries(OUT_OF_REACH)) { let t = ''; try { t = fs.readFileSync(path.join(repo, f), 'utf8'); } catch { } ok(t.includes(`'${XN[0]}'`), `OUT OF THE SCAN's REACH, named (a fixture, not scripts/*.mjs): ${f} — ${where}`, f); }
    const planted = [...files, ['scripts/test-planted-x.mjs', `const x = spawn('${XN[0]}', [':9']);\nprocess.on('exit', () => x.kill('SIGKILL'));\n`]];
    ok(judge(planted, LEDGER).unrowed.join() === 'scripts/test-planted-x.mjs', 'RED: a planted suite that starts a display server with no row is named');
    const viaVar = [...files, ['scripts/test-planted-var.mjs', `const bin = process.env.X_BIN;\nconst x = spawn(bin, ['${DFD}', '3', '-nolisten', 'tcp']);\nprocess.on('exit', () => x.kill('SIGKILL'));\n`]];
    ok(judge(viaVar, LEDGER).unrowed.join() === 'scripts/test-planted-var.mjs', 'RED (r7620 K6): a planted start through a VARIABLE (the server\'s own argument shape) with no row is named');
    const viaLookup = [...files, ['scripts/test-planted-lookup.mjs', `const b = D.binOnPath('${XN[0]}', { env: process.env });\nconst x = spawn(b, [':9']);\nprocess.on('exit', () => x.kill('SIGKILL'));\n`]];
    ok(judge(viaLookup, LEDGER).unrowed.join() === 'scripts/test-planted-lookup.mjs', 'RED (r7620 K6): a planted start through the NAME a lookup gave (no argument shape at all) with no row is named');
    const askOnly = [...files, ['scripts/test-planted-ask.mjs', `const has = D.binOnPath('${XN[1]}', { env: process.env });\nif (!has) console.log('no server here');\n`]];
    ok(judge(askOnly, LEDGER).unrowed.length === 0, 'QUIET: a lookup that only asks whether a display server is installed starts nothing (no row asked)');
    const gone = files.map(([f, t]) => [f, f === 'scripts/test-window-target.mjs' ? t.split("endChild(k, 'SIGTERM', { group: true })").join("endChild(k, 'SIGKILL', { group: true })") : t]);
    ok(judge(gone, LEDGER).noAnchor.join() === 'scripts/test-window-target.mjs', 'RED: a row whose SIGTERM-first end is gone (the hard end alone) is named');
  }

  console.log('⑬ unit B\'s cure (r7620 (4) / (5)): the rooted end lists once more after its grace; the graces share the road\'s ONE deadline');
  {
    const RT = path.join(root, 'rooted'); fs.mkdirSync(RT, { recursive: true });
    const LATE = path.join(RT, 'late.pid'), PARENT = path.join(RT, 'parent.cjs');
    // a rooted process whose OWN END starts a rooted child (its cwd the root) and then exits — inside the rooted end's grace
    fs.writeFileSync(PARENT, `const { spawn } = require('child_process'); const fs = require('fs');
process.on('SIGTERM', () => { const c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { cwd: ${JSON.stringify(RT)}, detached: true, stdio: 'ignore' }); fs.writeFileSync(${JSON.stringify(LATE)}, String(c.pid)); c.unref(); setTimeout(() => process.exit(0), 30); });
setInterval(() => {}, 1000); process.stdout.write('up\\n');
`);
    const standing = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2)[0] !== 'Z'; } catch { return false; } };
    const run = async (opts) => {
      try { fs.unlinkSync(LATE); } catch { }
      const p = spawn(process.execPath, [PARENT], { cwd: RT, stdio: ['ignore', 'pipe', 'ignore'] });
      await new Promise((r) => { p.stdout.once('data', r); setTimeout(r, 5000); });
      const hit = endRootedProcesses(RT, opts);
      const latePid = await until(() => { try { return Number(fs.readFileSync(LATE, 'utf8')) || null; } catch { return null; } }, 3000);
      // B-7e49 (主开发 r8972, lane bl-ci): the rooted end is SYNCHRONOUS — its grace, its late listing and its hard signal all inside the
      // call (Atomics.wait, no timer queued) — so its RETURN is the road's terminal fact: a child it did not end stands for good; the
      // 400 ms after it are the kernel's own reaping of one it did end
      const gone = latePid ? !!(await until(() => !standing(latePid), 400)) : null;
      return { parent: p.pid, latePid, hit, gone };
    };
    const red = await run({ late: false });
    ok(!!red.latePid && red.gone === false, 'RED (the listing once, as before the cure): the child a dying rooted process started inside the grace is left standing — its wait ended on the rooted end\'s RETURN (synchronous, no timer queued), then 400 ms quiet', red);
    try { endRootedProcesses(RT); } catch { }   // the red's child, ended by the same rooted end (by identity), before the green scene
    await until(() => !red.latePid || !standing(red.latePid), 3000);
    const green = await run({});
    ok(!!green.latePid && green.gone === true && green.hit.includes(green.latePid), 'r7620 (4): ONE more listing after the grace finds that child and ends it (SIGTERM, a short bounded wait, then the hard end) — none left standing', green);
    // (5) the road's ONE deadline, in a CHILD (the road is per-process state: never set in this suite's own process)
    const LIB = new URL('./lib/ends-by-identity.mjs', import.meta.url).href;
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import(${JSON.stringify(LIB)}).then((L) => { const off = L.graceOnRoad(2000); const end = L.signalRoad(1600); const on = L.graceOnRoad(2000); const again = L.signalRoad(60000); process.stdout.write(JSON.stringify({ off, on, first: again === end, shared: globalThis[Symbol.for('vibespace.signal-road')].end === end })); })`], { encoding: 'utf8', timeout: 10000 });
    let road = null; try { road = JSON.parse(r.stdout); } catch { road = { stdout: r.stdout, stderr: String(r.stderr || '').slice(0, 300) }; }
    ok(!!road && road.off === 2000 && road.on >= 0 && road.on <= 100 && road.first === true && road.shared === true, 'r7620 (5): off the road a grace is its own (2000 ms); on it, only what is left of its ONE deadline less 1.5 s (a 1.6 s road leaves ≤ 100 ms); the first signal sets the deadline, a later one keeps it; the deadline is ONE per-process object', road);
    const SCR = fs.readFileSync(path.join(repo, 'scripts/scratch.mjs'), 'utf8'), HB = fs.readFileSync(path.join(repo, 'scripts/hub-boot.mjs'), 'utf8');
    ok(SCR.includes("globalThis[Symbol.for('vibespace.signal-road')]") && SCR.split('rootedGrace(ROOTED_').length === 3 && HB.includes('const grace = graceOnRoad(graceMs);') && HB.includes('budgetEnd = signalRoad(5000);'),
      'r7620 (5): scratch\'s rooted end (both its waits) and hub-boot\'s graced end read the same road; hub-boot\'s armed end starts it', null);
  }
} catch (e) {
  ok(false, 'the suite ran to its end', (e && e.stack) || String(e));
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
