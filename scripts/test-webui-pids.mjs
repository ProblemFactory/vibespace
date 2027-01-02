#!/usr/bin/env node
// THE PID SET, ONE PASS OFF THE LOOP (lane hub-loop-stalls, unit 1 of (g), 主开发 r6456): src/server/webui-pids.js, in process.
// Measured first (the boot suite's clock, a side file placed slow as a FIFO, no signal): the release's refreshWebuiPids read EVERY live
// session's side file in a row ON THE LOOP — one 400 ms file held a start 836 ms (with the registration's read), a create's +3 s 396 ms
// and a kill 414 ms (probe runs 85955c3ef / 23ae96d62, page hub-loop-stalls/work/g/form-g.md).
//   ① THE FOLD (PURE): a landed read names its child, the child's children and its wrapper; an unread file names nothing (the release's
//      catch); a read past the bound keeps its last landed pids; a record with no child names its wrapper and no child fact.
//   ② OFF THE LOOP, A SLOW READ PLACED (no signal): a side file is a FIFO that a worker thread answers once, when the suite's loop says so —
//      it hears that a reader waits while the pass is out, says so, and the pass lands with that session's pids (r20228: by facts, no clock).
//      RED: the release's function (verbatim) over the same fixture holds the loop till the worker answers by itself, 350 ms or more.
//   ③ PASSES NEVER OVERLAP, THE SWAP: calls during a pass ask ONE more (two passes, never two at once); the promise settles after the
//      pass that began after the calls; the set is the same object and whole until the swap; a session replaced under its id gets
//      no fact from the old read; the bound ends a pass whose read did not land, keeps the last landed pids and says it once.
//      RED: a refresh that starts a pass at every call runs two at once.
//      r6494: (a) a side file that hangs for good is read ONCE over three passes (RED: a new read a pass); (b) what is said once is
//      pruned to the live conversations (RED: kept for good); the replaced-under-its-id guard and the bound each with a RED.
//   ④ THE READERS FIND THE CHILD WHERE THE RELEASE DID (r6456 (2)): (a) the 3 s environment check after a start, on the REAL
//      boot-restore over scratch folders, with a REAL pass whose read lands at 3.4 s: it names the survivor whose CLI carries
//      CLAUDE_CODE_CHILD_SESSION=1. RED: the release's check (no await) finds no child. (b) the Stop's fallback on the REAL claude
//      adapter while a pass is in flight: armed, then a SIGINT by the child's birth once the pass lands (the signal stubbed: nothing
//      is signalled). RED: the release's guard arms nothing. (c) the wiring: every reader that judges awaits the pass.
//   ⑤ r6494 (c): THE THREE WAITS BY BEHAVIOUR, each with its RED (the wait taken out): the sessions sweep's snapshot (the REAL route, its
//      worker's payload) names the child a pass in flight was reading; the person's index (the REAL writer) writes the child; memOf
//      (the REAL sources) answers the child's memory, never «no process».
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { HELD_FAKE } from './lib/probe-walk-fakes.mjs';   // r10686: the boot probe's ONE WALK answered as the tools print it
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
// ONE ANSWER AN ASKING (r20228): the worker answers the reader it was told of, once, and opens the file for nobody else. (It rested 100 ms after an answer: a reader whose last read came later than that found a second writer, and read the text
// twice.) It says `waits` as a reader stands in the file, and holds the answer till it is told `go`, or, where nobody can tell it, `hold` ms: who told is the fact that is judged, no clock
const FIFO_SERVER = "const { workerData, parentPort } = require('worker_threads'); const fs = require('fs'); let fd = null, end = null, look = null;"
  + " const answer = (told) => { if (fd === null) return; clearTimeout(end); try { fs.writeSync(fd, workerData.text); } catch { } fs.closeSync(fd); fd = null; parentPort.postMessage({ answered: true, told }); };"
  + " const serve = (hold) => { look = setInterval(() => { try { fd = fs.openSync(workerData.file, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch { return; } clearInterval(look); parentPort.postMessage({ waits: true }); end = setTimeout(() => answer(false), hold); }, 5); };"
  + " parentPort.on('message', (m) => { if (m === 'go') answer(true); else if (m === 'stop') { clearInterval(look); clearTimeout(end); parentPort.close(); } else serve(m.hold); });";
{
  const BUF = path.join(DIR, 'fifo'); fs.mkdirSync(BUF, { recursive: true });
  fs.writeFileSync(path.join(BUF, 'fast.json'), JSON.stringify({ pid: 777011, childPid: 777012 }));
  const fifo = path.join(BUF, 'slow.json');
  const mk = spawnSync('mkfifo', [fifo]);
  if (mk.status !== 0) ok(false, `the FIFO is made (mkfifo: ${String(mk.stderr || mk.error || '').trim().slice(0, 120)})`);
  else {
    const w = new Worker(FIFO_SERVER, { eval: true, workerData: { file: fifo, text: JSON.stringify({ pid: 777001, childPid: 777002 }) } });
    /** one reader of it → { heard: what stood as the loop heard that a reader waits, told: the answer went because the loop said so } */
    const asked = (hold, pending) => new Promise((done) => { const out = { heard: null, told: null }; const on = (m) => { if (m.waits) { out.heard = pending(); w.postMessage('go'); } else { w.off('message', on); done({ ...out, told: m.told }); } }; w.on('message', on); w.postMessage({ hold }); });
    const set = new Set(), sessions = new Map([['fast', {}], ['slow', {}]]);
    const pass = WP.create({ activeSessions: sessions, buffersDir: BUF, set, readChildPids: () => [], readMs: 60000, log: quiet });
    const said = asked(50000, () => pass.pending() && set.size === 0);
    await pass.refresh(); const free = await said;
    ok(set.has(777001) && set.has(777002) && set.has(777011) && set.has(777012) && sessions.get('slow')._childPid === 777002, 'the pass landed with every session\'s pids, the slow one\'s included', [...set]);
    ok(free.heard === true && free.told === true, 'OFF THE LOOP: while the read stands in the file the loop hears of it, with the pass still out, and the answer goes at its word', free);
    // RED: the release's function, the same fixture — its readFileSync waits in the FIFO on the loop: nobody hears, and the answer goes by itself
    const HOLD = 400, relSet = new Set(), relSessions = new Map([['fast', {}], ['slow', {}]]);
    const rel = new Function('fs', 'path', 'readChildPids', 'activeSessions', 'BUFFERS_DIR', 'webuiPids', 'require', `${RELEASE}\nreturn refreshWebuiPids;`)(fs, path, () => [], relSessions, BUF, relSet, require);
    const saidRel = asked(HOLD, () => relSet.size === 0), t0 = performance.now();
    rel(); const held = Math.round(performance.now() - t0), stuck = await saidRel;
    ok(relSet.has(777002) && stuck.told === false && stuck.heard === false && held >= HOLD - 50, `RED (the release's refreshWebuiPids, verbatim): the same slow side file held the loop ${held} ms, and nobody heard of it till it was over`, stuck);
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
  const at = {};
  for (const [k, p] of [['p1', p1], ['p2', p2], ['p3', p3], ['p4', p4]]) p.then(() => { if (at[k] === undefined) at[k] = pass.passes(); });
  st.gate.open();
  await within(Promise.all([p1, p2, p3, p4]), 5000);
  return { whole, same, at, firstSwap, passes: pass.passes(), most: st.most, last: set.has(5) && s1._childPid === 5, pass, set };
};
{
  const r = await overlapScene(WP);
  ok(r.whole, 'during a pass the set stays WHOLE (the swap is one turn at the pass\'s end; the release cleared and refilled it in one turn)');
  ok(!!r.at && r.at.p1 === 1 && r.at.p2 === 2 && r.at.p3 === 2 && r.at.p4 === 2, `each call is answered by the pass that answers IT (unit 2 of (g), r6494's said): the first by pass ${r.at && r.at.p1}, the three asked during it by pass ${r.at && r.at.p2}`, r.at);
  ok(r.firstSwap, 'pass 1 swapped in what it read (the same Set object, its child stamped)');
  ok(r.passes === 2 && r.most === 1 && r.last, `three calls during a pass ask EXACTLY ONE more (passes ${r.passes}), never two at once (most reads at once ${r.most}); the promise settled after the pass that began after the calls (it reads the changed file)`);
  const answer = await Promise.race([r.pass.settled().then(() => 'now'), new Promise((res) => setImmediate(() => res('later')))]);
  ok(!r.pass.pending() && answer === 'now', 'no pass in flight: settled() answers at once');
  // RED: a refresh that starts a pass at every call
  const src = fs.readFileSync(path.join(REPO, 'src/server/webui-pids.js'), 'utf8');
  const Wo = require(M.write('src/server/webui-pids.js', anchored(src, 'if (!inFlight) inFlight = run();', 'inFlight = run();', 'a pass per call'), 'overlap'));
  const o = await overlapScene(Wo);
  ok(o.passes >= 3, `RED (a pass at every call): ${o.passes} passes for four calls, run at once (each racing the one read still out, r6494 (a)) — passes overlapping, where the tip ran 2`);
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

{
  // r6494 (a): A SIDE FILE THAT HANGS FOR GOOD — three passes over it, ONE read issued (each read holds a worker thread of the pool)
  const hung = async (W) => {
    let reads = 0;
    const fsp = { readFile: async () => { reads++; return new Promise(() => { }); } };
    const pass = W.create({ activeSessions: new Map([['h', {}]]), buffersDir: '/nowhere', set: new Set(), fsp, readMs: 40, log: quiet });
    for (let i = 0; i < 3; i++) await within(pass.refresh(), 3000);
    return { reads, state: pass.state ? pass.state() : null };
  };
  const h1 = await hung(WP);
  ok(h1.reads === 1 && !!h1.state && h1.state.out === 1, `r6494 (a): a side file that hangs for good — three passes, ONE read issued (${h1.reads}); the read still out is raced again, never asked twice`, h1);
  const srcA = fs.readFileSync(path.join(REPO, 'src/server/webui-pids.js'), 'utf8');
  const Wa = require(M.write('src/server/webui-pids.js', anchored(srcA, '    let t = null, read = out.get(id);', '    let t = null, read = null;', 'a new read every pass'), 'hung'));
  const h2 = await hung(Wa);
  ok(h2.reads === 3, `RED (a new read every pass): ${h2.reads} reads of one hung file in three passes — each one more worker thread held`);
  // r6494 (b): what is said once is pruned to the live conversations
  const pruned = async (W) => {
    const sessions = new Map([['gone', {}]]);
    const fsp = { readFile: async () => new Promise(() => { }) };
    const pass = W.create({ activeSessions: sessions, buffersDir: '/nowhere', set: new Set(), fsp, readMs: 40, log: quiet });
    await within(pass.refresh(), 3000);
    const before = pass.state().said;
    sessions.delete('gone');
    await within(pass.refresh(), 3000);
    return { before, after: pass.state().said, out: pass.state().out };
  };
  const p1 = await pruned(WP);
  ok(p1.before === 1 && p1.after === 0 && p1.out === 0, `r6494 (b): a conversation that went late and left — nothing kept of it at the next pass (said ${p1.before} → ${p1.after}, reads out ${p1.out})`, p1);
  const Wb = require(M.write('src/server/webui-pids.js', anchored(srcA, "    for (const id of [...lateSaid]) if (!liveIds.has(id)) lateSaid.delete(id);\n", '', 'said kept for good'), 'pruned'));
  const p2 = await pruned(Wb);
  ok(p2.after === 1, `RED (no prune): the left conversation's id stays said for good (${p2.after})`);
  // the replaced-under-its-id guard, by its RED
  const replaced = async (W) => {
    const content = { x: { pid: 10, childPid: 11 } }, st = fakeFs(content), sx = {}, sessions = new Map([['x', sx]]);
    const pass = W.create({ activeSessions: sessions, buffersDir: '/nowhere', set: new Set(), fsp: st.fsp, readMs: 60000, log: quiet });
    const p = pass.refresh();
    await st.entered.p;
    sessions.set('x', {});
    st.gate.open();
    await within(p, 5000);
    return sx._childPid;
  };
  const Wc = require(M.write('src/server/webui-pids.js', anchored(srcA, "if (!f || !s || activeSessions.get(id) !== s) continue;", 'if (!f || !s) continue;', 'no replaced guard'), 'replaced'));
  const rc = await replaced(Wc);
  ok(rc === 11, `RED (no guard): the old object of a session replaced under its id is stamped from the old read (child ${rc}) — the guard carries the leg above`);
  // the bound's «keeps its last landed pids», by its RED
  const kept = async (W) => {
    let hang = false;
    const fsp = { readFile: async () => (hang ? new Promise(() => { }) : JSON.stringify({ pid: 20, childPid: 21 })) };
    const set = new Set(), pass = W.create({ activeSessions: new Map([['h', {}]]), buffersDir: '/nowhere', set, fsp, readMs: 40, log: quiet });
    await within(pass.refresh(), 3000);
    hang = true;
    await within(pass.refresh(), 3000);
    return set.has(21);
  };
  const Wd = require(M.write('src/server/webui-pids.js', anchored(srcA, '    if (!r || r.late) { if (held.has(id)) next.set(id, held.get(id)); continue; }', '    if (!r || r.late) continue;', 'a late read keeps nothing'), 'bound'));
  ok((await kept(Wd)) === false, 'RED (a late read keeps nothing): the session\'s last landed pids leave the set at a read that did not answer');
}
console.log('④ the readers find the child where the release did');
// (b) runs BESIDE (a) (two product timers, 2 s and 3 s, read at once): its verdicts are said after (a)'s
const later = [];
const stopRun = (async () => {
  // (b) THE STOP's FALLBACK on the REAL claude adapter: a Stop while the pass is in flight (its read lands at 2.4 s, after the
  // fallback's 2 s) — armed, then a SIGINT by the child's birth once the pass lands. The signal is a stub: nothing is signalled
  const PI = require(path.join(REPO, 'src/proc-identity.js'));
  // 主开发 r7573: the leg judges the ORDER OF FACTS in ONE list (the pass's slow read landed, then the signal), never two clocks — the
  // pass's wake answers its waiters last-registered first (src/server/webui-pids.js), so the signal's Date.now() and the suite's own
  // landing marker, two continuations of ONE pass, read a millisecond apart either way (the pick form's UTC red, fa7376dfa)
  const sig0 = PI.signalIdentity, calls = [], called = deferred(), order = [];
  PI.signalIdentity = (ident, signal) => { calls.push({ ident, signal, at: Date.now() }); order.push('signal'); called.open(); return { ok: true }; };
  const ccSrc = fs.readFileSync(path.join(REPO, 'src/adapters/claude-code.js'), 'utf8');
  const ccRelease = M.write('src/adapters/claude-code.js', anchored(ccSrc, "if (!session._childPid && !(typeof this.config.pidsPending === 'function' && this.config.pidsPending())) return;", 'if (!session._childPid) return;', 'the release\'s guard'), 'stop-release');
  const stopScene = (file, sid) => {
    const BUF = path.join(DIR, 'stop-' + sid); fs.mkdirSync(BUF, { recursive: true });
    fs.writeFileSync(path.join(BUF, sid + '.json'), JSON.stringify({ streaming: true, pid: 1, childPid: 31337, childStart: 'l123', childBoot: 'bt' }));
    const session = { _isStreaming: true }, landed = deferred();
    const slow = { readFile: (f, enc) => new Promise((res, rej) => { setTimeout(() => fs.promises.readFile(f, enc).then((v) => { order.push('read ' + sid); res(v); }, rej), 2400); }) };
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
    const readAt = order.indexOf('read stop-tip'), signalAt = order.indexOf('signal');
    later.push([got !== 'late' && !!c && c.ident.pid === 31337 && c.ident.starttime === 123 && c.signal === 'SIGINT' && typeof tipLanded === 'number' && readAt >= 0 && signalAt > readAt,
      'the fallback awaited the pass, then asked a SIGINT by the child\'s BIRTH (signalIdentity re-reads it at the signal) — the order of facts: the pass\'s read landed, then the signal', { calls, order }]);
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
    for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin, b), HELD_FAKE, { mode: 0o755 });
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
  ok(/const pidsLanded = typeof seedWebuiPids === 'function' && seeds\.length \? Promise\.resolve\(seedWebuiPids\(seeds\.splice\(0\)\)\)\.catch\(\(\) => \{ \}\) : Promise\.resolve\(refreshWebuiPids\(\)\)/.test(br) && (br.match(/setTimeout\(\(\) => pidsLanded\.then\(/g) || []).length === 2, 'the restore\'s finish seeds the pids from the reads in hand (unit 2 of (g); else it asks the pass) and BOTH its later readers (the billing backfill, the environment check) await that');
  ok(/ad\.config\.pidsPending = \(\) => webuiPidsPass\.pending\(\); ad\.config\.pidsSettled = \(\) => webuiPidsPass\.settled\(\);/.test(srv) && !/fs\.readFileSync\(metaPath/.test(srv.slice(srv.indexOf('const webuiPids = new Set();'), srv.indexOf('const webuiPids = new Set();') + 3000)), 'the hub hands the claude adapter the pass\'s wait, and server.js reads no side file for the set');
}

console.log('⑤ r6494 (c): the three waits by behaviour, each with its RED');
// each scene: ONE conversation whose side file the pass reads in 300 ms (a slow fake read of the real file); the reader asked while
// that pass is in flight must answer from the pass that landed
const sceneDir = (tag) => { const d = path.join(DIR, 'wait-' + tag); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'sess-w.json'), JSON.stringify({ pid: 777101, childPid: 777102 })); return d; };
const slow300 = { readFile: (f, enc) => new Promise((res, rej) => { setTimeout(() => fs.promises.readFile(f, enc).then(res, rej), 300); }) };
{
  // (i) THE SESSIONS SWEEP — the REAL route (src/routes/sessions.js), its worker's payload: the set and the child pids it hands over
  const R_REL = 'src/routes/sessions.js', R_SRC = fs.readFileSync(path.join(REPO, R_REL), 'utf8');
  const sweepScene = async (Mod, tag) => {
    const BUF = sceneDir('sweep-' + tag), session = { claudeSessionId: 'c0ffee00-0000-4000-8000-0000000000a1', mode: 'chat', backend: 'claude', name: 'w', cwd: BUF };
    const ctx = { activeSessions: new Map([['sess-w', session]]), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: () => ({}), BUFFERS_DIR: BUF, PERMISSION_MODES: [], execFileSync, hosts: { device: async () => null }, accounts: null, sessionAuth: () => ({}), serverSetting: () => undefined };
    Mod._sweepTestSeam({ pollWaitMs: 1, cacheTtlMs: 0 });
    Mod.setup(ctx);
    const layer = Mod.router.stack.find((l) => l.route && l.route.path === '/api/sessions');
    const get = (query = {}) => new Promise((resolve, reject) => { const res = { status: () => res, type: () => res, set: () => res, json: (b) => resolve(b), send: (b) => resolve(b) }; Promise.resolve(layer.route.stack[0].handle({ query }, res)).catch(reject); });
    await within(get(), 20000);   // a first whole list (its first sweep may take the in-thread road once)
    const pool = Mod.sweepPool(), call0 = pool.call.bind(pool), seen = [];
    pool.call = (name, payload, o) => { seen.push(payload); return call0(name, payload, o); };
    const pass = WP.create({ activeSessions: ctx.activeSessions, buffersDir: BUF, set: ctx.webuiPids, fsp: slow300, readMs: 60000, log: quiet });
    pass.refresh();
    try { await within(get({ rebuild: '1' }), 20000); } finally { pool.call = call0; Mod._sweepTestSeam({}); }
    const pl = seen[seen.length - 1] || null;
    return { calls: seen.length, pids: pl ? pl.webuiPids : null, child: pl && pl.active && pl.active[0] ? pl.active[0][1]._childPid : null };
  };
  const tip = await sweepScene(require(path.join(REPO, R_REL)), 'tip');
  ok(tip.calls >= 1 && Array.isArray(tip.pids) && tip.pids.includes(777102) && tip.child === 777102, `(i) THE SWEEP asked while a pass reads awaits it: its worker is handed the set with the child (${JSON.stringify(tip.pids)}) and the conversation's child ${tip.child}`, tip);
  const redSw = M.load(R_REL, anchored(R_SRC, "    await require('../server/webui-pids.js').settled();\n", '', 'the sweep reads without the wait'), 'sweep-nowait');
  const red = await sweepScene(redSw, 'red');
  ok(red.calls >= 1 && Array.isArray(red.pids) && !red.pids.includes(777102) && !red.child, `RED (the sweep without the wait): its worker is handed a set without the child (${JSON.stringify(red.pids)}) — that claude would be listed «external»`, red);
}
{
  // (ii) THE PERSON's INDEX — the REAL writer (src/server/local-index.js): its boot write names the child the pass was reading
  const LI_REL = 'src/server/local-index.js', LI_SRC = fs.readFileSync(path.join(REPO, LI_REL), 'utf8');
  const indexScene = async (W, tag) => {
    const BUF = sceneDir('index-' + tag), home = path.join(BUF, 'home'), root = path.join(BUF, 'root');
    fs.mkdirSync(path.join(root, 'data', 'bin'), { recursive: true }); fs.mkdirSync(path.join(root, 'src'), { recursive: true });
    fs.writeFileSync(path.join(root, 'data', 'bin', 'vibespace'), '#!/usr/bin/env node\n'); fs.copyFileSync(path.join(REPO, 'src', 'local-index.js'), path.join(root, 'src', 'local-index.js'));
    const session = { mode: 'terminal', backend: 'shell', name: 'w', cwd: BUF, socketPath: path.join(BUF, 'cw-w'), createdAt: 1, clients: new Map() }, live = new Map([['sess-w', session]]);
    const pass = WP.create({ activeSessions: live, buffersDir: BUF, set: new Set(), fsp: slow300, readMs: 60000, log: quiet });
    pass.refresh();
    W._reset();
    W.configure({ rootDir: root, port: 4567, version: '9.9.9', sessions: () => live, buffersDir: BUF, dataDir: path.join(root, 'data'), log: quiet, home, mountinfo: '', heartbeatMs: 3600000, varTmp: path.join(BUF, 'vt'), xdgRuntimeDir: path.join(BUF, 'run') });
    await within(W.ready(), 10000);
    let doc = null; try { doc = JSON.parse(fs.readFileSync(W.fileOf(), 'utf8')); } catch { }
    const row = doc && Array.isArray(doc.sessions) ? doc.sessions[0] : null;
    try { W.stop(); } catch { }
    return { child: row && row.child ? row.child.pid : null };
  };
  const tip = await indexScene(require(path.join(REPO, LI_REL)), 'tip');
  ok(tip.child === 777102, `(ii) THE INDEX's boot write awaits the pass: its row names the child ${tip.child}`, tip);
  const red = await indexScene(M.load(LI_REL, anchored(LI_SRC, "  const ok = await writeSettled('boot');", "  const ok = await write('boot');", 'the boot write without the wait'), 'index-nowait'), 'red');
  ok(red.child === null, `RED (the boot write without the wait): its row names no child (${red.child}) — another hub's sweep counts it as none running`, red);
}
{
  // (iii) memOf — the REAL sources (src/server/conversation-facts.js): the child's memory, never «no process» while the pass reads it
  const CF_REL = 'src/server/conversation-facts.js', CF_SRC = fs.readFileSync(path.join(REPO, CF_REL), 'utf8');
  const memScene = async (CF, tag) => {
    const BUF = sceneDir('mem-' + tag), session = {};
    const pass = WP.create({ activeSessions: new Map([['sess-w', session]]), buffersDir: BUF, set: new Set(), fsp: slow300, readMs: 60000, log: quiet });
    pass.refresh();
    const src = CF.sourcesFrom({ treeUsage: async (pid) => (pid === 777102 ? { memBytes: 4096 } : null) });
    return within(src.memOf(session), 5000);
  };
  const tip = await memScene(require(path.join(REPO, CF_REL)), 'tip');
  ok(tip === 4096, `(iii) memOf asked while the pass reads the child awaits it: ${JSON.stringify(tip)} bytes`);
  const red = await memScene(M.load(CF_REL, anchored(CF_SRC, " if (!pid && require('./webui-pids.js').pending()) { await require('./webui-pids.js').settled(); pid = s && s._childPid; }", '', 'memOf without the wait'), 'mem-nowait'), 'red');
  ok(!!red && typeof red === 'object' && !!red.why, `RED (memOf without the wait): «${red && red.why}» for a child the pass was still reading`, red);
}
report();
