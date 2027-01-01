#!/usr/bin/env node
// test-caps-held.mjs — A WRAPPER's CAPS, HELD IN MEMORY, ANSWER WHAT THE RELEASE's READ WOULD AT EVERY ASK (lane hub-loop-stalls, (f)
// of 主开发 r6052; the form r6367 corrected; r6410's cure). Every wrapper sets meta.caps at the top of its script and ONE writes them again
// in the same process (the census, ⑪: chat-wrapper proveState adds the steer pair at the CLI's first state word, writes its side file,
// then publishes queue_changed with its verbs). The thirteen synchronous callers of src/server/wrapper-files.js wrapperCaps (a delivery's routing, one of them over EVERY
// session; the permission rules; the pool; a person's send; ws-handler) read them from a copy held per session: dropped and PRIMED off
// the loop at each pty's birth (session-stdout setupSessionPty), taken only when the side file names a LIVE wrapper process, dropped with
// the session's files, RENEWED when the stream's publication of the verbs differs. NO JUDGEMENT CHANGES: an ask before the copy lands
// reads the file once, as the release did. The witness
// throughout is the tree's own: src/server/loop-blame.js's wrapper of every synchronous fs call of this main thread.
//   ① THE STEADY STATE — a delivery's loop over N sessions answers from the copies: ZERO synchronous calls, every answer the release's.
//      RED: the release (no copy held): N reads of N side files, each with its resolver's existence check.
//   ② THE GAP — an ask while the prime's read is still out reads the side file ONCE and answers what the release answers, counted and
//      said by name. RED: a copy whose gap answers «no side file» for a file that is there.
//   ③ A SPAWN WHOSE FIRST READ MEETS THE PREVIOUS PROCESS's FILE (its pid not a live wrapper): not taken; read again; the new
//      process's file taken. The asks meanwhile read the file, as the release did.
//   ④ A RESTARTED WRAPPER's FIRST SEND — the pty's birth drops the old process's copy in the same turn: the next ask is judged on the
//      new process's file. RED: a copy kept across the birth answers the OLD process's caps.
//   ⑤ THE BOUND's SAFETY NET (r6444: every chat road's wrapper runs on this hub — no road is known without one): a file that never
//      names a live local wrapper expires the bound, said by name, and each ask reads the file as the release did; never a held «no side file».
//   ⑥ THE END: the session's files removed ⇒ its copy dropped. THE BOUND: a side file that never names a live process ⇒ said by
//      name, and each ask reads the file, as the release did.
//   ⑦ THE WIRING: setupSessionPty primes for a chat session before its consumer (ws-create's spawns name a NEW wrapper); the claude
//      consumer renews on queue_changed's verbs; removeWrapperFiles drops; the thirteen callers read through wrapperCaps.
//   ⑧ THE ADVERT MOVES INSIDE ONE PROCESS (r6410's must) — through the REAL callers (user-input's send door: the group hand-over's
//      steer judgement; ws-handler's queue press): the boot's hold verbs refuse steer, the proven verbs after the publication steer (the
//      gap reading the file once). RED: the tip's frozen copy (the publication not heeded) keeps refusing.
//   ⑨ LIVENESS IS A PID AND ITS START (r6410 (a)): a NEW wrapper's birth while the OLD process still lives does not take the old file
//      (RED: the tip's pid-only liveness takes it); a reused pid (another start) is never taken.
//   ⑩ A MACHINE REACHED BY SSH (r6428): its wrapper runs HERE and writes after the birth — at each moment (before its first write,
//      after the boot write, after the proof) the held answer equals the release's for every caller kind, and through the REAL callers
//      (the paste over 1 MB, the hand-over, the steer press). RED: the tip's «remote» shortcut holds «no side file» for good.
//   ⑪ THE CENSUS of every caps write in every wrapper script: the one after a start is proveState's, followed by its publication.
//   ⑫ THE RULE A RE-ADOPTION STANDS ON (r6444: it mints a NEW id, so no predecessor's file stands at its path): a dead process's file at
//      a new wrapper's birth is never taken (RED: the second form's shortcut takes it).
//   ⑬ THE RENEWAL THROUGH THE REAL CLAUDE CONSUMER: a queue_changed line fed to its stream renews the copy (RED: no call in it).
//   ⑭ THE BIRTHS: every setupSessionPty call by reading — the ones that START a wrapper carry the new-wrapper mark.
//   ⑮ A FIRST WRITE LATER THAN THE BOUND (r6444 (2a)): the prime gave up; the wrapper's own verbs record primes it again (RED: none).
//   ⑯ A HEAL DURING A NEW WRAPPER's PRIME (r6444 (3)): the re-attach keeps the refusal of the previous process (RED: it drops it).
//   ⑰ A PAGE THAT CAME BEFORE THE WRAPPER WROTE (row B-4f35, 主开发 r18594): told «not known», not «no»; once the wrapper's word is held every attached page hears whether it serves the two acts
//      on a message never delivered, and the door goes by the same fact (RED: nobody told, «no» for good); behind the bound, and from a file with no start of its own, too (RED each).
//   (r6444 (4)) each ask its OWN copy, the caps object too — in ① (RED: a shared caps object).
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
const PROC = path.join(TMP, 'proc'); fs.mkdirSync(PROC, { recursive: true });   // a stand-in /proc: <pid>/cmdline, <pid>/stat, the boot id
const BOOT = 'boot-caps-held-0001'; fs.mkdirSync(path.join(PROC, 'sys', 'kernel', 'random'), { recursive: true }); fs.writeFileSync(path.join(PROC, 'sys', 'kernel', 'random', 'boot_id'), BOOT + '\n');

// THE WITNESS: the tree's own wrapper of every synchronous fs call of this thread, installed before the product loads
const LB = require(path.join(REPO, 'src/server/loop-blame.js'));
LB.install({ root: REPO });
let inWin = null;
LB.setHook({ before() { }, after(fn, args, ms) { if (inWin) inWin.push({ fn, file: String(LB.pathOf(args[0]) || '?'), ms }); } });
const syncIn = (f) => { const calls = []; inWin = calls; let r; try { r = f(); } finally { inWin = null; } return { r, calls }; };
const words = (calls) => (calls.length ? calls.map((c) => `${c.fn} ${path.basename(c.file)}`).join(', ') : 'none');

const WF = require(path.join(REPO, 'src/server/wrapper-files.js'));
let pidSeq = 4194304 + 100;   // above every pid_max a stand-in /proc entry is all that names it
// a process in the stand-in /proc: its stat (field 22 = its start, after a comm with a parenthesis) and its command line
const procOf = (pid, start, { cmd = ['node', '/opt/vibespace/data/bin/chat-wrapper.js', 'x.buf', 'x.json'], state = 'S' } = {}) => {
  fs.mkdirSync(path.join(PROC, String(pid)), { recursive: true });
  const rest = [state, '1', String(pid), String(pid), '0', '-1', '4194560']; while (rest.length < 19) rest.push('0'); rest[19] = String(start); rest.push('0', '0');
  fs.writeFileSync(path.join(PROC, String(pid), 'stat'), `${pid} (node (x)) ${rest.join(' ')}\n`);
  fs.writeFileSync(path.join(PROC, String(pid), 'cmdline'), cmd.join('\0'));
};
let startSeq = 1000;
const liveWrapper = () => { const pid = ++pidSeq, start = ++startSeq; procOf(pid, start); return { pid, start }; };
const deadPid = () => ({ pid: ++pidSeq, start: ++startSeq });   // no /proc entry: the previous process, gone
const CAPS_A = { frameFile: true, peerMessage: false, inputQueue: false };
const CAPS_B = { frameFile: true, peerMessage: true, inputQueue: true, queueVerbs: ['remove', 'steer', 'steer-all', 'reorder'], queueResync: true };
const side = (id, w, caps) => fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ pid: w.pid, pidStart: 'l' + w.start, pidBoot: BOOT, startedAt: Date.now(), mode: 'chat', caps }));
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
  const mutated = WF.wrapperCaps(BUF, ids[1], null); mutated.queueVerbs.push('x'); mutated.inputQueue = 'changed'; mutated.caps.queueVerbs.push('y'); mutated.caps.frameFile = 'changed';
  ok(same(WF.wrapperCaps(BUF, ids[1], null), releaseAnswer(ids[1])), 'a caller that changes the answer it got — its fields, its verbs, the caps object inside it (r6444 (4)) — changes nobody else\'s: each ask its own copy');
  { const M = mutantCopies('caps-held-shared', REPO);
    const MW = M.load('src/server/wrapper-files.js', anchored(read('src/server/wrapper-files.js'), 'caps: c.caps == null ? c.caps : structuredClone(c.caps) });', '});', 'the caps clone'), 'shared-caps');
    const idm = 'w-shared'; side(idm, liveWrapper(), CAPS_B);
    await alive(MW.primeWrapperCaps(BUF, idm, null, { procDir: PROC, everyMs: 20, boundMs: 2000, log: () => { } }));
    const a1 = MW.wrapperCaps(BUF, idm, null); a1.caps.frameFile = 'changed';
    ok(MW.wrapperCaps(BUF, idm, null).caps.frameFile === 'changed', 'RED — the caps object shared between asks (the taken tip\'s copy): one caller\'s change reaches the next ask'); }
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
  ok(got && got.pid === pidB.pid && after.calls.length === 0 && same(after.r, releaseAnswer(id)) && after.r.inputQueue === true, `the new process's file taken once it is there (pid ${got && got.pid}): its caps, read nothing on the loop`);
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

console.log('— ⑤ THE BOUND\'s SAFETY NET (r6444: every chat road\'s wrapper runs on this hub): a file that never names a live local wrapper');
{
  const id = 'w-device', sock = null;   // no socket path: the suite never walks the box's own /proc (the release's walk finds nothing either)
  const said = [];
  const got = await alive(WF.primeWrapperCaps(BUF, id, sock, { procDir: PROC, everyMs: 20, boundMs: 120, log: (l) => said.push(l) }));
  const asks = syncIn(() => [1, 2].map(() => WF.wrapperCaps(BUF, id, sock)));
  const rel = WF.wrapperCaps(BUF, id, sock, { procDir: PROC });
  ok(got === null && said.some((l) => l.includes(`[caps] ${id}: its wrapper's caps were not held within 120 ms (no side file)`)) && asks.r.every((c) => same(c, rel)) && asks.calls.some((c) => c.file.endsWith(id + '.json')),
    'the safety net — a file that never names a live local wrapper (no chat road is known to have none): the bound expires, said by name, and each ask reads the file as the release did (the same answer, never a held «no side file»)');
}

console.log('— ⑥ THE END and THE BOUND');
{
  const id = 'w-end'; side(id, liveWrapper(), CAPS_B);
  await alive(prime(id));
  await WF.removeWrapperFiles(BUF, id);
  const gone = syncIn(() => WF.wrapperCaps(BUF, id, null));
  ok(gone.r.reason === 'no-sidecar' && gone.calls.some((c) => c.file.endsWith(id + '.json')), 'the session\'s files removed (removeWrapperFiles, every end path\'s one list) — its copy dropped: the next ask reads, and there is no file');
  const idb = 'w-bound'; side(idb, deadPid(), CAPS_A);
  const said = [];
  const got = await alive(WF.primeWrapperCaps(BUF, idb, null, { procDir: PROC, everyMs: 20, boundMs: 120, log: (l) => said.push(l) }));
  const after = syncIn(() => WF.wrapperCaps(BUF, idb, null));
  ok(got === null && said.some((l) => l.includes(`[caps] ${idb}: its wrapper's caps were not held within 120 ms (its side file names no live wrapper process by its pid and start)`)) && same(after.r, releaseAnswer(idb)) && after.calls.some((c) => c.fn === 'readFileSync'), 'a side file that never names a live wrapper: said by name at the bound, and each ask reads the file, as the release did');
}

console.log('— ⑦ THE WIRING');
{
  const ss = read('src/server/session-stdout.js'), wf = read('src/server/wrapper-files.js');
  const i = ss.indexOf('WF.primeWrapperCaps(BUFFERS_DIR, id, session.socketPath, { newWrapper: !!newWrapper, onHeld: '), j = ss.indexOf("    const streamProto = capsOf(session.backend).streamProtocol;");
  const fnAt = ss.lastIndexOf('function setupSessionPty(', i);
  ok(i > 0 && j > i && fnAt > 0 && ss.indexOf('\nfunction ', fnAt + 10) > j && /if \(session\.mode === 'chat'\) \{ try \{ WF\.primeWrapperCaps/.test(ss), 'setupSessionPty primes a chat session\'s caps at its pty\'s birth, before its stream consumer is chosen');
  ok(/function removeWrapperFiles\(BUFFERS_DIR, id(?:, \{ keepBuf = false(?:, of = null)?(?:, back = \(\) => false)? \} = \{\})?\) \{\n  dropWrapperCaps\(id\);/.test(wf), 'removeWrapperFiles (every end path\'s one list) drops the copy');
  const cs = read('src/server/stdout/claude-stream-json.js'), wc = read('src/ws-create.js');
  ok(/if \(msg\.type === 'queue_changed' && Array\.isArray\(msg\.verbs\)\) \{ try \{ WF\.noteAdvertVerbs\(id, msg\.verbs, msg\.jumps\); \} catch \{ \} \}/.test(cs) && /const WF = require\('\.\.\/\.\.\/server\/wrapper-files\.js'\);/.test(cs),
    'the claude consumer hands every queue_changed carrying verbs to noteAdvertVerbs (r6410: the wrapper\'s own publication, after its side file)');
  ok((wc.match(/setupSessionPty\(session, id, [^\n]*\{ newWrapper: true \}\)/g) || []).length === 3 && /primeWrapperCaps\(BUFFERS_DIR, id, session\.socketPath, \{ newWrapper: !!newWrapper, onHeld: /.test(ss),
    'ws-create\'s three spawns name a NEW wrapper process at the birth, and setupSessionPty hands it to the prime (r6410 (a))');
  const CLASS = { 'src/server/conversation-deliver.js': 4, 'src/server/permission-rules.js': 1, 'src/server/press-road.js': 1, 'src/server/usage-pool-engine.js': 2, 'src/server/user-input.js': 3, 'src/ws-handler.js': 3 };
  const counts = Object.fromEntries(Object.keys(CLASS).map((f) => [f, read(f).split('\n').filter((l) => /\bwrapperCaps\(/.test(l) && !/^\s*(\*|\/\/)/.test(l)).length]));   // code lines, never a comment's
  ok(Object.entries(CLASS).every(([f, n]) => counts[f] === n), `the fourteen callers read through wrapperCaps, none around it (${JSON.stringify(counts)})`);
  const shc = read('src/server/stash-handover.js').split('\n').filter((l) => !/^\s*(\*|\/\/)/.test(l)).join('\n');
  ok(!/\bwrapperCaps\(/.test(shc) && (shc.match(/WF\.heldWrapperCaps\(buffersDir, s\._webuiId\)/g) || []).length === 1, 'r10645 R6: the strip\'s typed-only sentence (asked at every list broadcast) reads the HELD copy only — heldWrapperCaps, never a side file on the loop');
}

const HOLD = ['remove', 'reorder', 'edit'], PROVEN = ['remove', 'steer', 'steer-all', 'reorder', 'edit'];   // chat-wrapper's CLAUDE_HOLD_VERBS / CLAUDE_QUEUE_VERBS
const capsWith = (verbs) => ({ frameFile: true, inputQueue: true, queueVerbs: verbs, receipts: true });
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const ad = new ClaudeCodeAdapter({ buffersDir: BUF });
const { createUserInputSender } = require(path.join(REPO, 'src/server/user-input.js'));
const WSH = require(path.join(REPO, 'src/ws-handler.js'));
// THE REAL CALLERS over one conversation: user-input's send door (a group hand-over's steer judgement; a paste over 1 MB: the frame-file
// gate) and ws-handler's queue press (registerWsHandler over a fake socket). `host`: a conversation of a machine reached by ssh
const scene = (id, { host = null, socketPath = null, agentdSession = false } = {}) => {
  const wrote = [], lines = [], frames = [];
  const session = { pty: { write: (t) => wrote.push(String(t)) }, mode: 'chat', backend: 'claude', buffer: '', _turnLive: true, socketPath, clients: new Map(), name: 'caps scene', sockName: 'cw-' + id, ...(host ? { host } : {}), ...(agentdSession ? { agentdSession: true } : {}) };
  const sessions = new Map([[id, session]]);
  const send = createUserInputSender({ activeSessions: sessions, adapterRegistry: { get: () => ad }, BUFFERS_DIR: BUF, broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false, writeSessionInput: (s, l) => lines.push(l), log() { }, framesDir: path.join(TMP, 'frames') }).send;
  const ctx = new Proxy({ activeSessions: sessions, WS_OPEN: 1, adapterRegistry: { get: () => ad }, BUFFERS_DIR: BUF, SOCKETS_DIR: TMP, fs, path, os, telemetry: { record() { } },
    serverNotice: () => 1, activeSessionsPayload: () => [], broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { },
    readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), readLayouts: () => ({}), writeLayouts() { } },
    { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
  WSH.registerWsHandler(wss, ctx);
  const h = {}, sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
  wss.clients.add(sock); on.connection(sock);
  const press = async () => {
    const n = frames.length, w = wrote.length;
    await h.message(JSON.stringify({ type: 'queue-op', op: 'steer', id: 'q-1', sessionId: id }));
    for (let k = 0; k < 6; k++) await sleep(5);
    const refused = frames.slice(n).find((f) => f.type === 'error' && f.code === 'queue-op-unsupported');
    return { refused: refused ? refused.reason : null, sent: wrote.length > w };
  };
  const handOver = () => { const r = send(id, 'a group message', { msgId: 'h-' + Math.random().toString(36).slice(2, 7), origin: 'group-handover' }); return r && r.code === 'not_steerable' ? 'refused' : 'steered'; };
  // a paste over 1 MB: the frame-file road when the wrapper adverts it, else refused by name (too_large)
  // (the gate is asked for a LOCAL conversation only — user-input's frame-file road: !session.host && (a socket path or a daemon pipe))
  const bigSend = async () => {   // «big message» (B-574d): its landing first, then the send — as the chat box's door does
    session._wrapperFrameFile = undefined; const n = lines.length;
    const text = 'x'.repeat(1100 * 1024), msgId = 'b-' + Math.random().toString(36).slice(2, 7), landing = send.landing(id, text, { msgId });
    if (landing) await landing;
    const r = send(id, text, { msgId, origin: 'ws' });
    if (r && r.code === 'too_large') return 'refused';
    return lines.slice(n).some((l) => /"type":"_frame_file"/.test(String(l))) ? 'framed' : 'other:' + ((r && (r.code || (r.ok ? 'ok' : '?'))) || '?');
  };
  return { press, handOver, bigSend };
};

console.log('— ⑧ THE ADVERT MOVES INSIDE ONE PROCESS (r6410): through the REAL send door and the REAL queue press');
{
  const run = async (id, heed) => {
    const w = liveWrapper(); side(id, w, capsWith(HOLD));   // a brand-new claude conversation: its wrapper booted with the hold verbs
    await alive(prime(id));
    const S = scene(id);
    const boot = { hand: S.handOver(), press: await S.press() };
    side(id, w, capsWith(PROVEN));   // the CLI's first state word: proveState writes the proven verbs, then publishes queue_changed
    const renew = heed ? WF.noteAdvertVerbs(id, PROVEN) : null;   // what the claude consumer does with that record
    const g0 = WF.capsGapReads();
    const gap = S.handOver();
    const gapReads = WF.capsGapReads() - g0;
    if (renew) await alive(renew);
    const proven = { hand: S.handOver(), press: await S.press() };
    return { boot, renewed: !!renew, gap, gapReads, proven, release: releaseAnswer(id).queueVerbs.includes('steer') };
  };
  const r = await run('w-prove', true);
  ok(r.boot.hand === 'refused' && r.boot.press.refused === 'wrapper-verb-skew' && r.renewed && r.gap === 'steered' && r.gapReads === 1 && r.proven.hand === 'steered' && r.proven.press.refused === null && r.proven.press.sent && r.release,
    'the claude wrapper proves its turn state (the steer pair added in the SAME process): before it, the hand-over and the steer press are refused as at the release; after its publication the hand-over steers (the gap reading the file once) and the press reaches the wrapper', r);
  const red = await run('w-prove-red', false);
  ok(red.boot.hand === 'refused' && red.proven.hand === 'refused' && red.proven.press.refused === 'wrapper-verb-skew' && red.release,
    'RED — the tip (the publication not heeded, the copy frozen at the boot file): the hand-over stays refused «not steerable» and the steer press refused «an older build», though the file the release reads says steer', red);
}

console.log('— ⑨ LIVENESS IS A PID AND ITS START (r6410 (a))');
{
  const id = 'w-old-alive', wA = liveWrapper(); side(id, wA, CAPS_A);
  await alive(prime(id));
  const p = prime(id, { newWrapper: true });   // a NEW wrapper's birth — the old process still lives, its file still there
  await sleep(80);
  const meanwhile = syncIn(() => WF.wrapperCaps(BUF, id, null));
  const wB = liveWrapper(); side(id, wB, CAPS_B);
  const got = await alive(p);
  ok(meanwhile.calls.some((c) => c.fn === 'readFileSync' && c.file.endsWith(id + '.json')) && got && got.pid === wB.pid && got.inputQueue === true,
    `a NEW wrapper's birth while the OLD process (pid ${wA.pid}) still lives: its file is not taken (the asks read the file, as the release did); the new process's (pid ${wB.pid}) taken once there`);
  const M = mutantCopies('caps-held-pidonly', REPO);
  const MW = M.load('src/server/wrapper-files.js', anchored(read('src/server/wrapper-files.js'), '      if (ident && !sameIdent(ident, retired)) {', '      if (ident) {', 'the previous process refused'), 'pid-only');
  const idr = 'w-old-alive-red', wR = liveWrapper(); side(idr, wR, CAPS_A);
  await alive(MW.primeWrapperCaps(BUF, idr, null, { procDir: PROC, everyMs: 20, boundMs: 2000, log: () => { } }));
  const gotR = await alive(MW.primeWrapperCaps(BUF, idr, null, { procDir: PROC, everyMs: 20, boundMs: 2000, log: () => { }, newWrapper: true }));
  ok(!!gotR && gotR.pid === wR.pid && gotR.inputQueue === false, `RED — the tip's liveness (a live pid is enough): the new wrapper's birth takes the OLD process's file (pid ${gotR && gotR.pid}, no queue) at its first read`);
  const idu = 'w-reused', wU = liveWrapper(); procOf(wU.pid, wU.start + 777);   // the pid now names ANOTHER process (another start)
  side(idu, wU, CAPS_B);
  const said = []; const gotU = await alive(WF.primeWrapperCaps(BUF, idu, null, { procDir: PROC, everyMs: 20, boundMs: 100, log: (l) => said.push(l) }));
  ok(gotU === null && said.some((l) => l.includes('names no live wrapper process by its pid and start')), 'a reused pid (the same number, another start) is never taken: said at the bound, the asks read the file');
}

console.log('— ⑩ A MACHINE REACHED BY SSH (r6428): its wrapper runs HERE and writes after the birth — every moment equals the release');
{
  const HOLD_C = capsWith(HOLD), PROVEN_C = capsWith(PROVEN);
  const KINDS = { 'the delivery\'s routing': ['peerMessage', 'frameFile'], 'holderOf': ['pid'], 'the attach re-ask': ['queueResync'], 'the permission rules': ['permissionRules'],
    'the pool': ['caps'], 'the send and the press': ['inputQueue', 'queueVerbs'], 'the attach advert': ['notificationSteer', 'responseStyle', 'startedAt', 'reason'], 'the strip\'s sentence (r10175 (4))': ['frameFile', 'peerAsk', 'reason'] };
  const equal = (id, sock) => { const held = WF.wrapperCaps(BUF, id, sock), rel = WF.wrapperCaps(BUF, id, sock, { procDir: PROC }); return Object.entries(KINDS).filter(([, f]) => f.some((k) => !same(held[k], rel[k]))).map(([k]) => k); };
  const id = 'w-ssh', sock = null;   // the release's /proc walk (a socket path) answers the expected file here too: the suite stays off the box's /proc
  const S = scene(id, { host: 'h-ssh', socketPath: sock });
  const p = WF.primeWrapperCaps(BUF, id, sock, { procDir: PROC, everyMs: 20, boundMs: 4000, log: () => { }, newWrapper: true });   // the birth: no file yet
  const at0 = { diff: equal(id, sock), hand: S.handOver(), big: await S.bigSend() };
  const w = liveWrapper(); side(id, w, HOLD_C);   // the wrapper's boot write (the hold verbs)
  await alive(p);
  const at1 = { diff: equal(id, sock), hand: S.handOver(), press: await S.press() };
  side(id, w, PROVEN_C);   // proveState: the proven verbs, then its publication
  await alive(WF.noteAdvertVerbs(id, PROVEN));
  const at2 = { diff: equal(id, sock), hand: S.handOver(), press: await S.press() };
  ok(at0.diff.length === 0 && at0.hand === 'refused' && /^other:/.test(at0.big) && at1.diff.length === 0 && at1.hand === 'refused' && at1.press.refused === 'wrapper-verb-skew' && at2.diff.length === 0 && at2.hand === 'steered' && at2.press.refused === null && at2.press.sent,
    'a claude conversation of a machine reached by ssh — before its wrapper\'s first write, after the boot write, after the proof — the held answer equals the release\'s for every caller kind, and through the REAL callers: the hand-over and the steer press refused until the proof, then STEERED (its paste over 1 MB asks no caps, as at the release: the frame-file gate is a local conversation\'s)', { at0, at1, at2 });
  // the paste gate through the REAL send door, on a LOCAL conversation's create road (a daemon pipe: no socket, its file this hub's) whose
  // wrapper writes after the birth: «still starting up» before its first write, the frame-file road after — the release's answers
  const idp = 'w-pipe-paste', P = scene(idp, { agentdSession: true });
  const pp = WF.primeWrapperCaps(BUF, idp, null, { procDir: PROC, everyMs: 20, boundMs: 4000, log: () => { }, newWrapper: true });
  const big0 = await P.bigSend();
  side(idp, liveWrapper(), HOLD_C); await alive(pp);
  const big1 = await P.bigSend();
  ok(big0 === 'refused' && big1 === 'framed' && same(WF.wrapperCaps(BUF, idp, null), releaseAnswer(idp)), `a local conversation\'s paste over 1 MB through the REAL send door: refused «still starting up» before its wrapper\'s first write (${big0}), the frame-file road after it (${big1}) — the release\'s answers at each moment`);
  // RED: the tip's «remote» shortcut (a copy taking the birth's first read with no liveness, never renewed)
  const M = mutantCopies('caps-held-tipremote', REPO);
  const tipSrc = anchored(anchored(read('src/server/wrapper-files.js'),
    '      if (ident && !sameIdent(ident, retired)) {\n        heldCaps.set(key, { dir, caps: capsOfMeta(m), ident });',
    '      if (opts.tipRemote || (ident && !sameIdent(ident, retired))) {\n        heldCaps.set(key, { dir, caps: capsOfMeta(m), ident, tipRemote: !!opts.tipRemote });', 'the take'),
    '  if (!Array.isArray(verbs) || !args) return false;', '  if (!Array.isArray(verbs) || !args || (h && h.tipRemote)) return false;', 'the renewal');
  const MW = M.load('src/server/wrapper-files.js', tipSrc, 'tip-remote');
  const idr = 'w-ssh-red';
  await alive(MW.primeWrapperCaps(BUF, idr, sock, { procDir: PROC, everyMs: 20, boundMs: 2000, log: () => { }, newWrapper: true, tipRemote: true }));
  const wr = liveWrapper(); side(idr, wr, HOLD_C);
  const r1 = MW.wrapperCaps(BUF, idr, sock);
  side(idr, wr, PROVEN_C); MW.noteAdvertVerbs(idr, PROVEN);
  const r2 = MW.wrapperCaps(BUF, idr, sock), rel2 = releaseAnswer(idr);
  ok(r1.reason === 'no-sidecar' && r1.frameFile === false && r2.reason === 'no-sidecar' && !r2.queueVerbs.includes('steer') && rel2.frameFile === true && rel2.queueVerbs.includes('steer'),
    'RED — the tip\'s «remote» shortcut: «no side file» held from the birth for good (no frame file: the paste refused «still starting up»; no steer after the proof) though the release reads frame file and steer', { r1: r1.reason, r2: r2.reason });
}

console.log('— ⑪ THE CENSUS: every caps write in every wrapper script');
{
  const sites = (f) => read(f).split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /meta\.caps\.[A-Za-z]+\s*=[^=]|meta\.caps\s*=[^=]/.test(l) && !/^\s*(\/\/|\*)/.test(l)).map(([n, l]) => l.trim().replace(/;.*$/, ''));
  const KNOWN = {
    'data/bin/chat-wrapper.js': ['meta.caps.receipts = true', 'meta.caps.undeliveredActs = 1', 'if (JOURNAL) meta.caps.fence = SJ.FENCE_VERSION', 'if (PH) meta.caps.hold = PH.HOLD_VERSION', "try { CF = require(path.join(__dirname, '..', '..', 'src', 'conversation-facts.js'))", 'if (JUMP_SERVED.length) meta.caps.jumpLevels = JUMP_SERVED', 'meta.caps.jumpLevels = jumpLevels()', 'meta.caps.queueVerbs = CLAUDE_QUEUE_VERBS'],
    'data/bin/codex-chat-wrapper.js': ['if (JOURNAL) meta.caps.fence = SJ.FENCE_VERSION', 'if (JUMP_SERVED.length) meta.caps.jumpLevels = JUMP_SERVED'], 'data/bin/acp-wrapper.js': ['if (JOURNAL) meta.caps.fence = SJ.FENCE_VERSION'], 'data/bin/agy-wrapper.js': ['if (JOURNAL) meta.caps.fence = SJ.FENCE_VERSION'],
  };
  const got = Object.fromEntries(Object.keys(KNOWN).map((f) => [f, sites(f)]));
  const cw = read('data/bin/chat-wrapper.js'), i = cw.indexOf('function proveState() {'), body = cw.slice(i, cw.indexOf('\n}\n', i)), j = cw.indexOf('function advertJump() {'), late = cw.slice(j, cw.indexOf('\n}\n', j));
  ok(same(got, KNOWN) && /meta\.caps\.queueVerbs = CLAUDE_QUEUE_VERBS;[\s\S]*persistMeta\(\);[\s\S]*publishQueue\(\);/.test(body) && /meta\.caps\.jumpLevels = jumpLevels\(\);[\s\S]*persistMeta\(\);[\s\S]*publishQueue\(\);/.test(late) && /record\('queue_changed', \{ items, turn_id: null, verbs: queueVerbs\(\), \.\.\.\(JUMP_THERE \? \{ jumps: meta\.caps\.jumpLevels \|\| \[\] \} : \{\}\) \}\);/.test(cw),
    'the census by reading: every caps write in the four wrapper scripts is at its start but TWO — chat-wrapper\'s proveState and, over a link, its advertJump (r18712): each writes the side file and THEN publishes queue_changed with its verbs and its levels (the renewal\'s facts); a new caps write anywhere goes red here, named', got);
}

console.log('— ⑪b A LEVEL THAT COMES LATE (r18712): a jump is served on another machine only once that program has named a message');
{
  const W0 = 'src/server/wrapper-files.js', RULE = ' && (!Array.isArray(jumps) || JSON.stringify(jumps.map(String)) === JSON.stringify(h.caps.jumpLevels || []))';
  const MV = mutantCopies('caps-held-levels', REPO).load(W0, anchored(read(W0), RULE, '', 'the levels compared too'), 'verbs-alone');
  const late = async (W, id) => {
    const w = liveWrapper(); side(id, w, capsWith(PROVEN)); const first = await alive(W.primeWrapperCaps(BUF, id, null, { procDir: PROC, everyMs: 20, boundMs: 4000, log: () => { }, newWrapper: true }));
    side(id, w, { ...capsWith(PROVEN), jumpLevels: ['now'] }); await alive(Promise.resolve(W.noteAdvertVerbs(id, PROVEN, ['now']))); const held = W.heldWrapperCaps(BUF, id), again = W.noteAdvertVerbs(id, PROVEN, ['now']), silent = W.noteAdvertVerbs(id, PROVEN); W.dropWrapperCaps(id);
    return { first: first && first.jumpLevels.join(), then: held && held.jumpLevels.join(), again, silent };
  };
  const g = await late(WF, 'w-levels'), x = await late(MV, 'w-levels-red');
  ok(same(g, { first: '', then: 'now', again: false, silent: false }) && x.first === '' && x.then === '', 'its list says the level with the same verbs: the copy is renewed once, and not again; a wrapper that says none (every older one) renews nothing. RED (its verbs alone compared): the hub goes on by the copy without it', { g, x });
}

console.log('— ⑫ THE RULE A RE-ADOPTION STANDS ON (r6428 / r6444): a dead process\'s file at a new wrapper\'s birth is never taken');
{
  const id = 'w-readopt', sock = null, dead = deadPid();
  side(id, dead, capsWith(PROVEN));   // a dead process's file at the birth's path (the re-adoption mints a NEW id, boot-restore :1579, so its own path is fresh: this is the rule, not its scene)
  const p = WF.primeWrapperCaps(BUF, id, sock, { procDir: PROC, everyMs: 20, boundMs: 4000, log: () => { }, newWrapper: true });
  await sleep(60);
  const meanwhile = syncIn(() => WF.wrapperCaps(BUF, id, sock)), relThen = releaseAnswer(id);
  const w = liveWrapper(); side(id, w, capsWith(HOLD));   // the new wrapper's boot write
  const got = await alive(p);
  ok(same(meanwhile.r, relThen) && meanwhile.r.pid === dead.pid && meanwhile.calls.some((c) => c.fn === 'readFileSync') && got && got.pid === w.pid && !got.queueVerbs.includes('steer'),
    'a new wrapper\'s birth (the re-adoption is one): a dead process\'s file (its pid gone) is not taken — the asks read it, as the release did — and the new wrapper\'s own file is taken once written (its hold verbs)');
  const M = mutantCopies('caps-held-readopt', REPO);
  const MW = M.load('src/server/wrapper-files.js', anchored(read('src/server/wrapper-files.js'), '      if (ident && !sameIdent(ident, retired)) {', '      if (opts.tipRemote || (ident && !sameIdent(ident, retired))) {', 'the take'), 'tip-readopt');
  const idr = 'w-readopt-red', deadR = deadPid(); side(idr, deadR, capsWith(PROVEN));
  const gotR = await alive(MW.primeWrapperCaps(BUF, idr, sock, { procDir: PROC, everyMs: 20, boundMs: 2000, log: () => { }, tipRemote: true }));
  ok(!!gotR && gotR.pid === deadR.pid, 'RED — the second form (its «remote» shortcut): a dead process\'s file is taken at the first read, its caps held');
}

console.log('— ⑬ THE RENEWAL THROUGH THE REAL CLAUDE CONSUMER (r6428): a queue_changed line fed to its stream');
{
  const consumerOf = (Mod) => Mod.create({ activeSessions: new Map(), engine: new Proxy({}, { get: () => () => undefined }), CLAUDE_STREAM_TYPES: new Set(['queue_changed']), _seenStreamTypes: new Set(),
    USAGE_SCANNER_PATH: '', checkClaudeGoalStatus() { }, noteModelSeen() { }, sbSeenFirst: () => false, hosts: null, usageHistory: null, pagesRef: {}, brainRef: null });
  const feedOf = (Mod, id) => {
    const session = { mode: 'chat', backend: 'claude', buffer: '', clients: new Map(), name: 'consumer scene', sockName: 'cw-' + id };
    const pty = { onData(fn) { this.fn = fn; }, onExit() { }, write() { } };
    consumerOf(Mod).attach(session, id, pty, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { }, applyTaskToolUpdate() { }, emitTaskListTodos() { } });
    return (rec) => pty.fn(JSON.stringify(rec) + '\n');
  };
  const run = async (Mod, id) => {
    const w = liveWrapper(); side(id, w, capsWith(HOLD));
    await alive(prime(id));
    const feed = feedOf(Mod, id);
    side(id, w, capsWith(PROVEN));   // proveState wrote the file; its publication follows on the stream
    feed({ type: 'queue_changed', items: [], turn_id: null, verbs: PROVEN });
    let held = null;
    for (let k = 0; k < 40; k++) { await sleep(20); const a = syncIn(() => WF.wrapperCaps(BUF, id, null)); if (a.calls.length === 0 && a.r.queueVerbs.includes('steer')) { held = a.r; break; } }
    return { held: !!held, now: WF.wrapperCaps(BUF, id, null).queueVerbs };
  };
  const CS = require(path.join(REPO, 'src/server/stdout/claude-stream-json.js'));
  const r = await run(CS, 'w-consumer');
  ok(r.held, 'the claude consumer itself, fed the wrapper\'s queue_changed with the proven verbs, renews the copy: the next asks answer steer from memory', r);
  const M = mutantCopies('caps-held-consumer', REPO);
  const MC = M.load('src/server/stdout/claude-stream-json.js', anchored(read('src/server/stdout/claude-stream-json.js'), "          if (msg.type === 'queue_changed' && Array.isArray(msg.verbs)) { try { WF.noteAdvertVerbs(id, msg.verbs, msg.jumps); } catch { } }\n", '', 'the consumer\'s call'), 'no-hook');
  const red = await run(MC, 'w-consumer-red');
  ok(!red.held && !red.now.includes('steer'), 'RED — a consumer without the call: the copy stays at the hold verbs though the stream said steer', red);
}

console.log('— ⑭ THE BIRTHS: every setupSessionPty call — the ones that START a wrapper carry the new-wrapper mark');
{
  const FILES = { 'src/ws-create.js': { start: 3, attach: 0 }, 'src/server/boot-restore.js': { start: 1, attach: 1 }, 'src/server/session-stdout.js': { start: 0, attach: 3 }, 'src/ws-handler.js': { start: 0, attach: 1 } };
  const got = Object.fromEntries(Object.keys(FILES).map((f) => { const ls = read(f).split('\n').filter((l) => /\bsetupSessionPty\(session, id, /.test(l) && !/^\s*(\/\/|\*)/.test(l) && !/function setupSessionPty\(/.test(l)); return [f, { start: ls.filter((l) => /newWrapper: true/.test(l)).length, attach: ls.filter((l) => !/newWrapper: true/.test(l)).length }]; }));
  ok(same(got, FILES), 'the births by reading: ws-create\'s three spawns and the boot\'s keeper re-adoption START a wrapper (marked); the pipe re-open, the restore\'s two attach roads, the heal and the tmux attach re-attach one', got);
}

console.log('— ⑮ A FIRST WRITE LATER THAN THE BOUND (r6444 (2a)): the wrapper\'s own verbs record primes it again');
{
  const run = async (Mod, id) => {
    const said = [];
    const gaveUp = await alive(Mod.primeWrapperCaps(BUF, id, null, { procDir: PROC, everyMs: 20, boundMs: 100, log: (l) => said.push(l) }));   // a loaded box: no write within the bound
    const w = liveWrapper(); side(id, w, capsWith(HOLD));   // the wrapper's first write, late
    const reads = syncIn(() => Mod.wrapperCaps(BUF, id, null)).calls.filter((c) => c.fn === 'readFileSync').length;
    side(id, w, capsWith(PROVEN));
    const again = Mod.noteAdvertVerbs(id, PROVEN);   // its first verbs record on the stream
    if (again) await alive(again);
    const after = syncIn(() => Mod.wrapperCaps(BUF, id, null));
    return { gaveUp: gaveUp === null && said.length === 1, reads, again: !!again, heldNow: after.calls.length === 0, steer: after.r.queueVerbs.includes('steer') };
  };
  const r = await run(WF, 'w-late');
  ok(r.gaveUp && r.reads >= 1 && r.again && r.heldNow && r.steer, 'a wrapper whose first write came after the bound: the asks read the file meanwhile (the release\'s road), and its first verbs record primes the copy again — then nothing read on the loop', r);
  const M = mutantCopies('caps-held-late', REPO);
  const MW = M.load('src/server/wrapper-files.js', anchored(read('src/server/wrapper-files.js'), "  if (!h && !capsPriming.has(key)) return primeWrapperCaps(args.BUFFERS_DIR, key, args.sockPath, { ...args.opts });", "  if (!h && !capsPriming.has(key)) return false;", 'the prime again'), 'late-tip');   // stale-pins: kept — the RED puts the taken tip's line back
  const red = await run(MW, 'w-late-red');
  ok(!red.again && !red.heldNow, 'RED — the taken tip: after the bound gave up nothing primes again; every ask for that conversation reads the file for its whole life', red);
}

console.log('— ⑯ A HEAL DURING A NEW WRAPPER\'s PRIME (r6444 (3)): the re-attach keeps the refusal of the previous process');
{
  const run = async (Mod, id) => {
    const old = liveWrapper(); side(id, old, capsWith(PROVEN));
    await alive(Mod.primeWrapperCaps(BUF, id, null, { procDir: PROC, everyMs: 20, boundMs: 3000, log: () => { } }));   // the previous process's copy
    const create = Mod.primeWrapperCaps(BUF, id, null, { procDir: PROC, everyMs: 20, boundMs: 3000, log: () => { }, newWrapper: true });   // a respawn under the same id; the old process still ends
    const heal = Mod.primeWrapperCaps(BUF, id, null, { procDir: PROC, everyMs: 20, boundMs: 3000, log: () => { } });   // a heal's re-attach lands meanwhile
    await sleep(80);
    const meanwhile = Mod.wrapperCaps(BUF, id, null).pid;
    const nw = liveWrapper(); side(id, nw, capsWith(HOLD));
    const got = await alive(heal); await alive(create);
    return { tookOld: !!got && got.pid === old.pid, tookNew: !!got && got.pid === nw.pid, meanwhile: meanwhile === old.pid };
  };
  const r = await run(WF, 'w-heal');
  ok(r.tookNew && !r.tookOld && r.meanwhile, 'a heal\'s re-attach while a new wrapper\'s prime is in flight: the previous process (still alive, its file still there) is not taken — the asks read the file meanwhile — and the new process\'s file is taken once written', r);
  const M = mutantCopies('caps-held-heal', REPO);
  const MW = M.load('src/server/wrapper-files.js', anchored(read('src/server/wrapper-files.js'), "} else if (!renew && !capsPriming.has(key)) capsRetired.delete(key);", "} else if (!renew) capsRetired.delete(key);", 'the refusal kept'), 'heal-tip');   // stale-pins: kept — the RED puts the taken tip's line back
  const red = await run(MW, 'w-heal-red');
  ok(red.tookOld, 'RED — the taken tip: the heal\'s re-attach drops the refusal and the previous process\'s file is taken', red);
}

console.log('— ⑰ A PAGE THAT CAME BEFORE THE WRAPPER WROTE (row B-4f35, 主开发 r18594)');
{
  const DOOR = require(path.join(REPO, 'src/server/undelivered-door.js')), HUB = read('src/ws-handler.js'), BIRTH = read('src/server/session-stdout.js'), WSRC = read('src/server/wrapper-files.js'), M = mutantCopies('caps-held-heard', REPO), CAPS_C = { ...CAPS_B, undeliveredActs: 1 };
  // the attach's own line and the birth's own word, as they stand in the hub
  const at = HUB.indexOf('session._undeliveredActs = !!('), LINE = HUB.slice(at, HUB.indexOf('   // ', at)), from = BIRTH.indexOf('onHeld: ', BIRTH.indexOf('WF.primeWrapperCaps(')) + 8, WORD = BIRTH.slice(from, BIRTH.indexOf(' }); }', from)), NULL = " if (wcapsAttach.reason === 'no-sidecar') session._undeliveredActs = null;";
  const wired = (session, id, told) => new Function('require', 'session', 'id', 'broadcastToSession', `return ${WORD};`)((f) => require(path.join(REPO, 'src/server', f)), session, id, (s, sid, m) => told.push(s === session && sid === id && m.type === 'msg' && m.op === 'meta' ? `${m.subtype} ${m.data.acts}` : 'another'));
  const attach = (F, session, id, line = LINE) => { new Function('session', 'wcapsAttach', line)(session, F.wrapperCaps(BUF, id, null)); return session._undeliveredActs; };
  const press = (session) => DOOR.dismiss({ ...session, pty: { write() { } }, mode: 'chat' }, 'x', { by: { kind: 'human', actBy: null }, msgId: 'm1' }).reason;
  /** the start, a page that attaches at once, then what the wrapper does → what the page was told as it came, a press then, what it heard later, the hub's fact and a press at the end */
  const scene = async (id, { F = WF, line = LINE, word = true, before = true, late = false, own = true } = {}) => {
    const session = {}, told = [], w = liveWrapper(), stands = () => fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ pid: w.pid, ...(own ? { pidStart: 'l' + w.start, pidBoot: BOOT } : {}), startedAt: Date.now(), mode: 'chat', caps: CAPS_C })), r = {};
    const p = F.primeWrapperCaps(BUF, id, null, { procDir: PROC, everyMs: 20, boundMs: late || !own ? 80 : 5000, log: () => { }, newWrapper: true, ...(word ? { onHeld: wired(session, id, told) } : {}) });
    if (before) { r.came = attach(F, session, id); if (line !== LINE) r.came = attach(F, session, id, line); r.pressed = press(session); }
    if (late) { await alive(p); r.gaveUp = told.join(); stands(); await alive(Promise.resolve(F.noteAdvertVerbs(id, CAPS_C.queueVerbs))); } else { stands(); await alive(p); }
    Object.assign(r, { told: told.join(), fact: session._undeliveredActs, then: press(session) }); if (!before) r.came = attach(F, session, id);
    return r;
  };
  const a = await scene('w-behind'), silent = await scene('w-behind-silent', { word: false }), old = await scene('w-behind-old', { line: LINE.replace(NULL, ''), word: false });
  ok(LINE.endsWith(NULL) && a.came === null && a.pressed === 'starting' && a.told === 'undelivered-acts true' && a.fact === true && a.then === 'gone', 'a page attaches before the wrapper has written its side file: «not known», and a press then says that the conversation is not back yet; once the file stands the page is told, once, and the door goes by the same fact', a);
  ok(silent.told === '' && silent.fact === null && old.came === false && old.pressed === 'wrapper-old' && old.fact === false && old.then === 'wrapper-old', 'RED (the birth tells nobody; the attach\'s line of before): the page is told «no» for good, and a press is refused as of an agent from before the update', { silent, old });
  const late = await scene('w-behind-late', { late: true }), R = 'opts: { ...opts, newWrapper: false, renew: true,', lateRed = await scene('w-behind-late-red', { late: true, F: M.load('src/server/wrapper-files.js', anchored(WSRC, R, 'opts: { ...opts, onHeld: null, newWrapper: false, renew: true,', 'who asked goes along with the renewal'), 'dropped') });
  ok(late.gaveUp === '' && late.told === 'undelivered-acts true' && late.fact === true && lateRed.told === '' && lateRed.fact === null, 'its first write comes behind the bound of that look: its own publication starts the look again, and the page is told then · RED (who asked is forgotten with the bound): never', { late, lateRed });
  const noStart = await scene('w-behind-no-start', { own: false }), G = ' if (m && !ident) tell(capsOfMeta(m)); return null; }', noStartRed = await scene('w-behind-no-start-red', { own: false, F: M.load('src/server/wrapper-files.js', anchored(WSRC, G, ' return null; }', 'a file with no start of its own'), 'no-start') });
  ok(noStart.told === 'undelivered-acts true' && noStart.fact === true && noStartRed.told === '' && noStartRed.fact === null, 'a file that names no start of its process (a hub on a machine without /proc): told at the bound, from the file as each ask reads it · RED: never', { noStart, noStartRed });
  const none = await scene('w-behind-none', { before: false });
  ok(none.told === '' && none.fact === undefined && none.came === true, 'no page has come yet: nobody is told, and the one that comes reads it itself', none);
}

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
