#!/usr/bin/env node
// test-cli-config-status-off-loop's ⑫, ⑬ AND ⑬b (r4014: THE LATE MARK), MOVED VERBATIM TO THE HEAVY TIER (B-7e49, lane bl-tests-a,
// 主开发 r5905): ⑫ the REAL child-starter process with one planted change faults while its status child is late (a FIFO the real
// helper's read waits on), then a healthy home — the next look sees the child gone in /proc and reads fresh, no restart; its RED
// control (the mark falls only by the late-exit event) looks to the end of its bound; ⑬ a late child whose end cannot be seen holds
// the look by its own code and is let go at its bound; ⑬b the starter faulted after it started the child. Their seconds are the
// scenes' own bounds and the real starter's (4.2 + 1.5 s of the fast file's 14.5 s in the never-lined profile e7abebbf6). Everything
// below is test-cli-config-status-off-loop.mjs's own text, in its order, but this head and the scratch and copy names (this suite's
// own). The fast file pins that this one holds the moved scenes (§T there).
// Run: node scripts/test-cli-config-status-late.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratch('cli-config-status-late');   // test-cli-config-status-off-loop.mjs's ROOT, under this suite's own name
fs.mkdirSync(ROOT, { recursive: true });
const MC = mutantCopies('cli-config-status-late', REPO);   // its copy set, under this suite's own name
const KEEP = setInterval(() => {}, 60000);   // the runner's and the status's bound timers are unref'd (a hub's loop is alive anyway)
const SYNC_REL = 'src/server/harness-config-sync.js', HL_REL = 'src/server/hooks-late.js';
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const harnesses = require(path.join(REPO, 'src/harnesses/index.js'));
const { createCliConfigRunner } = require(path.join(REPO, 'src/server/cli-config-runner.js'));
const HELPER = path.join(REPO, 'data', 'bin', 'vibespace-hook-register.mjs');

const mkHome = (name) => { const h = path.join(ROOT, name); fs.mkdirSync(path.join(h, '.claude'), { recursive: true }); fs.writeFileSync(path.join(h, '.claude', 'settings.json'), JSON.stringify({ cleanupPeriodDays: 36500 }, null, 2) + '\n'); return h; };
const mkSync = (modPath, home, extra) => require(modPath).create({ serverSetting: () => undefined, harnesses, adapterRegistry: { get: () => null }, activeSessions: new Map(), hookRegistrationSafe: () => true, home, helperPath: HELPER, log: () => {}, warn: () => {}, ...extra });
const NEEDLE = 'transcriptRetentionDays';

// a starter the leg answers by hand: an apply run answers at once (nothing written), each --status run waits for the leg
const HC = require(path.join(REPO, 'src/harness-config.js'));
const cfg = (state) => HC.formatReceiptLines([{ harness: 'claude', key: NEEDLE, state, current: state === 'applied' ? 36500 : null, want: 36500, reason: state === 'missing' ? 'will-create' : null }]);
function handStarter(onStatus) {
  const st = { runs: 0, held: [] };
  st.run = (cmd, args) => { if (args.includes('--status')) { st.runs++; return onStatus(st); } return Promise.resolve({ started: true, code: 0, stdout: '', stderr: '' }); };
  return st;
}
const mkHand = (modPath, st, extra = {}) => { const home = mkHome(`home-hand-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`); const runner = createCliConfigRunner({ starter: st, helperPath: HELPER, home, timeoutMs: 5000, journal: () => {}, warn: () => {} }); return mkSync(modPath, home, { runner, ...extra }); };

// ── ⑫ the starter faults while a status child is late ──
console.log('⑫ r4014: THE LATE MARK FALLS BY A FACT — a status child past its bound, then THE STARTER\'s FAULT (its end never told), then a healthy home: a fresh read, no restart');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CS = require(path.join(REPO, 'src/server/child-starter.js'));
const PROC_REL = 'src/server/child-starter-proc.js';
// the REAL starter process with ONE planted change: at a run's bound it does not end the child (as a read asleep in the kernel
// outlives SIGKILL) and then the starter itself ends — so the REAL child-starter.js's fault() drops the settled entry without its
// late-exit call (its `else pending.delete(id)`), and the child's end, when it comes, is told to no one
const HOLDS = MC.write(PROC_REL, anchored(src(PROC_REL), "if (termFirst) { try { c.kill('SIGTERM'); } catch { } graceT = setTimeout(() => { graceT = null; if (done) return; try { c.kill('SIGKILL'); } catch { } endOwnGroup(c); }, termFirst); } else { try { c.kill('SIGKILL'); } catch { } endOwnGroup(c); } send({ id, ev: 'timeout', overflow, signal: termFirst ? 'SIGTERM' : 'SIGKILL' }); }", "held.delete(id); send({ id, ev: 'timeout', overflow }); setTimeout(() => process.exit(0), 100); }", 'a child that outlives its kill, then the starter ends'), 'proc-holds-then-ends');
async function faultLeg(modPath) {
  const home = mkHome(`home-fault-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const file = path.join(home, '.claude', 'settings.json');
  fs.rmSync(file); execFileSync('mkfifo', [file]);   // a home that does not answer: the real helper's read of this file waits
  const said = [];
  const starter = CS.createChildStarter({ script: HOLDS, guardMs: 300, log: { warn: (l) => said.push(String(l)) } });
  const runner = createCliConfigRunner({ starter, helperPath: HELPER, home, timeoutMs: 600, journal: () => {}, warn: () => {} });
  const S = mkSync(modPath, home, { runner, statusMs: 5000, statusFreshMs: 0, statusBackoffMs: 50, warn: (l) => said.push(String(l)) });
  // the home heals: the read that waited gets its file and ends — and nobody tells the hub (also in the finally: a leg that throws
  // leaves no helper waiting on the FIFO)
  let healed = false;
  const heal = async () => { for (let i = 0; i < 100 && !healed; i++) { try { const fd = fs.openSync(file, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); try { fs.writeSync(fd, JSON.stringify({ cleanupPeriodDays: 36500 })); } finally { fs.closeSync(fd); } healed = true; } catch { await sleep(20); } } };
  let a = null, b = null, faults = 0;
  try {
    a = await S.cliConfigStatus();   // past its bound: the starter says «timeout», the child lives on, then the starter ends
    for (let i = 0; i < 100 && !(starter.stats().faults > 0); i++) await sleep(20);
    await sleep(100);
    faults = starter.stats().faults;
    b = await S.cliConfigStatus();   // the child is still there (its read still waits): held, by its code
  } finally { await heal(); }
  await sleep(50);
  fs.rmSync(file); fs.writeFileSync(file, JSON.stringify({ cleanupPeriodDays: 36500 }, null, 2) + '\n');
  let c = null, looks = 0;
  for (; looks < 15; looks++) { c = await S.cliConfigStatus(); if (c && c.unread === null) break; await sleep(150); }
  return { a, b, c, looks, faults, healed, said, kc: (c && c.receipts || []).find((r) => r.key === NEEDLE) };
}
const s12 = await faultLeg(path.join(REPO, SYNC_REL));
ok(!!(s12.a && s12.a.unreadCode === 'timed-out' && s12.faults >= 1 && s12.b && s12.b.unreadCode === 'status-out' && s12.healed && s12.c && s12.c.unread === null && s12.kc && s12.kc.state === 'applied' && s12.said.some((l) => /its end was never told by the starter \(its starter ended first\), seen in \/proc; the status is read again$/.test(l))),
  '⑫ the starter faulted while its status child was late (the end never told): the child still there holds the look («status out»); once it has ended the next look SEES it gone in /proc, says so once, and reads fresh — no restart', { a: s12.a && s12.a.unreadCode, faults: s12.faults, b: s12.b && s12.b.unreadCode, healed: s12.healed, c: s12.c && s12.c.unreadCode, looks: s12.looks, kc: s12.kc && s12.kc.state, said: s12.said.slice(-3) });
const EVENT_ONLY = MC.write(SYNC_REL, anchored(src(SYNC_REL), 'if (lateMarks.size > 0) return seeLate().then(', 'if (lateMarks.size > 0) return Promise.resolve(null).then(', 'the mark falls only by the late-exit event'), 'status-event-only');
const r12 = await faultLeg(EVENT_ONLY);
ok(!!(r12.healed && r12.c && r12.c.unreadCode === 'status-out'), 'RED (the mark falls only by the starter\'s late-exit event — the drop without the call): the home is healthy and every look still says «not known now»', { c: r12.c && r12.c.unreadCode, looks: r12.looks });

// ── ⑬ a late child whose end cannot be seen ──
console.log('⑬ r4014: A LATE CHILD WHOSE END CANNOT BE SEEN (the starter named no pid) holds the look by its own code, said once, and is LET GO past its bound');
async function unseenLeg(modPath) {
  const said = [];
  const st = { runs: 0, run: (cmd, args) => { if (!args.includes('--status')) return Promise.resolve({ started: true, code: 0, stdout: '', stderr: '' }); st.runs++; return Promise.resolve(st.runs === 1 ? { timedOut: true } : { started: true, code: 0, stdout: cfg('applied'), stderr: '' }); } };
  const S = mkHand(modPath, st, { statusMs: 3000, statusFreshMs: 0, statusBackoffMs: 50, statusLateLetGoMs: 400, warn: (l) => said.push(String(l)) });
  const a = await S.cliConfigStatus();
  await sleep(120);
  const b = await S.cliConfigStatus(), b2 = await S.cliConfigStatus();
  const runsB = st.runs;
  await sleep(450);
  const c = await S.cliConfigStatus();
  return { a, b, b2, c, runsB, runs: st.runs, unseenSaid: said.filter((l) => /\(late-unseen\)/.test(l)).length, letGo: said.filter((l) => /could not be seen to end \(the starter named no pid for it\) — let go after/.test(l)).length };
}
const s13 = await unseenLeg(path.join(REPO, SYNC_REL));
ok(!!(s13.a && s13.a.unreadCode === 'timed-out' && s13.b && s13.b.unreadCode === 'late-unseen' && /its end cannot be seen \(the starter named no pid for it\) — it is let go \d+ s from now$/.test(s13.b.unread || '') && s13.b2 && s13.b2.unreadCode === 'late-unseen' && s13.runsB === 1 && s13.unseenSaid === 1 && s13.letGo === 1 && s13.c && s13.c.unread === null && s13.runs === 2),
  '⑬ a late child the hub cannot see: the looks say so by their own code (the journal once), no second helper meanwhile; past its bound it is let go, said once, and the next look reads fresh', { a: s13.a && s13.a.unreadCode, b: s13.b && s13.b.unread, runsB: s13.runsB, unseenSaid: s13.unseenSaid, letGo: s13.letGo, c: s13.c && s13.c.unreadCode, runs: s13.runs });
// ⑬b (its read's S3): the STARTER faulted after it had started the child (its answer: unknown, with the pid) — the child was never
// ended at its bound and may live on: it is counted as a late child, so no second helper starts beside it once the backoff ends
async function faultedLeg(modPath) {
  const st = { runs: 0, run: (cmd, args) => { if (!args.includes('--status')) return Promise.resolve({ started: true, code: 0, stdout: '', stderr: '' }); st.runs++; return Promise.resolve({ unknown: true, why: 'a planted starter fault', pid: process.pid }); } };
  const S = mkHand(modPath, st, { statusMs: 3000, statusFreshMs: 0, statusBackoffMs: 50 });
  const a = await S.cliConfigStatus();
  await sleep(150);
  const b = await S.cliConfigStatus();
  return { a, b, runs: st.runs };
}
const s13b = await faultedLeg(path.join(REPO, SYNC_REL));
ok(!!(s13b.a && s13b.a.unreadCode === 'starter-unknown' && s13b.b && s13b.b.unreadCode === 'status-out' && s13b.runs === 1), '⑬b a starter that faulted after starting the child (unknown, with its pid): the child is counted — after the backoff no second helper starts beside it', { a: s13b.a && s13b.a.unreadCode, b: s13b.b && s13b.b.unreadCode, runs: s13b.runs });
const NO_FAULTED = MC.write(SYNC_REL, anchored(src(SYNC_REL), "else if (r && r.code === 'starter-unknown' && Number(r.pid) > 0 && !exited) mark = markLate(Number(r.pid));", '', 'a faulted starter\'s child not counted'), 'status-no-faulted');
const r13b = await faultedLeg(NO_FAULTED);
ok(!!(r13b.runs === 2), 'RED (a faulted starter\'s started child not counted): a second helper starts beside it once the backoff ends', { runs: r13b.runs, b: r13b.b && r13b.b.unreadCode });
const NO_LET_GO = MC.write(SYNC_REL, anchored(src(SYNC_REL), "if (mono() - m.since >= letGoBound()) { dropLate(m, 'let-go', unseen); return null; }", '', 'no let-go'), 'status-no-let-go');
const r13 = await unseenLeg(NO_LET_GO);
ok(!!(r13.c && r13.c.unreadCode === 'late-unseen' && r13.runs === 1), 'RED (no let-go): a late child the hub cannot see holds the status «not known now» for the hub\'s life', { c: r13.c && r13.c.unreadCode, runs: r13.runs });

clearInterval(KEEP);
report();
