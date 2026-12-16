#!/usr/bin/env node
// test-job-no-procfs — row B-8e39 (lane bl-jobs, 主开发 r11620 (3) / r11752): A HUB WITH NO PROCESS FILE SYSTEM (a Mac). NOT MEASURED ON
// A REAL MAC (r11620 (3)): every scene runs here on STAND-INS — the judge's process root pointing nowhere (the identity module's
// setProcRoot; the wrapper copy's PROC) and a stand-in LISTING (a `ps` first on the PATH) that answers ONLY for the numbers this
// suite itself started (held by their handles, begun after their run began) and for this suite's own process (the hub's own start,
// the probe's ask) — for nothing else (r11752 M3); for those it hands the REAL listing's text, read the way B-0bd4 U1 recorded that
// road (the C locale and UTC). No scene signals a number it did not start; every process it started is ended by its handle.
//   §1 THE WRAPPER's OWN START: its stamp carries U1's text — the record the hub's judge reads there; a listing that fails twice, or
//      hangs past its bound, is read again (one start, never «gone»); one that answers nothing three times ⇒ the job is NOT started
//      (exit.json refused no_identity, its line in the job's log). REDs: the retries cut (refused at the first failure); the refusal
//      cut (a job started that no stop could name)
//   §2 THE HUB OVER THAT STAMP: the boot ADOPTS the run, the sweep KEEPS it across ticks (no service started beside it), a removal
//      without --stop is refused (it runs), the Stop ends it by its proven group. RED: the tip's stamp (start 0, no text) — the run
//      judged ended at the boot, the service started again beside the one still running, the Stop names nothing
//   §3 THE HUB's PROBE (M1): a start made while the probe is out WAITS (said) and starts at its answer; the probe never holds the
//      loop (a hanging listing: the create answers within half the listing's bound). REDs: the wake cut (it waits for good); a
//      synchronous ask planted (the create holds the loop for the listing's bound)
//   §4 THE REFUSAL BY NAME (M4): where the listing answers nothing for the hub's own start, a start is refused by name — no run made,
//      no child — code no-identity, a person's words (what is missing, what to do; no internal name), the panel's words in en / zh /
//      ja. RED: the gate cut (a run made)
//   §7 主开发 r12779 F-B (M-B, r12790) — NO PASS OF THE HUB STARTS A SYNCHRONOUS CHILD A RECORD: the stand-in answers the WHOLE listing
//      too (`ps -A`: the table's numbers alone, a picture of its ask; placed: it hangs, answers late, is cut, lacks numbers). B6: a sweep
//      over a listing that hangs — the loop turns, no run finalized, none started again (RED the tip's synchronous judge: no timer
//      turns, the live run ENDED); the listing answering late judges then. C1: a cut listing and one lacking the hub's own row are no
//      answer (RED the control cut: a live run ended). C2: a wrapper that stamps while a held listing flies is kept (RED C2 cut). B2/B1:
//      the boot and the sweeps ask no `ps -p` of a run. B3: an act's one read (RED the tip's two). t1: the own-start read after a
//      vault frame's ACK (RED the tip's order). t2: a text of another shape not read, on both sides; one form (RED any text taken).
//      t3: a failed probe asked again with no press (RED kept for life). t4: the wrapper's refusal said by name (RED its read cut).
//      Nothing of it on a process file system (the real /proc: no listing, no act read)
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
const D = scratch('job-no-procfs'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const NOWHERE = path.join(D, 'no-proc');   // never made: a process root that holds nothing (a machine with no /proc)
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const MJ = mutantCopies('job-no-procfs', ROOT);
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
  "  if (A.hangWhile && fs.existsSync(A.hangWhile)) { setTimeout(() => process.exit(0), 60000); return; }",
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
  "if (row.hangWhile && fs.existsSync(row.hangWhile)) { setTimeout(() => process.exit(1), 60000); return; }   // while the scene holds it",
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
// PHASE C — the listing HANGS past the probe's bound until the scene's create returned: the probe is a child (M1); its red alone (a
// synchronous ask holds the whole process — the §1 scenes beside it wait it out, its own measure stands alone). It runs BESIDE §1: §1's
// table rows are its wrappers' numbers, never the hub's own
const HANG = path.join(D, 'listing-hangs');
const phaseC = (async () => {
  fs.writeFileSync(HANG, ''); setRow(process.pid, { hangWhile: HANG });
  // the flag goes only once the probe's first ask is in the listing (it hangs past the bound; the next ask answers)
  const p = await probeScene(REAL, 'wait', { afterCreate: async () => { await until(() => asksOf(process.pid) >= 1, 3000); await sleep(150); fs.rmSync(HANG, { force: true }); } });
  fs.writeFileSync(HANG, ''); setRow(process.pid, { hangWhile: HANG });
  const sR = await probeScene(copyOf(SYNC, "      this._idProbe = (require('child_process').spawnSync('ps', ['-o', 'stat=', '-o', 'lstart=', '-p', String(process.pid)], { timeout: this.d.identityProbeMs, env: PI.psBirthEnv() }), PI.startReadable({ probeMs: this.d.identityProbeMs }))   /* RED: a synchronous ask */", 'the probe\'s ask', 'sync-probe'), 'sync-red', { afterCreate: () => fs.rmSync(HANG, { force: true }) });
  setRow(process.pid, null);
  return { p, sR };
})();

// ════════ §1 THE WRAPPER's OWN START ════════
console.log('§1 the wrapper\'s own start where there is no /proc — U1\'s text, read again when not read, or the job not started');
const U1_FORM = (s) => !!s && s.starttime === null && s.lform === 'u' && typeof s.lstart === 'string' && /^[A-Z][a-z]{2} [A-Z][a-z]{2} +\d+ \d\d:\d\d:\d\d \d{4}$/.test(s.lstart) && s.bootId === '';
const REFUSED = /\[job-wrapper\] refused: this machine did not tell when this job's wrapper started/;
{
  // (a) the listing answers: the stamp carries U1's text, and the hub's judge (no /proc) reads that very process as «same» while it runs
  // every scene of this section at once (each its own number in the listing's table)
  const RETRY1 = anchored(NOPROC, "  for (let i = 0; i < 3; i++) {\n    let r = null; try { r = spawnSync('ps'", "  for (let i = 0; i < 1; i++) {   /* RED: one ask */\n    let r = null; try { r = spawnSync('ps'", 'the wrapper\'s retries cut');
  const NOREFUSE = anchored(NOPROC, "if (own && own.unread && !refusal) {", "if (false) {   /* RED: the refusal cut */", 'the wrapper\'s refusal cut');
  const [a, b, bR, c, d, dR] = await Promise.all([
    wrapperScene('plain', NOPROC, {}, { argv: ['sleep', '30'], waitEnd: false }),
    wrapperScene('fail2', NOPROC, { fail: 2 }), wrapperScene('fail2-red', RETRY1, { fail: 2 }),
    wrapperScene('hang1', NOPROC, { hang: 1 }, { startReadMs: 300 }),
    wrapperScene('none', NOPROC, null), wrapperScene('none-red', NOREFUSE, null),
  ]);
  const live = a.stamp ? PI.judge(a.stamp, { procRoot: NOWHERE }).verdict : null;
  endChild(a.w, 'SIGTERM', { group: true }); await ended(a.w, 5000);   // this suite's own, by its handle
  ok(U1_FORM(a.stamp) && live === 'same' && !REFUSED.test(a.log), `B-8e39 §1 (a) NO /proc: the wrapper's stamp carries B-0bd4 U1's start text (C locale, UTC; form u) — the hub's judge reads its process «same» while it runs («${a.stamp && a.stamp.lstart}», ${live})`, { stamp: a.stamp, live });
  // (b) a listing that FAILS twice, then answers: read again (10 ms apart) — one start, never «gone», the job runs
  ok(U1_FORM(b.stamp) && b.asks === 3 && b.ran && b.exit && b.exit.code === 0 && !REFUSED.test(b.log), `B-8e39 §1 (b) a listing that failed twice is read a third time: U1's text in the stamp, the job ran (${b.asks} asks)`, { stamp: b.stamp, asks: b.asks, exit: b.exit });
  ok(bR.asks === 1 && !bR.ran && REFUSED.test(bR.log), `RED (the retries cut, in a copy; its scene formed: the listing failed its first ask): the job refused at one failed ask (the law above bites)`, { asks: bR.asks, ran: bR.ran });
  // (c) a listing that HANGS past its bound (r11752 M1: bounded in its own process): «not read», asked again — one start
  ok(U1_FORM(c.stamp) && c.asks === 2 && c.ran && !REFUSED.test(c.log), `B-8e39 §1 (c) a listing that hung past the wrapper's bound (300 ms) is «not read», asked again: U1's text, the job ran (${c.asks} asks)`, { stamp: c.stamp, asks: c.asks });
  // (d) the listing answers NOTHING three times: the job is NOT started — refused by name (its log, exit.json refused no_identity)
  ok(!d.ran && !!d.exit && d.exit.code === 2 && d.exit.refused === 'no_identity' && REFUSED.test(d.log) && d.asks === 3, `B-8e39 §1 (d) a listing that answers nothing (three asks): the job NOT started — «${(d.log.match(/\[job-wrapper\] refused: [^\n]*/) || [''])[0].slice(0, 120)}…», exit.json refused no_identity`, { exit: d.exit, asks: d.asks });
  ok(dR.ran && !!dR.stamp && !dR.stamp.lstart && !(Number(dR.stamp.starttime) > 0), 'RED (the refusal cut, in a copy; its scene formed: nothing answered): the job RAN under a stamp no stop could name (the law above bites)', { ran: dR.ran, stamp: dR.stamp });
}

// ════════ §2 THE HUB OVER THAT STAMP · §3 THE HUB's PROBE (M1) · §4 THE REFUSAL BY NAME (M4) · §5 A JOB LEFT «waiting» (r11763 (1)) ════════
// The scenes are written first and run after, in PHASES by what the listing answers for the hub's own start (one table row: every
// engine of this process asks for the same number) — the scenes of one phase at once
/** TWO SERVICES whose wrappers this suite started and holds: A's record is on disk when the hub BOOTS (the boot's road); B's run is one
 *  this hub's own life holds (put in the engine after its boot: the SWEEP's road) */
async function hubScene(tag, wrapperText) {
  const dd = path.join(D, 'hub-' + tag), idA = `jb-8e39${tag}a`, idB = `jb-8e39${tag}b`;
  const T0 = Date.now() - 500, ctlOf = (id) => path.join(dd, 'job-logs', id, String(T0));
  const [wa, wb] = await Promise.all([
    wrapperScene(`hub-${tag}-a`, wrapperText, {}, { argv: ['sleep', '30'], ctl: ctlOf(idA), waitEnd: false }),
    wrapperScene(`hub-${tag}-b`, wrapperText, {}, { argv: ['sleep', '30'], ctl: ctlOf(idB), waitEnd: false }),
  ]);
  const rec = (id) => ({ id, kind: 'service', name: 'no-procfs ' + id, state: 'up', desiredUp: true, restart: 'always', owner: {}, access: { view: 'all', control: 'all' }, cmd: { argv: ['sleep', '30'], cwd: dd }, runs: [{ startedAt: T0, trigger: 'manual', ask: 'asked', spawnedAt: T0, log: path.join(ctlOf(id), 'current.log') }], createdAt: T0 });
  fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify([rec(idA)]));
  const { JobManager } = require(path.join(ROOT, 'src/jobs.js'));
  const logs = []; let spawns = 0;
  const jm = new JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], identityProbeMs: 2000 });
  jm._spawnRun = () => { spawns++; };   // a start beside it is COUNTED, never made (no process of this scene but its own wrappers)
  const out = { stamp: wa.stamp };
  try {
    jm.init();
    out.adopted = await until(() => logs.some((l) => l.includes(`adopted ${idA}`)), 4000);
    out.bootAsksP = asksOf(wa.w.pid);   // r12779 B2: the wrapper's own ask alone — the boot read A's start from the one listing
    const A = jm.jobs.get(idA); out.bootState = A ? A.state : null;
    jm.jobs.set(idB, rec(idB)); const B = jm.jobs.get(idB);   // a run of this hub's own life
    for (let i = 0; i < 3; i++) { try { await jm._sweep(); } catch { } await sleep(60); }
    out.sweepAsksP = asksOf(wb.w.pid);   // r12779 B1: the wrapper's own ask alone — three passes read B from their listings
    // its policy's restart: armed by the end (state down, still wanted up — M.onServiceExit's backoff), never waited out here
    out.kept = { state: B.state, ended: !!B.runs[0].endedAt, desiredUp: B.desiredUp === true, runs: B.runs.length, spawns };
    const r = A ? jm.rm(A) : null; out.rm = (r && r.error) || '';
    out.removed = !jm.jobs.has(idA);
    for (const j of [A, B]) if (j && jm.jobs.has(j.id)) { try { jm.stop(j); } catch { } }
    const [sa, sb] = await Promise.all([ended(wa.w, out.adopted ? 8000 : 1000), ended(wb.w, out.adopted ? 8000 : 1000)]);
    out.stopped = { a: sa, b: sb };
  } finally { try { jm.shutdown(); } catch { } }
  for (const w of [wa.w, wb.w]) if (w.exitCode == null && w.signalCode == null) { endChild(w, 'SIGKILL', { group: true }); await ended(w, 3000); }   // this suite's own, by its handle
  return out;
}
/** an engine with no /proc (the stand-in root) over an empty folder; the hub's own start listed by the PHASE (its row); `afterCreate`
 *  is told once the create returned */
async function probeScene(JM, tag, { probeMs = PROBE_MS, afterCreate = null } = {}) {
  const dd = path.join(D, 'probe-' + tag); fs.mkdirSync(dd, { recursive: true });
  const logs = []; let spawns = 0;
  const jm = new JM({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], identityProbeMs: probeMs });
  jm._spawnRun = () => { spawns++; };   // the child COUNTED, never made
  const out = {};
  try {
    const t0 = Date.now();   // the boot starts the probe (M1): the boot and the create together never hold the loop for it
    jm.init();
    const r = jm.create({ kind: 'task', name: 'probe ' + tag, cmd: { argv: ['true'], cwd: dd }, owner: OWNER }, CALLER);
    out.createdIn = Date.now() - t0;
    if (afterCreate) await afterCreate();
    const job = r && r.job ? jm.jobs.get(r.job.id) : null;
    out.at = job ? { state: job.state, waitFor: job.waitFor || null, runs: job.runs.length } : { error: r && r.error };
    // r11763 (2): the wait's sentence the agent reads (the snapshot's waitWords) — the identity's; a storage wait's, the storage's
    if (job && job.state === 'waiting') {
      out.words = { identity: jm.snapshot(job, { author: true }).waitWords };
      job.waitFor = 'storage'; out.words.storage = jm.snapshot(job, { author: true }).waitWords; job.waitFor = 'identity';
    }
    out.answered = await until(() => !!jm._idAnswer, probeMs * 3 + 3000);
    out.answer = jm._idAnswer || null;
    await until(() => !!job && (spawns > 0 || job.state === 'failed'), 2000);
    out.after = job ? { state: job.state, runs: job.runs.length, spawns } : null;
    if (job && job.state === 'failed') { const p = jm.start(job, { caller: CALLER }); out.press = { error: (p && p.error) || '', code: (p && p.code) || null, runs: job.runs.length }; }
    out.said = logs.filter((l) => l.includes('B-8e39')).join(' | ');
  } finally { try { jm.shutdown(); } catch { } }
  return out;
}
/** its record as an earlier life left it (stopped inside its probe's window); this life's probe answers BEFORE the engine turns ready
 *  (its own re-ask returned early, the engine not ready): the boot's replay — _bootReplayOne's waiting branch — asks it again */
async function leftWaitingScene(JM, tag) {
  const dd = path.join(D, 'left-' + tag), id = `jb-8e39left${tag === 'real' ? 'a' : 'b'}`; fs.mkdirSync(dd, { recursive: true });
  fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify([{ id, kind: 'task', name: 'left waiting ' + tag, state: 'waiting', waitFor: 'identity', desiredUp: true, owner: {}, access: { view: 'all', control: 'all' }, cmd: { argv: ['true'], cwd: dd }, runs: [], createdAt: Date.now() - 60e3 }]));
  let spawns = 0; const out = {};
  const jm = new JM({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log() { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [], identityProbeMs: 2000 });
  jm._spawnRun = () => { spawns++; };
  try {
    jm._identityAnswer(); await jm._idProbe;   // the probe's reply stands before the boot
    out.before = { answered: !!jm._idAnswer && jm._idAnswer.ok, ready: !!jm.ready };
    jm.init();
    const job = jm.jobs.get(id);
    await until(() => spawns > 0, 2000);
    out.after = job ? { state: job.state, runs: job.runs.length, spawns } : null;
  } finally { try { jm.shutdown(); } catch { } }
  return out;
}
const { p, sR } = await phaseC;   // the hub's own row is phase C's until it ends
// PHASE A — the hub's own start ANSWERS: the hub over the stamp, the wait's words (red), the wake (red: the probe answers yes, the start
// still waits), the job left waiting
setRow(process.pid, {});
const [h, hR, wR, pR, l, lR] = await Promise.all([
  hubScene('real', NOPROC), hubScene('red', TIPSTAMP),
  probeScene(copyOf(VWORDS, "const waitWordsOf = (why) => VJ.waitWords(why);   /* RED: the tip's — the vault's words for every wait */", 'the wait\'s words', 'vault-words'), 'words-red'),
  probeScene(copyOf(WAKE, '', 'the probe\'s wake', 'no-wake'), 'wait-red'),
  leftWaitingScene(REAL, 'real'),
  leftWaitingScene(copyOf(BOOTWAIT, "    else if (false) { if (this._waitLive(job)) this._startAfter(job, 'boot',", 'the boot\'s waiting branch', 'no-boot-wait'), 'red'),
]);
// PHASE B — the hub's own start answers NOTHING: the refusal, and its red
setRow(process.pid, null);
const [q, qR] = await Promise.all([probeScene(REAL, 'none'), probeScene(copyOf(GATE, '', 'the identity gate', 'no-gate'), 'none-red')]);

console.log('§2 the hub over a stamp with U1\'s text — the boot adopts it, the sweep keeps a run of its own life, a removal is refused, the Stop ends it');
ok(U1_FORM(h.stamp) && h.adopted && h.bootState === 'up', 'B-8e39 §2 THE BOOT over U1\'s text (no /proc): the run is ADOPTED', { adopted: h.adopted, bootState: h.bootState });
ok(h.kept.state === 'up' && !h.kept.ended && h.kept.runs === 1 && h.kept.spawns === 0, 'B-8e39 §2 THE SWEEP over a run of this hub\'s own life: three ticks KEEP it — no end, no restart armed beside it', h.kept);
ok(/is still running/.test(h.rm) && !h.removed && h.stopped.a && h.stopped.b, `B-8e39 §2 a removal without --stop is refused while it runs («${h.rm.slice(0, 60)}»); the Stop ends each by its proven group`, { rm: h.rm, stopped: h.stopped });
ok(!!hR.stamp && !hR.stamp.lstart && !hR.adopted && hR.bootState === 'unverified' && hR.kept.ended && hR.kept.state === 'down' && hR.kept.desiredUp && hR.removed && !hR.stopped.a && !hR.stopped.b, 'RED (the tip\'s stamp: start 0, no text; its scenes formed: both wrappers run): at the boot the run reads «unverified», never adopted; the sweep ENDS the run of this life at its first tick and arms its policy\'s restart beside the one still running; a removal removes a running job; the Stop names nothing (the law above bites)', hR);

console.log('§3 the hub\'s probe never holds the loop — a start made while it is out waits and starts at its answer');
ok(p.createdIn < PROBE_MS / 2 && p.at.state === 'waiting' && p.at.waitFor === 'identity' && p.at.runs === 0 && p.answered && p.answer.ok && p.after.runs === 1 && p.after.spawns === 1, `B-8e39 §3 (M1) THE PROBE IS A CHILD: with the listing hanging past its ${PROBE_MS} ms bound the boot and the create answered in ${p.createdIn} ms (under half of it), its start WAITED (said) and started once at the probe's answer`, p);
ok(sR.createdIn >= PROBE_MS * 0.9, `RED (a synchronous ask planted, in a copy; its scene formed: the listing hangs): the boot and the create held the loop ${sR.createdIn} ms — the listing's bound (the law above bites)`, { createdIn: sR.createdIn });
ok(pR.at.state === 'waiting' && pR.answered && pR.answer.ok && pR.after.runs === 0 && pR.after.state === 'waiting', 'RED (the wake cut, in a copy; its scene formed: the start waited, the probe answered yes): the start waits for good (the law above bites)', pR);
ok(!!p.words && /^waiting: VibeSpace is still checking that this machine tells it when a program started/.test(p.words.identity || '') && /waits for its folder's storage/.test(p.words.storage || '') && !/[Vv]ault/.test(`${p.words.identity} ${p.words.storage}`), 'B-8e39 r11763 (2) A WAIT\'s SENTENCE BY WHAT IT WAITS FOR (ALSO CURED): the identity\'s for the identity, the storage\'s for the storage — never the vault\'s', p.words);
ok(!!wR.words && /[Vv]ault/.test(wR.words.identity || '') && /[Vv]ault/.test(wR.words.storage || ''), 'RED (the tip\'s words, in a copy; its scene formed: a start waiting for the identity): it and a storage wait are told to unlock the vault (the law above bites)', wR.words);

console.log('§4 the refusal by name');
{
  const WORDS = /^not started: this machine does not tell VibeSpace when a program started, and without that VibeSpace could not stop this job safely — nothing was started\. Run the job on a machine that tells it \(any Linux machine does\)$/;
  ok(q.answered && q.answer && q.answer.ok === false && q.after.state === 'failed' && q.after.runs === 0 && q.after.spawns === 0 && !!q.press && q.press.code === 'no-identity' && WORDS.test(q.press.error) && q.press.runs === 0, 'B-8e39 §4 (M4) NO START CAN BE READ: the start refused BY NAME — no run made, no child; a press after it refused at once, code no-identity, in a person\'s words', q);
  ok(!/\/proc|\bps\b|lstart|identity|probe/.test(q.press ? q.press.error : 'x'), 'B-8e39 §4 (M4) the refusal\'s words name no internal thing (what is missing, what the person can do)', q.press);
  ok(/no \/proc; ps -o lstart= of its own pid/.test(q.said), 'B-8e39 §4 the hub\'s journal names what the probe read (once)', q.said);
  ok(qR.answered && qR.answer && qR.answer.ok === false && qR.at.runs === 1, 'RED (the gate cut, in a copy; its scene formed: no start can be read): a run MADE that no stop could name (the law above bites)', qR);
  // the panel's words (M4): both presses word the code in the reader's language — en, zh and ja
  const PANEL = fs.readFileSync(path.join(ROOT, 'src/lib/jobs-panel.js'), 'utf8');
  const EN = 'Not started: this machine does not tell VibeSpace when a program started, and without that VibeSpace could not stop this job safely. Nothing was started — run the job on a machine that does (any Linux machine does).';
  const panelRows = PANEL.split('\n').filter((x) => x.includes("r.code === 'no-identity'") && x.includes(`t('${EN}')`)).length;
  const zh = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-zh.js'), 'utf8').includes(`${JSON.stringify(EN)}: `), ja = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-ja.js'), 'utf8').includes(`${JSON.stringify(EN)}: `);
  ok(panelRows === 2 && zh && ja, `B-8e39 §4 (M4) the panel words code no-identity on the start press AND the create (${panelRows} rows), in zh and ja too`, { panelRows, zh, ja });
}

console.log('§5 a job left waiting for the identity by an earlier life of the hub — asked again by the boot\'s replay');
ok(l.before.answered && !l.before.ready && l.after && l.after.runs === 1 && l.after.spawns === 1, 'B-8e39 r11763 (1) A JOB LEFT «waiting» FOR THE IDENTITY BY AN EARLIER LIFE: the probe answered before the engine turned ready, and the boot\'s replay asked it again — one run, one child', l);
ok(lR.before.answered && lR.after && lR.after.state === 'waiting' && lR.after.runs === 0, 'RED (the boot\'s waiting branch cut, in a copy; its scene formed: the probe answered first): the job waits for good with no read running (the law above bites)', lR);

// ════════ §7 主开发 r12779 F-B (M-B, r12790): NO PASS OF THE HUB STARTS A SYNCHRONOUS CHILD A RECORD ════════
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
const AGE_MS = 300, STAMP_OLD = 450;   // C2: the margin handed to these engines (listingAgeMs) — a stamp this much older than the ask is judged by its picture
const HANGA = path.join(D, 'listing-a-hangs'), HOLDA = path.join(D, 'listing-a-held');
const HANG_LISTING_MS = 1200;   // B6: the hanging listing's bound, handed to the engine (listingMs) — the loop must turn well inside it
const OTHER = 'yesterday at noon';   // t2: a start text of another shape

// B6 (a) A SWEEP OVER A LISTING THAT HANGS: the loop turns (a 100 ms timer fires well inside the listing's 1.2 s bound), no run is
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
  const w = await fbWorld(JM, tag, { n: 3, extra: { listingMs: 1000 } });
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
  const D0 = w.jm.jobs.get(idD), out = { formed, stamped: !!wd.stamp, d: !!D0.runs[0].endedAt, first: !!w.run(0).endedAt, said: w.logs.some((l) => l.includes(idD) && KEPT.test(l)) };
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
async function frameScene(text, tag) {
  const VJ = require(path.join(ROOT, 'src/vault-job.js'));
  const dir = path.join(D, 'frame-' + tag), bin = path.join(dir, 'data', 'bin'), c = path.join(dir, 'ctl'), ackFile = path.join(dir, 'acked'), marker = path.join(dir, 'ran');
  fs.mkdirSync(bin, { recursive: true }); fs.mkdirSync(c, { recursive: true, mode: 0o700 });
  fs.symlinkSync(path.join(ROOT, 'src'), path.join(dir, 'src'));   // the wrapper's reach of src/ (its masker, the frame's reader), as from its install
  const wrapper = path.join(bin, 'job-wrapper.js'); fs.writeFileSync(wrapper, text);
  const specPath = path.join(c, 'spec.1.json'), go = path.join(dir, 'go');
  fs.writeFileSync(specPath, JSON.stringify({ argv: ['sh', '-c', `echo ran > '${marker}'`], env: { PATH: process.env.PATH }, cwd: dir, kind: 'task', logCapBytes: 1 << 20, vault: [{ name: 'FB_VALUE', fd: VJ.FD_BASE }] }), { mode: 0o600 });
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
  return { ran: fs.existsSync(marker), first: asks[0] || null, asks: asks.length, stamp };
}

const [[fh, fhR, fl, fc, fk, fkR], [fa, faR, f4, f4R, f2t, f2tR, ff, ffR, f2p, fr, frR]] = await Promise.all([
  (async () => [   // CHAIN A — the whole listing's placed behaviour (`__A`): one scene at a time
    await hangScene(REAL, 'hang'),
    await hangScene(FBJ([[LIVEOF_HEAD, "    return this._verifyAlive(stamp);   /* RED: the tip's judge — a synchronous read a run */\n", 'the tip\'s poll judge'], NOACTREAD, ["const L = this._listingRoad() && (archiveDue ||", "const L = false && (archiveDue ||", 'no listing (the tip)']], 'fb-tip-judge'), 'hang-red', true),
    await lateScene(REAL, 'late'),
    await c1Scene(REAL, 'cut', { cut: true }),
    await c1Scene(REAL, 'lack', (w) => ({ lack: [process.pid, w.ws[0].w.pid] })),
    await c1Scene(FBJ([["PI.processListing({ timeoutMs: this.d.listingMs || LISTING_MS, control: process.pid })", "PI.processListing({ timeoutMs: this.d.listingMs || LISTING_MS })", 'the positive control']], 'fb-no-control'), 'lack-red', (w) => ({ lack: [process.pid, w.ws[0].w.pid] })),
  ])(),
  (async () => {   // CHAIN B — no placed listing: the acts, the refusals, the frame side by side; then the hub's row in turn (t2's probe, t3)
    const side = await Promise.all([
      actScene(REAL, 'act'), actScene(FBJ([NOACTREAD], 'fb-act-red'), 'act-red'),
      t4Scene(REAL, 'real'), t4Scene(FBJ([["    if (exit.refused === 'no_identity' && !job._stopRequested) this._wrapperRefused(job, run);", "    if (false) this._wrapperRefused(job, run);   /* RED: the hub's read of the wrapper's refusal cut */", 'the refusal\'s read']], 'fb-t4-red'), 'red'),
      wrapperScene('t2-real', NOPROC, { text: OTHER }),
      wrapperScene('t2-red', anchored(NOPROC, "    if (t && !(r && r.error) && LSTART_FORM.test(t)) return { starttime: null, lstart: t, lform: 'u' };", "    if (t && !(r && r.error)) return { starttime: null, lstart: t, lform: 'u' };   /* RED: the tip's — any text taken */", 'the tip\'s any text'), { text: OTHER }),
      frameScene(NOPROC, 'real'),
      frameScene(anchored(NOPROC, "const own0 = ownStartProc(), ownDeferred = own0 === null && !!VPLAN && !refusal;", "const own0 = ownStartProc(), ownDeferred = false;   /* RED: the tip's order */", 'the tip\'s order'), 'red'),
    ]);
    setRow(process.pid, { text: OTHER }); const probe = await PI.startReadable({ probeMs: 1000 }); setRow(process.pid, {});
    const r1 = await retryScene(REAL, 'retry');
    const r2 = await retryScene(FBJ([["        if (!a.ok && !a.answered) {", "        if (false) {   /* RED: the tip's — a failure kept for life */", 'the probe\'s failure']], 'fb-retry-red'), 'retry-red');
    return [...side, probe, r1, r2];
  })(),
]);

// r12875: C2's two scenes run ALONE, after both chains — its picture is its own engine's ask, counted (a red that did not form never passes as seen)
const f2 = await c2Scene(REAL, 'c2'), f2R = await c2Scene(FBJ([["    return Number.isFinite(at) && at > 0 && at < L.askedAt - (this.d.listingAgeMs ?? LISTING_AGE_MS) ? false : null;", "    return false;   /* RED: C2 cut — any stamp judged by any picture */", 'C2\'s age test']], 'fb-no-c2'), 'c2-red');
console.log('§7 r12779 F-B — one listing a pass, off the loop; C1; C2; the boot; an act\'s one read; t1 to t4');
ok(fh.turnAt > 0 && fh.turnAt < HANG_LISTING_MS / 2 && fh.passMs >= 900 && !fh.ended && fh.spawns === 0 && fh.said, `F-B B6 A LISTING THAT HANGS: the loop turns (a 100 ms timer fired at ${fh.turnAt} ms, inside the listing's 1.2 s bound; the pass took ${fh.passMs} ms), no run finalized, none started again, the run KEPT and said`, fh);
ok((fhR.turnAt === 0 || fhR.turnAt >= HANG_LISTING_MS / 2) && fhR.ended, `RED (the tip's synchronous judge, in a copy): no timer turned while the pass ran (${fhR.passMs} ms on the loop), and the live run was ENDED (a listing past its bound read as gone) — the law above bites`, fhR);
ok(!fl.mid.b && !fl.mid.c && !fl.b && fl.c, 'F-B B6 THE LISTING ANSWERS LATE: nothing judged while it is out; at its answer the live run is kept and the run whose wrapper ended is finalized', fl);
ok(!fc.a && !fc.b && !fc.c && fc.said, 'F-B C1 A LISTING CUT SHORT (one row, then its bound): NO answer — no run finalized (not even the one whose wrapper ended), each kept and said', fc);
ok(!fk.a && !fk.b && !fk.c, 'F-B C1 A LISTING THAT LACKS THE HUB\'s OWN ROW: NO answer — no run finalized', fk);
ok(fkR.a, 'RED (the positive control cut, in a copy): the answer lacking the hub\'s row and the live run\'s ENDS that live run — the law above bites', fkR);
ok(f2.formed && f2.stamped && !f2.d && f2.said && !f2.first, 'F-B C2 A WRAPPER THAT STAMPS WHILE A HELD LISTING FLIES (not in its picture) is KEPT for that pass, said; the run recorded before the ask judged alive', f2);
ok(f2R.formed && f2R.stamped && f2R.d, 'RED (C2 cut, in a copy): that run, absent from a picture taken before it stamped, is FINALIZED — the law above bites', f2R);
ok(fa.ok1 && fa.ok2 && fa.reads === 2, `F-B B3 AN ACT's ONE READ: two acts in two loop turns read the process ${fa.reads} times — one each, shared by its judge and its signal`, fa);
ok(faR.ok1 && faR.ok2 && faR.reads === 4, `RED (the tip's act, in a copy): the same two acts read ${faR.reads} times — the judge and the signal each`, faR);
ok(fr.failed && fr.mid && fr.mid.state === 'waiting' && fr.mid.waitFor === 'identity' && !fr.mid.kept && /checks again by itself/.test(fr.mid.words) && fr.after && fr.after.spawns === 1, 'F-B t3 A PROBE THAT FAILED IS NOT KEPT: the job waits, told it checks again by itself; with no press the sweep\'s pass asks again after the retry\'s bound, it answers, the job STARTS', fr);
ok(frR.after && frR.after.spawns === 0, 'RED (the tip\'s — the failure kept for the engine\'s life, in a copy): the job never starts — the law above bites', frR);
ok(f4.refused === 'no_identity' && f4.ended && /did not tell when its wrapper started/.test(f4.words), 'F-B t4 THE WRAPPER\'s OWN REFUSAL (exit.json refused no_identity) is said on the run BY NAME by the hub\'s judge', f4);
ok(f4R.refused === 'no_identity' && f4R.ended && !f4R.words, 'RED (the hub\'s read cut, in a copy): the run ends as an ordinary failed exit, nothing said — the law above bites', f4R);
const wrapForm = (/const LSTART_FORM = (\/[^\n]*\/);/.exec(WRAP) || [])[1] || '';
ok(REFUSED.test(f2t.log) && !f2t.ran && f2t.exit && f2t.exit.refused === 'no_identity' && f2t.asks === 3, 'F-B t2 A START TEXT OF ANOTHER SHAPE («' + OTHER + '») is NOT READ by the wrapper: asked three times, then not started by name (no_identity)', { log: f2t.log.slice(0, 160), asks: f2t.asks, exit: f2t.exit });
ok(f2tR.ran && !!f2tR.stamp && f2tR.stamp.lstart === OTHER, 'RED (the tip\'s — any text taken, in a copy): the job RAN under a stamp no listing of the hub could ever match — the law above bites', { stamp: f2tR.stamp });
ok(f2p.ok === false && f2p.answered === true, 'F-B t2 the hub\'s probe: a text of another shape is «not read» — an answered no, never a yes', f2p);
ok(wrapForm === String(PI.LSTART_FORM), 'F-B t2 ONE FORM: the wrapper\'s inline pattern IS the identity module\'s LSTART_FORM, character for character', { wrapForm, pi: String(PI.LSTART_FORM) });
ok(!!ff.first && ff.first.acked === true && ff.first.sockets === 0 && ff.ran && U1_FORM(ff.stamp), 'F-B t1 THE OWN-START READ COMES AFTER THE DRAIN AND THE CLOSE: the listing was asked after the frame\'s ACK, handed no socket; the job ran under U1\'s text', ff);
ok(!!ffR.first && ffR.first.acked === false, `RED (the tip's order, in a copy): the listing was asked BEFORE the frame's ACK, the descriptor still open (handed ${ffR.first ? ffR.first.sockets : '?'} socket(s): measured, said) — the law above bites`, ffR);
ok(h.bootAsksP === 1 && h.sweepAsksP === 1, 'F-B B2 / B1 the boot and three sweeps asked NO `ps -p` of a run (each wrapper\'s own ask alone): the boot set its record aside and judged it by ONE listing, the sweeps by theirs', { boot: h.bootAsksP, sweeps: h.sweepAsksP });

// B1 NOTHING ON A PROCESS FILE SYSTEM: the identity module's root back to the real /proc — a run of this life, two sweeps and an act:
// no listing asked, no act read handed, the engine's road reads «procfs»
{
  PI.setProcRoot(null);
  const counts = { listing: 0, readOnce: 0 }, L0 = PI.processListing, R0 = PI.readOnce;
  PI.processListing = (...a) => { counts.listing++; return L0(...a); }; PI.readOnce = (...a) => { counts.readOnce++; return R0(...a); };
  const dd = path.join(D, 'fb-procfs'); fs.mkdirSync(dd, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), '[]');
  const T0 = Date.now() - 500, id = 'jb-fbproc0', ctl = path.join(dd, 'job-logs', id, String(T0));
  const wp = await wrapperScene('fb-procfs', WRAP, {}, { argv: ['sleep', '30'], ctl, waitEnd: false });
  const e = fbEngine(REAL, dd);
  let road = null, passed = 0, sig = false;
  try {
    e.jm.init(); e.jm.jobs.set(id, fbRec(dd, id, T0, ctl));
    road = e.jm._listingRoad();
    for (let i = 0; i < 2; i++) { try { await e.jm._sweep(); passed++; } catch { } }
    sig = e.jm._signalWrapper(e.jm.jobs.get(id), 0);
  } finally { try { e.jm.shutdown(); } catch { } PI.processListing = L0; PI.readOnce = R0; }
  if (wp.w.exitCode == null && wp.w.signalCode == null) { endChild(wp.w, 'SIGKILL', { group: true }); await ended(wp.w, 3000); }
  ok(road === false && passed === 2 && sig === true && counts.listing === 0 && counts.readOnce === 0 && !!wp.stamp && Number(wp.stamp.starttime) > 0, 'F-B B1 ON A PROCESS FILE SYSTEM NOTHING CHANGES: the engine\'s road reads «procfs», two sweeps and an act ask NO listing and hand NO act read (its stamp\'s /proc start, as before)', { road, passed, sig, counts, starttime: wp.stamp && wp.stamp.starttime });
  PI.setProcRoot(NOWHERE);
}

// ════════ §6 r11763 (3): THE SEAM IS A SUITE's ALONE ════════
{
  // setProcRoot is exported from the module every kill rests on: no file of src/, data/bin/ or server.js calls it (a fixed-string count
  // of nought — the module's own definition aside); its positive control: this suite's own calls are counted by the same count
  const NEEDLE = 'setProcRoot(';
  const count = (t) => t.split(NEEDLE).length - 1, defs = (t) => t.split('function ' + NEEDLE).length - 1;   // a definition is no call (the module's, and a built device bundle's copy of it)
  const files = trackedFiles(ROOT, 'src', 'data/bin', 'server.js').map((f) => path.join(ROOT, f)).filter((f) => fs.existsSync(f));
  const callers = files.map((f) => { const t = fs.readFileSync(f, 'utf8'); return [path.relative(ROOT, f), count(t) - defs(t)]; }).filter(([, n]) => n !== 0);
  const defined = defs(fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8'));
  const own = count(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8'));
  ok(callers.length === 0 && defined === 1 && own >= 2, `B-8e39 r11763 (3) THE SEAM IS A SUITE's ALONE: no file of src/, data/bin/ or server.js calls setProcRoot (${files.length} tracked files read; a definition is no call) — its control: this suite's own calls counted ${own}`, { callers, defined, own });
}

for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'B-8e39 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
endHeld();
PI.setProcRoot(null);
report();
