#!/usr/bin/env node
// B-47e2 — the local discovery sweep's FS facts from device #0, flag-gated.
// PARITY: with a synthetic HOME (locks + transcripts + a resumed session's
// tail-id case), the sweep's output through the DEVICE snapshot must equal
// the local scan's output. LATENCY: the snapshot round trip is metered and
// must come in under the sweep's own 4.5s cache TTL by a wide margin.
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { PI } from './lib/ends-by-identity.mjs';   // B-a2fc slice A2: the agent's own birth record, read as the process it names
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };

// synthetic HOME with two projects, three transcripts, one live "claude" lock
// B-a2fc slice A2 (主开发 r15040, slice A1's form): the roots are minted by scratchDir under /tmp and STAMPED with this run's record; the
// end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under each home, the WHOLE
// scratch root, by the agent's own birth record (endDaemonsAndWait), then removes the folders. Until then this suite ended with
// dm.stop() alone, which closes the link: its agent was left running at EVERY run. The homes and folders of the signal road's two
// children (the last section) join the same lists
const homes = [], folders = [];
process.on('exit', () => { for (const h of homes) { try { endDaemonsAndWait(h); } catch { } } for (const d of folders) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
const home = scratchDir('ldisc'), dataDir = scratchDir('ldisc-data');
homes.push(home); folders.push(home, dataDir);
process.env.HOME = home;
process.env.VIBESPACE_AGENTD_ROOT = path.join(home, 'agentd-root');
const { DeviceManager } = require(REPO + '/src/agentd/client.js');
const managerOf = () => new DeviceManager({ dataDir, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
// THE CHILD OF THE SIGNAL ROAD's LEG: it starts its agent, says its folders, and waits for the signal — «armed» with the end above as it
// stands, «unarmed» with the three listeners taken off again (this suite's form before the slice: a signal ends it with no end run)
const HOLD = process.env.VS_LDISC_HOLD || '';
if (HOLD) {
  if (HOLD === 'unarmed') for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.removeAllListeners(sig);
  await managerOf().connect();
  console.log('HELD ' + JSON.stringify({ home, dataDir }));
  await new Promise(() => { setInterval(() => { }, 1000); });
}
const projA = path.join(home, '.claude', 'projects', '-work-alpha');
const projB = path.join(home, '.claude', 'projects', '-work-beta');
const SID1 = '11111111-1111-4111-8111-111111111111';
const SID2 = '22222222-2222-4222-8222-222222222222';
const SID3 = '33333333-3333-4333-8333-333333333333';
const rec = (sid, text) => JSON.stringify({ type: 'user', sessionId: sid, timestamp: new Date().toISOString(), cwd: '/work/alpha', message: { role: 'user', content: [{ type: 'text', text }] } }) + '\n';
fs.mkdirSync(projA, { recursive: true }); fs.mkdirSync(projB, { recursive: true });
fs.writeFileSync(path.join(projA, SID1 + '.jsonl'), rec(SID1, 'alpha conversation one'));
fs.writeFileSync(path.join(projA, SID2 + '.jsonl'), rec(SID2, 'alpha conversation two'));
fs.writeFileSync(path.join(projB, SID3 + '.jsonl'), rec(SID3, 'beta conversation'));
// A live lock claiming SID1. THE FIXTURE MUST BE A REAL BINARY NAMED `claude`
// (B-3185 r3): this suite's whole point is that the DEVICE snapshot and the
// LOCAL sweep answer identically, and the two ask "is this pid claude?" through
// different rungs — the local sweep takes `isLockClaude`'s no-procStart
// fallback (which is why this lock fixture carries no numeric `procStart`)
// while the device path runs the shared executable predicate (discovery-facts
// pidLooksClaude → src/cli-identity.js isCliProcess: argv[0] / interpreter
// operand / /proc/exe).
//   WHICH RUNG THAT FALLBACK TAKES CHANGED ON 2026-09-09, and the parity claim
// did not: on a machine WITH a procfs it now asks `isCliProcess` too (pure file
// reads, zero forks — a per-lock `ps` on the /api/sessions sweep is the 11-17 s
// event-loop block userW's pod took after every create and kill), and only
// where there is no /proc at all does it reach the `ps -o comm=` twin
// `isProcessClaudeAsync`. So on THIS box the two paths now agree by
// construction, which would make the parity assert below vacuous as a twin
// gate — §1b therefore drives the surviving `comm` rung DIRECTLY on the same
// live fixture and demands the same verdict.
//   THE NAME IN THAT SENTENCE WAS STALE FOR SIX COMMITS (r5, review defect 2):
// it named the SYNC twin B-3185 r4 DELETED (that name is deliberately not
// spelled anywhere above — the guard below asserts no module defines it and
// this note never says it) — and it glossed
// `comm` as "the name of the file that was EXEC'd", which r4 measured to be
// false as an identity claim: comm is 15 bytes the process may set for itself
// (node renames its own main thread to `MainThread`, so an npm-installed
// `node …/claude-code/cli.js` answers NO), matched here as a SUBSTRING (so
// `claude-keeper` answers YES). Both errors point the next reader at a rule the
// campaign retired, on the page that explains why the twin is allowed to
// survive — so the names are now DRIFT-GUARDED a few lines below.
// The surviving twin is discovery-only: it decides whether a card reads
// RUNNING, never who receives a SIGTERM (every kill path asks THE identity).
// On real processes the two rungs agree exactly — measured on the dev box, 16
// of 4277 processes, both rules, the same 16 — and THIS ASSERTION IS THAT
// TWIN'S PARITY GATE, so the fixture has to be a shape that occurs in
// production. The old fixture (`#!/bin/sh` script named claude) was not: the
// kernel gives the sh process argv[0] `/bin/sh` while `comm` stays `claude`, so
// it passed the local rung and failed the executable one — an artifact pinning
// a disagreement that no real install produces (and a wrapper script's lock
// file names the CHILD's pid anyway). A COPY of /bin/sh named `claude` gives
// comm `claude` AND argv[0] `<home>/claude`; a symlink would not (node renames
// its own comm to `MainThread`, and /bin/sleep can be a uutils multi-call
// binary that dispatches on argv[0]). It blocks on an empty stdin pipe, so it
// needs no child.

// ── DRIFT GUARD FOR THE PARAGRAPH ABOVE (r5, review defect 2) ──────────────
// A comment that names a deleted identity function is not cosmetic here: this
// file is the page that argues WHY a second spelling of "is this pid claude?"
// is allowed to exist, so a stale name in it is an invitation to re-add the
// rule B-3185 retired. Every identity function the note names must be DEFINED
// in one of the three modules the note attributes them to, and the deleted sync
// twin must be nameable nowhere — not in the note, not in session-store's code.
const IDENT_MODULES = ['src/session-store.js', 'src/cli-identity.js', 'src/discovery-facts.js'];
const identSrcs = IDENT_MODULES.map((rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'));
const identDefines = (n) => identSrcs.some((s) => new RegExp(`function ${n}\\b`).test(s));
const selfSrc = fs.readFileSync(new URL(import.meta.url), 'utf8');
const noteSrc = selfSrc.slice(selfSrc.indexOf('// A live lock claiming SID1.'), selfSrc.indexOf('// \u2500\u2500 DRIFT GUARD'));
const namesInNote = [...new Set([...noteSrc.matchAll(/\b(is[A-Z]\w+|pidLooks\w+)\b/g)].map((m) => m[1]))];
ok(noteSrc.length > 400 && namesInNote.length >= 3 && verdictOf(namesInNote.every(identDefines)),
  `every identity function the note above names is really DEFINED in one of ${IDENT_MODULES.join(' / ')} (${namesInNote.join(', ')})`,
  { named: namesInNote, undefinedOnes: namesInNote.filter((n) => !identDefines(n)) });
const codeOnly = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
ok(!/isProcessClaude\b(?!Async)/.test(noteSrc) && !/isProcessClaude\b(?!Async)/.test(codeOnly(identSrcs[0])),
  'the SYNC twin that B-3185 r4 deleted is named neither in the note above nor in session-store\'s code');
// NEGATIVE CONTROL: the verbatim pre-r5 sentence, so the two asserts above are
// shown to FIRE on the drift they name rather than being vacuously true.
const STALE_NOTE = '// LOCAL sweep reads `ps -o comm=` (session-store\n// isProcessClaude: the name of the file that was EXEC\'d)';
ok(gateOf(/isProcessClaude\b(?!Async)/.test(STALE_NOTE)) && !identDefines('isProcessClaude') && verdictOf(identDefines('isProcessClaudeAsync')),
  'NEGATIVE CONTROL: the pre-r5 sentence names `isProcessClaude`, which no module defines any more — while the name the note now uses IS defined');

const { execFileSync, spawn } = require('child_process');
const fakeClaude = path.join(home, 'claude');
fs.copyFileSync(fs.realpathSync('/bin/sh'), fakeClaude); fs.chmodSync(fakeClaude, 0o755);
const child = spawn(fakeClaude, ['-c', 'read x'], { detached: false, stdio: ['pipe', 'ignore', 'ignore'] });
fs.mkdirSync(path.join(home, '.claude', 'sessions'), { recursive: true });
fs.writeFileSync(path.join(home, '.claude', 'sessions', child.pid + '.json'),
  JSON.stringify({ pid: child.pid, sessionId: SID1, cwd: '/work/alpha', startedAt: new Date().toISOString() }));

// ── §1b THE `comm` TWIN'S OWN PARITY GATE (2026-09-09). Until this date the
// sweep's answer for a lock with no `procStart` WAS `ps -o comm=`, so the
// sweep-vs-device parity assert below doubled as this twin's gate. It no
// longer does — on a procfs machine `isLockClaude` asks `isCliProcess` first
// (a per-lock fork on the /api/sessions sweep was the 11-17 s event-loop block
// userW's pod took after every create and kill), so the two paths would agree
// here by construction and the twin would drift unwatched. Drive it directly,
// on the SAME live fixture, and demand the same verdict.
{
  const store = require(REPO + '/src/session-store.js');
  const ident = require(REPO + '/src/cli-identity.js');
  const viaComm = await store.isProcessClaudeAsync(child.pid);
  const viaExe = ident.isCliProcess(child.pid, 'claude');
  ok(viaComm === true && viaExe === true,
    `the \`comm\` twin and THE identity agree on the live fixture (comm=${viaComm}, exe=${viaExe}) — the no-/proc rung is still watched`);
}

// the route module with a controllable flag + a stub hosts.device(null)
const sessionsMod = require(REPO + '/src/routes/sessions.js');
const dm = managerOf();
await dm.connect();

let flag = false;
const ctx = {
  activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { },
  createSessionMessages: () => ({}), BUFFERS_DIR: dataDir, PERMISSION_MODES: [],
  execFileSync, hosts: { device: async () => dm }, accounts: null, sessionAuth: () => ({}),
  serverSetting: (k) => (k === 'agentd.localDiscovery' ? flag : undefined),
};
sessionsMod.setup(ctx);
// drive the router's GET /api/sessions handler directly
const call = () => new Promise((resolve, reject) => {
  const layer = sessionsMod.router.stack.find((l) => l.route?.path === '/api/sessions');
  const req = { query: { rebuild: '1' } };   // the sweep's -cure: every call asks for a FRESH sweep and waits for it (a list in hand is no longer answered after a bounded wait for these parity legs)
  // B-891e: the route sends the sweep's bytes (res.type + res.set + res.send) — read back as JSON; a status() then send is an error
  let code = 200;
  const res = { json: (b) => resolve(b), status: (c) => { code = c; return res; }, type: () => res, set: () => res, send: (b) => { if (code !== 200) return reject(new Error(String(b))); try { resolve(JSON.parse(Buffer.isBuffer(b) ? b.toString('utf8') : String(b))); } catch (e) { reject(e); } } };
  layer.route.stack[0].handle(req, res).catch?.(reject);
});

const strip = (list) => list.filter((s) => s.backend === 'claude').map((s) => ({
  id: s.sessionId, status: s.status, cwd: s.cwd, name: s.name, pid: s.pid || null,
})).sort((a, b) => a.id.localeCompare(b.id));

const ttl = () => new Promise((r) => setTimeout(r, 4700)); // the sweep caches 4500ms — a same-window second call is served from cache and would make parity VACUOUS
flag = false;
const local = await call();
await ttl();
flag = true;
const snapMetrics = []; const hadMetric = global.__vsMetric;
global.__vsMetric = (name, v) => { if (name === 'local-disc-snap-ms') snapMetrics.push(v); try { hadMetric?.(name, v); } catch { } };   // r4: set only when the device's snapshot was taken
const t0 = Date.now();
const dev = await call();
const devUsed = snapMetrics.length;
const devMs = Date.now() - t0;
// the sweep's -cure r3 (its read r2, M2): a FRESH sweep built THIS answer — with a list in hand any failed rebuild serves the
// last list (the local one), so without this the parity below compared the local list with itself
const fresh = (since) => sessionsMod.sweepFails().fails === 0 && ((sessionsMod.sweepStats() || {}).at || 0) >= since;
const devFresh = fresh(t0);
await ttl();

ok(gateOf(Array.isArray(local.sessions)) && local.sessions.length >= 3, `local scan sees the 3 transcripts (${local.sessions?.length})`);
const L = strip(local.sessions), D = strip(dev.sessions);
const parity = JSON.stringify(L) === JSON.stringify(D);
ok(verdictOf(parity), `PARITY: device-facts sweep === local sweep (${L.length} sessions)`);
if (!parity) console.log('LOCAL:', JSON.stringify(L), '\nDEVICE:', JSON.stringify(D));
ok(gateOf(devFresh) && devUsed >= 1, `the device-facts answer is a FRESH sweep of its own (0 failed sweeps, its stats stamped after the call began) built FROM the device's snapshot (${devUsed} taken) — never the local list served again (${devMs}ms)`);
const s1 = D.find((x) => x.id === SID1);
ok(gateOf(s1) && s1.status !== 'stopped' && s1.pid === child.pid, `the live lock claims its transcript through device facts (${s1?.status})`);
ok(devMs < 4000, `device-facts sweep latency ${devMs}ms — under the sweep's own cache TTL`);

// RED CONTROL (r3): a device whose snapshot holds a null transcript entry passes the route's shape check and throws in the sweep —
// the gate (fresh AND the same list) must turn red, where the r2 gate (parity + devMs > 0) stayed green on the local list
{
  const real = ctx.hosts.device;
  let asked1 = 0, asked2 = 0;   // rule (b): each control proves its stand-in was ASKED (the route reached the device) before its verdict
  ctx.hosts.device = async () => ({ discoverySnapshot: async () => { asked1++; return { jsonls: [null], locks: [] }; } });
  const t1 = Date.now();
  const bad = await call();
  const badFresh = fresh(t1), badSame = JSON.stringify(strip(bad.sessions || [])) === JSON.stringify(L);
  ctx.hosts.device = real;
  ok(asked1 >= 1 && !badFresh, `RED CONTROL (its stand-in asked ${asked1}×) — a device snapshot holding a null entry (it passes the route's shape check, then throws in the sweep): the FRESH half turns the gate red (fresh ${badFresh}, the same list ${badSame}; r2's gate saw only the local list: green)`);
  ctx.hosts.device = async () => ({ discoverySnapshot: async () => { asked2++; throw new Error('the daemon could not take its snapshot (a stand-in)'); } });
  const n0 = snapMetrics.length, t2 = Date.now(); await ttl(); const lost = await call();
  ctx.hosts.device = real;
  ok(asked2 >= 1 && snapMetrics.length === n0 && gateOf(fresh(t2)) && JSON.stringify(strip(lost.sessions || [])) === JSON.stringify(L), `RED CONTROL (its stand-in asked ${asked2}×) — a device whose snapshot fails falls back to the local scan (fresh, the same list): only the USED half (${snapMetrics.length - n0} snapshots taken) turns the gate red`);
  await ttl();
}

global.__vsMetric = hadMetric;
// fallback: kill the daemon → flag-on sweep still answers (local fallback)
try { await dm.stop?.(); } catch { }
const fb = await call();
ok(gateOf(Array.isArray(fb.sessions)) && strip(fb.sessions).length === L.length, 'daemon down ⇒ flag-on sweep falls back to the local scan');

try { child.kill(); } catch { }

// ── THE AGENT ENDS WITH THE SUITE (B-a2fc slice A2, 主开发 r15040): judged by the agent's OWN birth record (<root>/state/agentd.birth:
// its number, its start, its boot) — that very process, never a number alone
const agentOf = (h) => { try { const b = JSON.parse(fs.readFileSync(path.join(h, 'agentd-root', 'state', 'agentd.birth'), 'utf8')); return PI.identityFromToken(Number(b.pid), String(b.start || ''), String(b.boot || '')); } catch { return null; } };
const stands = (id) => !!id && PI.aliveIdentity(id) === true;
{
  const agent = agentOf(home), stood = stands(agent);
  ok(verdictOf(stood), `RED CONTROL: after dm.stop() — the whole end this suite had — the agent its root's birth record names still runs (stop closes the link, never the agent)`);
  const end = endDaemonsAndWait(home);
  ok(gateOf(agent) && gateOf(end.pids.includes(agent.pid)) && gateOf(end.gone) && !stands(agent), `the end names that agent by its birth record, and it is gone (${end.pids.length} ended${end.killed ? ', by the hard signal' : ''})`);
}
// THE SIGNAL ROAD: this suite run as a child that only starts its agent and waits, then SIGTERM through the child's own handle. A gate's
// timeout ends a suite this way, and no line at the suite's end runs then
{
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const signalled = async (how) => {
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, VS_LDISC_HOLD: how }, stdio: ['ignore', 'pipe', 'inherit'] });
    const ended = new Promise((r) => c.once('exit', (code, sig) => r(sig || code)));
    let out = ''; c.stdout.on('data', (d) => { out += d; });
    const held = () => { const m = /^HELD (\{.*\})$/m.exec(out); return m ? JSON.parse(m[1]) : null; };
    for (let i = 0; i < 600 && !held() && c.exitCode === null && c.signalCode === null; i++) await sleep(50);   // bounded: 30 s
    const at = held();
    if (at) { homes.push(at.home); folders.push(at.home, at.dataDir); }   // whatever this leg finds, the one end above takes them too
    const agent = at && agentOf(at.home), up = stands(agent);
    c.kill('SIGTERM');
    const how2 = await Promise.race([ended, sleep(15000).then(() => 'still running after 15 s')]);
    if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL');
    return { at, agent, up, ended: how2, after: stands(agent), left: at ? [at.home, at.dataDir].filter((d) => fs.existsSync(d)).length : null };
  };
  const A = await signalled('armed');
  ok(gateOf(A.up) && A.ended === 1 && !A.after && A.left === 0, `THE SIGNAL ROAD: SIGTERM with its agent up ⇒ the recorded agent is gone and both folders are removed (up ${A.up}, ended ${A.ended}, the agent stands ${A.after}, folders left ${A.left})`);
  const U = await signalled('unarmed');
  ok(gateOf(U.up) && U.ended === 'SIGTERM' && verdictOf(U.after), `RED CONTROL: the same step with no listener armed (this suite's form before the slice) leaves its agent running (up ${U.up}, ended ${U.ended}, the agent stands ${U.after}, folders left ${U.left})`);
  const swept = U.at ? endDaemonsAndWait(U.at.home) : { pids: [], gone: false };
  ok(gateOf(U.agent) && gateOf(swept.pids.includes(U.agent.pid)) && gateOf(swept.gone) && !stands(U.agent), `…and this suite ends that agent by its own birth record (${swept.pids.length} ended)`);
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
