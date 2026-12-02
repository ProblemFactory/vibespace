#!/usr/bin/env node
// THE PID SET OFF THE LOOP, ON A REAL HUB (lane hub-loop-stalls, unit 1 of (g), 主开发 r6456): heavy, a worktree hub (scripts/hub-boot.mjs)
// over 3 real shell survivors. One survivor's side file is a FIFO this suite serves D = 1000 ms after a reader waits in it (no signal):
// every read of it is held D ms, and each served open is kept with its time. The hub's loop is measured by the boot suite's own clock
// (scripts/test-boot-loop-hold.mjs: a preload's 10 ms interval, each gap with the main thread's CPU and run-queue wait; held = ms −
// run-queue wait). The release read EVERY live session's side file in a row on the loop at the restore's finish, 3 s after a create
// and at a kill (refreshWebuiPids): measured 836 / 396 / 414 ms with one 400 ms file (probe page hub-loop-stalls/work/g/form-g.md).
//   ① THE START (unit 2 of (g)): the side file is read ONCE, BEFORE LISTEN and off the loop (the restore's reads in the probes' phase),
//      and the restore's finish SEEDS the pid set from that read — the start holds no 500 ms of the loop over the slow read (the
//      scene is real: the read itself took about D). The release read it twice in the restore's one turn (the registration, the pids).
//   ② A CREATE: the pass 3 s after it reads every side file off the loop — no held gap of 500 ms over the slow read.
//   ③ A KILL: the same, at the kill.
//   RED: the same hub with the release's two reads planted in the tree's own copies — the registration's read on the loop (boot-restore:
//   no read before listen) and server.js's refreshWebuiPids — the slow read holds the loop for both reads at the start, at the create's
//   +3 s and at the kill.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, vncEnv, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const D = 1000, LAW = 500, SESSIONS = 3;
const until = async (fn, ms, step = 50) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise((r) => setTimeout(r, step)); } };

// ── the tree, the home, the clock ──
const root = mintRoot('wpids-hub'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), OUT = path.join(root, 'out');
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(HOME, d), { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', path.join('data', 'bin')]) {
  fs.rmSync(path.join(wt, f), { recursive: true, force: true });
  fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
}
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const [PORT] = await freePorts(1);
const VNC = await vncEnv();
const PRELOAD = path.join(OUT, 'clock.cjs');
// the boot suite's clock, VERBATIM (scripts/test-boot-loop-hold.mjs at 1509228d5): the main thread measures, a worker writes
const CLOCK_WORKER = "const { parentPort, workerData } = require('worker_threads'); const fs = require('fs');"
  + " const st = { origin: workerData.origin, first: null, gaps: [], eldMax: 0 };"
  + " parentPort.on('message', (m) => { if (m && m.first != null) st.first = m.first; if (m && m.eldMax != null) st.eldMax = m.eldMax; for (const g of (m && m.gaps) || []) st.gaps.push(g);"
  + " try { fs.writeFileSync(workerData.out + '.tmp', JSON.stringify(st)); fs.renameSync(workerData.out + '.tmp', workerData.out); } catch { } });";
fs.writeFileSync(PRELOAD, `if (require('worker_threads').isMainThread) { // a Worker inherits -r: its own clock would overwrite the main thread's
const { performance, monitorEventLoopDelay } = require('perf_hooks'); const fs = require('fs'); const { Worker } = require('worker_threads');
const out = process.env.BOOT_GATE_OUT, pend = []; let last = performance.now(), first = null;
let sfd = -1; try { sfd = fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { }
const sb = Buffer.alloc(96), facts = () => { const c = process.threadCpuUsage(); let w = null; if (sfd >= 0) { try { const n = fs.readSync(sfd, sb, 0, 96, 0); w = Number(sb.toString('latin1', 0, n).split(' ')[1]) / 1e6; } catch { } } return { cpu: (c.user + c.system) / 1000, wait: w }; };
let lastF = facts();
const h = monitorEventLoopDelay({ resolution: 10 }); h.enable();
setInterval(() => { const t = performance.now(), f = facts(); if (first === null) first = Math.round(t); else if (t - last - 10 >= 20) pend.push({ at: Math.round(last), ms: Math.round(t - last - 10), cpu: Math.round(f.cpu - lastF.cpu), wait: f.wait == null || lastF.wait == null ? null : Math.round(f.wait - lastF.wait) }); last = t; lastF = f; }, 10).unref();
const w = new Worker(${JSON.stringify(CLOCK_WORKER)}, { eval: true, workerData: { out, origin: performance.timeOrigin } }); w.unref();
setInterval(() => { w.postMessage({ first, gaps: pend.splice(0), eldMax: Math.round(h.max / 1e6) }); }, 250).unref();
}
`);
const judge = (clock) => ((clock && clock.gaps) || []).map((g) => ({ ...g, held: Math.max(0, g.ms - (g.wait || 0)) }));
/** the longest held gap over [a, b] (server-clock ms) */
const heldOver = (gaps, a, b) => gaps.filter((g) => g.at <= b && g.at + g.ms >= a).reduce((m, g) => Math.max(m, g.held), 0);

// ── the FIFO: this suite is its only writer; every open is served D ms after its reader waits, and kept ──
const placed = new Map(), served = [];
let serving = null;
const serve = () => {
  const busy = new Set(), rest = new Map();   // after a serve a file rests 100 ms: an async reader's end-of-file read must not meet a second writer
  serving = setInterval(() => {
    for (const [f, text] of placed) {
      if (busy.has(f) || Date.now() < (rest.get(f) || 0)) continue;
      let fd; try { fd = fs.openSync(f, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch { continue; }   // ENXIO: no reader waits yet
      const tOpen = performance.timeOrigin + performance.now(); busy.add(f);
      setTimeout(() => { try { fs.writeSync(fd, text); } catch { } try { fs.closeSync(fd); } catch { } served.push({ tOpen, tDone: performance.timeOrigin + performance.now() }); busy.delete(f); rest.set(f, Date.now() + 100); }, D);
    }
  }, 5);
};
process.on('exit', () => { if (serving) clearInterval(serving); for (const [f, text] of placed) { try { fs.rmSync(f, { force: true }); fs.writeFileSync(f, text); } catch { } } });

let hub = null;
const env = (tag) => ({ ...strippedEnv(), ...VNC, HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', BOOT_GATE_OUT: path.join(OUT, `clock-${tag}.json`) });
const getJson = async (u) => { try { const r = await fetch(`http://127.0.0.1:${PORT}${u}`); return r.ok ? await r.json() : null; } catch { return null; } };
const ready = () => until(async () => { const b = await getJson('/api/boot'); return b && b.phase === 'ready' ? b : null; }, 120000, 250);
const readClock = (tag) => { try { return JSON.parse(fs.readFileSync(path.join(OUT, `clock-${tag}.json`), 'utf8')); } catch { return null; } };
const ws = async () => {
  const WebSocket = require('ws');
  const s = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r, j) => { s.on('open', r); s.on('error', j); });
  const created = []; s.on('message', (d) => { try { const m = JSON.parse(d); if (m.type === 'created') created.push(m); } catch { } });
  return { s, created };
};
const createShell = async (c, reqId) => { const n = c.created.length; c.s.send(JSON.stringify({ type: 'create', backend: 'shell', mode: 'terminal', cwd: HOME, cols: 120, rows: 30, reqId })); await until(async () => c.created.length > n, 20000); return c.created[n] || null; };

// ── setup: 3 real shell survivors; the hub ends, its sessions live on ──
console.log(`setup: ${SESSIONS} real shell sessions, then the hub ends (its sessions live on)`);
hub = startHub({ root, tree: wt, port: PORT, env: env('setup'), log: 'setup' });
ok(!!(await ready()), 'the setup hub answers ready');
const ids = [];
{ const c = await ws(); for (let i = 0; i < SESSIONS; i++) { const m = await createShell(c, 'r' + i); if (m) ids.push(m.sessionId); } c.s.close(); }
const BUF = path.join(wt, 'data', 'session-buffers');
await until(async () => ids.length === SESSIONS && ids.every((id) => fs.existsSync(path.join(BUF, id + '.json'))), 15000);
ok(ids.length === SESSIONS && ids.every((id) => fs.existsSync(path.join(BUF, id + '.json'))), `${SESSIONS} shell sessions, each with its side file`, ids);
hub.stop({ signal: 'SIGKILL', hubOnly: true });   // r7620 (6): graced since unit B (SIGTERM first): the hub's shutdown writes land before the planted fifo below (stop() is synchronous) — the sessions outlive the hub either way
await until(async () => hub.child.exitCode !== null || hub.child.signalCode !== null, 20000);
{ const f = path.join(BUF, ids[1] + '.json'), text = fs.readFileSync(f, 'utf8'); fs.rmSync(f); execSync(`mkfifo ${JSON.stringify(f)}`); placed.set(f, text); }
serve();

/** one hub over the survivors: the start, a create, a kill — each slow read's window and the clock's longest held gap over it */
const run = async (tag, startReads) => {
  served.length = 0;
  hub = startHub({ root, tree: wt, port: PORT, env: env(tag), nodeArgs: ['-r', PRELOAD], log: tag });
  const b = await ready();
  await until(async () => served.length >= startReads, 20000);   // the start's reads of the slow file (the tip: one, before listen; the release: two)
  const start = served.slice(0, startReads);
  const c = await ws();
  const tCreate = performance.timeOrigin + performance.now();
  const made = await createShell(c, 'w-' + tag);
  const atCreate = await until(async () => served.find((s) => s.tOpen > tCreate) || null, 15000);   // the pass 3 s after it
  const tKill = performance.timeOrigin + performance.now();
  if (made) c.s.send(JSON.stringify({ type: 'kill', sessionId: made.sessionId }));
  const atKill = await until(async () => served.find((s) => s.tOpen > tKill) || null, 10000);
  c.s.close();
  const last = Math.max(...served.map((s) => s.tDone), 0);
  await until(async () => { try { return fs.statSync(path.join(OUT, `clock-${tag}.json`)).mtimeMs > last + 300; } catch { return false; } }, 5000);   // the clock's worker wrote past the last read
  const clock = readClock(tag), gaps = judge(clock), O = clock && clock.origin;
  const over = (s) => (s && O != null ? heldOver(gaps, s.tOpen - O, s.tDone - O) : null);
  hub.stop({ signal: 'SIGTERM', hubOnly: true });
  await until(async () => hub.child.exitCode !== null || hub.child.signalCode !== null, 20000);
  const whole = start.length === startReads && O != null ? heldOver(gaps, start[0].tOpen - O, start[start.length - 1].tDone - O) : null;   // the start's longest held gap over its reads
  return { ready: !!b, start, slow: start[0] ? Math.round(start[0].tDone - start[0].tOpen) : null, whole, create: over(atCreate), kill: over(atKill), made: !!made, atCreate: !!atCreate, atKill: !!atKill, clock: !!clock };
};

console.log('① ② ③ the tip: the pid pass off the loop');
const tip = await run('tip', 1);
ok(tip.ready && tip.clock && tip.start.length === 1 && tip.made && tip.atCreate && tip.atKill, 'the hub restored the survivors; its slow side file was read at the start ONCE (before listen), 3 s after a create and at a kill', tip);
ok(tip.slow >= D - 50, `① the scene is real: the start's read of the slow side file took ${tip.slow} ms`);
ok(tip.whole !== null && tip.whole < LAW, `① THE START holds no ${LAW} ms of the loop over the slow read (longest held ${tip.whole} ms): read before listen, off the loop; the finish seeds the pids from it`);
ok(tip.create !== null && tip.create < LAW, `② A CREATE: the pass 3 s after it reads the slow side file off the loop (longest held over it ${tip.create} ms)`);
ok(tip.kill !== null && tip.kill < LAW, `③ A KILL: the pass at the kill reads the slow side file off the loop (longest held over it ${tip.kill} ms)`);

console.log('RED: the release\'s refreshWebuiPids in the tree\'s server.js');
const srv = fs.readFileSync(path.join(wt, 'server.js'), 'utf8');
fs.writeFileSync(path.join(wt, 'server.js'), anchored(srv, 'function refreshWebuiPids() { return webuiPidsPass.refresh(); }', "function refreshWebuiPids() {\n  webuiPids.clear();\n  for (const [id, s] of activeSessions) {\n    try {\n      const metaPath = path.join(BUFFERS_DIR, id + '.json');\n      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));\n      if (meta.childPid) {\n        webuiPids.add(meta.childPid);\n        s._childPid = meta.childPid; s._childIdentity = meta.childStart ? require('./src/proc-identity').identityFromToken(meta.childPid, meta.childStart, meta.childBoot) : null; // its birth (B-5ee1); null = a legacy wrapper's meta\n        for (const p of readChildPids(meta.childPid)) webuiPids.add(p);  // claude forks from the node-pty spawn\n      }\n      if (meta.pid) { webuiPids.add(meta.pid); }\n    } catch {}\n  }\n}", 'the release\'s refreshWebuiPids'));   // stale-pins: kept — the release's refreshWebuiPids, verbatim: THE RED
const brf = path.join(wt, 'src', 'server', 'boot-restore.js'), brs = fs.readFileSync(brf, 'utf8');
fs.writeFileSync(brf, anchored(brs, '    const asked = P.reads ? (P.reads.get(sockFile) ||', '    const asked = false ? (P.reads.get(sockFile) ||', 'the release\'s registration: its read on the loop'));
const red = await run('release', 2);
ok(red.ready && red.start.length === 2 && red.atCreate && red.atKill, 'the release hub read the slow side file at the same moments', red);
ok(red.whole >= D + LAW && red.create >= LAW && red.kill >= LAW, `RED (the release's function): the slow side file holds the loop for BOTH reads at the start (${red.whole} ms), 3 s after the create (${red.create} ms) and at the kill (${red.kill} ms)`);
clearInterval(serving); serving = null;
hub.stop();
report();
