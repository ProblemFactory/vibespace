#!/usr/bin/env node
// H2 «THE STORM SCENE» (lane bl-tests-a, 主开发 r6975 / r6982; the design memo of the heap incident, §H2) — THE GATE THAT WOULD
// HAVE SEEN THE INCIDENT of 2.369.425: on one fleet instance with very many live conversations the hub died of its memory bound
// about a minute after every start, sixteen times in a row, and no suite of the tree could have seen it. A page's attach makes the
// hub read the conversation's whole tail and rebuild its history (src/ws-handler.js: the warm, the read, rebuildHistory); a page
// that comes back re-attaches every window at once; reads run two at a time and rebuilds one at a time, so the read tails pile up,
// waiting — past the bound.
// THE SCENE (heavy, serial — one row of exactly one tier): a scratch hub through scripts/hub-boot.mjs (one minted root, its own data
// folder and HOME, the tree's stand-in CLI behind a launcher, VS_NO_REAL_CLI, sign-in off); N live claude chat conversations made by
// the hub's OWN create frames (a real dtach + chat wrapper + stand-in each); the hub killed alone; while it is down every transcript
// grown past 34 MiB, and helpers marked running in M side files with helper transcripts of a stated size; the hub started again
// under a STATED heap bound (a node flag — never a ulimit); a page-shaped socket attaches EVERY window in ONE tick.
// r6998 (the instance's own log): every one of the sixteen dying starts held BOTH parts — the tails' pile AND the helper watch's pass
// (a hold naming readOnce at the restore's re-arm timers, +5 s / +20 s); the one start that lived had the tails alone and reached its
// bound by a hair. So the scene keeps TWO SETS of live conversations — the TAILS (large transcripts, no helper) and the HELPER PARENTS
// (small transcripts, helpers marked running with large helper transcripts) — and judges each part alone and both together.
// IT JUDGES (a) THE PILE — THE SCENE FIRST (r7221: the start a real hub meets is the first start after growth): both parts, the
// hotfix's two seams as the tree ships them — lane bl-chat-a's VIBESPACE_LOAD_LINE and lane bl-chat-c's VIBESPACE_HELPER_REARM
// (r7008) ⇒ alive after every window answered `attached`, the sign-in page answering throughout; then THE CONTROL: the two seams
// with the word off (the release's road) and BOTH parts ⇒ the hub DIES of its bound — the runtime's own end (signal SIGABRT: Node's
// form of the shell's 134) and its own words («Reached heap limit … JavaScript heap out of memory») in the hub's log — before every
// window is answered; then each part ALONE on the release's road ⇒ alive. On 2.369.427 (no seam) the scene dies as the control
// does: RED BY DESIGN there — that reading is the control the scene judges the cure by.
// EVERY JUDGED START IS A FIRST START BY CONSTRUCTION (r7221): before each start every transcript and every helper transcript is
// written afresh (the same sizes, new bytes) — no warm-up, no start that meets what an earlier start left.
// AT ANY DEATH the dead hub's own log is printed (its lines naming the restore, the helper watch, the load line, the loop's holds;
// then the runtime's last words — its last collections, its fatal line, its native stack) and the death's cause REPORTED: the step
// it died in, the heap before the tails, the frames the allocation failed under — the death judged, its cause never judged or smoothed.
// (b) THE HELPER DOOR — reported, never judged here (lane bl-chat-c's unit judges it): the bytes and the count of the helper frames
// the page is sent (`subagent-message`, the `sub-*` ops) and the hub's longest loop hold (its own [loop-hold] lines).
// NOT A RACE: the death is made by SIZE under the suite's own bound; every wait is on a fact (every window answered, or the hub's own
// exit); a HARNESS ceiling only ends a wait that never comes and is never the verdict. Its reading never depends on the hour or load.
// THE SECOND LOOK (the memo's law): a parent heap flag replaces the read lanes' own hard limit (the transcript worker's
// resourceLimits — docs/kb-file-structure.md), so the scene is not production's exact shape: one more start with NO flag is reported
// (alive or dead, its peak resident memory), never judged.
// THE ENDS: the hub and everything carrying its HOME are ended by hub-boot BY IDENTITY (pid + start read again); this suite signals
// only its own sampler, by its handle. It refuses to start in a container (PID 1 not an init system) and below the memory it needs.
import { execSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, vncEnv } from './scratch.mjs';
import { endRooted, mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
// THE SIZES (r6975: the lane's to find on the release with margin on both sides — the ladder's reading is the line's)
const NT = 12;             // THE TAILS: live conversations over large transcripts, no helper
const MIB = 36;            // each tail's transcript, MiB (past 34 MiB, the incident's large tails)
const NH = 4;              // THE HELPER PARENTS: live conversations over small transcripts (1 MiB), each with helpers marked running
const HPER = 6;            // helpers marked running in each parent's side file
const HELPER_MIB = 16;     // each helper transcript, MiB
const BOUND_MB = 896;      // the stated heap bound (--max-old-space-size; V8's own limit then reads about 1088 MiB)
const N = NT + NH;
const LADDER = null;       // a probe (never the gate): [[set, marks, bound|null], …] — each a start on the release's road, its heap read
const ANSWER_CEIL_MS = 240000;   // HARNESS: ends a wait for answers that never come (never the verdict)
const SAMPLE_MS = 500, PROBE_TIMEOUT_MS = 5000;
const S = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T_START = Date.now(), END_BY = T_START + 18 * 60e3, left = () => END_BY - Date.now();

// ── the guard: a container or too little memory refused in one line, the machine said ──
const pid1 = (() => { try { return fs.readFileSync('/proc/1/comm', 'utf8').trim(); } catch { return '?'; } })();
const memAvailGiB = (() => { try { return Number(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576; } catch { return 0; } })();
const NEED_GIB = 1 + (BOUND_MB / 1024) * 1.6 + N * 0.1;
console.log(`machine: ${os.cpus().length} cores, ${Math.round(os.totalmem() / 2 ** 30)} GiB, ${memAvailGiB.toFixed(1)} GiB available, PID 1 «${pid1}», node ${process.version}`);
console.log(`the scene: ${NT} tails × ${MIB} MiB; ${NH} helper parents × ${HPER} helpers × ${HELPER_MIB} MiB; a ${BOUND_MB} MB heap bound${LADDER ? ' · THE PROBE (each part\'s peak, no bound)' : ''}`);
if (!['systemd', 'init'].includes(pid1)) { console.log(`REFUSED — PID 1 is «${pid1}», not an init system: a container (a pod hosts a person's hub); this scene runs on the first test machine or the box`); process.exit(2); }
if (memAvailGiB < NEED_GIB) { console.log(`REFUSED — ${memAvailGiB.toFixed(1)} GiB available, under the ${NEED_GIB.toFixed(1)} GiB this scene needs`); process.exit(2); }

// ── ONE minted root (scripts/hub-boot.mjs): the scratch worktree and the HOME; the conversations' folders lie OUTSIDE it (discovery
// and the usage walk skip a «vs-» scratch folder — src/fixture-guard.js), removed by an exit listener registered before the mint ──
// r7314 (3): made by mkdtemp (never a pid's name, never another run's folder). It stays OUTSIDE the minted root on purpose: every
// path under the root is a «vs-» fixture path, and the hub skips such a project folder (src/session-store.js and
// src/usage-walker.js through src/fixture-guard.js isFixtureProjectDir), so the boot would read less than a real hub does — the
// reason test-boot-resume-shape keeps its folders outside too. It holds only the four empty project folders (every transcript lives
// under the root's HOME); the exit listener removes it, and a SIGKILLed run leaves those four empty folders, counted by the gate.
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'storm-work-'));
process.on('exit', () => { try { fs.rmSync(WORK, { recursive: true, force: true }); } catch { } });
const root = mintRoot('storm');
const wt = path.join(root, 'wt'), HOME = path.join(root, 'home'), OUT = path.join(root, 'out'), BIN = path.join(root, 'bin');
for (const d of [HOME, OUT, BIN]) fs.mkdirSync(d, { recursive: true });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const BUF = path.join(wt, 'data', 'session-buffers');

// ── transcripts: claude's JSONL (a turn = a prompt, a Read tool_use, its ~6 KB result, an answer) — test-boot-resume-shape's form ──
const POOL = crypto.randomBytes(1 << 16).toString('base64');
const words = (n) => { const i = Math.floor(Math.random() * (POOL.length - n)); return POOL.slice(i, i + n); };
const hex = (n) => crypto.randomBytes(Math.ceil(n / 2)).toString('hex').slice(0, n);
const cwdDir = (cwd) => cwd.replace(/[/._]/g, '-');   // src/session-store.js cwdToProjectDir
function writeTranscript(file, sid, cwd, bytes, extra = {}) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const fd = fs.openSync(file, 'w'); let n = 0, parent = null, k = 0; const tBase = Date.now() - 86400e3;
  const rec = (o) => { const u = crypto.randomUUID(); const l = S({ parentUuid: parent, isSidechain: false, userType: 'external', cwd, sessionId: sid, version: '2.1.308', gitBranch: 'main', uuid: u, timestamp: new Date(tBase + (k++) * 1500).toISOString(), ...extra, ...o }) + '\n'; parent = u; return l; };
  while (n < bytes) {
    const tu = 'toolu_' + hex(24), f = `${cwd}/src/f${k}.js`;
    const chunk = rec({ type: 'user', message: { role: 'user', content: words(300) } })
      + rec({ type: 'assistant', requestId: 'req_' + hex(24), message: { id: 'msg_' + hex(24), type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id: tu, name: 'Read', input: { file_path: f } }], stop_reason: 'tool_use', usage: { input_tokens: 12, cache_read_input_tokens: 40000, output_tokens: 90 } } })
      + rec({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tu, content: words(6000) }] }, toolUseResult: { type: 'text', file: { filePath: f, numLines: 120 } } })
      + rec({ type: 'assistant', requestId: 'req_' + hex(24), message: { id: 'msg_' + hex(24), type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text: words(900) }], stop_reason: 'end_turn', usage: { input_tokens: 8, cache_read_input_tokens: 46000, output_tokens: 300 } } });
    fs.writeSync(fd, chunk); n += Buffer.byteLength(chunk);
  }
  fs.closeSync(fd); return n;
}
const CWDS = Array.from({ length: 4 }, (_, i) => path.join(WORK, `project-${i}`));
const convs = Array.from({ length: N }, (_, i) => { const cwd = CWDS[i % CWDS.length]; fs.mkdirSync(cwd, { recursive: true }); const sid = crypto.randomUUID(); return { i, sid, cwd, part: i < NT ? 'tail' : 'parent', name: `storm ${i + 1}`, file: path.join(HOME, '.claude', 'projects', cwdDir(cwd), sid + '.jsonl') }; });
for (const c of convs) writeTranscript(c.file, c.sid, c.cwd, 200e3);   // small at the setup: the setup hub carries no pile

// ── the stand-in as CLAUDE_CMD (answers the boot probes, else the stand-in) ──
const STAND_IN = path.join(repo, 'scripts/fixtures/claude-stand-in-cli.cjs');
const launcher = path.join(BIN, 'claude');
fs.writeFileSync(launcher, `#!/bin/sh\ncase "$1" in --version) echo "2.1.308 (Claude Code) stand-in"; exit 0;; --help) echo "Usage: claude [options]"; exit 0;; esac\nexec ${S(process.execPath)} ${S(STAND_IN)} "$@"\n`, { mode: 0o755 });

// ── THE SIGN-IN SAMPLER: its own process, GET /login every 500 ms on a fixed clock, each answer's time; a refused connection said ──
const SAMPLER = path.join(OUT, 'sampler.cjs');
fs.writeFileSync(SAMPLER, `const http = require('http'); const fs = require('fs');
const [port, out, every] = [Number(process.argv[2]), process.argv[3], Number(process.argv[4])]; const rows = [];
const save = () => { try { fs.writeFileSync(out + '.tmp', JSON.stringify(rows)); fs.renameSync(out + '.tmp', out); } catch { } };
const ask = () => { const at = Date.now(), row = { at, ms: null, status: null, err: null }; rows.push(row);
  const req = http.get({ host: '127.0.0.1', port, path: '/login', timeout: 60000, agent: false }, (res) => { row.status = res.statusCode; row.ms = Date.now() - at; res.resume(); });
  req.on('timeout', () => { row.err = 'timeout 60 s'; req.destroy(); }); req.on('error', (e) => { if (row.ms == null) row.err = e.code || e.message; }); };
ask(); setInterval(ask, every); setInterval(save, 250); process.on('SIGTERM', () => { save(); process.exit(0); });
`);
// THE HEAP WATCH (a preload of the hub, never its code): the main thread reads its own V8 heap every 100 ms (cheap, no write) and posts
// the peaks to a worker of its own, which writes them off the hub's loop — the bound is on THIS heap, so the reading is of this heap
const HEAPWATCH = path.join(OUT, 'heapwatch.cjs');
fs.writeFileSync(HEAPWATCH, `if (require('worker_threads').isMainThread && process.env.STORM_HEAP_OUT) {
const v8 = require('v8'); const { Worker } = require('worker_threads');
const w = new Worker("const { parentPort, workerData } = require('worker_threads'); const fs = require('fs'); parentPort.on('message', (m) => { try { fs.writeFileSync(workerData + '.tmp', JSON.stringify(m)); fs.renameSync(workerData + '.tmp', workerData); } catch { } });", { eval: true, workerData: process.env.STORM_HEAP_OUT }); w.unref();
let peak = 0, peakTotal = 0; setInterval(() => { const s = v8.getHeapStatistics(); if (s.used_heap_size > peak) peak = s.used_heap_size; if (s.total_heap_size > peakTotal) peakTotal = s.total_heap_size; w.postMessage({ peak, now: s.used_heap_size, peakTotal, limit: s.heap_size_limit, at: Date.now() }); }, 100).unref();
}
`);
let smp = null;
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const startSampler = (tag) => { smp = spawn(process.execPath, [SAMPLER, String(PORT), path.join(OUT, `login-${tag}.json`), String(SAMPLE_MS)], { stdio: 'ignore', env: { ...strippedEnv(), HOME } }); };
const stopSampler = async () => { const p = smp; smp = null; if (!p) return; if (p.exitCode === null && p.signalCode === null) { try { p.kill('SIGTERM'); } catch { } } await Promise.race([new Promise((r) => (p.exitCode !== null || p.signalCode ? r() : p.once('exit', r))), sleep(5000)]); };
/** the sign-in samples from the first answer to `to`: every later sample answered within the probe's 5 s? */
function signInOver(rows, from, to) {
  const w = (rows || []).filter((r) => r.at >= from && r.at <= to - PROBE_TIMEOUT_MS);
  const first = w.findIndex((r) => r.ms != null), after = first < 0 ? [] : w.slice(first);
  const bad = after.filter((r) => r.ms == null || r.ms > PROBE_TIMEOUT_MS);
  return { n: w.length, answered: after.filter((r) => r.ms != null).length, missed: bad.length, firstMissAt: bad.length ? bad[0].at - from : null, worst: after.reduce((m, r) => Math.max(m, r.ms || 0), 0) };
}

// ── the hub: hub-boot's one road; its end read off its own child (code, signal) ──
const [PORT] = await freePorts(1);
const VNC = await vncEnv();
let hub = null;
const bootHub = (tag, { bound = null, line = null } = {}) => {
  const { NODE_OPTIONS: _inherited, ...base } = strippedEnv();   // the bound is the suite's own, never a caller's
  const env = { ...base, ...VNC, HOME, CLAUDE_CMD: launcher, VS_NO_REAL_CLI: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', ...(line != null ? { VIBESPACE_LOAD_LINE: line, VIBESPACE_HELPER_REARM: line } : {}) };   // r7008: the two seams of the hotfix, the word off = the release's road
  env.STORM_HEAP_OUT = path.join(OUT, `heap-${tag}.json`);
  const me = hub = startHub({ root, tree: wt, port: PORT, env, nodeArgs: [...(bound ? [`--max-old-space-size=${bound}`] : []), '-r', HEAPWATCH], log: `hub-${tag}` });
  me.died = null; me.child.once('exit', (code, signal) => { me.died = { code, signal, at: Date.now() }; });
  return me;
};
const getJson = async (u) => { try { const r = await fetch(`http://127.0.0.1:${PORT}${u}`, { signal: AbortSignal.timeout(30000) }); return r.ok ? await r.json() : null; } catch { return null; } };
const readyOrDead = async (h, ms = 180000) => { for (const tEnd = Date.now() + ms; Date.now() < tEnd;) { if (h.died) return false; const b = await getJson('/api/boot'); if (b && b.phase === 'ready') return true; await sleep(250); } return false; };
const gone = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2)[0] === 'Z'; } catch { return true; } };
const stopHub = async ({ hubOnly = true } = {}) => {
  const h = hub; hub = null; if (!h) return;
  const r = h.stop({ signal: 'SIGKILL', hubOnly }) || {};
  const pids = (r.signalled || []).map((x) => x.pid);
  for (const tEnd = Date.now() + 15000; Date.now() < tEnd && pids.some((p) => !gone(p));) await sleep(100);
};
const peakOf = (pid) => { try { const m = /VmHWM:\s+(\d+) kB/.exec(fs.readFileSync(`/proc/${pid}/status`, 'utf8')); return m ? Number(m[1]) * 1024 : null; } catch { return null; } };
const coreOf = (pid) => { try { const m = /^Max core file size\s+(\S+)\s+(\S+)/m.exec(fs.readFileSync(`/proc/${pid}/limits`, 'utf8')); return m ? `${m[1]} / ${m[2]}` : null; } catch { return null; } };
const HEAP_WORDS = /Reached heap limit|JavaScript heap out of memory/;
const NAMED_LINES = /\[boot-restore\]|subagent|helper|\[loop-hold\]|load.line|heap|toldUuid|readOnce|\[attach/i;
/** the runtime's last words: from its last «Last few GCs» (else its fatal line) to the end, at most 120 lines; else the last 30 */
const lastWords = (lines) => {
  let at = lines.findLastIndex((l) => /<--- Last few GCs --->/.test(l)); if (at < 0) at = lines.findLastIndex((l) => /FATAL ERROR/.test(l));
  return at < 0 ? { at: lines.length, what: 'its last 30 lines', lines: lines.slice(-30) } : { at, what: 'the runtime\'s last words (its last collections, its fatal line, its native stack)', lines: lines.slice(at, at + 120) };
};
/** the named frames of the fatal line's native stack past the runtime's own (the heap, the OOM handler): the first three, innermost first */
const fatalOf = (log) => {
  const ls = String(log).split('\n'), i = ls.findLastIndex((l) => /FATAL ERROR/.test(l)); if (i < 0) return null;
  const frames = ls.slice(i + 1).map((l) => /^\s*\d+: 0x[0-9a-f]+ (\S[^([]*)/.exec(l)).filter(Boolean).map((m) => m[1].trim())
    .filter((f) => !/^(v8::internal::|v8::Utils::|v8::base::|node::OOMErrorHandler|node::OnFatalError|node::Abort|node::DumpNativeBacktrace|node::DumpBacktrace|abort$|raise$)/.test(f));
  return frames.slice(0, 3).join(' ← ') || null;
};
const longestHold = (log) => { let m = 0; for (const x of String(log).matchAll(/\[loop-hold\] the (?:main loop was held|boot held the main loop) ([\d.]+)(?:–([\d.]+))? s/g)) m = Math.max(m, Number(x[2] || x[1])); return m; };

// ── a page's socket: its frames read off their heads past 64 KB; the helper frames counted (bytes, count) ──
const WebSocket = require('ws');
async function socket() {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, { maxPayload: 512 * 1024 * 1024 });
  const ends = new Map(), attached = new Map(); let inFlight = 0; const helper = { bytes: 0, frames: 0 };
  ws.on('message', (d) => {
    let m = null;
    if (d.length <= 65536) { try { m = JSON.parse(String(d)); } catch { return; } }
    else { const h = String(d.subarray(0, 400)); const ty = /"type":"([^"]+)"/.exec(h), sid = /"sessionId":"([^"]+)"/.exec(h); m = { type: ty && ty[1], sessionId: sid && sid[1] }; }
    if (!m) return;
    if (m.type === 'subagent-message' || (typeof m.sessionId === 'string' && m.sessionId.startsWith('sub-'))) { helper.frames++; helper.bytes += d.length; }
    if (m.reqId && (m.type === 'created' || m.type === 'error')) { const f = ends.get(m.reqId); if (f) f(m); }
    if (m.type === 'attached' && m.sessionId) { const f = attached.get(m.sessionId); if (f) f(m); }
    else if (m.type === 'error' && m.sessionId && attached.has(m.sessionId)) { const f = attached.get(m.sessionId); if (f) f(m); }
  });
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
  ws.on('error', () => { });   // a hub that dies under an open socket is the scene, not a fault of the page
  ws.on('close', () => { for (const f of [...ends.values(), ...attached.values()]) f({ type: 'closed' }); });
  const create = (frame, ms) => new Promise((r) => { if (ws.readyState !== 1) { r({ type: 'closed' }); return; } const t = setTimeout(() => { ends.delete(frame.reqId); r({ type: 'timeout' }); }, ms); ends.set(frame.reqId, (m) => { clearTimeout(t); ends.delete(frame.reqId); r(m); }); ws.send(S(frame)); });
  // the page's slab (src/lib/view-visibility.js attachSlab): the full text window while no other attach of this socket is unanswered
  const attach = (sessionId) => new Promise((r) => { const slab = inFlight >= 1 ? 'floor' : 'text'; inFlight++; attached.set(sessionId, (m) => { attached.delete(sessionId); inFlight--; r(m); }); if (ws.readyState !== 1) { attached.delete(sessionId); inFlight--; r({ type: 'closed' }); return; } ws.send(S({ type: 'attach', sessionId, slab })); });
  return { ws, create, attach, helper };
}
const resumeFrame = (c, reqId) => ({ type: 'create', backend: 'claude', mode: 'chat', cwd: c.cwd, sessionName: c.name, resume: true, resumeId: c.sid, cols: 120, rows: 30, reqId });

// ── ① THE SETUP: N conversations made live by the hub's own create frames (the stand-in behind the real chat wrapper) ──
console.log(`① setup: ${N} claude chat conversations on the stand-in`);
bootHub('setup');
ok(await readyOrDead(hub), 'the setup boot answers ready');
const liveIds = [];
{
  const c = await socket(); const refused = [];
  for (const v of convs) { const m = await c.create(resumeFrame(v, 'setup-' + v.i), 120000); if (m.type === 'created') { liveIds.push(m.sessionId); v.id = m.sessionId; } else refused.push({ i: v.i, type: m.type, message: String(m.message || m.error || '').slice(0, 160) }); }
  c.ws.close();
  ok(liveIds.length === N, `the scene's premise: all ${N} conversations created live (${liveIds.length})`, refused.slice(0, 3));
}
/** after the hub's end: every survivor's fence left its ring (the wrapper's own rewrite landed) and the buffers settled — bounded */
const fenced = () => liveIds.filter((id) => { try { return fs.readFileSync(path.join(BUF, id + '.buf'), 'latin1').includes('"type":"_fence"'); } catch { return false; } });
const settle = async () => {
  for (const tEnd = Date.now() + 30000; Date.now() < tEnd && fenced().length;) await sleep(250);
  const sizes = () => liveIds.map((id) => { try { return fs.statSync(path.join(BUF, id + '.buf')).size; } catch { return -1; } }).join();
  let prev = sizes(); for (const tEnd = Date.now() + 20000; Date.now() < tEnd;) { await sleep(500); const now = sizes(); if (now === prev) return true; prev = now; }
  return false;
};
await stopHub({ hubOnly: true });
ok(await settle(), 'the survivors settled after the setup hub ended (each fence left, each buffer\'s size read the same twice)');
// the pile's material, WRITTEN AFRESH BEFORE EVERY START while the hub is down (r7221): every transcript grown past 34 MiB (the
// stand-in writes none until asked) and every helper transcript, the same sizes with new bytes — each judged start a first start
const helpers = convs.filter((c) => c.part === 'parent').flatMap((c, j) => Array.from({ length: HPER }, (_, q) => ({ c, toolUseId: `toolu_storm${j}x${q}${hex(16)}`, agentId: hex(16) })));
const grow = () => {
  const t0 = Date.now(); let b = 0, hb = 0;
  for (const c of convs) b += writeTranscript(c.file, c.sid, c.cwd, c.part === 'tail' ? MIB * 2 ** 20 : 2 ** 20);
  for (const h of helpers) hb += writeTranscript(path.join(HOME, '.claude', 'projects', cwdDir(h.c.cwd), h.c.sid, 'subagents', `agent-${h.agentId}.jsonl`), h.c.sid, h.c.cwd, HELPER_MIB * 2 ** 20, { isSidechain: true, agentId: h.agentId });
  return { mib: Math.round(b / 2 ** 20), helperMib: Math.round(hb / 2 ** 20), ms: Date.now() - t0 };
};
/** the marks planted (or taken out) again before each start — a live wrapper may have rewritten its side file since; → how many stand */
const plantHelpers = (on) => {
  let n = 0;
  for (const h of helpers) {
    const f = path.join(BUF, h.c.id + '.json'), j = readJson(f); if (!j) continue;
    const tasks = { ...(j.tasks || {}) };
    if (on) tasks[h.toolUseId] = { id: h.agentId, type: 'agent', status: 'running' }; else delete tasks[h.toolUseId];
    j.tasks = tasks; fs.writeFileSync(f + '.tmp', S(j)); fs.renameSync(f + '.tmp', f); if (on) n++;
  }
  return n;
};
const REARM_LAST_MS = 20000;   // src/server/boot-restore.js: the second re-arm of the helpers' watches, 20 s after the restore

/** ONE START OF THE SCENE: the hub under `bound` (MB, or none), the load line as `line` (null = as the tree ships it), `k` windows
 *  attached by one page in ONE tick; → what happened, read off facts */
async function storm(tag, { bound, line = null, set = 'all', marks: withMarks = true }) {
  const g = grow();
  {   // r7314 (2): the sizes JUDGED, read back from the disk, never taken from the writer's own count
    const short = [...convs.map((c) => [c.file, c.part === 'tail' ? MIB * 2 ** 20 : 2 ** 20]), ...helpers.map((hh) => [path.join(HOME, '.claude', 'projects', cwdDir(hh.c.cwd), hh.c.sid, 'subagents', `agent-${hh.agentId}.jsonl`), HELPER_MIB * 2 ** 20])]
      .filter(([f, want]) => { try { return fs.statSync(f).size < want; } catch { return true; } });
    ok(short.length === 0, `[${tag}] the sizes written, judged on the disk: every tail ≥ ${MIB} MiB, every parent ≥ 1 MiB, every helper transcript ≥ ${HELPER_MIB} MiB (${convs.length + helpers.length} files; ${short.length} short)`, short.slice(0, 3));
  }
  console.log(`  [${tag}] written afresh: ${N} transcripts (${NT} tails × ${MIB} MiB, ${NH} parents × 1 MiB) ${g.mib} MiB and ${helpers.length} helper transcripts ${g.helperMib} MiB in ${g.ms} ms`);
  const marks = plantHelpers(withMarks);
  const ids = convs.filter((c) => c.id && (set === 'all' || (set === 'tails' ? c.part === 'tail' : c.part === 'parent'))).map((c) => c.id), k = ids.length;
  startSampler(tag);
  const h = bootHub(tag, { bound, line });
  const t0 = Date.now(), core = coreOf(h.pid);
  const steps = [{ step: 'the boot', at: t0 }], step = (name) => steps.push({ step: name, at: Date.now() });
  let peak = 0; const pk = setInterval(() => { const v = peakOf(h.pid); if (v) peak = Math.max(peak, v); }, 250);
  const up = await readyOrDead(h);
  let answers = [], helper = { bytes: 0, frames: 0 }, tAll = null, aliveAfter = null;
  let tRestore = null, heapBeforeTails = null;
  let lostAt = null, lostSteps = null, weClose = false;   // the page's socket lost by the hub's death (not by our own close): the death's first sign here
  if (up) {
    // the restore's own line read BEFORE the page comes back: its moment, read here, is at or after the restore — so the window below
    // (that moment + 20 s) runs past both re-arm timers whatever the line's own second was
    step('the restore');
    for (const tEnd = Date.now() + 120000; !h.died && Date.now() < tEnd; await sleep(100)) if (/\[boot-restore\] \d+ survivor\(s\)/.test(h.log())) { tRestore = Date.now(); break; }
    const pg = await socket(); helper = pg.helper;
    pg.ws.on('close', () => { if (!weClose && lostAt == null) { lostAt = Date.now(); lostSteps = steps.length; } });   // the steps taken at the loss, counted — never compared by the clock   // a dead hub's socket closes before its exit is read
    const attachAll = async (list) => { const tA = Date.now(); return (await Promise.race([Promise.all(list.map((id) => pg.attach(id).then((a) => ({ id, type: a.type, ms: Date.now() - tA })))), sleep(ANSWER_CEIL_MS).then(() => null)])) || [{ type: 'HARNESS' }]; };
    // THE ORDER, PLACED (r6998: the incident's 20 s held the tails' pile AND the helper pass together — 139 tails read over 30 s there,
    // a dozen in seconds here): the page's helper parents first (small transcripts: the windows the helper frames are told to), then
    // the helper pass — past the second re-arm (the restore line + 20 s) until the helper frames stop growing for 2 s, a fact; the
    // timers the product's own — and only then every tail window in ONE tick, its pile on what the pass left; a death ends it at once
    const parents = ids.filter((id) => convs.find((c) => c.id === id).part === 'parent'), tails = ids.filter((id) => !parents.includes(id));
    step('the parents attached');
    if (parents.length) answers.push(...await attachAll(parents));
    step('the helper pass');
    const from = tRestore == null ? Date.now() : tRestore;
    for (const tEnd = from + REARM_LAST_MS + 30000; !h.died && Date.now() < tEnd;) {
      if (Date.now() >= from + REARM_LAST_MS) { const f0 = helper.frames; await sleep(2000); if (helper.frames === f0) break; } else await sleep(250);
    }
    heapBeforeTails = (() => { const hw = readJson(path.join(OUT, `heap-${tag}.json`)); return hw ? Math.round(hw.now / 2 ** 20) : null; })();   // what the helper pass left, read before the tails come
    if (tails.length) step('the tails attached');
    if (tails.length && !h.died) answers.push(...await attachAll(tails));
    tAll = Date.now(); step('after every answer');
    // alive AFTER every window answered: its own process, and its sign-in page answering now
    if (!h.died) { const r = await fetch(`http://127.0.0.1:${PORT}/login`, { redirect: 'manual', signal: AbortSignal.timeout(PROBE_TIMEOUT_MS) }).then((x) => x.status).catch(() => null); aliveAfter = !h.died && r != null; }
    if (h.died) for (const tEnd = Date.now() + 5000; Date.now() < tEnd && !HEAP_WORDS.test(h.log());) await sleep(100);   // its last words land
    weClose = true; try { pg.ws.close(); } catch { }
  }
  clearInterval(pk); { const v = peakOf(h.pid); if (v) peak = Math.max(peak, v); }
  await stopSampler();
  const log = h.log(), died = h.died;
  const sign = signInOver(readJson(path.join(OUT, `login-${tag}.json`)), t0, died ? died.at : Date.now());
  const out = { tag, bound, line, set, k, marks, up, restoreSeen: tRestore != null, died, heapWords: HEAP_WORDS.test(log), heapLine: (log.split('\n').find((l) => HEAP_WORDS.test(l)) || '').slice(0, 200),
    attached: answers.filter((a) => a.type === 'attached').length, closed: answers.filter((a) => a.type === 'closed').length, harness: answers.some((a) => a.type === 'HARNESS'),
    msToEnd: died ? died.at - t0 : (tAll ? tAll - t0 : null), diedIn: died ? (lostSteps != null ? steps[lostSteps - 1].step : steps.filter((x) => x.at <= died.at).pop().step) : null, socketLostMs: lostAt == null ? null : lostAt - t0, fatalFrames: died ? fatalOf(log) : null, grownMs: g.ms, aliveAfter, peakMiB: Math.round(peak / 2 ** 20), heapPeakMiB: (() => { const hw = readJson(path.join(OUT, `heap-${tag}.json`)); return hw ? Math.round(hw.peak / 2 ** 20) : null; })(), heapBeforeTailsMiB: heapBeforeTails, heapLimitMiB: (() => { const hw = readJson(path.join(OUT, `heap-${tag}.json`)); return hw ? Math.round(hw.limit / 2 ** 20) : null; })(), core, helper, longestHoldS: longestHold(log), sign };
  console.log(`  [${tag}] ${S(out)}`);
  if (died) {   // r7200 (1) / r7221: EVIDENCE FIRST — the dead hub's own log, printed, and the death's cause as it says it, reported
    const lines = log.split('\n'), lw = lastWords(lines), named = lines.slice(0, lw.at).filter((l) => NAMED_LINES.test(l));
    console.log(`  THE DEAD HUB's OWN LOG [${tag}] — ${named.length} line(s) naming the restore, the helper watch, the load line or the loop's holds (the last 40):`);
    for (const l of named.slice(-40)) console.log(`    | ${l.slice(0, 400)}`);
    console.log(`  …and ${lw.what} (${lw.lines.length} line(s)):`);
    for (const l of lw.lines) console.log(`    | ${l.slice(0, 400)}`);
    console.log(`  THE DEATH's CAUSE AS ITS LOG SAYS IT [${tag}] — REPORTED, never judged: ${died.signal || died.code} at ${out.msToEnd} ms${out.socketLostMs != null ? ` (the page's socket lost at ${out.socketLostMs} ms)` : ''}, in «${out.diedIn}»; the heap before the tails ${heapBeforeTails ?? '(not read)'} MiB of ${out.heapLimitMiB}; ${out.attached} of ${k} windows answered; ${helper.frames} helper frame(s) sent; the longest loop hold ${out.longestHoldS} s; the allocation failed under ${out.fatalFrames || '(no frame named)'}`);
  }
  await stopHub({ hubOnly: true });   // a hub that died is gone: nothing is signalled by a stale number
  await settle();
  return out;
}

if (LADDER) {
  // THE PROBE (never the gate): each rung a start on the release's road (both seams off), its heap read — to set the bound between
  // the larger part alone and the two together, with margin on both sides
  console.log('② the probe (VIBESPACE_LOAD_LINE=off, VIBESPACE_HELPER_REARM=off)');
  for (const [set, m, b] of LADDER) { if (left() < 120000) break; const r = await storm(`probe-${set}-${b || 'none'}`, { bound: b, line: 'off', set, marks: m }); console.log(`  PROBE ${set}${m ? ' + marks' : ''} @ ${b || 'no flag'}: ${r.died ? `DIED ${r.died.signal || r.died.code} at ${r.msToEnd} ms${r.heapWords ? ' (the heap words)' : ''}` : `ALIVE (${r.attached} of ${r.k})`}, heap peak ${r.heapPeakMiB} of ${r.heapLimitMiB} MiB, before the tails ${r.heapBeforeTailsMiB} MiB, resident peak ${r.peakMiB} MiB, helper frames ${(r.helper.bytes / 2 ** 20).toFixed(1)} MiB`); }
  await stopHub({ hubOnly: true }); endRooted(root);
  report();
}

// ── (a) THE SCENE FIRST (r7221): both parts, both seams as the tree ships them — the first start after growth, as every start is ──
console.log('② (a) the scene: both parts, the load line and the helper watch as the tree ships them, the same bound');
const sc = await storm('scene', { bound: BOUND_MB, set: 'all', marks: true });
// r7314 (1): the sign-in clause never passes on NO samples — at least half the samples the start's length allows were answered
const SIGN_FLOOR = Math.max(1, Math.floor(((sc.msToEnd || 0) - PROBE_TIMEOUT_MS) / SAMPLE_MS / 2));
ok(!!(!sc.died && sc.up && sc.attached === sc.k && sc.aliveAfter === true && sc.sign.missed === 0 && sc.sign.answered >= SIGN_FLOOR),
  `(a) THE SCENE — both parts, both seams on, under the same ${BOUND_MB} MB bound: ALIVE after every window answered and past both re-arm timers (${sc.attached} of ${sc.k} attached${sc.died ? `; DIED ${sc.died.signal || sc.died.code} at ${sc.msToEnd} ms${sc.heapWords ? ', the heap words' : ''}` : ''}), the sign-in page answering throughout (${sc.sign.answered} sample(s) answered, at least ${SIGN_FLOOR}; ${sc.sign.missed} missed of ${sc.sign.n}; worst ${sc.sign.worst} ms), peak ${sc.peakMiB} MiB`, sc);
// ── (a) THE CONTROL: both parts on the release's road must die of the bound (the visible harm, read beside the green) ──
console.log(`③ (a) the control: both parts, the release's road (VIBESPACE_LOAD_LINE=off), ${BOUND_MB} MB, every window at once`);
const ctl = await storm('control', { bound: BOUND_MB, line: 'off', set: 'all', marks: true });
ok(!!(ctl.died && ctl.died.signal === 'SIGABRT' && ctl.heapWords),
  `(a) CONTROL — both parts on the release's road: the hub DIES of its ${BOUND_MB} MB bound — the runtime's own end (signal SIGABRT, the shell's 134) and its own words in its log («${ctl.heapLine.slice(0, 90)}»), ${ctl.attached} of ${ctl.k} windows answered, at ${ctl.msToEnd} ms, peak ${ctl.peakMiB} MiB`, ctl);
// r7314 (5): THE CONTROL's PLANT WITNESSED, without a product change, where the page can see it. VIBESPACE_HELPER_REARM=off: the
// release's road re-arms every helper from offset 0 and tells the page its records — helper frames come — where the scene's
// default road sends none. VIBESPACE_LOAD_LINE=off cannot be witnessed so: «off» prints no line (src/server/load-line.js says only
// a malformed word), its state is read by no route, and the page's one sign of a waiting load (a queued attach-ack) comes every
// ATTACH_ACK_MS = 10 s, longer than the scene's waits — said here, left (r7314: «if it cannot, say so and leave it»)
ok(ctl.helper.frames > 0,   // the scene's count is REPORTED beside it, never judged here (the helper door is lane bl-chat-c's to judge)
  `(a) the control's plant WITNESSED by the page: VIBESPACE_HELPER_REARM=off was read — the release's road re-armed the helpers from offset 0 (${ctl.helper.frames} helper frame(s) sent; reported beside it, the scene's default road sent ${sc.helper.frames}). VIBESPACE_LOAD_LINE=off has no witness the page can read (said in the suite)`, { control: ctl.helper, scene: sc.helper });
// each part ALONE, on the same road and bound: judged alive past both re-arm timers (r6998: the death needs both)
console.log('④ each part alone, the release\'s road, the same bound');
const tl = await storm('tails', { bound: BOUND_MB, line: 'off', set: 'tails', marks: false });
ok(!!(!tl.died && tl.attached === tl.k && tl.aliveAfter === true),
  `(a) THE TAILS ALONE (${NT} × ${MIB} MiB, no helper): ALIVE past both re-arm timers, every window answered (${tl.attached} of ${tl.k}${tl.died ? `; DIED ${tl.died.signal || tl.died.code} at ${tl.msToEnd} ms` : ''}), peak ${tl.peakMiB} MiB`, tl);
const hp = await storm('helpers', { bound: BOUND_MB, line: 'off', set: 'helpers', marks: true });
ok(!!(!hp.died && hp.attached === hp.k && hp.aliveAfter === true),
  `(a) THE HELPERS ALONE (${NH} parents × ${HPER} helpers × ${HELPER_MIB} MiB): ALIVE past both re-arm timers, every window answered (${hp.attached} of ${hp.k}${hp.died ? `; DIED ${hp.died.signal || hp.died.code} at ${hp.msToEnd} ms` : ''}), peak ${hp.peakMiB} MiB, ${(hp.helper.bytes / 2 ** 20).toFixed(1)} MiB of helper frames`, hp);
// (b) THE HELPER DOOR — reported (lane bl-chat-c's unit judges it)
for (const r of [ctl, hp, sc]) console.log(`  (b) THE HELPER DOOR, REPORTED [${r.tag}]: ${r.marks} helper(s) marked running (${HELPER_MIB} MiB each) — the page was sent ${r.helper.frames} helper frame(s), ${(r.helper.bytes / 2 ** 20).toFixed(1)} MiB; the hub's longest loop hold ${r.longestHoldS} s; the hub's core limit ${r.core}`);
// THE SECOND LOOK — no flag (the runtime's own bound, the read lanes' own hard limit): reported, never judged
if (left() > 150000) { const r = await storm('noflag', { bound: null, line: 'off', set: 'all', marks: true }); console.log(`  THE SECOND LOOK, REPORTED (no heap flag, the release's road): ${r.died ? `DIED ${r.died.signal || r.died.code} at ${r.msToEnd} ms` : `ALIVE, ${r.attached} of ${r.k} attached`}, peak ${r.peakMiB} MiB`); }
else console.log('  THE SECOND LOOK: not run — the suite\'s own time is spent (said, not judged)');
await stopHub({ hubOnly: true }); endRooted(root);   // the live conversations too: everything carrying the root's HOME, by identity
report();
