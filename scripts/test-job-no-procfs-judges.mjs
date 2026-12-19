#!/usr/bin/env node
// test-job-no-procfs-judges — row B-8e39's short round, F-D (主开发 r12854 / r12858): the wrapper's refusal road, the monotonic order, no
// read over a proven end, the words by case, the run's own folder. Section 8's second part (the first: test-job-no-procfs-round).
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

for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'B-8e39 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
endHeld();
PI.setProcRoot(null);
T('end'); console.log('§T where the seconds go (ms, each section\'s own): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
