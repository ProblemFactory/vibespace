#!/usr/bin/env node
// test-job-no-procfs-door — section 10, 主开发 r13809: the main door where there is no process file system — (a) a job that holds this hub
// refused, (c) one that does not signalled ((b), its removal scene, is in test-job-no-procfs-acts). 主开发 r15147 (4): its scenes are judged by
// facts (the signal made, the wrapper's own end), and a stop's signal that met a listing with no answer stays owed. Section 11, r13946: not
// read never closes a door, its retry paced for the whole hub, one listing a loop turn. All its scenes run at once.
// Split out of test-job-no-procfs-round by its sections (主开发 r15468, r15585: the two together read over the quick tier's ten seconds);
// every leg and its red copy moved word for word.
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
const D = scratch('test-job-no-procfs-door'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const NOWHERE = path.join(D, 'no-proc');   // never made: a process root that holds nothing (a machine with no /proc)
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const MJ = mutantCopies('test-job-no-procfs-door', ROOT);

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
// 主开发 r15147 (4): every signal made to a recorded process by its identity, passed through and noted (the engine and its copies share this one
// module); FACT_MS: how long a FACT is waited for — never a time that is judged
const SIGS = [], FACT_MS = 30000, sig0 = PI.signalIdentity;
const TOOK = [];   // 主开发 r15192 (3): how long each expected signal and end took (endTook), printed at the end
PI.signalIdentity = (id, sig, o) => { const r = sig0(id, sig, o); if (sig && r && r.ok) SIGS.push({ pid: Number(id && id.pid), sig }); return r; };
// r12875 (a): WHERE THE SECONDS GO — each section's own milliseconds, printed in the suite's output (the quiet reading's list)
const SEC = []; let secAt = Date.now(), secName = 'setup';
const T = (name) => { const t = Date.now(); SEC.push([secName, t - secAt]); secAt = t; secName = name; };
// ════════ §7 主开发 r12779 F-B (M-B, r12790): NO PASS OF THE HUB STARTS A SYNCHRONOUS CHILD A RECORD ════════
// PHASE D — alone, one scene after another (the whole listing's placed behaviour is the table's one `__A`); the hub's own row stands
setRow(process.pid, {});
const FBJ = (edits, tag) => MJ.load('src/jobs.js', edits.reduce((t, [a, b, why]) => anchored(t, a, b, why), JSRC), tag).JobManager;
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


setRow(process.pid, {});
T('§10 r13809 the main door');
const OWED_CUT = [["    if (!run._termSent) { delete job._termAt; delete run._stepOwed; delete job._timedOut; }", "    if (!run._termSent) { delete job._termAt; delete run._stepOwed; }   /* RED: a limit latched */", 'r15147 (4) the limit not asked again'],
  ["    if (o.cause === 'until' && job._untilHit) run._untilTermOwed = true;   // the grace's end asked again by the pass\n", '', 'r15147 (4) the marker not asked again']];
const [mA, mAR, mC, mCR, oL, oLR, oM, oMR, oK, oKR, pN, pNR, lS, lSR, lNS, lAR, lL, lLR, lM, lMR, lJ, lJR, lR, lRR, lV, lVR] = await Promise.all([   // r13809 + r13946 + r15147: the door scenes AT ONCE (each its own world and engine; no placed row, no timing judged beside a read)
  doorScene(REAL, 'mdoor-held', true),
  doorScene(FBJ([["    else if (this._listingRoad()) {   // 主开发 r13809", "    else if (false) {   // RED (the tip's door: the process file system alone) — 主开发 r13809", 'r13809 the tip\'s door']], 'mdoor-held-red'), 'mdoor-held-red', true),
  doorScene(REAL, 'mdoor-free', false),
  doorScene(FBJ([["      yes = c.reached;", "      yes = true;   /* RED: every job held for the hub */", 'r13809 every job held']], 'mdoor-free-red'), 'mdoor-free-red', false),
  onceScene(REAL, 'once-limit', 'limit'), onceScene(FBJ([["        if (hm) { if (hm !== 'unread') run._limitRefused = true;", "        if (hm) { run._limitRefused = true;   /* RED: the latch */ if (hm !== 'unread') run._limitRefused = true;", "r13946 M1 the limit latch"]], 'once-limit-red'), 'once-limit-red', 'limit', true),
  onceScene(REAL, 'once-marker', 'marker'), onceScene(FBJ([["        if (hm === 'unread') { this._termOwe(job, run, { why: this._doorWhy(run), cause: 'until', pass: true }); this._hubMainRefusal(job, run, 'its until-marker', true); return; }\n        delete run._untilOwed;", "        if (hm === 'unread') { run._untilRefused = true; this._hubMainRefusal(job, run, 'its until-marker', true); return; }   /* RED: the latch */\n        delete run._untilOwed;", "r13946 M1 the marker latch"]], 'once-marker-red'), 'once-marker-red', 'marker', true),
  onceScene(REAL, 'once-look', 'look'), onceScene(FBJ([["        if (hm === 'unread') { this._hubMainRefusal(l.job, l.run, 'its late stop', true); continue; }", "        if (hm === 'unread') { this._hubMainRefusal(l.job, l.run, 'its late stop', true); this._lateStarts.delete(ctl); continue; }   /* RED: the entry dropped */", "r13946 M1 the look dropped"]], 'once-look-red'), 'once-look-red', 'look', true),
  paceScene(REAL, 'pace'), paceScene(FBJ([["    if (!heldRows && !press && this._doorUnreadAt && now() - this._doorUnreadAt < pace) return", "    if (false) return   /* RED: the pace cut */", "r13946 M2 the pace"]], 'pace-red'), 'pace-red'),
  landingScene(REAL, 'land-stop', 'stop'), landingScene(FBJ([["      if (!went && this._termOwe(job, run)) { for (const w of rec.waiters.splice(0)) { try { w(); } catch { } } return; }\n", '', 'r15147 (4) the release: the refused signal\'s answer read by nobody']], 'land-stop-red'), 'land-stop-red', 'stop'),
  landingScene(FBJ([["    if (run0 && run0._termOwed && this._runLive(job, run0)) {", "    if (false) {   /* RED: the owed stop unknown to a start */", 'r15147 (4) the start'], ["    if (run && !quiet && !roads.has(key)) {", "    if (run && !roads.has(key)) {   /* RED: the owed stop said by the door too */", 'r15165 (c) the two sentences']], 'land-start-red'), 'land-start-red', 'stop'),
  landingScene(FBJ([["if (!force && job._stopRequested && this._termOwes(r0) && this._runLive(job, r0) && this._hubIsMain(job, r0, { act: true, press: true }) === 'unread') {", "if (false) {   /* RED: a second press knows no owed stop */", 'r15165 (a) the second press']], 'land-again-red'), 'land-again-red', 'stop', true),
  landingScene(REAL, 'land-limit', 'limit'), landingScene(FBJ(OWED_CUT, 'land-limit-red'), 'land-limit-red', 'limit', true),
  landingScene(REAL, 'land-marker', 'marker'), landingScene(FBJ(OWED_CUT, 'land-marker-red'), 'land-marker-red', 'marker', true),
  landingScene(REAL, 'land-judge', 'judge'), landingScene(FBJ([["      if (t && t !== 'unknown' && t !== 'not-ours') return false;", "      if (t && t !== 'not-ours') return false;   /* RED: the door's answer alone */", 'r15165 (b) the second half']], 'land-judge-red'), 'land-judge-red', 'judge', true),
  landingScene(REAL, 'land-rm', 'rm'), landingScene(FBJ([["    if (this.jobs.get(job.id) !== job) { o.removed = true; (this._removedStops || (this._removedStops = new Map())).set(job, run); }", "    ;", 'r15165 the removed job']], 'land-rm-red'), 'land-rm-red', 'rm', true),
  landingScene(REAL, 'land-vault', 'vault'), landingScene(FBJ([["    const p = this.vaultStopWaits(job.id);\n", "    const p = null;   /* RED: said at the press */\n", 'r15165 (e) the taking-back']], 'land-vault-red'), 'land-vault-red', 'vault', true),
]);
const tN = turnScene(REAL, 'turn'), tNR = turnScene(FBJ([["    const k = stamp.lform === 'p' ? 'own' : 'birth';", "    const k = `${Number(stamp.pid)} ${stamp.lform || ''} ${stamp.lstart}`;   /* RED: one a stamp */", "r13946 M3 one a stamp"]], 'turn-red'), 'turn-red');   // synchronous: each counts its own reads alone
console.log('§10 主开发 r13809 — the main door where there is no process file system (the act\'s one listing, r13812)');
// 主开发 r15147 (4): a scene is judged only where it FORMED, each else a red by its name: the press's listing never answered; the stop was taken
// and its signal's listing never answered. A stop taken, landed and neither signalled nor owed is the law's own red
const m10 = (x, cond, name) => (x.unread ? ok(false, `NOT FORMED — ${name}: this machine's listing answered none of ${x.presses} presses — nothing of it is judged`, x) : !x.code && !x.heard && x.landed === null ? ok(false, `NOT FORMED — ${name}: the stop's intent did not settle in ${FACT_MS / 1000} s`, x) : !x.heard && x.owed ? ok(false, `NOT FORMED — ${name}: this machine's listing answered none of the ${x.passes} passes after the landing`, x) : ok(cond, name, x));
m10(mA, mA.code === 'hub-is-main' && /this job is the running VibeSpace/.test(mA.error) && !mA.heard && !mA.asked, '主开发 r13809 (a) A JOB THAT HOLDS THIS HUB (its wrapper the hub\'s parent on the act\'s listing): its Stop REFUSED by the main door, nothing signalled — the job stands');
m10(mAR, mAR.code !== 'hub-is-main' && mAR.signalled, 'RED (the tip\'s door, the process file system alone, in a copy): the same Stop goes through and signals the wrapper the hub runs under — the law above bites');
m10(mC, mC.code !== 'hub-is-main' && /^SIGTERM/.test(mC.heard) && mC.signalled, '主开发 r13809 (c) A JOB THAT DOES NOT HOLD THE HUB (the hub\'s chain on the act\'s listing never meets its wrapper): its Stop signals as today — it ends');
m10(mCR, mCR.code === 'hub-is-main' && !mCR.heard, 'RED (a door that holds every job for the hub, in a copy): the same Stop refused, nothing signalled — the leg tells the two apart');
const land = (x, cond, name) => ok(!!(x.formed && cond), x.formed ? name : `NOT FORMED — ${name}: the landing's listing was not the one that gave nothing`, x);
land(lS, !lS.clock && lS.heard === 'SIGTERM' && lS.ended && lS.said === 1, '主开发 r15147 (4) A STOP WHOSE SIGNAL MET A LISTING THAT DID NOT ANSWER (at its intent\'s landing) IS OWED, NEVER SPENT: its clock taken back, said once, and the next paced pass sends its SIGTERM — the job ends by it, no SIGKILL');
land(lS, lS.reply && lS.reply.signalled === false && lS.reply.words === lS.words && lS.waits === 'signal' && /^the stop is owed: no stop signal has been sent — this machine's list of programs does not answer for it\. VibeSpace tries again by itself/.test(lS.words) && lS.start.pending && /^the stop is owed: .* — it starts when that stop ends/.test(lS.start.words), 'r15147 (4) AND SAID TO THE PERSON: the Stop\'s reply says no signal was sent yet; a start pressed meanwhile is remembered, never «already running»');
land(lSR, lSR.clock && /^SIGKILL/.test(lSR.heard) && !/SIGTERM/.test(lSR.heard) && !lSR.said, 'RED (the release, in a copy: the refused signal\'s answer read by nobody): its clock stands, no SIGTERM ever comes, and the kill step ends the job by SIGKILL — the law above bites');
land(lNS, !lNS.start.pending && /already running/.test(lNS.start.words), 'RED (a start that does not know the owed stop, in a copy): the start is refused «already running» while the stop is still to come — the law above bites');
land(lS, lS.again.waits === 'signal' && lS.again.rm === 'signal' && lS.again.kept && lS.start.pending, '主开发 r15165 (a) PRESSED AGAIN while it is owed, its door reading nothing: told that the stop WAITS (a removal with its stop too: nothing removed), and a start after it is remembered');
land(lAR, lAR.again.code === 'hub-is-main' && !lAR.again.waits, 'RED (a second press that knows no owed stop, in a copy): «it is not stopped here» for a stop that is still to come — the law above bites');
land(lS, lS.notHere === 0, 'r15165 (c) ONE SENTENCE at the owed landing: «tries again by itself», never «it is not stopped here» beside it');
land(lNS, lNS.notHere >= 1, 'RED (the door says its own too, in a copy): both sentences in the log — the law above bites');
land(lL, !lL.clock && !lL.latched && lL.heard === 'SIGTERM' && lL.ended, 'r15147 (4) A TIME LIMIT whose signal met it: not latched, asked again at the next pass — SIGTERM');
land(lLR, lLR.latched && !lLR.heard, 'RED (the limit left latched, in a copy): three passes on, nothing was ever signalled — the law above bites');
land(lM, !lM.clock && lM.heard === 'SIGTERM' && lM.ended, 'r15147 (4) AN UNTIL-MARKER\'s END whose signal met it stays owed: SIGTERM at the next pass');
land(lMR, !lMR.heard, 'RED (its end not owed again, in a copy): three passes on, nothing was ever signalled — the law above bites');
land(lJ, lJ.door === false && !lJ.clock && lJ.heard === 'SIGTERM' && lJ.ended, 'r15165 (b) THE SECOND HALF OF THE JUDGE: the main door let it pass and the wrapper\'s own line did not answer on that one read — owed the same way: SIGTERM at the next pass');
land(lJR, lJR.clock && !/SIGTERM/.test(lJR.heard), 'RED (the door\'s answer alone, in a copy): its clock stands and no SIGTERM ever comes — the law above bites');
land(lR, lR.removed && lR.heard === 'SIGTERM' && lR.ended, '主开发 r15165 A JOB REMOVED WITH ITS STOP whose signal met it: it has no row and the pass walks no row of it — it is asked again from the owed stops of removed jobs, its program hears SIGTERM and ends');
land(lRR, lRR.removed && !lRR.heard, 'RED (nobody asks again, in a copy): removed, and three passes on its program runs with nothing signalled — the law above bites');
land(lV, lV.told.length === 1 && /^it still runs: no stop signal has been sent \(this machine's list of programs does not answer for it\); VibeSpace tries again by itself/.test(lV.told[0]) && lV.heard === 'SIGTERM' && lV.ended, 'r15165 (e) A VAULT VALUE TAKEN BACK whose stop met it: its owner is told ONCE, and that it still runs — never «stopped»; the next pass stops it');
land(lVR, /^stopped: /.test(lVR.told[0] || ''), 'RED (said at the press, in a copy): «stopped» of a job nothing was signalled to — the law above bites');
console.log('§11 主开发 r13946 — not read never closes a door (M1), its retry paced for the whole hub (M2), one listing a loop turn (M3)');
ok(oL.reads >= 2 && !oL.first.timedOut && oL.timedOut && oL.signalled, '主开发 r13946 M1 THE TIME LIMIT over a listing that did not answer once: refused by name, NOT latched — at the next paced pass the limit acts and the run is stopped', oL);
ok(!oLR.timedOut, 'RED (the latch, in a copy): the limit refused once is never enforced again — the law above bites', oLR);
ok(!oM.first.hit && oM.hit, '主开发 r13946 M1 THE UNTIL-MARKER seen at an unread door stays OWED — at the next paced pass it completes (its grace begins)', oM);
ok(!oMR.hit, 'RED (the latch, in a copy): the marker refused once never completes the run — the law above bites', oMR);
ok(oK.first.looks === 1 && oK.looks === 0 && oK.signalled, '主开发 r13946 M1 THE LATE LOOK over a listing that did not answer once STAYS — at the next paced pass its late wrapper is stopped', oK);
ok(!oKR.signalled, 'RED (the entry dropped, in a copy): the late wrapper is never stopped — the law above bites', oKR);
ok(pN.reads === 1 && pN.limited === 0 && pN.latched === 0, '主开发 r13946 M2 A LISTING THAT NEVER ANSWERS: two jobs past their limit over four passes — the doors read it ONCE, then answer «not read» without a read until the pace has passed; nothing latched', pN);
ok(pNR.reads >= 4, `RED (the pace cut, in a copy): the doors read it ${pNR.reads} times — a synchronous listing at every door of every pass`, pNR);
ok(tN === 1, `主开发 r13946 M3 TWO STAMPS IN ONE LOOP TURN take ONE whole listing (${tN})`);
ok(tNR === 2, `RED (the memo keyed by the stamp, in a copy): two whole listings (${tNR}) — the law above bites`);
for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'B-8e39 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
endHeld();
PI.setProcRoot(null);
// ════════ 主开发 r13809 (round 309's required follow): THE MAIN DOOR WHERE THERE IS NO PROCESS FILE SYSTEM ════════
// The hub's own chain and group are read on the act's ONE listing (r13812: never a second one). (a) a job that HOLDS this hub (the act's
// listing as the stand-in hands it, the hub's row given the job's wrapper for its parent): its Stop REFUSED by the main door, nothing
// signalled. RED: the tip's door (the process file system alone: «not reached» here). (c) a job that does not hold the hub: its Stop
// signals as today. RED: a door that holds every job for the hub. ((b), the listing that gives nothing, is r12858 (2)'s scene in test-job-no-procfs-acts)
// 主开发 r13946 M1: A LISTING THAT DID NOT ANSWER ONCE, THEN ANSWERS — each door that would have latched is tried again at the next paced
// pass: the time limit acts, the until-marker completes (its sighting PLACED: the scan had seen it at an unread door), the late look
// stops its wrapper. RED: the latch (the limit's refused mark, the marker's refused mark, the look's entry dropped)
// 主开发 r15147 (4): THE FACTS A DOOR SCENE IS JUDGED BY — every signal this process makes to a wrapper by its identity (the engine's own
// call, passed through and noted by its number) and, for one that heard its stop, its own end; never a window counted from the press: the
// product's own bounds (the intent's 2 s, the listing's 3 s) add up past any short one on a loaded machine
function heardBy(pid) { return SIGS.filter((s) => s.pid === pid).map((s) => s.sig); }
/** 主开发 r15192 (3): HOW LONG EACH EXPECTED SIGNAL AND END TOOK, from its press or its first pass — printed at the suite's end, never judged */
async function endTook(tag, t0, w) { const at = Date.now() - t0, end = await ended(w, FACT_MS); TOOK.push(`${tag} ${at}/${end ? Date.now() - t0 : 'never'}`); return end; }
/** THE ENGINE's PASSES, each awaited, until `fact` or FACT_MS; a stop whose signal rides its intent's landing is waited for, no pass beside
 *  it. `max`: a red's — so many whole passes with nothing in flight and no fact IS its fact. → the passes made */
async function passesUntil(w, fact, { max = Infinity, run = w.run(0) } = {}) {   // `run`: handed where the job is removed (no row of it is left)
  const t = Date.now(); let n = 0;
  while (!fact() && Date.now() - t < FACT_MS) {
    if (run._termPending) { await until(() => fact() || !run._termPending, FACT_MS); continue; }
    if (n >= max) break;
    await sleep(5); await w.jm._sweep().catch(() => { }); n++;
  }
  return n;
}
async function onceScene(JM, tag, road, red = false) {
  const w = await fbWorld(JM, tag, { extra: { doorRetryMs: 1 } }), job = w.job(0), run = w.run(0), wp = w.ws[0].w.pid;
  if (road === 'limit') { job.kind = 'task'; job.timeoutMs = 1; }
  if (road === 'marker') { job.kind = 'task'; job.untilOutput = 'r13946-never-printed'; run._untilOwed = true; }
  if (road === 'look') { w.jm._lateLook(job, run); for (const l of w.jm._lateStarts.values()) l.until = Date.now() + 60000; }
  const t0 = Date.now();
  let reads = 0; w.jm.d.hubListing = (rows) => { reads++; return reads === 1 ? null : rows; };   // the door's listing «did not answer» once, then answers
  await w.jm._sweep().catch(() => { });
  const looksOf = () => (w.jm._lateStarts ? w.jm._lateStarts.size : 0);   // made at its first late look
  const first = { timedOut: !!job._timedOut, hit: !!job._untilHit, looks: looksOf() };
  let timedOut = false, hit = false;
  const passes = await passesUntil(w, () => { timedOut = timedOut || !!job._timedOut; hit = hit || !!job._untilHit; return road === 'marker' ? hit : heardBy(wp).length > 0; }, red ? { max: 2 } : {});   // r15147 (4): the pass after the one it was refused at — or the next whose listing answers
  const out = { road, reads, first, passes, timedOut, hit, looks: looksOf(), heard: heardBy(wp).join() };
  out.signalled = road === 'marker' || !out.heard ? false : await endTook(tag, t0, w.ws[0].w);
  await w.end();
  return out;
}
// 主开发 r13946 M2: A LISTING THAT NEVER ANSWERS — two jobs past their limit, four passes: the doors read the listing ONCE, then answer «not
// read» without a read until the pace has passed (nothing latched). RED: the pace cut (a read at every door of every pass)
async function paceScene(JM, tag) {
  const w = await fbWorld(JM, tag, { n: 2 });
  for (let i = 0; i < 2; i++) { w.job(i).kind = 'task'; w.job(i).timeoutMs = 1; }
  // the act's listing NEVER answers, at the act's own read (so no turn holds its rows — r13954 R3 (a) reads held rows only): its reads counted
  let reads = 0; w.jm._actRead = () => { reads++; return { ps: () => ({ ran: false, state: null, lstart: null }), rows: null }; };
  for (let k = 0; k < 4; k++) await w.jm._sweep().catch(() => { });
  const out = { reads, limited: [0, 1].filter((i) => w.job(i)._timedOut).length, latched: [0, 1].filter((i) => w.run(i)._limitRefused).length };
  await w.end();
  return out;
}
// 主开发 r13946 M3: TWO STAMPS IN ONE LOOP TURN take ONE whole listing (one a record form). RED: the memo keyed by the stamp (two)
function turnScene(JM, tag) {
  const dd = path.join(D, 'turn-' + tag); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]');
  const e = fbEngine(JM, dd); e.jm.init();
  const t = 'Thu Jan  1 00:00:00 2026', R0 = PI.readOnce; let n = 0; PI.readOnce = (...x) => { n++; return R0(...x); };
  try { e.jm._actRead({ pid: 2, lstart: t, lform: 'u' }); e.jm._actRead({ pid: 3, lstart: t, lform: 'u' }); } finally { PI.readOnce = R0; try { e.jm.shutdown(); } catch { } }
  return n;
}
/** THE PRESS AS A PERSON MAKES IT: again while its own listing did not answer (a loaded machine); after five the scene never formed */
async function pressRead(w) {
  await w.jm.pressReady(w.job(0));   // row B-1ec1 slice A (主开发 r14247): the press as its door makes it — the run's records answered first
  let r = {}, presses = 0;
  do { r = w.jm.stop(w.job(0)) || {}; presses++; } while (r.unread && presses < 5 && (await sleep(20), true));
  return { r, presses };
}
async function doorScene(JM, tag, held) {
  const w = await fbWorld(JM, tag, { extra: { doorRetryMs: 1 } }), job = w.job(0), run = w.run(0), wp = w.ws[0].w.pid;
  if (held) w.jm.d.hubListing = (rows) => { const m = new Map(rows), me = m.get(process.pid); if (me) m.set(process.pid, { ...me, ppid: wp }); return m; };
  const t0 = Date.now(), { r, presses } = await pressRead(w);
  // the stop TAKEN: until its signal is made (its landing's own listing may not answer either: the pass asks again). REFUSED: one whole pass
  // after it, the only other door there is — nothing in flight, nothing signalled
  const passes = await passesUntil(w, () => heardBy(wp).length > 0, r.code ? { max: 1 } : {});
  const heard = heardBy(wp).join();
  const out = { code: r.code || null, unread: r.unread === true, error: r.error || '', presses, passes, landed: run._stopIntent ? run._stopIntent.landed : null, owed: !!run._termOwed, heard, asked: !!job._stopRequested };
  out.signalled = !!heard && await endTook(tag, t0, w.ws[0].w);
  out.logs = w.logs.slice(-6);
  await w.end();
  return out;
}
// 主开发 r15147 (4): THE LISTING DOES NOT ANSWER AT THE STOP's LANDING — placed by construction: the first door asked after the run's intent has
// landed (that turn's own read; the press's, or the pass's, answered) is handed no rows, and what stands is read right after that act, before
// any pass. A Stop, a time limit, an until-marker whose grace ended. The minute a kill step waits is then PLACED as passed (a clock still
// standing is set back), and the engine's own passes go on
async function landingScene(JM, tag, road, red = false) {
  const w = await fbWorld(JM, tag, { extra: { doorRetryMs: 1 } }), job = w.job(0), run = w.run(0), wp = w.ws[0].w.pid;
  const t0 = Date.now(), out = { road, formed: false }; let missed = false, doorSaid = false, pressed = null, mute = false; const id = job.id, told = [];
  const landed = () => !missed && !!run._stopIntent && run._stopIntent.landed !== null;
  const look = () => {
    out.formed = !heardBy(wp).length; out.clock = !!job._termAt; out.latched = !!job._timedOut;
    out.notHere = w.logs.filter((l) => /the stop refused — .*it is not stopped here/.test(l)).length; out.removed = !w.jm.jobs.has(id);
    if (road === 'stop') {
      const reply = { ok: true }; w.jm.stopIntentAnswer(job, reply, () => { out.reply = reply.intent || null; out.waits = reply.waits || null; out.words = reply.words || ''; });
      mute = true;   // r15165 (a): a second press, and a removal with its stop, whose own door reads nothing
      const two = w.jm.stop(job) || {}, rm = two.waits ? w.jm.rm(job, { stop: true }) || {} : {}; mute = false;
      out.again = { waits: two.waits || null, code: two.code || null, rm: rm.waits || null, kept: w.jm.jobs.has(id) };
      const st = w.jm.start(job) || {}; out.start = { pending: st.pending === true, words: st.words || st.error || '' };
    }
    if (job._termAt) job._termAt -= 3600000;
    out.looked = true;
  };
  w.jm.d.hubListing = (rows) => (mute || (road !== 'judge' && landed()) ? null : rows);
  const refuse = w.jm._hubMainRefusal.bind(w.jm);
  w.jm._hubMainRefusal = (j, r, what, unread) => { const x = refuse(j, r, what, unread); if (unread && landed()) { missed = true; doorSaid = true; queueMicrotask(look); } return x; };   // the act is one synchronous run: the look comes right after it
  if (road === 'judge') {   // r15165 (b): THE DOOR PASSES, the wrapper's own line does not answer on that same read — the second half of the unread judge
    const A0 = w.jm._actRead.bind(w.jm); w.jm._actRead = (st) => { const a = A0(st); return a && landed() ? { ...a, ps: () => ({ ran: false, state: null, lstart: null }) } : a; };
    const O0 = w.jm._termOwe.bind(w.jm); w.jm._termOwe = (j, r, o) => { const x = O0(j, r, o); if (landed()) { missed = true; out.door = doorSaid; queueMicrotask(look); } return x; };   // the debt judged at the landing: what stands is read right after it
  }
  const listed = async () => { await w.jm.pressReady(job); for (let k = 0; k < 5; k++) { const a = w.jm._actRead(w.jm._readStamp(job)); if (a && a.rows) return; await sleep(20); } };   // the press's own turn holds a listing that answered (one a turn: the press reads it)
  if (road === 'rm') { await listed(); const r =w.jm.rm(job, { stop: true }) || {}; pressed = { code: r.ok ? null : r.code || 'refused', error: r.error || '' }; }
  else if (road === 'vault') {
    const N0 = w.jm._notifyOwner.bind(w.jm); w.jm._notifyOwner = (j, ev) => { told.push(String((ev && ev.what) || '')); return N0(j, ev); };
    await listed(); pressed = { code: w.jm.vaultRevoked(id, 'stopped: its vault value was taken back') ? null : 'refused' };
  }
  else if (road === 'stop' || road === 'judge') { const { r } = await pressRead(w); pressed = { code: r.code || null, unread: r.unread === true }; }
  else {
    job.kind = 'task';
    if (road === 'limit') job.timeoutMs = 1; else { job._untilHit = true; run._untilTermOwed = true; }
    await passesUntil(w, () => !!run._stopIntent);
  }
  out.press = pressed;
  await until(() => out.looked, pressed && pressed.code ? 0 : FACT_MS);
  out.passes = out.formed ? await passesUntil(w, () => heardBy(wp).length > 0, { run, ...(red ? { max: 3 } : {}) }) : 0;   // `rm`: no row of it is left — the pass asks the owed stops of removed jobs
  out.heard = heardBy(wp).join();
  out.ended = !!out.heard && await endTook(tag, t0, w.ws[0].w);
  out.said = w.logs.filter((l) => /: (the stop is owed|its time limit passed and could not be enforced|its until-marker was seen and the job could not be ended): no stop signal has been sent/.test(l)).length;   // the engine's own line (the intent's missed bound says it a second time, in its own words)
  out.told = told.filter((t) => /taken back|still runs/.test(t));
  out.logs = w.logs.slice(-6);
  await w.end();
  return out;
}
if (TOOK.length) console.log('§10, §11 each expected signal / end, ms from the press or the first pass: ' + TOOK.join(' · '));
T('end'); console.log('§T where the seconds go (ms, each section\'s own): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
