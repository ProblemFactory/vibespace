#!/usr/bin/env node
// E2E test for data/bin/vibespace-remote-keeper — the remote-side persistence
// layer for remote chat sessions (2.124.0). Simulates the local chat-wrapper's
// life: attach, lose the pipe (ssh drop), reattach with a byte offset, and the
// final _remote_exit sentinel. The "claude" stand-in echoes stdin lines and
// exits on "quit". Run: node scripts/test-remote-keeper.mjs
import './scratch.mjs';
import { spawn as spawnChild } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { PI } from './lib/ends-by-identity.mjs';   // B-a2fc (主开发 r16009): an end goes by the number AND the start, and its answer is read
import { heldEnds, armEnds, recordedBirths } from './lib/held-ends.mjs';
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
const { endKnown, endOwn, endRest } = heldEnds((name, answer) => check(name, false, JSON.stringify(answer)));
/** every child of this suite, by its handle: an attach whose input closes keeps tailing until it is ended */
const kids = [], spawn = (...a) => { const c = spawnChild(...a); kids.push(c); return c; };
/** the record of each conversation a keeper of this suite runs, once more on every road out (主开发 r16427); the planted ones are not among them.
 *  LIMIT: a keeper that has not written its record yet is reached by nothing here */
const RECORDS = [], recordAt = (sid, folder = tmp) => { const f = path.join(folder, sid + '.json'); if (!RECORDS.includes(f)) RECORDS.push(f); return f; };
armEnds(() => { for (const c of kids) endOwn(c, 'a child of this suite'); for (const f of RECORDS) for (const [id, what] of recordedBirths(f, { keeper: 'a keeper', child: "a keeper's stand-in" })) endKnown(id, what); });
/** a conversation's record, waited for: a slow machine writes it late. None in time is a red by its name, and the scenes after it still run */
const recordOf = async (sid, ms = 15000) => {
  const f = recordAt(sid), t0 = Date.now();
  for (;;) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { } if (Date.now() - t0 > ms) { check(`NO RECORD: the keeper of ${sid} wrote none within ${ms / 1000} s; what its scene says after this rests on it`, false); return {}; } await sleep(100); }
};
// the keeper's own record (<sid>.json) names it and what it runs by number, start and boot; what this suite reads there is read again at its end
const HELD = [];
const heldOf = (m, who, what) => { if (!(Number(m[`${who}Pid`]) > 1)) return null; const id = PI.identityFromToken(Number(m[`${who}Pid`]), String(m[`${who}Start`] || ''), String(m.bootId || '')); HELD.push([id, what]); return id; };
const endHeldOf = (m, who, what) => { const id = heldOf(m, who, what); if (id) endKnown(id, what); };   // no number: its scene is red by NO RECORD already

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
recordAt(SID); const a1 = attach(0);
await sleep(2500); // daemon start + socket wait
a1.stdin.write('hello\n');
await sleep(800);
check('echoed through socket→stdin, buffer→stdout', verdictOf(a1.out.toString().includes('echo:hello')), JSON.stringify(a1.out.toString()));
const m1 = await recordOf(SID);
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
check('…and its attach says on stderr that it stands, for a program that is idle sends no byte (the wrapper\'s «connected»)', verdictOf(/^\[keeper\] attached offset=\d+$/m.test(a2.errText)), JSON.stringify(a2.errText));
a2.stdin.write('again\n');
await sleep(800);
check('post-reconnect input echoes', a2.out.toString() === 'echo:again\n', JSON.stringify(a2.out.toString()));

console.log('— remote exit: sentinel + no restart —');
a2.stdin.write('quit\n');
await sleep(1200);
const tail = a2.out.toString();
check('sentinel _remote_exit with the real exit code', gateOf(tail.includes('"_remote_exit"')) && verdictOf(tail.includes('"code":7')), JSON.stringify(tail));
const m2 = meta();
heldOf(m1, 'keeper', "the first conversation's keeper"); heldOf(m1, 'child', "the first conversation's stand-in");
check('meta records exited', gateOf(m2) && m2.exited === 7, JSON.stringify(m2));
await sleep(600);
const a3 = attach(0);
await sleep(1500);
check('run after exit only drains (never restarts the session)', gateOf(a3.out.toString().includes('"_remote_exit"')) && !fs.existsSync(path.join(tmp, SID + '.sock')), JSON.stringify(a3.out.toString().slice(0, 120)));
check('exit code 3 = ended', a3.exitCode === 3, String(a3.exitCode)); // already exited by now — read the property, the event has fired

console.log('— stop mode kills a live daemon —');
const SID2 = 'testsess-2'; recordAt(SID2);
const b1 = spawn(process.execPath, [KEEPER, 'run', SID2, '0', '--', process.execPath, '-e', STUB], { env, stdio: ['pipe', 'pipe', 'pipe'] });
await sleep(2500);
const mb = await recordOf(SID2);
heldOf(mb, 'keeper', "the second conversation's keeper"); heldOf(mb, 'child', "the second conversation's stand-in");
const stop = spawn(process.execPath, [KEEPER, 'stop', SID2], { env, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((r) => stop.on('exit', r));
await sleep(500);
let stopped = true;
try { process.kill(mb.childPid, 0); stopped = false; } catch { }
check('stop kills the child', verdictOf(stopped), '');
b1.kill('SIGKILL');

console.log('— 2.138.0: daemon SIGKILL → claude survives (fifo mode) → takeover —');
const SID3 = 'testsess-3'; recordAt(SID3);
const c1 = spawn(process.execPath, [KEEPER, 'run', SID3, '0', '--', process.execPath, '-e', STUB], { env, stdio: ['pipe', 'pipe', 'pipe'] });
c1.out = Buffer.alloc(0); c1.stdout.on('data', (d) => { c1.out = Buffer.concat([c1.out, d]); });
await sleep(2500);
c1.stdin.write('one\n');
await sleep(800);
const mc = await recordOf(SID3);
check('fifo mode active', mc.mode === 'fifo', JSON.stringify(mc));
check('meta records FULL argv', gateOf(Array.isArray(mc.cmd)) && mc.cmd.length >= 3, JSON.stringify(mc.cmd));
heldOf(mc, 'child', "the third conversation's stand-in");
endHeldOf(mc, 'keeper', "the third conversation's keeper"); // the B-0343 scenario
c1.kill('SIGKILL');
await sleep(600);
let stubAlive3 = true; try { process.kill(mc.childPid, 0); } catch { stubAlive3 = false; }
check('claude SURVIVES daemon SIGKILL (setsid + direct fds)', verdictOf(stubAlive3), '');
const c2 = attachSid(SID3, Buffer.byteLength('echo:one\n'));
await sleep(3000); // takeover daemon start
c2.stdin.write('two\n');
await sleep(1000);
check('takeover: input flows to the adopted claude', verdictOf(c2.out.toString().includes('echo:two')), JSON.stringify(c2.out.toString()));
const mc2 = await recordOf(SID3);
heldOf(mc2, 'keeper', 'the keeper that took over');
check('takeover meta: new keeperPid + takenOverAt', mc2.keeperPid !== mc.keeperPid && mc2.takenOverAt > 0, JSON.stringify(mc2));
c2.stdin.write('quit\n');
await sleep(2200);
check('adopted claude exit → sentinel via liveness poll', verdictOf(c2.out.toString().includes('"_remote_exit"')), JSON.stringify(c2.out.toString().slice(-160)));
c2.kill('SIGKILL');

console.log('— 2.138.0: both dead + no sentinel → synthetic crash (never a blank restart) —');
const SID4 = 'testsess-4'; recordAt(SID4);
const d1 = spawn(process.execPath, [KEEPER, 'run', SID4, '0', '--', process.execPath, '-e', STUB], { env, stdio: ['pipe', 'pipe', 'pipe'] });
const md = await recordOf(SID4); // poll (fixed sleeps flake under load — a 7-suite sweep starved this once)
endHeldOf(md, 'keeper', "the fourth conversation's keeper");
endHeldOf(md, 'child', "the fourth conversation's stand-in");
d1.kill('SIGKILL');
await sleep(500);
const d2 = spawn(process.execPath, [KEEPER, 'run', SID4, '0', '--', process.execPath, '-e', STUB], { env, stdio: ['pipe', 'pipe', 'pipe'] });
d2.out = Buffer.alloc(0); d2.stdout.on('data', (x) => { d2.out = Buffer.concat([d2.out, x]); });
await sleep(1500);
check('synthetic crash sentinel drained (code 143 crashed)', verdictOf(d2.out.toString().includes('"crashed":true')), JSON.stringify(d2.out.toString()));
const md2 = await recordOf(SID4);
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

console.log('— a program that ends with its input unread: its end is heard —');
{
  // The program reads nothing and ends at this suite's word (a file). It is given sixteen times what its pipe holds, so its keeper waits in a write as it ends.
  const { mutantCopies } = await import('./mutant-copy.mjs'), { anchored } = await import('./scratch.mjs'), net = await import('node:net');
  const MM = mutantCopies('keeper-reading-end', path.join(dir, '..')), SRC = fs.readFileSync(KEEPER, 'utf8');
  const redOf = (tag, from, to) => MM.write('data/bin/vibespace-remote-keeper', anchored(SRC, from, to, tag), tag, { selfPath: true });
  const RED_OWN = redOf('own-reading-end', 'try { return fs.openSync(file, fs.constants.O_WRONLY); } finally { fs.closeSync(both); }', 'return both;');
  const RED_CHILDS = redOf('childs-end-kept', '    if (childIn !== null) fs.closeSync(childIn);', '    void childIn;');
  const DEAF = (go) => `process.stdout.write("up\\n");const t=setInterval(()=>{if(require("fs").existsSync(${JSON.stringify(go)})){clearInterval(t);process.exit(5);}},50);`;
  const until = async (fact, ms = 15000) => { const t0 = Date.now(); for (;;) { if (await fact()) return true; if (Date.now() - t0 > ms) return false; await sleep(100); } };
  /** does that keeper's loop turn? A client that ends at once is let go by a loop that turns; one that waits in a write lets nobody go */
  const turns = (sid) => new Promise((r) => { const c = net.connect(path.join(tmp, sid + '.sock'), () => c.end()), t = setTimeout(() => { r(false); c.destroy(); }, 1500); c.on('error', () => { }); c.on('close', () => { clearTimeout(t); r(true); }); });
  const unread = async (file, sid, { over = false } = {}) => {
    const go = path.join(tmp, sid + '.go'), rec = () => { try { return JSON.parse(fs.readFileSync(path.join(tmp, sid + '.json'), 'utf8')); } catch { return {}; } };
    const run = (args) => { const p = spawn(process.execPath, [file, 'run', sid, ...args], { env, stdio: ['pipe', 'pipe', 'pipe'] }); p.out = ''; p.err = ''; p.stdout.on('data', (x) => { p.out += x; }); p.stderr.on('data', (x) => { p.err += x; }); p.stdin.on('error', () => { }); return p; };
    const stands = (p) => /^\[keeper\] attached offset=/m.test(p.err), end = (p) => /"_remote_exit","code":(\d+)/.exec(p.out);
    let a = run(['0', '--', process.execPath, '-e', DEAF(go)]);
    const res = { up: await until(() => a.out.includes('up')) }; let m = await recordOf(sid);
    heldOf(m, 'child', `the stand-in of ${sid}`);
    if (over) { endHeldOf(m, 'keeper', `the first keeper of ${sid}`); a.kill('SIGKILL'); a = run(['0']); res.over = await until(() => !!rec().takenOverAt, 20000); m = rec(); }
    const keeper = heldOf(m, 'keeper', `the keeper of ${sid}`);
    res.stands = await until(() => stands(a)); a.stdin.write(Buffer.alloc(1024 * 1024, 'x'));
    res.waits = await until(async () => !(await turns(sid)));
    fs.writeFileSync(go, '');
    res.ended = await until(() => PI.tokenVerdict(m.childPid, String(m.childStart || ''), String(m.bootId || '')) !== 'same');
    // now an attach that comes back: the keeper tells it the end, or it is told that the conversation stands, by one that still turns for nobody
    const b = run(['0']);
    await until(async () => { if (end(b)) return true; if (!stands(b) || await turns(sid)) return false; res.stuck = true; return true; }, 20000);
    if (!res.stuck) await until(() => !!end(a), 5000);
    res.told = [end(a), end(b)].map((e) => e && Number(e[1])); res.record = rec().exited;
    if (keeper) endKnown(keeper, `the keeper of ${sid}`); a.kill('SIGKILL'); b.kill('SIGKILL');
    return res;
  };
  const [good, goodOver, own, ownOver, childs] = await Promise.all([unread(KEEPER, 'unread-1'), unread(KEEPER, 'unread-2', { over: true }), unread(RED_OWN, 'unread-3'), unread(RED_OWN, 'unread-4', { over: true }), unread(RED_CHILDS, 'unread-5')]);
  const formed = (r) => r.up && r.stands && r.waits && r.ended && r.over !== false, told = (r, code) => formed(r) && !r.stuck && r.told.every((c) => c === code) && r.record === code, never = (r) => formed(r) && r.stuck === true && r.told.every((c) => c === null) && r.record === undefined;
  check('a program that ends while its keeper waits to hand it more: the attach that stands and one that comes back are told the end, with its code', told(good, 5), JSON.stringify(good));
  check('…the same for a keeper that took over from a dead one (its code is not known then: 143)', told(goodOver, 143), JSON.stringify(goodOver));
  check('RED: a keeper that holds the reading end itself waits for good; the record says nothing of an end, and who comes back is told that the conversation stands', never(own) && never(ownOver), JSON.stringify([own, ownOver]));
  check('RED: so does one that kept the end it gave to its program', never(childs), JSON.stringify(childs));
}

// ── B-a2b0 (主开发 r7811 / r7820): THE AGE SWEEP's LAW, on real files whose times are set back eight days, the sweep run by ANOTHER
//    conversation's run (it runs at every run). A LIVE conversation at its eighth day keeps its socket, record, pipe and buffer, and its
//    next attach finds it as it was: the same daemon and agent, its input echoed. An ENDED conversation goes seven days after its end;
//    one that ended within them stays (the newest of its end, its start and its record's time). A record that says nothing ended
//    stays, whatever its age. A file no record owns goes when it is old and no living process holds it; one a living process holds
//    (a buffer open in a process, a socket bound by one) stays. RED: the release's sweep (every file older than seven days, by its
//    time alone): the live conversation's socket and record go, its next attach says it MISSING, and the held stray goes too.
//    主开发 r8190 (the follow): the sweeping run is the run of an ENDED conversation eight days old, which it must never sweep (it drains
//    its buffer, never «missing»); a file of a shape the keeper never makes stays; a record that says it ended while its child lives
//    stays, one whose pid a stranger with another birth now holds goes; an unreadable record keeps its conversation's files; the
//    newest-time rule's other two terms (the start, the record's own time); a record with no end from ANOTHER boot goes (RED: the
//    lined tip's rule, which kept it); with no /proc (a stand-in copy) a stray stays. A made-up process number is one above every
//    pid_max: no kernel hands it out.
console.log('— B-a2b0: the age sweep keeps a conversation that may live —');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const net = await import('node:net');
  const REPO = path.join(dir, '..');
  const RELEASE_SWEEP = "function sweepOld() { // best-effort hygiene: dead sessions' files, 7d+\n  try {\n    const cutoff = Date.now() - 7 * 864e5;\n    for (const f of fs.readdirSync(RUN_DIR)) {\n      const fp = path.join(RUN_DIR, f);\n      try { if (fs.statSync(fp).mtimeMs < cutoff) fs.unlinkSync(fp); } catch { }\n    }\n  } catch { }\n}\nfunction sweepOldLaw(own) {";
  const MM = mutantCopies('keeper-age-sweep', REPO), K_SRC = fs.readFileSync(KEEPER, 'utf8');
  const K_RELEASE = MM.write('data/bin/vibespace-remote-keeper', anchored(K_SRC, 'function sweepOld(own) {', RELEASE_SWEEP, 'the release\'s age sweep'), 'release-sweep', { selfPath: true });
  // the lined tip's rule (0110b5599): a record with no end stays, whatever its boot — the red of r8190 (3)
  const K_TIP = MM.write('data/bin/vibespace-remote-keeper', anchored(K_SRC, "      if (m.exited === undefined && !otherBoot(m)) continue;", "      if (m.exited === undefined) continue;", 'the lined tip\'s no-end rule'), 'tip-no-end', { selfPath: true });   // stale-pins: kept (the tip's rule planted back)
  // THE STAND-IN for a host with no /proc: the holders cannot be read
  const K_NOPROC = MM.write('data/bin/vibespace-remote-keeper', anchored(K_SRC, "  if (!fs.existsSync('/proc/self/fd')) return null;\n", "  return null;   // THE STAND-IN: a host with no /proc\n", 'no /proc'), 'no-proc', { selfPath: true });
  const DAY = 864e5;
  const until = async (fact, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fact()) return true; await sleep(100); } return !!fact(); };
  const NO_PID = 4194304 + 1;   // above every pid_max (2^22 at most): a process number no kernel hands out
  const BOOT = (() => { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(); } catch { return ''; } })();
  const OTHER_BOOT = '00000000-0000-0000-0000-000000000100';   // the kernel's boot id shape, never this boot's
  const ageScene = async (sweeper, tag) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-age-' + tag + '-'));
    const envD = { ...process.env, VIBESPACE_KEEPER_DIR: d };
    const run = (file, args) => { const p = spawn(process.execPath, [file, 'run', ...args], { env: envD, stdio: ['pipe', 'pipe', 'pipe'] }); p.out = Buffer.alloc(0); p.stdout.on('data', (x) => { p.out = Buffer.concat([p.out, x]); }); p.stdin.on('error', () => { }); p.ended = new Promise((r) => p.on('exit', r)); return p; };   // a write into an attach that already ended is never this suite's end
    const rec = (sid) => { try { return JSON.parse(fs.readFileSync(path.join(d, sid + '.json'), 'utf8')); } catch { return null; } };
    const has = (f) => fs.existsSync(path.join(d, f));
    const res = { tag };
    // (1) a LIVE conversation, started by the real keeper; its attach then dropped (an ssh drop): the daemon and the agent live on
    recordAt('age-live', d); const live = run(KEEPER, ['age-live', '0', '--', process.execPath, '-e', STUB]);
    res.started = await until(() => has('age-live.sock') && !!(rec('age-live') || {}).childPid, 15000);
    if (res.started) { live.stdin.write('first\n'); res.started = await until(() => live.out.toString().includes('echo:first'), 5000); }
    const before = rec('age-live'); if (before) fs.writeFileSync(recordAt(`age-live-${tag}`), JSON.stringify(before));   // the red's sweep takes the record itself: its births stay where no sweep of this scene looks
    const offset = live.out.length;
    try { live.kill('SIGKILL'); } catch { }   // this suite's own attach, by its handle
    // (3) STRAY files no record owns: two nobody holds, a buffer a living process holds open, a socket a living process has bound
    for (const f of ['stray-free.out', 'stray-free.err']) fs.writeFileSync(path.join(d, f), 'x\n');
    const hfd = fs.openSync(path.join(d, 'stray-held.out'), 'a');
    const holder = spawn('sleep', ['60'], { stdio: ['ignore', hfd, 'ignore'] }); fs.closeSync(hfd);   // only the sleep holds it now
    fs.writeFileSync(path.join(d, 'notes.txt'), 'x\n');   // r8190 (2): a name the keeper never makes
    // (2) ENDED conversations: one seven days past its end, one that ended a day ago (its record's own time old too); r8190 (5): one
    // that says it ended while its child (this suite's sleep, no birth recorded) lives; one whose pid a stranger holds now (another
    // birth); the newest-time rule's start term and its record's own time; the run's OWN conversation (ended eight days ago, its
    // buffer ending with its end) — the sweeping run below is ITS run
    const now = Date.now();
    for (const [sid, m] of [['age-ended-old', { exited: 0, exitedAt: now - 8 * DAY, startedAt: now - 9 * DAY }], ['age-ended-young', { exited: 0, exitedAt: now - DAY, startedAt: now - 9 * DAY }], ['age-crash', { childPid: NO_PID, startedAt: now - 9 * DAY }],
      ['age-ended-alive', { exited: 130, exitedAt: now - 8 * DAY, startedAt: now - 9 * DAY, childPid: holder.pid }], ['age-recycled', { exited: 0, exitedAt: now - 8 * DAY, startedAt: now - 9 * DAY, childPid: holder.pid, childStart: 'l1' }],
      ['age-ended-started', { exited: 0, startedAt: now - DAY }], ['age-ended-mtime', { exited: 0 }], ['age-ended-fresh', { exited: 0 }], ['age-own', { exited: 0, exitedAt: now - 8 * DAY, startedAt: now - 9 * DAY }]]) {
      fs.writeFileSync(path.join(d, sid + '.json'), JSON.stringify({ keeperPid: NO_PID, cmd: ['x'], mode: 'fifo', ...m }));
      fs.writeFileSync(path.join(d, sid + '.out'), sid === 'age-own' ? JSON.stringify({ type: '_remote_exit', code: 0 }) + '\n' : 'x\n');
    }
    fs.writeFileSync(path.join(d, 'age-corrupt.json'), '{"exited": 0, "exitedAt": 1');   // an unreadable record (cut short)
    fs.writeFileSync(path.join(d, 'age-corrupt.out'), 'x\n');
    const srv = net.createServer(); await new Promise((r) => srv.listen(path.join(d, 'stray-sock.sock'), r));
    // every file set back EIGHT days (the live conversation's socket, record, pipe, buffer and the rest included)
    const back = (now - 8 * DAY) / 1000;
    for (const f of fs.readdirSync(d)) { try { fs.utimesSync(path.join(d, f), back, back); } catch { } }
    fs.utimesSync(path.join(d, 'age-ended-fresh.json'), now / 1000, now / 1000);   // its record's own time: now
    res.planted = fs.readdirSync(d).sort();
    // (4) THE ENDED CONVERSATION's OWN RUN (attach-only): the sweep runs at its start — for every other conversation, ANOTHER's run
    const own = run(sweeper, ['age-own', '0']); res.ownCode = await own.ended; res.ownOut = own.out.toString();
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
    const both = (sid) => A.left.includes(sid + '.json') && A.left.includes(sid + '.out'), none = (sid) => !A.left.some((f) => f.startsWith(sid + '.'));
    check('r8190 (1): the run of an ENDED conversation eight days old never sweeps its own: it drains its buffer to its end (code 0, exit 3), never «missing», its record and buffer kept', A.ownOut.includes('"_remote_exit","code":0') && !A.ownOut.includes('"missing"') && A.ownCode === 3 && both('age-own'), JSON.stringify({ code: A.ownCode, out: A.ownOut.slice(-160), left: A.left }));
    check('r8190 (2): a file of a shape the keeper never makes stays, whatever its age (notes.txt)', A.left.includes('notes.txt'), JSON.stringify(A.left));
    check('r8190 (5): a record that says it ENDED while its child lives stays; one whose pid a stranger with another birth holds now goes', both('age-ended-alive') && none('age-recycled'), JSON.stringify(A.left));
    check('r8190 (5): an UNREADABLE record keeps every file of its conversation (its buffer is no stray)', A.left.includes('age-corrupt.json') && A.left.includes('age-corrupt.out'), JSON.stringify(A.left));
    check('r8190 (5): the newest-time rule\'s other terms — a start a day ago keeps an ended record; the record\'s own time decides one with neither (old: goes; now: stays)', both('age-ended-started') && none('age-ended-mtime') && both('age-ended-fresh'), JSON.stringify(A.left));
    check('RED (r8190): the release\'s sweep takes the run\'s own conversation (its run then says it MISSING), the file it never makes, the ended record whose child lives, the record with no end and the one that ended a day ago', R.ownOut.includes('"missing"') && !R.left.includes('notes.txt') && !R.left.includes('age-ended-alive.json') && !R.left.includes('age-crash.json') && !R.left.includes('age-ended-young.json'), JSON.stringify({ out: R.ownOut.slice(-120), left: R.left }));
    check('RED: the release\'s sweep (every file older than seven days, by its time alone) takes the live conversation\'s socket and record and the held stray, and its next attach says it MISSING', !R.left.includes('age-live.sock') && !R.left.includes('age-live.json') && !R.left.includes('stray-held.out') && R.reOut.includes('"missing":true'), JSON.stringify({ left: R.left, out: R.reOut.slice(-160) }));
  }
  // r8190 (3) and the no-/proc branch, each on its own folder, the sweep run by another conversation's run
  const miniSweep = async (file, tag, plant) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-age-' + tag + '-')), now = Date.now();
    plant(d, now);
    const back = (now - 8 * DAY) / 1000;
    for (const f of fs.readdirSync(d)) { try { fs.utimesSync(path.join(d, f), back, back); } catch { } }
    await new Promise((r) => { const p = spawn(process.execPath, [file, 'run', 'mini-other', '0'], { env: { ...process.env, VIBESPACE_KEEPER_DIR: d }, stdio: 'ignore' }); p.on('exit', r); });
    const left = fs.readdirSync(d).sort(); fs.rmSync(d, { recursive: true, force: true }); return left;
  };
  const bootPlant = (d, now) => { for (const [sid, b] of [['boot-other', OTHER_BOOT], ['boot-same', BOOT]]) { fs.writeFileSync(path.join(d, sid + '.json'), JSON.stringify({ keeperPid: NO_PID, childPid: NO_PID, childStart: 'l1', bootId: b, cmd: ['x'], mode: 'fifo', startedAt: now - 9 * DAY })); fs.writeFileSync(path.join(d, sid + '.out'), 'x\n'); } };
  const strayPlant = (d) => { for (const f of ['np-free.out', 'np-free.err']) fs.writeFileSync(path.join(d, f), 'x\n'); };
  const [BL, BT, NP] = await Promise.all([miniSweep(KEEPER, 'boot-law', bootPlant), miniSweep(K_TIP, 'boot-tip', bootPlant), miniSweep(K_NOPROC, 'no-proc', strayPlant)]);
  if (!BOOT) check('NOT FORMED (r8190 (3)): this host gives no boot id (no /proc) — the other-boot leg is not judged', false);
  else {
    check('r8190 (3): a record with NO END from another boot of this machine is proven ended and goes by age; one of this boot stays', !BL.some((f) => f.startsWith('boot-other.')) && BL.includes('boot-same.json') && BL.includes('boot-same.out'), JSON.stringify(BL));
    check('RED (r8190 (3)): the lined tip\'s rule keeps the record with no end from another boot', BT.includes('boot-other.json') && BT.includes('boot-other.out'), JSON.stringify(BT));
  }
  check('the no-/proc branch (a stand-in copy whose holders cannot be read): a stray stays, whatever its age (the law\'s own scene above removes it)', NP.includes('np-free.out') && NP.includes('np-free.err'), JSON.stringify(NP));
}

{ const rest = await endRest([...HELD, ...kids.map((c) => [c, 'a child of this suite'])]); check(`B-a2fc: the ${rest.held} keepers, stand-ins and own children this suite named are over, each read by its number and its start or by its handle`, rest.ok, JSON.stringify(rest)); }
fs.rmSync(tmp, { recursive: true, force: true });
if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log('\nall remote-keeper tests passed');
process.exit(0);
