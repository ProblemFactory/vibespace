#!/usr/bin/env node
// test-job-no-procfs-listing — row B-8e39's full round, F-B (主开发 r12779 M-B, r12790 C1–C3): no pass of the hub starts a synchronous
// child a record — one listing a pass off the loop, C1's whole and controlled answer, C2's picture of its ask, the boot's set-aside, an
// act's one read, t1 to t4, nothing on a process file system. Section 7.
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
const D = scratch('test-job-no-procfs-listing'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const NOWHERE = path.join(D, 'no-proc');   // never made: a process root that holds nothing (a machine with no /proc)
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const MJ = mutantCopies('test-job-no-procfs-listing', ROOT);
const CALLER = { conversationId: 'conv-np', sessionId: 'sess-np', sessionCreatedAt: 1, groups: new Set() };
const OWNER = { conversation: { backend: 'claude', id: 'conv-np' }, sessionId: 'sess-np', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] };

// ── what this suite started, held by handle (r11752 M3): ended by those handles alone, at its exit ──
const held = [];
const endHeld = () => { for (const c of held) endChild(c, 'SIGKILL', { group: true }); };   // the handle proves it (the kill law in a suite: scripts/lib/ends-by-identity.mjs)
process.on('exit', endHeld);
// 主开发 r15502: A GIVING-UP CLOCK stands over a FACT the scene waits for (a record written, a process ended, an ask that answered) — never the
// law's own span: a loaded machine takes seconds to start one child (read at a load of 55 to 60), a green run ends at the fact and is no slower
const GIVE_UP_MS = 30000;
const ended = (c) => until(() => c.exitCode != null || c.signalCode != null, GIVE_UP_MS);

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
// 主开发 r13812: THE ACT's ONE READ is one LISTING (PI.readOnce, `ps -A`: it names no number) — a synchronous act's reads are counted
// in this process while it runs (nothing else of the suite runs inside a synchronous call), beside the stand-in's count of `-p` asks
const listedDuring = (fn) => { let n = 0; const R0 = PI.readOnce; PI.readOnce = (...x) => { n++; return R0(...x); }; try { return [fn(), n]; } finally { PI.readOnce = R0; } };
const PATH0 = process.env.PATH || '/usr/bin:/bin';
PI.setProcRoot(NOWHERE);   // the judge's process root pointing nowhere: every read of the identity module in this process that names none
process.env.PATH = SB + ':' + PATH0;   // the hub's reads (psBirthEnv: PATH by name) and the wrapper's reach the stand-in first

// the wrapper as a machine with no /proc runs it: its stamp's process root pointing nowhere (one name, PROC)
const NOPROC = anchored(WRAP, "const PROC = '/proc';", `const PROC = ${JSON.stringify(NOWHERE)};`, 'the stamp\'s process root, nowhere');

/** THE WRAPPER STARTED BY THIS SUITE (held by its handle; its exec waits until its pid is in the listing's table, so the number the
 *  listing answers for is one this suite started, begun after its run began). → { w, ctl, stamp, exit, log, ran, asks } */
async function wrapperScene(tag, text, row, { argv = null, startReadMs = GIVE_UP_MS, ctl = null, waitEnd = true } = {}) {
  const dir = path.join(D, 'w-' + tag), c = ctl || path.join(dir, 'ctl'), marker = path.join(dir, 'ran');
  fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(c, { recursive: true, mode: 0o700 });
  const wrapper = path.join(dir, 'job-wrapper.js'); fs.writeFileSync(wrapper, text);
  const specPath = path.join(c, 'spec.1.json'), go = path.join(dir, 'go');
  fs.writeFileSync(specPath, JSON.stringify({ argv: argv || ['sh', '-c', `echo ran > '${marker}'`], env: { PATH: process.env.PATH }, cwd: dir, kind: argv ? 'service' : 'task', logCapBytes: 1 << 20, ...(startReadMs ? { startReadMs } : {}) }), { mode: 0o600 });
  const w = spawn('sh', ['-c', 'while [ ! -e "$1" ]; do sleep 0.01; done; shift; exec "$@"', 'sh', go, process.execPath, wrapper, c, specPath, '--proto=3'], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH, HOME: process.env.HOME || D, LANG: 'C' } });
  held.push(w);
  if (row) setRow(w.pid, row);
  fs.writeFileSync(go, '');
  await until(() => fs.existsSync(path.join(c, 'pid.json')) || w.exitCode != null, GIVE_UP_MS);
  if (waitEnd) await ended(w);
  const read = (p, j) => { try { const t = fs.readFileSync(p, 'utf8'); return j ? JSON.parse(t) : t; } catch { return j ? null : ''; } };
  return { w, ctl: c, stamp: read(path.join(c, 'pid.json'), true), exit: read(path.join(c, 'exit.json'), true), log: read(path.join(c, 'current.log')), ran: fs.existsSync(marker), asks: asksOf(w.pid) };
}

const { JobManager: REAL } = require(path.join(ROOT, 'src/jobs.js'));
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
const LIVEOF_HEAD = "    if (!stamp || !stamp.lstart || !this._listingRoad()) { const v = this._verifyAlive(stamp); if (v === null && run) run._unknownWhy = 'stat'; return v === null ? null : !!v; }   // 主开发 r15427: a stat not read is UNKNOWN here too, never «gone» (r15508: by that one read)\n";
const ACTREAD_HEAD = "    if (!stamp || !stamp.pid || !stamp.lstart || !this._listingRoad()) return undefined;\n";
const NOACTREAD = [ACTREAD_HEAD, "    return undefined;   /* RED: the tip's act — its judge and its signal each read */\n", 'the tip\'s act reads'];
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
  const end = async () => { try { e.jm.shutdown(); } catch { } for (const x of ws) if (x.w.exitCode == null && x.w.signalCode == null) { endChild(x.w, 'SIGKILL', { group: true }); await ended(x.w); } };
  return { ...e, dd, ws, ids, job: (i) => e.jm.jobs.get(ids[i]), run: (i) => e.jm.jobs.get(ids[i]).runs[0], end };
}
const AGE_MS = 150, STAMP_OLD = 250;   // C2: the margin handed to these engines (listingAgeMs) — a stamp this much older than the ask is judged by its picture
const HANGA = path.join(D, 'listing-a-hangs'), HOLDA = path.join(D, 'listing-a-held');
const HANG_LISTING_MS = 1200;   // B6: the hanging listing's bound, handed to the engine (listingMs) — the loop must turn well inside it (r13120 (1): 1.2 s again: the 100 ms timer has 500 ms of loop slack inside a half of it; only the green waits the bound)
const OTHER = 'yesterday at noon';   // t2: a start text of another shape

// B6 (a) A SWEEP OVER A LISTING THAT HANGS: the loop turns while the listing is out (a repeating timer sees the product's own flag), no run is
// finalized, none started again; said once. RED: the tip's synchronous judge (a `ps -p` a run, on the loop: it hangs too)
async function hangScene(JM, tag, red) {
  const w = await fbWorld(JM, tag, { extra: { listingMs: HANG_LISTING_MS } });
  await sleep(STAMP_OLD);
  fs.writeFileSync(HANGA, ''); setA({ hangWhile: HANGA });
  if (red) setRow(w.ws[0].w.pid, { hangWhile: HANGA });   // the tip asks this number itself: the same hang, on the loop
  const saidBefore = !!w.run(0)._unknownSaid;   // r14631 (a): said already by an earlier pass of the engine (then named, never «just now» again)
  // r14646 (2): THE LOOP TURNS WHILE THE LISTING IS OUT — a REPEATING timer notes every turn of the loop in which the product's own flag
  // (_listingChild: the child asked and not ended) is set; never one fixed shot (load can place a single shot before the ask: the record
  // reads come first). The single 100 ms shot is printed only (r14763: the red copy's hold is measured at its own judge, below)
  // 主开发 r14763 (1): THE HOLD MEASURED WHERE IT HAPPENS — the instance's own judge wrapped (the red copy's live read calls it): its calls
  // counted and its longest SYNCHRONOUS span kept on the monotonic clock (a green road that never calls it: no calls)
  let judgeCalls = 0, judgeHeldMs = 0; const va0 = w.jm._verifyAlive.bind(w.jm); w.jm._verifyAlive = (s) => { judgeCalls++; const a = performance.now(); try { return va0(s); } finally { judgeHeldMs = Math.max(judgeHeldMs, performance.now() - a); } };
  const t0 = Date.now(), m0 = performance.now(); let turnAt = 0, outTurns = 0, outFirstAt = 0; const tm = setTimeout(() => { turnAt = Date.now() - t0; }, 100);
  const iv = setInterval(() => { if (w.jm._listingChild) { outTurns++; if (!outFirstAt) outFirstAt = Date.now() - t0; } }, 20);
  await w.jm._sweep().catch(() => { });
  const passMs = Math.round(performance.now() - m0);   // r14763 (2): the pass's span on the monotonic clock (bounded from below only)
  clearTimeout(tm); clearInterval(iv); fs.rmSync(HANGA, { force: true }); setA(null); setRow(w.ws[0].w.pid, {});
  // 主开发 r14606 (B6, a whole-tree reader red under load): «SAID» IS THE KEPT SENTENCE OF WHATEVER REASON, ONCE — _keptUnknown says it in the
  // pass that judges the run, with the reason _liveOf gave (first, newer, stuck, or silent: «just now»); the run's journal lines and its reason
  // printed. A run the pass never judged (no reason set, nothing said) is a run KEPT AND NOT SAID: red by name (a product unit if ever red)
  const keptLines = w.logs.filter((l) => l.includes(w.ids[0]) && /its process could not be judged/.test(l));
  const out = { turnAt, outTurns, outFirstAt, passMs, judgeCalls, judgeHeldMs: Math.round(judgeHeldMs), ended: !!w.run(0).endedAt, spawns: w.spawns(), said: keptLines.length === 1, saidBefore, why: w.run(0)._unknownWhy || null, kept: keptLines.map((l) => l.slice(0, 240)), journal: w.logs.filter((l) => l.includes(w.ids[0])).slice(-4).map((l) => l.slice(0, 240)) };
  await w.end();
  return out;
}
// B6 (b) THE LISTING ANSWERS LATE: the runs are judged then — the live one kept, the one whose wrapper ended finalized
async function lateScene(JM, tag) {
  const w = await fbWorld(JM, tag, { n: 2, extra: { listingMs: GIVE_UP_MS } });
  endChild(w.ws[1].w, 'SIGKILL', { group: true }); await ended(w.ws[1].w);   // the second run's wrapper ended, by its handle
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
  const w = await fbWorld(JM, tag, { n: 3, extra: { listingMs: typeof A === 'function' ? GIVE_UP_MS : 600 } });   // the cut one is waited to its bound; one that lacks a row ANSWERS (r15502)
  endChild(w.ws[1].w, 'SIGKILL', { group: true }); await ended(w.ws[1].w);
  await sleep(STAMP_OLD);
  // r13120 (2): THE SCENE FORMED — its own engine asked a listing and that pass's answer held no rows (the cut, or the hub's row lacking): a pass
  // that asked none would keep every run too, and read green with nothing formed
  const a0 = asksA(); let got; const pl0 = w.jm._passListing.bind(w.jm); w.jm._passListing = () => pl0().then((L) => { got = L; return L; });
  const saidBefore = [0, 1, 2].map((i) => !!w.run(i)._unknownSaid);   // r14649: said already by an earlier pass of the engine (then named, never again)
  setA(typeof A === 'function' ? A(w) : A);
  await w.jm._sweep().catch(() => { });
  setA(null);
  // 主开发 r14649 (as B6's, r14606): «SAID» IS THE KEPT SENTENCE OF WHATEVER REASON, for THIS scene's runs BY THEIR IDS, each said ONCE (by this
  // pass, or named as said by an earlier pass of the engine with the reason it had then); each run's reason (_unknownWhy: this pass's, every run
  // with a stamp is judged by its listing) printed. A run with no reason set and nothing said is a run KEPT AND NOT SAID: red by name
  const runsSaid = [0, 1, 2].map((i) => { const kept = w.logs.filter((l) => l.includes(w.ids[i]) && /its process could not be judged/.test(l)); return { id: w.ids[i], why: w.run(i)._unknownWhy || null, said: kept.length, before: saidBefore[i], words: kept.map((l) => l.slice(0, 200)) }; });
  const out = { formed: asksA() - a0 >= 1 && !!got && !got.rows, stuck: !!(got && got.stuck), a: !!w.run(0).endedAt, b: !!w.run(1).endedAt, c: !!w.run(2).endedAt, said: runsSaid.every((r) => r.said === 1), lawful: runsSaid.every((r) => ['silent', 'stuck'].includes(r.why)), notSaid: runsSaid.filter((r) => !r.why && !r.said).map((r) => r.id), runsSaid };
  await w.end();
  return out;
}
// C2 A LISTING JUDGES ONLY WHAT WAS RECORDED BEFORE ITS ASK: a run whose wrapper STAMPS while a held listing flies (not in its picture)
// is KEPT for that pass. RED: C2's age test cut — that run finalized
async function c2Scene(JM, tag) {
  const w = await fbWorld(JM, tag, { extra: { listingMs: GIVE_UP_MS } });
  await sleep(STAMP_OLD);
  const a0 = asksA(); let own = 0; const pl0 = w.jm._passListing.bind(w.jm); w.jm._passListing = () => { own++; return pl0(); };
  fs.writeFileSync(HOLDA, ''); setA({ holdWhile: HOLDA });
  const p = w.jm._sweep();
  await until(() => own >= 1 && asksA() > a0, GIVE_UP_MS);   // the picture taken by ITS OWN engine's ask (this scene runs alone: no other engine asks)
  const formed = own === 1 && asksA() - a0 === 1;   // r12875: the one fact that forms it — exactly one picture, its own engine's
  const T1 = Date.now() - 100, idD = `jb-fb${tag}d`, ctlD = path.join(w.dd, 'job-logs', idD, String(T1));
  const wd = await wrapperScene(`fb-${tag}-d`, NOPROC, {}, { argv: ['sleep', '30'], ctl: ctlD, waitEnd: false });
  w.jm.jobs.set(idD, fbRec(w.dd, idD, T1, ctlD));
  await w.jm.pressReady(w.jm.jobs.get(idD));   // row B-1ec1 slice A (主开发 r14247): the pass awaits its runs' records BEFORE its listing — a run added after that point is judged by this pass only once its record answered (here: before the held pass resumes)
  fs.rmSync(HOLDA, { force: true });
  await p.catch(() => { });
  setA(null);
  const D0 = w.jm.jobs.get(idD), out = { formed, stamped: !!wd.stamp, d: !!D0.runs[0].endedAt, first: !!w.run(0).endedAt, said: w.logs.some((l) => l.includes(idD) && /could not be judged yet: it started after the last picture/.test(l)) };   // r12854 R6: «not judged YET», the run newer than the picture
  try { w.jm.shutdown(); } catch { }
  if (wd.w.exitCode == null && wd.w.signalCode == null) { endChild(wd.w, 'SIGKILL', { group: true }); await ended(wd.w); }
  await w.end();
  return out;
}
// B3 AN ACT's ONE READ: two acts on a live run in two loop turns (signal 0 — an existence ask: nothing is delivered), each ONE `ps -p`
// shared by its judge and its signal. RED: the tip's act (the judge and the signal each read)
async function actScene(JM, tag) {
  const w = await fbWorld(JM, tag);
  await w.jm.pressReady(w.job(0));   // row B-1ec1 slice A (主开发 r14247): the act's road reads an answered record (a press: pressReady; a pass: its pre-read)
  const pid = w.ws[0].w.pid, a0 = asksOf(pid);
  const [ok1, n1] = listedDuring(() => w.jm._signalWrapper(w.job(0), 0));
  await new Promise((r) => setImmediate(r));
  await new Promise((r) => setImmediate(r));
  const [ok2, n2] = listedDuring(() => w.jm._signalWrapper(w.job(0), 0));
  const out = { ok1, ok2, reads: asksOf(pid) - a0 + n1 + n2 };   // r13812: the act's listings, beside its `-p` asks (the red's)
  await w.end();
  return out;
}
// t3 A PROBE THAT FAILED IS ASKED AGAIN — no press: its three asks hang past its bound (a failure), the job WAITS (said: it checks again
// by itself), the sweep's pass asks it again after the retry's bound, it answers, the job starts. RED: the tip's — the failure kept for
// the engine's life (the job refused, never started)
async function retryScene(JM, tag) {
  setRow(process.pid, { hang: 99 });   // every ask of the first probe hangs, however late its child began (r15502)
  const dd = path.join(D, 'retry-' + tag); fs.mkdirSync(dd, { recursive: true });
  const e = fbEngine(JM, dd, { identityProbeMs: 200, identityRetryMs: 500 }, { probed: false });
  const out = {};
  try {
    e.jm.init();
    const r = e.jm.create({ kind: 'task', name: 'retry ' + tag, cmd: { argv: ['true'], cwd: dd }, owner: OWNER }, CALLER);
    const job = r && r.job ? e.jm.jobs.get(r.job.id) : null;
    out.failed = await until(() => !!e.jm._idFailedAt || !!e.jm._idAnswer, GIVE_UP_MS);
    setRow(process.pid, {}); e.jm.d.identityProbeMs = GIVE_UP_MS;   // it answers from here on: the pass's next probe is waited for its answer, never cut at 200 ms (r15502)
    out.mid = job ? { state: job.state, waitFor: job.waitFor || null, words: e.jm.snapshot(job, { author: true }).waitWords || '', kept: !!e.jm._idAnswer } : null;
    for (const t0 = Date.now(); Date.now() - t0 < GIVE_UP_MS && !(job && (e.spawns() > 0 || job.state === 'failed'));) { await sleep(150); try { await e.jm._sweep(); } catch { } }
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
  const e = fbEngine(JM, dd, { listingMs: GIVE_UP_MS });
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
  fs.writeFileSync(specPath, JSON.stringify({ argv: ['sh', '-c', `echo ran > '${marker}'`], env: { PATH: process.env.PATH }, cwd: dir, kind: 'task', logCapBytes: 1 << 20, startReadMs: GIVE_UP_MS, vault: vault || [{ name: 'FB_VALUE', fd: VJ.FD_BASE }] }), { mode: 0o600 });
  const w = spawn('sh', ['-c', 'while [ ! -e "$1" ]; do sleep 0.01; done; shift; exec "$@"', 'sh', go, process.execPath, wrapper, c, specPath, '--proto=3'], { detached: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe'], env: { PATH: process.env.PATH, HOME: process.env.HOME || D, LANG: 'C' } });
  held.push(w);
  setRow(w.pid, { ackFile });
  const ch = w.stdio[3]; ch.on('error', () => { });
  ch.on('data', (b) => { if (b.includes(VJ.ACK)) { try { fs.writeFileSync(ackFile, ''); } catch { } } });
  ch.end(VJ.encodeFrame([{ name: 'FB_VALUE', value: Buffer.from('fb-made-up-value') }]));   // the hub writes the frame and ends its side
  fs.writeFileSync(go, '');
  await ended(w);
  if (w.exitCode == null && w.signalCode == null) { endChild(w, 'SIGKILL', { group: true }); await ended(w); }
  let stamp = null; try { stamp = JSON.parse(fs.readFileSync(path.join(c, 'pid.json'), 'utf8')); } catch { }
  const asks = chanOf(w.pid);
  let exit = null; try { exit = JSON.parse(fs.readFileSync(path.join(c, 'exit.json'), 'utf8')); } catch { }
  return { ran: fs.existsSync(marker), first: asks[0] || null, asks: asks.length, stamp, exit, pidAsks: asksOf(w.pid) };
}

const [[fh, fhR, fl, fc, fk, fkR], [fa, faR, f4, f4R, f2t, f2tR, ff, ffR, f2p, fr, frR]] = await Promise.all([
  (async () => [   // CHAIN A — the whole listing's placed behaviour (`__A`): one scene at a time
    await hangScene(REAL, 'hang'),
    await hangScene(FBJ([[LIVEOF_HEAD, "    return this._verifyAlive(stamp) === true;   /* RED: the tip's judge — a synchronous read a run, and a read that did not answer taken for gone */\n", 'the tip\'s poll judge'], NOACTREAD, ["const L = this._listingRoad() && (archiveDue ||", "const L = false && (archiveDue ||", 'no listing (the tip)']], 'fb-tip-judge'), 'hang-red', true),
    await lateScene(REAL, 'late'),
    await c1Scene(REAL, 'cut', { cut: true }),
    await c1Scene(REAL, 'lack', (w) => ({ lack: [process.pid, w.ws[0].w.pid] })),
    await c1Scene(FBJ([["PI.processListing({ timeoutMs: bound, control: process.pid, killSignal: 'SIGKILL' })", "PI.processListing({ timeoutMs: bound, killSignal: 'SIGKILL' })", 'the positive control']], 'fb-no-control'), 'lack-red', (w) => ({ lack: [process.pid, w.ws[0].w.pid] })),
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
    setRow(process.pid, { text: OTHER }); const probe = await PI.startReadable({ probeMs: GIVE_UP_MS }); setRow(process.pid, {});
    const r1 = await retryScene(REAL, 'retry');
    const r2 = await retryScene(FBJ([["        if (!a.ok && !a.answered) {", "        if (false) {   /* RED: the tip's — a failure kept for life */", 'the probe\'s failure']], 'fb-retry-red'), 'retry-red');
    return [...side, probe, r1, r2];
  })(),
]);

// r12875: C2's two scenes run ALONE, after both chains — its picture is its own engine's ask, counted (a red that did not form never passes as seen)
T('§7 C2 alone');
const f2 = await c2Scene(REAL, 'c2'), f2R = await c2Scene(FBJ([["    return Number.isFinite(at) && at > 0 && at < L.askedAt - age ? false : unknown('newer');", "    return false;   /* RED: C2 cut — any stamp judged by any picture */", 'C2\'s age test']], 'fb-no-c2'), 'c2-red');
console.log('§7 r12779 F-B — one listing a pass, off the loop; C1; C2; the boot; an act\'s one read; t1 to t4');
// r14631 (a): the reason must be one A HANG can lawfully give (silent: «just now»; stuck: the last look not ended) — said once, or said already by
// an earlier pass of the engine (named); (b) r14646 (2): THE LOOP TURNED WHILE THE LISTING WAS OUT — at least one turn in which the product's
// own flag said the child was asked and not ended (an asynchronous listing gives one by construction; a listing held on the loop gives none) —
// never a single shot a loaded machine can place before the ask. (c) 主开发 r14763 (2): THE PASS WAITED FOR THE LISTING's BOUND — its span, on the
// monotonic clock, at least half that bound: a bound FROM BELOW on a span the product's own timer ends (load can only lengthen it; a product that
// cut the hanging listing early would read under it)
if (!fh.why && !fh.said) ok(false, `F-B B6 A LISTING THAT HANGS: A RUN KEPT AND NOT SAID — the pass never judged the run (no reason set, nothing said): a person would not be told`, fh);
else ok(fh.outTurns >= 1 && fh.passMs >= HANG_LISTING_MS / 2 && !fh.ended && fh.spawns === 0 && fh.said && ['silent', 'stuck'].includes(fh.why), `F-B B6 A LISTING THAT HANGS: the loop turned while the listing was out (${fh.outTurns} such turns seen, the first at ${fh.outFirstAt} ms; the pass took ${fh.passMs} ms), no run finalized, none started again, the run KEPT (this pass's reason: ${fh.why}) and its sentence said once${fh.saidBefore ? ' (by an earlier pass of the engine, with the reason that pass had)' : ' (by this pass)'}`, fh);
// 主开发 r14754 / r14763 (1) (4), the train's hosted red (run 50803377467): THE RED COPY IS JUDGED WHERE ITS HOLD HAPPENS — the copy's live read
// calls the instance's own judge (_verifyAlive → PI.aliveIdentity → psOf → psSync: one bounded synchronous `ps -p`); the scene wraps it and keeps
// its longest synchronous span on the monotonic clock: «ran at least once, held at least the ps's own bound less one millisecond, and the live
// run ENDED»; NOT FORMED by name where it never ran. The bound is read by name from psSync's own line, and the pin below says the judge's
// one-number read goes through psSync (a later edit cannot leave a stale bound read in silence). The single 100 ms shot is printed only
const PI_SRC = fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8');
const SYNC_PS_MS = (() => { const m = PI_SRC.match(/function psSync\(args[^\n]*\n[^\n]*\n\s*return spawnSync\('ps', args, \{ encoding: 'utf8', timeout: (\d+)/); return m ? Number(m[1]) : 0; })();
ok(!!SYNC_PS_MS && /function psOf\(pid[^\n]*\n[^\n]*\n\s*const r = psSync\(\['-o', 'stat=', '-o', 'lstart=', '-p'/.test(PI_SRC), `r14763 (4) THE BOUND READ BY NAME: psSync holds the synchronous ps's bound (${SYNC_PS_MS} ms), and the judge's one-number read (psOf) goes through psSync`, { SYNC_PS_MS });
if (!SYNC_PS_MS) ok(false, 'NOT FORMED — the synchronous ps\'s bound is not found in psSync (src/proc-identity.js): the red copy is not judged', {});
else if (!fhR.judgeCalls) ok(false, 'NOT FORMED — the red copy\'s synchronous judge never ran (no call of the instance\'s _verifyAlive): its hold is not measured', fhR);
else ok(fhR.judgeHeldMs >= SYNC_PS_MS - 1 && fhR.ended, `RED (the tip's synchronous judge, in a copy): its own judge held the loop ${fhR.judgeHeldMs} ms (${fhR.judgeCalls} call(s)) — the synchronous ps's whole bound (${SYNC_PS_MS} ms) — and the live run was ENDED (a listing past its bound read as gone) — the law above bites`, fhR);
ok(!fl.mid.b && !fl.mid.c && !fl.b && fl.c, 'F-B B6 THE LISTING ANSWERS LATE: nothing judged while it is out; at its answer the live run is kept and the run whose wrapper ended is finalized', fl);
// r14649: each run's kept sentence by its id, of whatever reason, said once; this pass's reason one a listing with no answer lawfully gives (silent:
// «just now»; stuck: the cut child not yet ended at its bound and settle) — a run with no reason set and nothing said is named red
if (fc.formed && fc.notSaid.length) ok(false, `F-B C1 A LISTING CUT SHORT: A RUN KEPT AND NOT SAID (${fc.notSaid.join(', ')}) — the pass never judged it (no reason set, nothing said): a person would not be told`, fc);
else ok(fc.formed && !fc.a && !fc.b && !fc.c && fc.said && fc.lawful, `F-B C1 A LISTING CUT SHORT (one row, then its bound): NO answer — no run finalized (not even the one whose wrapper ended), each KEPT (this pass's reasons: ${fc.runsSaid.map((r) => r.why).join(', ')}) and its sentence said once (${fc.runsSaid.map((r) => r.before ? 'by an earlier pass, with the reason it had then' : 'by this pass').join('; ')})`, fc);
ok(fk.formed && !fk.a && !fk.b && !fk.c, 'F-B C1 A LISTING THAT LACKS THE HUB\'s OWN ROW: NO answer — no run finalized', fk);
ok(fkR.a, 'RED (the positive control cut, in a copy): the answer lacking the hub\'s row and the live run\'s ENDS that live run — the law above bites', fkR);
ok(f2.formed && f2.stamped && !f2.d && f2.said && !f2.first, 'F-B C2 A WRAPPER THAT STAMPS WHILE A HELD LISTING FLIES (not in its picture) is KEPT for that pass, said «not judged YET: it started after the last picture» (r12854 R6); the run recorded before the ask judged alive', f2);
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

T('§7 nothing on a procfs');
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
  if (wp.w.exitCode == null && wp.w.signalCode == null) { endChild(wp.w, 'SIGKILL', { group: true }); await ended(wp.w); }
  ok(road === false && passed === 2 && sig === true && counts.listing === 0 && counts.readOnce === 0 && !!wp.stamp && Number(wp.stamp.starttime) > 0, 'F-B B1 ON A PROCESS FILE SYSTEM NOTHING CHANGES: the engine\'s road reads «procfs», two sweeps and an act ask NO listing and hand NO act read (its stamp\'s /proc start, as before)', { road, passed, sig, counts, starttime: wp.stamp && wp.stamp.starttime });
  PI.setProcRoot(NOWHERE);
}

for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 1, label: 'B-8e39 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
endHeld();
PI.setProcRoot(null);
T('end'); console.log('§T where the seconds go (ms, each section\'s own): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
