#!/usr/bin/env node
// test-job-no-procfs-round — row B-8e39's short round, F-D (主开发 r12854 / r12858): the listing's own end and one waiter, never two
// listing children. Section 8's first part (its judges: test-job-no-procfs-judges; its removals: test-job-no-procfs-acts).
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
const D = scratch('test-job-no-procfs-round'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const NOWHERE = path.join(D, 'no-proc');   // never made: a process root that holds nothing (a machine with no /proc)
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const MJ = mutantCopies('test-job-no-procfs-round', ROOT);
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

// ════════ §8 主开发 r12854 F-D (R1–R6, N1, N5): THE SHORT ROUND's SMALL REQUIRED THINGS ════════
const IGNORE_LISTING_MS = 400;   // R3: the listing bound handed to the engine (listingMs) in the scene whose child ignores its first signal
const H1 = path.join(D, 'act-read-hangs'), HOLDE = path.join(D, 'listing-e-held'), HANGE = path.join(D, 'listing-e-hangs');
const cronRec = (dd, id) => ({ id, kind: 'cron', name: 'fd cron ' + id, state: 'scheduled', desiredUp: true, owner: {}, access: { view: 'all', control: 'all' }, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['/bin/true'], cwd: dd } } }, nextFireAt: Date.now() - 1000, createdAt: Date.now() - 7200e3 });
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
setRow(process.pid, {});
T('§8 R3 (a) a listing child that ignores its first signal');
const eI = await ignoreScene(REAL, 'ign');
const eIR = await ignoreScene(FBJ([["    PI.processListing({ timeoutMs: bound, control: process.pid, killSignal: 'SIGKILL' })", "    PI.processListing({ timeoutMs: bound, control: process.pid })", 'R3 the hard kill'], ["    const timer = setTimeout(() => { if (this._listingChild && !this._stuckSaid) { this._stuckSaid = true; this.d.log(`[jobs] listing_stuck: this machine's process listing did not end at its bound (${bound} ms) — no new listing is asked until it ends; the runs it would judge are kept (r12907 K3)`); } done({ rows: null, askedAt, askedMono, stuck: !!this._listingChild }); }, bound + LISTING_SETTLE_MS); timer.unref?.();", "    const timer = null;   /* RED: no settle of its own */", 'R3 the settle']], 'fd-ign-red'), 'ign-red');
T('§8 R3 (b) three ticks, and a tick resumed after a hold');
const eT = await ticksScene(REAL, 'three');
const eTR = await ticksScene(FBJ([["      if (this._tickWaits) return;\n", '', 'R3 one waiter']], 'fd-ticks-red'), 'three-red');
const eH = await ticksScene(REAL, 'held', { hold: true });
const eHR = await ticksScene(FBJ([["      if (this._cronHeld) { const L1 = this._onDisk(this.file, 'a held schedule\\'s slot'); if (!L1.ok) { this._heldDue(L1.why); return; } this._cronHeld = null; }\n", '', 'R3 the hold read again']], 'fd-held-red'), 'held-red', { hold: true });
T('§8 never two children');
const eC = await childScene(REAL, 'child'), eCR = await childScene(FBJ([["    if (this._listingChild) return Promise.resolve({ rows: null, askedAt: Date.now(), askedMono: monoNow(), stuck: true });\n", '', 'r12858 (1) the child\'s mark']], 'fd-child-red'), 'child-red');   // after both chains: it stands in for the one listing call
console.log('§8 r12854 F-D — R3 and r12858 (1)');
ok(eC.first && eC.during.asks === 1 && eC.during.b && eC.during.c && eC.after === 2, 'r12858 (1) ONE LISTING, NEVER TWO AT ONCE: a child not yet ended holds the next two passes (no ask, unknown at once); after its end the next pass asks one', eC);
ok(eCR.during.asks >= 2, 'RED (today\'s, in a copy): the pass after the settle asks a SECOND listing while the first child still runs — the law above bites', eCR);
ok(eI.settled && eI.settledIn < IGNORE_LISTING_MS * 3 && !eI.outAfter && eI.fresh, `F-D R3 (a) A LISTING CHILD THAT IGNORES ITS FIRST SIGNAL: the pass's promise settled by itself (${eI.settledIn} ms against a ${IGNORE_LISTING_MS} ms bound), nothing left out, the next pass asked a FRESH listing`, eI);
ok(!eIR.settled && eIR.outAfter, 'RED (today\'s, in a copy: SIGTERM and no settle of its own): the pass stays out while the child ignores its signal — every later pass would join it for good — the law above bites', eIR);
ok(eT.waiters === 1 && eT.spawns === 1, 'F-D R3 (b) THREE TICKS during one slow listing: ONE waited, ONE fire', eT);
ok(eTR.waiters >= 3, 'RED (today\'s, in a copy): every tick waited on the one listing (the engine\'s own boot tick too; each would resume with what it read before) — the law above bites', eTR);
ok(eH.spawns === 0, 'F-D R3 (b) A TICK RESUMED AFTER ITS SCHEDULE WAS HELD fires NOTHING (its guard read again after the wait)', eH);
ok(eHR.spawns === 1, 'RED (today\'s, in a copy): the resumed tick fired over the hold it read before its wait — the law above bites', eHR);

for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'B-8e39 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
endHeld();
PI.setProcRoot(null);
T('end'); console.log('§T where the seconds go (ms, each section\'s own): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
