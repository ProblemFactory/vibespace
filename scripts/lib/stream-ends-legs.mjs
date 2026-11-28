// THE STREAM MODULES' ENDS, DRIVEN ON THE MACHINE THAT RUNS THEM — the legs of row B-27e8 (lane bl-loop-a; 主开发 r5680), shared by
// scripts/test-agentd-stream-ends.mjs (the fast tier: every leg AND the reds, copies made by scripts/mutant-copy.mjs) and
// scripts/agentd-stream-ends-hosted.mjs (a hosted macOS and Windows machine, .github/workflows/agentd-stream-ends.yml: every leg,
// no copies). It imports nothing of scripts/scratch.mjs (its re-home takes a POSIX home only). test-agentd-debts ③ reads the
// pid-0 kill law of the four stream modules by line; here each module's ENDS run, through the spawn each module takes as a
// parameter (the product's own road: nothing of a module is replaced), with three kinds of child:
//   THE OS's OWN FAILED START: a program that is not there, spawned for real (§0 reads what this OS answers: no pid, no exit code
//     until node's 'error', then a negative one);
//   A HELD START WITH NO PID: that moment, held for the whole leg. A stand-in child with the pipes the module asked for; its kill
//     is RECORDED and never passed on (a real child in that moment sends a kill to whatever its pid slot holds: 0 = this
//     process's own group);
//   A LIVE CHILD: this node running a waiter (a real pid) that ignores its stdin's end, so a kill is what ends it.
// JUDGED at every end: a start with no pid ends with NO kill asked of it; no late timer asks a kill of a child already gone (one a
// signal ended has no exit code); a live child is killed by its OWN pid and is gone; a bystander child of this run (handed to no
// module) outlives every end; no DIRECT process.kill names 0, a negative pid or no number (each child's own kill() is judged by its
// wrapper in world(): see WHO JUDGES WHAT below).
//   ① desktop-sound endRun (a failed start; stop)   ② stream-screen (a failed start; the still's finish; end() at an encoder
//   restart; stop)   ③ stream-window-source kill (a failed start; stop's grace)   ④ stream-mac (a failed start; finish; stop;
//   the start's bound; the sound's relaunch; the relaunch's and stop's late timers on a helper a quit ends BY A SIGNAL)
// REDS (law 1: each with its witness, the road was reached), when the caller hands `reds` ({ anchored, load }): eleven copies, one
// guard cut in each ⇒ a kill asked of the held start (nine), or of the helper a signal ended (two). ALSO CURED with these legs:
// stream-mac's stop, its start bound and its sound relaunch asked a kill with no pid guard (only the exit code stood between them and
// a start with no pid); each now asks a real pid of a child not ended, its signal's code too. Every wait is a count of looks; no
// clock is read.
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { factsLine, flvBytes } from '../fixtures/stream/screen-fakes.mjs';
import { MAC_FACTS } from '../fixtures/stream/mac-fakes.mjs';

const require = createRequire(import.meta.url);
export const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SP = require(path.join(REPO, 'src/stream-plan.js'));
const REL = { sound: 'src/desktop-sound.js', screen: 'src/agentd/stream-screen.js', window: 'src/agentd/stream-window-source.js', mac: 'src/agentd/stream-mac.js' };
const SRC = Object.fromEntries(Object.entries(REL).map(([k, f]) => [k, fs.readFileSync(path.join(REPO, f), 'utf8')]));
const REAL = Object.fromEntries(Object.entries(REL).map(([k, f]) => [k, require(path.join(REPO, f))]));
// the stand-ins' paths, under the caller's folder (placeIn): the OS's own failed start, the waiter, the programs the facts name
let ROOT = null, MISSING = null, WAITER = null, SOUND_HELPER = null, SOUND_FF = null, FF_DIR = null, FF_EXE = null, WGC = null, MAC_BIN = null;
const WIN = process.platform === 'win32';
function placeIn(root) {
  ROOT = root;
  MISSING = path.join(ROOT, WIN ? 'no-such-program.exe' : 'no-such-program');   // never written: the OS's own failed start
  WAITER = path.join(ROOT, 'waiter.cjs');
  SOUND_HELPER = path.join(ROOT, 'stand-in-mic-helper.exe'); SOUND_FF = path.join(ROOT, 'stand-in-ffmpeg.exe');
  FF_DIR = path.join(ROOT, 'ffmpeg-bin'); FF_EXE = path.join(FF_DIR, 'ffmpeg.exe');   // never written: its facts are answered
  WGC = path.join(ROOT, 'stand-in-wgc.exe'); MAC_BIN = path.join(ROOT, 'stand-in-vibespace-screen');
  fs.writeFileSync(WAITER, [
    "'use strict';",
    "// a stand-in program of scripts/lib/stream-ends-legs.mjs: its role's first line, then it waits; its stdin's end does NOT end it",
    "const role = process.argv[2] || 'hold';",
    "if (role === 'sound') process.stderr.write(JSON.stringify({ ev: 'started', endpoint: 'stand-in speaker' }) + '\\n');",
    "if (role === 'mac' || role === 'mac-signal') process.stderr.write(JSON.stringify({ t: 'started', w: 1280, h: 720, frame: { x: 0, y: 0, w: 1280, h: 720 } }) + '\\n');",
    "// mac-signal: a sound asked live is refused (unless started with --audio); a quit ends it BY A SIGNAL (it signals itself)",
    "if (role === 'mac-signal') { const audio = process.argv.includes('--audio'); let buf = ''; process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (l === 'audio on' && !audio) process.stderr.write(JSON.stringify({ t: 'audio', on: false, error: 'the live switch was refused' }) + '\\n'); if (l === 'quit') process.kill(process.pid, 'SIGKILL'); } }); }",
    "process.stdin.on('data', () => { }); process.stdin.on('end', () => { }); process.stdin.on('error', () => { });",
    'setTimeout(() => process.exit(0), 30000);   // never an orphan for long: a run that died leaves this 30 s at most',
    '',
  ].join('\n'));
}
const ENDS_MS = 1000;   // the four modules' end graces (sound-model stopGraceMs; the window's STOP_GRACE_MS; the Mac's 1000): the timers waited on
const enoent = () => Object.assign(new Error('spawn ENOENT'), { code: 'ENOENT', syscall: 'spawn' });
const sleep = (ms) => new Promise((r) => realSetTimeout(r, ms));   // the original timer: a wait of ours is never counted as an end's
/** Waits for a FACT: a count of looks 20 ms apart at most (no clock is read). */
async function until(fact, looks = 150) { for (let n = 0; n < looks; n++) { if (fact()) return true; await sleep(20); } return !!fact(); }

// ── WHO JUDGES WHAT. A module ends its children through each child's OWN kill() (node's handle — never process.kill), so EACH
//    CHILD's kill wrapper (world() below) is what judges the modules' ends: a kill asked of a start with no pid, of a child already
//    gone, or of a live child by its own pid. The recorder here is a belt for a DIRECT process.kill only (in the four modules: the
//    screen's fetch probe, signal 0, which no leg reaches): every call recorded, one that names no single process REFUSED ──
const KILLS = [];
let passKill = null;
function killOfThisRun(pid, sig) {
  KILLS.push({ pid, sig });
  if (!(Number.isInteger(pid) && pid > 0)) { const e = new Error(`kill ESRCH: refused by the stream-ends legs (pid ${pid} names no single process)`); e.code = 'ESRCH'; throw e; }
  return passKill.call(process, pid, sig);
}

// ── the timers an end sets: each callback wrapped to say it ran ──
const wrapTimers = (set) => function timerOfTheEnd(cb, ms, ...rest) { const t = { ms: Number(ms) || 0, ran: false }; set.push(t); return realSetTimeout.call(this, (...a) => { t.ran = true; return cb(...a); }, ms, ...rest); };
const realSetTimeout = globalThis.setTimeout;
/** The timers a SYNCHRONOUS call sets (one thread: nothing else of this run sets one while `fn` runs) → [{ ms, ran }] */
function timersOf(fn) { const set = []; globalThis.setTimeout = wrapTimers(set); try { fn(); } finally { globalThis.setTimeout = realSetTimeout; } return set; }
/** One world ALONE (§1: nothing else of this run is in flight), every timer it sets recorded → { out, set } */
async function aloneWithTimers(run) { const set = []; globalThis.setTimeout = wrapTimers(set); try { return { out: await run(), set }; } finally { globalThis.setTimeout = realSetTimeout; } }
/** Every end grace among `set` has run (the kills it asks are asked by then) → { ran, n } */
async function endsRan(set) { const mine = set.filter((t) => t.ms <= ENDS_MS); return { ran: await until(() => mine.every((t) => t.ran)), n: mine.length }; }

// ── a world: the children a module's spawn made, each with the kills asked of it ──
const LIVE = new Set();
function heldChild(rec, opts) {
  const io = Array.isArray(opts.stdio) ? opts.stdio : [0, 1, 2].map(() => opts.stdio || 'pipe');
  const pipe = (i) => (io[i] === 'pipe' ? new PassThrough() : null);
  const c = Object.assign(new EventEmitter(), { pid: undefined, exitCode: null, signalCode: null, killed: false, spawnfile: rec.file, stdin: pipe(0), stdout: pipe(1), stderr: pipe(2) });
  if (c.stdin) c.stdin.resume();   // what the module writes is taken, as a pipe takes it
  c.kill = (sig) => { rec.kills.push({ pid: c.pid, sig: sig === undefined ? 'SIGTERM' : sig }); return false; };   // RECORDED, never passed on
  return c;
}
function world(name) {
  const kids = [];
  const spawnWith = (pick) => (file, args = [], opts = {}) => {
    const how = pick(String(file), args);
    const rec = { how, file: String(file), args: [...args], kills: [], pid: undefined, child: null, exit: null, error: null };
    kids.push(rec);
    let c;
    if (how === 'held') c = heldChild(rec, opts);
    else {
      const live = how.startsWith('live:');
      c = live ? cp.spawn(process.execPath, [WAITER, how.slice(5), ...args], { stdio: opts.stdio || 'pipe', windowsHide: true }) : cp.spawn(MISSING, args, { stdio: opts.stdio || 'pipe', windowsHide: true });
      const pass = c.kill.bind(c);
      c.kill = (sig) => { rec.kills.push({ pid: c.pid, sig: sig === undefined ? 'SIGTERM' : sig, gone: rec.exit !== null }); return c.pid > 0 ? pass(sig) : false; };   // a no-pid kill RECORDED, never sent; `gone`: asked after its exit
      c.on('error', (e) => { rec.error = { code: e && e.code, exitCode: c.exitCode, pid: c.pid }; });
      c.on('exit', (code, sig) => { rec.exit = { code, sig }; LIVE.delete(c); });
      if (live) LIVE.add(c);
    }
    rec.pid = c.pid; rec.child = c;
    return c;
  };
  const noPid = () => kids.filter((k) => !(k.pid > 0));
  return { name, kids, spawnWith, noPid, askedOfNoPid: () => noPid().reduce((n, k) => n + k.kills.length, 0), live: () => kids.filter((k) => k.pid > 0),
    goneKills: (k) => (k ? k.kills.filter((x) => x.gone).length : -1) };
}
/** A live child's end: killed by its OWN pid (every kill asked names it), then gone (its exit heard). */
async function ownPidEnd(rec) {
  if (!rec) return { pass: false, rec: null };
  const gone = await until(() => rec.exit !== null);
  return { pass: rec.pid > 0 && rec.kills.length >= 1 && rec.kills.every((k) => k.pid === rec.pid) && gone, rec: { pid: rec.pid, kills: rec.kills, exit: rec.exit } };
}
const says = (w) => w.kids.map((k) => ({ how: k.how, pid: k.pid === undefined ? 'none' : k.pid, kills: k.kills, error: k.error, exit: k.exit }));

// ── ① desktop-sound: the machine's sound (the Windows road; fake: true makes it the road on any machine) ──
function soundWorld(mod, name, { helper, encoder }) {
  const w = world(name), ends = [];
  const S = mod.createSound({ platform: 'win32', fake: true, spawn: w.spawnWith((file) => (file === SOUND_HELPER ? helper : encoder)), env: {}, helper: async () => ({ ok: true, exe: SOUND_HELPER }), ffmpegPath: async () => SOUND_FF });
  return { w, ends, cap: S.capture('stream-ends', () => { }, { onEnd: (code) => ends.push(code) }) };
}
async function soundFailed(mod) { const { w, cap } = soundWorld(mod, 'sound-failed', { helper: 'missing', encoder: 'missing' }); const v = await cap.start(); return { w, v }; }
async function soundStop(mod, name) {   // the helper LIVE (it says started), the encoder a HELD start: start answers, stop ends both
  const { w, cap } = soundWorld(mod, name, { helper: 'live:sound', encoder: 'held' });
  const v = await cap.start();
  const ran = await endsRan(timersOf(() => cap.stop('off')));
  return { w, v, ran };
}

// ── ② stream-screen: a Windows desktop (its facts answered: PowerShell's line, one ffmpeg's three probes; nothing of it on disk) ──
const isFf = (file) => path.normalize(String(file)) === FF_EXE;
const FF_SAYS = { version: 'ffmpeg version 9.0.2-essentials_build-www.gyan.dev Copyright (c) 2000-2026\n', filters: ' ... ddagrab           |->V       Grab Windows Desktop images using Desktop Duplication API.\n', encoders: ' V....D h264_nvenc           h264_nvenc encoder (codec h264)\n' };
const DISPLAY = { id: '\\\\.\\DISPLAY1', x: 0, y: 0, w: 1280, h: 720, primary: true, hdr: null, white: null, adapter: null };
const gone = () => Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
function screenExec(file, args, opts, cb) {
  if (/powershell/i.test(String(file))) return cb(null, factsLine([DISPLAY]) + '\n', '');
  if (isFf(file)) return cb(null, args.includes('-version') ? FF_SAYS.version : args.includes('-filters') ? FF_SAYS.filters : FF_SAYS.encoders, '');
  return cb(gone(), '', '');
}
const screenFs = { statSync: (p) => { if (!isFf(p)) throw gone(); return { isFile: () => true, size: 1, mtimeMs: 1 }; }, readFileSync: () => { throw gone(); } };
async function screenWorld(mod, name, how) {
  const w = world(name), box = { clock: 1000 }, ends = [];
  const scr = mod.createScreen({ platform: 'win32', spawn: w.spawnWith((file) => (isFf(file) ? how : 'missing')), execFile: screenExec, env: {}, lookupEnv: { PATH: FF_DIR, LOCALAPPDATA: path.join(ROOT, 'lad'), USERPROFILE: path.join(ROOT, 'home') }, fs: screenFs, makeWorker: null, now: () => box.clock });
  return { w, box, ends, src: await scr.source({}, { maxKbps: 50000 }) };
}
const SPS = Buffer.from([0x67, 0x42, 0xc0, 0x1f, 0xda, 0x01, 0x40, 0x16, 0xe8]), PPS = Buffer.from([0x68, 0xce, 0x3c, 0x80]);
// one key picture of 300 kB: what the encoder SENT outruns the estimate below (the rate's shortfall road ⇒ an encoder restart)
const BIG_PICTURE = flvBytes([{ key: true, nalus: [SPS, PPS, Buffer.concat([Buffer.from([0x65, 0x88]), Buffer.alloc(300000, 0x11)])] }]);
async function screenFailed(mod) {
  const { w, ends, src } = await screenWorld(mod, 'screen-failed', 'missing');
  if (!src.ok) return { w, refused: src };
  src.start(() => { }, (code) => ends.push(code));
  const ended = await until(() => ends.length > 0);
  const still = await src.still();
  return { w, ends, ended, still };
}
async function screenStop(mod, name, how) {
  const { w, src } = await screenWorld(mod, name, how);
  if (!src.ok) return { w, refused: src };
  src.start(() => { }, () => { });
  const ran = await endsRan(timersOf(() => src.stop()));
  return { w, ran, mode: src.mode };
}
async function screenStill(mod, name) {   // the still's ffmpeg a HELD start: its error heard while it has no pid and no exit code
  const { w, src } = await screenWorld(mod, name, 'held');
  if (!src.ok) return { w, refused: src };
  const p = src.still();
  const k = w.kids[w.kids.length - 1];
  const ran = await endsRan(timersOf(() => k.child.emit('error', enoent())));
  return { w, ran, still: await p };
}
async function screenRestart(mod, name) {   // the stream's ffmpeg a HELD start (never in procs); a rate change restarts it: end(old)
  const { w, box, src } = await screenWorld(mod, name, 'held');
  if (!src.ok) return { w, refused: src };
  const aus = [];
  src.start((au) => aus.push(au), () => { });
  box.clock = 10000;
  w.kids[0].child.stdout.write(BIG_PICTURE);
  const fed = await until(() => aus.length >= 1);
  for (let n = 0; n < 5; n++) src.setTargetKbps(500);   // the estimate far under what was sent: held for the rule's holdMs
  box.clock = 12000;
  const set = timersOf(() => src.setTargetKbps(500));   // past holdMs: the shortfall restarts the encoder
  const restarts = src.stats().restarts;
  const ran = await endsRan([...set, ...timersOf(() => src.stop())]);
  return { w, fed, restarts, ran };
}

// ── ③ stream-window-source: one Windows window (the helper's facts answered; the helper spawned by its path) ──
const WROW = { hwnd: '657982', pid: 4242, cls: 'Notepad', title: 'stand-in window', exe: 'C:\\Windows\\notepad.exe', visible: true, min: false, cloaked: 0, tool: false, owner: '0', frame: [0, 0, 1280, 720], dpi: 96, display: '\\\\.\\DISPLAY1' };
function windowExec(file, args, opts, cb) {
  if (String(file) === WGC && args[0] === 'facts') return cb(null, JSON.stringify({ ev: 'window', ...WROW }) + '\n' + JSON.stringify({ ev: 'facts', n: 1, ms: 3 }) + '\n', '');
  return cb(gone(), '', '');
}
async function windowWorld(mod, name, how) {
  const w = world(name), ends = [];
  const S = mod.createWindowSource({ platform: 'win32', spawn: w.spawnWith((file) => (file === WGC ? how : 'missing')), execFile: windowExec, env: {}, lookupEnv: {}, helperPath: WGC,
    screenFacts: async () => ({ ok: true, ffmpeg: { path: FF_EXE, encoders: ['h264_nvenc'] }, displays: [{ id: '\\\\.\\DISPLAY1', hdr: false }] }) });
  return { w, ends, src: await S.source({ sourceId: WROW.hwnd }) };
}
async function windowFailed(mod) {
  const { w, ends, src } = await windowWorld(mod, 'window-failed', 'missing');
  if (!src.ok) return { w, refused: src };
  src.start(() => { }, (code) => ends.push(code));
  return { w, ends, ended: await until(() => ends.length > 0) };
}
async function windowStop(mod, name, how) {
  const { w, src } = await windowWorld(mod, name, how);
  if (!src.ok) return { w, refused: src };
  src.start(() => { }, () => { });
  return { w, ran: await endsRan(timersOf(() => src.stop('stopped'))) };
}

// ── ④ stream-mac: the Mac's screen helper (its facts answered by a stand-in helper object; the capture spawned by its path) ──
const MAC_SAYS = JSON.stringify({ t: 'facts', version: 'stand-in', disclaimed: true, ...MAC_FACTS, tcc: { screen: 'granted', accessibility: 'granted' } }) + '\n';
const macHelper = () => ({
  paths: { dir: path.join(ROOT, 'mac-helpers') }, version: 'stand-in',
  ensure: async () => ({ state: 'ready', bin: MAC_BIN, dir: path.join(ROOT, 'mac-helpers'), version: 'stand-in' }),
  spawnPlan: (cmd, args = []) => ({ file: MAC_BIN, args: [cmd, ...args] }),
  run: async (file, args) => (file === MAC_BIN && args[0] === 'facts' ? { err: null, stdout: MAC_SAYS, stderr: '' } : { err: gone(), stdout: '', stderr: '' }),
  sawTcc() { }, sawDoor() { }, onTcc() { }, rowAsked: () => true, installed: () => true,
});
async function macWorld(mod, name, how, lockRule = SP.LOCK_RULE) {
  const w = world(name), ends = [];
  const M = mod.createMacScreen({ spawn: w.spawnWith((file) => (file === MAC_BIN ? how : 'missing')), execFile: () => { throw new Error('no execFile in this leg'); }, env: {}, helper: macHelper(), lockRule });
  return { w, ends, src: await M.source({ sourceKind: 'screen' }) };
}
async function macFailed(mod) {
  const { w, ends, src } = await macWorld(mod, 'mac-failed', 'missing');
  if (!src.ok) return { w, refused: src };
  src.start(() => { }, (code) => ends.push(code));
  return { w, ends, ended: await until(() => ends.length > 0) };
}
async function macStop(mod, name, how) {   // stop() in the start's own tick (an OS's failed start: before node's 'error')
  const { w, src } = await macWorld(mod, name, how);
  if (!src.ok) return { w, refused: src };
  src.start(() => { }, () => { });
  return { w, ran: await endsRan(timersOf(() => src.stop())) };
}
async function macFinish(mod, name) {   // a HELD start's output is no FLV: finish('encoder_failed') runs while it has no pid (a real failed
  // start writes nothing: this drives the guard, it is no scene a machine reaches)
  const { w, ends, src } = await macWorld(mod, name, 'held');
  if (!src.ok) return { w, refused: src };
  src.start(() => { }, (code) => ends.push(code));
  const ran = await endsRan(timersOf(() => w.kids[0].child.stdout.emit('data', Buffer.from('this is not an FLV stream at all'))));
  return { w, ends, ran };
}
async function macBound(mod, name) {   // a HELD start says nothing: the start's bound fires (the bound made short for the leg)
  const { w, ends, src } = await macWorld(mod, name, 'held', { ...SP.LOCK_RULE, startMs: 50 });
  if (!src.ok) return { w, refused: src };
  const set = timersOf(() => src.start(() => { }, (code) => ends.push(code)));
  return { w, ran: await endsRan(set), bound: set.some((t) => t.ms === 50) };
}
async function macRelaunch(mod, name) {   // the sound asked live and refused: the capture again with --audio, the HELD old one quit
  const { w, src } = await macWorld(mod, name, 'held');
  if (!src.ok) return { w, refused: src };
  src.start(() => { }, () => { });
  src.audio(() => { }, { onEnd: () => { } }).start();
  const said = JSON.stringify({ t: 'audio', on: false, error: 'the live switch was refused' }) + '\n';
  const ran = await endsRan(timersOf(() => { w.kids[0].child.stderr.emit('data', said); src.stop(); }));
  return { w, ran, relaunched: w.kids.length === 2 && w.kids[1].args.includes('--audio') };
}

async function macSignalEnds(mod, name) {   // a LIVE helper that a quit ends BY A SIGNAL: the relaunch's and stop's late timers find it gone
  const { w, src } = await macWorld(mod, name, 'live:mac-signal');   // with no exit code (POSIX: its signal's code; Windows: an exit code)
  if (!src.ok) return { w, refused: src };
  src.start(() => { }, () => { });
  src.audio(() => { }, { onEnd: () => { } }).start();   // «audio on» refused live ⇒ the capture again with --audio, the old helper told quit
  const relaunched = await until(() => w.kids.length === 2 && w.kids[1].args.includes('--audio'));
  const oldGone = await until(() => w.kids[0].exit !== null);
  const set = timersOf(() => src.stop());   // the new helper told quit; this grace is set after the relaunch's (both 1000 ms: they run in that order)
  const newGone = await until(() => !!w.kids[1] && w.kids[1].exit !== null);
  return { w, relaunched, oldGone, newGone, ran: await endsRan(set) };
}

/** Runs every leg; `ok` = the caller's checker (scripts/lib/check.mjs), `root` = a folder of the caller's own (the waiter and the
 *  stand-ins live there), `reds` = { anchored, load } to judge the reds (a copy of a module with its guard cut), or null. → { reds } */
export async function runStreamEnds({ ok, root, reds = null }) {
  placeIn(root);
  passKill = process.kill; process.kill = killOfThisRun;
  try {
    console.log(`§0 THE OS's OWN FAILED START, read on this machine (${process.platform}; law 8: the premise the held start stands for)`);
    const BY = cp.spawn(process.execPath, [WAITER, 'hold'], { stdio: 'ignore', windowsHide: true });   // THE BYSTANDER: handed to no module
    LIVE.add(BY); BY.on('exit', () => LIVE.delete(BY));
    {
      const c = cp.spawn(MISSING, [], { stdio: 'pipe', windowsHide: true });
      const born = { pid: c.pid, exitCode: c.exitCode, pipes: [c.stdin, c.stdout, c.stderr].map((x) => !!x) };
      const heard = await new Promise((r) => c.once('error', (e) => r({ code: e && e.code, pid: c.pid, exitCode: c.exitCode })));
      ok(born.pid === undefined && born.exitCode === null && heard.pid === undefined && Number.isInteger(heard.exitCode) && heard.exitCode < 0,
        `a program that is not there: no pid and no exit code at its spawn (pipes ${born.pipes.join('/')}), then node's 'error' (${heard.code}) with exit code ${heard.exitCode}: THE HELD START is that first moment`, { born, heard });
    }

    console.log('§1 EACH MODULE ON THE OS\'s OWN FAILED START (one world at a time, every timer it sets waited on): it ends with no kill asked');
    for (const [what, fn, mod] of [['① desktop-sound (helper and encoder both fail)', soundFailed, REAL.sound], ['② stream-screen (the stream, then a still)', screenFailed, REAL.screen],
      ['③ stream-window-source (the window helper fails)', windowFailed, REAL.window], ['④ stream-mac (the screen helper fails)', macFailed, REAL.mac]]) {
      const { out, set } = await aloneWithTimers(() => fn(mod));
      const ran = await endsRan(set);
      const said = !!(fn === soundFailed ? !out.v.ok && /helper_missing|encoder_failed/.test(out.v.code) : fn === screenFailed ? out.ended && out.ends[0] === 'capture_failed' && out.still && out.still.code === 'still_failed' : out.ended && /helper_missing|capture_failed/.test(String(out.ends && out.ends[0])));
      const errs = out.w.noPid().every((k) => k.error && Number.isInteger(k.error.exitCode) && k.error.exitCode < 0);
      ok(!out.refused && said && errs && out.w.noPid().length >= 1 && ran.ran && out.w.askedOfNoPid() === 0,
        `${what}: ended by its own name (${fn === soundFailed ? out.v && out.v.code : JSON.stringify(out.ends)}), ${out.w.noPid().length} start(s) with no pid, each told by the OS (a negative exit code), ${ran.n} end timer(s) run — NO kill asked`, { refused: out.refused, kids: says(out.w) });
    }

    console.log('§2 THE HELD START, THE LIVE CHILD, AND EVERY GUARD CUT IN A COPY (side by side; each end set off by one call)');
    const CUT = {   // [the guard as the product has it, the copy without it]
      sound: ['if (!c || !(c.pid > 0)) continue;', 'if (!c) continue;'],
      still: ['if (c && c.exitCode == null && c.pid > 0) { try { c.kill(); }', 'if (c && c.exitCode == null) { try { c.kill(); }'],
      end: ['const end = (c) => { if (c && c.exitCode == null && !c.killed && c.pid > 0)', 'const end = (c) => { if (c && c.exitCode == null && !c.killed)'],
      procs: ['if (!Number.isInteger(c.pid)) return c;', '/* RED: a start with no pid joins procs */'],
      window: ['const kill = (c) => { if (c && c.exitCode == null && !c.killed && c.pid > 0)', 'const kill = (c) => { if (c && c.exitCode == null && !c.killed)'],
      macFinish: ['if (child && child.exitCode == null && child.pid > 0)', 'if (child && child.exitCode == null)'],
      macStop: ['if (c) setTimeout(() => { if (c.exitCode == null && c.signalCode == null && c.pid > 0)', 'if (c) setTimeout(() => { if (c.exitCode == null)'],
      macStopSignal: ['if (c) setTimeout(() => { if (c.exitCode == null && c.signalCode == null && c.pid > 0)', 'if (c) setTimeout(() => { if (c.exitCode == null && c.pid > 0)'],
      macBound: ['if (c.signalCode == null && c.pid > 0) { try { c.kill(); } catch { /* its exit says it */ } } }, lockRule.startMs);', '{ try { c.kill(); } catch { /* its exit says it */ } } }, lockRule.startMs);'],
      macRelaunch: ['if (old.exitCode == null && old.signalCode == null && old.pid > 0)', 'if (old.exitCode == null)'],
      macRelaunchSignal: ['if (old.exitCode == null && old.signalCode == null && old.pid > 0)', 'if (old.exitCode == null && old.pid > 0)'],
    };
    const cut = (mod, ...keys) => reds.load(REL[mod], keys.reduce((s, k) => reds.anchored(s, CUT[k][0], CUT[k][1], `${REL[mod]} ${k}`), SRC[mod]), keys.join('-'));
    const [[sH, xS, xR, xH, xL, wH, wL, mO, mF, mS, mB, mA, mL, mG], R] = await Promise.all([Promise.all([
      soundStop(REAL.sound, 'sound-held'), screenStill(REAL.screen, 'still-held'), screenRestart(REAL.screen, 'restart-held'),
      screenStop(REAL.screen, 'screen-held', 'held'), screenStop(REAL.screen, 'screen-live', 'live:hold'),
      windowStop(REAL.window, 'window-held', 'held'), windowStop(REAL.window, 'window-live', 'live:hold'),
      macStop(REAL.mac, 'mac-failed-stop', 'missing'), macFinish(REAL.mac, 'mac-finish-held'), macStop(REAL.mac, 'mac-stop-held', 'held'),
      macBound(REAL.mac, 'mac-bound-held'), macRelaunch(REAL.mac, 'mac-relaunch-held'), macStop(REAL.mac, 'mac-live', 'live:mac'),
      macSignalEnds(REAL.mac, 'mac-signal-ends'),
    ]), reds ? Promise.all([
      soundStop(cut('sound', 'sound'), 'sound-red'), screenStill(cut('screen', 'still'), 'still-red'), screenRestart(cut('screen', 'end'), 'restart-red'),
      screenStop(cut('screen', 'procs', 'end'), 'screen-belts-red', 'held'), windowStop(cut('window', 'window'), 'window-red', 'held'),
      macFinish(cut('mac', 'macFinish'), 'mac-finish-red'), macStop(cut('mac', 'macStop'), 'mac-stop-red', 'held'),
      macBound(cut('mac', 'macBound'), 'mac-bound-red'), macRelaunch(cut('mac', 'macRelaunch'), 'mac-relaunch-red'),
      macSignalEnds(cut('mac', 'macStopSignal'), 'mac-stop-signal-red'), macSignalEnds(cut('mac', 'macRelaunchSignal'), 'mac-relaunch-signal-red'),
    ]) : null]);
    const [sR, xSR, xRR, xHR, wR, mFR, mSR, mBR, mAR, mGS, mGR] = R || [];
    const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read in the window (${witness}; 主开发 r5135 law 1)`); return true; };
    const asked = (x) => (!x || x.refused ? -1 : x.w.askedOfNoPid());
    const heldOf = (x) => (!x || x.refused ? 0 : x.w.noPid().filter((k) => k.how === 'held').length);
    {
      // ① desktop-sound endRun
      const hc = sH.w.kids.find((k) => k.how === 'live:sound'), live = await ownPidEnd(hc);
      ok(!!(sH.v && sH.v.ok) && heldOf(sH) === 1 && sH.ran.ran && asked(sH) === 0 && live.pass, `① desktop-sound stop: the helper said started (start answered ${sH.v && sH.v.ok}), the encoder a held start: the grace run (${sH.ran.n} timer) — NO kill asked of the held encoder; the helper killed by its own pid and gone`, { kids: says(sH.w), live: live.rec });
      // ② stream-screen
      ok(!xS.refused && heldOf(xS) === 1 && !!xS.still && xS.still.code === 'still_failed' && asked(xS) === 0, `② stream-screen still: its ffmpeg a held start, its error heard ⇒ the still ends still_failed — NO kill asked`, { still: xS.still && xS.still.code, kids: says(xS.w) });
      ok(!xR.refused && xR.fed && xR.restarts === 1 && heldOf(xR) === 2 && asked(xR) === 0, `② stream-screen restart: the held stream ffmpeg sent a picture (${xR.fed}), the rate's shortfall restarted it (restarts ${xR.restarts}, ${heldOf(xR)} held starts) — end(old) asked NO kill`, { refused: xR.refused, kids: says(xR.w) });
      ok(!xH.refused && heldOf(xH) === 1 && asked(xH) === 0, `② stream-screen stop (${xH.mode} road): a start with no pid is no child of the stream's (never in procs) — stop asked NO kill`, { refused: xH.refused, kids: says(xH.w) });
      const xl = await ownPidEnd(xL.w && xL.w.kids[0]);
      ok(!xL.refused && xl.pass, '② stream-screen stop with a LIVE ffmpeg: killed by its own pid, and gone', { refused: xL.refused, live: xl.rec });
      // ③ stream-window-source kill
      ok(!wH.refused && heldOf(wH) === 1 && wH.ran.ran && wH.ran.n >= 1 && asked(wH) === 0, `③ stream-window-source stop: the helper a held start, stop's grace run (${wH.ran && wH.ran.n} timer) — NO kill asked`, { refused: wH.refused, kids: says(wH.w) });
      const wl = await ownPidEnd(wL.w && wL.w.kids[0]);
      ok(!wL.refused && wL.ran.ran && wl.pass, '③ stream-window-source stop with a LIVE helper (it ignores its stdin\'s end): stop\'s grace killed it by its own pid, and gone', { refused: wL.refused, live: wl.rec });
      // ④ stream-mac
      const mo = mO.w && mO.w.kids[0];
      ok(!mO.refused && !!mo && !(mo.pid > 0) && !!mo.error && mo.error.exitCode < 0 && mO.ran.ran && asked(mO) === 0, `④ stream-mac stop in the tick of an OS's failed start: its quit grace ran after node's error (exit code ${mo && mo.error && mo.error.exitCode}) — NO kill asked`, { refused: mO.refused, kids: mO.w && says(mO.w) });
      ok(!mF.refused && heldOf(mF) === 1 && mF.ends[0] === 'encoder_failed' && asked(mF) === 0, '④ stream-mac finish: the held helper\'s output is no FLV ⇒ ended encoder_failed — NO kill asked', { ends: mF.ends, kids: says(mF.w) });
      ok(!mS.refused && heldOf(mS) === 1 && mS.ran.ran && mS.ran.n === 1 && asked(mS) === 0, '④ stream-mac stop: the held helper told quit, its grace run — NO kill asked (B-27e8\'s cure: `c.pid > 0`)', { kids: says(mS.w) });
      ok(!mB.refused && heldOf(mB) === 1 && mB.bound && mB.ran.ran && asked(mB) === 0, '④ stream-mac start bound: the held helper said nothing, the bound fired — NO kill asked (B-27e8\'s cure)', { kids: says(mB.w) });
      ok(!mA.refused && mA.relaunched && heldOf(mA) === 2 && mA.ran.ran && asked(mA) === 0, `④ stream-mac sound relaunch: refused live ⇒ the capture again with --audio (${mA.relaunched}), the old held helper's quit grace and stop's grace run — NO kill asked (B-27e8's cure)`, { kids: says(mA.w) });
      const ml = await ownPidEnd(mL.w && mL.w.kids[0]);
      ok(!mL.refused && mL.ran.ran && ml.pass, '④ stream-mac stop with a LIVE helper (it ignores quit): the grace killed it by its own pid, and gone', { refused: mL.refused, live: ml.rec });
      const sigOf = (k) => (k && k.exit ? (k.exit.sig ? `signal ${k.exit.sig}` : `exit code ${k.exit.code}`) : 'not gone');
      ok(!mG.refused && mG.relaunched && mG.oldGone && mG.newGone && mG.ran.ran && mG.w.goneKills(mG.w.kids[0]) === 0 && mG.w.goneKills(mG.w.kids[1]) === 0,
        `④ stream-mac's late timers on a LIVE helper that a quit ends by a signal: the relaunch's old one (${sigOf(mG.w.kids[0])}) and stop's (${sigOf(mG.w.kids[1])}) were gone when their timers ran — NO kill asked of a child already gone (a signal leaves no exit code: the guard asks the signal's)`, { refused: mG.refused, kids: mG.w && says(mG.w) });
    }
    if (R) {
      const sw = !!(sR.v && sR.v.ok) && heldOf(sR) === 1 && sR.ran.ran;
      redIf(sw, `start answered ${sR.v && sR.v.ok}, held ${heldOf(sR)}, graces run ${sR.ran.ran}`, asked(sR) >= 1, `RED (desktop-sound endRun without \`c.pid > 0\`, in a copy): a kill asked of the held encoder (${asked(sR)})`, says(sR.w));
      redIf(!xSR.refused && heldOf(xSR) === 1 && !!xSR.still && xSR.still.code === 'still_failed', `still ${xSR.still && xSR.still.code}`, asked(xSR) >= 1, `RED (the still's finish without \`c.pid > 0\`, in a copy): a kill asked of the held ffmpeg (${asked(xSR)})`, says(xSR.w));
      redIf(!xRR.refused && xRR.fed && xRR.restarts === 1 && heldOf(xRR) === 2, `fed ${xRR.fed}, restarts ${xRR.restarts}`, asked(xRR) >= 1, `RED (end() without \`c.pid > 0\`, in a copy): the restart asked a kill of the held old ffmpeg (${asked(xRR)})`, says(xRR.w));
      redIf(!xHR.refused && heldOf(xHR) === 1, `held ${heldOf(xHR)}`, asked(xHR) >= 1, `RED (both belts cut in a copy: the no-pid start joins procs AND end() asks no pid): stop asked a kill of it (${asked(xHR)})`, says(xHR.w));
      redIf(!wR.refused && heldOf(wR) === 1 && wR.ran.ran && wR.ran.n >= 1, `held ${heldOf(wR)}, grace run ${wR.ran && wR.ran.ran}`, asked(wR) >= 1, `RED (the window's kill without \`c.pid > 0\`, in a copy): stop's grace asked a kill of the held helper (${asked(wR)})`, says(wR.w));
      redIf(!mFR.refused && heldOf(mFR) === 1 && mFR.ends[0] === 'encoder_failed', `ends ${JSON.stringify(mFR.ends)}`, asked(mFR) >= 1, `RED (finish without \`child.pid > 0\`, in a copy): a kill asked of the held helper (${asked(mFR)})`, says(mFR.w));
      redIf(!mSR.refused && heldOf(mSR) === 1 && mSR.ran.ran && mSR.ran.n === 1, `grace run ${mSR.ran && mSR.ran.ran}`, asked(mSR) >= 1, `RED (stop as the release has it: no pid guard, in a copy): the grace asked a kill of the held helper (${asked(mSR)})`, says(mSR.w));
      redIf(!mBR.refused && heldOf(mBR) === 1 && mBR.bound && mBR.ran.ran, `bound set ${mBR.bound}, run ${mBR.ran && mBR.ran.ran}`, asked(mBR) >= 1, `RED (the bound as the release has it, in a copy): a kill asked of the held helper (${asked(mBR)})`, says(mBR.w));
      redIf(!mAR.refused && mAR.relaunched && heldOf(mAR) === 2 && mAR.ran.ran, `relaunched ${mAR.relaunched}`, asked(mAR) >= 1, `RED (the relaunch as the release has it, in a copy): a kill asked of the old held helper (${asked(mAR)})`, says(mAR.w));
      const bySignal = (x, i) => !x.refused && !!x.w.kids[i] && !!x.w.kids[i].exit && !!x.w.kids[i].exit.sig && x.ran.ran;
      redIf(bySignal(mGS, 1), `stop's helper ended by a signal: ${bySignal(mGS, 1)}`, mGS.w.goneKills(mGS.w.kids[1]) >= 1, `RED (stop's guard without \`c.signalCode == null\`, in a copy): its grace asked a kill of the helper a signal had ended (${mGS.w.goneKills(mGS.w.kids[1])})`, says(mGS.w));
      redIf(bySignal(mGR, 0), `the old helper ended by a signal: ${bySignal(mGR, 0)}`, mGR.w.goneKills(mGR.w.kids[0]) >= 1, `RED (the relaunch's guard without \`old.signalCode == null\`, in a copy): its timer asked a kill of the old helper a signal had ended (${mGR.w.goneKills(mGR.w.kids[0])})`, says(mGR.w));
    } else console.log('  ⊘ SKIP: the eleven REDS (a copy of a module with one guard cut, judged on the held start or the gone helper) — NOT RUN by this caller: it hands no copies (scripts/mutant-copy.mjs takes scripts/scratch.mjs, whose re-home takes a POSIX home only); the fast tier runs all eleven');

    console.log('§3 NOTHING ELSE WAS SIGNALLED');
    ok(BY.exitCode === null && BY.signalCode === null, `the bystander (pid ${BY.pid}, a child of this run handed to no module) outlived every end above`, { exitCode: BY.exitCode, signal: BY.signalCode });
    ok(KILLS.every((k) => Number.isInteger(k.pid) && k.pid > 0), `no process.kill named 0, a negative pid or no number (${KILLS.length} asked in all)`, KILLS);
    return { reds: !!R };
  } finally {
    for (const c of [...LIVE]) { try { c.kill(); } catch { /* gone */ } }
    process.kill = passKill;
  }
}
