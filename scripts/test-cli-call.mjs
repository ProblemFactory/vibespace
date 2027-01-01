#!/usr/bin/env node
// test-cli-call — THE ONE CALL every agent CLI makes to its hub (lane cli-call-timeouts, hub feedback fb-8ae9289552,
// 2026-10-23: «vibespace-task progress hung for 30+ min … the same line re-issued 3 min later landed in 2 s»).
// src/cli-call.js — ① the PURE budgets / the --timeout flag / the words; ② the transport against real loopback hubs
// (silent, step-naming, answering, streaming, piped, aborted) — each expiry names its wait (connect / answer / step /
// body); ③ the REAL CLIs (vibespace-task, -msg, -feedback) exit 124 with ONE line, never hang, and a bad --timeout is
// refused — CONTROL: the helper with its timer cut is still waiting at twice the budget; ④ the progress route answers
// after the STORE write while the shared-folder write is slowed by a fake slow fs (the CLI exits 0 well inside its
// budget, a later answer says the copy is behind) — CONTROL: the base (c8aa8820) task store, whose save wrote TASK.md on
// the caller's turn, with that write slowed, expires the same CLI with exit 124. Run: node scripts/test-cli-call.mjs
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { mutantCopies } from './mutant-copy.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CC = require(path.join(REPO, 'src/cli-call.js'));
let failed = 0, passed = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log('  ✓ ' + name); } else { failed++; console.error('  ✗ ' + name + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 600) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-clicall-'));

// ── ① PURE ──
console.log('① the budgets, the flag, the words (PURE)');
ok(CC.BUDGETS.read === 15000 && CC.BUDGETS.write === 30000 && CC.BUDGETS.wake === 60000 && CC.EXPIRED_EXIT === 124, '① a read 15 s, a write 30 s, a wake / dispatch 60 s; an expired call exits 124', CC.BUDGETS);
ok(CC.classOf('GET') === 'read' && CC.classOf('POST') === 'write' && CC.classOf('DELETE') === 'write' && CC.classOf('POST', 'wake') === 'wake' && CC.classOf('GET', 'nope') === 'read', '① the class by method when the call site names none (a GET reads, the rest write)');
ok(CC.budgetOf({ cls: 'read' }) === 15000 && CC.budgetOf({ cls: 'wake' }) === 60000 && CC.budgetOf({ cls: 'write', ms: 240000 }) === 240000 && CC.budgetOf({ cls: 'read', extraMs: 100000 }) === 115000
  && CC.budgetOf({ cls: 'wake', ms: 240000, override: 5000 }) === 5000 && CC.budgetOf({ cls: 'read', extraMs: 20000, override: 5000 }) === 25000, '① budgetOf: --timeout beats the class AND a site base; a long-poll\'s own wait is always added');
ok(CC.parseDuration('30') === 30000 && CC.parseDuration('90s') === 90000 && CC.parseDuration('2m') === 120000 && CC.parseDuration('1500ms') === 1500 && CC.parseDuration('0.5') === 500
  && CC.parseDuration('0') === null && CC.parseDuration('-3') === null && CC.parseDuration('soon') === null && CC.parseDuration(undefined) === null, '① a duration: seconds by default, s / m / h / ms; zero, negative and words are refused');
{
  const a = CC.takeTimeout(['progress', 'note', '--timeout', '45', '--detail', 'd']);
  const b = CC.takeTimeout(['show', '--call-timeout=7'], ['--timeout', '--call-timeout']);
  const c = CC.takeTimeout(['run', '--timeout', '6h'], ['--call-timeout']);
  const d = CC.takeTimeout(['run', 'mac', '--', 'curl', '--timeout', '2']);
  const e = CC.takeTimeout(['show', '--timeout', 'abc']);
  const f = CC.takeTimeout(['show', '--timeout']);
  ok(a.ms === 45000 && a.argv.join(' ') === 'progress note --detail d' && b.ms === 7000 && b.argv.join(' ') === 'show', '① --timeout <s> / --call-timeout=<s> leave argv without them');
  ok(c.ms === null && c.argv.join(' ') === 'run --timeout 6h' && c.flag === '--call-timeout', '① a CLI whose --timeout means something else (a job\'s run time) keeps it: only --call-timeout is taken');
  ok(d.ms === null && d.argv.join(' ') === 'run mac -- curl --timeout 2', '① nothing after `--` is taken (a command\'s own argv)');
  ok(gateOf(/--timeout wants a duration in seconds/.test(e.error || '')) && verdictOf(/got nothing/.test(f.error || '')), '① a bad or missing value is an error by name', [e.error, f.error]);
}
ok(CC.phaseOf({}) === 'connect' && CC.phaseOf({ connected: true }) === 'answer' && CC.phaseOf({ connected: true, step: 'folder-write' }) === 'step' && CC.phaseOf({ connected: true, answered: true }) === 'body', '① the phase: connect → answer (→ step, when the hub named one) → body');
{
  const L = (o) => CC.expiryLine({ tool: 'vibespace-task', ms: 30000, cls: 'write', ...o });
  ok(verdictOf(L({ phase: 'step', step: 'folder-write' }).startsWith('vibespace-task: the hub answered the request but the shared folder write did not return in 30 s')), '① THE STEP WORDS: «the hub answered the request but the shared folder write did not return in 30 s»', L({ phase: 'step', step: 'folder-write' }));
  ok(CC.expiryLine({ tool: 'vibespace-task', phase: 'answer', ms: 15000, cls: 'read' }) === 'vibespace-task: the hub did not answer in 15 s (--timeout <seconds> waits longer)', '① THE ANSWER WORDS: «the hub did not answer in 15 s» (a read: nothing more)');
  ok(verdictOf(/^vibespace-task: the hub at hub\.test:3456 did not take the connection in 30 s — nothing was sent/.test(L({ phase: 'connect', origin: 'hub.test:3456' }))), '① THE CONNECT WORDS: the hub never took the connection — nothing was sent');
  ok(gateOf(/the hub answered \(HTTP 200\) but the rest of its answer did not arrive in 30 s/.test(L({ phase: 'body', status: 200 }))) && verdictOf(/ — it may still take effect: look before you repeat it/.test(L({ phase: 'answer' }))), '① the body words; a write / wake says it may still take effect');
  ok(gateOf(/the hub answered the request but its "brand-new" step did not return/.test(L({ phase: 'step', step: 'Brand-New!' }))) && verdictOf(/\(--call-timeout <seconds> waits longer\)$/.test(L({ phase: 'answer', flag: '--call-timeout' }))), '① a step key this copy does not know is still named; the line teaches the CLI\'s own flag');
  ok(!/\n/.test(L({ phase: 'step', step: 'a\nb' })), '① ONE line, always');
}

// ── ② the transport ──
console.log('② the transport against real loopback hubs');
const servers = [];
const hub = (handler) => new Promise((r) => { const s = http.createServer(handler).listen(0, '127.0.0.1', () => { servers.push(s); r('http://127.0.0.1:' + s.address().port); }); });
const SILENT = await hub(() => { /* takes the request, never answers */ });
const STEP = await hub((req, res) => { req.resume(); CC.stepAhead(res, 'folder-write'); /* …and never finishes it */ });
const PARTIAL = await hub((req, res) => { req.resume(); res.writeHead(200, { 'content-type': 'application/json' }); res.write('{"part'); });
const ANSWER = await hub((req, res) => {
  let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => {
    if (req.url === '/late') { CC.stepAhead(res, 'compact'); setTimeout(() => { res.writeHead(403, { 'content-type': 'application/json' }); res.end('{"error":"refused late"}'); }, 80); return; }
    if (req.url === '/stream') { res.writeHead(200, { 'content-length': '6' }); res.write('abc'); setTimeout(() => res.end('def'), 50); return; }
    res.writeHead(req.url === '/404' ? 404 : 200, { 'content-type': 'application/json', 'x-echo': req.headers['content-type'] || '' });
    res.end(JSON.stringify({ method: req.method, body: b, len: req.headers['content-length'] || null }));
  });
});
const T = (url, o = {}) => CC.call(url, { tool: 'vibespace-test', onExpiry: 'throw', ...o });
CC.configure({ override: 300 });
{
  const t0 = Date.now();
  const e = await T(SILENT + '/x', { method: 'POST', body: '{}' }).then(() => null, (x) => x);
  ok(gateOf(e) && e.code === 'CLI_CALL_EXPIRED' && e.phase === 'answer' && verdictOf(/vibespace-test: the hub did not answer in 0\.3 s — it may still take effect/.test(e.line)), `② a hub that takes the request and never answers: ended BY ITS BUDGET (CLI_CALL_EXPIRED) in the ANSWER words (${Date.now() - t0} ms)`, e && e.line);
  const s = await T(STEP + '/x', { method: 'POST', body: '{}' }).then(() => null, (x) => x);
  ok(gateOf(s) && s.phase === 'step' && s.step === 'folder-write' && verdictOf(/the hub answered the request but the shared folder write did not return in 0\.3 s/.test(s.line)), '② a hub whose 103 named its step: the line names THAT step', s && s.line);
  const p = await T(PARTIAL + '/x').then(() => null, (x) => x);
  ok(gateOf(p) && p.phase === 'body' && gateOf(/the hub answered \(HTTP 200\) but the rest of its answer did not arrive in 0\.3 s/.test(p.line)) && !/may still take effect/.test(p.line), '② a hub that answered half: the BODY words (a read says no more)', p && p.line);
  // B-9dd0: an address that never TAKES the connection, on the loopback — a listener with a one-slot backlog whose process never
  // accepts (its loop blocked), its queue filled first: the kernel drops the dial's SYN, so the connect hangs. It used to be a SYN
  // to a blackhole address off the box (10.255.255.1 — on a hosted runner, its network's own range)
  const deaf = spawn(process.execPath, ['-e', "const s=require('net').createServer();s.listen({port:0,host:'127.0.0.1',backlog:1},()=>{process.stdout.write(s.address().port+'\\n');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,20000);process.exit(0)})"], { stdio: ['ignore', 'pipe', 'ignore'] });
  // its port, within a bound (a child that never prints is a named red, never the suite's whole budget)
  const deafPort = await new Promise((r) => { let b = ''; const tm = setTimeout(() => r(0), 5000); deaf.stdout.on('data', (d) => { b += d; if (b.includes('\n')) { clearTimeout(tm); r(Number(b.trim()) || 0); } }); deaf.once('exit', () => { clearTimeout(tm); r(0); }); });
  ok(deafPort > 0, `② the deaf listener said its port within 5 s (${deafPort || 'none'})`);
  const fillers = Array.from({ length: 4 }, () => { const f = net.connect(deafPort, '127.0.0.1'); f.on('error', () => { }); return f; });
  // the kernel's accept queue (backlog 1 holds two, Node reads 0 as its default 511) is full once two fillers have connected
  await Promise.all(fillers.slice(0, 2).map((f) => new Promise((r) => { f.once('connect', r); setTimeout(r, 2000); })));   // each with its own bound
  const c0 = Date.now();
  const k = await T(`http://127.0.0.1:${deafPort}/x`).then(() => null, (x) => x);
  const deafAlive = deaf.exitCode === null && deaf.signalCode === null;   // the scene stood for the whole dial (a refused dial = the broken setup)
  for (const f of fillers) f.destroy();
  try { deaf.kill('SIGKILL'); } catch { }
  console.log(`  (② the deaf listener: port ${deafPort}, alive through the dial: ${deafAlive}; the dial ended ${k ? `${k.code} / ${k.phase || '-'}` : 'with no error'})`);
  // B-9dd0 (r321 should 2): ONLY the connect words — a refused or unreachable dial is the broken setup's own shape here (the
  // loopback listener gone), never a pass
  ok(gateOf(deafAlive) && gateOf(k) && k.code === 'CLI_CALL_EXPIRED' && k.phase === 'connect' && verdictOf(/did not take the connection in 0\.3 s — nothing was sent/.test(k.line)), `② an address that never takes the connection: the CONNECT words, by the budget (${k && (k.phase || k.code)}, ${Date.now() - c0} ms)`, k && (k.line || k.message));
}
CC.configure({ override: null });
{
  const r = await T(ANSWER + '/x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: 1 }) });
  const j = await r.json();
  ok(gateOf(r.ok) && r.status === 200 && j.method === 'POST' && j.body === '{"a":1}' && j.len === '7' && r.headers.get('x-echo') === 'application/json', '② an answering hub: a real Response (ok / status / headers / json), the body sent with its length');
  const n = await T(ANSWER + '/404');
  ok(!n.ok && n.status === 404 && (await n.json()).method === 'GET', '② a 4xx passes through as an answer (the call sites word it), never an expiry');
  const late = await T(ANSWER + '/late', { method: 'POST', body: '{}' });
  ok(late.status === 403 && (await late.json()).error === 'refused late', '② a 103 step beacon leaves the final status free (a refusal after it is still a 403)');
  const fd = new FormData(); fd.append('f', new Blob(['hello']), 'a.txt');
  const m = await (await T(ANSWER + '/fd', { method: 'POST', body: fd })).json();
  const echoed = await T(ANSWER + '/fd', { method: 'POST', body: fd });
  ok(gateOf(/hello/.test(m.body)) && verdictOf(/multipart\/form-data; boundary=/.test(echoed.headers.get('x-echo'))), '② a FormData body goes through the platform\'s own encoder (the boundary named)');
  const file = path.join(tmp, 'up.bin'); fs.writeFileSync(file, 'piped-bytes');
  const up = await (await T(ANSWER + '/up', { method: 'POST', body: fs.createReadStream(file) })).json();
  ok(up.body === 'piped-bytes', '② a node stream body (a file upload) is piped, never buffered whole');
  const st = await T(ANSWER + '/stream', { stream: true });
  const rd = st.body.getReader(); let got = ''; for (;;) { const { done, value } = await rd.read(); if (done) break; got += Buffer.from(value).toString(); }
  ok(got === 'abcdef', '② stream: resolved at the headers, the body read as it arrives');
  const ac = new AbortController(); setTimeout(() => ac.abort(), 50);
  const ab = await T(SILENT + '/poll', { signal: ac.signal, extraMs: 20000 }).then(() => null, (x) => x);
  ok(gateOf(ab) && ab.name === 'AbortError', '② an AbortSignal ends a long-poll at once (AbortError), never the process', ab && ab.message);
  const gone = await T('http://127.0.0.1:1/x').then(() => null, (x) => x);
  ok(gateOf(gone) && gone.code === 'ECONNREFUSED' && verdictOf(/ECONNREFUSED/.test(gone.message)), '② a refused connection REJECTS by its code (the call sites word «unreachable»)', gone && gone.message);
}

// ── ③ the real CLIs ──
console.log('③ the real CLIs: ONE line, exit 124, never a hang');
const run = (bin, args, env = {}, ms = 8000) => new Promise((resolve) => {
  const t0 = Date.now();
  const c = spawn(process.execPath, [path.join(REPO, bin), ...args], { env: { PATH: process.env.PATH, HOME: tmp, VIBESPACE_SESSION_TOKEN: 'vsst_test', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '';
  c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
  const kill = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, ms);
  c.on('close', (code, sig) => { clearTimeout(kill); resolve({ code, sig, out, err, ms: Date.now() - t0 }); });
});
{
  // the five expiry legs run side by side (each its own process, each its own hub wait)
  const [a, s, m, f, j, b] = await Promise.all([
    run('data/bin/vibespace-task', ['progress', 'a summary', '--timeout', '0.6'], { VIBESPACE_API: SILENT }),
    run('data/bin/vibespace-task', ['progress', 'a summary', '--timeout=0.6'], { VIBESPACE_API: STEP }),
    run('data/bin/vibespace-msg', ['list', '--timeout', '0.6'], { VIBESPACE_API: SILENT }),
    run('data/bin/vibespace-feedback', ['the call hung', '--about', 'vibespace-task', '--timeout', '0.6'], { VIBESPACE_API: SILENT }),
    run('data/bin/vibespace-job', ['list', '--call-timeout', '0.6'], { VIBESPACE_API: SILENT }),
    run('data/bin/vibespace-task', ['show', '--timeout', 'soon'], { VIBESPACE_API: SILENT }),
  ]);
  ok(a.code === 124 && a.err.trim() === 'vibespace-task: the hub did not answer in 0.6 s — it may still take effect: look before you repeat it (--timeout <seconds> waits longer)', `③ vibespace-task progress against a hub that never answers: ONE line, exit 124 (${a.ms} ms)`, a);
  ok(s.code === 124 && gateOf(/^vibespace-task: the hub answered the request but the shared folder write did not return in 0\.6 s/.test(s.err)) && s.err.trim().split('\n').length === 1, '③ …against a hub that named its step: «the shared folder write did not return»', s);
  ok(m.code === 124 && m.err.trim() === 'vibespace-msg: the hub did not answer in 0.6 s (--timeout <seconds> waits longer)', '③ vibespace-msg list (a read): the read words, exit 124', m);
  ok(f.code === 124 && verdictOf(/^vibespace-feedback: the hub did not answer in 0\.6 s/.test(f.err)), '③ vibespace-feedback: the same one line', f);
  ok(j.code === 124 && verdictOf(/^vibespace-job: the hub did not answer in 0\.6 s \(--call-timeout <seconds> waits longer\)/.test(j.err)), '③ vibespace-job (its --timeout is the job\'s): --call-timeout overrides and the line teaches it', j);
  ok(b.code === 2 && verdictOf(/refused — --timeout wants a duration in seconds .* nothing was sent/.test(b.err)), '③ a bad --timeout is refused by name, exit 2, nothing sent', b);
  // CONTROL: the same helper with its timer cut (the pre-lane shape: an unbounded wait) is still waiting at twice the budget
  const mutDir = path.join(tmp, 'mut'); fs.mkdirSync(path.join(mutDir, 'data', 'bin'), { recursive: true });
  const src = fs.readFileSync(path.join(REPO, 'src/cli-call.js'), 'utf8');
  const mut = editAnchor(src, 'const timer = setTimeout(() => {\n      const phase', 'const timer = setTimeout(() => { return;\n      const phase', "src/cli-call.js");
  ok(mut !== src, '③ CONTROL setup: the mutant cuts the expiry');
  fs.writeFileSync(path.join(mutDir, 'data', 'bin', 'cli-call.js'), mut);
  fs.copyFileSync(path.join(REPO, 'data/bin/vibespace-task'), path.join(mutDir, 'data', 'bin', 'vibespace-task'));
  fs.copyFileSync(path.join(REPO, 'src/agent-cli-text.js'), path.join(mutDir, 'data', 'bin', 'agent-cli-text.js'));
  const h = await run(path.relative(REPO, path.join(mutDir, 'data', 'bin', 'vibespace-task')), ['progress', 'a summary', '--timeout', '0.4'], { VIBESPACE_API: SILENT }, 1200);
  ok(h.sig === 'SIGKILL' && h.code === null, `③ CONTROL: with the expiry cut the same call is still waiting at 3× its budget (the harness killed it at ${h.ms} ms) — the RED this suite exists for`, h);
}

// ── ④ the progress route: the answer never waits on the shared folder ──
console.log('④ the progress route answers after the store write; the folder copy follows, bounded');
const express = require('express');
const { setupAgentRoutes } = require(path.join(REPO, 'src/agent-routes.js'));
const routeHub = async (TaskStore, mirrorOpts) => {
  const dir = fs.mkdtempSync(path.join(tmp, 'hub-'));
  const ctx = path.join(dir, 'ctx'); fs.mkdirSync(ctx);
  const tasks = new TaskStore({ dataDir: dir, onChange: () => {}, ...mirrorOpts });
  const session = { agentToken: 'vsst_test', backend: 'claude', cwd: path.join(dir, 'work'), name: 't' };
  const activeSessions = new Map([['sess1', session]]);
  const app = express(); app.use(express.json());
  setupAgentRoutes({
    app, activeSessions, tasks,
    sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], rekey: () => {}, clear: () => null, setByUser: () => null, setByAgent: () => ({ state: 'working' }) },
    SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' },
    userTodos: { rekey: () => {}, forSession: () => [], resolveByAgent: () => null, add: () => ({ id: 'x', text: 'q' }) },
    sessionStatusKey: (s, id) => `claude:${id}`, serverSetting: () => undefined, scheduleCtxSync: () => {}, remoteCtxBaseFor: () => null,
  });
  const g = tasks.create({ title: 'G', folders: [session.cwd], contextDir: ctx });
  const url = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => { servers.push(s); r('http://127.0.0.1:' + s.address().port); }); });
  return { tasks, g, ctx, url };
};
{
  const { TaskGroupManager } = require(path.join(REPO, 'src/task-groups.js'));
  let release = null; const asked = [];
  const slowFs = { call: (op) => { asked.push(op); if (op === 'stat') return Promise.resolve({ isDirectory: true, isFile: false }); return new Promise((r) => { const t = setTimeout(() => r(op === 'readText' ? null : { success: true }), 60000); t.unref(); release = () => { clearTimeout(t); r({ success: true }); }; }); } };
  const H = await routeHub(TaskGroupManager, { mirrorFs: () => slowFs, mirrorBoundMs: 400 });
  await H.tasks.mirrorIdle(50);
  const a = await run('data/bin/vibespace-task', ['progress', 'logged while the folder is slow', '--timeout', '5'], { VIBESPACE_API: H.url });
  const kept = (H.tasks.get(H.g.id).progress || []).map((p) => p.note);
  ok(a.code === 0 && gateOf(/^progress recorded as \[P-[0-9a-f]+\]/.test(a.out)) && verdictOf(kept.includes('logged while the folder is slow')), `④ the answer came after the STORE write while the folder write hangs — exit 0 INSIDE the CLI's own 5 s budget (else 124; ${a.ms} ms), the entry kept`, a);
  ok(gateOf(asked.includes('mkdir')) && !fs.existsSync(path.join(H.ctx, '.vibespace', 'TASK.md')), '④ the folder copy was asked for through the mirror fs, and has not landed (the fake holds it)', asked);
  await sleep(500);
  const st = H.tasks.mirrorStateOf(H.g.id);
  ok(gateOf(st) && st.behind === true && st.why === 'timeout', '④ past its own bound the mirror is BEHIND by name (a timeout), kept for a retry', st);
  const b = await run('data/bin/vibespace-task', ['progress', 'a second entry', '--timeout', '5'], { VIBESPACE_API: H.url });
  ok(b.code === 0 && verdictOf(/the shared folder copy \(\.vibespace\/TASK\.md\) is behind — its write has not returned yet; the entry above is recorded/.test(b.out)), '④ the next answer SAYS the copy is behind (the CLI prints it under the receipt)', b.out);
  // the slow fs now answers: a later mirror pass lands the copy and the state clears
  const fast = { call: (op, p) => { if (op === 'mkdir') { fs.mkdirSync(p.path, { recursive: true }); return Promise.resolve({ success: true }); } if (op === 'readText') return Promise.reject(Object.assign(new Error('ENOENT'), { code: 'ENOENT' })); if (op === 'writeFile') { fs.writeFileSync(p.path, p.content); return Promise.resolve({ success: true }); } if (op === 'rename') { fs.renameSync(p.oldPath, p.newPath); return Promise.resolve({ success: true }); } return Promise.resolve(null); } };
  H.tasks._mirrorFs = () => fast;
  if (release) release();
  H.tasks.syncAllContextMd();
  await H.tasks.mirrorIdle(3000);
  const md = fs.existsSync(path.join(H.ctx, '.vibespace', 'TASK.md')) ? fs.readFileSync(path.join(H.ctx, '.vibespace', 'TASK.md'), 'utf8') : '';
  ok(gateOf(/a second entry/.test(md)) && gateOf(/logged while the folder is slow/.test(md)) && !(H.tasks.mirrorStateOf(H.g.id) || {}).behind, '④ once the folder answers, the copy lands with every entry and the state clears');
}
{
  // …and a folder that gives no answer at all: not even whether it is there comes back, so nothing is asked to be made in it, and the answers are the same
  const { TaskGroupManager } = require(path.join(REPO, 'src/task-groups.js')), asked = [], never = { call: (op, q) => { asked.push(`${op} ${path.basename((q && q.path) || '')}`); return new Promise((r) => { setTimeout(() => r(null), 60000).unref(); }); } };
  const H = await routeHub(TaskGroupManager, { mirrorFs: () => never, mirrorBoundMs: 400 }), say = (words) => run('data/bin/vibespace-task', ['progress', words, '--timeout', '5'], { VIBESPACE_API: H.url }), a = await say('logged while nothing answers'); await sleep(500); const b = await say('a second one');
  ok(a.code === 0 && gateOf(/^progress recorded as \[P-[0-9a-f]+\]/.test(a.out)) && verdictOf((H.tasks.get(H.g.id).progress || []).some((p) => p.note === 'logged while nothing answers')) && gateOf(asked.includes(`stat ${path.basename(H.ctx)}`)) && !asked.some((a1) => a1.startsWith('mkdir ')), '④ the same where the folder does not even say whether it is there: exit 0 inside the budget, the entry kept, and nothing is asked to be made', { a, asked });
  ok(b.code === 0 && verdictOf(/the shared folder copy \(\.vibespace\/TASK\.md\) is behind — its write has not returned yet/.test(b.out)), '④ …and the next answer SAYS that the copy is behind', b.out);
}
{
  // CONTROL: the BASE store (c8aa8820 — its _save wrote TASK.md on the caller's turn) with that write slowed by 1.2 s
  // (a stalled NFS write) holds the answer: the same CLI expires at its 0.6 s budget, exit 124
  // (the copy lives in a scratch dir, its requires bound to the real src/ — scripts/mutant-copy.mjs, never a file in src/)
  const shown = spawnSync('git', ['-C', REPO, 'show', 'c8aa8820:src/task-groups.js'], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 16 << 20 });
  if (shown.status !== 0 || !shown.stdout) console.log(`  SKIP ④ CONTROL: the base store c8aa8820 is not in this checkout (a depth-1 clone: ${String(shown.stderr || shown.error || '').trim().slice(0, 120)})`);
  else {
    const { TaskGroupManager: BaseStore } = mutantCopies('cli-call', REPO).load('src/task-groups.js', shown.stdout, 'base', { same: true }); // a revision of the file: it may equal HEAD (B-0d3e)
    const H = await routeHub(BaseStore, {});
    const realWrite = fs.writeFileSync;
    fs.writeFileSync = function (p, ...rest) { if (String(p).startsWith(H.ctx) && /TASK\.md/.test(String(p))) { const until = Date.now() + 1200; while (Date.now() < until) { /* the stalled mount */ } } return realWrite.call(this, p, ...rest); };
    try {
      const c = await run('data/bin/vibespace-task', ['progress', 'logged on the base store', '--timeout', '0.6'], { VIBESPACE_API: H.url });
      ok(c.code === 124 && verdictOf(/^vibespace-task: the hub did not answer in 0\.6 s/.test(c.err)), '④ CONTROL: the base store held the answer on the folder write — the CLI expired, exit 124 (and before this lane: it waited)', c);
    } finally { fs.writeFileSync = realWrite; }
  }
}

// ── ⑤ lane lg-store-writes, the U4/U5 cure (主开发's as-if-must 3): «NOT ON DISK» REACHES THE AGENT — a hub answer carrying
// `notOnDisk: true` prints ONE line on stderr whatever the CLI does with the rest (every CLI's call comes through call()) ──
console.log('⑤ an answer whose act is not on disk yet is SAID on stderr (once), never silent');
{
  ok(CC.notOnDiskLine(Buffer.from('{"success":true,"notOnDisk":true}'), 'vibespace-job') === 'vibespace-job: done, but not on disk yet — the hub keeps the change in memory and writes it when its storage answers; a restart of the hub before then loses it'
    && CC.notOnDiskLine(Buffer.from('{"success":true}'), 'vibespace-job') === '' && CC.notOnDiskLine(Buffer.from('{"notOnDisk":false}'), 'x') === ''
    && CC.notOnDiskLine(Buffer.from('{"items":[{"notOnDisk":true}]}'), 'x') === '' && CC.notOnDiskLine(Buffer.from('not json "notOnDisk":true'), 'x') === '',
    '⑤ notOnDiskLine: the line for a top-level notOnDisk:true only (not a nested field, not false, not a body that is not JSON)');
  const said = [];
  const realErr = process.stderr.write;
  const url = await hub((req, res) => { res.setHeader('content-type', 'application/json'); res.end(req.url === '/saved' ? '{"success":true}' : '{"success":true,"notOnDisk":true}'); });
  let a, b;
  process.stderr.write = (chunk, ...rest) => { said.push(String(chunk)); return true; };
  try { a = await CC.call(url + '/act', { method: 'POST', body: '{}', tool: 'vibespace-job' }); b = await CC.call(url + '/saved', { method: 'POST', body: '{}', tool: 'vibespace-job' }); }
  finally { process.stderr.write = realErr; }
  const bodyA = a ? await a.json() : null;
  ok(said.length === 1 && gateOf(/^vibespace-job: done, but not on disk yet — /.test(said[0])) && gateOf(bodyA) && bodyA.notOnDisk === true && gateOf(b) && b.status === 200,
    '⑤ call(): an answer with notOnDisk prints the line ONCE on stderr (the body still reaches the CLI whole); an answer without it prints nothing', { said, bodyA });
}

// ── ⑥ B-c2e9 (主开发 r8862): A TOOL's OUTPUT LANDS WHOLE — the class cure at a tool's start (cliStart → wholeOutput) ──
console.log('⑥ a tool that writes and exits at once loses nothing into a pipe; the census of data/bin');
{
  // THE CENSUS: every file in data/bin is a TOOL made whole at its start (it calls the helper's cliStart before any write but the
  // «helper missing» refusal) or a ROW with its reason (never made blocking: a loop that must keep serving, or no helper to load)
  const ROWS = {
    'acp-wrapper.js': 'a long-lived wrapper: it relays a live agent; its loop must keep serving while a reader is slow',
    'agy-wrapper.js': 'a long-lived wrapper: it relays a live agent; its loop must keep serving while a reader is slow',
    'chat-wrapper.js': 'a long-lived wrapper: the chat relay; its loop must keep serving while a reader is slow',
    'codex-chat-wrapper.js': 'a long-lived wrapper: the chat relay; its loop must keep serving while a reader is slow',
    'job-wrapper.js': 'a long-lived wrapper: a job\'s relay; its loop must keep serving while a reader is slow',
    'interactive-wrapper.js': 'a long-lived wrapper: an interactive conversation\'s terminal, screen and calls; its loop must keep serving while a reader is slow',
    'pty-wrapper.js': 'a long-lived wrapper: the terminal relay; its loop must keep serving while a reader is slow',
    'vibespace-hook.mjs': 'the hook: the harness reads it at its own events; not made blocking by the coordinator\'s word (r8862)',
    'vibespace-agy-ask.mjs': 'Antigravity\'s hook in front of its question tool: it reads one line and waits at the socket of its conversation\'s wrapper, never at the hub',
    'vibespace-hook-register.mjs': 'the hook\'s generated register: the same row as the hook',
    'vibespace-usage': 'the harness\'s statusLine command: a hook of the harness, the same row as the hook',
    'vibespace': 'the PERSON\'s own CLI at a terminal (interactive, readline): a terminal is already blocking by the runtime',
    'vibespace-claude-subscription-login.mjs': 'an interactive login helper a person runs at a terminal',
    'agent-browser': 'a static shim under the vendor\'s name: no hub, no helper to load; one short line',
    'agy-summaries.js': 'the hub\'s own one-shot child: it writes ONE answer and ends by itself (no exit at once: the loop drains it)',
    'interactive-call.mjs': 'a hook command of the harness (an interactive Claude Code\'s call and its answer): it writes ONE answer and exits only when that write is done (the write\'s own callback); it loads no helper: whatever goes wrong it says nothing',
    'agy-handover.js': 'the hub\'s own one-shot child (the conversation move, through its starter): it writes ONE line of JSON and ends by itself (no exit at once: the loop drains it)',
    'vibespace-opencode-op': 'a remote-side runner shipped over ssh (its reader is the hub, not an agent); no helper beside it there',
    'vibespace-remote-keeper': 'a remote-side daemon (long-lived); no helper beside it there',
    'vibespace-usage-scan': 'a remote-side scanner shipped over ssh stdin (its reader is the hub); no helper beside it there',
  };
  // what a BUILD writes into data/bin (gitignored; present on a built tree only — test-cli-registry's own rows): never a command
  const BUILT = {
    'vibespace-agentd.js': 'the device agent bundle npm run build:agentd writes: shipped to devices, a long-lived daemon there, not a command',
    'vibespace-agentd-attach.js': 'the device agent\'s attach bundle, shipped beside it: not a command',
    'vibespace-agentd.manifest.json': 'the device agent\'s manifest: data, not a program',
  };
  const BIN_DIR = path.join(REPO, 'data/bin');
  const BOOT_COPIES = ['cli-call.js', 'agent-cli-text.js'];   // the helpers a host copies BESIDE the tools at boot (src/…): never tools
  const files = fs.readdirSync(BIN_DIR).filter((f) => fs.statSync(path.join(BIN_DIR, f)).isFile() && !BOOT_COPIES.includes(f)).sort();
  const WRITE = /process\.(stdout|stderr)\.write\(|console\.(log|error|warn|info)\(/;
  const tools = [], rows = [], bad = [];
  for (const f of files) {
    const lines = fs.readFileSync(path.join(BIN_DIR, f), 'utf8').split('\n');
    const start = lines.findIndex((l) => /\bCC\.cliStart\(\{/.test(l) && !/^\s*\/\//.test(l));
    const firstWrite = lines.findIndex((l) => WRITE.test(l) && !/^\s*\/\//.test(l) && !/^\s*if \(!CC\) \{/.test(l));
    if (ROWS[f] || BUILT[f]) { if (start >= 0) bad.push(`${f}: a row that calls cliStart (it would be made blocking)`); else rows.push(f); continue; }
    if (start < 0) { bad.push(`${f}: neither a tool that calls cliStart nor a row with its reason`); continue; }
    if (firstWrite >= 0 && firstWrite < start) { bad.push(`${f}: a write at line ${firstWrite + 1} before cliStart at line ${start + 1}`); continue; }
    tools.push(f);
  }
  const CCSRC = fs.readFileSync(path.join(REPO, 'src/cli-call.js'), 'utf8');
  const actFirst = /function cliStart\(\{ tool, flags = \['--timeout', '--call-timeout'\] \} = \{\}\) \{\n  wholeOutput\(\);\n/.test(CCSRC);
  console.log(`  THE CENSUS of data/bin (${files.length} files): ${tools.length} tools made whole at their start (cliStart → wholeOutput): ${tools.join(', ')} · ${rows.length} rows NOT made blocking: ${rows.map((f) => `${f} (${ROWS[f] || BUILT[f]})`).join('; ')}`);
  ok(actFirst && !bad.length && tools.length + rows.length === files.length && Object.keys(ROWS).every((f) => files.includes(f)),
    `⑥ THE CENSUS: every agent-facing tool in data/bin loads the helper and makes its output whole at its start, before any write (${tools.length}); the wrappers, the hook and the rest are rows with their reason, never made blocking (${rows.length}); cliStart's first act is wholeOutput`, { bad, unknownRows: Object.keys(ROWS).filter((f) => !files.includes(f)), actFirst });
  // THE PLACED RUN (a stall placed in the window, never load): the real tool against a stand-in hub answering a 1 MiB result (more
  // than the socket takes at once, so the release's loss is certain: 主开发 r9044); its stdout a pipe whose reader is HELD 300 ms, the
  // tool exiting at once after its write. The release reads only what fit (exit 0, no word); the cure reads it whole. The vault
  // tool's run verb and the exit tool's run verb (the exit door of a paired machine)
  const BIG = 'x'.repeat(1024 * 1024 - 1) + '\n';
  const SMALL = 'y'.repeat(4095) + '\n';   // 主开发 r9044: a result the tool writes at once and exits on (the reader's own placed red below)
  const BIGH = await hub((req, res) => { let body = ''; req.on('data', (d) => { body += d; }); req.on('end', () => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/api/agent/vault/run') return res.end(JSON.stringify({ ok: true, exit: 0, signal: null, timedOut: false, truncated: false, ms: 1, stdout: BIG, stderr: '', scrubbed: { hits: 0, bytes: 0 }, redacted: 0, receipt: 'vr-0000000000000100' }));
    if (req.url === '/api/agent/exit/run' && body.includes('small.json')) return res.end(JSON.stringify({ stdout: SMALL, code: 0 }));
    if (req.url === '/api/agent/exit/run') return res.end(JSON.stringify({ stdout: BIG, code: 0 }));
    res.statusCode = 404; res.end('{}');
  }); });
  const held = (bin, args) => new Promise((resolve) => {
    const c = spawn(process.execPath, [bin, ...args], { env: { PATH: process.env.PATH, HOME: tmp, VIBESPACE_SESSION_TOKEN: 'vsst_test', VIBESPACE_API: BIGH }, stdio: ['ignore', 'pipe', 'pipe'] });
    let bytes = 0, err = '', code = null;
    // 主开发 r9044, PLACED (the pool reading at 764681426 and the probe at ba58e6f76: the exit tool's fallback wrote EVERY byte — one
    // writeSync took all of them — then exited INSIDE the hold, and the leg read 0): never pause() alone. Node's own flushStdio resumes
    // a child's readable stdio streams once it exits, and a stream with no listener then flows to nobody — the output gone, the
    // leg's own loss. THE READER HELD 300 ms by a 'readable' listener that reads nothing yet: a stream someone listens to for
    // 'readable' does not flow on resume(), so what came stays to be read when the hold ends (its own placed red below)
    const hold = () => { };
    c.stdout.on('readable', hold);
    c.stderr.on('data', (d) => { err += d; });
    c.on('exit', (x) => { code = x; });
    const kill = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 15000);
    setTimeout(() => { c.stdout.removeListener('readable', hold); let d; while ((d = c.stdout.read()) !== null) bytes += d.length; c.stdout.on('data', (x) => { bytes += x.length; }); c.stdout.resume(); }, 300);   // THE READER HELD 300 ms
    c.on('close', (x) => { clearTimeout(kill); resolve({ bytes, code: code === null ? x : code, err: err.trim().slice(0, 300) }); });
  });
  // the release's helper (cliStart without the act) and the fallback's (the handle's verb taken as absent), each BESIDE a copy of the
  // tool as a host has it (data/bin/cli-call.js next to the tool)
  const layout = (tag, ccText) => { const d = path.join(tmp, `whole-${tag}`, 'data', 'bin'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'cli-call.js'), ccText); for (const t of ['vibespace-vault', 'vibespace-exit']) fs.copyFileSync(path.join(BIN_DIR, t), path.join(d, t)); return d; };
  const REL = layout('release', editAnchor(CCSRC, "function cliStart({ tool, flags = ['--timeout', '--call-timeout'] } = {}) {\n  wholeOutput();\n", "function cliStart({ tool, flags = ['--timeout', '--call-timeout'] } = {}) {\n", 'src/cli-call.js'));
  // 主开发 r9044 (the pool reading at 764681426, the box zone: the exit tool's fallback read 0 of 204800 bytes once, exit 0, nothing
  // said; the vault tool's read whole in the same run): THE FALLBACK SAYS WHAT ITS WRITES MET. Its copy of the helper (beside the
  // copied tool, under this run's own folder — never the product file) records, and writes at the tool's exit beside the run
  // (fallback-rec-<tool>.json, the tool named by its own module): each stream's verdict (sync / as-is), the hub's answer (status, bytes), and every write call — its length, the
  // bytes each fs.writeSync took, how many full-pipe waits (EAGAIN), and any other error's code (the loop ends on it, its callback
  // told). The leg prints it for each fallback run, pass or not
  const recAt = (s) => s.replace('function syncWrite(fd) {', "// test-cli-call ⑥ (主开发 r9044): what the fallback's writes met — written at the tool's exit beside this copy's run (this copy only)\nconst TCC_REC = { stdout: null, stderr: null, answer: null, calls: [] };\nconst TCC_REC_AT = " + JSON.stringify(path.join(tmp, 'fallback-rec-')) + " + require('node:path').basename((require.main && require.main.filename) || 'tool') + '.json';\nprocess.on('exit', (code) => { try { require('node:fs').writeFileSync(TCC_REC_AT, JSON.stringify({ ...TCC_REC, exit: code })); } catch { /* the record is best-effort */ } });\nfunction syncWrite(fd) {");
  const FALL = layout('fallback', recAt([['function wholeOutput({ verb = true } = {}) {', 'function wholeOutput({ verb = false } = {}) {'],
    ['  return { stdout, stderr };\n', '  TCC_REC.stdout = stdout; TCC_REC.stderr = stderr;\n  return { stdout, stderr };\n'],
    ['    let off = 0, err = null;\n', '    let off = 0, err = null;\n    const rc = { fd, len: b.length, took: [], eagain: 0, err: null }; TCC_REC.calls.push(rc);\n'],
    ["      try { off += fs.writeSync(fd, b, off, b.length - off); } catch (e) { if (e && e.code === 'EAGAIN') { Atomics.wait(nap, 0, 0, 5); continue; } err = e; break; }",
      "      try { const n = fs.writeSync(fd, b, off, b.length - off); rc.took.push(n); off += n; } catch (e) { if (e && e.code === 'EAGAIN') { rc.eagain++; Atomics.wait(nap, 0, 0, 5); continue; } rc.err = String((e && (e.code || e.message)) || e); err = e; break; }"],
    ['settle(resolve, responseOf(r, buf, method));', 'TCC_REC.answer = { status: r.statusCode, bytes: buf.length }; settle(resolve, responseOf(r, buf, method));'],
  ].reduce((s, [a, b]) => editAnchor(s, a, b, 'src/cli-call.js'), CCSRC)));
  const recSaid = (f) => { let x = null; try { x = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return 'NO RECORD (the copy wrote none at its exit)'; }
    const out = (x.calls || []).filter((c) => c.fd === 1), all = (x.calls || []);
    return `stdout ${x.stdout} / stderr ${x.stderr}; the hub's answer ${x.answer ? `${x.answer.status}, ${x.answer.bytes} bytes` : 'none'}; ${out.length} write call(s) on stdout${out.map((c) => ` [${c.len} bytes: ${c.took.length} writeSync took ${c.took.reduce((a, n) => a + n, 0)} (${c.took.slice(0, 6).join(', ')}${c.took.length > 6 ? ', …' : ''}), ${c.eagain} full-pipe wait(s)${c.err ? `, then ${c.err} — the loop ended there` : ''}]`).join('')}; ${all.length - out.length} on stderr; exit ${x.exit}`; };
  const RUNS = [['the vault tool\'s run verb', 'vibespace-vault', ['run', '--', 'cat', 'big.json']], ['the exit tool\'s run verb', 'vibespace-exit', ['run', 'mac', '--', 'cat', 'big.json']]];
  const rowsOut = [];
  for (const [what, t, args] of RUNS) {
    const recFile = path.join(tmp, `fallback-rec-${t}.json`); try { fs.rmSync(recFile, { force: true }); } catch { }
    const cure = await held(path.join(BIN_DIR, t), args), rel = await held(path.join(REL, t), args), fb = await held(path.join(FALL, t), args);
    fb.met = recSaid(recFile);
    console.log(`  · ⑥ ${what}, the fallback (主开发 r9044) — what its writes met: ${fb.met}`);
    rowsOut.push({ what, cure: cure.bytes, release: rel.bytes, fallback: fb.bytes, codes: [cure.code, rel.code, fb.code] });
    ok(cure.code === 0 && cure.bytes === BIG.length, `⑥ ${what}: a ${BIG.length}-byte result, its reader held 300 ms, the tool exiting at once — read WHOLE (${cure.bytes} bytes, exit ${cure.code}) under ${process.version}`, cure);
    ok(rel.code === 0 && rel.bytes < BIG.length && !/cut|withheld/.test(rel.err), `RED CONTROL (the release: no act at the start): the same run reads SHORT — ${rel.bytes} of ${BIG.length} bytes, exit 0, no word — the leg above is red on it`, rel);
    ok(fb.code === 0 && fb.bytes === BIG.length, `⑥ ${what}, the handle's verb taken as absent: the fallback's synchronous writes read WHOLE (${fb.bytes} bytes)`, fb);
  }
  console.log(`  THE PLACED RUNS (${process.version}): ${rowsOut.map((r) => `${r.what} — cure ${r.cure}, release ${r.release}, fallback ${r.fallback} of ${BIG.length} bytes (exits ${r.codes.join('/')})`).join(' · ')}`);
  // ITS OWN PLACED RED (主开发 r9044): the reader as it was — paused, its 'data' listener attached only after a stall placed past the
  // tool's EXIT (100 ms after it: the tool always exits inside the hold) — over a 4096-byte result the real exit tool writes at once:
  // node's own flushStdio resumes the unread stream at the exit and it flows to nobody, 0 bytes, exit 0, nothing said; the reader
  // held by a 'readable' listener reads it whole after the same stall
  const afterExit = (form) => new Promise((resolve) => {
    const c = spawn(process.execPath, [path.join(BIN_DIR, 'vibespace-exit'), 'run', 'mac', '--', 'cat', 'small.json'], { env: { PATH: process.env.PATH, HOME: tmp, VIBESPACE_SESSION_TOKEN: 'vsst_test', VIBESPACE_API: BIGH }, stdio: ['ignore', 'pipe', 'pipe'] });
    let bytes = 0, code = null; const hold = () => { };
    if (form === 'as it was') c.stdout.pause(); else c.stdout.on('readable', hold);
    c.stderr.on('data', () => { });
    const closed = new Promise((r) => c.on('close', r));
    const kill = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 15000);
    c.on('exit', (x) => { code = x; setTimeout(async () => {
      if (form !== 'as it was') { c.stdout.removeListener('readable', hold); let d; while ((d = c.stdout.read()) !== null) bytes += d.length; }
      c.stdout.on('data', (d) => { bytes += d.length; }); c.stdout.resume();
      await closed; clearTimeout(kill); resolve({ form, bytes, code });
    }, 100); });
  });
  const wasR = await afterExit('as it was'), nowR = await afterExit('held by a readable listener');
  ok(wasR.code === 0 && wasR.bytes === 0 && nowR.code === 0 && nowR.bytes === SMALL.length,
    `RED CONTROL (the reader as it was, its listener after the tool's exit): node's own flushStdio drops a ${SMALL.length}-byte result the tool wrote whole — the old reader read ${wasR.bytes}, the reader held by a 'readable' listener ${nowR.bytes}`, { wasR, nowR });
}

for (const s of servers) { try { s.closeAllConnections?.(); s.close(); } catch { } }
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
console.log(failed ? `\n${failed} FAILED, ${passed} passed` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
