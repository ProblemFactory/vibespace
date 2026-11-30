#!/usr/bin/env node
// test-caps-held.mjs — A WRAPPER's CAPS ARE A FACT OF ITS PROCESS, HELD IN MEMORY (lane hub-loop-stalls, (f) of 主开发 r6052; the form
// r6367 corrected). Every wrapper sets meta.caps ONCE at the top of its script, so the caps a running wrapper adverts never change while
// it runs. The thirteen synchronous callers of src/server/wrapper-files.js wrapperCaps (a delivery's routing, one of them over EVERY
// session; the permission rules; the pool; a person's send; ws-handler) read them from a copy held per session: dropped and PRIMED off
// the loop at each pty's birth (session-stdout setupSessionPty), taken only when the side file names a LIVE wrapper process, dropped with
// the session's files. NO JUDGEMENT CHANGES: an ask before the copy lands reads the file once, as the release did. The witness
// throughout is the tree's own: src/server/loop-blame.js's wrapper of every synchronous fs call of this main thread.
//   ① THE STEADY STATE — a delivery's loop over N sessions answers from the copies: ZERO synchronous calls, every answer the release's.
//      RED: the release (no copy held): N reads of N side files, each with its resolver's existence check.
//   ② THE GAP — an ask while the prime's read is still out reads the side file ONCE and answers what the release answers, counted and
//      said by name. RED: a copy whose gap answers «no side file» for a file that is there.
//   ③ A SPAWN WHOSE FIRST READ MEETS THE PREVIOUS PROCESS's FILE (its pid not a live wrapper): not taken; read again; the new
//      process's file taken. The asks meanwhile read the file, as the release did.
//   ④ A RESTARTED WRAPPER's FIRST SEND — the pty's birth drops the old process's copy in the same turn: the next ask is judged on the
//      new process's file. RED: a copy kept across the birth answers the OLD process's caps.
//   ⑤ A PAIRED MACHINE's SESSION (its side file on its own machine): the copy holds the release's own answer (no file on this hub)
//      with no walk of /proc per ask. RED: the release walks /proc at every ask (a socket path given).
//   ⑥ THE END: the session's files removed ⇒ its copy dropped. THE BOUND: a side file that never names a live process ⇒ said by
//      name, and each ask reads the file, as the release did.
//   ⑦ THE WIRING: setupSessionPty primes for a chat session before its consumer; removeWrapperFiles drops; the thirteen callers read
//      through wrapperCaps.
import './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError('ok(cond, name): the condition is not a boolean — the arguments are swapped'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
// a prime's wait is an UNREF'd timer (a hub never stays up for it): an await here holds this suite's own loop meanwhile
const alive = async (p) => { const k = setInterval(() => { }, 20); try { return await p; } finally { clearInterval(k); } };
const sleep = (ms) => alive(new Promise((r) => setTimeout(r, ms)));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-caps-held-'));
const BUF = path.join(TMP, 'session-buffers'); fs.mkdirSync(BUF, { recursive: true });
const PROC = path.join(TMP, 'proc'); fs.mkdirSync(PROC, { recursive: true });   // a stand-in /proc: <pid>/cmdline

// THE WITNESS: the tree's own wrapper of every synchronous fs call of this thread, installed before the product loads
const LB = require(path.join(REPO, 'src/server/loop-blame.js'));
LB.install({ root: REPO });
let inWin = null;
LB.setHook({ before() { }, after(fn, args, ms) { if (inWin) inWin.push({ fn, file: String(LB.pathOf(args[0]) || '?'), ms }); } });
const syncIn = (f) => { const calls = []; inWin = calls; let r; try { r = f(); } finally { inWin = null; } return { r, calls }; };
const words = (calls) => (calls.length ? calls.map((c) => `${c.fn} ${path.basename(c.file)}`).join(', ') : 'none');

const WF = require(path.join(REPO, 'src/server/wrapper-files.js'));
let pidSeq = 4194304 + 100;   // above every pid_max a stand-in /proc entry is all that names it
const liveWrapper = () => { const pid = ++pidSeq; fs.mkdirSync(path.join(PROC, String(pid)), { recursive: true }); fs.writeFileSync(path.join(PROC, String(pid), 'cmdline'), ['node', '/opt/vibespace/data/bin/chat-wrapper.js', 'x.buf', 'x.json'].join('\0')); return pid; };
const deadPid = () => ++pidSeq;   // no /proc entry: the previous process, gone
const CAPS_A = { frameFile: true, peerMessage: false, inputQueue: false };
const CAPS_B = { frameFile: true, peerMessage: true, inputQueue: true, queueVerbs: ['remove', 'steer', 'steer-all', 'reorder'], queueResync: true };
const side = (id, pid, caps) => fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ pid, startedAt: Date.now(), mode: 'chat', caps }));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const releaseAnswer = (id, sock = null) => WF.capsOfMeta((() => { try { return JSON.parse(fs.readFileSync(path.join(BUF, id + '.json'), 'utf8')); } catch { return null; } })());
const prime = (id, o = {}) => WF.primeWrapperCaps(BUF, id, o.sock || null, { procDir: PROC, everyMs: 20, boundMs: 2000, log: () => { }, ...o });

console.log('— ① THE STEADY STATE: a delivery\'s loop over N sessions answers from the copies');
{
  const N = 40, ids = Array.from({ length: N }, (_, i) => `w-steady-${i}`);
  for (const [i, id] of ids.entries()) side(id, liveWrapper(), i % 2 ? CAPS_B : CAPS_A);
  await alive(Promise.all(ids.map((id) => prime(id))));
  const { r, calls } = syncIn(() => ids.map((id) => WF.wrapperCaps(BUF, id, null)));
  ok(calls.length === 0 && r.every((c, i) => same(c, releaseAnswer(ids[i]))), `a delivery's loop over ${N} sessions (wrapperCaps per session, as conversation-deliver's routing asks) — ZERO synchronous calls on the loop, every answer the release's (${words(calls)})`);
  const fresh = Array.from({ length: N }, (_, i) => `w-release-${i}`);
  for (const [i, id] of fresh.entries()) side(id, liveWrapper(), i % 2 ? CAPS_B : CAPS_A);
  const rel = syncIn(() => fresh.map((id) => WF.wrapperCaps(BUF, id, null)));
  const reads = rel.calls.filter((c) => c.fn === 'readFileSync' && /w-release-\d+\.json$/.test(c.file)).length;
  ok(reads === N && rel.calls.length >= 2 * N, `RED — the release (no copy held): ${reads} synchronous reads of ${N} side files on the loop, ${rel.calls.length} synchronous calls in all (each read behind its resolver's existence check)`);
  const mutated = WF.wrapperCaps(BUF, ids[1], null); mutated.queueVerbs.push('x'); mutated.inputQueue = 'changed';
  ok(same(WF.wrapperCaps(BUF, ids[1], null), releaseAnswer(ids[1])), 'a caller that changes the answer it got changes nobody else\'s (each ask gets its own copy of the held caps)');
}

console.log('— ② THE GAP: an ask before the copy lands reads the file once, as the release did');
{
  const id = 'w-gap'; side(id, liveWrapper(), CAPS_B);
  let let_go; const held = new Promise((r) => { let_go = r; });
  const slowFsp = { ...fs.promises, readFile: async (...a) => { await held; return fs.promises.readFile(...a); } };
  const said = []; const cl = console.log; console.log = (...x) => { said.push(x.join(' ')); cl(...x); };
  const g0 = WF.capsGapReads();
  const p = prime(id, { fsp: slowFsp });
  let gap; try { gap = syncIn(() => WF.wrapperCaps(BUF, id, null)); } finally { console.log = cl; }
  const sideReads = gap.calls.filter((c) => c.fn === 'readFileSync' && c.file.endsWith(id + '.json')).length;
  ok(same(gap.r, releaseAnswer(id)) && gap.r.reason === 'ok' && sideReads === 1 && WF.capsGapReads() === g0 + 1 && said.some((l) => l.includes(`[caps] ${id}: asked before its wrapper's caps were held`)),
    `the gap's ask (the prime's read still out) reads the side file ONCE and answers what the release answers (frameFile ${gap.r.frameFile}, peerMessage ${gap.r.peerMessage}, inputQueue ${gap.r.inputQueue}) — counted (${WF.capsGapReads() - g0}) and said by name`, { calls: words(gap.calls), said });
  let_go(); await alive(p);
  const after = syncIn(() => WF.wrapperCaps(BUF, id, null));
  ok(after.calls.length === 0 && same(after.r, releaseAnswer(id)), '…and once the prime lands, the next ask reads nothing on the loop');
  // RED: a copy whose gap answers «no side file» for a file that is there (the form r6367 (1) refused)
  const M = mutantCopies('caps-held-gap', REPO);
  const src = anchored(read('src/server/wrapper-files.js'), "  const { sidecar } = resolveWrapperFiles(BUFFERS_DIR, id, sockPath, opts);\n  let m;\n  try { m = JSON.parse(fs.readFileSync(sidecar, 'utf-8')); } catch { return capsOfMeta(null); }",
    "  if (!opts && capsPriming.has(key)) return capsOfMeta(null);\n  const { sidecar } = resolveWrapperFiles(BUFFERS_DIR, id, sockPath, opts);\n  let m;\n  try { m = JSON.parse(fs.readFileSync(sidecar, 'utf-8')); } catch { return capsOfMeta(null); }", 'the gap\'s release read');
  const MW = M.load('src/server/wrapper-files.js', src, 'gap-missing');
  let let_go2; const held2 = new Promise((r) => { let_go2 = r; });
  const p2 = MW.primeWrapperCaps(BUF, id, null, { procDir: PROC, everyMs: 20, boundMs: 2000, log: () => { }, fsp: { ...fs.promises, readFile: async (...a) => { await held2; return fs.promises.readFile(...a); } } });
  const mg = MW.wrapperCaps(BUF, id, null);
  let_go2(); await alive(p2);
  ok(mg.reason === 'no-sidecar' && mg.peerMessage === false && !same(mg, releaseAnswer(id)), `RED — a copy whose gap answers «no side file»: the same ask is judged on ${mg.reason} (peerMessage false, inputQueue false) though the file says peerMessage true, inputQueue true`);
}

console.log('— ③ A SPAWN WHOSE FIRST READ MEETS THE PREVIOUS PROCESS\'s FILE');
{
  const id = 'w-spawn'; side(id, deadPid(), CAPS_A);   // the previous process's file: its pid names no live wrapper
  const p = prime(id);
  await sleep(60);
  const meanwhile = syncIn(() => WF.wrapperCaps(BUF, id, null));
  ok(same(meanwhile.r, releaseAnswer(id)) && meanwhile.calls.some((c) => c.fn === 'readFileSync' && c.file.endsWith(id + '.json')), 'while the side file names no live wrapper, the copy is not taken — an ask reads the file, as the release did');
  const pidB = liveWrapper(); side(id, pidB, CAPS_B);   // the new process writes its own
  const got = await alive(p);
  const after = syncIn(() => WF.wrapperCaps(BUF, id, null));
  ok(got && got.pid === pidB && after.calls.length === 0 && same(after.r, releaseAnswer(id)) && after.r.inputQueue === true, `the new process's file taken once it is there (pid ${got && got.pid}): its caps, read nothing on the loop`);
}

console.log('— ④ A RESTARTED WRAPPER\'s FIRST SEND is judged on the new process\'s caps');
{
  const id = 'w-restart'; side(id, liveWrapper(), CAPS_A);
  await alive(prime(id));
  ok(WF.wrapperCaps(BUF, id, null).inputQueue === false, 'the copy held for the first process (no queue)');
  side(id, liveWrapper(), CAPS_B);   // a restart: the new process is up and has written its own file
  const p = prime(id);   // the new pty's birth (setupSessionPty), and in the same turn the person's send asks
  const send = syncIn(() => WF.wrapperCaps(BUF, id, null));
  ok(send.r.inputQueue === true && same(send.r, releaseAnswer(id)), `the first send after the birth is judged on the NEW process's caps (inputQueue ${send.r.inputQueue}) — the old copy was dropped in the birth's own turn, the ask read the file`);
  await alive(p);
  // RED: a copy kept across the birth (the drop taken out of a copy) answers the OLD process's caps
  const M = mutantCopies('caps-held-keep', REPO);
  const src = anchored(read('src/server/wrapper-files.js'), "  heldCaps.delete(key);   // in THIS turn", "  // heldCaps.delete(key);   // in THIS turn", 'the drop at the birth');
  const MW = M.load('src/server/wrapper-files.js', src, 'keep-copy');
  const id2 = 'w-restart-red'; side(id2, liveWrapper(), CAPS_A);
  await alive(MW.primeWrapperCaps(BUF, id2, null, { procDir: PROC, everyMs: 20, boundMs: 2000, log: () => { } }));
  side(id2, liveWrapper(), CAPS_B);
  const p2 = MW.primeWrapperCaps(BUF, id2, null, { procDir: PROC, everyMs: 20, boundMs: 2000, log: () => { } });
  const stale = MW.wrapperCaps(BUF, id2, null);
  await alive(p2);
  ok(stale.inputQueue === false && !same(stale, releaseAnswer(id2)), 'RED — a copy kept across the birth: the first send is judged on the OLD process\'s caps (no queue) though the running wrapper serves one');
}

console.log('— ⑤ A PAIRED MACHINE\'s SESSION: the release\'s own answer, held, with no /proc walk per ask');
{
  const id = 'w-paired', sock = '/run/vibespace/paired-sock-1';
  for (let i = 0; i < 30; i++) liveWrapper();   // a /proc with entries to walk
  let walks = 0; const fspW = { ...fs.promises, readdir: async (...a) => { if (path.resolve(String(a[0])) === PROC) walks++; return fs.promises.readdir(...a); } };
  await alive(prime(id, { remote: true, sock, fsp: fspW }));
  const asks = syncIn(() => [1, 2, 3].map(() => WF.wrapperCaps(BUF, id, sock)));
  ok(walks === 0 && asks.calls.length === 0 && asks.r.every((c) => c.reason === 'no-sidecar'), `held once with no walk of /proc (${walks}); three asks read nothing on the loop and answer the release's own «no side file on this hub» (${asks.r[0].reason})`);
  const rel = syncIn(() => WF.wrapperCaps(BUF, 'w-paired-release', sock, { procDir: PROC }));
  ok(rel.calls.some((c) => c.fn === 'readdirSync' && path.resolve(c.file) === PROC) && rel.r.reason === 'no-sidecar', `RED — the release walks /proc at EVERY ask of such a session (a socket path given): ${rel.calls.filter((c) => c.fn === 'readdirSync' || c.fn === 'readFileSync').length} synchronous calls for one ask`);
}

console.log('— ⑥ THE END and THE BOUND');
{
  const id = 'w-end'; side(id, liveWrapper(), CAPS_B);
  await alive(prime(id));
  WF.removeWrapperFiles(BUF, id);
  const gone = syncIn(() => WF.wrapperCaps(BUF, id, null));
  ok(gone.r.reason === 'no-sidecar' && gone.calls.some((c) => c.file.endsWith(id + '.json')), 'the session\'s files removed (removeWrapperFiles, every end path\'s one list) — its copy dropped: the next ask reads, and there is no file');
  const idb = 'w-bound'; side(idb, deadPid(), CAPS_A);
  const said = [];
  const got = await alive(WF.primeWrapperCaps(BUF, idb, null, { procDir: PROC, everyMs: 20, boundMs: 120, log: (l) => said.push(l) }));
  const after = syncIn(() => WF.wrapperCaps(BUF, idb, null));
  ok(got === null && said.some((l) => l.includes(`[caps] ${idb}: its wrapper's caps were not held within 120 ms (its side file names no live wrapper process)`)) && same(after.r, releaseAnswer(idb)) && after.calls.some((c) => c.fn === 'readFileSync'), 'a side file that never names a live wrapper: said by name at the bound, and each ask reads the file, as the release did');
}

console.log('— ⑦ THE WIRING');
{
  const ss = read('src/server/session-stdout.js'), wf = read('src/server/wrapper-files.js');
  const i = ss.indexOf('WF.primeWrapperCaps(BUFFERS_DIR, id, session.socketPath, { remote: !!session.host })'), j = ss.indexOf("    const streamProto = capsOf(session.backend).streamProtocol;");
  const fnAt = ss.lastIndexOf('function setupSessionPty(', i);
  ok(i > 0 && j > i && fnAt > 0 && ss.indexOf('\nfunction ', fnAt + 10) > j && /if \(session\.mode === 'chat'\) \{ try \{ WF\.primeWrapperCaps/.test(ss), 'setupSessionPty primes a chat session\'s caps at its pty\'s birth, before its stream consumer is chosen');
  ok(/function removeWrapperFiles\(BUFFERS_DIR, id\) \{\n  dropWrapperCaps\(id\);/.test(wf), 'removeWrapperFiles (every end path\'s one list) drops the copy');
  const CLASS = { 'src/server/conversation-deliver.js': 4, 'src/server/permission-rules.js': 1, 'src/server/usage-pool-engine.js': 2, 'src/server/user-input.js': 3, 'src/ws-handler.js': 3 };
  const counts = Object.fromEntries(Object.keys(CLASS).map((f) => [f, read(f).split('\n').filter((l) => /\bwrapperCaps\(/.test(l) && !/^\s*(\*|\/\/)/.test(l)).length]));   // code lines, never a comment's
  ok(Object.entries(CLASS).every(([f, n]) => counts[f] === n), `the thirteen callers read through wrapperCaps, none around it (${JSON.stringify(counts)})`);
}

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
