#!/usr/bin/env node
// THE OLD ROAD JUDGES A TIME-OUT ONE TURN LATER; A CHECK THAT TIMED OUT IS NOT A FACT (主开发 r6233, lane nl-mounts). The place:
// src/server/child-starter.js's OLD ROAD (runDirect — the hub's shared fallback after two faults of the starter: probes, sign-in
// checks, tools) and the flag check that reads it (src/mounts.js _rcloneFlagsReady). Found by test-mount-probe-starts' one red
// (run f2e7fee3d-20261129231356-both): the check answered with an EMPTY help text.
//  ① PLACED AT WILL: this process's own loop held (Atomics.wait — no signal, no load) right after two spawns of the old road, past
//     their bound, while both children run and end: each is read by its own close — RED (the release's road): «timed out»
//  ② a SESSION child that ends in that window is read by its exit — RED: «timed out»
//  ③ a child that REALLY hangs is still timed out and ended exactly as before: SIGKILL, the one child, its pid gone; ③b one that
//     EXITED while a grandchild holds its pipes (no close comes) still answers «timed out», a grace later — never no answer
//  ④ the flag check in that window keeps the flags — RED (the release's road and its keep): the EMPTY text kept for the process
//  ⑤ a flag check whose runs TIMED OUT keeps nothing for the process; the next acts ask again, one ask in flight — RED (the
//     release's keep): the empty text kept for good, never asked again; ⑤b bounded by a COUNT (said once): the third in a row
//     keeps what was answered — RED (no count): asked again for good; ⑤c the half that answered is kept, as the release kept it
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';   // B-0d3e: every red control's edit through the one door that fails by name

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'old-road-turn-'));
const CP = require('child_process');
const CS = require(path.join(REPO, 'src/server/child-starter.js'));
const MM = require(path.join(REPO, 'src/mounts.js'));
const MC = mutantCopies('old-road-turn', REPO);
const csrc = fs.readFileSync(path.join(REPO, 'src/server/child-starter.js'), 'utf8');
const msrc = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');

// the stand-in rclone (its MODE file: «slow» hangs) — every ask logged
const SLOW = path.join(T, 'slow'), SLOWHELP = path.join(T, 'slowhelp'), LOG = path.join(T, 'marks');
const bin = path.join(T, 'bin'); fs.mkdirSync(bin, { recursive: true });
const RCLONE = path.join(bin, 'rclone');
fs.writeFileSync(RCLONE, `#!/bin/sh
case "$1" in
  quick) echo x; exit 0 ;;
  hang) exec sleep 5 ;;
  orphan) ( sleep 1; echo end >> '${LOG}.held' ) & exit 0 ;;
esac
[ -e '${SLOW}' ] && exec sleep 5
[ -e '${SLOWHELP}' ] && [ "$1" = help ] && exec sleep 5
case "$1" in
  help|mount) echo '--use-accept-encoding-gzip --rc-addr' ;;
esac
exit 0
`, { mode: 0o755 });
const mode = (m) => { fs.rmSync(SLOW, { force: true }); fs.rmSync(SLOWHELP, { force: true }); if (m === 'slow') fs.writeFileSync(SLOW, ''); if (m === 'slowhelp') fs.writeFileSync(SLOWHELP, ''); };
// a starter that never answers: two faults put a starter on its OLD ROAD (the release's fallback, «the timer sites start their
// programs from the hub's process again»)
const SILENT = path.join(T, 'silent-starter.js');
fs.writeFileSync(SILENT, "process.stdin.resume(); process.stdin.on('end', () => process.exit(0)); process.stdin.on('close', () => process.exit(0));\n");
const makeOldRoad = async (CSx) => {
  const Q = CSx.createChildStarter({ script: SILENT, guardMs: 30, log: { warn() { } } });
  for (let i = 0; i < 2; i++) await Q.run('true', [], { timeoutMs: 10 });
  return Q;
};
const roads = new Map();   // ONE starter on its old road per module (the cure's, the release's copy): every leg reuses it (its closePipe is a no-op there)
const oldRoad = async (CSx) => { if (!roads.has(CSx)) roads.set(CSx, await makeOldRoad(CSx)); return roads.get(CSx); };

// THE WINDOW, placed at will: after the n-th spawn of this process, ONE hold of its own loop (Atomics.wait — no signal sent, no
// load made) once the spawning code has set its timers (a microtask runs after it), past the 200 ms bound
const HOLD = new Int32Array(new SharedArrayBuffer(4)), HOLD_MS = 450;   // the two `echo` children end well inside it, the 200 ms bound well behind it
let armed = 0, seen = 0, heldMs = 0, helpSpawns = 0;
const realSpawn = CP.ChildProcess.prototype.spawn;
CP.ChildProcess.prototype.spawn = function (...a) {
  const r = realSpawn.apply(this, a);
  const argv = (a[0] && Array.isArray(a[0].args)) ? a[0].args : [];
  if (argv.includes('help') || argv.includes('--help')) helpSpawns++;
  if (armed && ++seen === armed) { armed = 0; queueMicrotask(() => { const t0 = Date.now(); Atomics.wait(HOLD, 0, 0, HOLD_MS); heldMs = Date.now() - t0; }); }
  return r;
};
const holdAfter = (n) => { seen = 0; heldMs = 0; armed = n; };

// THE RELEASE's lines, planted back (each in a copy; a copy's own requires are the real modules')
const TURN_NEW = "      t = o.timeoutMs > 0 ? setTimeout(() => setImmediate(() => { if (done || (o.session && t === null)) return; const end = () => { if (done) return; timedOut = true; if (termFirst) {";
const TURN_OLD = "      t = o.timeoutMs > 0 ? setTimeout(() => { timedOut = true; if (termFirst) {";   // stale-pins: kept — the release's line, planted back as the red
const TAIL_NEW = "pid: c.pid || 0 }); } }; if (c.exitCode !== null || c.signalCode !== null) { setTimeout(end, EXITED_GRACE_MS); return; } end(); }), o.timeoutMs) : null;";
const TAIL_OLD = "pid: c.pid || 0 }); } }, o.timeoutMs) : null;";   // stale-pins: kept — the release's line, planted back as the red
const KEEP_NEW = "          if (rs.some((r) => r.timedOut)) { this._rcloneFlagsTimeouts = (this._rcloneFlagsTimeouts || 0) + 1; if (this._rcloneFlagsTimeouts >= 3 && this._rcloneFlagsHelp === undefined) { this._rcloneFlagsHelp = rs.map((r) => (r.code === 0 && !r.timedOut ? String(r.stdout || '') : '')).join(''); console.warn('[mounts] rclone\\'s help text timed out three times in a row — what it did answer is kept for this process, the version-gated flags it did not answer stay off until rclone is installed again or the hub restarts'); } return true; }\n          this._rcloneFlagsTimeouts = 0;\n";
const RCS = MC.load('src/server/child-starter.js', anchored(anchored(csrc, TURN_NEW, TURN_OLD, 'red-turn-head'), TAIL_NEW, TAIL_OLD, 'red-turn-tail'), 'red-turn');   // stale-pins: kept — the release's old road
const RMM = MC.load('src/mounts.js', anchored(msrc, KEEP_NEW, '', 'red-keep'), 'red-keep');   // the release's keep (a timed-out run read as '')

console.log('① two children end while this process\'s loop is held past their bound (the old road)');
const two = async (CSx) => {
  const Q = await oldRoad(CSx);
  try {
    holdAfter(2);
    const rs = await Promise.all([1, 2].map(() => Q.run(RCLONE, ['quick'], { timeoutMs: 200, capture: true })));
    return { direct: Q.stats().direct, heldMs, rs: rs.map((r) => ({ t: r.timedOut, code: r.code, out: String(r.stdout || '').trim() })) };
  } finally { armed = 0; Q.closePipe(); }
};
const p1 = await two(CS), p1r = await two(RCS);
ok(p1.direct === true && p1.heldMs >= 400 && p1.rs.length === 2 && p1.rs.every((r) => r.t === false && r.code === 0 && r.out === 'x')
  && p1r.direct === true && p1r.heldMs >= 400 && p1r.rs.every((r) => r.t === true && r.code === null),
  `① PLACED: the old road's two children end while this loop is held ${p1.heldMs} ms past their 200 ms bound — each read by its own close (code 0, its answer) — RED (the release's road): both read «timed out»`, JSON.stringify({ p1, p1r }));

console.log('② a session child that ends in that window');
const sess = async (CSx) => {
  const Q = await oldRoad(CSx);
  try { holdAfter(1); const r = await Q.run(RCLONE, ['quick'], { timeoutMs: 200, capture: true, session: { cwd: T } }); return { heldMs, t: r.timedOut, code: r.code, out: String(r.stdout || '').trim() }; }
  finally { armed = 0; Q.closePipe(); }
};
const p2 = await sess(CS), p2r = await sess(RCS);
ok(p2.heldMs >= 400 && p2.t === false && p2.code === 0 && p2r.heldMs >= 400 && p2r.t === true,
  `② PLACED: a session child that ends in that window is read by its exit (code ${p2.code}) — RED (the release's road): «timed out»`, JSON.stringify({ p2, p2r }));

console.log('③ a child that really hangs');
const Qh = await oldRoad(CS);
let hang = null;
hang = await Qh.run(RCLONE, ['hang'], { timeoutMs: 200, capture: true });
let gone = 'alive';
for (let i = 0; i < 200 && gone === 'alive'; i++) { try { process.kill(hang.pid, 0); await sleep(10); } catch (e) { gone = e.code; } }   // a fact: its pid is gone (bounded by count)
Qh.closePipe();
ok(!!hang && hang.timedOut === true && hang.signal === 'SIGKILL' && hang.code === null && hang.pid > 0 && gone === 'ESRCH',
  `③ a child that really hangs is still timed out and ended on the old road, as before: ${hang && hang.signal} to the one child, its pid gone (${gone})`, JSON.stringify(hang && { t: hang.timedOut, s: hang.signal, code: hang.code }));


console.log('③b a child that exited while a grandchild still holds its pipes');
const Qo = await oldRoad(CS);
const orph = await Qo.run(RCLONE, ['orphan'], { timeoutMs: 200, capture: true }), stillHeld = !fs.existsSync(LOG + '.held');   // a fact: the grandchild had not ended at the answer
Qo.closePipe();
for (let i = 0; i < 200 && !fs.existsSync(LOG + '.held'); i++) await sleep(10);   // its grandchild ends (nothing of it left behind)
ok(orph.timedOut === true && orph.code === null && stillHeld,
  `③b a child that exited while a grandchild holds its pipes (its close never comes) still ANSWERS «timed out», as before, a grace after its bound — never no answer (answered while the grandchild still held them: ${stillHeld})`, JSON.stringify({ t: orph.timedOut, code: orph.code, stillHeld }));
console.log('④ the flag check in that window');
const mmOf = (M) => { const m = Object.create(M.MountManager.prototype); m.rcloneBin = () => RCLONE; return m; };
const quietWarn = async (fn) => { const w0 = console.warn; console.warn = () => { }; try { return await fn(); } finally { console.warn = w0; } };
const flags = async (CSx, Mx) => {
  const Q = await oldRoad(CSx); CS.setChildStarter(Q);
  try { const mm = mmOf(Mx); holdAfter(2); const u = await mm._rcloneFlagsReady(200); return { heldMs, u, kept: mm._rcloneFlagsHelp, gz: await quietWarn(() => mm._rcloneSupportsAcceptEncodingFlag()) }; }
  finally { armed = 0; Q.closePipe(); }
};
const p4 = await flags(CS, MM), p4r = await flags(RCS, RMM);
ok(p4.heldMs >= 400 && p4.u === true && String(p4.kept || '').includes('use-accept-encoding-gzip') && p4.gz === true
  && p4r.heldMs >= 400 && p4r.kept === '' && p4r.gz === false,
  `④ PLACED: the flag check's two runs end in that window — each read by its close, the flags KEPT (gzip ${p4.gz}) — RED (the release's road and its keep): read «timed out», the EMPTY text kept for the process (${JSON.stringify(p4r.kept)}), the version-gated flag off`, JSON.stringify({ p4: { ...p4, kept: String(p4.kept || '').length }, p4r }));

console.log('⑤ a flag check whose runs TIMED OUT');
const keep = async (Mx) => {
  const Q = await oldRoad(CS); CS.setChildStarter(Q);
  try {
    const mm = mmOf(Mx), a0 = helpSpawns;
    mode('slow'); let u1; try { u1 = await mm._rcloneFlagsReady(100); } finally { mode('ok'); }
    const after = { kept: mm._rcloneFlagsHelp, gz: await quietWarn(() => mm._rcloneSupportsAcceptEncodingFlag()), ae: mm._rcloneAEFlag };
    const a1 = helpSpawns;
    const [x, y] = await Promise.all([mm._rcloneFlagsReady(2000), mm._rcloneFlagsReady(2000)]);   // the next two acts at once
    return { u1, after, first: a1 - a0, again: helpSpawns - a1, x, y, flags: String(mm._rcloneFlagsHelp || '').includes('use-accept-encoding-gzip') };
  } finally { Q.closePipe(); }
};
const p5 = await keep(MM), p5r = await keep(RMM);
ok(p5.u1 === true && p5.after.kept === undefined && p5.after.gz === false && p5.after.ae === undefined && p5.first === 2 && p5.again === 2 && p5.x === true && p5.y === true && p5.flags
  && p5r.after.kept === '' && p5r.again === 0 && !p5r.flags,
  `⑤ a flag check whose runs TIMED OUT keeps nothing for the process (the flags off for that act only, no «false» kept); the next two acts at once ask ONCE (${p5.again} runs) and keep the flags — RED (the release's keep): the empty text kept for good, never asked again (${p5r.again} runs)`, JSON.stringify({ p5, p5r }));


console.log('⑤b three time-outs in a row: the count bound');
const COUNT_NEW = "          if (rs.some((r) => r.timedOut)) { this._rcloneFlagsTimeouts = (this._rcloneFlagsTimeouts || 0) + 1; if (this._rcloneFlagsTimeouts >= 3 && this._rcloneFlagsHelp === undefined) {";
const RMMn = MC.load('src/mounts.js', anchored(msrc, COUNT_NEW, "          if (rs.some((r) => r.timedOut)) { this._rcloneFlagsTimeouts = 0; if (false) {", 'red-no-count'), 'red-no-count');   // no count: a time-out never keeps
const bound = async (Mx, how = 'slow') => {
  const Q = await oldRoad(CS); CS.setChildStarter(Q);
  const said = []; const w0 = console.warn; console.warn = (l) => { said.push(String(l)); };
  try {
    const mm = mmOf(Mx); mode(how);
    const kept = [];
    try { for (let i = 0; i < 3; i++) { await mm._rcloneFlagsReady(100); kept.push(mm._rcloneFlagsHelp === undefined ? 'nothing' : mm._rcloneFlagsHelp === '' ? 'empty' : 'text'); } } finally { mode('ok'); }
    const a = helpSpawns; await mm._rcloneFlagsReady(2000);
    return { kept, fourth: helpSpawns - a, flags: String(mm._rcloneFlagsHelp || '').includes('use-accept-encoding-gzip'), said: said.filter((l) => /timed out three times in a row/.test(l)).length };
  } finally { console.warn = w0; Q.closePipe(); }
};
const p5b = await bound(MM), p5br = await bound(RMMn);
ok(JSON.stringify(p5b.kept) === JSON.stringify(['nothing', 'nothing', 'empty']) && p5b.fourth === 0 && p5b.said === 1 && p5br.fourth === 2,
  `⑤b the asking again is bounded by a COUNT, never a timer: two time-outs keep nothing, the THIRD in a row keeps what was answered (here nothing: both halves hung) for the process, SAID once in the log, and a fourth act asks nothing (${p5b.fourth} runs) — RED (no count): asked again for good (${p5br.fourth} runs)`, JSON.stringify({ p5b, p5br }));
const p5c = await bound(MM, 'slowhelp');
ok(JSON.stringify(p5c.kept) === JSON.stringify(['nothing', 'nothing', 'text']) && p5c.flags && p5c.said === 1,
  `⑤c at the bound the half that DID answer is kept, as the release kept it (only «help flags» hung: «mount --help»'s flags kept, ${p5c.flags})`, JSON.stringify(p5c));
CP.ChildProcess.prototype.spawn = realSpawn;
try { fs.rmSync(T, { recursive: true, force: true }); } catch { }
report();
