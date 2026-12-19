#!/usr/bin/env node
// test-job-no-procfs-acts — row B-8e39's round (主开发 r12854 / r12858 / r12907): THE ACT's ONE SYNCHRONOUS READ, alone (it blocks
// this suite's one thread, so no timing leg runs beside it): a removal never reads «not known» as «not alive» (with --stop too), a proven
// end is removed as before, the read ends at its bound for good. Sections 8 (R1, r12858 (2)) and 9 (K4, K5).
// Split out of test-job-no-procfs by its sections (主开发 r12879: each part under 10 s by a quiet reading); every leg moved word for word.
// The same stand-ins as that suite: the judge's process root pointing nowhere, a stand-in `ps` first on the PATH answering only for the
// numbers this suite started (and the hub's own), the whole listing a picture of its ask. FAST, in-process.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { trackedFiles } from './tracked-files.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, step = 20) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(step); } return !!(await fn()); };
const D = scratch('test-job-no-procfs-acts'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const NOWHERE = path.join(D, 'no-proc');   // never made: a process root that holds nothing (a machine with no /proc)
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const PSRC = fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8');   // F-G (r12979): K5's red, a copy of the identity module
const MJ = mutantCopies('test-job-no-procfs-acts', ROOT);

// ── what this suite started, held by handle (r11752 M3): ended by those handles alone, at its exit ──
const held = [];
const endHeld = () => { for (const c of held) endChild(c, 'SIGKILL', { group: true }); };   // the handle proves it (the kill law in a suite: scripts/lib/ends-by-identity.mjs)
process.on('exit', endHeld);
const ended = (c, ms) => until(() => c.exitCode != null || c.signalCode != null, ms);

// ── THE STAND-IN LISTING: `ps` first on the PATH. It answers ONLY for a number in its table (this suite's own process, or a process this
// suite started and registered by its handle's pid) — the real listing's text for it, read the U1 way; for any other number NOTHING
// (exit 1: no such process). A row may fail its first asks, or hang past the asker's bound, before it answers ──
const SB = path.join(D, 'standin-bin'); fs.mkdirSync(SB, { recursive: true });
const TABLE = path.join(SB, 'table.json');
fs.writeFileSync(path.join(SB, 'ps'), [
  `#!${process.execPath}`,
  "const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');",
  `const dir = ${JSON.stringify(SB)};`,
  "const a = process.argv.slice(2), pid = Number(a[a.indexOf('-p') + 1]);",
  "let t = {}; try { t = JSON.parse(fs.readFileSync(path.join(dir, 'table.json'), 'utf8')); } catch { }",
  // 主开发 r13809 / r13812: THE ACT's ONE READ (`ps -A -o pid=,ppid=,pgid=,stat=,lstart=`: an act's judge, its signal, its main door and its
  // in-group test) — the real rows of the table's numbers and of the hub (this stand-in's own parent: the engine runs in the suite's
  // process), their parents and groups; only a row placed FOR THE ACT (`act: true`) acts on it (r12907 K5), counted in asks.act.<pid>
  "if (a.includes('-A') && a.some((x) => x.includes('ppid='))) {",
  "  const pids = [...new Set([...Object.keys(t).filter((k) => /^\\d+$/.test(k)), String(process.ppid)])];",
  "  for (const k of pids) { const row = t[k]; if (!row || !row.act) continue; const f = path.join(dir, 'asks.act.' + k); let n = 0; try { n = Number(fs.readFileSync(f, 'utf8')) || 0; } catch { } n += 1; fs.writeFileSync(f, String(n));",
  "    if (row.ignoreTerm) process.on('SIGTERM', () => { });",
  "    if (row.hangWhile && fs.existsSync(row.hangWhile)) { setTimeout(() => { if (row.exitMark) fs.writeFileSync(row.exitMark, ''); process.exit(1); }, row.selfExitMs || 60000); return; }",
  "    if (n <= (row.hang || 0)) { setTimeout(() => process.exit(1), 60000); return; }",
  "    if (n <= (row.hang || 0) + (row.fail || 0)) process.exit(1); }",
  "  const r = spawnSync('ps', ['-o', 'pid=,ppid=,pgid=,stat=,lstart=', '-p', pids.join(',')], { encoding: 'utf8', env: { PATH: '/usr/bin:/bin', LC_ALL: 'C', LANG: 'C', TZ: 'UTC0' } });",
  "  process.stdout.write(String(r.stdout || '')); process.exit(0);",
  "}",
  // 主开发 r12779 F-B: THE WHOLE LISTING (`ps -A -o pid=,stat=,lstart=`, the hub's poll roads) — the rows of the table's numbers ALONE, read
  // at the ask (a picture of that moment: C2), the real listing's text; placed (`__A`): `hangWhile` never answers (its asker's bound cuts
  // it), `holdWhile` answers late with the picture taken at the ask, `cut` writes one row then hangs, `lack` leaves numbers out
  "if (a.includes('-A')) {",
  "  const A = t.__A || {}, fa = path.join(dir, 'asks.A'); let m = 0; try { m = Number(fs.readFileSync(fa, 'utf8')) || 0; } catch { } fs.writeFileSync(fa, String(m + 1));",
  "  fs.writeFileSync(path.join(dir, 'askedAt.A'), String(Date.now()));",
  "  const pids = Object.keys(t).filter((k) => /^\\d+$/.test(k) && !(A.lack || []).includes(Number(k)));",
  "  const answer = () => { const r = pids.length ? spawnSync('ps', ['-o', 'pid=,stat=,lstart=', '-p', pids.join(',')], { encoding: 'utf8', env: { PATH: '/usr/bin:/bin', LC_ALL: 'C', LANG: 'C', TZ: 'UTC0' } }) : { stdout: '' }; const out = String(r.stdout || ''); if (A.cut) { process.stdout.write(out.split('\\n')[0] + '\\n'); setTimeout(() => process.exit(0), 60000); return; } process.stdout.write(out); process.exit(0); };",
  "  if (A.ignoreTerm) process.on('SIGTERM', () => { });   // r12854 R3: a listing that ignores its first signal",
  "  if (A.hangWhile && fs.existsSync(A.hangWhile)) { const t = () => (fs.existsSync(A.hangWhile) ? setTimeout(t, 20) : process.exit(0)); t(); return; }   // ends by itself once the scene's file goes (never a signal of the suite's)",
  "  if (A.holdWhile) { const tick = () => (fs.existsSync(A.holdWhile) ? setTimeout(tick, 20) : answer()); tick(); return; }",
  "  answer(); return;",
  "}",
  // a start asked by a number (the wrapper's own, the probe's, an ACT's one read): counted, and — r12779 t1 — the CHANNELS it was handed
  // (a socket among its descriptors: the hub's fd 3) recorded with the moment of the ask
  "const f = path.join(dir, 'asks.' + pid); let n = 0; try { n = Number(fs.readFileSync(f, 'utf8')) || 0; } catch { } n += 1; fs.writeFileSync(f, String(n));",
  "const row = t[String(pid)];",
  "if (!row) process.exit(1);   // r11752 M3: nothing for a number this suite did not start",
  // r12779 t1: what this ask was handed — the sockets among its descriptors (the hub's fd 3 is one) — and, for a row with `ackFile`,
  // whether the frame's ACK had been given BEFORE this ask (the suite marks it at the ACK; waited up to 1 s: an ask made before the
  // drain holds the wrapper, which then gives none)
  "if (row.ackFile) { const t0 = Date.now(); while (!fs.existsSync(row.ackFile) && Date.now() - t0 < 1000) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } catch { } } }",
  "try { const fds = fs.readdirSync('/proc/self/fd').filter((x) => Number(x) > 2).map((x) => { try { return fs.readlinkSync('/proc/self/fd/' + x); } catch { return ''; } }).filter((l) => l.startsWith('socket:')); fs.appendFileSync(path.join(dir, 'chan.' + pid), JSON.stringify({ at: Date.now(), sockets: fds.length, acked: row.ackFile ? fs.existsSync(row.ackFile) : null }) + '\\n'); } catch { }",
  "if (n <= (row.hang || 0)) { setTimeout(() => process.exit(1), 60000); return; }   // past any asker's bound (its timeout ends it)",
  "if (row.ignoreTerm) process.on('SIGTERM', () => { });   // r12907 K5: a read that ignores its first signal",
  "if (row.hangWhile && fs.existsSync(row.hangWhile)) { setTimeout(() => { if (row.exitMark) fs.writeFileSync(row.exitMark, ''); process.exit(1); }, row.selfExitMs || 60000); return; }   // while the scene holds it (r12907 K5: `exitMark` records an exit of its own)",
  "if (n <= (row.hang || 0) + (row.fail || 0)) process.exit(1);",
  "if (row.text) { process.stdout.write(String(row.text) + '\\n'); process.exit(0); }   // r12779 t2: a start text of ANOTHER shape (another listing program)",
  "const r = spawnSync('ps', a, { encoding: 'utf8', env: { PATH: '/usr/bin:/bin', LC_ALL: 'C', LANG: 'C', TZ: 'UTC0' } });",
  "process.stdout.write(r.stdout || ''); process.exit(r.status == null ? 1 : r.status);",
].join('\n'), { mode: 0o755 });
const table = () => { try { return JSON.parse(fs.readFileSync(TABLE, 'utf8')); } catch { return {}; } };
const setRow = (pid, row) => { const t = table(); if (row) t[String(pid)] = row; else delete t[String(pid)]; fs.writeFileSync(TABLE + '.tmp', JSON.stringify(t)); fs.renameSync(TABLE + '.tmp', TABLE); fs.rmSync(path.join(SB, 'asks.' + pid), { force: true }); };   // whole (a listing reads it at any time)   // each row counts its own asks
const asksOf = (pid) => { try { return Number(fs.readFileSync(path.join(SB, 'asks.' + pid), 'utf8')) || 0; } catch { return 0; } };
const PATH0 = process.env.PATH || '/usr/bin:/bin';
PI.setProcRoot(NOWHERE);   // the judge's process root pointing nowhere: every read of the identity module in this process that names none
process.env.PATH = SB + ':' + PATH0;   // the hub's reads (psBirthEnv: PATH by name) and the wrapper's reach the stand-in first

// the wrapper as a machine with no /proc runs it: its stamp's process root pointing nowhere (one name, PROC)
const NOPROC = anchored(WRAP, "const PROC = '/proc';", `const PROC = ${JSON.stringify(NOWHERE)};`, 'the stamp\'s process root, nowhere');

/** THE WRAPPER STARTED BY THIS SUITE (held by its handle; its exec waits until its pid is in the listing's table, so the number the
 *  listing answers for is one this suite started, begun after its run began). → { w, ctl, stamp, exit, log, ran, asks } */
async function wrapperScene(tag, text, row, { argv = null, startReadMs = 0, ctl = null, waitEnd = true } = {}) {
  const dir = path.join(D, 'w-' + tag), c = ctl || path.join(dir, 'ctl'), marker = path.join(dir, 'ran');
  fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(c, { recursive: true, mode: 0o700 });
  const wrapper = path.join(dir, 'job-wrapper.js'); fs.writeFileSync(wrapper, text);
  const specPath = path.join(c, 'spec.1.json'), go = path.join(dir, 'go');
  fs.writeFileSync(specPath, JSON.stringify({ argv: argv || ['sh', '-c', `echo ran > '${marker}'`], env: { PATH: process.env.PATH }, cwd: dir, kind: argv ? 'service' : 'task', logCapBytes: 1 << 20, ...(startReadMs ? { startReadMs } : {}) }), { mode: 0o600 });
  const w = spawn('sh', ['-c', 'while [ ! -e "$1" ]; do sleep 0.01; done; shift; exec "$@"', 'sh', go, process.execPath, wrapper, c, specPath, '--proto=3'], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH, HOME: process.env.HOME || D, LANG: 'C' } });
  held.push(w);
  if (row) setRow(w.pid, row);
  fs.writeFileSync(go, '');
  await until(() => fs.existsSync(path.join(c, 'pid.json')) || w.exitCode != null, 10000);
  if (waitEnd) await ended(w, 15000);
  const read = (p, j) => { try { const t = fs.readFileSync(p, 'utf8'); return j ? JSON.parse(t) : t; } catch { return j ? null : ''; } };
  return { w, ctl: c, stamp: read(path.join(c, 'pid.json'), true), exit: read(path.join(c, 'exit.json'), true), log: read(path.join(c, 'current.log')), ran: fs.existsSync(marker), asks: asksOf(w.pid) };
}

const { JobManager: REAL } = require(path.join(ROOT, 'src/jobs.js'));
// r12875 (a): WHERE THE SECONDS GO — each section's own milliseconds, printed in the suite's output (the quiet reading's list)
const SEC = []; let secAt = Date.now(), secName = 'setup';
const T = (name) => { const t = Date.now(); SEC.push([secName, t - secAt]); secAt = t; secName = name; };
const REFUSED = /\[job-wrapper\] refused: this machine did not tell when this job's wrapper started/;
// ════════ §7 主开发 r12779 F-B (M-B, r12790): NO PASS OF THE HUB STARTS A SYNCHRONOUS CHILD A RECORD ════════
// PHASE D — alone, one scene after another (the whole listing's placed behaviour is the table's one `__A`); the hub's own row stands
setRow(process.pid, {});
const FBJ = (edits, tag) => MJ.load('src/jobs.js', edits.reduce((t, [a, b, why]) => anchored(t, a, b, why), JSRC), tag).JobManager;
const KEPT = /could not be judged just now/;
function fbEngine(JM, dd, extra = {}, { probed = true } = {}) {
  const logs = []; let spawns = 0;
  const jm = new JM({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], identityProbeMs: 2000, listingAgeMs: AGE_MS, ...extra });
  jm._spawnRun = () => { spawns++; };   // a start beside it is COUNTED, never made
  if (probed) jm._idAnswer = { ok: true, how: 'ps' };   // its probe answered «yes» (§3's own road): this scene asks the hub's row nothing
  return { jm, logs, spawns: () => spawns };
}
const fbRec = (dd, id, T, ctl, kind = 'service') => ({ id, kind, name: 'fb ' + id, state: 'up', desiredUp: kind === 'service', ...(kind === 'service' ? { restart: 'always' } : {}), owner: {}, access: { view: 'all', control: 'all' }, cmd: { argv: ['sleep', '30'], cwd: dd }, runs: [{ startedAt: T, trigger: 'manual', ask: 'asked', spawnedAt: T, log: path.join(ctl, 'current.log') }], createdAt: T });
/** N services whose wrappers this suite started and holds — runs of THIS hub's own life (put in the engine after its boot) */
async function fbWorld(JM, tag, { n = 1, extra = {} } = {}) {
  const dd = path.join(D, 'fb-' + tag); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]');
  const T0 = Date.now() - 500, ctlOf = (id) => path.join(dd, 'job-logs', id, String(T0));
  const ids = Array.from({ length: n }, (_, i) => `jb-fb${tag}${i}`);
  const ws = await Promise.all(ids.map((id) => wrapperScene(`fb-${tag}-${id}`, NOPROC, {}, { argv: ['sleep', '30'], ctl: ctlOf(id), waitEnd: false })));
  const e = fbEngine(JM, dd, extra);
  e.jm.init();
  for (const id of ids) e.jm.jobs.set(id, fbRec(dd, id, T0, ctlOf(id)));
  const end = async () => { try { e.jm.shutdown(); } catch { } for (const x of ws) if (x.w.exitCode == null && x.w.signalCode == null) { endChild(x.w, 'SIGKILL', { group: true }); await ended(x.w, 3000); } };
  return { ...e, dd, ws, ids, job: (i) => e.jm.jobs.get(ids[i]), run: (i) => e.jm.jobs.get(ids[i]).runs[0], end };
}
const AGE_MS = 150;   // C2: the margin handed to these engines (listingAgeMs) — a stamp this much older than the ask is judged by its picture


// (section 8's helpers) ════════ §8 主开发 r12854 F-D (R1–R6, N1, N5): THE SHORT ROUND's SMALL REQUIRED THINGS ════════
const H1 = path.join(D, 'act-read-hangs');
// r12879 (b): A READ THAT GAVE NOTHING, AT ONCE — the act's one read (psOf: a synchronous `ps -p` looked up on PATH, read by name at
// the call) asked while PATH names only a folder that does not exist: it cannot start (spawnSync's error), so it answers nothing — the
// same branch as a read cut at its bound (ran: false), without waiting out the bound. The call is synchronous; PATH is put back after it
const noReadRm = (fn) => { const P = process.env.PATH; process.env.PATH = NOWHERE; try { return fn(); } finally { process.env.PATH = P; } };
// R1: a removal over an act read that does not answer (its one read cannot start: noReadRm — no answer) is REFUSED, the record kept. RED: today's line (null read as «not alive»: the record deleted)
async function rmScene(JM, tag, opts = {}) {
  const w = await fbWorld(JM, tag), pid = w.ws[0].w.pid;
  await w.jm.pressReady(w.job(0));   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it — the run's records answered first (a file read: no ps)
  const r = noReadRm(() => w.jm.rm(w.job(0), opts)) || {};   // r12879 (b): its one read cannot start (no answer) — the same «not known» as a read past its bound, without its 3 s
  const out = { error: r.error || '', code: r.code || null, unread: r.unread === true, stopped: r.stopped === true, kept: w.jm.jobs.has(w.ids[0]), stopAsked: !!w.job(0) && !!w.job(0)._stopRequested };
  await w.end();
  return out;
}
setRow(process.pid, {});
T('§9 phase F (F-F)');
// ════════ §9 主开发 r12907 F-F: THE ROUND's MUST (the «stamped» road's monotonic stamp, and ONE invariant over every road) · K1–K5 ════════
setRow(process.pid, {});
// K4: A JOB WHOSE LAST RUN IS PROVEN ENDED (its exit code) is removed as before, whatever the one read answers (it answers nothing: noReadRm). RED: F-D's refusal
async function provenRmScene(JM, tag) {
  const w = await fbWorld(JM, tag), pid = w.ws[0].w.pid;
  const run = w.run(0); run.endedAt = Date.now(); run.exit = 0; w.job(0).state = 'down';
  const R0 = PI.readOnce; let reads = 0; PI.readOnce = (...a) => { reads++; return R0(...a); };   // r12979 (a): the act's one read, counted
  await w.jm.pressReady(w.job(0));   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it
  let r = {}; try { r = noReadRm(() => w.jm.rm(w.job(0))) || {}; } finally { PI.readOnce = R0; }   // r12879 (b): its one read, if asked, cannot start (no answer)
  const out = { error: r.error || '', removed: !w.jm.jobs.has(w.ids[0]), reads };
  await w.end();
  return out;
}
// r13120 (1): the read's OWN exit 4 s from its start — 1 s past the act read's 3 s bound (psOf's own, the product's), not 0.5 s; 5 s as
// at F-F would take this suite past ten seconds (its green and its red each wait it)
const K5_SELF_EXIT_MS = 4000;
// K5: THE ACT's READ ENDS AT ITS BOUND FOR GOOD — a read that ignores its first signal is ended (it never reaches its own exit)
async function killReadScene(JM, tag) {
  const w = await fbWorld(JM, tag), pid = w.ws[0].w.pid, hang = H1 + '-k5' + tag, mark = path.join(D, 'ff-k5-self-exit-' + tag);
  fs.writeFileSync(hang, ''); setRow(pid, { hangWhile: hang, ignoreTerm: true, selfExitMs: K5_SELF_EXIT_MS, exitMark: mark, act: true });   // r13812: placed for the act's one listing
  const ok1 = w.jm._signalWrapper(w.job(0), 0);   // signal 0: an existence ask, nothing delivered; its one read hangs and ignores SIGTERM
  await sleep(K5_SELF_EXIT_MS - 3000 + 100);   // past the read's own exit had it lived — the read returned at its 3 s bound
  const out = { ok1, selfExit: fs.existsSync(mark) };
  fs.rmSync(hang, { force: true }); setRow(pid, {});
  await w.end();
  return out;
}
// K5's RED (r12979): the identity module's read with its kill signal CUT (a copy) — a read that ignores its first signal reaches an exit of its own
async function killReadRed(tag) {
  const PIR = MJ.load('src/proc-identity.js', anchored(PSRC, "timeout: 3000, killSignal: 'SIGKILL', ", 'timeout: 3000, ', 'r12907 K5 the kill signal (主开发 r13946: the shared site\'s — psOf and the act\'s listing)'), 'ff-k5-red');
  PIR.setProcRoot(NOWHERE);
  const w = await fbWorld(REAL, tag), pid = w.ws[0].w.pid, hang = H1 + '-k5' + tag, mark = path.join(D, 'ff-k5-self-exit-' + tag);
  fs.writeFileSync(hang, ''); setRow(pid, { hangWhile: hang, ignoreTerm: true, selfExitMs: K5_SELF_EXIT_MS, exitMark: mark, act: true });   // r13812: placed for the act's one listing
  const st = JSON.parse(fs.readFileSync(path.join(w.ws[0].ctl, 'pid.json'), 'utf8'));
  PIR.readOnce(st);   // its bound's SIGTERM ignored: the read waits for the child's own exit
  const out = { selfExit: fs.existsSync(mark) };
  fs.rmSync(hang, { force: true }); setRow(pid, {}); PIR.setProcRoot(null);
  await w.end();
  return out;
}
T('§8 R1 the removals (the act\'s one read gave nothing)');
const eR = await rmScene(REAL, 'rm'), eRR = await rmScene(FBJ([["    const liveA = unknown || skipRead ? null : this._actLive(sa.stamp), unjudged = !unknown && liveA === null && !proven;", "    const liveA = unknown || skipRead ? null : this._verifyAlive(sa.stamp), unjudged = false;   /* RED: today's line */", 'R1 the removal']], 'fd-rm-red'), 'rm-red');
// 主开发 r13809 / r13812 (b): the act's ONE read is the listing the main door reads too — where it gives nothing, the Stop is REFUSED at the
// door by name (nothing asked: its intent would let the wrapper stop a job that may hold this hub). RED: the door taking «not read» for «not the hub»
const eS = await rmScene(REAL, 'rm-stop', { stop: true }), eSR = await rmScene(FBJ([["      if (!c.read) return 'unread';", "      if (!c.read) return false;   /* RED: «not read» taken for «not the hub» */", 'r13809 the door\'s «not read»']], 'mdoor-unread-red'), 'rm-stop-red', { stop: true });
T('§9 K4 a proven end is removed');
const fP = await provenRmScene(REAL, 'k4'), fPR = await provenRmScene(FBJ([["unjudged = !unknown && liveA === null && !proven;", "unjudged = !unknown && liveA === null;   /* RED: F-D's */", 'r12907 K4']], 'ff-k4-red'), 'k4-red');
T('§9 K5 the act\'s read ends at its bound for good');
const fX = await killReadScene(REAL, 'k5');
T('§9 F-G (a) no read over a proven end');
const fPA = await provenRmScene(FBJ([["skipRead = !unknown && proven && this._listingRoad();", "skipRead = false;   /* RED: the read made */", 'r12979 (a) no read over a proven end']], 'fg-rm-read-red'), 'k4-read-red');
T('§9 K5\'s red: the kill signal cut');
const fXR = await killReadRed('k5-red');

console.log('§8 r12854 F-D — R1 and r12858 (2)');
ok(/could not be judged just now/.test(eR.error) && eR.kept, 'F-D R1 A REMOVAL over an act read that did not answer is REFUSED («it may still run») and the record KEPT — never «not known» read as «not alive»', eR);
ok(!eRR.error && !eRR.kept, 'RED (today\'s line, in a copy): the record is deleted over a process nobody proved gone — the law above bites', eRR);
ok(/could not tell whether this job holds the running VibeSpace/.test(eS.error) && eS.code === 'hub-is-main' && eS.unread && eS.kept && !eS.stopAsked && !eS.stopped, '主开发 r13809 (b) (r12858 (2)\'s scene) A REMOVAL WITH --stop over an act\'s listing that gave nothing: the Stop REFUSED at the main door by name (not read), nothing asked, nothing signalled, the record KEPT', eS);
ok(/a stop was asked; its process could not be judged just now/.test(eSR.error) && eSR.stopAsked, 'RED (the door taking «not read» for «not the hub», in a copy): the stop is asked over a read that gave nothing — its intent would let the wrapper stop a job that may hold this hub — the law above bites', eSR);
console.log('§9 r12907 F-F — K4, K5 · F-G r12979 — (a) no read over a proven end, K5\'s red');
ok(fP.removed && !fP.error, 'F-F K4 A JOB WHOSE LAST RUN IS PROVEN ENDED is removed as before, whatever the one read answers', fP);
ok(!fPR.removed && /could not be judged/.test(fPR.error), 'RED (F-D\'s refusal, in a copy): a job finished long ago refused as «not judged» though its run is proven ended — the law above bites', fPR);
ok(fX.ok1 === false && !fX.selfExit, 'F-F K5 THE ACT\'s READ ends at its bound for good: a read that ignores its first signal is ended (it never reached an exit of its own)', fX);
ok(fXR.selfExit === true, 'RED (K5\'s kill signal cut, in a copy of the identity module): the read that ignores its first signal reaches an exit of its own — the K5 law above bites', fXR);
ok(fP.reads === 0, 'F-G (a) (r12979): a removal over a last run PROVEN ended asks NO act read on this road (no synchronous ps at a person\'s press for an answer it would not use)', fP);
ok(fPA.removed && fPA.reads >= 1, 'RED (the read made, in a copy): the proven end\'s removal still asks its synchronous read (up to its 3 s bound on the loop) — the law above bites', fPA);

for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'B-8e39 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
endHeld();
PI.setProcRoot(null);
T('end'); console.log('§T where the seconds go (ms, each section\'s own): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
