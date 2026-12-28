// NO TIMER, SWEEP OR BELT STARTS A PROGRAM FROM THE HUB'S MAIN PROCESS (B-91aa, lane bl-loop-a): every child the hub
// starts is a fork of a 4.5–5 GB process whose main thread waits until the child execs. The three timer sites — the mount
// liveness probe (src/mounts.js), the local port scan (src/port-forward.js), the belt's X tools (src/desktop-display.js
// run, the hub's starter injected) — hand their program to ONE small starter process (src/server/child-starter.js +
// child-starter-proc.js).
//  ① THE CENSUS: over a tick of the three sites (an attr + a list probe, a port scan, an X tool) the main process starts
//     0 programs and the starter answers every request; RED CONTROL the train tip's three call lines planted back ⇒ one
//     main-process start per call
//  ② THE STARTER NEVER OUTLIVES THE HUB: the hub's end of its pipe closed ⇒ the starter ends by itself (code 0, no
//     signal) and its held child with it, nothing signalled; RED a starter without its end-of-pipe rule stays
//  ③ THE KILL LAW: the two files signal only what they hold (no process.kill, no pattern, no bare pid); a request of an op
//     the starter does not know changes nothing
//  ③b THE EARLY END (row B-44c1): `signal` aborted ⇒ that request's child is ended with the group it leads, the answer is its own end, and the
//     request beside it goes on; on both roads; RED a starter that does not know the word ⇒ it runs to its bound. A starter that is given up
//     ends the children it holds (its pipe is closed first); RED ended at once ⇒ its child runs on with nobody to end it
//  ④ A DEAD OR SLOW STARTER IS «unknown», never «the mount is down»: a starter that answers nothing ⇒ the probe answers
//     unknown; replaced ONCE; a second fault puts the old road back (a direct start), said ONCE in the journal; RED the
//     probe that reads no answer as an exit ⇒ «error»
//  ④d–④h THE CURE: no answer / a hang keeps an access or auth banner; a reused pid is not the held child, a live one is;
//     one more guard while the starter lives; the old road re-armed (said once across it); a stray pipe line ignored
//  ⑤ HYGIENE: the starter is born with the service env (a secret of the hub's env is not in it, nor in what it starts,
//     nor on any request line); a request's secret-shaped name is dropped; the X tool gets its site's DISPLAY and PATH
//  ⓪ THE HUB INJECTS IT: loading src/server/desktop-app-keeper.js hands desktop-display the hub's starter (a belt call then starts
//     nothing from the main process); RED a keeper copy without the injection ⇒ one start
//  ④b/④c the held mark (set at the timeout; a lost end asked of /proc; a live child keeps it) · a connect with no answer blocks
//     its path until the next sweep (65 s), never the connect block's length
//  ⑥ THE SHARED MODULE'S PARITY: desktop-display's belt runner answers the same through the hub's starter as on its own (the
//     daemon's road); a call that is not the belt's (an unmount) starts as before
import fs from 'node:fs';
import { anchored } from './scratch.mjs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof name !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof name} — the arguments are swapped?`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + JSON.stringify(extra).slice(0, 700) : ''}`); } };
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
const until = async (fn, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(20); } return !!fn(); };

const T = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-program-starts-'));
// a secret-shaped name in the hub's env, built at runtime (never a literal in the tree)
const SEC_NAME = ['VS', 'B91AA', 'TO' + 'KEN'].join('_'), SEC_VAL = ['s', 'ek', 'ret'].join('') + '-' + process.pid;
process.env[SEC_NAME] = SEC_VAL;
const CP = require('child_process');
// THE COUNTER: every async child start of THIS process goes through ChildProcess.prototype.spawn (spawn / execFile / fork)
let starts = 0, kills = 0;
const realSpawn = CP.ChildProcess.prototype.spawn, realKill = CP.ChildProcess.prototype.kill;
CP.ChildProcess.prototype.spawn = function (...a) { starts++; return realSpawn.apply(this, a); };
CP.ChildProcess.prototype.kill = function (...a) { kills++; return realKill.apply(this, a); };
for (const k of ['spawnSync', 'execFileSync', 'execSync']) { const real = CP[k]; CP[k] = function (...a) { starts++; return real.apply(this, a); }; }   // the synchronous starts too (they wait on the loop the whole child)
const counting = async (fn) => { const s0 = starts; await fn(); return starts - s0; };

const CS = require(path.join(REPO, 'src/server/child-starter.js'));
const D = require(path.join(REPO, 'src/desktop-display.js'));
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const { PortForwardManager } = require(path.join(REPO, 'src/port-forward.js'));
const xdpy = path.join(T, 'xdpyinfo');   // a stand-in belt tool: its «dimensions» say what env it got — w = 1000 + the secret's length, h = 500 + the display number
fs.writeFileSync(xdpy, '#!/bin/sh\nn=$(printf %s "$' + SEC_NAME + '" | wc -c)\nd=${DISPLAY#:}\necho "  dimensions:    $((1000 + n))x$((500 + d)) pixels"\n', { mode: 0o755 });
const xfail = path.join(T, 'xfail');
fs.writeFileSync(xfail, '#!/bin/sh\necho "  dimensions:    9x9 pixels"\nexit 3\n', { mode: 0o755 });
const beltSize = (X, env, bin = xdpy, display = ':42') => X.displaySize({ display, env, bins: { xdpyinfo: bin } });
const pfOf = (PF) => new PF.PortForwardManager({ hosts: {}, dataDir: T, broadcast: () => { }, log: () => { } });
const mounts = [];

try {
  console.log('⓪ the hub injects its starter: loading the desktop-app keeper hands desktop-display the starter');
  {
    const S0 = CS.createChildStarter(); CS.setChildStarter(S0); D.useStarter(null);
    await S0.run(process.execPath, ['-e', '0'], { timeoutMs: 10000 });   // the starter's own start (made once), outside the window
    const ksrc = fs.readFileSync(path.join(REPO, 'src/server/desktop-app-keeper.js'), 'utf8'), INJ = "displayFacts.useStarter(require('./child-starter').childStarter());";
    const KREQ = "const displayFacts = require('../desktop-display');", MK = mutantCopies('hub-program-starts-k', REPO), dsrc0 = fs.readFileSync(path.join(REPO, 'src/desktop-display.js'), 'utf8');
    const keeperOver = (tag, withInj) => { const dp = MK.write('src/desktop-display.js', dsrc0, 'dd-' + tag, { same: true })   /* a per-keeper copy, deliberate (B-0d3e's guard) */; MK.load('src/server/desktop-app-keeper.js', editAnchor(editAnchor(ksrc, KREQ, () => `const displayFacts = require(${JSON.stringify(dp)});`, "src/server/desktop-app-keeper.js"), INJ, () => (withInj ? INJ : '/* no injection */'), "src/server/desktop-app-keeper.js"), 'k-' + tag); return require(dp); };
    const DR = keeperOver('red', false), DG = keeperOver('green', true);   // each its OWN desktop-display instance, loaded by its keeper
    const red0 = await counting(() => beltSize(DR, { ...process.env }));
    const r0 = S0.stats().requests, now0 = await counting(() => beltSize(DG, { ...process.env }));
    ok(ksrc.split(INJ).length === 2 && ksrc.split(KREQ).length === 2 && red0 === 1 && now0 === 0 && S0.stats().requests === r0 + 1,
      `the hub's keeper hands desktop-display its starter: a belt call then starts ${now0} programs from the main process (the starter ran it); RED (a keeper without the injection): ${red0}`);
    S0.closePipe();
  }
  console.log('① the census: the three timer sites start no program from the main process');
  const S = CS.createChildStarter(); CS.setChildStarter(S); D.useStarter(S);
  await S.run(process.execPath, ['-e', '0'], { timeoutMs: 10000 });   // the starter's own start (one, made once)
  const tick = async (M, P, X) => {
    X.useStarter(S);   // the hub's injection, on whichever copy this tick drives
    const mm = Object.create(M.MountManager.prototype), pf = pfOf(P); mounts.push(pf);   // built before the window
    const r0 = S.stats().requests;
    const n = await counting(async () => {
      await mm._probeMountpoint(T, 5000, 'attr'); await mm._probeMountpoint(T, 5000);
      await pf.detectLocal();
      await beltSize(X, { ...process.env });
    });
    return { mainStarts: n, viaStarter: S.stats().requests - r0 };
  };
  const now = await tick({ MountManager }, { PortForwardManager }, D);
  const MC = mutantCopies('hub-program-starts', REPO);
  const msrc = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8'), psrc = fs.readFileSync(path.join(REPO, 'src/port-forward.js'), 'utf8'), dsrc = fs.readFileSync(path.join(REPO, 'src/desktop-display.js'), 'utf8');
  const M_NEW = "    return require('./server/child-starter').childStarter().run('ls', verb === 'attr' ? ['-d', mp] : [mp], { timeoutMs, envAdd: { PATH: process.env.PATH || '' }, onTimeout: (pid) => heldMap.set(key, { t0, pid, start: pid ? ((PI.statOf(pid) || [])[1] || null) : null }), onLateExit: () => heldMap.delete(key) })";   // met at 2.369.412's second checkpoint: the hub's PATH handed; the stat through proc-identity
  const M_OLD = "    return new Promise((resolve) => { const c = require('child_process').spawn('ls', verb === 'attr' ? ['-d', mp] : [mp], { stdio: 'ignore' }); c.on('exit', (code) => resolve({ code })); c.on('error', () => resolve({ code: 1 })); })";
  const P_NEW = "    const out = await require('./server/child-starter').childStarter().run('sh', ['-c', PORT_SCAN], { timeoutMs: 8000, maxBuffer: 4 * 1024 * 1024, capture: true })";
  const P_OLD = "    const out = await new Promise((resolve) => require('child_process').execFile('sh', ['-c', PORT_SCAN], { timeout: 8000, maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => resolve({ stdout })))";
  const D_NEW = '  if (_starter && belt) {\n    const envAdd = {};';
  const red = await tick(
    { MountManager: MC.load('src/mounts.js', editAnchor(msrc, M_NEW, () => M_OLD, "src/mounts.js"), 'red-mounts').MountManager },
    { PortForwardManager: MC.load('src/port-forward.js', editAnchor(psrc, P_NEW, () => P_OLD, "src/port-forward.js"), 'red-pf').PortForwardManager },
    MC.load('src/desktop-display.js', editAnchor(dsrc, D_NEW, () => '  if (false) {\n    const envAdd = {};', "src/desktop-display.js"), 'red-dd'));
  ok(msrc.split(M_NEW).length === 2 && psrc.split(P_NEW).length === 2 && dsrc.split(D_NEW).length === 2 && now.mainStarts === 0 && now.viaStarter === 4 && red.mainStarts === 4,
    `a tick of the three sites (an attr + a list probe, a port scan, a belt X tool): ${now.mainStarts} programs started by the main process, ${now.viaStarter} by the starter; RED (the train tip's call lines planted back): ${red.mainStarts} from the main process`, { now, red });

  console.log('② the starter never outlives the hub: its pipe closed ⇒ it ends by itself, its child with it, nothing signalled');
  const kidsOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { return null; } };
  const left = [];
  const lifeOf = async (script) => {
    const S2 = CS.createChildStarter(script ? { script } : {});
    S2.run('sleep', ['5'], { timeoutMs: 60000 });
    const sp = await (async () => { await until(() => S2._proc()); return S2._proc(); })();
    await until(() => (kidsOf(sp.pid) || []).length > 0, 3000);
    const kid = (kidsOf(sp.pid) || [])[0] || 0;
    const ended = new Promise((r) => sp.once('exit', (code, signal) => r({ code, signal })));
    const k0 = kills;
    S2.closePipe();
    const how = await Promise.race([ended, sleep(800).then(() => null)]);   // the starter ends in ms; one that has not by 800 ms stays
    const goneOrZombie = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return / Z /.test(s.slice(s.lastIndexOf(')'), s.lastIndexOf(')') + 4)); } catch { return true; } };
    const out = { ended: how, signalled: kills - k0, kidGone: kid ? (how ? await until(() => goneOrZombie(kid), 3000) : goneOrZombie(kid)) : null, kid };   // a starter that stays keeps its child: one look at it, no wait for an end nobody brings
    if (!how) { try { sp.kill('SIGKILL'); } catch { } if (kid) left.push(() => goneOrZombie(kid)); }   // the RED copy's starter: ended by this suite (the one it holds); its child, a `sleep 5`, ends by itself and is waited for as the suite ends
    return out;
  };
  const life = await lifeOf(null);
  const psSrc = fs.readFileSync(path.join(REPO, 'src/server/child-starter-proc.js'), 'utf8'), ENDS = "process.stdin.on('end', bye);\nprocess.stdin.on('close', bye);\n";
  const noEnd = await lifeOf(MC.write('src/server/child-starter-proc.js', editAnchor(psSrc, ENDS, () => '', "src/server/child-starter-proc.js"), 'no-end'));
  ok(psSrc.split(ENDS).length === 2 && life.ended && life.ended.code === 0 && life.ended.signal === null && life.signalled === 0 && life.kid > 0 && life.kidGone === true && noEnd.ended === null,
    `the hub's end of the pipe closed: the starter ended by itself (code ${life.ended && life.ended.code}, signal ${life.ended && life.ended.signal}), its held child gone (${life.kidGone}), ${life.signalled} signals sent; RED (no end-of-pipe rule): the starter stayed`, { life, noEnd });

  console.log('③ the kill law: each side signals only what it spawned and holds');
  const hubSrc = fs.readFileSync(path.join(REPO, 'src/server/child-starter.js'), 'utf8');
  // B-323e's remainder (lane bl-chat-b, 主开发 r2689 (a)): each side's ONE own-group kill — a SESSION child's group, by the handle of the
  // child it started detached (endOwnGroup, guarded by `vsSession`) — is counted and set apart; every other kill is judged as before
  // 主开发 r18809 (lane bl-storage): and the starter's ONE signal to itself, at its end while a log still stands at a drive
  const OWN_GROUP = "process.kill(-c.pid, 'SIGKILL')", ITSELF = "process.kill(process.pid, 'SIGKILL')";
  const law = (src) => { const own = src.split(OWN_GROUP).length - 1, itself = src.split(ITSELF).length - 1, rest = src.split(OWN_GROUP).join('').split(ITSELF).join('');
    return { own, itself, ownGuard: src.includes('function endOwnGroup(c) { if (c && c.vsSession && Number.isInteger(c.pid) && c.pid > 1) { c.vsSession = false; try { ' + OWN_GROUP), bare: /process\.kill\(/.test(rest), pattern: /\b(pkill|killall)\b|kill\s+-/.test(rest), held: (rest.match(/\.kill\(/g) || []).length, ofHeld: (rest.match(/\b(p|c)\.kill\(/g) || []).length }; };
  const lh = law(hubSrc), lp = law(psSrc);
  const S3 = CS.createChildStarter();
  await S3.run(process.execPath, ['-e', '0'], { timeoutMs: 10000 });
  S3._proc().stdin.write(JSON.stringify({ op: 'kill', id: 999999 }) + '\n');   // an op it does not know (its one word for an end is `end`, by a request's id: ③b)
  const after = await S3.run(process.execPath, ['-e', 'process.stdout.write("still")'], { timeoutMs: 10000, capture: true });
  S3.closePipe();
  ok(!lh.bare && !lh.pattern && lh.held > 0 && lh.held === lh.ofHeld && !lp.bare && !lp.pattern && lp.held > 0 && lp.held === lp.ofHeld && lh.own === 1 && lp.own === 1 && lh.itself === 0 && lp.itself === 1 && lh.ownGuard && lp.ownGuard && after.stdout === 'still',
    `no process.kill, no pattern, no bare pid in either file — every kill is of a held ChildProcess (hub ${lh.ofHeld}/${lh.held}, starter ${lp.ofHeld}/${lp.held}), save each side's ONE own-group kill of a session child it started (endOwnGroup: ${lh.own} / ${lp.own}) and the starter's one to itself (${lp.itself}); an op it does not know changed nothing (it answered «${after.stdout}» after it)`, { lh, lp });

  console.log('④ a dead or slow starter is «unknown», never «the mount is down»; replaced once; then the old road, said once');
  const SILENT = path.join(T, 'silent-starter.js');
  fs.writeFileSync(SILENT, 'process.stdin.resume();\n');   // reads its pipe, answers nothing
  const said = [];
  const S4 = CS.createChildStarter({ script: SILENT, guardMs: 100, log: { warn: (s) => said.push(String(s)) } }); CS.setChildStarter(S4);
  const mm4 = Object.create(MountManager.prototype);
  const p1 = await mm4._probeMountpoint(T, 150, 'attr');
  const st1 = S4.stats();
  const p2 = await mm4._probeMountpoint(T, 150, 'attr');
  const st2 = S4.stats();
  const d3 = await counting(async () => { mm4.p3 = await mm4._probeMountpoint(T, 3000, 'attr'); });
  const p4 = await mm4._probeMountpoint(T, 3000, 'attr');
  const UNK = "        if (r.unknown) return { health: 'unknown', ms: Date.now() - t0 };\n";
  const RU = MC.load('src/mounts.js', editAnchor(msrc, UNK, () => '', "src/mounts.js"), 'red-unknown');
  const S4r = CS.createChildStarter({ script: SILENT, guardMs: 100, log: { warn: () => { } } }); CS.setChildStarter(S4r);
  const pr = await Object.create(RU.MountManager.prototype)._probeMountpoint(T, 150, 'attr');
  ok(msrc.split(UNK).length === 2 && p1.health === 'unknown' && st1.faults === 1 && st1.restarted && !st1.direct && p2.health === 'unknown' && st2.faults === 2 && st2.direct && mm4.p3.health === 'ok' && d3 === 1 && p4.health === 'ok' && said.length === 1 && /the old road/.test(said[0]) && pr.health === 'error',
    `a starter that answers nothing: the probe answers «${p1.health}» (no strike, no heal); replaced once, a second fault ⇒ the old road (the next probe «${mm4.p3.health}», ${d3} start from the main process), said ${said.length} time(s); RED (no answer read as an exit): «${pr.health}»`, { p1, st1, p2, st2, p3: mm4.p3, d3, p4, said, pr });
  // the liveness table is not asked on an unknown witness (the verdict stands): its source says so where it returns
  const lsrc = msrc.slice(msrc.indexOf('  async _probeLiveness(m, mp) {'), msrc.indexOf('  async _livenessApply('));
  ok(/if \(attr\.state === 'unknown' \|\| list\.state === 'unknown'\) return \{ verdict: 'unknown'/.test(lsrc) && lsrc.indexOf("=== 'unknown') return") < lsrc.indexOf('this._livenessApply('),
    '_probeLiveness returns before the liveness table on an unknown witness (the sweep `continue`s on a verdict that is not alive; a connect keeps the mount)');

  console.log('③b the early end: a request whose site learned that its child must not go on (row B-44c1)');
  const gone_ = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return / Z /.test(s.slice(s.lastIndexOf(')'), s.lastIndexOf(')') + 4)); } catch { return true; } };
  const UNTIL_TOLD = 'echo $$ > "$0"; while [ ! -e "$0.stop" ]; do sleep 0.1; done';   // a child that lives until this suite says so, however slow the machine is
  const early = async (S, n, timeoutMs = 20000) => {
    const note = path.join(T, `early-${n}`), cut = new AbortController(), beside = S.run('sh', ['-c', 'sleep 0.5; echo on'], { timeoutMs: 20000, capture: true });
    const run = S.run('sh', ['-c', 'sleep 30 & echo "$! $$" > "$0"; wait', note], { timeoutMs, capture: true, session: {}, signal: cut.signal });
    await until(() => { try { return / \d+\n/.test(fs.readFileSync(note, 'utf8')); } catch { return false; } }, 20000); const pids = fs.readFileSync(note, 'utf8').trim().split(' ').map(Number); cut.abort();
    const r = await run, never = await S.run('sleep', ['30'], { timeoutMs: 20000, signal: AbortSignal.abort() }); return { how: [r.code, r.signal, !!r.timedOut, !!r.unknown], both: await until(() => pids.length === 2 && pids.every(gone_), 10000), beside: String((await beside).stdout).trim(), never: never.signal };
  };
  const Sa = CS.createChildStarter(), Sb = CS.createChildStarter({ script: SILENT, guardMs: 20, log: { warn: () => { } } }), PS_END = psSrc.split('\n').find((l) => l.startsWith("  if (m.op === 'end') {")) || '';
  for (let i = 0; i < 2; i++) await Sb.run('true', [], { timeoutMs: 20 });   // two faults: the old road
  // the red one is asked by order, not by a clock: a later request of the same pipe is answered, so the word was read, and the child lives on
  const deaf = async () => {
    const S = CS.createChildStarter({ script: MC.write('src/server/child-starter-proc.js', editAnchor(psSrc, PS_END + '\n', () => '', "src/server/child-starter-proc.js"), 'no-early-end') }), cut = new AbortController(), note = path.join(T, 'early-deaf');
    S.run('sh', ['-c', UNTIL_TOLD, note], { timeoutMs: 20000, session: {}, signal: cut.signal }); await until(() => { try { return /\d\n/.test(fs.readFileSync(note, 'utf8')); } catch { return false; } }, 20000); const pid = Number(fs.readFileSync(note, 'utf8'));
    cut.abort(); const later = await S.run('true', [], { timeoutMs: 20000 }), lives = !gone_(pid); fs.writeFileSync(note + '.stop', ''); S.closePipe(); left.push(() => gone_(pid)); return { later: later.code, lives };
  };
  // A STARTER THAT IS GIVEN UP while a child of it still writes: this one never answers a request for `mute`. Its end is waited for, never guessed: by itself (code 0) when
  // its pipe is closed first (it has a minute here), by the signal when it is ended at once
  const MUTE = MC.write('src/server/child-starter-proc.js', editAnchor(psSrc, "  if (m.op !== 'run') return;\n", () => "  if (m.op !== 'run' || m.cmd === 'mute') return;\n", "src/server/child-starter-proc.js"), 'mute');
  const givenUp = async (Mod, n) => {
    const S = Mod.createChildStarter({ script: MUTE, guardMs: 60 }), note = path.join(T, `given-up-${n}`), run = S.run('sh', ['-c', UNTIL_TOLD, note], { timeoutMs: 20000, session: {} });
    await until(() => { try { return /\d\n/.test(fs.readFileSync(note, 'utf8')); } catch { return false; } }, 20000); const pid = Number(fs.readFileSync(note, 'utf8')), sp = S._proc(), end = new Promise((r) => sp.once('exit', (code, signal) => r([code, signal])));
    const mute = await S.run('mute', [], { timeoutMs: 60 }), how = await end, lives = how[1] === null ? !(await until(() => gone_(pid), 10000)) : !gone_(pid); fs.writeFileSync(note + '.stop', ''); left.push(() => gone_(pid)); return { unknown: [(await run).unknown, mute.unknown], how, lives };
  };
  const GIVES = 'try { if (!p.stdin.listenerCount(\'error\')) p.stdin.on(\'error\', () => { }); p.stdin.end(); } catch { } const t = setTimeout(() => { try { p.kill(\'SIGKILL\'); } catch { } }, BYE_MS); t.unref?.();';
  const PATIENT = MC.load('src/server/child-starter.js', editAnchor(hubSrc, 'const BYE_MS = 500;', () => 'const BYE_MS = 60000;', "src/server/child-starter.js"), 'given-up-with-time'), AT_ONCE = MC.load('src/server/child-starter.js', editAnchor(hubSrc, GIVES, () => "try { p.kill('SIGKILL'); } catch { }", "src/server/child-starter.js"), 'given-up-at-once');
  // WHAT IT READS TOO LATE it does not begin: a request whose asker has heard «unknown» already (a starter that stood still and wakes). The order again: a later one is answered
  const late = async (script, n) => {
    const S = CS.createChildStarter(script ? { script } : {}), lines = [], w = (S.run('true', [], { timeoutMs: 20000 }), S._proc().stdin), write0 = w.write.bind(w); w.write = (l) => { lines.push(JSON.parse(l)); return write0(l); };
    const mark = (k) => path.join(T, `late-${n}-${k}`), now = Number(process.hrtime.bigint()) / 1e6; let id = 900000; for (const [k, by] of [['past', now - 1], ['ahead', now + 60000]]) for (const op of ['run', 'detach']) write0(JSON.stringify({ op, id: ++id, by, cmd: 'touch', args: [mark(`${op}-${k}`)], env: {}, quiet: true, timeoutMs: 20000 }) + '\n');
    await S.run('true', [], { timeoutMs: 20000 }); await until(() => ['run', 'detach'].every((o) => fs.existsSync(mark(`${o}-ahead`))), 20000); if (script) await until(() => ['run', 'detach'].every((o) => fs.existsSync(mark(`${o}-past`))), 20000); else await S.run('sleep', ['0.2'], { timeoutMs: 20000 }); const begun = ['run-past', 'detach-past'].filter((k) => fs.existsSync(mark(k))); S.closePipe(); return { begun, by: Math.round((lines[0].by - now) / 1000) };
  };
  const NO_BY = editAnchor(psSrc, psSrc.split('\n').find((l) => l.startsWith('  if (Number(m.by) > 0')) + '\n', () => '', "src/server/child-starter-proc.js");
  const [ea, eb, ec, ga, gb, la, lb] = await Promise.all([early(Sa, 'a'), early(Sb, 'b'), deaf(), givenUp(PATIENT, 'a'), givenUp(AT_ONCE, 'b'), late(null, 'a'), late(MC.write('src/server/child-starter-proc.js', NO_BY, 'no-instant'), 'b')]);   // (side by side: each has a starter of its own)
  for (const s of [Sa, Sb]) s.closePipe();
  const ENDED = { how: [null, 'SIGKILL', false, false], both: true, beside: 'on', never: 'SIGKILL' };
  ok(Sb.stats().direct && JSON.stringify(ea) === JSON.stringify(ENDED) && JSON.stringify(eb) === JSON.stringify(ENDED) && JSON.stringify(ec) === JSON.stringify({ later: 0, lives: true }), `an aborted request: its child and what that had started are ended, the answer is its own end (${ea.how[1]}), the request beside it answered «${ea.beside}»; one aborted before its start ends at once; the same on the old road; RED (the starter does not know the word): its child lives on`, { ea, eb, ec });
  ok(JSON.stringify(ga) === JSON.stringify({ unknown: [true, true], how: [0, null], lives: false }) && JSON.stringify(gb) === JSON.stringify({ unknown: [true, true], how: [null, 'SIGKILL'], lives: true }), 'a starter that is given up ends the children it holds, then itself: its pipe is closed first; RED (ended at once): its child runs on, with nobody left to end it', { ga, gb });
  ok(JSON.stringify(la) === JSON.stringify({ begun: [], by: 24 }) && lb.begun.length === 2, 'each request carries the instant past which its asker has heard «unknown» (its bound and two guards), and a starter that reads it later begins nothing, neither a held child nor a detached one; RED: both are begun', { la, lb });

  console.log('④b the held mark (its read, M1): set at the timeout itself; a held child whose end is lost is asked of /proc');
  const BURST = path.join(T, 'burst-starter.js');   // started, timeout and exit in ONE write (a killable child that ended at its kill)
  fs.writeFileSync(BURST, "let b='';process.stdin.on('data',(d)=>{b+=d;let i;while((i=b.indexOf('\\n'))>=0){const l=b.slice(0,i);b=b.slice(i+1);let m;try{m=JSON.parse(l)}catch{continue}if(m.op!=='run')continue;process.stdout.write([{id:m.id,ev:'started',pid:1},{id:m.id,ev:'timeout'},{id:m.id,ev:'exit',code:null,signal:'SIGKILL',timedOut:true}].map((x)=>JSON.stringify(x)).join('\\n')+'\\n')}});process.stdin.on('end',()=>process.exit(0));\n");
  const SB = CS.createChildStarter({ script: BURST }); CS.setChildStarter(SB);
  const burst = async (M) => { const mm = Object.create(M.MountManager.prototype); const r = await mm._probeMountpoint(T, 2000, 'attr'); await sleep(50); return { health: r.health, held: mm._heldProbes.size }; };
  const ON_T = "{ timeoutMs, envAdd: { PATH: process.env.PATH || '' }, onTimeout: (pid) => heldMap.set(key, { t0, pid, start: pid ? ((PI.statOf(pid) || [])[1] || null) : null }), onLateExit: () => heldMap.delete(key) })";
  const HUNG_NOW = "        if (r.timedOut) return { health: 'hung', ms: Date.now() - t0 };";
  const RB = MC.load('src/mounts.js', editAnchor(editAnchor(msrc, ON_T, () => "{ timeoutMs, onLateExit: () => heldMap.delete(key) })", "src/mounts.js"), HUNG_NOW, () => "        if (r.timedOut) { heldMap.set(key, { t0 }); return { health: 'hung', ms: Date.now() - t0 }; }", "src/mounts.js"), 'red-late-mark');
  const b1 = await burst({ MountManager }), b1r = await burst(RB);
  SB.closePipe();
  ok(msrc.split(ON_T).length === 2 && msrc.split(HUNG_NOW).length === 2 && b1.health === 'hung' && b1.held === 0 && b1r.health === 'hung' && b1r.held === 1,
    `a timeout and its exit in one chunk: the probe says hung and the mark is CLEARED by the exit (${b1.held} held); RED (the mark made after the answer — 63ca24c36): ${b1r.held} held for good`, { b1, b1r });
  const TALIVE = path.join(T, 'talive-starter.js');   // a child that timed out and LIVES (its pid: the stand-in's own, alive)
  fs.writeFileSync(TALIVE, "let b='';process.stdin.on('data',(d)=>{b+=d;let i;while((i=b.indexOf('\\n'))>=0){const l=b.slice(0,i);b=b.slice(i+1);let m;try{m=JSON.parse(l)}catch{continue}if(m.op!=='run')continue;process.stdout.write(JSON.stringify({id:m.id,ev:'started',pid:process.pid})+'\\n'+JSON.stringify({id:m.id,ev:'timeout'})+'\\n')}});process.stdin.on('end',()=>process.exit(0));\n");
  const alive2 = async (M) => { const st = CS.createChildStarter({ script: TALIVE }); CS.setChildStarter(st); const mm = Object.create(M.MountManager.prototype); const r1 = await mm._probeMountpoint(T, 2000, 'attr'); const r2 = await mm._probeMountpoint(T, 2000, 'attr'); st.closePipe(); return `${r1.health}${r1.held ? '/held' : ''} → ${r2.health}${r2.held ? '/held' : ''}`; };
  const REC = "start: pid ? ((PI.statOf(pid) || [])[1] || null) : null";
  const t2 = await alive2({ MountManager }), t2r = await alive2(MC.load('src/mounts.js', editAnchor(msrc, REC, () => "start: pid ? 'not-the-field' : null", "src/mounts.js"), 'red-rec'));
  ok(msrc.split(REC).length === 2 && t2 === 'hung → hung/held' && t2r === 'hung → hung', `a child that timed out and lives: the next probe says held («${t2}») — its recorded start time is the live child's; RED (the wrong field recorded): «${t2r}» — a second probe stacked`);
  // the moved chain's cure (主开发 23:58Z, a must): THE RECORDED START IS THE CHILD'S OWN, and a RECYCLED pid is gone. The silent
  // break the move cured — the onTimeout asking B-e783's async procStat(root, pid): a Promise read as a list ⇒ the start null, so
  // a pid the kernel gave to another process was never compared — was found by an anchor; this leg finds it by behaviour
  const recycle = async (M) => {
    const st = CS.createChildStarter({ script: TALIVE }); CS.setChildStarter(st);
    const mm = Object.create(M.MountManager.prototype);
    const r1 = await mm._probeMountpoint(T, 2000, 'attr');
    const h = mm._heldProbes.get('attr:' + T) || {}, pid0 = h.pid;
    let own = null; try { const s = fs.readFileSync(`/proc/${h.pid}/stat`, 'utf8'); own = s.slice(s.lastIndexOf(')') + 2).split(' ')[19]; } catch { }   // the child's own start, read here
    const start = h.start;
    st.closePipe();
    h.pid = process.pid;   // the kernel's reuse, planted: the mark's pid now names ANOTHER live process (this one — another start)
    const real = CS.createChildStarter(); CS.setChildStarter(real);
    const r2 = await mm._probeMountpoint(T, 5000, 'attr');
    real.closePipe();
    return { first: r1.health, pid0, start, own, again: `${r2.health}${r2.held ? '/held' : ''}` };
  };
  const NULL_START = "start: pid ? ((procStat(pid) || [])[1] || null) : null";   // the move's own break, verbatim (B-e783's async procStat)
  const nullSrc = anchored(msrc, REC, NULL_START, 'red-null-start');   // B-0d3e's one door: the recorded-start line spelled once, else a red by name
  ok(nullSrc !== msrc && /const procStat = async \(root, pid\)/.test(msrc), 'CONTROL (the null start): its plant built through anchored() — the recorded-start line spelled once — and the async procStat it would call is the module\'s');
  const v1 = await recycle({ MountManager }), v1r = await recycle(MC.load('src/mounts.js', nullSrc, 'red-null-start'));
  ok(v1.first === 'hung' && v1.pid0 > 1 && v1.own != null && v1.start === v1.own && v1.again === 'ok',
    `the held mark records its child's OWN start (${v1.start} = /proc's ${v1.own}, pid ${v1.pid0}); its pid then naming another process (another start): asked again — gone, the mount probed again («${v1.again}»)`, v1);
  ok(v1r.first === 'hung' && v1r.start === null && v1r.again === 'hung/held',
    `CONTROL (the start recorded null — the move's own break planted): the recycled pid is never compared — «${v1r.again}» for good ⇒ RED`, v1r);
  const gone = await new Promise((r) => { const c = CP.spawn('true', [], { stdio: 'ignore' }); c.on('exit', () => r(c.pid)); });
  const S6 = CS.createChildStarter(); CS.setChildStarter(S6);
  const lost = async (M) => { const mm = Object.create(M.MountManager.prototype); mm._heldProbes = new Map([['attr:' + T, { t0: Date.now() - 1000, pid: gone }]]); return (await mm._probeMountpoint(T, 5000, 'attr')).health; };
  const PIDCHK = "    if (held && held.pid) {";
  const RP = MC.load('src/mounts.js', editAnchor(msrc, PIDCHK, () => '    if (false) {', "src/mounts.js"), 'red-no-pid');
  const g1 = await lost({ MountManager }), g1r = await lost(RP);
  S6.closePipe();
  const live = async (M) => { const mm = Object.create(M.MountManager.prototype); mm._heldProbes = new Map([['attr:' + T, { t0: Date.now() - 1000, pid: process.pid }]]); const r = await mm._probeMountpoint(T, 5000, 'attr'); return `${r.health}${r.held ? '/held' : ''}`; };
  const KEEP = "      if (!gone) return Promise.resolve({ health: 'hung', ms: Date.now() - held.t0, held: true });";
  const l1 = await live({ MountManager }), l1r = await live(MC.load('src/mounts.js', editAnchor(msrc, KEEP, () => '      if (false) return null;', "src/mounts.js"), 'red-drop-all'));
  ok(msrc.split(KEEP).length === 2 && l1 === 'hung/held' && l1r === 'ok',
    `a held mark whose child is ALIVE keeps the mount «hung» (${l1}) — no second probe stacks behind it; RED (every mark dropped): «${l1r}»`);
  ok(msrc.split(PIDCHK).length === 2 && g1 === 'ok' && g1r === 'hung',
    `a held mark whose child is gone (its exit never heard — a replaced starter): asked of /proc, dropped, the mount asked again («${g1}»); RED (no /proc check): «${g1r}» for good`);
  console.log('④c the connect block (its read, M2): no answer at connect blocks the path for one sweep, never the connect block\'s length');
  const conn = async (M) => {
    const f = Object.create(M.MountManager.prototype);
    Object.assign(f, { _probeLiveness: async () => ({ verdict: 'unknown', unknown: true, health: 'unknown', teardown: false }), _notify() { }, isMounted: () => true });
    f.blockPath(T, 16 * 60000);   // the connect's own block
    await f._afterMounted({ id: 'm1' }, T);
    return Math.round(((f._blockedPaths.get(T) || 0) - Date.now()) / 1000);
  };
  const UNKB = "    if (lv.unknown) { this.blockPath(mp, UNKNOWN_BLOCK_MS); this._notify(); return this.isMounted(m); }\n";
  const c1 = await conn({ MountManager }), c1r = await conn(MC.load('src/mounts.js', editAnchor(msrc, UNKB, () => '', "src/mounts.js"), 'red-conn'));
  ok(msrc.split(UNKB).length === 2 && c1 > 0 && c1 <= 65 && c1r > 900,
    `a connect probe with no answer: the path is blocked ${c1} s more (the next sweep decides — the table's own 65 s); RED (the connect block kept): ${c1r} s`);

  console.log('④d–④h the cure (its readers\' shoulds)');
  { // ④d an access error's re-probe that got no answer keeps the banner (undefined: «leave it as it is»), never «accessible»
    const acc = async (M, again) => { const f = Object.create(M.MountManager.prototype); Object.assign(f, { _revocable: () => false, _oauthBacked: () => false, _probeMountpoint: async () => ({ health: again, ms: 1 }), _probeBackendAccess: async () => 'ok', _accessErrorMsg: () => 'denied' }); return f._accessErrorFor({ id: 'm1' }, T, 'error'); };
    const AU = "      if (again === 'unknown' || again === 'hung') return undefined;";
    const RA = MC.load('src/mounts.js', editAnchor(msrc, AU, () => '', "src/mounts.js"), 'red-acc');
    const a1 = [await acc({ MountManager }, 'unknown'), await acc({ MountManager }, 'hung'), await acc({ MountManager }, 'ok')], a1r = [await acc(RA, 'unknown'), await acc(RA, 'hung')];
    ok(msrc.split(AU).length === 2 && a1[0] === undefined && a1[1] === undefined && a1[2] === null && a1r[0] === null && a1r[1] === null, `an access error whose re-probe got no answer or hung: the banner stands (${a1[0]}, ${a1[1]}); a listing clears it (${a1[2]}); RED (anything but «error» read as «lists now»): ${a1r.join(', ')} — the error cleared`);
    const auth = async (M, said) => { const f = Object.create(M.MountManager.prototype); Object.assign(f, { _revocable: () => false, _oauthBacked: () => true, _errors: new Map([['m1', 'the sign-in expired — re-authorize the mount']]), _probeBackendAccess: async () => said, _probeBackendRead: async () => 'ok', _accessErrorMsg: () => 'denied' }); return f._accessErrorFor({ id: 'm1' }, T, 'ok'); };
    const AUTH = "  let stands = shows === 'busy' ? 'none' : shows;";   // r10551: the showing words that stand are the table's cell now (src/mounts.js freshVerdict)
    const RO = MC.load('src/mounts.js', editAnchor(msrc, AUTH, () => "  let stands = 'none';", "src/mounts.js"), 'red-auth');
    const o1 = [await auth({ MountManager }, 'unknown'), await auth({ MountManager }, 'hung'), await auth({ MountManager }, 'ok')], o1r = await auth(RO, 'unknown');
    ok(msrc.split(AUTH).length === 2 && o1[0] === undefined && o1[1] === undefined && o1[2] === null && o1r === null, `an auth error showing, a backend probe with no answer or hung: it stays (${o1[0]}, ${o1[1]}); a probe that reads fine clears it (${o1[2]}); RED: ${o1r} — cleared for up to 10 min`);
  }
  { // ④e a pid the kernel gave to another process (another start time) is not the held child
    const reused = async (M) => { const mm = Object.create(M.MountManager.prototype); mm._heldProbes = new Map([['attr:' + T, { t0: Date.now() - 1000, pid: process.pid, start: 'not-its-start' }]]); return (await mm._probeMountpoint(T, 5000, 'attr')).health; };
    const SC = CS.createChildStarter(); CS.setChildStarter(SC);
    const START = "(!!held.start && st[1] !== held.start)";
    const e1 = await reused({ MountManager }), e1r = await reused(MC.load('src/mounts.js', editAnchor(msrc, START, () => 'false', "src/mounts.js"), 'red-reuse'));
    SC.closePipe();
    ok(msrc.split(START).length === 2 && e1 === 'ok' && e1r === 'hung', `a held mark whose pid now runs another process (its start time differs): asked again («${e1}»); RED (the pid alone): «${e1r}» for good`);
  }
  { // ④f a starter that answers AFTER its first guard (a whole-box stall) is given one more guard — no fault, its answer used.
    // A LOAD-CLOCK LEG (主开发 16:28Z): the hub sends nothing between its two guards, so no event can stand in for the clock — the
    // stand-in answers 800 ms after the request, the guards end at 600 and 1 100 ms (200 / 300 ms of slack); the RED is a real control
    const LATE = path.join(T, 'late-starter.js');
    fs.writeFileSync(LATE, "let b='',n=0;process.stdin.on('data',(d)=>{b+=d;let i;while((i=b.indexOf('\\n'))>=0){const l=b.slice(0,i);b=b.slice(i+1);let m;try{m=JSON.parse(l)}catch{continue}if(m.op!=='run')continue;const late=n++?800:0;process.stdout.write(JSON.stringify({id:m.id,ev:'started',pid:1})+'\\n');setTimeout(()=>process.stdout.write(JSON.stringify({id:m.id,ev:'exit',code:0,signal:null,stdout:'late'})+'\\n'),late)}});process.stdin.on('end',()=>process.exit(0));\n");
    // the first request warms the stand-in (its boot is never inside the window); the second is answered 800 ms after it: past its bound + one guard (600), inside the second guard (1 100)
    const lateRun = async (M) => { const s = M.createChildStarter({ script: LATE, guardMs: 500, log: { warn: () => { } } }); await s.run('true', [], { timeoutMs: 5000, capture: true }); const r = await s.run('true', [], { timeoutMs: 100, capture: true }); const st = s.stats(); s.closePipe(); return { out: r.stdout || null, unknown: !!r.unknown, faults: st.faults }; };
    const csrc = fs.readFileSync(path.join(REPO, 'src/server/child-starter.js'), 'utf8'), GRACE = 'if (!q.grace && proc) {';
    const f1 = await lateRun(CS), f1r = await lateRun(MC.load('src/server/child-starter.js', editAnchor(csrc, GRACE, () => 'if (false) {', "src/server/child-starter.js"), 'red-grace'));
    ok(csrc.split(GRACE).length === 2 && f1.out === 'late' && f1.faults === 0 && f1r.unknown && f1r.faults === 1, `an answer after the first guard (100 ms + 500, answered at 800): one more guard, the answer used («${f1.out}», ${f1.faults} faults); RED (no grace): unknown, ${f1r.faults} fault`, { f1, f1r });
  }
  { // ④g the old road is not for good: a fresh starter is tried again after its re-arm time
    const rearm = async (M) => {
      const said2 = [];
      const SR = M.createChildStarter({ script: SILENT, guardMs: 40, rearmMs: 200, log: { warn: (s) => said2.push(s) } });
      await SR.run('true', [], { timeoutMs: 20 }); await SR.run('true', [], { timeoutMs: 20 });
      const st0 = SR.stats(); await SR.run('true', [], { timeoutMs: 20 }); const stD = SR.stats();
      await sleep(230); await SR.run('true', [], { timeoutMs: 20 }); const stA = SR.stats();   // re-armed: a fresh starter, which faults…
      await SR.run('true', [], { timeoutMs: 20 }); const stB = SR.stats();                     // …twice: the old road again, for the hour
      SR.closePipe();
      return { st0, stD, stA, stB, said: said2.length };
    };
    const csrc2 = fs.readFileSync(path.join(REPO, 'src/server/child-starter.js'), 'utf8'), REARM = "    if (direct && mono() - directAt >= rearmMs) {", ONE = 'direct = false; restarted = true; stats.rearmed++;';
    const g = await rearm(CS), gr = await rearm(MC.load('src/server/child-starter.js', editAnchor(csrc2, REARM, () => '    if (false) {', "src/server/child-starter.js"), 'red-rearm')), g2 = await rearm(MC.load('src/server/child-starter.js', editAnchor(csrc2, ONE, () => 'direct = false; restarted = false; stats.rearmed++;', "src/server/child-starter.js"), 'red-two'));   // stale-pins: kept (the cure's re-arm, planted back as RED 2)
    ok(csrc2.split(REARM).length === 2 && csrc2.split(ONE).length === 2 && g.st0.direct && g.stD.starts === g.st0.starts && g.stA.starts === g.st0.starts + 1 && g.stA.rearmed === 1 && g.stA.direct && g.stB.starts === g.stA.starts && g.said === 1 && gr.stA.starts === gr.st0.starts && gr.stA.direct && g2.stB.starts === g2.stA.starts + 1,
      `after two faults the old road (${g.stD.starts} starts while it lasts); past its re-arm time ONE fresh starter is tried (${g.stA.starts}) and its one fault puts the old road back for the hour (no second start: ${g.stB.starts}), said ${g.said} time in all; RED (no re-arm): the old road for good; RED 2 (a replacement after the re-arm): ${g2.stB.starts - g2.stA.starts} more start`, { g, gr, g2 });
  }
  { // ④h a stray line on the pipe (`null`, a number) is no answer and never throws in the hub's handler
    const STRAY = path.join(T, 'stray-starter.js');
    fs.writeFileSync(STRAY, "let b='';process.stdin.on('data',(d)=>{b+=d;let i;while((i=b.indexOf('\\n'))>=0){const l=b.slice(0,i);b=b.slice(i+1);let m;try{m=JSON.parse(l)}catch{continue}if(m.op!=='run')continue;process.stdout.write('null\\n7\\n\"x\"\\n'+JSON.stringify({id:m.id,ev:'started',pid:1})+'\\n'+JSON.stringify({id:m.id,ev:'exit',code:0,signal:null,stdout:'ok'})+'\\n')}});process.stdin.on('end',()=>process.exit(0));\n");
    const SS = CS.createChildStarter({ script: STRAY }); const r = await SS.run('true', [], { timeoutMs: 2000, capture: true }); SS.closePipe();
    ok(r.stdout === 'ok' && r.code === 0, `stray lines (null, 7, "x") before the answer: ignored, the answer used («${r.stdout}»)`);
  }

  console.log('⑤ hygiene: the service env, no secret on a request line, the site\'s own names');
  const S5 = CS.createChildStarter(); CS.setChildStarter(S5); D.useStarter(S5);
  await S5.run(process.execPath, ['-e', '0'], { timeoutMs: 10000 });
  const lines = [], sp5 = S5._proc(), w5 = sp5.stdin.write.bind(sp5.stdin);
  sp5.stdin.write = (s, ...a) => { lines.push(String(s)); return w5(s, ...a); };
  const envOut = await S5.run('env', [], { timeoutMs: 10000, capture: true, envAdd: { DISPLAY: ':42', [SEC_NAME]: SEC_VAL } });
  const xv = await beltSize(D, { ...process.env });
  const starterEnv = (() => { try { return fs.readFileSync(`/proc/${sp5.pid}/environ`, 'utf8'); } catch { return null; } })();
  ok(envOut.code === 0 && /^PATH=/m.test(envOut.stdout) && /^DISPLAY=:42$/m.test(envOut.stdout) && !envOut.stdout.includes(SEC_NAME) && !envOut.stdout.includes(SEC_VAL) && lines.length >= 2 && !lines.some((l) => l.includes(SEC_NAME) || l.includes(SEC_VAL)) && starterEnv !== null && !starterEnv.includes(SEC_VAL) && xv.ok && xv.w === 1000 && xv.h === 542,
    `the starter's env holds no secret of the hub's (${starterEnv === null ? 'unread' : 'read'}), nor does what it starts (env: PATH + the request's DISPLAY, the secret-shaped name dropped); ${lines.length} request lines carry neither its name nor its value; the belt's X tool got its site's display and no secret (${xv.w}x${xv.h}: 1000 + 0, 500 + 42)`, { envHead: envOut.stdout.slice(0, 200), xv });
  // …and the OLD road (after two faults) gives a site that hands NO env the same: the service env + its names (a secret-shaped one
  // refused) — never the hub's whole env (B-323e left, 主开发 05:18Z: the mountpoint probe, the port scan, the docker enrich hand
  // none; the desktop belt hands a non-whole env made from the agent env, never read); RED: the old road as released (`env: o.env` ⇒ the child inherits this process's env)
  const HUB_SEC = ['VIBESPACE', 'B323E', 'OLDROAD', 'TO' + 'KEN'].join('_'), BELT_SEC = ['STANDIN', 'CLOUD', 'SE' + 'CRET'].join('_'), WHOLE_SEC = ['STANDIN', 'WHOLE', 'SE' + 'CRET', 'KEY'].join('_'), ODE = 'env: directEnv(o)', WH = '    if (o.wholeEnv) return o.env;\n';
  const cssrc5 = fs.readFileSync(path.join(REPO, 'src/server/child-starter.js'), 'utf8'), MC5 = mutantCopies('hub-program-starts-5', REPO);
  const SIL5 = path.join(T, 'silent-starter-5.js'); fs.writeFileSync(SIL5, 'process.stdin.resume();\n');
  const oldEnv = async (mk) => {
    const Q = mk.createChildStarter({ script: SIL5, guardMs: 50, log: { warn() { } } });
    try {
      await Q.run('true', [], { timeoutMs: 20 }); await Q.run('true', [], { timeoutMs: 20 }); const st = Q.stats();   // two faults (bound + guard + its one grace each) ⇒ the old road
      const r = await Q.run('env', [], { timeoutMs: 10000, capture: true, envAdd: { DISPLAY: ':43', [SEC_NAME]: SEC_VAL } });
      // the desktop belt's shape (its read's must): a NON-whole env made from the agent env — a cloud key in it — plus its X names
      const rb = await Q.run('env', [], { timeoutMs: 10000, capture: true, env: { ...process.env, [BELT_SEC]: SEC_VAL }, envAdd: { DISPLAY: ':44' } });
      // …and a WHOLE env (the mount probes' road: a credential the site built in) is given as built — the secret-shaped name kept
      const rw = await Q.run('env', [], { timeoutMs: 10000, capture: true, wholeEnv: true, env: { PATH: process.env.PATH || '', [WHOLE_SEC]: SEC_VAL } });
      return { st, r, rb, rw };
    }
    finally { Q.closePipe(); }
  };
  const CSr5 = MC5.load('src/server/child-starter.js', anchored(cssrc5, ODE, 'env: o.env', 'red-old-road-env'), 'red-old-road-env');   // stale-pins: kept (the RED plants the released road back)
  const CSr5b = MC5.load('src/server/child-starter.js', anchored(cssrc5, WH, '    if (o.env) return o.env;\n', 'red-old-road-site-env'), 'red-old-road-site-env');   // its read's must: a site's own env read as given
  const CSr5w = MC5.load('src/server/child-starter.js', anchored(cssrc5, WH, '    if (false) return o.env;\n', 'red-old-road-no-whole'), 'red-old-road-no-whole');   // the whole half off
  process.env[HUB_SEC] = SEC_VAL;   // the green and its REDs side by side (starters of their own: one wait, not four)
  let oe, oer, oeb, oew; try { [oe, oer, oeb, oew] = await Promise.all([oldEnv(CS), oldEnv(CSr5), oldEnv(CSr5b), oldEnv(CSr5w)]); } finally { delete process.env[HUB_SEC]; }
  ok(cssrc5.split(ODE).length === 2 && cssrc5.split(WH).length === 2 && oe.st.direct && oe.r.code === 0 && /^PATH=/m.test(oe.r.stdout) && /^DISPLAY=:43$/m.test(oe.r.stdout) && !oe.r.stdout.includes(HUB_SEC) && !oe.r.stdout.includes(SEC_NAME)
    && oe.rb.code === 0 && /^DISPLAY=:44$/m.test(oe.rb.stdout) && !oe.rb.stdout.includes(BELT_SEC) && !oe.rb.stdout.includes(HUB_SEC) && oer.st.direct && oer.r.stdout.includes(HUB_SEC) && oeb.st.direct && !oeb.r.stdout.includes(HUB_SEC) && oeb.rb.stdout.includes(BELT_SEC)
    && oe.rw.code === 0 && oe.rw.stdout.includes(WHOLE_SEC) && !oe.rw.stdout.includes(HUB_SEC) && oew.st.direct && !oew.rw.stdout.includes(WHOLE_SEC),
    `the old road gives exactly the starter road's env: a site that hands none — PATH, DISPLAY=:43, no secret of the hub's (${oe.r.stdout.includes(HUB_SEC)}), the secret-shaped name refused (${oe.r.stdout.includes(SEC_NAME)}); a site that hands a NON-whole env (the desktop belt's shape: a cloud key in it) — DISPLAY=:44, the key not there (${oe.rb.stdout.includes(BELT_SEC)}); RED (the old road as released): the hub's secret (${oer.r.stdout.includes(HUB_SEC)}); RED (a site's own env read as given): the key (${oeb.rb.stdout.includes(BELT_SEC)}); a WHOLE env is given as built (its credential there: ${oe.rw.stdout.includes(WHOLE_SEC)}); RED (the whole half off): the credential lost (${!oew.rw.stdout.includes(WHOLE_SEC)})`);

  console.log('⑥ the shared module: desktop-display answers the same through the hub\'s starter as on its own (the daemon\'s road)');
  const cleanEnv = { PATH: process.env.PATH, HOME: process.env.HOME || '/' };
  const viaS = { ok: await beltSize(D, cleanEnv, xdpy, ':7'), bad: await beltSize(D, cleanEnv, xfail, ':7') };
  D.useStarter(null);
  const own = { ok: await beltSize(D, cleanEnv, xdpy, ':7'), bad: await beltSize(D, cleanEnv, xfail, ':7') };
  ok(viaS.ok.ok && viaS.ok.w === 1000 && viaS.ok.h === 507 && JSON.stringify(viaS.ok) === JSON.stringify(own.ok) && viaS.bad.ok === false && own.bad.ok === false && /xdpyinfo failed/.test(viaS.bad.why) && /xdpyinfo failed/.test(own.bad.why),
    `the belt's size read is the same object both ways (${viaS.ok.w}x${viaS.ok.h}); a tool that exits 3 fails both ways («${viaS.bad.why}» · «${own.bad.why}»)`, { viaS, own });
  // ⑥b the belt's OTHER sites (the window tree, the visible windows, the xrandr resize, the wmctrl / xdotool fit) and the port scan's
  // docker rung, one call each through a stand-in program: 0 starts from the main process; RED the tip's call lines planted back
  const STUBX = path.join(T, 'stub-x'); fs.writeFileSync(STUBX, '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  const beltAll = async (X) => {
    X.useStarter(S5);
    return counting(async () => {
      const o = { display: ':42', env: cleanEnv };
      await X.windowTree({ ...o, bins: { xwininfo: STUBX } });
      await X.viewableWindows({ ...o, bins: { xdotool: STUBX } });
      await X.setDisplaySize({ ...o, bins: { xrandr: STUBX }, w: 800, h: 600 });
      await X.applyWindowPlan({ ...o, bins: { xdotool: STUBX, wmctrl: STUBX }, plan: { main: 1, resize: { id: 1, framed: true, w: 800, h: 600 } } });
      await X.applyWindowPlan({ ...o, bins: { xdotool: STUBX, wmctrl: null }, plan: { main: 1, resize: { id: 1, w: 800, h: 600 } } });
    });
  };
  const rb0 = S5.stats().requests, b5 = await beltAll(D), rb = S5.stats().requests - rb0;
  const b5r = await beltAll(MC.load('src/desktop-display.js', editAnchor(dsrc, D_NEW, () => '  if (false) {\n    const envAdd = {};', "src/desktop-display.js"), 'red-belt-all'));
  ok(b5 === 0 && rb === 5 && b5r === 5, `the belt's other sites (a window tree, the visible windows, an xrandr resize, a wmctrl and an xdotool fit): ${b5} starts from the main process, ${rb} by the starter; RED (the tip's call line planted back): ${b5r}`);
  const P2_NEW = "      await this._enrichDocker(ports, (cmd) => starter.run('sh', ['-c', cmd], { timeoutMs: 6000, maxBuffer: 1024 * 1024, capture: true, envAdd: dockerEnv() }).then((r) => String(r.stdout || '')));";
  const P2_OLD = "      await this._enrichDocker(ports, (cmd) => new Promise((resolve) => require('child_process').execFile('sh', ['-c', cmd], { timeout: 6000, maxBuffer: 1024 * 1024 }, (e, so) => resolve(String(so || '')))));";
  const dockerRung = async (P) => { const pf = pfOf(P); mounts.push(pf); pf.detectLocal = async () => [{ port: 40001, proc: '' }]; CS.setChildStarter(S5); const r0 = S5.stats().requests; const n = await counting(() => pf.detect('__local__')); return { main: n, via: S5.stats().requests - r0 }; };
  const dk = await dockerRung({ PortForwardManager }), dkr = await dockerRung(MC.load('src/port-forward.js', editAnchor(psrc, P2_NEW, () => P2_OLD, "src/port-forward.js"), 'red-docker'));
  ok(psrc.split(P2_NEW).length === 2 && dk.main === 0 && dk.via >= 1 && dkr.main >= 1, `an anonymous listener: the docker / uid rungs' sh (${dk.via}) by the starter, ${dk.main} from the main process; RED (the tip's docker line planted back): ${dkr.main} from the main process`, { dk, dkr });
  // a call that is NOT the belt's (an unmount — a person's or an agent's act) starts as before even with the starter injected
  D.useStarter(S5);
  const fbin = path.join(T, 'fbin'); fs.mkdirSync(fbin, { recursive: true });
  fs.writeFileSync(path.join(fbin, 'fusermount3'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  const mi = path.join(T, 'mountinfo'); fs.writeFileSync(mi, `1 1 0:1 / ${path.join(T, 'mnt')} rw - fuse x rw\n`);
  let hits = null; const nb = await counting(async () => { hits = await D.unmountUnder(T, { env: { PATH: `${fbin}:${process.env.PATH}` }, mountinfo: mi }); });
  ok(nb === 1 && Array.isArray(hits) && hits.length === 1, `a call that is not the belt's (an unmount) is started as before: ${nb} start from this process — only the three timer sites ride the starter`);
  for (const gone of left) if (!await until(gone, 8000)) throw new Error('the harness: a child of ② is still there as the suite ends');
} finally {
  for (const pf of mounts) { try { clearInterval(pf._watch); } catch { } }
  delete process.env[SEC_NAME];
  CP.ChildProcess.prototype.spawn = realSpawn; CP.ChildProcess.prototype.kill = realKill;
  try { fs.rmSync(T, { recursive: true, force: true }); } catch { }
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
