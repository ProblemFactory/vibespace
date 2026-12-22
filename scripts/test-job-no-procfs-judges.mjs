#!/usr/bin/env node
// test-job-no-procfs-judges — row B-8e39's short round, F-D (主开发 r12854 / r12858): the wrapper's refusal road, the monotonic order, no
// read over a proven end, the words by case, the run's own folder. Section 8's second part (the first: test-job-no-procfs-round).
// Section 12, 主开发 r13954 (round 312's cures of r13809's follow): R2 a stop accepted before its stamp, R3 the press and the pace, R4 the
// pace's start and the unjudged stamp's mark, R5 a vault value's revoke, R6 another start text on the chain — each with its red.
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
const D = scratch('test-job-no-procfs-judges'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const NOWHERE = path.join(D, 'no-proc');   // never made: a process root that holds nothing (a machine with no /proc)
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const MJ = mutantCopies('test-job-no-procfs-judges', ROOT);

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
const setA = (A) => { const t = table(); if (A) t.__A = A; else delete t.__A; fs.writeFileSync(TABLE + '.tmp', JSON.stringify(t)); fs.renameSync(TABLE + '.tmp', TABLE); };   // r12779: the whole listing's placed behaviour
const chanOf = (pid) => { try { return fs.readFileSync(path.join(SB, 'chan.' + pid), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const asksOf = (pid) => { try { return Number(fs.readFileSync(path.join(SB, 'asks.' + pid), 'utf8')) || 0; } catch { return 0; } };
// 主开发 r13812: THE ACT's ONE READ is one LISTING (it names no number) — a scene counts its OWN engine's act reads, by the numbers read
const actReadNumbers = (jm) => { const seen = new Set(), A0 = jm._actRead; jm._actRead = function (st) { const r = A0.call(this, st); if (r && st && st.pid) seen.add(Number(st.pid)); return r; }; return seen; };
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
const AGE_MS = 150, STAMP_OLD = 250;   // C2: the margin handed to these engines (listingAgeMs) — a stamp this much older than the ask is judged by its picture

// t1 THE OWN-START READ COMES AFTER THE FRAME's DRAIN AND CLOSE: a vault job's wrapper (its values on OUR fd 3, a frame this suite writes
// and ends) reads its own start only after it gave the frame's ACK — the stand-in listing records what it was handed and whether the ACK
// came first. RED: the tip's order (the read at the wrapper's load, the frame's descriptor still open)
async function frameScene(text, tag, { vault = null } = {}) {
  const VJ = require(path.join(ROOT, 'src/vault-job.js'));
  const dir = path.join(D, 'frame-' + tag), bin = path.join(dir, 'data', 'bin'), c = path.join(dir, 'ctl'), ackFile = path.join(dir, 'acked'), marker = path.join(dir, 'ran');
  fs.mkdirSync(bin, { recursive: true }); fs.mkdirSync(c, { recursive: true, mode: 0o700 });
  fs.symlinkSync(path.join(ROOT, 'src'), path.join(dir, 'src'));   // the wrapper's reach of src/ (its masker, the frame's reader), as from its install
  const wrapper = path.join(bin, 'job-wrapper.js'); fs.writeFileSync(wrapper, text);
  const specPath = path.join(c, 'spec.1.json'), go = path.join(dir, 'go');
  fs.writeFileSync(specPath, JSON.stringify({ argv: ['sh', '-c', `echo ran > '${marker}'`], env: { PATH: process.env.PATH }, cwd: dir, kind: 'task', logCapBytes: 1 << 20, vault: vault || [{ name: 'FB_VALUE', fd: VJ.FD_BASE }] }), { mode: 0o600 });
  const w = spawn('sh', ['-c', 'while [ ! -e "$1" ]; do sleep 0.01; done; shift; exec "$@"', 'sh', go, process.execPath, wrapper, c, specPath, '--proto=3'], { detached: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe'], env: { PATH: process.env.PATH, HOME: process.env.HOME || D, LANG: 'C' } });
  held.push(w);
  setRow(w.pid, { ackFile });
  const ch = w.stdio[3]; ch.on('error', () => { });
  ch.on('data', (b) => { if (b.includes(VJ.ACK)) { try { fs.writeFileSync(ackFile, ''); } catch { } } });
  ch.end(VJ.encodeFrame([{ name: 'FB_VALUE', value: Buffer.from('fb-made-up-value') }]));   // the hub writes the frame and ends its side
  fs.writeFileSync(go, '');
  await ended(w, 15000);
  if (w.exitCode == null && w.signalCode == null) { endChild(w, 'SIGKILL', { group: true }); await ended(w, 3000); }
  let stamp = null; try { stamp = JSON.parse(fs.readFileSync(path.join(c, 'pid.json'), 'utf8')); } catch { }
  const asks = chanOf(w.pid);
  let exit = null; try { exit = JSON.parse(fs.readFileSync(path.join(c, 'exit.json'), 'utf8')); } catch { }
  return { ran: fs.existsSync(marker), first: asks[0] || null, asks: asks.length, stamp, exit, pidAsks: asksOf(w.pid) };
}

// ════════ §8 主开发 r12854 F-D (R1–R6, N1, N5): THE SHORT ROUND's SMALL REQUIRED THINGS ════════
const HOLDE = path.join(D, 'listing-e-held');
// r12858 (3): THE RUN's OWN FOLDER — a new run spawned (this life, its spawn older than the ask) while its wrapper has not stamped yet, the
// PREVIOUS run's stamp still in the previous run's folder and a listing without its number: the new run is KEPT (it has no stamp of its own)
async function folderScene(JM, tag) {
  const w = await fbWorld(JM, tag, { extra: { listingMs: 1500 } });
  endChild(w.ws[0].w, 'SIGKILL', { group: true }); await ended(w.ws[0].w, 3000);   // the previous run's wrapper is gone; its stamp stays in its folder
  await sleep(STAMP_OLD);
  const job = w.job(0), prev = job.runs[0]; prev.endedAt = Date.now(); prev.exit = 0;
  const T1 = prev.startedAt + 1, run = { startedAt: T1, trigger: 'restart-policy', ask: 'started', spawnedAt: Date.now(), _waitsHere: true, _spawnMono: performance.now() - 60000 };
  job.runs.push(run); job.state = 'up';
  await w.jm._sweep().catch(() => { });
  const out = { ended: !!run.endedAt, prevStampThere: fs.existsSync(path.join(w.ws[0].ctl, 'pid.json')), ownStamp: fs.existsSync(path.join(w.jm._ctlDir(job, T1), 'pid.json')) };
  await w.end();
  return out;
}
// R4: a run of THIS life whose stamp's wall clock reads older than the ask though its spawn is newer on the hub's monotonic clock is KEPT. RED: today's wall-clock compare (finalized)
async function monoScene(JM, tag) {
  const w = await fbWorld(JM, tag, { extra: { listingMs: 1500 } });
  const run = w.run(0), pid = w.ws[0].w.pid, ctl = w.ws[0].ctl;
  run._waitsHere = true; run._spawnMono = performance.now() + 60000;   // PLACED: a start of this life, proven spawned AFTER any ask now
  const st = JSON.parse(fs.readFileSync(path.join(ctl, 'pid.json'), 'utf8')); st.startedAt = Date.now() - 60000;   // its wall clock, stepped: reads a minute old
  fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify(st));
  setA({ lack: [pid] });   // the picture lacks it
  await w.jm._sweep().catch(() => { });
  setA(null);
  const out = { ended: !!run.endedAt };
  await w.end();
  return out;
}
// R5: a boot that replays three services whose last runs ENDED with an exit code asks no `ps -p` of them (nobody pressed). RED: today's (one each)
async function replayScene(JM, tag) {
  const dd = path.join(D, 'fd-replay-' + tag); fs.mkdirSync(dd, { recursive: true });
  const T0 = Date.now() - 5000, ids = [0, 1, 2].map((i) => `jb-fdrep${tag}${i}`), ctlOf = (id) => path.join(dd, 'job-logs', id, String(T0));
  const ws = await Promise.all(ids.map((id) => wrapperScene(`fd-rep-${tag}-${id}`, NOPROC, {}, { ctl: ctlOf(id) })));   // each ran and ended: its stamp names a number in the table
  const recs = ids.map((id) => ({ ...fbRec(dd, id, T0, ctlOf(id)), state: 'down', desiredUp: true, runs: [{ startedAt: T0, trigger: 'manual', ask: 'started', spawnedAt: T0, endedAt: T0 + 1000, exit: 0, log: path.join(ctlOf(id), 'current.log') }] }));
  fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify(recs));
  const before = ws.map((x) => asksOf(x.w.pid));
  const e = fbEngine(JM, dd), seen = actReadNumbers(e.jm);   // r13812: the act's reads of this engine, by number
  try { e.jm.init(); await until(() => e.spawns() >= 3, 5000); await sleep(200); } finally { try { e.jm.shutdown(); } catch { } }
  return { spawns: e.spawns(), reads: ws.reduce((n, x, i) => n + asksOf(x.w.pid) - before[i] + (seen.has(x.w.pid) ? 1 : 0), 0) };
}
// R6 + N5: THE BOOT's SET-ASIDE before its first listing answered says «not judged YET» (its first look still out); a Stop of that run before
// its lift SIGNALS it (the act road); the lift run twice adopts once. RED: the tip's one sentence («did not answer») where no list was asked yet
async function firstScene(JM, tag) {
  const dd = path.join(D, 'fd-first-' + tag); fs.mkdirSync(dd, { recursive: true });
  const T0 = Date.now() - 500, id = `jb-fdfirst${tag}`, ctl = path.join(dd, 'job-logs', id, String(T0));
  const ww = await wrapperScene(`fd-first-${tag}`, NOPROC, {}, { argv: ['sleep', '30'], ctl, waitEnd: false });
  fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify([fbRec(dd, id, T0, ctl)]));
  fs.writeFileSync(HOLDE, ''); setA({ holdWhile: HOLDE });
  const e = fbEngine(JM, dd, { listingMs: 4000 });
  const out = {};
  try {
    e.jm.init();
    out.setAside = !!(e.jm._setAside && e.jm._setAside.size);
    out.first = e.logs.some((l) => /could not be judged yet: this start's first look/.test(l));
    const stop = e.jm.stop(e.jm.jobs.get(id)) || {};
    out.stopped = !!stop.ok && await ended(ww.w, 8000);
    fs.rmSync(HOLDE, { force: true }); setA(null);
    await sleep(300);
    const L = await e.jm._passListing(); e.jm._liftSetAside(L); e.jm._liftSetAside(L);
    out.adoptions = e.logs.filter((l) => l.includes(`adopted ${id}`)).length;
  } finally { try { e.jm.shutdown(); } catch { } setA(null); fs.rmSync(HOLDE, { force: true }); }
  if (ww.w.exitCode == null && ww.w.signalCode == null) { endChild(ww.w, 'SIGKILL', { group: true }); await ended(ww.w, 3000); }
  return out;
}
setRow(process.pid, {});
T('§8 phase E (the two chains)');
const [[eM, eMR, eF, eFR], [eO, eW, eWR, eP, ePR]] = await Promise.all([
  (async () => [   // CHAIN A — the whole listing's placed behaviour: one scene at a time
    await monoScene(REAL, 'mono'),
    await monoScene(FBJ([["    if (run && run._waitsHere) return Number.isFinite(run._spawnMono)", "    if (false) return Number.isFinite(run._spawnMono)", 'R4 the monotonic order']], 'fd-mono-red'), 'mono-red'),
    await firstScene(REAL, 'first'),
    await firstScene(FBJ([["((runB && (runB._unknownWhy = 'first')), null)", "null", 'R6 the first look']], 'fd-first-red'), 'first-red'),
  ])(),
  Promise.all([   // CHAIN B — no placed listing
    folderScene(REAL, 'folder'),
    frameScene(NOPROC, 'refused', { vault: [{ name: 'FB_VALUE', fd: 9 }] }),
    frameScene(anchored(NOPROC, "let own = own0 || (ownDeferred ? null : refusal ? { starttime: null } : ownStartListed());", "let own = own0 || (ownDeferred ? null : ownStartListed());   /* RED: today's order */", 'R2 the refusal road'), 'refused-red', { vault: [{ name: 'FB_VALUE', fd: 9 }] }),
    replayScene(REAL, 'rep'), replayScene(FBJ([["    if (trigger !== 'manual' && this._listingRoad()) {", "    if (false) {   /* RED: today's read */", 'R5 the proven end']], 'fd-rep-red'), 'rep-red'),
  ]),
]);

// ════════ 主开发 r13954 (round 312's cures): R2 a stop accepted before its stamp survives «not read»; R3 a person's press reads
// through the pace, a door first uses this turn's listing; R4 the pace starts only when a listing was asked and gave nothing, a stamp
// unread on a good listing is marked (no listing a tick); R5 a vault value's revoke over «not read» leaves its stop owed and tells
// the owner once; R6 the wrapper's number with another start text is «not read» ════════
/** 主开发 r15165 (its red at c7bf6339e, a loaded machine): THE STOP IS JUDGED BY ITS FACT, never by a window from its press — the engine's own
 *  passes, each awaited, until the wrapper has ended; a stop whose signal rides its intent's landing is waited for, and one whose signal went
 *  out is waited for its end. The product's own bounds (the listing's 3 s, the intent's 2 s) add up past any short window on such a machine.
 *  `max`: a red's — so many whole passes with nothing in flight and nothing signalled IS its fact */
async function endsByPasses(w, { max = Infinity } = {}) {
  const job = w.job(0), run = w.run(0), c = w.ws[0].w, t = Date.now(), gone = () => c.exitCode != null || c.signalCode != null; let n = 0;
  while (!gone() && Date.now() - t < 30000) {
    if (run._termPending) { await until(() => gone() || !run._termPending, 30000); continue; }
    if (job._termAt) { await ended(c, 30000); break; }
    if (n++ >= max) break;
    await sleep(5); await w.jm._sweep().catch(() => { });
  }
  return gone();
}
// R2 (PLACED: a Stop accepted before its stamp existed — its pending mark): the door's listing «did not answer» once, then answers
async function owedStopScene(JM, tag, red = false) {
  const w = await fbWorld(JM, tag, { extra: { doorRetryMs: 1 } }), job = w.job(0);
  job._stopRequested = true; job.desiredUp = false;
  let n = 0; w.jm.d.hubListing = (rows) => (++n === 1 ? null : rows);
  await w.jm._sweep().catch(() => { });
  const kept = !!job._stopRequested;
  const signalled = await endsByPasses(w, red ? { max: 3 } : {});
  const out = { kept, signalled };
  await w.end();
  return out;
}
// R5: a vault value taken back while the door's listing does not answer — the stop owed, the owner told ONCE; the listing answers: it stops
async function revokeScene(JM, tag, red = false) {
  const w = await fbWorld(JM, tag, { extra: { doorRetryMs: 1 } }), job = w.job(0);
  const told = []; const N0 = w.jm._notifyOwner.bind(w.jm); w.jm._notifyOwner = (j, ev) => { told.push(ev && ev.what); return N0(j, ev); };
  await w.jm.pressReady(job);   // row B-1ec1 slice A (主开发 r14247): a running job's record answered (its passes keep it) — the revoke meets the LISTING's road, not the record's wait
  let n = 0; w.jm.d.hubListing = (rows) => (++n === 1 ? null : rows);
  const r = w.jm.vaultRevoked(job.id, 'its vault value was taken back');
  const owed = !!job._stopRequested;
  const signalled = await endsByPasses(w, red ? { max: 3 } : {});
  const out = { r, owed, told: told.filter((t) => /it still runs/.test(String(t || ''))), signalled };
  await w.end();
  return out;
}
/** 主开发 r15192 (2): THE VAULT DOOR's ANSWER OVER A STOP THAT WAS NOT MADE — the person's ✕ through the real door (its approval row made up), the
 *  machine's listing silent: not «stopped», and the reply says that the job still runs; over an approvals store that cannot be read the door's own
 *  words say the same; once the machine lists its processes the ✕ says «the job was stopped». `Door`: the module (a red's: the words fixed).
 *  `tag`: five hex digits (the door takes a job's id by its shape) */
async function doorSaysScene(Door, tag) {
  const w = await fbWorld(REAL, tag, { extra: { doorRetryMs: 1 } }), job = w.job(0), ROW = 'secrets:made-up-key#secret';
  let mute = true, torn = false; w.jm.d.hubListing = (rows) => (mute ? null : rows);
  const d = Door.create({ vault: { state: () => 'unlocked', secretNames: () => [], secretGet: () => ({ ok: false }), noteUse() { }, blocked: () => false, onUnlock() { }, audit() { } }, grants: () => ({ rowsFor: (dr, id) => (id !== ROW ? [] : [{ door: dr, resource: id, to: torn ? null : [{ kind: 'conversation', id: 'made-up', jobs: [job.id] }], except: [] }]), set: () => ({ ok: true }), onChange() { } }), log: () => { } });
  d.bindJobs(w.jm);
  await w.jm.pressReady(job);   // its record answered: the ✕ meets the LISTING's road
  const a = await d.revoke(ROW, job.id, { by: 'user' });
  torn = true;
  const b = await d.revoke(ROW, job.id, { by: 'user' });
  mute = false;
  let c = null, presses = 0; do { c = await d.revoke(ROW, job.id, { by: 'user' }); presses++; } while (c.stopped !== true && presses < 5 && (await sleep(20), true));   // a loaded machine's own listing may not answer
  const out = { a, b, c, presses, ended: c.stopped === true && await ended(w.ws[0].w, 30000) };
  await w.end();
  return out;
}
/** 主开发 r15192 (2): A SCHEDULE's VALUE TAKEN BACK WHILE ITS LIVE RUN's DOOR READS NOTHING (no process of the schedule's own): the run's stop is OWED,
 *  the schedule fires no more, its owner told once that it still runs, and the engine says so when asked (vaultStillRuns); the listing answers: the
 *  run is stopped */
async function scheduleScene(JM, tag, red = false) {
  const w = await fbWorld(JM, tag, { extra: { doorRetryMs: 1 } }), kid = w.job(0), id = `jb-fb${tag}c`;
  Object.assign(kid, { kind: 'task', desiredUp: false, cronParent: id }); delete kid.restart;
  w.jm.jobs.set(id, { id, kind: 'cron', name: 'fb ' + id, state: 'scheduled', desiredUp: true, owner: {}, access: { view: 'all', control: 'all' }, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['sleep', '30'], cwd: w.dd } } }, nextFireAt: Date.now() + 3600e3, createdAt: Date.now() - 7200e3 });
  const told = []; const N0 = w.jm._notifyOwner.bind(w.jm); w.jm._notifyOwner = (j, ev) => { told.push(`${j.id === id ? 'schedule' : 'run'}: ${ev && ev.what}`); return N0(j, ev); };
  await w.jm.pressReady(kid);
  let n = 0; w.jm.d.hubListing = (rows) => (++n === 1 ? null : rows);
  const r = w.jm.vaultRevoked(id, 'stopped: its vault value was taken back');
  const out = { r, owed: !!kid._stopRequested, fires: w.jm.jobs.get(id).desiredUp !== false, runs: w.jm.vaultStillRuns(id), told: [...told] };   // told: up to here — the run's own end is told later
  out.signalled = await endsByPasses(w, red ? { max: 3 } : {});
  await w.end();
  return out;
}
// R3 / R4 / R6, the engine alone (no world): one engine a scene; the reads counted in process, nothing else running beside them
function doorEngine(JM, tag) { const dd = path.join(D, 'door-' + tag); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]'); const e = fbEngine(JM, dd, { doorRetryMs: 60000 }); e.jm.init(); return e; }
const readsOf = async (fn) => { let n = 0; const R0 = PI.readOnce; PI.readOnce = (...x) => { n++; return R0(...x); }; try { const v = await fn(); return [v, n]; } finally { PI.readOnce = R0; } };
const turn = () => new Promise((r) => setImmediate(r));
const ST = { pid: 2, lstart: 'Thu Jan  1 00:00:00 2026', lform: 'u' };   // a recorded wrapper not on this hub's chain
async function pressScene(JM, tag) {
  const e = doorEngine(JM, tag); e.jm._doorUnreadAt = Date.now();   // the pace stands (a listing did not answer a moment ago)
  const [timer, nT] = await readsOf(() => e.jm._hubChainAct(ST));
  await turn();
  const [press, nP] = await readsOf(() => e.jm._hubChainAct(ST, { press: true }));
  await turn();
  e.jm._doorUnreadAt = Date.now();   // the pace stands again (the press's good read had ended it)
  const [held, nH] = await readsOf(() => { e.jm._actRead(ST); return e.jm._hubChainAct(ST); });   // R3 (a): this turn's own listing, held
  try { e.jm.shutdown(); } catch { }
  return { timer: timer.read, nT, press: press.read, nP, held: held.read, nH };
}
async function paceStartScene(JM, tag) {
  const e = doorEngine(JM, tag);
  const none = e.jm._hubChainAct({ pid: 2 });   // a stamp with no start text: no listing asked
  const paced = !!e.jm._doorUnreadAt;
  const bad = { pid: 2, lstart: 'not a start text', lform: 'u' };   // a stamp that cannot be judged on a GOOD listing
  let n = 0;
  for (let k = 0; k < 4; k++) { n += (await readsOf(() => e.jm._hubChainAct(bad)))[1]; await turn(); }
  try { e.jm.shutdown(); } catch { }
  return { noneRead: none.read, paced, reads: n };
}
function r6Of(PIx) {
  const L = 'Thu Jan  1 00:00:00 2026', rows = new Map([[process.pid, { ppid: 777777, pgid: 1, stat: 'S', lstart: L }], [777777, { ppid: 1, pgid: 777777, stat: 'S', lstart: L }]]);
  return PIx.hubChainListed(process.pid, { rows, stop: 777777, stopStart: 'Fri Jan  2 00:00:00 2026' });
}
T('§12 r13954 round 312\'s cures');
const [oS, oSR, rV, rVR] = await Promise.all([   // r13954: four worlds AT ONCE (each its own engine; no placed row)
  owedStopScene(REAL, 'owed-stop'), owedStopScene(FBJ([["'the stop', hm === 'unread'); if (hm !== 'unread') delete job._stopRequested; return false; }", "'the stop', hm === 'unread'); delete job._stopRequested; return false; }   /* RED: 83fb55601's delete */", "r13954 R2 the delete"]], 'owed-stop-red'), 'owed-stop-red', true),
  revokeScene(REAL, 'revoke'), revokeScene(FBJ([["    if (s && s.code === 'hub-is-main' && s.unread) {", "    if (false) {   /* RED: 83fb55601's revoke (nothing owed, nothing told) */", "r13954 R5 the revoke"]], 'revoke-red'), 'revoke-red', true),
]);
const VDOOR_F = 'src/server/vault-job-door.js', VDOOR_SRC = fs.readFileSync(path.join(ROOT, VDOOR_F), 'utf8');
const VDOOR_FIXED = MJ.load(VDOOR_F, anchored(VDOOR_SRC, "    if (!a || typeof a.stopped !== 'boolean') return a;\n", "    if (a && typeof a.stopped === 'boolean') { const { say, ...rest } = a; return typeof say === 'function' ? { ...rest, error: say('the job was stopped') } : rest; }   /* RED: the words fixed, the fact unsaid */\n    if (!a || typeof a.stopped !== 'boolean') return a;\n", 'r15192 (2) the words follow the fact'), 'door-words-fixed');
const [dS, dSR, sC, sCR] = await Promise.all([   // 主开发 r15192 (2): four worlds at once, as above
  doorSaysScene(require(path.join(ROOT, VDOOR_F)), 'd0a51'), doorSaysScene(VDOOR_FIXED, 'd0a52'),
  scheduleScene(REAL, 'sched'), scheduleScene(FBJ([["    const s = of(unread) || of((a) => !!a && a.waits === 'record') || of((a) => !!a && a.waits === 'signal') || acts[acts.length - 1][1];", "    const s = acts[acts.length - 1][1];   /* RED: the schedule's own stop alone */", 'r15192 (2) a schedule\'s live run']], 'sched-red'), 'sched-red', true),
]);
const pR = await pressScene(REAL, 'press'), pRR = await pressScene(FBJ([["    if (!heldRows && !press && this._doorUnreadAt && now() - this._doorUnreadAt < pace) return unread('hub');", "    if (this._doorUnreadAt && now() - this._doorUnreadAt < pace) return unread('hub');   /* RED: 83fb55601's pace binds every door */", "r13954 R3 the press paced"]], 'press-red'), 'press-red');   // one after another: each counts its own reads
const qS = await paceStartScene(REAL, 'pace-start'), qSR = await paceStartScene(FBJ([["    if (a && !rows) this._doorUnreadAt = now();", "    if (!c.read && !rows) this._doorUnreadAt = now();   /* RED: 83fb55601's start of the pace */", "r13954 R4 no listing asked"]], 'pace-start-red'), 'pace-start-red'), qMR = await paceStartScene(FBJ([["      if (!c.read) m.set(key, now()); else m.delete(key);", "      m.delete(key);   /* RED: no mark — a listing every tick */", "r13954 R4 the stamp mark"]], 'stamp-mark-red'), 'stamp-mark-red');
const PSRC12 = fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8');
const sixR = r6Of(PI), sixRR = r6Of(MJ.load('src/proc-identity.js', anchored(PSRC12, "text(r.lstart) === text(stopStart) ? { read: true, reached: true, pgid: me.pgid } : { read: false, reached: false, pgid: null };", "{ read: true, reached: text(r.lstart) === text(stopStart), pgid: me.pgid };   /* RED: 83fb55601's «read, not reached» */", 'r13954 R6'), 'r6-red'));
console.log('§8 r12854 F-D — R2, R4, R5, R6, N5 and r12858 (3)');
ok(!eO.ended && eO.prevStampThere && !eO.ownStamp, 'r12858 (3) THE RUN\'s OWN FOLDER: a new run of this life with no stamp yet, the previous run\'s stamp still in ITS folder, a listing without that number — the new run is KEPT (its stamp is read from its own folder only)', eO);
ok(!!eW.exit && eW.exit.refused === 'vault_shape' && eW.pidAsks === 0 && eW.asks === 0, 'F-D R2 THE REFUSAL ROAD asks no own start: refused (vault_shape), no listing asked while the frame\'s descriptor was open', { exit: eW.exit, pidAsks: eW.pidAsks });
ok(!!eWR.exit && eWR.exit.refused === 'vault_shape' && eWR.pidAsks >= 1, 'RED (today\'s order, in a copy): the refused wrapper asked the listing at its load — the law above bites', { exit: eWR.exit, pidAsks: eWR.pidAsks });
ok(!eM.ended, 'F-D R4 A RUN OF THIS LIFE whose stamp\'s wall clock reads a minute older than the ask, its spawn newer on the hub\'s monotonic clock: KEPT', eM);
ok(eMR.ended, 'RED (today\'s wall-clock compare, in a copy): that live run is FINALIZED by a clock step — the law above bites', eMR);
ok(eP.spawns === 3 && eP.reads === 0, 'F-D R5 THE BOOT\'s REPLAY of three services whose last runs ended with an exit code asks NO read of them (nobody pressed)', eP);
ok(ePR.spawns === 3 && ePR.reads === 3, 'RED (today\'s, in a copy): one synchronous read a replayed service — the law above bites', ePR);
ok(eF.setAside && eF.first && eF.stopped && eF.adoptions <= 1, 'F-D R6 the boot\'s set-aside before its first listing says «not judged YET» (its first look still out); N5: a Stop before the lift SIGNALS the run; the lift run twice adopts at most once', eF);
ok(eFR.setAside && !eFR.first, 'RED (the tip\'s one sentence, in a copy): «the list did not answer» said where no list was asked yet — the law above bites', eFR);

console.log('§12 主开发 r13954 — round 312\'s cures (R2 to R6)');
ok(oS.kept && oS.signalled, '主开发 r13954 R2 A STOP ACCEPTED BEFORE ITS STAMP (its pending mark, placed) over a listing that did not answer once: the mark is KEPT, and at the next paced pass the stop is signalled', oS);
ok(!oSR.signalled, 'RED (83fb55601\'s delete, in a copy): one silent listing throws the stop away — the job runs on after a Stop the person was told is happening', oSR);
ok(rV.r === false && rV.owed && rV.told.length === 1 && /it still runs: this machine did not list its processes; it is stopped when it does/.test(rV.told[0] || '') && rV.signalled, '主开发 r13954 R5 A VAULT VALUE TAKEN BACK over a listing that did not answer: the stop stays OWED, the owner told ONCE that the job still runs — and when the machine lists its processes it is stopped', rV);
ok(!rVR.owed && rVR.told.length === 0 && !rVR.signalled, 'RED (83fb55601\'s revoke, in a copy): nothing owed, nobody told — the job keeps a value its owner took back', rVR);
const RUNS_ON = /the job still runs: it was not stopped; nothing was written$/, STOPPED = /the job was stopped; nothing was written$/;
ok(dS.a.ok === true && dS.a.stopped === false && dS.a.running === true && dS.b.code === 'store_unreadable' && dS.b.stopped === false && dS.b.running === true && RUNS_ON.test(dS.b.error || '') && dS.c.stopped === true && !dS.c.running && STOPPED.test(dS.c.error || '') && dS.ended, '主开发 r15192 (2) THE VAULT DOOR\'s ANSWER over a stop that was not made: not «stopped», the job still runs, and its own words (the approvals unreadable) say so; when the machine lists its processes: «the job was stopped», and it ended', dS);
ok(!dSR.a.running && dSR.b.stopped === false && STOPPED.test(dSR.b.error || ''), 'RED (the door\'s words fixed, in a copy): «the job was stopped» beside a stop that was not made, and nothing says that the job still runs — the law above bites', { a: dSR.a, b: dSR.b });
ok(sC.r === false && sC.owed && !sC.fires && sC.runs === true && sC.told.length === 1 && /^schedule: it still runs: this machine did not list its processes; it is stopped when it does — its vault value was taken back$/.test(sC.told[0]) && sC.signalled, '主开发 r15192 (2) A SCHEDULE\'s VALUE TAKEN BACK while its live run\'s door reads nothing: the run\'s stop stays OWED, the schedule fires no more, its owner told ONCE that it still runs — and the run is stopped when the machine lists its processes', sC);
ok(!sCR.owed && sCR.told.length === 1 && /^schedule: stopped: /.test(sCR.told[0]) && !sCR.signalled, 'RED (the schedule\'s own stop alone, in a copy): «stopped», nothing owed — its live run goes on with a value its owner took back', sCR);
ok(pR.timer === false && pR.nT === 0 && pR.nP === 1 && pR.press === true && pR.held === true && pR.nH === 1, '主开发 r13954 R3 WHILE THE PACE STANDS: a timer\'s door answers «not read» with no read; a person\'s press takes its ONE read through it; a door that finds this turn\'s listing held uses it (no second read)', pR);
ok(pRR.nP === 0 && pRR.press === false, 'RED (83fb55601\'s pace over every door, in a copy): the person\'s press is answered «not read» with nothing listed at that press', pRR);
ok(qS.noneRead === false && !qS.paced && qS.reads === 1, '主开发 r13954 R4 A STAMP WITH NO START TEXT asks no listing and starts NO pace (it silences no other door); a stamp that cannot be judged on a GOOD listing is marked: one listing, then none for the pace (four turns)', qS);
ok(qSR.paced, 'RED (83fb55601\'s start of the pace, in a copy): a stamp with no start text starts the pace for every door — the law above bites', qSR);
ok(qMR.reads === 4, `RED (no mark, in a copy): the unjudged stamp costs a listing every turn (${qMR.reads})`, qMR);
ok(sixR.read === false, '主开发 r13954 R6 THE WRAPPER\'s NUMBER ON THE HUB\'s CHAIN WITH ANOTHER START TEXT is «not read» — never «read, not reached»', sixR);
ok(sixRR.read === true && sixRR.reached === false, 'RED (83fb55601\'s form, in a copy): the same answers «read, not reached» — a door would take it for «not the hub»', sixRR);
for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'B-8e39 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
endHeld();
PI.setProcRoot(null);
T('end'); console.log('§T where the seconds go (ms, each section\'s own): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
