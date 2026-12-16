#!/usr/bin/env node
// test-job-no-procfs-roads — F-D's round, F-F (主开发 r12907): the «stamped» road's monotonic stamp and the closed table of roads,
// the late look kept, a listing child that never ends, a slot while a tick waits, the boot's unconfirmed run. Section 9 (its act reads,
// K4 and K5: test-job-no-procfs-acts).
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
const D = scratch('test-job-no-procfs-roads'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const NOWHERE = path.join(D, 'no-proc');   // never made: a process root that holds nothing (a machine with no /proc)
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const MJ = mutantCopies('test-job-no-procfs-roads', ROOT);
const CALLER = { conversationId: 'conv-np', sessionId: 'sess-np', sessionCreatedAt: 1, groups: new Set() };
const OWNER = { conversation: { backend: 'claude', id: 'conv-np' }, sessionId: 'sess-np', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] };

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
const PROBE_MS = 1000;   // the probe's bound, handed to the engine (identityProbeMs): the listing hangs past it in §3
const copyOf = (anchor, to, why, tag) => MJ.load('src/jobs.js', anchored(JSRC, anchor, to, why), tag).JobManager;
const WAKE = "        this._identityRead();\n";
const VWORDS = "const waitWordsOf = (why) => (why === 'identity' ? IDENTITY_WAIT_WORDS : why === 'storage' ? STORAGE_WAIT_WORDS : VJ.waitWords(why));";
const GATE = "    if (this._identityGate(job, trigger) === false) return;\n";
const BOOTWAIT = "    else if (job.state === 'waiting') { if (this._waitLive(job)) this._startAfter(job, 'boot',";
const SYNC = "      this._idProbe = PI.startReadable({ probeMs: this.d.identityProbeMs })";
const TIPSTAMP = anchored(NOPROC, "  if (code !== 'ENOENT' || fs.existsSync(`${PROC}/self`)) return { starttime: 0 };", "  return { starttime: 0 };   /* RED: the tip's stamp */", 'the tip\'s stamp');
// r12875 (a): WHERE THE SECONDS GO — each section's own milliseconds, printed in the suite's output (the quiet reading's list)
const SEC = []; let secAt = Date.now(), secName = 'setup';
const T = (name) => { const t = Date.now(); SEC.push([secName, t - secAt]); secAt = t; secName = name; };
const U1_FORM = (s) => !!s && s.starttime === null && s.lform === 'u' && typeof s.lstart === 'string' && /^[A-Z][a-z]{2} [A-Z][a-z]{2} +\d+ \d\d:\d\d:\d\d \d{4}$/.test(s.lstart) && s.bootId === '';
const REFUSED = /\[job-wrapper\] refused: this machine did not tell when this job's wrapper started/;
// ════════ §7 主开发 r12779 F-B (M-B, r12790): NO PASS OF THE HUB STARTS A SYNCHRONOUS CHILD A RECORD ════════
T('§7 phase D (the two chains)');
// PHASE D — alone, one scene after another (the whole listing's placed behaviour is the table's one `__A`); the hub's own row stands
setRow(process.pid, {});
const asksA = () => { try { return Number(fs.readFileSync(path.join(SB, 'asks.A'), 'utf8')) || 0; } catch { return 0; } };
const FBJ = (edits, tag) => MJ.load('src/jobs.js', edits.reduce((t, [a, b, why]) => anchored(t, a, b, why), JSRC), tag).JobManager;
const LIVEOF_HEAD = "    if (!stamp || !stamp.lstart || !this._listingRoad()) return this._verifyAlive(stamp);\n";
const ACTREAD_HEAD = "    if (!stamp || !stamp.pid || !stamp.lstart || !this._listingRoad()) return undefined;\n";
const NOACTREAD = [ACTREAD_HEAD, "    return undefined;   /* RED: the tip's act — its judge and its signal each read */\n", 'the tip\'s act reads'];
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
const HANGA = path.join(D, 'listing-a-hangs'), HOLDA = path.join(D, 'listing-a-held');
const HANG_LISTING_MS = 800;   // B6: the hanging listing's bound, handed to the engine (listingMs) — the loop must turn well inside it
const OTHER = 'yesterday at noon';   // t2: a start text of another shape

// B6 (a) A SWEEP OVER A LISTING THAT HANGS: the loop turns (a 100 ms timer fires well inside the listing's bound), no run is
// finalized, none started again; said once. RED: the tip's synchronous judge (a `ps -p` a run, on the loop: it hangs too)
async function hangScene(JM, tag, red) {
  const w = await fbWorld(JM, tag, { extra: { listingMs: HANG_LISTING_MS } });
  await sleep(STAMP_OLD);
  fs.writeFileSync(HANGA, ''); setA({ hangWhile: HANGA });
  if (red) setRow(w.ws[0].w.pid, { hangWhile: HANGA });   // the tip asks this number itself: the same hang, on the loop
  const t0 = Date.now(); let turnAt = 0; const tm = setTimeout(() => { turnAt = Date.now() - t0; }, 100);
  await w.jm._sweep().catch(() => { });
  const passMs = Date.now() - t0;
  clearTimeout(tm); fs.rmSync(HANGA, { force: true }); setA(null); setRow(w.ws[0].w.pid, {});
  const out = { turnAt, passMs, ended: !!w.run(0).endedAt, spawns: w.spawns(), said: w.logs.some((l) => KEPT.test(l)) };
  await w.end();
  return out;
}
// B6 (b) THE LISTING ANSWERS LATE: the runs are judged then — the live one kept, the one whose wrapper ended finalized
async function lateScene(JM, tag) {
  const w = await fbWorld(JM, tag, { n: 2, extra: { listingMs: 4000 } });
  endChild(w.ws[1].w, 'SIGKILL', { group: true }); await ended(w.ws[1].w, 3000);   // the second run's wrapper ended, by its handle
  await sleep(STAMP_OLD);
  fs.writeFileSync(HOLDA, ''); setA({ holdWhile: HOLDA });
  const p = w.jm._sweep();
  await sleep(400);
  const mid = { b: !!w.run(0).endedAt, c: !!w.run(1).endedAt };
  fs.rmSync(HOLDA, { force: true });
  await p.catch(() => { });
  setA(null);
  const out = { mid, b: !!w.run(0).endedAt, c: !!w.run(1).endedAt };
  await w.end();
  return out;
}
// C1 «GONE» ONLY ON A WHOLE ANSWER WITH ITS POSITIVE CONTROL: three runs — [0] alive, [1] its wrapper ended, [2] alive; a listing cut
// short (one row, then cut by its bound) and one that lacks the hub's own row (and [0]'s) finalize NOTHING. RED: the control cut — the
// answer lacking [0] ends a LIVE run
async function c1Scene(JM, tag, A) {
  const w = await fbWorld(JM, tag, { n: 3, extra: { listingMs: 600 } });
  endChild(w.ws[1].w, 'SIGKILL', { group: true }); await ended(w.ws[1].w, 3000);
  await sleep(STAMP_OLD);
  setA(typeof A === 'function' ? A(w) : A);
  await w.jm._sweep().catch(() => { });
  setA(null);
  const out = { a: !!w.run(0).endedAt, b: !!w.run(1).endedAt, c: !!w.run(2).endedAt, said: w.logs.some((l) => KEPT.test(l)) };
  await w.end();
  return out;
}
// C2 A LISTING JUDGES ONLY WHAT WAS RECORDED BEFORE ITS ASK: a run whose wrapper STAMPS while a held listing flies (not in its picture)
// is KEPT for that pass. RED: C2's age test cut — that run finalized
async function c2Scene(JM, tag) {
  const w = await fbWorld(JM, tag, { extra: { listingMs: 4000 } });
  await sleep(STAMP_OLD);
  const a0 = asksA(); let own = 0; const pl0 = w.jm._passListing.bind(w.jm); w.jm._passListing = () => { own++; return pl0(); };
  fs.writeFileSync(HOLDA, ''); setA({ holdWhile: HOLDA });
  const p = w.jm._sweep();
  await until(() => own >= 1 && asksA() > a0, 2000);   // the picture taken by ITS OWN engine's ask (this scene runs alone: no other engine asks)
  const formed = own === 1 && asksA() - a0 === 1;   // r12875: the one fact that forms it — exactly one picture, its own engine's
  const T1 = Date.now() - 100, idD = `jb-fb${tag}d`, ctlD = path.join(w.dd, 'job-logs', idD, String(T1));
  const wd = await wrapperScene(`fb-${tag}-d`, NOPROC, {}, { argv: ['sleep', '30'], ctl: ctlD, waitEnd: false });
  w.jm.jobs.set(idD, fbRec(w.dd, idD, T1, ctlD));
  fs.rmSync(HOLDA, { force: true });
  await p.catch(() => { });
  setA(null);
  const D0 = w.jm.jobs.get(idD), out = { formed, stamped: !!wd.stamp, d: !!D0.runs[0].endedAt, first: !!w.run(0).endedAt, said: w.logs.some((l) => l.includes(idD) && /could not be judged yet: it started after the last picture/.test(l)) };   // r12854 R6: «not judged YET», the run newer than the picture
  try { w.jm.shutdown(); } catch { }
  if (wd.w.exitCode == null && wd.w.signalCode == null) { endChild(wd.w, 'SIGKILL', { group: true }); await ended(wd.w, 3000); }
  await w.end();
  return out;
}
// B3 AN ACT's ONE READ: two acts on a live run in two loop turns (signal 0 — an existence ask: nothing is delivered), each ONE `ps -p`
// shared by its judge and its signal. RED: the tip's act (the judge and the signal each read)
async function actScene(JM, tag) {
  const w = await fbWorld(JM, tag);
  const pid = w.ws[0].w.pid, a0 = asksOf(pid);
  const ok1 = w.jm._signalWrapper(w.job(0), 0);
  await new Promise((r) => setImmediate(r));
  await new Promise((r) => setImmediate(r));
  const ok2 = w.jm._signalWrapper(w.job(0), 0);
  const out = { ok1, ok2, reads: asksOf(pid) - a0 };
  await w.end();
  return out;
}
// t3 A PROBE THAT FAILED IS ASKED AGAIN — no press: its three asks hang past its bound (a failure), the job WAITS (said: it checks again
// by itself), the sweep's pass asks it again after the retry's bound, it answers, the job starts. RED: the tip's — the failure kept for
// the engine's life (the job refused, never started)
async function retryScene(JM, tag) {
  setRow(process.pid, { hang: 3 });
  const dd = path.join(D, 'retry-' + tag); fs.mkdirSync(dd, { recursive: true });
  const e = fbEngine(JM, dd, { identityProbeMs: 200, identityRetryMs: 500 }, { probed: false });
  const out = {};
  try {
    e.jm.init();
    const r = e.jm.create({ kind: 'task', name: 'retry ' + tag, cmd: { argv: ['true'], cwd: dd }, owner: OWNER }, CALLER);
    const job = r && r.job ? e.jm.jobs.get(r.job.id) : null;
    out.failed = await until(() => !!e.jm._idFailedAt || !!e.jm._idAnswer, 4000);
    out.mid = job ? { state: job.state, waitFor: job.waitFor || null, words: e.jm.snapshot(job, { author: true }).waitWords || '', kept: !!e.jm._idAnswer } : null;
    for (let i = 0; i < 40 && !(job && (e.spawns() > 0 || job.state === 'failed')); i++) { await sleep(150); try { await e.jm._sweep(); } catch { } }
    out.after = job ? { state: job.state, runs: job.runs.length, spawns: e.spawns() } : null;
  } finally { try { e.jm.shutdown(); } catch { } setRow(process.pid, {}); }
  return out;
}
// t4 THE WRAPPER's OWN REFUSAL SAID BY NAME: a wrapper that read no start of its own three times exits refused no_identity; the hub's
// sweep finalizes its run with those words (never an ordinary failed exit). RED: the hub's read of it cut
async function t4Scene(JM, tag) {
  const dd = path.join(D, 't4-' + tag); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]');
  const T0 = Date.now() - 500, id = `jb-fbt4${tag}`, ctl = path.join(dd, 'job-logs', id, String(T0));
  const ww = await wrapperScene(`t4-${tag}`, NOPROC, { fail: 3 }, { ctl });
  const e = fbEngine(JM, dd, { listingMs: 1000 });
  const out = { refused: ww.exit && ww.exit.refused };
  try {
    e.jm.init();
    e.jm.jobs.set(id, fbRec(dd, id, T0, ctl, 'task'));
    await e.jm._sweep().catch(() => { });
    const run = e.jm.jobs.get(id).runs[0];
    out.ended = !!run.endedAt; out.words = run.startFailed || '';
  } finally { try { e.jm.shutdown(); } catch { } }
  return out;
}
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

// (section 8's helpers) ════════ §8 主开发 r12854 F-D (R1–R6, N1, N5): THE SHORT ROUND's SMALL REQUIRED THINGS ════════
const IGNORE_LISTING_MS = 400;   // R3: the listing bound handed to the engine (listingMs) in the scene whose child ignores its first signal
const H1 = path.join(D, 'act-read-hangs'), HOLDE = path.join(D, 'listing-e-held'), HANGE = path.join(D, 'listing-e-hangs');
const cronRec = (dd, id) => ({ id, kind: 'cron', name: 'fd cron ' + id, state: 'scheduled', desiredUp: true, owner: {}, access: { view: 'all', control: 'all' }, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['/bin/true'], cwd: dd } } }, nextFireAt: Date.now() - 1000, createdAt: Date.now() - 7200e3 });
// r12879 (b): A READ THAT GAVE NOTHING, AT ONCE — the act's one read (psOf: a synchronous `ps -p` looked up on PATH, read by name at
// the call) asked while PATH names only a folder that does not exist: it cannot start (spawnSync's error), so it answers nothing — the
// same branch as a read cut at its bound (ran: false), without waiting out the bound. The call is synchronous; PATH is put back after it
const noReadRm = (fn) => { const P = process.env.PATH; process.env.PATH = NOWHERE; try { return fn(); } finally { process.env.PATH = P; } };
// R1: a removal over an act read that does not answer (its one read cannot start: noReadRm — no answer) is REFUSED, the record kept. RED: today's line (null read as «not alive»: the record deleted)
async function rmScene(JM, tag, opts = {}) {
  const w = await fbWorld(JM, tag), pid = w.ws[0].w.pid;
  const r = noReadRm(() => w.jm.rm(w.job(0), opts)) || {};   // r12879 (b): its one read cannot start (no answer) — the same «not known» as a read past its bound, without its 3 s
  const out = { error: r.error || '', code: r.code || null, stopped: r.stopped === true, kept: w.jm.jobs.has(w.ids[0]), stopAsked: !!w.job(0) && !!w.job(0)._stopRequested };
  await w.end();
  return out;
}
// r12858 (1): NEVER TWO CHILDREN — a listing child that has not ENDED (its pass settled at its bound) holds the next passes: they ask nothing
// and read unknown at once; once it ends, the next pass asks one. RED: today's second ask. (The listing itself stands in: a promise that
// settles only when the scene says so — the system's own child that cannot be ended at once)
async function childScene(JM, tag) {
  const dd = path.join(D, 'fd-child-' + tag); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]');
  const e = fbEngine(JM, dd, { listingMs: 300 });
  const L0 = PI.processListing; let asks = 0, endIt = null;
  PI.processListing = () => { asks++; return asks === 1 ? new Promise((r) => { endIt = () => r(null); }) : Promise.resolve(null); };
  const out = {};
  // the scene holds its OWN loop open: nothing else need hold it while the pass waits on the engine's settle timer (the product unrefs it,
  // so a hub can exit) — what did before was another scene's live child (a stray sweep's listing, a held wrapper). Else: code 13, unsettled
  const keep = setInterval(() => { }, 60000);
  try {
    e.jm.init();
    const a = await e.jm._passListing();   // settles by itself at its bound + the margin (unknown); its child has not ended
    const b = await e.jm._passListing(), c = await e.jm._passListing();
    out.first = !a.rows; out.during = { asks, b: !b.rows, c: !c.rows };
    if (endIt) endIt(); await sleep(50);
    await e.jm._passListing();
    out.after = asks;
  } finally { PI.processListing = L0; clearInterval(keep); if (endIt) endIt(); try { e.jm.shutdown(); } catch { } }
  return out;
}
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
// R3 (a): a listing child that IGNORES its first signal: the pass's promise settles by itself, the next pass asks a FRESH listing. RED: today's (SIGTERM, no settle: the promise waits for the child)
async function ignoreScene(JM, tag) {
  const w = await fbWorld(JM, tag, { extra: { listingMs: IGNORE_LISTING_MS } });
  fs.writeFileSync(HANGE, ''); setA({ hangWhile: HANGE, ignoreTerm: true });
  const a0 = asksA(), t0 = Date.now();
  const p = w.jm._passListing();
  const settled = await Promise.race([p.then(() => true), sleep(IGNORE_LISTING_MS * 3).then(() => false)]);
  const settledIn = Date.now() - t0, outAfter = !!w.jm._listingOut;
  setA(null); fs.rmSync(HANGE, { force: true });
  const p2 = settled ? w.jm._passListing() : null; const fresh = !!p2 && !!w.jm._listingOut;   // a REAL ask of its own engine sets _listingOut (the child's mark would answer without one)
  if (p2) await p2.catch(() => { });
  const out = { settled, settledIn, outAfter, fresh, asks: asksA() - a0 };
  await w.end();
  return out;
}
// R3 (b): THREE TICKS during one slow listing — ONE waits (the others do nothing); and a tick resumed after its schedule was HELD fires nothing. REDs: today's (every tick waits; the hold not read again)
async function ticksScene(JM, tag, { hold = false } = {}) {
  const dd = path.join(D, 'fd-ticks-' + tag); fs.mkdirSync(dd, { recursive: true });
  fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify([cronRec(dd, `jb-fdtick${tag}`)]));
  const e = fbEngine(JM, dd, { listingMs: 4000 });
  let waiters = 0; const pl0 = e.jm._passListing.bind(e.jm); e.jm._passListing = () => { waiters++; return pl0(); };
  const out = {};
  try {
    e.jm.init();
    fs.writeFileSync(HOLDE, ''); setA({ holdWhile: HOLDE });
    const ticks = hold ? [e.jm._cronTick()] : [e.jm._cronTick(), e.jm._cronTick(), e.jm._cronTick()];
    await sleep(200);
    if (hold) { e.jm._cronHeld = 'placed'; e.jm._onDisk = () => ({ ok: false, why: 'placed' }); }   // PLACED: the schedule held while the tick waits
    fs.rmSync(HOLDE, { force: true });
    await Promise.all(ticks.map((t) => t.catch(() => { })));
    setA(null);
    await sleep(300);
    out.waiters = waiters; out.spawns = e.spawns();
  } finally { try { e.jm.shutdown(); } catch { } setA(null); fs.rmSync(HOLDE, { force: true }); }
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
  const e = fbEngine(JM, dd);
  try { e.jm.init(); await until(() => e.spawns() >= 3, 5000); await sleep(200); } finally { try { e.jm.shutdown(); } catch { } }
  return { spawns: e.spawns(), reads: ws.reduce((n, x, i) => n + asksOf(x.w.pid) - before[i], 0) };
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
T('§9 phase F (F-F)');
// ════════ §9 主开发 r12907 F-F: THE ROUND's MUST (the «stamped» road's monotonic stamp, and ONE invariant over every road) · K1–K5 ════════
setRow(process.pid, {});
// THE CLOSED TABLE: every line of src/jobs.js that writes a state the sweep judges, by its method and its road — a fifth road is red by name
const ROADS = { _spawn: 'the start: inside its answer\'s bound (ask «asked»)', _spawnRun: 'the direct spawn: _spawnMono', _startAnswered: 'the starter\'s «started» and the «stamped» road: _spawnMono', _sweepPass: 'the stamp seen while the answer is pending (inside its bound); a person\'s answer toggled back', clearJobs: 'a toggle of a run already judged', ask: 'a toggle', withdrawAsk: 'a toggle', answerPanel: 'a toggle' };
// F-G (r12979): THE TABLE's COUNT, BY ITS WORDS — per method (the last method head above the line), a count of the lines matching `re`
const byMethod = (text, re) => { const out = {}; let fn = ''; for (const line of text.split('\n')) { const m = /^  (?:async )?([_a-zA-Z][_a-zA-Z0-9]*)\(.*\) *\{/.exec(line); if (m) fn = m[1]; const n = (line.match(re) || []).length; if (n) out[fn] = (out[fn] || 0) + n; } return out; };
// it counts ASSIGNMENTS of a judged state (`state = 'up' | 'starting' | 'awaiting-user'`)
const tableOf = (text) => byMethod(text, /state = '(?:up|starting|awaiting-user)'/g);
const statesAt = tableOf(JSRC);
const WANT_STATES = { clearJobs: 1, _spawn: 1, _spawnRun: 1, _startAnswered: 2, _sweepPass: 2, ask: 1, withdrawAsk: 1, answerPanel: 1 };
// …and it does NOT count the one LITERAL write of a judged state: the schedule fire's child record (_fireCron: `state: 'starting'` in its
// object, with no run — _spawn follows in the same tick, and a record with no run is never judged). Named and pinned apart: a second
// literal write is red by name too
const literalsOf = (text) => byMethod(text, /state: '(?:up|starting|awaiting-user)'/g);
const WANT_LITERALS = { _fireCron: 1 };
// THE JUDGES (r12979: EVERY JUDGE OF A RUN OF THIS LIFE HAS ITS MONOTONIC STAMP — the sweep's AND the late look's): every caller of _liveOf,
// by method, beside the roads — a new judge is red by name
const judgesOf = (text) => byMethod(text, /this\._liveOf\(/g);
const JUDGES = { _sweepPass: 'the sweep (2): a run of this life went by a road of the table above — its mark, or inside its answer\'s bound', _lateSweep: 'the late look of a failed start: the judge\'s own mark at its first stamp read (F-G)', _bootAdoptOne: 'the boot: every run read from disk (none of this life) — the stamp\'s wall clock', _adoptAndReplay: 'the boot (its procfs road: no listing)', _fireCron: 'the schedule\'s child, judged only in a live state (up, starting, awaiting-user): a failed start leaves it failed — never judged, the slot fires', _gc: 'the collector: only a task done or interrupted — a failed start\'s record is never its candidate', archiveSweep: 'a terminal record its clock released: a run of this life with no mark gets the judge\'s own at this read (F-G) — the next pass archives it' };
const WANT_JUDGES = { _sweepPass: 2, _lateSweep: 1, _bootAdoptOne: 1, _adoptAndReplay: 1, _fireCron: 1, _gc: 1, archiveSweep: 1 };
const sameCounts = (a, b) => Object.keys(a).length === Object.keys(b).length && Object.keys(b).every((k) => a[k] === b[k]);
const tableHolds = (text) => { const t = tableOf(text); return sameCounts(t, WANT_STATES) && Object.keys(t).every((k) => k in ROADS) && sameCounts(literalsOf(text), WANT_LITERALS) && sameCounts(judgesOf(text), WANT_JUDGES) && Object.keys(judgesOf(text)).every((k) => k in JUDGES); };
// THE TABLE's RED (r12979): a state written in a NEW method (a planted copy of the text) — the table names the method it does not know
const PLANTED_ROAD = JSRC + "\n  zzPlantedRoad(job) {\n    job.state = 'up';\n  }\n";
// THE «STAMPED» ROAD: the starter answers nothing, the run's stamp is alive — then its wrapper ends with its exit record and a listing
// without its number FINALIZES the run. RED: the tip (no monotonic stamp on that road: unknown for the hub's life)
async function stampedScene(JM, tag) {
  const dd = path.join(D, 'ff-stamped-' + tag); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]');
  const T0 = Date.now() - 500, id = `jb-ffst${tag}`, ctl = path.join(dd, 'job-logs', id, String(T0));
  const ww = await wrapperScene(`ff-st-${tag}`, NOPROC, {}, { argv: ['sh', '-c', 'sleep 1'], ctl, waitEnd: false });
  const e = fbEngine(JM, dd, { listingMs: 1500 });
  const out = {};
  try {
    e.jm.init();
    const rec = fbRec(dd, id, T0, ctl); rec.state = 'starting'; rec.runs[0] = { startedAt: T0, trigger: 'manual', ask: 'asked', log: path.join(ctl, 'current.log'), _waitsHere: true };
    e.jm.jobs.set(id, rec); const job = e.jm.jobs.get(id), run = job.runs[0];
    e.jm._startAnswered(job, run, path.join(ctl, `spec.${T0}.json`), 'manual', null);   // the starter's answer lost: the stamp proves the start
    out.road = run.ask; out.mono = Number.isFinite(run._spawnMono);
    out.pair = !!run._waitsHere && (out.mono || run.ask === 'asked');   // THE INVARIANT on this road
    await ended(ww.w, 5000); await sleep(STAMP_OLD);
    await e.jm._sweep().catch(() => { });
    out.ended = !!run.endedAt;
  } finally { try { e.jm.shutdown(); } catch { } }
  return out;
}
// K1: THE LATE LOOK STAYS while its answer is unknown (past its window). RED: F-D's drop
async function lookScene(JM, tag) {
  const w = await fbWorld(JM, tag, { extra: { listingMs: 500 } });
  w.jm._lateLook(w.job(0), w.run(0)); const l = [...w.jm._lateStarts.values()][0]; l.until = Date.now() - 1;
  fs.writeFileSync(HANGE, ''); setA({ hangWhile: HANGE });
  await w.jm._sweep().catch(() => { });
  fs.rmSync(HANGE, { force: true }); setA(null);
  const out = { kept: w.jm._lateStarts.size === 1 };
  await w.end();
  return out;
}
// K3 + the owed leg: A LISTING CHILD THAT NEVER ENDS — the passes ask no second child, ONE journal line by its code, the words true.
// RED: the earlier words («asks it again by itself every few seconds» while nothing is asked)
async function stuckScene(JM, tag) {
  const w = await fbWorld(JM, tag, { extra: { listingMs: 300 } });
  const L0 = PI.processListing; let asks = 0, endIt = null; const callers = new Set();
  PI.processListing = () => { asks++; callers.add(String(new Error().stack || '').split('\n').slice(2, 4).map((x) => x.trim()).join(' < ')); return new Promise((r) => { endIt = () => r(null); }); };
  const out = {};
  try {
    await w.jm._sweep().catch(() => { }); const afterFirst = asks;   // the first pass asks its child; it never ends
    for (let i = 0; i < 2; i++) { await sleep(50); await w.jm._sweep().catch(() => { }); }
    out.first = afterFirst; out.more = asks - afterFirst; out.child = !!w.jm._listingChild; out.callers = [...callers].slice(0, 4);
    out.lines = w.logs.filter((l) => l.includes('listing_stuck')).length;
    out.words = w.logs.some((l) => /has not ended its last look/.test(l));
  } finally { PI.processListing = L0; if (endIt) endIt(); await w.end(); }
  return out;
}
// THE OWED LEG: a schedule slot that becomes due WHILE a tick waits on a listing is not lost (pinned)
async function slotScene(JM, tag) {
  const dd = path.join(D, 'ff-slot-' + tag); fs.mkdirSync(dd, { recursive: true });
  const later = { ...cronRec(dd, `jb-ffslot${tag}b`), nextFireAt: Date.now() + 3600e3 };
  fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify([cronRec(dd, `jb-ffslot${tag}a`), later]));
  const e = fbEngine(JM, dd, { listingMs: 4000 }); const out = {};
  try {
    fs.writeFileSync(HOLDE, ''); setA({ holdWhile: HOLDE });   // held BEFORE the boot: the boot's own tick waits on the listing
    e.jm.init(); await sleep(200);
    e.jm.jobs.get(`jb-ffslot${tag}b`).nextFireAt = Date.now() - 1;   // a slot that arrives while the tick waits
    fs.rmSync(HOLDE, { force: true }); setA(null);
    await until(() => e.spawns() >= 2, 3000);
    out.spawns = e.spawns();
  } finally { try { e.jm.shutdown(); } catch { } setA(null); fs.rmSync(HOLDE, { force: true }); }
  return out;
}
// K2 + the owed leg: THE BOOT's UNCONFIRMED RUN MEETS R5 — its wrapper may still appear: the replay READS (one start, one child). RED: R5 counting it «not spawned»
async function unconfScene(JM, tag) {
  const dd = path.join(D, 'ff-unconf-' + tag); fs.mkdirSync(dd, { recursive: true });
  const T0 = Date.now() - 5000, id = `jb-ffun${tag}`, ctl = path.join(dd, 'job-logs', id, String(T0));
  const ww = await wrapperScene(`ff-un-${tag}`, NOPROC, {}, { argv: ['sleep', '30'], ctl, waitEnd: false });   // it DID appear: alive
  fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify([{ ...fbRec(dd, id, T0, ctl), state: 'down', desiredUp: true, runs: [{ startedAt: T0, trigger: 'manual', ask: 'asked', endedAt: T0 + 1000, notSpawned: true, unconfirmed: true, log: path.join(ctl, 'current.log') }] }]));
  const e = fbEngine(JM, dd); const out = {};
  try {
    e.jm.init();
    const before = asksOf(ww.w.pid);
    out.beside = e.jm._besideLive(e.jm.jobs.get(id), 'boot');   // R5's own road, as the boot's replay asks it (that replay's reap holds the start first on this machine)
    out.reads = asksOf(ww.w.pid) - before;
  } finally { try { e.jm.shutdown(); } catch { } }
  if (ww.w.exitCode == null && ww.w.signalCode == null) { endChild(ww.w, 'SIGKILL', { group: true }); await ended(ww.w, 3000); }
  return out;
}
// F-G (主开发 r12979) THE MUST: THE LATE LOOK's MONOTONIC STAMP — a failed start (its answer lost: ask 'unknown', no mark), then a wrapper
// that stamps and ends, then passes past the old window: the look is GONE and no listing is asked with no run to judge. RED: cc272b808
// (the look stays for the hub's life, a listing asked at every pass)
async function lateMonoScene(JM, tag) {
  const dd = path.join(D, 'fg-late-' + tag); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]');
  const T0 = Date.now() - 500, id = `jb-fglate${tag}`, ctl = path.join(dd, 'job-logs', id, String(T0));
  const e = fbEngine(JM, dd, { listingMs: 1500 }); const out = {};
  try {
    e.jm.init();
    const rec = fbRec(dd, id, T0, ctl); rec.state = 'starting'; rec.runs[0] = { startedAt: T0, trigger: 'manual', ask: 'asked', log: path.join(ctl, 'current.log'), _waitsHere: true };
    e.jm.jobs.set(id, rec); const job = e.jm.jobs.get(id), run = job.runs[0];
    e.jm._startAnswered(job, run, path.join(ctl, `spec.${T0}.json`), 'manual', { unknown: true, why: 'a planted lost answer' });   // the failure branch: ask 'unknown', a failed start, its late look — no mark
    out.failed = run.ask === 'unknown' && !!run.endedAt && !Number.isFinite(run._spawnMono) && e.jm._lateStarts.size === 1;
    const ww = await wrapperScene(`fg-late-${tag}`, NOPROC, {}, { argv: ['sh', '-c', 'exit 0'], ctl, waitEnd: true });   // it stamps and ends
    out.stamped = !!ww.stamp;
    for (const l of e.jm._lateStarts.values()) l.until = Date.now() - 1;   // PLACED: past the look's old window
    await e.jm._sweep().catch(() => { });   // the first stamp read: unknown this pass (the mark set now, F-G)
    out.kept1 = e.jm._lateStarts.size === 1; out.mono = Number.isFinite(run._spawnMono);
    await sleep(STAMP_OLD);   // the next listing is asked a margin after that mark
    await e.jm._sweep().catch(() => { });   // judged: gone — the look goes by the known answer
    const a2 = asksA(); await sleep(50);
    await e.jm._sweep().catch(() => { });   // nothing to judge: no listing
    out.gone = e.jm._lateStarts.size === 0; out.more = asksA() - a2;
  } finally { try { e.jm.shutdown(); } catch { } }
  return out;
}
// F-G (r12979) (b): THE ENGINE's SHUTDOWN ENDS ITS OWN SIX BOOT TIMERS — a shutdown that is not the process's end never sweeps a dead
// engine. RED: cc272b808 (the timers live on; this scene ends them itself after its count)
function timersScene(JM, tag) {
  const dd = path.join(D, 'fg-timers-' + tag); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]');
  const e = fbEngine(JM, dd); e.jm.init();
  const ts = [...(e.jm._timers || [])];
  try { e.jm.shutdown(); } catch { }
  const out = { n: ts.length, ended: ts.filter((t) => t._destroyed === true).length, left: (e.jm._timers || []).length };   // Node's own mark of a cleared timer
  for (const t of ts) clearInterval(t);
  return out;
}
// F-G (主开发 r12989) THE CENTRAL FORM, THE ARCHIVE SWEEP's LEG: a failed start's record (its answer lost: ask 'unknown', no mark) whose
// wrapper stamped only after its look's window, released by its clock — the first pass reads it unknown (the judge's own mark set then),
// the next pass ARCHIVES it by the known answer. RED: d751de0c7 (no mark in the judge: kept at every pass, for the hub's life)
async function archiveScene(JM, tag) {
  const dd = path.join(D, 'fg-arch-' + tag); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]');
  const T0 = Date.now() - 5000, id = `jb-fgarch${tag}`, ctl = path.join(dd, 'job-logs', id, String(T0)), later = Date.now() + 8 * 86400e3;   // its clock past failedAfterDays (7)
  // the hub hands its engine the archive's policy (jobs-wiring: the settings); this engine is handed the release's defaults (24 h done,
  // 7 d failed) — with none, src/jobs.js _archivePolicy reads `null` as an explicit 0 (archiving off): said in F-G's line
  const e = fbEngine(JM, dd, { listingMs: 1500, archivePolicy: () => ({ doneAfterHours: 24, failedAfterDays: 7 }) }); const out = { trace: [] };
  // one archive sweep, its OWN answer awaited (a moved record leaves the store only at its archive's landing; nothing moved answers at once)
  const sweep = (L) => new Promise((res) => { let done = false; const t = setTimeout(() => { if (!done) { done = true; res({ timeout: true }); } }, 3000); e.jm.archiveSweep({ now: later, listing: L, answer: (x) => { if (!done) { done = true; clearTimeout(t); res(x || {}); } } }); });
  const said = (a) => ({ archived: ((a && a.archived) || []).length, ...(a && a.skipped ? { skipped: a.skipped } : {}), ...(a && a.timeout ? { timeout: true } : {}) });
  try {
    e.jm.init();
    out.ready = await until(() => e.jm.ready && !e.jm.readOnly, 5000);   // the engine READY and not held (its lock landed): a held engine's sweep judges nothing
    // a FAILED record is released by its clock only once ACKNOWLEDGED (archiveVerdict: ackState — a person opened it, an agent read it,
    // or its notice was delivered — then failedAfterDays): here a person opened it after its end
    const rec = { ...fbRec(dd, id, T0, ctl, 'task'), state: 'failed', ack: { by: 'user-opened', at: T0 + 2000 }, runs: [{ startedAt: T0, trigger: 'manual', ask: 'unknown', endedAt: T0 + 1000, cause: 'start_failed', startFailed: 'a planted lost answer', log: path.join(ctl, 'current.log'), _waitsHere: true }] };
    e.jm.jobs.set(id, rec); const run = rec.runs[0];
    const J0 = e.jm._liveOf.bind(e.jm); e.jm._liveOf = (st, L, r) => { const v = J0(st, L, r); if (r === run) out.trace.push({ judged: v, stamp: !!st, lstart: !!(st && st.lstart) }); return v; };   // the TRACE: each judge of this run
    const ww = await wrapperScene(`fg-arch-${tag}`, NOPROC, {}, { argv: ['sh', '-c', 'exit 0'], ctl, waitEnd: true });   // it stamps (after its look's window) and ends
    out.stamped = !!ww.stamp;
    { const pol = e.jm._archivePolicy(), v = require(path.join(ROOT, 'src/job-model.js')).archiveVerdict(rec, { now: later, alive: false, doneAfterMs: pol.doneAfterMs, failedAfterMs: pol.failedAfterMs }), sa = e.jm._stampAnswer(rec); out.pre = { verdict: v.archive ? 'archive' : v.why, stamp: sa.state, ...(sa.code ? { code: sa.code } : {}) }; }   // THE TRACE: what the sweep's two gates answer for this record before its first pass
    out.a1 = said(await sweep(await e.jm._passListing()));
    out.kept1 = e.jm.jobs.has(id); out.mono = Number.isFinite(run._spawnMono);
    await sleep(STAMP_OLD);   // the next listing is asked a margin after that mark
    out.a2 = said(await sweep(await e.jm._passListing()));
    out.archived = out.a2.archived > 0 && await until(() => !e.jm.jobs.has(id), 3000);   // r12879 (b): waited only when its sweep moved it (a red that moves nothing is answered at once — never 3 s for a leaving that cannot come)
  } finally { try { e.jm.shutdown(); } catch { } }
  return out;
}
T('§9 THE MUST: the stamped road');
const fS = await stampedScene(REAL, 'st'), fSR = await stampedScene(FBJ([["      run.ask = 'stamped'; run._stamped = true; run._spawnMono = monoNow();", "      run.ask = 'stamped'; run._stamped = true;   /* RED: the tip */", 'r12907 the stamped road\'s mark']], 'ff-st-red'), 'st-red');
T('§9 K1 the late look');
const fL = await lookScene(REAL, 'look'), fLR = await lookScene(FBJ([["      if (lv === null) continue;   // r12779 B1: UNKNOWN — neither ended nor signalled; r12907 K1:", "      if (lv === null) { if (now() > l.until) this._lateStarts.delete(ctl); continue; }   /* RED: F-D's drop */ // r12907 K1:", 'r12907 K1']], 'ff-look-red'), 'look-red');
T('§9 K3 a listing child that never ends');
const fK = await stuckScene(REAL, 'stuck'), fKR = await stuckScene(FBJ([["      : run._unknownWhy === 'stuck' ? 'its process could not be judged: this machine\\'s process list has not ended its last look", "      : false ? 'its process could not be judged: this machine\\'s process list has not ended its last look", 'r12907 K3 the words']], 'ff-stuck-red'), 'stuck-red');
T('§9 a slot while a tick waits');
const fT = await slotScene(REAL, 'slot');
T('§9 K2 the unconfirmed run meets R5');
const fU = await unconfScene(REAL, 'un'), fUR = await unconfScene(FBJ([["  _endProven(run) { return !!run && !!run.endedAt && (run.exit != null || (!!run.notSpawned && !run.unconfirmed) || !!run._endProven); }", "  _endProven(run) { return !!run && !!run.endedAt && (run.exit != null || !!run.notSpawned || !!run._endProven); }   /* RED: F-D's */", 'r12907 K2']], 'ff-un-red'), 'un-red');
T('§9 F-G the late look through the judge\'s mark (r12979 / r12989)');
const gL = await lateMonoScene(REAL, 'gl'), gLR = await lateMonoScene(FBJ([["    if (run && run._waitsHere && !Number.isFinite(run._spawnMono)) run._spawnMono = monoNow();\n", '', 'r12989 the judge\'s own mark']], 'fg-late-red'), 'gl-red');
T('§9 F-G (b) the boot timers at the shutdown');
const gT = timersScene(REAL, 'gt'), gTR = timersScene(FBJ([["    for (const t of this._timers || []) clearInterval(t); this._timers = [];", "    /* RED: cc272b808 */", 'r12979 (b) the boot timers at the shutdown']], 'fg-timers-red'), 'gt-red');
T('§9 F-G the archive sweep through the judge\'s mark');
const gA = await archiveScene(REAL, 'ga'), gAR = await archiveScene(FBJ([["    if (run && run._waitsHere && !Number.isFinite(run._spawnMono)) run._spawnMono = monoNow();\n", '', 'r12989 the judge\'s own mark']], 'fg-arch-red'), 'ga-red');

console.log('§9 r12907 F-F — the stamped road, the one invariant over every road, K1–K3 · F-G r12979 — the late look\'s mark, the table widened, the boot timers');
ok(Object.keys(statesAt).length === Object.keys(WANT_STATES).length && Object.keys(WANT_STATES).every((k) => statesAt[k] === WANT_STATES[k]) && Object.keys(statesAt).every((k) => k in ROADS), 'F-F THE CLOSED TABLE: every line of src/jobs.js that writes a judged state sits on a named road — a fifth road (a new site, a new method) is red by name', { statesAt, roads: Object.keys(ROADS) });
ok(fS.road === 'stamped' && fS.mono && fS.pair && fS.ended, 'F-F THE MUST: the «stamped» road (the starter silent, the stamp alive) carries its monotonic stamp (the invariant on that road); its wrapper ended with its exit record, a listing without its number FINALIZES the run', fS);
ok(fSR.road === 'stamped' && !fSR.mono && !fSR.ended, 'RED (the tip, in a copy): no monotonic stamp on that road at its answer — the ended run is read «unknown, newer» at the pass (the judge sets its mark only then, F-G), never finalized by it — the law above bites', fSR);
ok(fL.kept, 'F-F K1 THE LATE LOOK STAYS while its answer is unknown, past its window (one held entry a failed start)', fL);
ok(!fLR.kept, 'RED (F-D\'s drop, in a copy): the look dropped — nothing would ever stop that wrapper — the law above bites', fLR);
ok(fK.first >= 1 && fK.more === 0 && fK.child && fK.lines === 1 && fK.words, 'F-F K3 A LISTING CHILD THAT NEVER ENDS: one child only, ONE journal line (listing_stuck), the kept run told no new look is asked until the last one ends', fK);
ok(fKR.more === 0 && !fKR.words, 'RED (the earlier words, in a copy): the kept run told «asks again every few seconds» while nothing is asked — the law above bites', fKR);
ok(fT.spawns === 2, 'F-F A SCHEDULE SLOT that becomes due while a tick waits on a listing is NOT LOST: the tick reads each slot\'s due state after its wait (both fire)', fT);
ok(fU.reads === 1 && fU.beside === true, 'F-F K2 THE BOOT\'s UNCONFIRMED RUN meets R5: its start nobody pressed READS (its wrapper did appear) and is told a live run stands — nothing started beside it: one start, one child', fU);
ok(fUR.reads === 0 && fUR.beside === false, 'RED (F-D\'s proven end, in a copy): the unconfirmed run counted «not spawned» — no read, «nothing beside» answered over a live wrapper (a second child would start) — the law above bites', fUR);
ok(tableHolds(JSRC), 'F-G THE TABLE, WIDENED (r12979): it counts the ASSIGNMENTS of a judged state by method, each on a named road; the one LITERAL write — the schedule fire\'s child record (_fireCron, a record with no run) — is named and pinned apart; THE JUDGES (every caller of _liveOf) are named beside the roads, the late look among them', { literals: literalsOf(JSRC), judges: judgesOf(JSRC) });
ok(!tableHolds(PLANTED_ROAD) && tableOf(PLANTED_ROAD).zzPlantedRoad === 1 && !('zzPlantedRoad' in ROADS), 'RED (a state written in a NEW method, in a planted copy of the text): the table names the method it does not know — the law above bites', tableOf(PLANTED_ROAD));
ok(gL.failed && gL.stamped && gL.kept1 && gL.mono && gL.gone && gL.more === 0, 'F-G THE MUST (r12979 / r12989): a failed start\'s run (its answer lost, no mark) whose wrapper stamped and ended — the late look\'s first stamp read goes through the judge, which sets the mark and answers unknown; the next pass judges it gone and the look GOES; with no run to judge, no listing is asked', gL);
ok(gLR.failed && gLR.stamped && !gLR.gone && gLR.more >= 1, 'RED (cc272b808, in a copy): the look stays past its window for the hub\'s life, a listing asked at every pass with no job running — the law above bites', gLR);
ok(gT.n === 6 && gT.ended === 6 && gT.left === 0, 'F-G (b) (r12979): THE ENGINE\'s SHUTDOWN ENDS ITS SIX BOOT TIMERS — a shutdown that is not the process\'s end never sweeps a dead engine', gT);
ok(gTR.n === 6 && gTR.ended === 0, 'RED (cc272b808, in a copy): the six boot timers live on after the shutdown (a dead engine swept every 5 s) — the law above bites', gTR);
ok(gA.ready && gA.pre.verdict === 'archive' && gA.pre.stamp === 'data' && gA.stamped && gA.kept1 && gA.mono && gA.a1.archived === 0 && gA.archived, 'F-G THE CENTRAL FORM (r12989), THE ARCHIVE SWEEP: a failed start\'s record, acknowledged and released by its clock, its wrapper stamped after its look\'s window — the first pass reads it unknown (the judge\'s own mark set then), the next ARCHIVES it by the known answer', gA);
ok(gAR.ready && gAR.stamped && gAR.kept1 && !gAR.mono && gAR.trace.filter((t) => 'judged' in t).length >= 2 && gAR.trace.filter((t) => 'judged' in t).every((t) => t.judged === null) && !gAR.archived, 'RED (d751de0c7, in a copy: no mark in the judge): the record is kept at every pass, never archived for the hub\'s life — the law above bites', gAR);

for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'B-8e39 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
endHeld();
PI.setProcRoot(null);
T('end'); console.log('§T where the seconds go (ms, each section\'s own): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
