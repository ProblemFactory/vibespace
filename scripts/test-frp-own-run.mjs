#!/usr/bin/env node
// A RELAY CLIENT THAT IS NOT THIS MANAGER'S OWN RUN IS NEVER JUDGED, RESTARTED NOR SIGNALLED (B-1217, 主开发 r1775, lane bl-machines-b).
// The relay folder (~/.vibespace/plugins/frp) is the HOME's: two instances under one home — a second instance beside the one that runs,
// a worktree hub started by hand — share its pid file, its log and its config; the release let the second one's login watch read the
// first one's client, restart it under ITS OWN identity, and take the first instance's published address away.
// Fast, in-process: the REAL plugin (src/plugins/frp.js create(h)) over a hand-made host in a temp folder; each relay client a
// STAND-IN — a link named frpc to a SHELL waiting in a builtin read on this suite's own FIFO (its command line says frpc; no child),
// started by this suite and ended by the pid and start it holds, at EVERY exit (its end, a throw, a signal); no relay, no net. WHY A
// SHELL (主开发 r1977's find on the daemon suite): a tool that checks its own name refuses to run as «frpc» (uutils' multicall tail).
//  ① the verdict (ownRunOf, read from the file): its own pid whose RECORDED BIRTH names it now ⇒ own (B-0bd4 U2 I: the one identity
//     road, the start token and the boot); another pid, a recycled pid, a start not read now, no start, an older build's start, a run
//     another data folder recorded (a copy of data/), no recorded run at all (the legacy flag retired) ⇒ not — RED the release's
//     ownRunOf verbatim; its own pid with no provable birth is UNPROVEN (unprovenRunOf), said in its own words
//  ② THE KILL LAW: stop() over another run's client leaves it alive and its pid file in place, said once; over its own run it ends
//     it — RED the release's stop (the pid file's client signalled); over its OWN pid whose run record holds no birth it
//     refuses (relay_run_unproven) and the client lives — RED the release's ownRunOf (by its pid alone) ends it
//  ③ THE WATCH: a manager whose watch was armed over its own run, the home's client now ANOTHER run's and the newest login line of
//     the home's log a refusal of the shared token: that client is never judged nor restarted (it lives; no trial stamped), said
//     once — over its OWN run the same line restarts it (the release's road, kept) — RED the release's watch (another run's ended)
//  ④ A FRESH INSTANCE (its data folder never started a client) over another instance's running client: a settings change and a
//     Stop never touch it — the Stop refused BY NAME (relay_held_elsewhere), the status «held elsewhere», not «running» — RED the
//     release's reading of «no recorded run» (its own): the other instance's client ended
//  ⑤ (its round, 主开发 r2175) a client LEFT BEHIND by an instance gone for good: Start refused by name; status says what holds it;
//     the person's take-over ends THAT process (a bystander lives) and starts its own; refused with nothing ended: a process that
//     moved, a reused pid (another start, or none sent), a pid-file process not this home's relay client, a start that cannot run —
//     RED the release's silent «running»; RED each guard cut
//  ⑥ a data folder moved behind a link, and one that no longer exists (the install moved): still its own — RED the path string;
//     the folders asked OFF THE LOOP, at the start, never per ask — RED a resolve per ask; «gone» by two answers a minute apart,
//     the second the plugin's own ask: another instance's folder missing once (a mount's gap) is not its own — RED one answer read
//     as gone; RED no confirming ask; RED the confirm lost behind an ask in flight; a gone folder that answers again is a path again —
//     RED gone kept; the login watch armed by
//     the answer that makes the run its own — RED never armed
//  ⑦ a take-over asked by anything but the person's press: refused, nothing touched — RED unattended
//  ⑧ (r2638) THE MINUTE NOBODY KNOWS: a settings change while its folder's answer is out is HELD and runs as one restart when the
//     answer makes the run its own (a moved install; a gone folder's minute) — RED the held restart never replayed; dropped when it
//     shows another instance's client (it lives, never restarted); a Stop in that minute is refused «not yet known» — RED the old words
//  (the reds plant the release's roads back together — stop()'s and start()'s guards each still cover the harm alone)
// Run: node scripts/test-frp-own-run.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
import { endId, idOf } from './lib/ends-by-identity.mjs';   // ⑫: the stand-ins this suite started, ended by their identity

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(20); } return !!fn(); };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'frp-own-run-'));
const PI = require(path.join(REPO, 'src/proc-identity.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/plugins/frp.js'), 'utf8');
const MC = mutantCopies('frp-own-run', REPO);
const SHELL = ['/usr/bin/dash', '/bin/dash', '/usr/bin/bash', '/bin/bash'].find((p) => fs.existsSync(p));   // never a multicall binary under another name
const BIN = path.join(T, 'bin'); fs.mkdirSync(BIN); fs.symlinkSync(SHELL, path.join(BIN, 'frpc'));   // the stand-in client
const HOLD = path.join(T, 'hold.fifo'); execFileSync('mkfifo', [HOLD], { stdio: 'ignore' });   // a FIFO no one writes: its open waits (an interruptible sleep)
const kids = new Set(), kidStarts = new Map();   // every stand-in this suite started, with the start it had
const client = async (conf = '') => { const c = spawn(path.join(BIN, 'frpc'), ['-c', 'read x < "$1"', 'frpc', HOLD, ...(conf ? [conf] : [])], { stdio: 'ignore' }); await new Promise((r) => c.once('spawn', r)); kids.add(c.pid); kidStarts.set(c.pid, PI.starttimeOf(c.pid)); return c.pid; };
const ours = (pid) => kidStarts.get(pid) != null && PI.starttimeOf(pid) === kidStarts.get(pid);   // the pid this suite holds, still that process
const endKids = () => { for (const pid of kids) { if (ours(pid)) { try { process.kill(pid, 'SIGKILL'); } catch { } } } };
process.on('exit', endKids);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => { endKids(); try { fs.rmSync(T, { recursive: true, force: true }); } catch { } process.kill(process.pid, sig); });
const alive = (pid) => { const st = PI.statOf(pid); return !!st && st[0] !== 'Z'; };
const said = []; const log0 = console.log, warn0 = console.warn;
console.log = (...a) => { said.push(a.map(String).join(' ')); log0(...a); }; console.warn = (...a) => { said.push(a.map(String).join(' ')); warn0(...a); };
const OTHER = (l) => l.includes('another instance holds this home\'s relay folder');
// a host as the plugin manager hands it (src/plugins.js): its folder, its record, nothing configured (no relay is ever reached)
const hostOf = (tag, rec) => { const dir = path.join(T, 'frp-' + tag); fs.mkdirSync(dir, { recursive: true }); return { dir, dataDir: path.join(T, 'data-' + tag), sealedDir: path.join(T, 'sealed-' + tag), vault: null, opts: {}, settings: () => ({}), writeSettings() { }, probeProto: async () => 'http', peek: () => rec, rec: () => rec, save() { }, notify() { } }; };
const REFUSED = "2026-11-21 23:00:00 [W] [client/service.go:319] connect to server error: token in login doesn't match token from configuration\n";
const SI = global.setInterval;
try {
  console.log('① the verdict: ownRunOf');
  const i = SRC.indexOf('function ownRunOf('), j = SRC.indexOf('\n}\n', i), i2 = SRC.indexOf('function unprovenRunOf('), j2 = SRC.indexOf('\n}\n', i2);
  if (i < 0 || j < i || i2 < 0 || j2 < i2) throw new Error('ownRunOf / unprovenRunOf moved');
  const OWN_TEXT = SRC.slice(i, j + 2);
  const { ownRunOf, unprovenRunOf } = new Function(`${OWN_TEXT}\n${SRC.slice(i2, j2 + 2)}\nreturn { ownRunOf, unprovenRunOf };`)();
  // the release's ownRunOf, VERBATIM (B-0bd4 U2 I retired its three «ours» answers) — the RED of the legs below and of ②'s unproven stop
  const RELEASE_OWN = "function ownRunOf(run, pid, startOf, { legacy = false, by = '', sameBy = null } = {}) {\n  if (!pid) return false;\n  if (!run || !run.pid) return !!legacy;\n  if (run.pid !== pid) return false;\n  if (run.by && by && !(sameBy ? sameBy(run.by, by) : run.by === by)) return false;\n  if (run.start == null) return true;\n  const st = startOf(pid);\n  return st == null || st === run.start;\n}\n";   // stale-pins: kept — the release's ownRunOf, planted by its RED on purpose
  const k0 = SRC.indexOf('function takeoverEnded('), k1 = SRC.indexOf('\n}\n', k0);   // r2329 (4): an unreadable entry is NOT ended
  if (k0 < 0 || k1 < k0) throw new Error('takeoverEnded moved');
  const endedOf = (text) => new Function(`${text}\nreturn takeoverEnded;`)();
  const TE = endedOf(SRC.slice(k0, k1 + 2)), TER = endedOf(anchored(SRC.slice(k0, k1 + 2), '  if (st === undefined) return false;\n', '  if (st === undefined) return true;\n', 'B-1217 an unreadable entry read as ended'));
  ok(TE(null, null, 5) === true && TE(undefined, null, 5) === false && TE(undefined, 5, 5) === false && TE(['Z'], 5, 5) === true && TE(['S'], 6, 5) === true && TE(['S'], 5, 5) === false && TE(['S'], null, 5) === false && TER(undefined, null, 5) === true,
    '① the take-over\'s end (r2329 (4)): no such process or a zombie or another start ⇒ ended; its stat or its start unreadable ⇒ NOT ended (unknown is never «it ended») — RED an unreadable entry read as ended');
  const vt = (v) => () => v, TOK = 'l5';   // the identity verdict the plugin's verdictOf answers (proc-identity tokenVerdict), a start token
  ok(ownRunOf({ pid: 10, start: TOK, bootId: 'b' }, 10, vt('same')) === true && ownRunOf({ pid: 10, start: TOK }, 11, vt('same')) === false && ownRunOf({ pid: 10, start: TOK }, 10, vt('pid-recycled')) === false
    && ownRunOf({ pid: 10, start: TOK }, 10, vt('unknown')) === false && ownRunOf({ pid: 10 }, 10, vt('same')) === false && ownRunOf({ pid: 10, start: 5 }, 10, vt('same')) === false
    && ownRunOf({ pid: 10, start: 5 }, 10, vt('unknown'), { startNowOf: () => 5 }) === true && ownRunOf({ pid: 10, start: 5 }, 10, vt('same'), { startNowOf: () => 6 }) === false && ownRunOf({ pid: 10, start: 5 }, 10, vt('same'), { startNowOf: () => null }) === false
    && ownRunOf(null, 10, vt('same')) === false && ownRunOf({ pid: 10, start: TOK }, 0, vt('same')) === false
    && ownRunOf({ pid: 10, start: TOK, by: '/a/data' }, 10, vt('same'), { by: '/b/data' }) === false && ownRunOf({ pid: 10, start: TOK, by: '/a/data' }, 10, vt('same'), { by: '/a/data' }) === true
    && ownRunOf({ pid: 10, start: TOK, by: '/a/data' }, 10, vt('same'), { by: '/b/data', sameBy: () => true }) === true && ownRunOf({ pid: 10, start: TOK, by: '/a/data' }, 10, vt('same'), { by: '/b/data', sameBy: () => false }) === false,
    '① «ours» ONLY for its own pid whose RECORDED BIRTH names it now (B-0bd4 U2 I): its start token judged same, or an older build\'s raw start time equal to the one read now; another pid, a recycled pid, a start not read now, no start, no run at all ⇒ not; a run another data folder recorded ⇒ not');
  ok(unprovenRunOf({ pid: 10 }, 10, vt('same')) === true && unprovenRunOf({ pid: 10, start: TOK }, 10, vt('unknown')) === true && unprovenRunOf(null, 10, vt('same'), { wanted: true }) === true
    && unprovenRunOf(null, 10, vt('same')) === false && unprovenRunOf({ pid: 10, start: TOK }, 10, vt('same')) === false && unprovenRunOf({ pid: 11 }, 10, vt('same')) === false && unprovenRunOf({ pid: 10, by: '/a' }, 10, vt('same'), { by: '/b' }) === false,
    '① UNPROVEN, said in its own words: the pid its record names with no birth that names it now, or no record where an older build left the service wanted; never another pid nor another folder\'s run');
  const relOwn = new Function(`${RELEASE_OWN}return ownRunOf;`)();
  ok(relOwn(null, 10, () => 5, { legacy: true }) === true && relOwn({ pid: 10 }, 10, () => 6) === true && relOwn({ pid: 10, start: 5 }, 10, () => null) === true,
    'RED: the release\'s ownRunOf answered «ours» for no run (the legacy flag), for a run with no start, and for a start not read now — each «not ours» above');

  console.log('② the kill law: stop()');
  const stopOver = async (FRP, tag, { own }) => {
    const rec = { enabled: false }, h = hostOf(tag, rec), v = FRP.create(h);
    const pid = await client(); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(pid));
    rec.frpcRun = own === 'unproven' ? { pid, at: Date.now() } : own ? { pid, at: Date.now(), start: PI.startToken(pid), bootId: PI.bootToken() } : { pid: 999999, at: Date.now() - 3600e3, start: 1 };   // unproven: its pid with no birth (B-0bd4 U2 I)
    const s0 = said.filter(OTHER).length, codes = [];
    for (let k = 0; k < 2; k++) { try { v.stop(); codes.push('stopped'); } catch (e) { codes.push(e && e.code); } }   // pressed twice: said ONCE
    await until(() => !alive(pid), own === true || FRP !== FRP_REAL ? 2000 : 150);   // its round: its own end waited on (the fact); over another's, a short look
    return { alive: alive(pid), pidFile: fs.existsSync(path.join(h.dir, 'frpc.pid')), saidOther: said.filter(OTHER).length - s0, codes: codes.join(' ') };
  };
  const FRP = require(path.join(REPO, 'src/plugins/frp.js')), FRP_REAL = FRP;
  const sOther = await stopOver(FRP, 'stop-other', { own: false }), sOwn = await stopOver(FRP, 'stop-own', { own: true });
  // B-0bd4 U2 (I): ITS OWN pid with a run record that holds no birth — never signalled, refused in its own words (the way out taught)
  const sUnp = await stopOver(FRP, 'stop-unproven', { own: 'unproven' });
  const RELOWN = MC.load('src/plugins/frp.js', anchored(SRC, OWN_TEXT, RELEASE_OWN, 'B-0bd4 U2 the release\'s ownRunOf'), 'rel-own');
  const sUnpR = await stopOver(RELOWN, 'stop-unproven-red', { own: 'unproven' });
  ok(sUnp.alive && sUnp.pidFile && sUnp.codes === 'relay_run_unproven relay_run_unproven' && !sUnpR.alive,
    `② its OWN pid whose run record holds no birth: stop() refuses (${sUnp.codes}), the client lives (${sUnp.alive}) and its pid file stays (${sUnp.pidFile}) — RED the release's ownRunOf (by its pid alone) ends it (${!sUnpR.alive})`, { sUnp, sUnpR });
  const RELSTOP = MC.load('src/plugins/frp.js', anchored(SRC, '        const any = frpDaemonPid(), pid = ownRunPid();', '        const any = frpDaemonPid(), pid = any;', 'B-1217 the release\'s stop'), 'rel-stop');
  const sOtherR = await stopOver(RELSTOP, 'stop-other-red', { own: false });
  ok(sOther.alive && sOther.pidFile && sOther.saidOther === 1 && sOther.codes === 'relay_held_elsewhere relay_held_elsewhere' && !sOwn.alive && !sOwn.pidFile && sOwn.codes.startsWith('stopped') && !sOtherR.alive,
    `② THE KILL LAW: stop() over ANOTHER run's client leaves it alive (${sOther.alive}) and its pid file in place (${sOther.pidFile}), refused BY NAME (${sOther.codes}), said once (${sOther.saidOther}); over its own run it ends it (${!sOwn.alive}) — RED the release's stop: another run's client signalled (${!sOtherR.alive})`, { sOther, sOwn, sOtherR });

  console.log('③ the watch over a home whose client is now another run\'s');
  let ticks = 0;
  const wHeld = [];   // its third read: each case's watch ended with its case (a refused Stop leaves the watch it never touched)
  global.setInterval = (fn, ms, ...a) => { if (ms !== 60e3) return SI(fn, ms, ...a); const t = SI((...x) => { ticks++; fn(...x); }, 50, ...a); wHeld.push(t); return t; };   // the plugin's 60-s login watch, quick, its ticks counted
  const watchOver = async (FRPm, tag, { own }) => {
    const rec = { enabled: false, frpcIdentity: 'instance', frpcKnock: true, frpcLogFrom: 0 }, h = hostOf(tag, rec), v = FRPm.create(h);
    const mine = await client(); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(mine));
    rec.frpcRun = { pid: mine, at: Date.now(), start: PI.startToken(mine), bootId: PI.bootToken() };
    v.bootReplay();   // a frpc a previous life started: its login is watched again (its own run)
    let pid = mine;
    if (!own) {   // another instance under this home: its client replaces this one's (a stop of its own, a start of its own)
      if (ours(mine)) { try { process.kill(mine, 'SIGKILL'); } catch { } } await until(() => !alive(mine));   // this suite's own stand-in, by its held pid and start
      pid = await client(); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(pid));
    }
    fs.appendFileSync(path.join(h.dir, 'frpc.log'), REFUSED);   // the newest login line in the home's log: the shared token refused
    const s0 = said.filter(OTHER).length;
    const t0 = ticks; await until(() => ticks >= t0 + 5 && (rec.knockTrialAt == null || !alive(pid)), 3000);   // its round: ten ticks of the watch counted, and a restart's end waited on (never a fixed sleep)
    const r = { alive: alive(pid), trial: rec.knockTrialAt != null, saidOther: said.filter(OTHER).length - s0 };
    try { v.stop(); } catch { }   // (over another run: refused by name — ②)
    for (const t of wHeld.splice(0)) clearInterval(t);
    return r;
  };
  const wOther = await watchOver(FRP, 'watch-other', { own: false }), wOwn = await watchOver(FRP, 'watch-own', { own: true });
  const RELWATCH = MC.load('src/plugins/frp.js', [
    ["      if (!ownRunPid() || !['instance', 'cluster'].includes(p.frpcIdentity)) { endDrop(); return null; }", "      if (!frpDaemonPid() || !['instance', 'cluster'].includes(p.frpcIdentity)) { endDrop(); return null; }"],   // stale-pins: kept (the release's road, planted back in the red control)
    ['      if (frpDaemonPid() && !ownRunPid()) { heldRestart(opts, why); return Promise.resolve(); }   // B-1217: another instance\'s run is never restarted from here; r2638: one whose owner is not yet known — held\n', ''],
    ['        const any = frpDaemonPid(), pid = ownRunPid();', '        const any = frpDaemonPid(), pid = any;'],
    ['        if (ownRunPid()) watchLogin(true);', '        if (frpDaemonPid()) watchLogin(true);'],   // stale-pins: kept (the release's road, planted back in the red control)
  ].reduce((s, [a, b], k) => anchored(s, a, b, `B-1217 the release's watch ${k + 1}`), SRC), 'rel-watch');
  const wOtherR = await watchOver(RELWATCH, 'watch-other-red', { own: false });
  global.setInterval = SI;
  ok(wOther.alive && !wOther.trial && wOther.saidOther === 1 && !wOwn.alive && wOwn.trial && !wOtherR.alive && wOtherR.trial,
    `③ THE WATCH: the home's client is now ANOTHER run's and its log's newest login line refuses the shared token: never judged nor restarted — it lives (${wOther.alive}), no trial stamped (${!wOther.trial}), said once (${wOther.saidOther}); over its OWN run the same line restarts it (the release's road kept: ended ${!wOwn.alive}, trial ${wOwn.trial}) — RED the release's watch: another instance's client ended (${!wOtherR.alive}), a trial stamped on this record (${wOtherR.trial})`,
    { wOther, wOwn, wOtherR });

  console.log('④ a fresh instance over another instance\'s client');
  const freshOver = async (FRPm, tag) => {
    const rec = { enabled: false }, h = hostOf(tag, rec), v = FRPm.create(h);   // its data folder never started a client: no run, no desiredUp
    const pid = await client(); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(pid));
    v.applySettings(); await until(() => !alive(pid), FRPm === FRP ? 300 : 2000);   // a relay row saved on this instance (the release: stop, then a start 800 ms later) — its end waited on
    let code = 'stopped'; try { v.stop(); } catch (e) { code = e && e.code; }
    await until(() => !alive(pid), 150);
    let st = {}; try { st = v.status(); } catch { }
    return { alive: alive(pid), code, held: !!st.heldElsewhere, running: !!st.running };
  };
  const fr = await freshOver(FRP, 'fresh');
  const RELFRESH = MC.load('src/plugins/frp.js', anchored(SRC, '  if (!pid || !run || !run.pid || run.pid !== pid) return false;\n', '  if (!pid) return false;\n  if (!run || !run.pid) return true;\n  if (run.pid !== pid) return false;\n', 'B-1217 the release\'s reading of no recorded run'), 'rel-fresh');   // B-0bd4 U2: its anchor moved with the line
  const frR = await freshOver(RELFRESH, 'fresh-red');
  ok(fr.alive && fr.code === 'relay_held_elsewhere' && fr.held && !fr.running && !frR.alive,
    `④ a FRESH instance (no run of its own) over another instance's client: a settings change and a Stop never touch it (it lives: ${fr.alive}); the Stop refused by name (${fr.code}); the status «held elsewhere» (${fr.held}), not «running» (${fr.running}) — RED «no recorded run» read as its own (the release): the other instance's client ended (${!frR.alive})`, { fr, frR });

  console.log('⑤ a client left behind by an instance gone for good (its round, 主开发 r2175)');
  // this instance's own client is gone; the pid file names a client another instance (a worktree hub, ended since) left behind:
  // Start is refused BY NAME; status says WHAT holds it; the person's take-over ends THAT process only (a bystander lives) and then
  // starts this instance's own. Each guard of the take-over on its own home, each with its own red: a process that moved since the
  // page read it, the same pid with another start (a reused pid), no start sent, a pid-file process that is not this home's relay
  // client, a start that cannot run (refused before anything is ended)
  const homeOf = async (FRPm, tag) => {
    const rec = { enabled: false, desiredUp: true }, h = hostOf(tag, rec), v = FRPm.create(h);
    rec.frpcRun = { pid: 999999, at: Date.now() - 3600e3, start: 1, by: path.resolve(h.dataDir) };   // its own run: gone
    const conf = path.join(h.dir, 'frpc.toml');
    const other = await client(conf); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(other));
    let started = 0; const realStart = v.start;
    v.canStart = () => null; v.start = () => { started++; return { starting: true }; };   // this home has no relay: its own start stood in
    return { rec, h, v, conf, other, realStart, started: () => started };
  };
  const take = async (H, args) => { try { const r = await H.v.takeOver({ press: true, ...args }); return r && r.tookOver ? 'took' : 'other'; } catch (e) { return (e && e.code) || 'threw'; } };
  const heldOf = (H) => H.v.status().held || {};
  const startOf0 = (H) => { try { const r = H.realStart(); return r && r.running ? 'running' : 'started'; } catch (e) { return (e && e.code) || 'threw'; } };
  const A = await homeOf(FRP, 'left'), startCode = startOf0(A), stA = A.v.status(), bystander = await client(A.conf);
  const caseMoved = async (M, tag) => { const H = await homeOf(M, tag), hd = heldOf(H), to = await client(H.conf); fs.writeFileSync(path.join(H.h.dir, 'frpc.pid'), String(to)); const code = await take(H, { pid: hd.pid, start: hd.start }); await until(() => !alive(to), M === FRP ? 100 : 2000); return { code, lives: alive(to) }; };
  const caseStart = async (M, tag) => { const H = await homeOf(M, tag), hd = heldOf(H); const code = await take(H, { pid: hd.pid, start: hd.start + 1 }), none = M === FRP ? await take(H, { pid: hd.pid }) : 'n/a'; await until(() => !alive(H.other), M === FRP ? 100 : 2000); return { code, none, lives: alive(H.other) }; };
  const caseKind = async (M, tag) => { const H = await homeOf(M, tag), not = await client(); fs.writeFileSync(path.join(H.h.dir, 'frpc.pid'), String(not)); const hd = heldOf(H); const code = await take(H, { pid: hd.pid, start: hd.start }); await until(() => !alive(not), M === FRP ? 100 : 2000); return { code, lives: alive(not) }; };
  const caseCannot = async (M, tag) => { const H = await homeOf(M, tag); H.v.canStart = () => Object.assign(new Error('a revoked identity'), { code: 'relay_revoked' }); const hd = heldOf(H); const code = await take(H, { pid: hd.pid, start: hd.start }); await until(() => !alive(H.other), M === FRP ? 100 : 2000); return { code, lives: alive(H.other) }; };
  const mv = await caseMoved(FRP, 'left-moved'), sx = await caseStart(FRP, 'left-start'), kd = await caseKind(FRP, 'left-kind'), cn = await caseCannot(FRP, 'left-cannot');
  const aTook = await take(A, { pid: stA.held && stA.held.pid, start: stA.held && stA.held.start }); await until(() => !alive(A.other), 2000);
  const cut1 = (a, b, label, tag) => MC.load('src/plugins/frp.js', anchored(SRC, a, b, label), tag);
  const OLDSTART = cut1('        { const hn = heldNow(); if (hn.any) { if (hn.own) return { running: true }; throw heldRefusal(); } }\n', '        if (frpDaemonPid()) { ownRunPid(); return { running: true }; }\n', 'B-1217 the release\'s silent «running»', 'old-start');   // stale-pins: kept (a red control plants the old road back)
  const startR = startOf0(await homeOf(OLDSTART, 'left-red-start'));
  const mvR = await caseMoved(MC.load('src/plugins/frp.js', [   // the whole re-read cut (its pid AND its start: either alone refuses a moved process)
    ['        if (!pid || pid !== Number(askedPid) || askedStart == null) throw moved();\n', '        if (!pid || askedStart == null) throw moved();\n'],
    ['        if (start == null || start !== Number(askedStart)) throw moved();\n', '        if (start == null) throw moved();\n'],
  ].reduce((t, [x, y], k) => anchored(t, x, y, `B-1217 the take-over's process not read again ${k + 1}`), SRC), 'no-reread'), 'left-red-pid');
  const sxR = await caseStart(cut1('        if (start == null || start !== Number(askedStart)) throw moved();\n', '        if (start == null) throw moved();\n', 'B-1217 the take-over\'s start not read again', 'no-start'), 'left-red-start2');
  const kdR = await caseKind(cut1('        if (!isRelayClient(pid)) throw Object.assign(new Error(\'the process the relay\\\'s pid file names is not this home\\\'s relay client — nothing was ended\'), { code: \'relay_takeover_not_relay\' });   // r2329 (2): its own words\n', '', 'B-1217 the take-over\'s kind not read again', 'no-kind'), 'left-red-kind');
  const cnR = await caseCannot(cut1("        const no = verbs.canStart(); if (no) throw no;   // its read (S2): what start() would refuse is said BEFORE anything is ended\n", '', 'B-1217 the take-over ends before asking its start', 'no-pre'), 'left-red-pre');
  ok(startCode === 'relay_held_elsewhere' && stA.heldElsewhere && stA.held && stA.held.pid === A.other && !!stA.held.since
    && mv.code === 'relay_takeover_moved' && mv.lives && sx.code === 'relay_takeover_moved' && sx.none === 'relay_takeover_moved' && sx.lives
    && kd.code === 'relay_takeover_not_relay' && kd.lives && cn.code === 'relay_revoked' && cn.lives
    && aTook === 'took' && !alive(A.other) && alive(bystander) && A.started() === 1
    && startR === 'running' && !mvR.lives && !sxR.lives && !kdR.lives && !cnR.lives,
    `⑤ a client LEFT BEHIND by an instance gone for good: Start refused by name (${startCode}); the card's facts say what holds it (pid ${stA.held && stA.held.pid}); the person's take-over ends THAT process (${!alive(A.other)}) and no other (a bystander lives: ${alive(bystander)}), then starts its own (${A.started()}); refused, nothing ended: a process that moved (${mv.code}), the same pid with another start or none sent (${sx.code}, ${sx.none}), a pid-file process that is not this home's relay client (${kd.code}), a start that cannot run (${cn.code}) — RED each guard cut: the release's silent «running» (${startR}); the moved process (${!mvR.lives}), the reused pid (${!sxR.lives}), the stranger (${!kdR.lives}) and a client ended for a start that cannot run (${!cnR.lives})`,
    { startCode, mv, sx, kd, cn, aTook, startR, mvR, sxR, kdR, cnR });

  console.log('⑥ a data folder moved (behind a link; the install moved): still its own');
  const REAL_AGAIN = 60e3, dn0 = Date.now;
  const movedFolder = async (FRPm, tag, how) => {
    const rec = { enabled: false }, h = hostOf(tag, rec);
    const pid = await client(); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(pid));
    const real0 = path.join(T, 'data-real-' + tag); fs.mkdirSync(real0);
    const there = path.join(T, (how === 'gap' ? 'gap-' : 'gone-') + tag, 'data');
    if (how === 'link') {   // recorded at its old real place; the folder moved to a new one and the old path is now a link to it
      rec.frpcRun = { pid, at: Date.now(), start: PI.startToken(pid), bootId: PI.bootToken(), by: real0 };
      const real1 = path.join(T, 'data-nvme-' + tag); fs.renameSync(real0, real1); fs.symlinkSync(real1, real0); h.dataDir = real1;
    } else {   // gone: the install moved or was renamed (later a folder appears at that path again); gap: ANOTHER instance's folder (a copy of data/ seeded from it) missing at the first answer — its mount's gap — and back a minute later
      rec.frpcRun = { pid, at: Date.now(), start: PI.startToken(pid), bootId: PI.bootToken(), by: there }; h.dataDir = real0;
    }
    const rp0 = fs.promises.realpath, SI1 = global.setInterval, ST1 = global.setTimeout, held = [], minute = [];
    let asks = 0, settled = 0, ahead = 0, armed = 0;
    fs.promises.realpath = (...a) => { asks++; return rp0(...a).finally(() => { settled++; }); };   // its reads: every resolve counted — each off the loop
    Date.now = () => dn0() + ahead;
    global.setInterval = (fn, ms, ...a) => { if (ms === 60e3) armed++; const t = SI1(fn, ms === 60e3 ? 3600e3 : ms, ...a); if (ms === 60e3) held.push(t); return t; };   // the login watch counted, never ticking here
    global.setTimeout = (fn, ms, ...a) => (ms === REAL_AGAIN ? (minute.push(fn), { unref() { } }) : ST1(fn, ms, ...a));   // the plugin's own confirming ask: run when the suite lets a minute pass
    try {
      const v = FRPm.create(h), atCreate = asks;
      const aMinute = async (busy) => { ahead += REAL_AGAIN + 1000; if (busy) v.status(); for (const f of minute.splice(0)) f(); v.status(); await until(() => settled === asks, 2000); };   // a minute passes without waiting one (busy: a status asks first — the confirm follows the ask in flight)
      v.bootReplay();   // before any answer: the record's folder needs one — the answer that makes the run its own arms its watch
      await until(() => settled === asks, 2000);
      const first = v.status(), a0 = asks;
      for (let k = 0; k < 20; k++) v.status();
      const perAsk = asks - a0;
      if (how === 'gap') fs.mkdirSync(there, { recursive: true });
      await aMinute(how === 'gone');
      const later = v.status();
      let again = null;
      if (how === 'gone') { fs.mkdirSync(there, { recursive: true }); await aMinute(); again = v.status(); }   // a folder at that path again: a path, never kept as gone
      return { firstOwn: !!first.running, firstHeld: !!first.heldElsewhere, own: !!later.running, held: !!later.heldElsewhere, again: again && !!again.running, atCreate, perAsk, armed };
    } finally { fs.promises.realpath = rp0; Date.now = dn0; global.setInterval = SI1; global.setTimeout = ST1; for (const t of held) clearInterval(t); }
  };
  const mvL = await movedFolder(FRP, 'mv-link', 'link'), mvG = await movedFolder(FRP, 'mv-gone', 'gone'), mvP = await movedFolder(FRP, 'mv-gap', 'gap');
  const BYSTRING = MC.load('src/plugins/frp.js', anchored(SRC, '  if (run.by && by && !(sameBy ? sameBy(run.by, by) : run.by === by)) return false;\n', '  if (run.by && by && run.by !== by) return false;\n', 'B-1217 its own by the path string'), 'by-string');   // stale-pins: kept (a red control plants the old road back)
  const mvLR = await movedFolder(BYSTRING, 'mv-link-red', 'link'), mvGR = await movedFolder(BYSTRING, 'mv-gone-red', 'gone');
  const ASKLINE = "      if (typeof k.v !== 'string' && !k.p && (confirm || !k.at || Date.now() - k.at >= REAL_AGAIN_MS)) {";
  const mvPR = await movedFolder(MC.load('src/plugins/frp.js', anchored(SRC, ASKLINE, '      if (true) {', 'B-1217 a resolve per ask'), 'per-ask'), 'mv-link-perask', 'link');
  const mvOR = await movedFolder(MC.load('src/plugins/frp.js', anchored(SRC, '          else if (k.v === null || (confirm && k.gone === 1)) k.v = null;', '          else if (true) k.v = null;', 'B-1217 one answer read as gone'), 'one-gone'), 'mv-gap-onegone', 'gap');
  const mvCR = await movedFolder(MC.load('src/plugins/frp.js', anchored(SRC, ' const t = setTimeout(() => realOf(p, true), REAL_AGAIN_MS); if (t && t.unref) t.unref(); }', ' }', 'B-1217 no confirming ask'), 'no-confirm'), 'mv-gone-noconfirm', 'gone');
  const mvNR = await movedFolder(MC.load('src/plugins/frp.js', anchored(SRC, ASKLINE, "      if (k.v === undefined && !k.p && (confirm || !k.at || Date.now() - k.at >= REAL_AGAIN_MS)) {", 'B-1217 gone kept'), 'gone-kept'), 'mv-gone-kept', 'gone');
  const mvAR = await movedFolder(MC.load('src/plugins/frp.js', anchored(SRC, '        if (booted && !watch && ownRunPid()) watchLogin(true);\n', '', 'B-1217 the answer arms nothing'), 'no-arm'), 'mv-link-noarm', 'link');
  const mvBR = await movedFolder(MC.load('src/plugins/frp.js', anchored(SRC, '      if (confirm && k.p) { k.p.then(() => realOf(p, true)); return k.v; }', '      if (confirm && k.p) return k.v;', 'B-1217 the confirm lost behind an ask'), 'confirm-lost'), 'mv-gone-busy', 'gone');
  ok(mvL.firstOwn && mvL.own && !mvL.held && !mvG.firstOwn && mvG.firstHeld && mvG.own && !mvG.held && mvG.again === false && !mvP.firstOwn && !mvP.own && mvP.held && !mvLR.own && mvLR.held && !mvGR.own
    && mvL.atCreate === 2 && mvL.perAsk === 0 && mvG.perAsk === 0 && mvPR.perAsk >= 20 && mvOR.firstOwn && !mvCR.own && !mvBR.own && mvNR.again === true && mvL.armed === 1 && mvG.armed === 1 && mvP.armed === 0 && mvAR.armed === 0,
    `⑥ «its own» never hangs on a path string: a data folder moved behind a link (${mvL.own}) and a recorded folder that no longer exists — the install moved — still own their client (${mvG.own}), the gone one by TWO answers a minute apart, the second the plugin's own ask (one answer: ${mvG.firstHeld ? 'held elsewhere' : 'its own'}); a folder at that path again is a path again (${mvG.again === false ? 'not its own' : 'its own'}); ANOTHER instance's folder missing at the first answer and back a minute later (a mount's gap) is never its own (${!mvP.firstOwn}, ${!mvP.own}) — RED the path string decides: held elsewhere over its own (${mvLR.held}, ${!mvGR.own}); the two folders asked off the loop at the start (${mvL.atCreate}) and none in twenty status reads (${mvL.perAsk}, ${mvG.perAsk}) — RED a resolve per ask: ${mvPR.perAsk}; RED one answer read as gone: another instance's client taken for its own (${mvOR.firstOwn}); RED no confirming ask: the moved install's client never its own (${!mvCR.own}); the confirm that comes while an ask is in flight follows it — RED it lost (${!mvBR.own}); RED gone kept: a folder back still read as gone (${mvNR.again}); the login watch armed by the answer that makes the run its own (${mvL.armed}, ${mvG.armed}; another's: ${mvP.armed}) — RED never armed (${mvAR.armed})`, { mvL, mvG, mvP, mvLR, mvGR, mvPR, mvOR, mvCR, mvBR, mvNR, mvAR });

  console.log('⑧ the minute nobody knows (r2638): a restart asked meanwhile is held, then runs or is dropped; a Stop says «not yet known»');
  const unknownMinute = async (FRPm, tag, how) => {
    const rec = { enabled: false }, h = hostOf(tag, rec);
    const pid = await client(); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(pid));
    const real0 = path.join(T, 'data-real-' + tag); fs.mkdirSync(real0);
    const there = path.join(T, (how === 'gap' ? 'gap-' : 'gone-') + tag, 'data');
    if (how === 'link') {   // a moved install: the record's old real place is now a link to the new one
      rec.frpcRun = { pid, at: Date.now(), start: PI.startToken(pid), bootId: PI.bootToken(), by: real0 };
      const real1 = path.join(T, 'data-nvme-' + tag); fs.renameSync(real0, real1); fs.symlinkSync(real1, real0); h.dataDir = real1;
    } else { rec.frpcRun = { pid, at: Date.now(), start: PI.startToken(pid), bootId: PI.bootToken(), by: there }; h.dataDir = real0; }   // gone: its own; gap: another instance's, back later
    const rp0 = fs.promises.realpath, ST1 = global.setTimeout, minute = [];
    let asks = 0, settled = 0, ahead = 0, starts = 0;
    fs.promises.realpath = (...a) => { asks++; return rp0(...a).finally(() => { settled++; }); };
    Date.now = () => dn0() + ahead;
    global.setTimeout = (fn, ms, ...a) => (ms === REAL_AGAIN ? (minute.push(fn), { unref() { } }) : ST1(fn, ms, ...a));
    try {
      const v = FRPm.create(h);
      v.start = () => { starts++; return { starting: true }; };   // this home has no relay: the restart's own start counted, nothing spawned
      const stop0 = v.stop; let stops = 0; v.stop = (...a) => { stops++; return stop0.apply(v, a); };   // its read: every stop counted exactly (the held restart's own, and this leg's one press)
      if (how !== 'link') await until(() => settled === asks, 2000);   // gone / gap: the first answer («gone once») — still nobody knows
      v.applySettings();   // a settings change in THE MINUTE: held (the link's answer is not back yet; the gone folder answered once)
      let stopCode = 'stopped'; try { v.stop(); } catch (e) { stopCode = e && e.code; }   // a Stop in it: refused by name, the client lives
      const s0 = starts, aliveMid = alive(pid);
      if (how === 'gap') fs.mkdirSync(there, { recursive: true });   // another instance's folder answers again: a path that is not this one's
      if (how === 'link') await until(() => settled === asks, 2000);
      else { ahead += REAL_AGAIN + 1000; for (const f of minute.splice(0)) f(); await until(() => settled === asks, 2000); }   // the plugin's own confirming ask, a minute later
      const replayed = stops > 1;   // the held restart's stop runs in the answer's own turn (realSettled → restartSoon), counted exactly — beside this leg's one press
      if (replayed) await until(() => starts > 0, 3000);   // its start follows the client's end — a fact
      return { stopCode, s0, aliveMid, replayed, stops, starts, alive: alive(pid) };
    } finally { fs.promises.realpath = rp0; Date.now = dn0; global.setTimeout = ST1; }
  };
  const umL = await unknownMinute(FRP, 'um-link', 'link'), umG = await unknownMinute(FRP, 'um-gone', 'gone'), umP = await unknownMinute(FRP, 'um-gap', 'gap');
  const umLR = await unknownMinute(MC.load('src/plugins/frp.js', anchored(SRC, "        if (heldFor) { const w = ownWait; ownWait = null;", "        if (false) { const w = ownWait; ownWait = null;", 'B-1217 the held restart never replayed'), 'no-replay'), 'um-link-red', 'link');
  const umWR = await unknownMinute(MC.load('src/plugins/frp.js', anchored(SRC, "    const heldRefusal = () => (ownUnknown() ? unknownRefusal() :", "    const heldRefusal = () => (false ? unknownRefusal() :", 'B-1217 the old words in the minute'), 'old-words'), 'um-gone-red', 'gone');
  ok(umL.stopCode === 'relay_owner_unknown' && umL.aliveMid && umL.s0 === 0 && umL.starts === 1 && umG.stopCode === 'relay_owner_unknown' && umG.s0 === 0 && umG.starts === 1
    && umL.stops === 2 && umG.stops === 2 && umP.stopCode === 'relay_owner_unknown' && umP.stops === 1 && umP.starts === 0 && umP.alive && umLR.stops === 1 && umLR.starts === 0 && umWR.stopCode === 'relay_held_elsewhere',
    `⑧ THE MINUTE NOBODY KNOWS: a settings change while the folder's answer is out is held (no start then: ${umL.s0}, ${umG.s0}) and runs as ONE restart when the answer makes the run its own — a moved install (${umL.starts}), a gone folder's minute (${umG.starts}); dropped when it shows ANOTHER instance's client (${umP.starts} starts, it lives: ${umP.alive}); a Stop in that minute is refused «not yet known» (${umL.stopCode}) and the client lives (${umL.aliveMid}) — RED the held restart never replayed (${umLR.starts}); RED the old words in the minute (${umWR.stopCode})`, { umL, umG, umP, umLR, umWR });

  console.log('⑦ a take-over asked by anything but the person\'s press: refused');
  const notPressed = async (FRPm, tag) => {
    const rec = { enabled: false }, h = hostOf(tag, rec), v = FRPm.create(h);
    const other = await client(path.join(h.dir, 'frpc.toml')); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(other));
    v.canStart = () => null; v.start = () => ({ starting: true });   // this home has no relay: only the press decides here
    let code = 'took'; try { await v.takeOver({ pid: other, start: PI.starttimeOf(other) }); } catch (e) { code = e && e.code; }
    await until(() => !alive(other), FRPm === FRP ? 150 : 2000);
    return { code, alive: alive(other) };
  };
  const np = await notPressed(FRP, 'np');
  const NOPRESS = MC.load('src/plugins/frp.js', anchored(SRC, "        if (press !== true) throw Object.assign(new Error('only a person\\'s own press takes the relay over'), { code: 'relay_takeover_refused' });\n", '', 'B-1217 the take-over unattended'), 'no-press');
  const npR = await notPressed(NOPRESS, 'np-red');
  const WIRE = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8'), WO = require(path.join(REPO, 'src/write-origin.js'));
  const PUI = fs.readFileSync(path.join(REPO, 'src/lib/plugins-ui.js'), 'utf8'), RAIL = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-rail.js'), 'utf8'), SMX = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8'), SJS = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), IURL = fs.readFileSync(path.join(REPO, 'src/server/instance-url.js'), 'utf8');
  const page = PUI.includes("await api('takeover', { body: JSON.stringify({ pid: p.held.pid, start: p.held.start }) });") && PUI.includes(": p.held.since ? t('This ends the relay client {pid} — running since {since} — that another VibeSpace in this home started. If that VibeSpace is still running, its public addresses stop until it starts its own again.', { pid: p.held.pid, since: when(p.held.since, { words: true }) })")
    && PUI.includes("c === 'relay_takeover_not_relay' ? t(") && PUI.includes("c === 'relay_revoked' ? t(") && PUI.includes("c === 'relay_owner_unknown' ? t(")
    && PUI.includes('            if (canRun && p.held.start != null) f.append(take);') && PUI.includes("else if (canRun) f.append(document.createTextNode(t('This process’s start time could not be read, so it cannot be told from a later process with the same number — end process {pid} yourself")   // its read: no start read, no take-over offered (the press could never pass)
    && (RAIL.split('showToast(relayRefusalWords(r)').length - 1) === 2 && SMX.includes('throw new Error(relayRefusalWords(r2))')
    && (SJS.split('portForwards.publish(String(req.params.id)').length - 1) === 1 && SJS.includes("res.status(e.status || 400).json({ error: e.message, ...(e && e.code ? { code: e.code } : {}) }); }   // B-1217: the relay's code (the page words it)")
    && (IURL.split('...(e && e.code ? { code: e.code } : {})').length - 1) === 2;
  ok(np.code === 'relay_takeover_refused' && np.alive && !npR.alive && page && WIRE.includes('plugins.takeOver(req.params.id, { pid: b.pid, start: b.start, press: true })') && (WIRE.split('plugins.takeOver(').length - 1) === 1 && WIRE.includes("const why = require('../write-origin.js').ownerPageWhy(req);") && WO.ownerPageWhy({ headers: {}, socket: {} }) !== null && WO.ownerPageWhy({ headers: { authorization: 'Bearer vsst_x' }, socket: {} }) === 'bearer',
    `⑦ a take-over asked by anything but the person's press (the watch, the boot, a timer, a publish, an agent's road) is refused by name (${np.code}) and touches nothing (${np.alive}); only the page's own route presses it, and there only from the person's own page (a header-less request and every bearer refused); the card's take-over asks a plain confirm and sends the process it showed, and the relay's codes are worded on every door (the forward's publish and unpublish, the instance's address) — RED unattended: the client ended (${!npR.alive})`, { np, npR });

  // ⑨ r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): frpc.log read SHORT — the run scan's cursor moves
  // by the bytes READ (a proxy start in the unread part is counted on the next scan, never passed for good), and the login state read
  // short is «not read» (null: never an older refusal taken for the newest — a trial stamped and frpc restarted on it). Each read from
  // the plugin's own text (its two closures, their few names handed in). RED CONTROLS: the release's two reads
  console.log('⑨ r7308 frpc.log read short: the run scan\'s cursor by the bytes read; the login state «not read»');
  {
    const RTm = require(path.join(REPO, 'src/relay-token.js'));
    const closure = (text, head) => { const a = text.indexOf(head), b = text.indexOf('\n    };\n', a); if (a < 0 || b < a) throw new Error(`${head.trim()} moved`); return text.slice(a, b + 7); };
    const scanOf = (text) => new Function('h', 'runIdOf', 'frpDir', 'fs', 'path', 'RT', `let scan = null; const SCAN_MAX = 1 << 20;\n${closure(text, '    const runScan = () => {')}\nreturn runScan;`);   // eslint-disable-line no-new-func
    const loginOfText = (text) => new Function('h', 'frpDir', 'fs', 'path', 'RT', `${closure(text, '    const loginState = () => {')}\nreturn loginState;`);   // eslint-disable-line no-new-func
    const dir = path.join(T, 'frp-short'); fs.mkdirSync(dir, { recursive: true });
    const logF = path.join(dir, 'frpc.log');
    const LOGIN = '2026-11-21 23:00:01 [I] [client/service.go:328] [a1] login to server success, get run id [a1]\n', PROXY = '2026-11-21 23:00:02 [I] [client/control.go:165] [a1] [web] start proxy success\n';
    const hh = { peek: () => ({ frpcRun: null, frpcLogFrom: 0 }) };
    const plantFirst = (count, fn) => { const ro = fs.openSync, rr = fs.readSync, fds = new Set(); let k = 0; fs.openSync = function (f, ...a) { const fd = ro.call(this, f, ...a); if (String(f) === logF) fds.add(fd); return fd; }; fs.readSync = function (fd, b, off, len, pos, ...a) { if (fds.has(fd) && k < 2) { const c = k++ === 0 ? Math.min(count, len) : 0; return c > 0 ? rr.call(this, fd, b, off, c, pos) : 0; } return rr.call(this, fd, b, off, len, pos, ...a); }; try { return fn(); } finally { fs.openSync = ro; fs.readSync = rr; } };
    const scanRun = (text) => { fs.writeFileSync(logF, LOGIN + PROXY); const rs = scanOf(text)(hh, () => 'run-a1', () => dir, fs, path, RTm); const s1 = plantFirst(Buffer.byteLength(LOGIN), () => rs()); const p1 = s1.proxies; const s2 = rs(); return { p1, p2: s2.proxies }; };
    const g = scanRun(SRC);
    ok(g.p1 === 0 && g.p2 === 1, `⑨ the run scan read short (its login line only, then 0): the proxy start counted on the next scan (${g.p1} → ${g.p2}) — never passed for good`, g);
    const NOW_SC = "          let got = 0;\n          while (got < b.length) { const k = fs.readSync(fd, b, got, b.length - got, scan.offset + got); if (!(k > 0)) break; got += k; }\n          scan.offset += got;\n          const text = scan.rest + b.toString('utf8', 0, got), cut = text.lastIndexOf('\\n');\n";
    const OLD_SC = "          fs.readSync(fd, b, 0, b.length, scan.offset);\n          scan.offset = size;\n          const text = scan.rest + b.toString('utf8'), cut = text.lastIndexOf('\\n');\n";   // stale-pins: kept — the release's read, planted back as the RED CONTROL
    const r = scanRun(anchored(SRC, NOW_SC, OLD_SC, 'r7308 the release run scan'));
    ok(r.p2 === 0, `⑨ RED CONTROL (the release's scan: its cursor to the size): the proxy start in the unread part is never counted (${r.p1} → ${r.p2})`, r);
    const loginRun = (text) => { fs.writeFileSync(logF, REFUSED + LOGIN); const ls = loginOfText(text)(hh, () => dir, fs, path, RTm); return plantFirst(Buffer.byteLength(REFUSED), () => ls()); };
    const gl = loginRun(SRC);
    ok(gl === null, `⑨ the login state read short (the older refusal read, the newer login not): «not read» (${JSON.stringify(gl)}) — never the refusal taken for the newest`, gl);
    const NOW_LS = "        let got = 0;\n        while (got < b.length) { const k = fs.readSync(fd, b, got, b.length - got, from + got); if (!(k > 0)) break; got += k; }\n        if (got < b.length) return null;\n";
    const rl = loginRun(anchored(SRC, NOW_LS, "        fs.readSync(fd, b, 0, b.length, from);\n", 'r7308 the release login read'));
    ok(rl && rl.ok === false, `⑨ RED CONTROL (the release's read): the older refusal is read as the newest login state (${JSON.stringify(rl)}) — the watch would stamp a trial and restart frpc`, rl);
  }
  // ═══ ⑫ r13964 / r13967 (row B-81ac): THE RELAY CLIENT THIS INSTANCE CANNOT PROVE ITS OWN — the sweep's refusals said ONCE a cause (two
  // forwards over many passes, one passing at every pass: one line; never a forward's id), ONE For-you notice (the alert door: openCap; memory
  // only once filed; the held tray waited for; standing; gone at the client's end and at a take-over; the vault locked judges nothing), the
  // row's and the confirm's words by code, the notice's bound pinned to the sweep's pace. REDS: the release's publish (no notice), the
  // release's republish line (a line a forward a pass), a mark any pass clears (a line every pass), a sweep slower than the bound ═══
  console.log('⑫ r13964: the relay client this instance cannot prove its own — said once, one notice, true words');
  {
    const FRP12 = require(path.join(REPO, 'src/plugins/frp.js'));
    const SI12 = global.setInterval, held12 = [];
    global.setInterval = (fn, ms, ...a) => { if (ms !== 60e3) return SI12(fn, ms, ...a); const t = SI12(fn, 40, ...a); held12.push(t); return t; };   // the plugin's minute look, quick
    try {
      // (1) THE JOURNAL — a real PortForwardManager over a stand-in relay: forward A passes at every pass, forward B is refused unproven at
      // every pass (its publish and its cleanup)
      const journal = async (PFmod, tag) => {
        const d = path.join(T, 'pf12-' + tag); fs.mkdirSync(d, { recursive: true });
        const row = (id, n) => ({ id, hostId: 'host-' + id, remotePort: 8000 + n, label: id, publicUrl: `tcp://relay.test:${22000 + n}`, error: null });
        fs.writeFileSync(path.join(d, 'port-forwards.json'), JSON.stringify({ forwards: [row('pf-a', 1), row('pf-b', 2)] }, null, 2));
        const unproven = () => Object.assign(new Error('This home\'s relay client frpc (pid 4242) is not proven this instance\'s own'), { code: 'relay_run_unproven' });
        const plugins = { async frpPublish(name) { if (name === 'pf-b') throw unproven(); return { name, remotePort: 22001, proto: 'tcp', url: 'tcp://relay.test:22001' }; }, async frpUnpublish(name) { if (name === 'pf-b') throw unproven(); return { ok: true }; } };
        const lines = [];
        const pf = new PFmod.PortForwardManager({ hosts: { list: () => [] }, dataDir: d, plugins, broadcast: () => { }, log: (l) => lines.push(String(l)), getJobs: () => null });
        try {
          pf._start = async () => { }; pf._probeForward = () => { }; pf.reprobe = async () => { };
          for (const id of ['pf-a', 'pf-b']) pf._live.set(id, { rec: { localPort: 47900 }, sockets: new Set(), server: { close() { } } });
          for (let i = 0; i < 6; i++) { pf._healRetryAt.clear(); pf._published.delete('pf-a'); await pf._healSweep(); }   // six passes, each forward asked
        } finally { clearInterval(pf._watch); }
        const pub = lines.filter((l) => !/taken down/.test(l) && (/\(relay_run_unproven\)/.test(l) && /publish/.test(l) || /^re-publish /.test(l))).length;   // the tip's one line, or the release's line a forward a pass (its red)
        const clean = lines.filter((l) => /could not be taken down \(relay_run_unproven\)/.test(l)).length;
        return { pub, clean, ids: lines.some((l) => /pf-[ab]/.test(l)), lines: lines.slice(0, 10) };
      };
      const PFS = fs.readFileSync(path.join(REPO, 'src/port-forward.js'), 'utf8'), M12 = mutantCopies('frp-own-run-b81ac', REPO);
      const J = await journal(require(path.join(REPO, 'src/port-forward.js')), 'tip');
      ok(J.pub === 1 && J.clean === 1 && !J.ids, `⑫ r13967 (3): two forwards over six passes, one passing at every pass and one refused at every pass — the publish refusal said ${J.pub} time(s), the cleanup's ${J.clean}, no forward's id in any line (r5550)`, J);
      const RelJ = M12.load('src/port-forward.js', anchored(PFS, "      if (!dropped) this._sayPublishRefusal(e, rec);\n", "      if (!dropped) this.log('re-publish ' + rec.id + ': ' + e.message);   /* RED: the release */\n", 'the republish line'), 'rel-line');
      const Jr = await journal(RelJ, 'rel');
      ok(Jr.pub === 6 && Jr.ids, `RED (the release's republish line) — a line a forward a pass (${Jr.pub}), naming the forward; the leg above is red on it`, Jr);
      const AnyJ = M12.load('src/port-forward.js', anchored(PFS, "      this._saidOver('publish', rec);   // r13964 / r13967 (3): this forward's cause is over (another forward's stands)\n", "      this._pubSaid = null;   /* RED: any pass clears the mark */\n", 'the pass leaves its own mark'), 'any-pass');
      const Ja = await journal(AnyJ, 'any');
      ok(Ja.pub === 6, `RED (a mark that ANY pass clears, the first form) — the refused forward's line returns at every pass (${Ja.pub}); the leg above is red on it`, Ja);

      // (2) THE NOTICE — frp over a client of this home whose run record names its pid with no birth
      const KEY12 = ['k', 'x'.repeat(30)].join('');   // a relay token built at run time
      const fyOf = ({ held = false } = {}) => {
        const fy = { items: new Map(), adds: [], held, waiting: [], n: 0 };
        Object.assign(fy, {
          add: (sk, o) => { if (fy.held) throw Object.assign(new Error('the list is held'), { code: 'todos-unread' }); fy.adds.push({ sk, ...o }); const it = { id: 'fy-' + (++fy.n), status: 'open', ...o }; fy.items.set(it.id, it); return it; },
          get: (id) => fy.items.get(id) || null,
          setStatus: (id, st, by) => { const it = fy.items.get(id); if (it) { it.status = st; it.by = by; } },
          isHeldUnread: () => fy.held,
          whenRead: (fn) => { fy.waiting.push(fn); },
          read: () => { fy.held = false; for (const fn of fy.waiting.splice(0)) fn(); },
        });
        return fy;
      };
      const scene = async (FRPm, tag, { held = false, vaultLocked = false, other = false } = {}) => {
        const rec = { enabled: true, config: vaultLocked ? { tokenSealed: true } : { token: KEY12 } };
        const h = hostOf(tag, rec), fy = fyOf({ held });
        h.settings = () => ({ serverAddr: '127.0.0.1', serverPort: 9 }); h.opts = { forYou: () => fy };
        if (vaultLocked) h.vault = () => ({ state: () => 'locked', secretGet: () => ({ ok: false, code: 'key-unreadable:vault_locked' }) });
        const v = FRPm.create(h);
        const pid = await client(path.join(h.dir, 'frpc.toml')), id = idOf(pid); fs.writeFileSync(path.join(h.dir, 'frpc.pid'), String(pid));
        rec.frpcRun = other ? { pid: 999999, at: Date.now() - 3600e3, start: 1 } : { pid, at: Date.now() };   // unproven: its own pid with no birth
        const codes = [];
        for (const name of ['pf-a', 'pf-b', 'pf-a', 'pf-b', 'pf-a']) { try { await v.publish(name, 4100, { proto: 'tcp' }); codes.push('published'); } catch (e) { codes.push(e && e.code); } }
        return { v, h, fy, rec, pid, id, codes };
      };
      const filedOnce = (o) => !!(o.codes.every((c) => c === 'relay_run_unproven') && o.fy.adds.length === 1 && o.fy.adds[0].itemKey === 'relay-run-unproven' && o.fy.adds[0].openCap === 500
        && o.fy.adds[0].i18n && o.fy.adds[0].i18n.text && o.fy.adds[0].i18n.text.key === 'Public addresses are not being updated: a relay client this instance cannot prove its own is running' && o.rec.relayUnprovenSaid && o.rec.relayUnprovenSaid.pid === o.pid);   // a boolean (an unset mark is false, never undefined)
      const A12 = await scene(FRP12, 'b81ac-end');
      const filedA = filedOnce(A12), stA = A12.v.status();
      endId(A12.id, 'SIGTERM');   // the client's end: this suite's own stand-in, by its identity
      await until(() => !alive(A12.pid), 2000);
      await until(() => { const it = A12.fy.items.get('fy-1'); return !!it && it.status === 'done'; }, 3000);
      const endA = A12.fy.items.get('fy-1') || {};
      ok(filedA && stA.unproven === true && stA.heldElsewhere === true && endA.status === 'done' && endA.by === 'frp' && !A12.rec.relayUnprovenSaid && A12.fy.adds.length === 1,
        `⑫ r13964: five publishes of two forwards meet the unproven client (${A12.codes.join(' ')}) — ONE notice (its key, openCap 500, the words by code), standing; the status says unproven; the client's end resolves it by itself (${endA.status} by ${endA.by})`, { codes: A12.codes, adds: A12.fy.adds.length, status: { unproven: stA.unproven }, end: endA.status });
      const B12 = await scene(FRP12, 'b81ac-take'), filedB = filedOnce(B12);   // filed once BEFORE the press
      B12.v.canStart = () => null; B12.v.start = () => ({ starting: true });   // only the press decides here
      let took = 'took'; try { await B12.v.takeOver({ pid: B12.pid, start: PI.starttimeOf(B12.pid), press: true }); } catch (e) { took = e && e.code; }
      await until(() => !alive(B12.pid), 2000);
      await until(() => { const it = B12.fy.items.get('fy-1'); return !!it && it.status === 'done'; }, 3000);
      ok(filedB && B12.fy.adds.length === 1 && (B12.fy.items.get('fy-1') || {}).status === 'done' && !B12.rec.relayUnprovenSaid,
        `⑫ r13964: a person's take-over (${took}) ends the cause — the notice filed once before it resolves by itself, nothing filed again`, { took, filedB, adds: B12.fy.adds.length, status: (B12.fy.items.get('fy-1') || {}).status, said: B12.rec.relayUnprovenSaid || null });
      const H12 = await scene(FRP12, 'b81ac-held', { held: true });
      const heldAdds = H12.fy.adds.length; H12.fy.read();
      ok(heldAdds === 0 && H12.fy.adds.length === 1 && H12.rec.relayUnprovenSaid && H12.rec.relayUnprovenSaid.pid === H12.pid,
        `⑫ r13964 (the alert door's third law): For you held unread — nothing filed and nothing marked told (${heldAdds}); at its read the notice is filed (${H12.fy.adds.length})`, { heldAdds, after: H12.fy.adds.length });
      const V12 = await scene(FRP12, 'b81ac-vault', { vaultLocked: true });
      ok(V12.codes.every((c) => c === 'vault_locked') && V12.fy.adds.length === 0 && !V12.rec.relayUnprovenSaid,
        `⑫ r13964: the vault locked judges nothing — every publish is refused by the vault (${V12.codes[0]}), no notice filed (the vault's own speaks)`, { codes: V12.codes, adds: V12.fy.adds.length });
      const O12 = await scene(FRP12, 'b81ac-other', { other: true });
      const stO = O12.v.status();
      ok(O12.codes.every((c) => c === 'relay_held_elsewhere') && O12.fy.adds.length === 0 && stO.unproven === false && stO.heldElsewhere === true,
        `⑫ r13964: ANOTHER instance's client (its run record names another pid) is not this cause — no notice, the status says held elsewhere, not unproven`, { codes: O12.codes, unproven: stO.unproven });
      const RelN = M12.load('src/plugins/frp.js', anchored(SRC, "        if (heldElsewhere()) { const refusal = heldRefusal(); if (refusal.code === 'relay_run_unproven') noteUnprovenAsk(); throw refusal; }", "        if (heldElsewhere()) throw heldRefusal();   /* RED: the release */", 'the publish says the unproven cause'), 'rel-notice');
      const R12 = await scene(RelN, 'b81ac-red');
      ok(R12.codes.every((c) => c === 'relay_run_unproven') && R12.fy.adds.length === 0, `RED (the release's publish) — the same five refusals and NO notice: nobody is told; the notice leg above is red on it`, { adds: R12.fy.adds.length });
      for (const sc of [B12, H12, V12, O12, R12]) endId(sc.id, 'SIGTERM');   // by identity (a take-over's own end leaves nothing)

      // (3) THE WORDS by code — the row and the confirm read the state; another instance's client keeps its own words
      const PUI12 = fs.readFileSync(path.join(REPO, 'src/lib/plugins-ui.js'), 'utf8');
      const wordsOk = (pui) => pui.includes(": isRelay && p.heldElsewhere && p.unproven ? t('a relay client this instance cannot prove its own runs in this home — this one leaves it alone, and its public addresses do not change while it runs')")
        && pui.includes("message: p.unproven ? (p.held.since") && pui.includes("VibeSpace cannot tell who started that client") && pui.includes("that one\\'s public addresses stop until it starts its own; this instance\\'s come back by themselves once its own client runs.")
        && pui.includes(": isRelay && p.heldElsewhere ? t('another VibeSpace instance in this home runs the relay — this one leaves it alone')");
      ok(wordsOk(PUI12) && SRC.includes('unproven: !!(held && unprovenNow()),'), '⑫ r13964: the row and the confirm say what is known of an unproven client (a relay client this instance cannot prove its own; who started it never claimed; whose addresses stop and whose come back, apart); another instance\'s keeps its words');
      ok(!wordsOk(PUI12.replace(": isRelay && p.heldElsewhere && p.unproven ? t(", ": false ? t(")), 'RED (a row that never reads unproven) — the leg above is red on it');

      // (4) THE NOTICE's BOUND PINNED TO THE SWEEP's PACE — no flapping while a forward still wants its address
      const numOf = (src, re) => { const m = re.exec(src); return m ? Function(`return (${m[1]});`)() : NaN; };
      const paceOk = (pfSrc, frpSrc) => { const pace = numOf(pfSrc, /const HEAL_RETRY_MS = ([0-9* ]+);/), want = numOf(frpSrc, /WANT_MS = ([0-9e* .]+);/); return pace > 0 && want >= 3 * pace && pfSrc.includes('this._healRetryAt.set(rec.id, Date.now() + HEAL_RETRY_MS);'); };
      ok(paceOk(PFS, SRC), '⑫ r13967 (4): the notice closes only after WANT_MS without a publish, three times the heal sweep\'s pace a forward (HEAL_RETRY_MS) — a standing cause is never closed and filed anew between two asks');
      ok(!paceOk(PFS.replace('const HEAL_RETRY_MS = 5 * 60000;', 'const HEAL_RETRY_MS = 20 * 60000;'), SRC), 'RED (a sweep made slower than the bound allows) — the pace leg above is red on it');
    } finally { global.setInterval = SI12; for (const t of held12) clearInterval(t); }
  }
} finally {
  global.setInterval = SI; console.log = log0; console.warn = warn0;
  endKids();   // by the pid and start this suite holds
  const kidsLeft = () => [...kids].filter((pid) => alive(pid) && ours(pid));
  await until(() => kidsLeft().length === 0, 3000);
  ok(kidsLeft().length === 0, `the suite ends its own stand-in clients (${kids.size}; none left)`, kidsLeft());
  fs.rmSync(T, { recursive: true, force: true });
}
{
  // 主开发 r7941 (7): THE VERDICT OFF THE HUB's LOOP — verdictReaderOf, lifted from src/plugins/frp.js and RUN over a stand-in reader.
  // Without a process folder: NO synchronous read (the shared reader would start `ps` synchronously at every status read); the first
  // verdict is 'unknown' (never 'same' on a read not made), ONE listing runs off the loop, its answer serves within its 2 s, and a
  // stale one asks again. With a process folder: the childless /proc read, as before. RED: the release's line (the shared reader on
  // the loop), run over the same stand-in, reads synchronously at every call.
  console.log('⑨ the run\'s verdict off the hub\'s loop');
  const i = SRC.indexOf('function verdictReaderOf('), j = SRC.indexOf('\n}\n', i);
  if (i < 0 || j < i) throw new Error('verdictReaderOf moved');
  const verdictReaderOf = new Function(`${SRC.slice(i, j + 2)}; return verdictReaderOf;`)();
  let syncReads = 0, listings = 0, release = null;
  const PIs = { tokenVerdict: () => { syncReads++; return 'same'; }, tokenVerdicts: async (list) => { listings++; await new Promise((r) => { release = r; }); return list.map(() => 'same'); } };
  const tick = () => new Promise((r) => setImmediate(r));
  let t = 1000;
  const vr = verdictReaderOf({ procfs: false, PI: PIs, ttlMs: 2000, now: () => t });
  const first = vr(42, 'u Mon Dec  1 10:00:00 2026', 'b1');
  await tick(); const askedOnce = listings === 1 && vr(42, 'u Mon Dec  1 10:00:00 2026', 'b1') === 'unknown' && listings === 1;   // asked, not yet answered: still 'unknown', no second listing
  if (release) release(); await tick(); await tick();
  const second = vr(42, 'u Mon Dec  1 10:00:00 2026', 'b1');
  t += 2500; const third = vr(42, 'u Mon Dec  1 10:00:00 2026', 'b1'); await tick();
  ok(first === 'unknown' && askedOnce && second === 'same' && third === 'unknown' && listings === 2 && syncReads === 0,
    `⑨ no process folder: no synchronous read (${syncReads}); 'unknown' until the ONE listing off the loop answers, then its answer within its 2 s; a stale one asks again (${listings} listings)`, { first, second, third });
  const vp = verdictReaderOf({ procfs: true, PI: PIs });
  ok(vp(42, 'l1', 'b1') === 'same' && syncReads === 1, '⑨ a process folder: the childless /proc read, synchronous, as before');
  const RELEASE_LINE = "(pid, start, bootId) => { try { return require('../proc-identity.js').tokenVerdict(pid, start, bootId); } catch { return 'unknown'; } }";   // stale-pins: kept (a red plants the release's text back)
  const rel = new Function('require', `return ${RELEASE_LINE}`)(() => PIs);
  syncReads = 0; rel(42, 'u x', 'b1'); rel(42, 'u x', 'b1');
  ok(syncReads === 2, 'RED: the release\'s verdict line reads the birth synchronously at every call — a child on the hub\'s loop where no process folder is');
  // 主开发 r8124 (3): A PERSON's PRESS IS ATTENDED AND TOLD THE TRUTH — `settle` awaits ONE off-loop read of the run: a press more
  // than 2 s after the last answer, on a run whose record names it, is judged on a read made (ownRunOf: ours), never refused as
  // «holds no birth»; `reading` is true until the first answer (the status then says «Checking…»). RED: the reader as it stood at
  // 6f73678a7 (no settle): that press reads 'unknown' and its own run is refused
  {
    const oi = SRC.indexOf('function ownRunOf('), oj = SRC.indexOf('\n}\n', oi);
    const ownRunOf = new Function(`${SRC.slice(oi, oj + 2)}; return ownRunOf;`)();   // the shipped verdict, lifted
    let t2 = 1000, rel2 = null, lists2 = 0;
    const PIa = { tokenVerdict: () => { throw new Error('no synchronous read'); }, tokenVerdicts: async (list) => { lists2++; await new Promise((r) => { rel2 = r; }); return list.map(() => 'same'); } };
    const vr2 = verdictReaderOf({ procfs: false, PI: PIa, ttlMs: 2000, now: () => t2 });
    const KEY = [77, 'u Tue Dec  2 09:00:00 2026', 'b1'];
    const readingFirst = vr2.reading(...KEY);
    const s1 = vr2.settle(...KEY); await tick(); if (rel2) rel2(); await s1;
    const afterFirst = vr2(...KEY), readingAfter = vr2.reading(...KEY);
    t2 += 2500;   // the press comes more than 2 s after the last answer
    const s2 = vr2.settle(...KEY); await tick(); if (rel2) rel2(); await s2;
    const run = { pid: 77, start: KEY[1], bootId: KEY[2], by: '/same/folder' };
    const pressed = ownRunOf(run, 77, vr2, { by: '/same/folder' });
    ok(readingFirst && afterFirst === 'same' && !readingAfter && pressed === true && lists2 === 2,
      `⑨ r8124: a press more than 2 s after the last answer awaits ONE read (settle) and is judged on it — its own run, ours (${lists2} listings); «reading» only before the first answer`, { readingFirst, afterFirst, readingAfter, pressed });
    const TIP_READER = "function verdictReaderOf({ procfs, PI, ttlMs = 2000, now = () => Date.now() }) {\n  if (procfs) return (pid, start, bootId) => { try { return PI.tokenVerdict(pid, start, bootId); } catch { return 'unknown'; } };\n  const kept = new Map();\n  return (pid, start, bootId) => {\n    const k = `${pid}|${start}|${bootId || ''}`, e = kept.get(k), t = now();\n    if (e && !e.pending && t - e.at <= ttlMs) return e.v;\n    if (!e || !e.pending) {\n      for (const [kk, ee] of kept) if (!ee.pending && t - ee.at > ttlMs) kept.delete(kk);\n      kept.set(k, { v: 'unknown', at: 0, pending: true });\n      Promise.resolve().then(() => PI.tokenVerdicts([{ pid, token: start, bootId: bootId || '' }]))\n        .then((vs) => kept.set(k, { v: (vs && vs[0]) || 'unknown', at: now(), pending: false }), () => kept.set(k, { v: 'unknown', at: now(), pending: false }));\n    }\n    return 'unknown';\n  };\n}\n";   // stale-pins: kept (the reader as it stood, planted back)
    const tipReader = new Function(`${TIP_READER}; return verdictReaderOf;`)();
    let t3 = 1000, rel3 = null;
    const vr3 = tipReader({ procfs: false, PI: { tokenVerdict: () => 'same', tokenVerdicts: async (list) => { await new Promise((r) => { rel3 = r; }); return list.map(() => 'same'); } }, ttlMs: 2000, now: () => t3 });
    vr3(...KEY); await tick(); if (rel3) rel3(); await tick(); await tick();
    t3 += 2500;
    ok(ownRunOf(run, 77, vr3, { by: '/same/folder' }) === false, 'RED: the reader as it stood (no settle): a press more than 2 s after the last answer reads «unknown» and its own run is refused');
    // the host awaits a plugin's own `attend` before a person's act; frp's attends start, stop and take-over; its status says it reads
    const PLG = fs.readFileSync(path.join(REPO, 'src/plugins.js'), 'utf8');
    const hostAttends = (src) => { const a = src.indexOf('  _act(id, verb, ...args) {'), b = src.indexOf('\n  }\n', a); const body = a > 0 && b > a ? src.slice(a, b) : ''; return body.includes('const att = this._attendOf(id, verb);') && body.includes('att.then(go)'); };
    ok(hostAttends(PLG) && SRC.includes("attend(verb) { return verb === 'start' || verb === 'stop' || verb === 'takeOver' ? attendRead() : null; },")
      && SRC.includes('held = hn.any && !hn.own && !reading ?') && SRC.includes("...(reading ? { checking: true, runReading: true } : {}),"),
      '⑨ r8124: the plugin host awaits a plugin\'s own attend before a person\'s start / stop / take-over (frp attends with ONE read of its own run); a status with no reading yet says «Checking…», never «another instance\'s»');
    ok(!hostAttends(PLG.replace('    const att = this._attendOf(id, verb);\n', '    const att = null;\n')), 'RED: the host as it stood (no attend) fails the read');
  }
}

report();
