#!/usr/bin/env node
// THE PID SET, ONE PASS OFF THE LOOP (lane hub-loop-stalls, unit 1 of (g), 主开发 r6456): src/server/webui-pids.js, in process.
// Measured first (the boot suite's clock, a side file placed slow as a FIFO, no signal): the release's refreshWebuiPids read EVERY live
// session's side file in a row ON THE LOOP — one 400 ms file held a start 836 ms (with the registration's read), a create's +3 s 396 ms
// and a kill 414 ms (probe runs 85955c3ef / 23ae96d62, page hub-loop-stalls/work/g/form-g.md).
//   ① THE FOLD (PURE): a landed read names its child, the child's children and its wrapper; an unread file names nothing (the release's
//      catch); a read past the bound keeps its last landed pids; a record with no child names its wrapper and no child fact.
//   ② OFF THE LOOP, A SLOW READ PLACED (no signal): a side file is a FIFO a worker thread serves 400 ms after a reader waits in it —
//      the suite's own 10 ms clock sees no gap of 100 ms over the pass, and the pass lands with that session's pids.
//      RED: the release's function (verbatim) over the same fixture holds the loop 350 ms or more.
//   ③ PASSES NEVER OVERLAP, THE SWAP: calls during a pass ask ONE more (two passes, never two at once); the promise settles after the
//      pass that began after the calls; the set is the same object and whole until the swap; a session replaced under its id gets
//      no fact from the old read; the bound ends a pass whose read did not land, keeps the last landed pids and says it once.
//      RED: a refresh that starts a pass at every call runs two at once.
//   ④ THE READERS FIND THE CHILD WHERE THE RELEASE DID (r6456 (2)): (a) the 3 s environment check after a start, on the REAL
//      boot-restore over scratch folders, with a REAL pass whose read lands at 3.4 s: it names the survivor whose CLI carries
//      CLAUDE_CODE_CHILD_SESSION=1. RED: the release's check (no await) finds no child. (b) the Stop's fallback on the REAL claude
//      adapter while a pass is in flight: armed, then a SIGINT by the child's birth once the pass lands (the signal stubbed: nothing
//      is signalled). RED: the release's guard arms nothing. (c) the wiring: every reader that judges awaits the pass.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const WP = require(path.join(REPO, 'src/server/webui-pids.js'));
const M = mutantCopies('webui-pids', REPO);
const DIR = scratchDir('webui-pids');
const quiet = { warn() { }, log() { } };
const deferred = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
// a bound that HOLDS the loop (a ref'd timer, cleared once the race is decided): an unref'd one beside a top-level await is exit 13
const within = (p, ms, late = 'late') => { let t = null; const bound = new Promise((r) => { t = setTimeout(() => r(late), ms); }); return Promise.race([p, bound]).finally(() => clearTimeout(t)); };
/** the suite's own loop clock: a 10 ms interval; every gap of 20 ms or more kept; next() = its next tick */
const clock = () => {
  const gaps = []; let last = performance.now(), waiters = [];
  const t = setInterval(() => { const n = performance.now(); if (n - last - 10 >= 20) gaps.push(Math.round(n - last - 10)); last = n; const w = waiters; waiters = []; for (const f of w) f(); }, 10);
  return { next: () => new Promise((r) => waiters.push(r)), stop: () => { clearInterval(t); return gaps; } };
};
// the release's function, VERBATIM (server.js at 1509228d5) — THE RED of ②
const RELEASE = "function refreshWebuiPids() {\n  webuiPids.clear();\n  for (const [id, s] of activeSessions) {\n    try {\n      const metaPath = path.join(BUFFERS_DIR, id + '.json');\n      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));\n      if (meta.childPid) {\n        webuiPids.add(meta.childPid);\n        s._childPid = meta.childPid; s._childIdentity = meta.childStart ? require('./src/proc-identity').identityFromToken(meta.childPid, meta.childStart, meta.childBoot) : null; // its birth (B-5ee1); null = a legacy wrapper's meta\n        for (const p of readChildPids(meta.childPid)) webuiPids.add(p);  // claude forks from the node-pty spawn\n      }\n      if (meta.pid) { webuiPids.add(meta.pid); }\n    } catch {}\n  }\n}";   // stale-pins: kept — the release's refreshWebuiPids, verbatim: THE RED of ②

console.log('① the fold (PURE)');
{
  const kids = { 101: [201, 202] };
  const live = [['a', {}], ['b', {}], ['c', {}], ['d', {}], ['e', {}]];
  const held = new Map([['c', [301, 302]], ['d', [401]]]);
  const reads = new Map([['a', { meta: { pid: 100, childPid: 101, childStart: 'l55', childBoot: 'bb' } }], ['b', { meta: { pid: 102 } }], ['c', { late: true }], ['d', { unread: 'unreadable' }], ['e', { late: true }]]);
  const out = WP.foldPass(live, reads, held, (p) => kids[p] || []);
  const pids = [...out.pids].sort((x, y) => x - y);
  ok(JSON.stringify(pids) === JSON.stringify([100, 101, 102, 201, 202, 301, 302]), 'a landed read names its child, the child\'s children and its wrapper; a late read keeps its last landed pids; an unread file names nothing (the release\'s catch); a late read with none landed names nothing', pids);
  ok(out.facts.size === 1 && out.facts.get('a').childPid === 101 && out.facts.get('a').childStart === 'l55' && out.facts.get('a').childBoot === 'bb', 'a child fact only where this read names a child (a wrapper with no child: none; a late read: none)', [...out.facts]);
  ok(out.held.get('d').length === 0 && !out.held.has('e') && out.held.get('c').join() === '301,302' && out.held.get('a').length === 4, 'the next held map: unread = nothing, late = kept, never landed = absent', [...out.held]);
}

console.log('② off the loop, a slow read placed (a FIFO a worker serves, no signal)');
// after a serve the server rests 100 ms: an ASYNC reader's last read (its end of file) leaves the loop and comes back — a writer
// opened again before it would be a second writer, and the reader would get the text twice (seen: 840 ms, an unparsable read)
const FIFO_SERVER = "const { workerData, parentPort } = require('worker_threads'); const fs = require('fs'); let busy = false, served = 0, rest = 0;"
  + " const t = setInterval(() => { if (busy || Date.now() < rest) return; let fd; try { fd = fs.openSync(workerData.file, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch { return; }"
  + " busy = true; setTimeout(() => { try { fs.writeSync(fd, workerData.text); } catch { } try { fs.closeSync(fd); } catch { } busy = false; rest = Date.now() + 100; served++; parentPort.postMessage(served); }, workerData.D); }, 5);"
  + " parentPort.on('message', (m) => { if (m === 'stop') { clearInterval(t); parentPort.close(); } });";
{
  const BUF = path.join(DIR, 'fifo'); fs.mkdirSync(BUF, { recursive: true });
  fs.writeFileSync(path.join(BUF, 'fast.json'), JSON.stringify({ pid: 777011, childPid: 777012 }));
  const fifo = path.join(BUF, 'slow.json');
  const mk = spawnSync('mkfifo', [fifo]);
  if (mk.status !== 0) ok(false, `the FIFO is made (mkfifo: ${String(mk.stderr || mk.error || '').trim().slice(0, 120)})`);
  else {
    const SLOW_MS = 400;   // the FIFO's hold: the scene's constant, handed to its server and read by the judgements below
    const w = new Worker(FIFO_SERVER, { eval: true, workerData: { file: fifo, D: SLOW_MS, text: JSON.stringify({ pid: 777001, childPid: 777002 }) } });
    const set = new Set(), sessions = new Map([['fast', {}], ['slow', {}]]);
    const pass = WP.create({ activeSessions: sessions, buffersDir: BUF, set, readChildPids: () => [], log: quiet });
    const c = clock(), t0 = performance.now();
    await pass.refresh();
    const ms = Math.round(performance.now() - t0);
    await c.next();
    const gaps = c.stop(), longest = Math.max(0, ...gaps);
    ok(set.has(777001) && set.has(777002) && set.has(777011) && set.has(777012) && sessions.get('slow')._childPid === 777002, 'the pass landed with every session\'s pids, the slow one\'s included', [...set]);
    ok(ms >= SLOW_MS - 20, `the read really was slow: the pass took ${ms} ms (the FIFO answers ${SLOW_MS} ms after its reader waits)`);
    ok(longest < SLOW_MS / 4, `OFF THE LOOP: the suite's 10 ms clock saw no gap of a quarter of the read (${SLOW_MS / 4} ms) over the pass (the longest ${longest} ms)`, gaps);
    // RED: the release's function, the same fixture — its readFileSync waits in the FIFO on the loop
    const relSet = new Set(), relSessions = new Map([['fast', {}], ['slow', {}]]);
    const rel = new Function('fs', 'path', 'readChildPids', 'activeSessions', 'BUFFERS_DIR', 'webuiPids', 'require', `${RELEASE}\nreturn refreshWebuiPids;`)(fs, path, () => [], relSessions, BUF, relSet, require);
    const c2 = clock();
    await c2.next();
    rel();
    await c2.next();
    const gaps2 = c2.stop(), held2 = Math.max(0, ...gaps2);
    ok(relSet.has(777002) && held2 >= SLOW_MS - 50, `RED (the release's refreshWebuiPids, verbatim): the same slow side file held the loop ${held2} ms`, gaps2);
    w.postMessage('stop');
  }
}

console.log('③ passes never overlap; the swap; the bound');
const fakeFs = (content) => {
  const st = { gate: deferred(), reads: 0, now: 0, most: 0, entered: deferred() };
  st.fsp = { readFile: async (f) => {
    st.reads++; st.now++; st.most = Math.max(st.most, st.now); st.entered.open();
    const id = path.basename(f, '.json'), text = content[id] ? JSON.stringify(content[id]) : null;   // the file as it was when the read began
    const g = st.gate; await g.p; st.now--;
    if (text === null) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    return text;
  } };
  return st;
};
const overlapScene = async (W) => {
  const content = { s1: { pid: 1, childPid: 2 } };
  const st = fakeFs(content), set = new Set([999]), s1 = {}, sessions = new Map([['s1', s1]]);
  const pass = W.create({ activeSessions: sessions, buffersDir: '/nowhere', set, fsp: st.fsp, readMs: 60000, log: quiet });
  const p1 = pass.refresh();
  await st.entered.p;
  const whole = pass.pending() && set.size === 1 && set.has(999);
  content.s1 = { pid: 1, childPid: 5 };   // the file changes while pass 1 reads
  const p2 = pass.refresh(), p3 = pass.refresh(), p4 = pass.refresh();
  const same = p2 === p1 && p3 === p1 && p4 === p1;
  const g1 = st.gate; st.gate = deferred(); st.entered = deferred(); g1.open();
  await within(st.entered.p, 1000);   // pass 1 landed, the next pass reads (a pass-per-call copy reads no more: bounded)
  const firstSwap = set.has(2) && !set.has(999) && s1._childPid === 2;
  st.gate.open();
  await within(p1, 5000);
  return { whole, same, firstSwap, passes: pass.passes(), most: st.most, last: set.has(5) && s1._childPid === 5, pass, set };
};
{
  const r = await overlapScene(WP);
  ok(r.whole, 'during a pass the set stays WHOLE (the swap is one turn at the pass\'s end; the release cleared and refilled it in one turn)');
  ok(r.same, 'calls during a pass are answered by the same promise');
  ok(r.firstSwap, 'pass 1 swapped in what it read (the same Set object, its child stamped)');
  ok(r.passes === 2 && r.most === 1 && r.last, `three calls during a pass ask EXACTLY ONE more (passes ${r.passes}), never two at once (most reads at once ${r.most}); the promise settled after the pass that began after the calls (it reads the changed file)`);
  const answer = await Promise.race([r.pass.settled().then(() => 'now'), new Promise((res) => setImmediate(() => res('later')))]);
  ok(!r.pass.pending() && answer === 'now', 'no pass in flight: settled() answers at once');
  // RED: a refresh that starts a pass at every call
  const src = fs.readFileSync(path.join(REPO, 'src/server/webui-pids.js'), 'utf8');
  const Wo = require(M.write('src/server/webui-pids.js', anchored(src, 'if (!inFlight) inFlight = run();', 'inFlight = run();', 'a pass per call'), 'overlap'));
  const o = await overlapScene(Wo);
  ok(o.most >= 2, `RED (a pass at every call): ${o.most} reads of one file at once — passes overlapping`);
}
{
  const content = { x: { pid: 10, childPid: 11 } };
  const st = fakeFs(content), sx = {}, sessions = new Map([['x', sx]]);
  const pass = WP.create({ activeSessions: sessions, buffersDir: '/nowhere', set: new Set(), fsp: st.fsp, readMs: 60000, log: quiet });
  const p = pass.refresh();
  await st.entered.p;
  const sx2 = {}; sessions.set('x', sx2);   // replaced under its id while the pass reads
  st.gate.open();
  await within(p, 5000);
  ok(sx._childPid === undefined && sx2._childPid === undefined, 'a session replaced under its id while the pass read gets no fact from the old read (a later pass reads the new one)');
}
{
  const said = [], log = { warn: (l) => said.push(String(l)), log() { } };
  let hang = false;
  const fsp = { readFile: async () => (hang ? new Promise(() => { }) : JSON.stringify({ pid: 20, childPid: 21 })) };
  const set = new Set(), sessions = new Map([['h', {}]]);
  const pass = WP.create({ activeSessions: sessions, buffersDir: '/nowhere', set, fsp, readMs: 60, log });
  await pass.refresh();
  const landed = set.has(21);
  hang = true;
  const t0 = performance.now();
  const ended = await within(pass.refresh(), 5000);
  const ms = Math.round(performance.now() - t0);
  ok(landed && ended !== 'late' && set.has(20) && set.has(21) && said.length === 1, `THE BOUND: a read not landed in 60 ms ends the pass (it ended, ${ms} ms) and the session keeps its last landed pids — a read that did not answer is no evidence`, said);
  await within(pass.refresh(), 5000);
  ok(said.length === 1 && /h: its side file was not read within 60 ms/.test(said[0] || ''), 'said once by name, not at every late pass', said);
  const fsp2 = { readFile: async () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); } };
  const set2 = new Set([5]), p2 = WP.create({ activeSessions: new Map([['u', {}]]), buffersDir: '/nowhere', set: set2, fsp: fsp2, log: quiet });
  await p2.refresh();
  ok(set2.size === 0, 'an unreadable side file names nothing (the release\'s catch), and the swap leaves nothing of the old set');
}

console.log('④ the readers find the child where the release did');
// (b) runs BESIDE (a) (two product timers, 2 s and 3 s, read at once): its verdicts are said after (a)'s
const later = [];
const stopRun = (async () => {
  // (b) THE STOP's FALLBACK on the REAL claude adapter: a Stop while the pass is in flight (its read lands at 2.4 s, after the
  // fallback's 2 s) — armed, then a SIGINT by the child's birth once the pass lands. The signal is a stub: nothing is signalled
  const PI = require(path.join(REPO, 'src/proc-identity.js'));
  const sig0 = PI.signalIdentity, calls = [], called = deferred();
  PI.signalIdentity = (ident, signal) => { calls.push({ ident, signal, at: Date.now() }); called.open(); return { ok: true }; };
  const ccSrc = fs.readFileSync(path.join(REPO, 'src/adapters/claude-code.js'), 'utf8');
  const ccRelease = M.write('src/adapters/claude-code.js', anchored(ccSrc, "if (!session._childPid && !(typeof this.config.pidsPending === 'function' && this.config.pidsPending())) return;", 'if (!session._childPid) return;', 'the release\'s guard'), 'stop-release');
  const stopScene = (file, sid) => {
    const BUF = path.join(DIR, 'stop-' + sid); fs.mkdirSync(BUF, { recursive: true });
    fs.writeFileSync(path.join(BUF, sid + '.json'), JSON.stringify({ streaming: true, pid: 1, childPid: 31337, childStart: 'l123', childBoot: 'bt' }));
    const session = { _isStreaming: true }, landed = deferred();
    const slow = { readFile: (f, enc) => new Promise((res, rej) => { setTimeout(() => fs.promises.readFile(f, enc).then(res, rej), 2400); }) };
    const pass = WP.create({ activeSessions: new Map([[sid, session]]), buffersDir: BUF, set: new Set(), fsp: slow, readMs: 60000, log: quiet });
    const { ClaudeCodeAdapter } = require(file);
    const ad = new ClaudeCodeAdapter({ buffersDir: BUF, pidsPending: () => pass.pending(), pidsSettled: () => pass.settled() });
    pass.refresh().then(() => landed.open(Date.now()));
    ad.postInterrupt(session, sid);
    return { session, landed: landed.p };
  };
  try {
    const tip = stopScene(path.join(REPO, 'src/adapters/claude-code.js'), 'stop-tip');
    const red = stopScene(ccRelease, 'stop-release');
    later.push([!!tip.session._interruptTimer, 'a Stop while the pass reads the child ARMS the fallback (the child not known yet)']);
    later.push([!red.session._interruptTimer, 'RED (the release\'s guard): the same Stop arms nothing — the child is read off the loop, not yet there']);
    const tipLanded = await within(tip.landed, 6000), got = await within(called.p, 4000);
    const c = calls[0];
    later.push([got !== 'late' && !!c && c.ident.pid === 31337 && c.ident.starttime === 123 && c.signal === 'SIGINT' && typeof tipLanded === 'number' && c.at >= tipLanded,
      'the fallback awaited the pass, then asked a SIGINT by the child\'s BIRTH (signalIdentity re-reads it at the signal)', calls]);
  } finally { PI.signalIdentity = sig0; }
})().catch((e) => { later.push([false, `the Stop scenes ran (${(e && e.message) || e})`]); });
{
  // (a) THE 3 s ENVIRONMENT CHECK after a start — the REAL boot-restore (test-cache-warmth's harness: a fake fuser says every socket
  // has an owner), the REAL pass over the side file with its read landing at 3.4 s (the check reads at +3 s)
  const brSrc = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
  const brRelease = M.write('src/server/boot-restore.js', anchored(brSrc, '    setTimeout(() => pidsLanded.then(() => {\n      const affected = [];', '    setTimeout(() => Promise.resolve().then(() => {\n      const affected = [];', 'the release\'s check: no await'), 'env-release');
  const kids = [];
  const scene = (brPath, tag, n) => {
    const d = path.join(DIR, 'env-' + tag), bin = path.join(d, 'bin'), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
    for (const x of [bin, SOCK, META, BUF]) fs.mkdirSync(x, { recursive: true });
    for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin, b), '#!/bin/sh\necho 4242\nexit 0\n', { mode: 0o755 });
    const kid = spawn('/bin/sh', ['-c', 'read x'], { stdio: ['pipe', 'ignore', 'ignore'], env: { PATH: process.env.PATH, CLAUDE_CODE_CHILD_SESSION: '1' } });
    kids.push(kid);
    const sock = `cw-${n}-${1793300000000 + n}`, id = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(SOCK, sock), '');
    fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify({ webuiSessionId: id, createdAt: 1793300000000, cwd: d, backend: 'shell', mode: 'terminal', name: `env-${tag}` }));
    fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ pid: kid.pid, childPid: kid.pid }));
    const active = new Map(), set = new Set(), landed = deferred();
    const slow = { readFile: (f, enc) => new Promise((res, rej) => { setTimeout(() => fs.promises.readFile(f, enc).then(res, rej), 3400); }) };
    const pass = WP.create({ activeSessions: active, buffersDir: BUF, set, fsp: slow, readMs: 60000, log: quiet });
    const readMeta = (s) => { try { return JSON.parse(fs.readFileSync(path.join(META, s + '.json'), 'utf8')); } catch { return {}; } };
    const api = require(brPath).create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
      activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
      readSessionMeta: readMeta, writeSessionMeta: (s, m) => fs.writeFileSync(path.join(META, s + '.json'), JSON.stringify(m)), deleteSessionMeta: () => { },
      broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => pass.refresh().then(() => landed.open(Date.now())), sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
    return { api, bin, kid, id, active, landed: landed.p };
  };
  if (process.platform !== 'linux') console.log('  ⊘ SKIP: ④ (a) — the environment check runs on linux only (boot-restore: process.platform === \'linux\')');
  else {
    const tip = scene(path.join(REPO, 'src/server/boot-restore.js'), 'tip', 1), red = scene(brRelease, 'release', 2);
    const warns = [], w0 = console.warn, l0 = console.log, p0 = process.env.PATH;
    const named = { tip: deferred(), red: deferred() };
    console.warn = (...a) => { const line = a.map(String).join(' '); warns.push(line); if (/CLAUDE_CODE_CHILD_SESSION=1/.test(line)) { if (line.includes('env-tip')) named.tip.open(Date.now()); if (line.includes('env-release')) named.red.open(Date.now()); } };
    process.env.PATH = tip.bin + ':' + p0;
    try {
      await Promise.all([tip.api.probeSockets(), red.api.probeSockets()]);
      console.log = () => { };
      try { tip.api.restoreSessions(); red.api.restoreSessions(); } finally { console.log = l0; }
      const [tipLanded, redLanded] = await Promise.all([within(tip.landed, 8000), within(red.landed, 8000)]);
      const tipNamed = await within(named.tip.p, 3000), redNamed = await within(named.red.p, 600);
      ok(tip.active.has(tip.id) && red.active.has(red.id), 'the REAL boot-restore brought both survivors back', [...tip.active.keys(), ...red.active.keys()]);
      ok(typeof tipLanded === 'number' && typeof tipNamed === 'number' && tipNamed >= tipLanded && tip.active.get(tip.id)._childPid === tip.kid.pid,
        'THE 3 s ENVIRONMENT CHECK after a start awaits the pass: it names the survivor whose CLI carries CLAUDE_CODE_CHILD_SESSION=1, once the pass has landed (at 3.4 s, after the check\'s +3 s)', { tipLanded, tipNamed });
      ok(typeof redLanded === 'number' && redNamed === 'late', 'RED (the release\'s check, no await): at +3 s the pass has not landed — no child, the survivor never named', { redLanded, redNamed, warns: warns.filter((l) => /\[env\]/.test(l)) });
    } finally { console.warn = w0; process.env.PATH = p0; }
  }
  for (const k of kids) { try { k.stdin.end(); } catch { } }   // `read` meets the end of its input: no signal
}
await stopRun;
for (const [c, n, d] of later) ok(c, n, d);
{
  // (c) THE WIRING: every reader that judges awaits the pass; the hub hands the adapter its wait
  const rd = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const sw = rd('src/routes/sessions.js'), li = rd('src/server/local-index.js'), cf = rd('src/server/conversation-facts.js'), br = rd('src/server/boot-restore.js'), srv = rd('server.js');
  ok(/await require\('\.\.\/server\/webui-pids\.js'\)\.settled\(\);\s*\n\s*const active = \[\];/.test(sw), 'the sessions sweep (it calls a running claude «external» when its pid is not in the set) awaits the pass before it reads the set and the child pids');
  ok((li.match(/writeSettled\(/g) || []).length >= 4 && /require\('\.\/webui-pids\.js'\)\.settled\(\)/.test(li), 'the person\'s index writes (the boot\'s, a note\'s, the heartbeat\'s) await the pass: no row\'s child older than the release\'s');
  ok(/if \(!pid && require\('\.\/webui-pids\.js'\)\.pending\(\)\) \{ await require\('\.\/webui-pids\.js'\)\.settled\(\);/.test(cf), 'memOf awaits a child the pass is still reading (never «no process» for it)');
  ok(/const pidsLanded = Promise\.resolve\(refreshWebuiPids\(\)\)/.test(br) && (br.match(/setTimeout\(\(\) => pidsLanded\.then\(/g) || []).length === 2, 'the restore\'s finish starts the pass and BOTH its later readers (the billing backfill, the environment check) await it');
  ok(/ad\.config\.pidsPending = \(\) => webuiPidsPass\.pending\(\); ad\.config\.pidsSettled = \(\) => webuiPidsPass\.settled\(\);/.test(srv) && !/fs\.readFileSync\(metaPath/.test(srv.slice(srv.indexOf('const webuiPids = new Set();'), srv.indexOf('const webuiPids = new Set();') + 3000)), 'the hub hands the claude adapter the pass\'s wait, and server.js reads no side file for the set');
}
report();
