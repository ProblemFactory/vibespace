#!/usr/bin/env node
// INCIDENT H1 (lane bl-jobs; 主开发 r6929 / r6931 / r6933): THE HEAP BOUND FOLLOWS THE MACHINE — the fast half. PURE over planted
// readings and a fake execve: no hub starts, no machine is loaded, no real memory is asked. Each law with its RED (an anchored mutant):
//   §1 the table (src/heap-bound.js): a quarter of the control group's limit, else the machine's; the FLOOR the runtime's own limit
//      (never lower than today: no flag); the CEILING 8192 MB (主开发 r6976); an operator's flag (argv or NODE_OPTIONS, either spelling) left alone
//   §2 the control group's limit BY THE JOBS' RULE (主开发 r6948 (4)): the hub's cgroup and its ancestors, the tightest memory.max
//      («max» none, absent → the machine), one rule for src/jobs.js and the boot; the suite's injected reading (VS_NO_REAL_CLI only)
//   §3 THE ROAD (src/node-runtime.js reexecOnOwnRuntime, asked only by the hub's boot): ONE execve of the same binary with the flag
//      and the same arguments, under the marker; no flag → no exec; a supervised start, a runtime with no execve and Windows keep
//      today's bound, SAID; the second image says the line its first carried AND clears OUR flag for the Workers (never an operator's)
//   §4 every Worker and child keeps its own bound (L4) — MEASURED, no real memory: a child node at --max-old-space-size=1024 calls the
//      REAL clear, then a Worker with resourceLimits 64 reads its own limit (far under the flag's) and one with none reads the runtime's
//      own default (a plain child's); the RED control is the same child without the clear (the flag replaces the Worker's limit —
//      the premise measured on this runtime). The self-measure fork (a child process) keeps its execArgv [] (the release's); the
//      rebuild worker's cap is the floor carried by the exec
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { scratchDir, removeOwnTree, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const HB = require(path.join(ROOT, 'src/heap-bound.js'));
const NR = require(path.join(ROOT, 'src/node-runtime.js'));
const HSRC = fs.readFileSync(path.join(ROOT, 'src/heap-bound.js'), 'utf8');
const MC = mutantCopies('heap-bound', ROOT);
const mutant = (from, to, name) => MC.load('src/heap-bound.js', anchored(HSRC, from, to, name), name.replace(/\W+/g, '-').slice(0, 40));
const GB = 1024 * 1048576;

console.log('§1 the table');
{
  const T = (o) => HB.heapBoundOf({ runtimeMb: 4144, totalBytes: 128 * GB, ...o });
  const rows = [
    ['a pod at 8 GB → the floor, no flag', T({ limitBytes: 8 * GB }), 4144, null, 'runtime'],
    ['a pod at 32 GB (the chart\'s default limit) → a quarter, which IS the ceiling', T({ limitBytes: 32 * GB }), 8192, '--max-old-space-size=8192', 'control group'],
    ['a pod at 24 GB → a quarter', T({ limitBytes: 24 * GB }), 6144, '--max-old-space-size=6144', 'control group'],
    ['a pod at 64 GB → the ceiling (a quarter is more)', T({ limitBytes: 64 * GB }), 8192, '--max-old-space-size=8192', 'control group'],
    ['the 128 GB machine, no control group → the ceiling', T({}), 8192, '--max-old-space-size=8192', 'machine'],
    ['a runtime whose own limit is above the share → the floor', T({ limitBytes: 16 * GB, runtimeMb: 8000 }), 8000, null, 'runtime'],
  ];
  for (const [what, r, mb, flag, source] of rows) ok(r.mb === mb && r.flag === flag && r.source === source && /^\[runtime\] heap bound /.test(r.line), what, r);
  ok(T({ execArgv: ['--max-old-space-size=3000'] }).source === 'operator' && T({ execArgv: ['--max_old_space_size', '3000'] }).flag === null && T({ nodeOptions: '--trace-gc --max-old-space-size=2048' }).source === 'operator' && T({ nodeOptions: '--trace-gc --max-old-space-size 2048' }).source === 'operator' && T({ execArgv: ['--max-old-space-size-percentage=50'] }).source === 'operator' && T({ nodeOptions: '--max_old_space_size_percentage=40' }).source === 'operator' && T({ execArgv: ['--max-heap-size=6000'] }).source === 'operator' && T({ execArgv: ['--max-semi-space-size=64'] }).source !== 'operator', '(r7030: the runtime\'s percentage form, the engine\'s whole-heap size and the space form inside NODE_OPTIONS count too; another heap option does not) an operator\'s flag — in the arguments (either spelling) or in NODE_OPTIONS — is left as it stands: no flag of ours');
  ok(HB.SHARE === 0.25 && HB.CEILING_MB === 8192, 'the named constants: a quarter, 8 GB at most (主开发 r6976: a hub past a pod\'s limit ends every conversation of that person)');
  const off = T({ nodeOptions: '--max-old-space-size=0' });
  ok(off.source === 'operator' && off.flag === null, 'THE OFF ROAD: NODE_OPTIONS=--max-old-space-size=0 is an operator\'s flag — no flag of ours (0 is V8\'s «unset»: §4 measures that it keeps the runtime\'s own bound)', off);
  const unread = T({ limitRead: false });
  ok(unread.mb === 4144 && unread.flag === null && unread.source === 'unread' && /no control group's memory file could be read/.test(unread.line), 'A READING THAT CANNOT BE HAD ENDS AT THE RUNTIME\'S OWN BOUND (r7030 (a), V2): no memory file read at any level (cgroup v1, a hybrid layout) — the floor, no flag, said; never a quarter of the whole machine', unread);
  const guess = mutant('  if (!limitRead) return', '  if (false) return', 'the unread reading guessed');
  ok(guess.heapBoundOf({ runtimeMb: 4144, totalBytes: 128 * GB, limitRead: false }).mb === 8192, 'RED: a copy that guesses gives a container on a 128 GB host of that kind the machine\'s quarter, 8192 MB (the law above bites)');
  ok(T({ limitBytes: 0 }).mb === 4144 && T({ limitBytes: 0 }).flag === null && T({ limitBytes: 64 * GB, totalBytes: 16 * GB }).flag === null && T({ limitBytes: 64 * GB, totalBytes: 16 * GB }).source === 'runtime' && /below the control group's 65536 MB/.test(T({ limitBytes: 64 * GB, totalBytes: 16 * GB }).line), 'a limit of 0 ends at the floor; a limit ABOVE the machine\'s memory (an overcommitted pod) counts as the machine\'s');
  const noFloor = mutant('const floor = Math.max(0, Math.round(Number(runtimeMb) || 0));', 'const floor = 0;', 'the floor dropped');   // the floor itself: its later «mb <= floor» return would put it back otherwise
  ok(noFloor.heapBoundOf({ runtimeMb: 4144, limitBytes: 8 * GB }).mb === 2048, 'RED: without the floor a small pod would get LESS than the runtime gives today (the law above bites)');
  const noCeil = mutant('Math.min(CEILING_MB, share)', 'share', 'the ceiling dropped');
  ok(noCeil.heapBoundOf({ runtimeMb: 4144, totalBytes: 128 * GB }).mb === 32768, 'RED: without the ceiling the 128 GB machine would get 32 GB');
  const noOp = mutant("  if (operatorFlag({ execArgv, nodeOptions })) return", "  if (false) return", 'the operator ignored');
  ok(noOp.heapBoundOf({ runtimeMb: 4144, totalBytes: 128 * GB, execArgv: ['--max-old-space-size=3000'] }).flag !== null, 'RED: ignoring the operator\'s flag would add ours beside it');
}

console.log('§2 the control group\'s limit by the jobs\' rule, and the suite\'s reading');
{
  const sys = (files) => (f) => { if (Object.prototype.hasOwnProperty.call(files, f)) return files[f]; throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); };
  const pod = { '/proc/self/cgroup': '0::/\n', '/sys/fs/cgroup/memory.max': '34359738368\n' };
  const unit = { '/proc/self/cgroup': '0::/user.slice/u.slice/vs.service\n', '/sys/fs/cgroup/user.slice/u.slice/vs.service/memory.max': 'max\n', '/sys/fs/cgroup/user.slice/u.slice/memory.max': '17179869184\n', '/sys/fs/cgroup/user.slice/memory.max': '68719476736\n', '/sys/fs/cgroup/memory.max': 'max' };
  const RL = (files) => JSON.stringify(NR.readCgroupLimit({ readFile: sys(files) }));
  ok(RL(pod) === JSON.stringify({ bytes: 32 * GB, read: 1 }) && RL(unit) === JSON.stringify({ bytes: 16 * GB, read: 4 }), 'the limit: a pod\'s own (its namespace\'s root), a host unit\'s TIGHTEST of its cgroup and its ancestors (its slice\'s 16 GB under a 64 GB parent, «max» none)');
  ok(RL({ '/proc/self/cgroup': '0::/\n', '/sys/fs/cgroup/memory.max': 'max\n' }) === JSON.stringify({ bytes: null, read: 1 }) && RL({ '/proc/self/cgroup': '0::/a\n', '/sys/fs/cgroup/a/memory.max': 'garbage' }) === JSON.stringify({ bytes: null, read: 1 }), '«max» or no number in a file READ → no limit (the machine\'s total then): a machine truly not in a container');
  const v1 = { '/proc/self/cgroup': '12:memory:/docker/abc\n4:cpu:/docker/abc\n' };
  ok(RL(v1) === JSON.stringify({ bytes: null, read: 0 }) && RL({}) === JSON.stringify({ bytes: null, read: 0 }) && NR.heapOf({ env: {}, execArgv: [], readLimit: () => NR.readCgroupLimit({ readFile: sys(v1) }), totalMem: () => 128 * GB, runtimeMb: () => 4144 }).source === 'unread', 'NO FILE READ at any level (a cgroup v1 host: no «0::» line, no memory.max; or no proc file) is told apart: read 0 — the runtime\'s own bound, never the machine\'s quarter');
  ok(JSON.stringify(HB.cgroupDirsOf('12:cpu:/x\n0::/a/b\n')) === JSON.stringify([['/a/b', '/sys/fs/cgroup/a/b'], ['/a', '/sys/fs/cgroup/a'], ['/', '/sys/fs/cgroup']]) && JSON.stringify(HB.cgroupDirsOf('')) === JSON.stringify([['/', '/sys/fs/cgroup']]), 'the dirs: the «0::» line\'s cgroup and each ancestor up to the root (no line → the root)');
  const loose = mutant('if (mb === null || m < mb) { mb = m; cg = c; }', 'if (mb === null || m > mb) { mb = m; cg = c; }', 'the loosest limit');
  ok(loose.tightestLimitOf([['/a', '17179869184'], ['/', '68719476736']]).mb === 65536 && HB.tightestLimitOf([['/a', '17179869184'], ['/', '68719476736']]).mb === 16384, 'RED: a rule that kept the LOOSEST limit would bound a 16 GB unit by its 64 GB parent');
  const JS = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const readers = JS.slice(JS.indexOf('  _instanceLimit() {'), JS.indexOf('  _holdsBudget('));   // the two limit readers' own text (the file's other «0::» reads find the hub's own folder for other facts)
  ok(readers.length > 200 && (readers.match(/HB\.cgroupDirsOf\(/g) || []).length === 2 && (readers.match(/HB\.tightestLimitOf\(rows\)/g) || []).length === 2 && !/startsWith\('0::'\)|m < mb|path\.dirname\(p\)/.test(readers), 'ONE RULE: the jobs\' two limit readers (on the loop once, off it after) read through the same two steps — no second copy of the rule inside them', readers.length);
  const suiteNo = NR.heapOf({ env: { VS_NO_REAL_CLI: '1' }, execArgv: [] }), suiteYes = NR.heapOf({ env: { VS_NO_REAL_CLI: '1', VIBESPACE_HEAP_MEMORY_MB: '65536' }, execArgv: [], runtimeMb: () => 4144 });
  ok(suiteNo.flag === null && /a suite's hub/.test(suiteNo.line) && suiteYes.flag === '--max-old-space-size=8192' && suiteYes.source === 'control group', 'a suite\'s hub keeps today\'s bound unless its test injects a reading (then it is read as a control group\'s limit)');
  ok(NR.heapOf({ env: { VIBESPACE_HEAP_MEMORY_MB: '65536' }, execArgv: [], readLimit: () => ({ bytes: null, read: 1 }), totalMem: () => 8 * GB, runtimeMb: () => 4144 }).flag === null, 'outside a suite the injected reading is IGNORED (the real one stands)');
}

console.log('§3 the road: one execve');
{
  const S2 = fs.realpathSync(scratchDir('heap-bound-root'));
  process.on('exit', () => { try { removeOwnTree(S2); } catch { } });
  const run = (over = {}) => { const calls = []; const r = NR.reexecOnOwnRuntime({ root: S2, env: {}, execPath: '/opt/node', argv: ['/opt/node', '/srv/server.js', '--x'], execArgv: ['--inspect'], platform: 'linux', version: 'v22.0.0', execve: (...a) => { calls.push(a); }, log: () => { }, clearFlag: () => { }, heapBound: true, heap: HB.heapBoundOf({ runtimeMb: 4144, totalBytes: 128 * GB }), ...over }); return { r, calls }; };
  const a = run();
  ok(a.calls.length === 1 && JSON.stringify(a.calls[0][1]) === JSON.stringify(['/opt/node', '--inspect', '--max-old-space-size=8192', '/srv/server.js', '--x']) && a.calls[0][0] === '/opt/node', 'a plain start: ONE execve of the SAME binary, the flag after its own arguments, the same script and arguments', a.calls[0] && a.calls[0][1]);
  ok(a.calls[0][2].VIBESPACE_HEAP_REEXEC === 'heap' && !('VIBESPACE_RUNTIME_REEXEC' in a.calls[0][2]) && /heap bound 8192 MB/.test(a.calls[0][2].VIBESPACE_HEAP_LINE) && a.calls[0][2].VIBESPACE_HEAP_FLOOR_MB === '4144', '… under the marker (no second exec), carrying the line and the floor to the second image');
  const b = run({ heap: HB.heapBoundOf({ runtimeMb: 4144, limitBytes: 8 * GB }) });
  ok(b.calls.length === 0, 'a bound that is the floor: no exec at all');
  const c = run({ env: { VIBESPACE_START_FD: '3' } }), d = run({ execve: undefined }), w = run({ platform: 'win32' });
  ok(c.calls.length === 0 && /kept — a supervised start/.test(c.r.heap.line) && d.calls.length === 0 && /kept — no execve here/.test(d.r.heap.line) && w.calls.length === 0 && /kept — no execve here/.test(w.r.heap.line), 'a supervised start, a runtime with NO execve and Windows: today\'s bound, SAID in the boot line', [c.r.heap.line, d.r.heap.line, w.r.heap.line]);
  const e = run({ env: { VIBESPACE_RUNTIME_REEXEC: 'v22.0.0', VIBESPACE_HEAP_REEXEC: 'switch', VIBESPACE_HEAP_LINE: '[runtime] heap bound 8192 MB — the ceiling' } });
  ok(e.calls.length === 0 && e.r.state === 'already' && e.r.heap.line === '[runtime] heap bound 8192 MB — the ceiling', 'the second image of a runtime switch that carried the bound: no exec, and it says the line its first image carried');
  // r7030 (b): A HEAP-ONLY REPLACE HAS ITS OWN STATE AND WORDS — never «switched from»
  const RB = require(path.join(ROOT, 'src/server/runtime-boot.js'));
  const second = (env) => run({ env, clearFlag: () => { } }).r;
  const hb = second({ VIBESPACE_HEAP_REEXEC: 'heap', VIBESPACE_HEAP_LINE: a.calls[0][2].VIBESPACE_HEAP_LINE });
  const said = RB.create({ rootDir: S2, switched: hb, log: () => { } }).line();
  ok(hb.state === 'heap-bound' && !('from' in hb) && /heap bound 8192 MB/.test(hb.heap.line) && !/switched from/.test(said), 'the second image of a heap-ONLY replace says «heap-bound» and the bound — the boot\'s line and Diagnostics name no runtime switch that did not happen', { state: hb.state, said });
  const NRSRC = fs.readFileSync(path.join(ROOT, 'src/node-runtime.js'), 'utf8');
  const lies = MC.load('src/node-runtime.js', anchored(NRSRC, "{ ...env, VIBESPACE_HEAP_REEXEC: 'heap', VIBESPACE_HEAP_LINE: heap.line,", "{ ...env, VIBESPACE_RUNTIME_REEXEC: version, VIBESPACE_HEAP_LINE: heap.line,", 'the heap replace marked as a switch'), 'heap-as-switch');
  const lc = []; lies.reexecOnOwnRuntime({ root: S2, env: {}, execPath: '/opt/node', argv: ['/opt/node', '/srv/server.js'], execArgv: [], platform: 'linux', version: 'v22.0.0', execve: (...x) => { lc.push(x); }, log: () => { }, clearFlag: () => { }, heapBound: true, heap: HB.heapBoundOf({ runtimeMb: 4144, totalBytes: 128 * GB }) });
  const lied = lc[0] ? lies.reexecOnOwnRuntime({ root: S2, env: lc[0][2], execPath: '/opt/node', argv: ['/opt/node', '/srv/server.js'], execArgv: lc[0][1].slice(1, -1), platform: 'linux', version: 'v22.0.0', execve: () => { }, log: () => { }, clearFlag: () => { }, heapBound: true }) : null;
  ok(!!lied && lied.state === 'already' && /switched from v22\.0\.0/.test(RB.create({ rootDir: S2, switched: lied, log: () => { } }).line()), 'RED: a copy that marks the heap replace as a runtime switch makes the boot say «switched from v22.0.0» (the law above bites)', lied && lied.state);
  const refused = run({ execve: () => { throw Object.assign(new Error('refused'), { code: 'EACCES' }); } });
  ok(refused.r.heap.flag === null && /kept — the replace was refused \(EACCES\): the runtime's own bound/.test(refused.r.heap.line) && refused.r.refused === 'EACCES', 'a replace the runtime REFUSES (it throws): the hub starts on its own bound, said — never a start that throws at the first line', refused.r.heap);
  const f = run({ heapBound: undefined });
  ok(f.calls.length === 0 && f.r.state === 'none' && !('heap' in f.r), 'a caller that does not ask (the device agent, every older caller): the switch alone — no exec for a bound, the answer as before', f.r);
  ok(/reexecOnOwnRuntime\(\{ root: path\.join\(rootDir, 'data'\), env, log, heapBound: true \}\)/.test(fs.readFileSync(path.join(ROOT, 'src/server/runtime-boot.js'), 'utf8')) && !/heapBound/.test(fs.readFileSync(path.join(ROOT, 'src/agentd/agentd.js'), 'utf8')), 'ONLY the hub\'s boot asks for the bound; the device agent\'s call does not');
  let cleared = 0; const clearFlag = () => { cleared++; };
  const g = run({ env: { VIBESPACE_RUNTIME_REEXEC: 'v22.0.0', VIBESPACE_HEAP_REEXEC: 'switch', VIBESPACE_HEAP_LINE: '[runtime] heap bound 8192 MB — the ceiling' }, clearFlag });
  const gh = run({ env: { VIBESPACE_HEAP_REEXEC: 'heap', VIBESPACE_HEAP_LINE: '[runtime] heap bound 8192 MB — the ceiling' }, clearFlag });
  const h = run({ env: { VIBESPACE_RUNTIME_REEXEC: 'v22.0.0' }, clearFlag });
  const k = run({ env: { VIBESPACE_RUNTIME_REEXEC: 'v22.0.0', VIBESPACE_HEAP_LINE: 'x' }, clearFlag, heapBound: undefined });
  ok(cleared === 2 && g.r.heap.workersCleared === true && gh.r.heap.workersCleared === true && h.r.heap.workersCleared === false && !('heap' in k.r), 'the second image clears the flag for the Workers ONCE per start, and only when the bound is OURS (the replace\'s own mark, «switch» or «heap») — a runtime switch alone or an operator\'s flag is never cleared; a caller that does not ask clears nothing', { cleared, g: g.r.heap, h: h.r.heap });
  const NSRC = fs.readFileSync(path.join(ROOT, 'src/node-runtime.js'), 'utf8');
  ok(/execve\(cur\.node, \[cur\.node, \.\.\.execArgv, \.\.\.heapArgs, \.\.\.argv\.slice\(1\)\]/.test(NSRC), 'when the runtime switch is due, the bound rides THAT execve (one, never two)');
  ok(/const said = \[heapLine, TR\.bootLine\(\)/.test(fs.readFileSync(path.join(ROOT, 'src/server/runtime-boot.js'), 'utf8')), 'the boot says the bound and where it came from, once');
}

console.log('§4 every Worker and child keeps its own bound — measured');
{
  const S4 = fs.realpathSync(scratchDir('heap-bound-workers'));
  process.on('exit', () => { try { removeOwnTree(S4); } catch { } });
  const probe = path.join(S4, 'probe.cjs');
  fs.writeFileSync(probe, `const v8 = require('v8'); const { Worker } = require('worker_threads');
const lim = () => Math.round(v8.getHeapStatistics().heap_size_limit / 1048576);
if (process.argv[2] === 'ref') { process.stdout.write(JSON.stringify({ main: lim() }) + '\\n'); return; }
if (process.argv[2] === 'clear') require(${JSON.stringify(path.join(ROOT, 'src/node-runtime.js'))}).clearHeapFlagForWorkers();
const inWorker = (resourceLimits) => new Promise((res, rej) => { const w = new Worker("require('worker_threads').parentPort.postMessage(Math.round(require('v8').getHeapStatistics().heap_size_limit / 1048576))", { eval: true, ...(resourceLimits ? { resourceLimits } : {}) }); w.once('message', (m) => { res(m); w.terminate(); }); w.once('error', rej); });
(async () => { const capped = await inWorker({ maxOldGenerationSizeMb: 64 }); const plain = await inWorker(null); process.stdout.write(JSON.stringify({ main: lim(), capped, plain }) + '\\n'); })().catch((e) => { process.stdout.write(JSON.stringify({ error: String(e && e.message) }) + '\\n'); process.exitCode = 1; });
`);
  const child = (args, env = {}) => new Promise((resolve) => execFile(process.execPath, args, { encoding: 'utf8', timeout: 30000, env: { PATH: process.env.PATH || '', ...env } }, (_e, stdout, stderr) => { let j = null; try { j = JSON.parse(String(stdout || '').trim().split('\n').pop()); } catch { } resolve(j || { error: String(stderr || stdout || '').slice(0, 300) }); }));
  const [ref, clear, keep, offRoad] = await Promise.all([child([probe, 'ref']), child(['--max-old-space-size=1024', probe, 'clear']), child(['--max-old-space-size=1024', probe, 'keep']), child([probe, 'ref'], { NODE_OPTIONS: '--max-old-space-size=0' })]);
  ok(Number(ref.main) > 0 && Number(offRoad.main) === Number(ref.main), 'THE OFF ROAD, measured: a start under NODE_OPTIONS=--max-old-space-size=0 runs on the runtime\'s own bound (a plain child\'s), and the boot reads it as the operator\'s flag (§1)', { offRoad, ref });
  ok(Number(keep.capped) >= 1024 && Number(keep.plain) >= 1024, 'THE PREMISE, measured on this runtime (the RED control): without the clear a Worker with resourceLimits 64 and one with none both read the parent flag\'s value — the flag is process-wide and replaces a Worker\'s limit', keep);
  ok(Number(clear.main) >= 1024 && Number(clear.capped) > 0 && Number(clear.capped) < 512, 'after the REAL clear the main heap keeps its bound and a Worker with resourceLimits 64 keeps ITS OWN limit (the history lanes\' 768 MB, search-index\'s 1536 MB, the rebuild\'s cap stand as before)', clear);
  ok(Number(ref.main) > 0 && Math.abs(Number(clear.plain) - Number(ref.main)) <= 160, 'after the clear a Worker with no limit of its own gets the runtime\'s own default (a plain child\'s), never the flag\'s — every other worker as before', { clear, ref });
  ok(/fork\(probePath, \[\], \{[^\n]*serialization: 'json', execArgv: \[\] \}\)/.test(fs.readFileSync(path.join(ROOT, 'src/server/cli-self-measure.js'), 'utf8')), 'the self-measure fork (a child PROCESS: fork inherits execArgv by default) passes execArgv [] — the release\'s own, kept: the hub\'s flag never reaches it');
  const UH = fs.readFileSync(path.join(ROOT, 'src/usage-history.js'), 'utf8');
  ok(/const mainMb = Number\(process\.env\.VIBESPACE_HEAP_FLOOR_MB\) > 0 \? Number\(process\.env\.VIBESPACE_HEAP_FLOOR_MB\)/.test(UH) && /Math\.max\(capMb, mainMb\)/.test(UH), 'the rebuild worker\'s cap is the runtime\'s own limit (the floor carried across the exec), never the raised bound');
}
report();
