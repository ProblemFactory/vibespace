#!/usr/bin/env node
// E2E test for data/bin/vibespace-remote-keeper — the remote-side persistence
// layer for remote chat sessions (2.124.0). Simulates the local chat-wrapper's
// life: attach, lose the pipe (ssh drop), reattach with a byte offset, and the
// final _remote_exit sentinel. The "claude" stand-in echoes stdin lines and
// exits on "quit". Run: node scripts/test-remote-keeper.mjs
import './scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const KEEPER = path.join(dir, '..', 'data', 'bin', 'vibespace-remote-keeper');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-keeper-'));
const env = { ...process.env, VIBESPACE_KEEPER_DIR: tmp };
const SID = 'testsess-1';
const STUB = `process.stdin.setEncoding("utf8");let b="";process.stdin.on("data",d=>{b+=d;let i;while((i=b.indexOf("\\n"))!==-1){const l=b.slice(0,i);b=b.slice(i+1);if(l==="quit")process.exit(7);console.log("echo:"+l);}});setInterval(()=>{},1e3);`;

let failed = 0;
const check = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`check: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { console.log(`  ✓ ${name}`); return; }
  failed++; console.error(`  ✗ ${name}${extra ? `\n    ${extra}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function attachSid(sidX, offset) {
  const p = spawn(process.execPath, [KEEPER, 'run', sidX, String(offset)], { env, stdio: ['pipe', 'pipe', 'pipe'] });
  p.out = Buffer.alloc(0);
  p.stdout.on('data', (d) => { p.out = Buffer.concat([p.out, d]); });
  p.errText = '';
  p.stderr.on('data', (d) => { p.errText += d; });
  return p;
}

function attach(offset) {
  const p = spawn(process.execPath, [KEEPER, 'run', SID, String(offset), '--', process.execPath, '-e', STUB], { env, stdio: ['pipe', 'pipe', 'pipe'] });
  p.out = Buffer.alloc(0);
  p.stdout.on('data', (d) => { p.out = Buffer.concat([p.out, d]); });
  p.errText = '';
  p.stderr.on('data', (d) => { p.errText += d; });
  return p;
}
const meta = () => { try { return JSON.parse(fs.readFileSync(path.join(tmp, SID + '.json'), 'utf8')); } catch { return null; } };

console.log('— keeper: first contact starts the daemon —');
const a1 = attach(0);
await sleep(2500); // daemon start + socket wait
a1.stdin.write('hello\n');
await sleep(800);
check('echoed through socket→stdin, buffer→stdout', verdictOf(a1.out.toString().includes('echo:hello')), JSON.stringify(a1.out.toString()));
const m1 = meta();
check('meta carries keeper+child pids', gateOf(m1) && m1.keeperPid > 0 && m1.childPid > 0, JSON.stringify(m1));

console.log('— pipe death (ssh drop): daemon survives —');
const offset1 = a1.out.length; // wrapper-style byte accounting
a1.kill('SIGKILL');
await sleep(400);
let daemonAlive = true;
try { process.kill(m1.keeperPid, 0); } catch { daemonAlive = false; }
check('daemon survives attach death', verdictOf(daemonAlive), '');
let stubAlive = true;
try { process.kill(m1.childPid, 0); } catch { stubAlive = false; }
check('child (claude stand-in) survives attach death', verdictOf(stubAlive), '');

console.log('— reattach with offset: no replay, input still works —');
const a2 = attach(offset1);
await sleep(1200);
check('no replayed bytes at the exact offset', a2.out.length === 0, JSON.stringify(a2.out.toString()));
a2.stdin.write('again\n');
await sleep(800);
check('post-reconnect input echoes', a2.out.toString() === 'echo:again\n', JSON.stringify(a2.out.toString()));

console.log('— remote exit: sentinel + no restart —');
a2.stdin.write('quit\n');
await sleep(1200);
const tail = a2.out.toString();
check('sentinel _remote_exit with the real exit code', gateOf(tail.includes('"_remote_exit"')) && verdictOf(tail.includes('"code":7')), JSON.stringify(tail));
const m2 = meta();
check('meta records exited', gateOf(m2) && m2.exited === 7, JSON.stringify(m2));
await sleep(600);
const a3 = attach(0);
await sleep(1500);
check('run after exit only drains (never restarts the session)', gateOf(a3.out.toString().includes('"_remote_exit"')) && !fs.existsSync(path.join(tmp, SID + '.sock')), JSON.stringify(a3.out.toString().slice(0, 120)));
check('exit code 3 = ended', a3.exitCode === 3, String(a3.exitCode)); // already exited by now — read the property, the event has fired

console.log('— stop mode kills a live daemon —');
const SID2 = 'testsess-2';
const b1 = spawn(process.execPath, [KEEPER, 'run', SID2, '0', '--', process.execPath, '-e', STUB], { env, stdio: ['pipe', 'pipe', 'pipe'] });
await sleep(2500);
const mb = JSON.parse(fs.readFileSync(path.join(tmp, SID2 + '.json'), 'utf8'));
const stop = spawn(process.execPath, [KEEPER, 'stop', SID2], { env, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((r) => stop.on('exit', r));
await sleep(500);
let stopped = true;
try { process.kill(mb.childPid, 0); stopped = false; } catch { }
check('stop kills the child', verdictOf(stopped), '');
b1.kill('SIGKILL');

console.log('— 2.138.0: daemon SIGKILL → claude survives (fifo mode) → takeover —');
const SID3 = 'testsess-3';
const c1 = spawn(process.execPath, [KEEPER, 'run', SID3, '0', '--', process.execPath, '-e', STUB], { env, stdio: ['pipe', 'pipe', 'pipe'] });
c1.out = Buffer.alloc(0); c1.stdout.on('data', (d) => { c1.out = Buffer.concat([c1.out, d]); });
await sleep(2500);
c1.stdin.write('one\n');
await sleep(800);
const mc = JSON.parse(fs.readFileSync(path.join(tmp, SID3 + '.json'), 'utf8'));
check('fifo mode active', mc.mode === 'fifo', JSON.stringify(mc));
check('meta records FULL argv', gateOf(Array.isArray(mc.cmd)) && mc.cmd.length >= 3, JSON.stringify(mc.cmd));
process.kill(mc.keeperPid, 'SIGKILL'); // the B-0343 scenario
c1.kill('SIGKILL');
await sleep(600);
let stubAlive3 = true; try { process.kill(mc.childPid, 0); } catch { stubAlive3 = false; }
check('claude SURVIVES daemon SIGKILL (setsid + direct fds)', verdictOf(stubAlive3), '');
const c2 = attachSid(SID3, Buffer.byteLength('echo:one\n'));
await sleep(3000); // takeover daemon start
c2.stdin.write('two\n');
await sleep(1000);
check('takeover: input flows to the adopted claude', verdictOf(c2.out.toString().includes('echo:two')), JSON.stringify(c2.out.toString()));
const mc2 = JSON.parse(fs.readFileSync(path.join(tmp, SID3 + '.json'), 'utf8'));
check('takeover meta: new keeperPid + takenOverAt', mc2.keeperPid !== mc.keeperPid && mc2.takenOverAt > 0, JSON.stringify(mc2));
c2.stdin.write('quit\n');
await sleep(2200);
check('adopted claude exit → sentinel via liveness poll', verdictOf(c2.out.toString().includes('"_remote_exit"')), JSON.stringify(c2.out.toString().slice(-160)));
c2.kill('SIGKILL');

console.log('— 2.138.0: both dead + no sentinel → synthetic crash (never a blank restart) —');
const SID4 = 'testsess-4';
const d1 = spawn(process.execPath, [KEEPER, 'run', SID4, '0', '--', process.execPath, '-e', STUB], { env, stdio: ['pipe', 'pipe', 'pipe'] });
let md = null; // poll (fixed sleeps flake under load — a 7-suite sweep starved this once)
for (let i = 0; i < 40 && !md; i++) { await sleep(250); try { md = JSON.parse(fs.readFileSync(path.join(tmp, SID4 + '.json'), 'utf8')); } catch { } }
process.kill(md.keeperPid, 'SIGKILL');
process.kill(md.childPid, 'SIGKILL');
d1.kill('SIGKILL');
await sleep(500);
const d2 = spawn(process.execPath, [KEEPER, 'run', SID4, '0', '--', process.execPath, '-e', STUB], { env, stdio: ['pipe', 'pipe', 'pipe'] });
d2.out = Buffer.alloc(0); d2.stdout.on('data', (x) => { d2.out = Buffer.concat([d2.out, x]); });
await sleep(1500);
check('synthetic crash sentinel drained (code 143 crashed)', verdictOf(d2.out.toString().includes('"crashed":true')), JSON.stringify(d2.out.toString()));
const md2 = JSON.parse(fs.readFileSync(path.join(tmp, SID4 + '.json'), 'utf8'));
check('meta exited=143 — NO fresh claude spawned', md2.exited === 143 && md2.childPid === md.childPid, JSON.stringify(md2));

console.log('— 2.138.0: attach-only with nothing → stdout sentinel, no retry loop —');
const e1 = spawn(process.execPath, [KEEPER, 'run', 'testsess-none', '0'], { env, stdio: ['pipe', 'pipe', 'pipe'] });
e1.out = Buffer.alloc(0); e1.stdout.on('data', (x) => { e1.out = Buffer.concat([e1.out, x]); });
await new Promise((r) => e1.on('exit', r));
check('missing session → synthetic sentinel on stdout', verdictOf(e1.out.toString().includes('"missing":true')), JSON.stringify(e1.out.toString()));

console.log('— 2.138.0: pid reuse defense —');
const SID5 = 'testsess-5';
fs.writeFileSync(path.join(tmp, SID5 + '.json'), JSON.stringify({ keeperPid: process.pid, childPid: process.pid, startedAt: Date.now(), cmd: ['definitely-not-this-test'] }));
fs.writeFileSync(path.join(tmp, SID5 + '.sock'), ''); // fake leftover
const f1 = spawn(process.execPath, [KEEPER, 'run', SID5, '0'], { env, stdio: ['pipe', 'pipe', 'pipe'] });
f1.out = Buffer.alloc(0); f1.stdout.on('data', (x) => { f1.out = Buffer.concat([f1.out, x]); });
await new Promise((r) => f1.on('exit', r));
check('recycled pids not trusted (cmdline mismatch → not alive, not our child)', !f1.out.toString().includes('echo:'), JSON.stringify(f1.out.toString().slice(0, 120)));

// ── B-a2b0 (主开发 r7811 / r7820): THE AGE SWEEP's LAW, on real files whose times are set back eight days, the sweep run by ANOTHER
//    conversation's run (it runs at every run). A LIVE conversation at its eighth day keeps its socket, record, pipe and buffer, and its
//    next attach finds it as it was: the same daemon and agent, its input echoed. An ENDED conversation goes seven days after its end;
//    one that ended within them stays (the newest of its end, its start and its record's time). A record that says nothing ended
//    stays, whatever its age. A file no record owns goes when it is old and no living process holds it; one a living process holds
//    (a buffer open in a process, a socket bound by one) stays. RED: the release's sweep (every file older than seven days, by its
//    time alone): the live conversation's socket and record go, its next attach says it MISSING, and the held stray goes too.
console.log('— B-a2b0: the age sweep keeps a conversation that may live —');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const net = await import('node:net');
  const REPO = path.join(dir, '..');
  const RELEASE_SWEEP = "function sweepOld() { // best-effort hygiene: dead sessions' files, 7d+\n  try {\n    const cutoff = Date.now() - 7 * 864e5;\n    for (const f of fs.readdirSync(RUN_DIR)) {\n      const fp = path.join(RUN_DIR, f);\n      try { if (fs.statSync(fp).mtimeMs < cutoff) fs.unlinkSync(fp); } catch { }\n    }\n  } catch { }\n}\nfunction sweepOldLaw() {";
  const K_RELEASE = mutantCopies('keeper-age-sweep', REPO).write('data/bin/vibespace-remote-keeper', anchored(fs.readFileSync(KEEPER, 'utf8'), 'function sweepOld() {', RELEASE_SWEEP, 'the release\'s age sweep'), 'release-sweep', { selfPath: true });
  const DAY = 864e5;
  const until = async (fact, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fact()) return true; await sleep(100); } return !!fact(); };
  const deadPid = await new Promise((r) => { const c = spawn(process.execPath, ['-e', '0'], { stdio: 'ignore' }); c.on('exit', () => r(c.pid)); });
  const ageScene = async (sweeper, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-age-' + tag + '-'));
    const envD = { ...process.env, VIBESPACE_KEEPER_DIR: d };
    const run = (file, args) => { const p = spawn(process.execPath, [file, 'run', ...args], { env: envD, stdio: ['pipe', 'pipe', 'pipe'] }); p.out = Buffer.alloc(0); p.stdout.on('data', (x) => { p.out = Buffer.concat([p.out, x]); }); p.stdin.on('error', () => { }); p.ended = new Promise((r) => p.on('exit', r)); return p; };   // a write into an attach that already ended is never this suite's end
    const rec = (sid) => { try { return JSON.parse(fs.readFileSync(path.join(d, sid + '.json'), 'utf8')); } catch { return null; } };
    const has = (f) => fs.existsSync(path.join(d, f));
    const res = { tag };
    // (1) a LIVE conversation, started by the real keeper; its attach then dropped (an ssh drop): the daemon and the agent live on
    const live = run(KEEPER, ['age-live', '0', '--', process.execPath, '-e', STUB]);
    res.started = await until(() => has('age-live.sock') && !!(rec('age-live') || {}).childPid, 15000);
    if (res.started) { live.stdin.write('first\n'); res.started = await until(() => live.out.toString().includes('echo:first'), 5000); }
    const before = rec('age-live');
    const offset = live.out.length;
    try { live.kill('SIGKILL'); } catch { }   // this suite's own attach, by its handle
    // (2) ENDED conversations: one seven days past its end, one that ended a day ago (its record's own time old too)
    const now = Date.now();
    for (const [sid, m] of [['age-ended-old', { exited: 0, exitedAt: now - 8 * DAY, startedAt: now - 9 * DAY }], ['age-ended-young', { exited: 0, exitedAt: now - DAY, startedAt: now - 9 * DAY }], ['age-crash', { childPid: deadPid, startedAt: now - 9 * DAY }]]) {
      fs.writeFileSync(path.join(d, sid + '.json'), JSON.stringify({ keeperPid: deadPid, cmd: ['x'], mode: 'fifo', ...m }));
      fs.writeFileSync(path.join(d, sid + '.out'), 'x\n');
    }
    // (3) STRAY files no record owns: two nobody holds, a buffer a living process holds open, a socket a living process has bound
    for (const f of ['stray-free.out', 'stray-free.err']) fs.writeFileSync(path.join(d, f), 'x\n');
    const hfd = fs.openSync(path.join(d, 'stray-held.out'), 'a');
    const holder = spawn('sleep', ['60'], { stdio: ['ignore', hfd, 'ignore'] }); fs.closeSync(hfd);   // only the sleep holds it now
    const srv = net.createServer(); await new Promise((r) => srv.listen(path.join(d, 'stray-sock.sock'), r));
    // every file set back EIGHT days (the live conversation's socket, record, pipe, buffer and the rest included)
    const back = (now - 8 * DAY) / 1000;
    for (const f of fs.readdirSync(d)) { try { fs.utimesSync(path.join(d, f), back, back); } catch { } }
    res.planted = fs.readdirSync(d).sort();
    // (4) ANOTHER conversation's run (attach-only, nothing there: «missing») — the sweep runs at its start
    const other = run(sweeper, ['age-other', '0']); await other.ended;
    res.left = fs.readdirSync(d).sort();
    // (5) the live conversation's NEXT attach (a reconnect, attach-only)
    const re = run(KEEPER, ['age-live', String(offset)]);
    if (await until(() => re.out.length > 0 || re.exitCode !== null || has('age-live.sock'), 3000) && re.exitCode === null) { await sleep(600); try { re.stdin.write('second\n'); } catch { } }
    await until(() => re.out.toString().includes('echo:second') || re.exitCode !== null, 5000);
    res.reOut = re.out.toString(); res.after = rec('age-live'); res.before = before;
    try { re.kill('SIGKILL'); } catch { }
    // the live conversation ended by the product's own stop (its recorded births); a record the red's sweep took is written back for it
    if (before && !rec('age-live')) fs.writeFileSync(path.join(d, 'age-live.json'), JSON.stringify(before));
    await new Promise((r) => { const k = spawn(process.execPath, [KEEPER, 'stop', 'age-live'], { env: envD, stdio: 'ignore' }); k.on('exit', r); });
    try { holder.kill('SIGKILL'); } catch { }   // this suite's own sleep, by its handle
    await new Promise((r) => srv.close(() => r()));
    fs.rmSync(d, { recursive: true, force: true });
    return res;
  };
  const [A, R] = await Promise.all([ageScene(KEEPER, 'law'), ageScene(K_RELEASE, 'release')]);
  const LIVE = (A.planted || []).filter((f) => /^age-live\.(sock|json|in|out)$/.test(f));   // the pipe where this machine makes one (the fifo form)
  if (!A.started || !R.started) check(`NOT FORMED: the live conversation did not start and echo within its expiry (the law's scene ${A.started}, the release's ${R.started}) — nothing of the sweep is judged`, false, JSON.stringify({ law: A.planted, release: R.planted }));
  else {
    check(`a LIVE conversation at its eighth day keeps its socket, record, pipe and buffer through another conversation's run (${LIVE.filter((f) => A.left.includes(f)).length} of ${LIVE.length}: ${LIVE.join(' ')})`, LIVE.includes('age-live.sock') && LIVE.includes('age-live.json') && LIVE.every((f) => A.left.includes(f)), JSON.stringify(A.left));
    check('…and its next attach finds it AS IT WAS: the same daemon and agent, its input echoed, nothing ended', A.reOut.includes('echo:second') && !A.reOut.includes('_remote_exit') && !!A.after && A.after.keeperPid === A.before.keeperPid && A.after.childPid === A.before.childPid, JSON.stringify({ out: A.reOut.slice(-160), before: A.before && A.before.keeperPid, after: A.after && A.after.keeperPid }));
    check('an ENDED conversation seven days past its end goes; one that ended a day ago stays (the newest of its end, its start and its record\'s time)', !A.left.some((f) => f.startsWith('age-ended-old.')) && A.left.includes('age-ended-young.json') && A.left.includes('age-ended-young.out'), JSON.stringify(A.left));
    check('a record that says nothing ended stays, whatever its age (its next attach writes the crash, and then the age counts)', A.left.includes('age-crash.json') && A.left.includes('age-crash.out'), JSON.stringify(A.left));
    check('a STRAY file no record owns and no living process holds goes; a buffer a living process holds open and a socket one has bound stay', !A.left.includes('stray-free.out') && !A.left.includes('stray-free.err') && A.left.includes('stray-held.out') && A.left.includes('stray-sock.sock'), JSON.stringify(A.left));
    check('RED: the release\'s sweep (every file older than seven days, by its time alone) takes the live conversation\'s socket and record and the held stray, and its next attach says it MISSING', !R.left.includes('age-live.sock') && !R.left.includes('age-live.json') && !R.left.includes('stray-held.out') && R.reOut.includes('"missing":true'), JSON.stringify({ left: R.left, out: R.reOut.slice(-160) }));
  }
}

fs.rmSync(tmp, { recursive: true, force: true });
if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log('\nall remote-keeper tests passed');
process.exit(0);
