#!/usr/bin/env node
// test-mount-root-check — 主开发 r9711 / r9714 / r9718 / r9782 / r9865 (lane nl-mounts): A HUNG ROOT CHECK WHOSE DAEMON's DOOR ANSWERS IS
// NOT DEAD. Split from test-mount-park-tries by 主开发 r9882 (2) for the fast bound — its legs unchanged. FAST, in-process: the REAL
// MountManager over stand-ins (the REAL root check through a recording child starter, a stand-in control socket serving profiles written
// from the function names at the pin; no mount of any kind), a clock the suite HANDS IN (mm._clockNow — never a sleep).
//   (R1) the owner's scene — limited, the path blocked before the
//   door is asked, one ask a sweep, the stacks kept; (R2) unanswered, its bound, the teardown's cause, the notice; (R3) a silent door is
//   dead as today; (R4) a held check is one check; (R5) its CPU over the interval; (R6) the remount at the next sweep; (R7) never over a
//   daemon not yet gone (R7b the real kill's record; R7c the park's own try; R7d a person's Connect — B-a391, r10633; R7e «held» no success on an automatic road, r10669); (R8) «Disconnect and Connect» work while blocked; (R9) one ask on the root road;
//   (R10) every outcome of the fresh ask; (R11) the block has no gap; (R12) no pool thread on the hung road; (R13) the evidence's own keep;
//   (R14) one writer a file; (R15) the hold ends with the mount down (R15b out of the table; R15c a Connect's own hold stands; R15d a
//   Disconnect's failed unmount still ends it); (R16) a dropped verdict lifts only its own hold (R16b a newer one stands; R16c no entry
//   outlives its probe or its record); (R17) the evidence cap by kind, in the product's own layout; (R18) the CPU window's same process
// Each with its RED, a copy through anchored(). Run: node scripts/test-mount-root-check.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('mount-root-check', REPO);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const LIVENESS = require(path.join(REPO, 'src/mount-liveness.js'));
const CS = require(path.join(REPO, 'src/server/child-starter.js'));
const MOUNTS_SRC = read('src/mounts.js');
const MIN = 60e3;
const ROOT = scratchDir('mount-root-check');   // every scene's data dir lives under it (the suite's own scratch, ended at exit)

// THE RECORDING STARTER: every child a try asks for, with its deadline; none is started (the fusermount pair answers «not mounted»)
// and the daemon's control socket (`rclone rc --unix-socket …`, B-edbe's evidence): its answers as the scene sets them
const kids = [], rc = { order: [], answer: 'none', big: false, fuse: null, ls: null, options: null };
CS.setChildStarter({ run: async (cmd, args, o = {}) => {
  const a = (args || []).map(String); kids.push({ cmd: String(cmd), args: a, timeoutMs: o.timeoutMs });
  if (/^fusermount/.test(String(cmd)) && rc.fuse) await rc.fuse();   // the cure's (S1): a person's press inside the clearing pair's window
  if (String(cmd) === 'ls' && rc.ls) return rc.ls(a, o);   // «limited»'s scenes: the REAL listing probe's child
  if (a[0] === 'rc') {
    rc.order.push(a[3] === 'options/set' ? `options/set ${a[5]}` : a[3]);
    if (rc.answer === 'silent') return { started: true, timedOut: true };
    if (rc.answer === 'none') return { started: true, code: 1, stderr: 'Failed to rc: connection failed' };
    if (a[3] === 'options/get' && rc.options) return { started: true, code: 0, stdout: JSON.stringify(rc.options) };   // «paced»: the daemon's own options
    return { started: true, code: 0, stdout: a[3] === 'core/stats' && rc.big ? JSON.stringify({ lastError: 'x'.repeat(100 * 1024) }) : JSON.stringify({ asked: a[3] }) };
  }
  return { started: true, code: 1, stdout: '', stderr: 'not mounted' };
} });

function rig(MM, tag, { refuse = false, D: dir = null } = {}) {
  const D = dir || fs.mkdtempSync(path.join(ROOT, tag + '-'));   // `D`: a NEW manager over the same state (a restart)
  const clock = { t: Date.UTC(2026, 11, 1, 10, 0, 0) };
  const st = { mounted: true, hung: true, mounts: 0, parks: [], unparks: [] };
  const mm = new MM({ dataDir: D, broadcast: () => {} });
  mm.maybeUpgradePinnedRclone = () => {}; mm.rcloneAvailable = () => true;
  mm._clockNow = () => clock.t;
  mm.isMounted = (m) => m.id === 'od' && st.mounted; mm._daemonAlive = async () => st.mounted; mm._daemonPids = async () => []; mm._kindOf = () => 'mount';
  mm._probeMountpoint = async (mp, ms, verb) => verb === 'attr' ? { health: 'ok', ms: 4 } : (st.hung ? { health: 'hung', ms } : { health: 'ok', ms: 900 });
  mm._probeBackendAccess = async () => 'ok'; mm._accessErrorFor = async () => null; mm._killMountDaemon = async () => [];
  mm.unmount = async (id, o) => { st.mounted = false; const r = mm._state.mounts.find((x) => x.id === id); if (!(o && o.internal) && r) { r.desired = 'unmounted'; if (r.parked) mm._unpark(r, 'unmounted'); } };
  // the mount program's start: up at once, then the REAL first check (_afterMounted: _probeLiveness → _livenessApply)
  mm._mountInner = async (id) => {
    st.mounts++;
    if (refuse) { mm._errors.set(id, 'connected but access denied — this share credential has expired'); return false; }
    st.mounted = true; const r = mm._state.mounts.find((x) => x.id === id); return mm._afterMounted(r, mm.pathOf(r));
  };
  mm.onPark = (m, info) => st.parks.push([m.id, { ...info }]); mm.onUnpark = (m, why) => st.unparks.push([m.id, why]);
  if (!dir) mm._state.mounts.push({ id: 'od', name: 'OneDrive', type: 'onedrive', desired: 'mounted', customPath: path.join(D, 'mnt', 'od') });
  const rec = () => mm._state.mounts.find((x) => x.id === 'od');
  return { D, mm, st, rec, clock, sweep: () => mm._healthSweep(), at: (min) => { clock.t += min * MIN; } };
}
const quiet = async (fn) => { const w = console.warn; console.warn = () => {}; try { return await fn(); } finally { console.warn = w; } };
const MM = require(path.join(REPO, 'src/mounts.js')).MountManager;
const copyMM = (text, tag) => require(MC.write('src/mounts.js', text, tag)).MountManager;

// 主开发 r9711 / r9714 / r9718: THE OWNER's SCENE ON THE REAL MANAGER — the provider throttles, the ROOT CHECK hangs (its REAL `ls -d`
// through the stand-in starter: a hung one is HELD — this very process stands in for the child asleep in the kernel — and read «hung
// (still)» at the next sweep), the daemon's DOOR a stand-in socket serving profiles written from the function names at the pin. Each RED
// the release's road in a copy (the table's door road out — the release never reads the door at a hung root check), or the line named.
{
  console.log('r9711 / r9718: a hung root check whose daemon\'s door answers is NOT dead — the REAL manager, the REAL root check, a stand-in door');
  const http = require('node:http');
  const PI = require(path.join(REPO, 'src/proc-identity.js'));
  const fr = (fn) => `#\t0x4a1b2c\t${fn}+0x5c\t/src/${fn.replace(/[^A-Za-z]+/g, '_')}.go:1`;
  const PACER = 'github.com/rclone/rclone/lib/pacer.(*Pacer)';
  const WAITER = ['runtime.gopark', 'runtime.chanrecv', 'runtime.chanrecv1', `${PACER}.beginCall`, `${PACER}.call`, `${PACER}.Call`, 'github.com/rclone/rclone/backend/onedrive.(*Fs).listAll'];
  const SLEEPER = ['runtime.gopark', 'time.Sleep', `${PACER}.beginCall.func1`];
  const ON_LOCK = ['runtime.gopark', 'sync.runtime_SemacquireMutex', 'sync.(*Mutex).lockSlow', 'sync.(*Mutex).Lock', 'github.com/rclone/rclone/vfs.(*Dir).stat'];
  const profile = (...stacks) => `goroutine profile: total ${stacks.length + 11}\n` + stacks.map((s) => `1 @ 0x43a1e5 0x40b9cd\n${s.map(fr).join('\n')}\n`).join('\n');
  const BOTH = profile(WAITER, SLEEPER, ON_LOCK), QUIET = profile(ON_LOCK);
  const LIVSRC9 = read('src/mount-liveness.js');
  const table9 = (livText, tag) => copyMM(anchored(MOUNTS_SRC, "const LIVENESS = require('./mount-liveness.js');", `const LIVENESS = require(${JSON.stringify(MC.write('src/mount-liveness.js', livText, tag))});`, 'the table the manager reads'), tag);
  const RELEASE = table9(anchored(LIVSRC9, "    if (w && w.door === 'answered') {", '    if (false) {', 'the door road'), 'r9711-rel');
  const mpOf = (R) => R.mm.pathOf(R.rec());
  const rootScene = async (M, tag, steps, { cpu = null, plant = null, onRoot = null, onAsk = null } = {}) => quiet(async () => {
    const R = rig(M, tag), sock = path.join(R.D, 'od.sock'), page = { text: QUIET, how: 'ok', asked: 0, backend: 'ok', blockedAtAsk: [] };
    const srv = http.createServer((req, res) => {
      page.asked++; page.blockedAtAsk.push(!!R.mm.pathBlocked(mpOf(R)));   // r9718 M3: the path is blocked BEFORE the door is asked
      if (onAsk) onAsk(R);
      if (page.how === 'refused') { res.writeHead(500); return res.end(); }   // a door that does not answer a profile
      res.writeHead(200, { 'content-type': 'text/plain' }); res.end(page.text);
    });
    await new Promise((r) => srv.listen(sock, r));
    R.mm._rcSocketPick = () => ({ path: sock });
    delete R.mm._probeMountpoint;   // the REAL root check and listing
    if (cpu) { R.mm._daemonPids = async () => [cpu.pid || 4242]; R.mm._cpuTicks = async () => cpu.ticks; }
    if (plant) plant(R);
    R.st.rootHung = true;
    let late = null;   // the held child's own end (the starter's late-exit word): a heal ends it, as the kernel ends a child the daemon answered
    rc.ls = async (a, o) => {
      if (a[0] === '-d' && R.st.rootHung) { if (onRoot) onRoot(R); late = o.onLateExit; if (o.onTimeout) o.onTimeout(process.pid); return { started: true, timedOut: true }; }
      return { started: true, code: 0, stdout: '' };
    };
    const n = { lsf: 0, teardowns: 0, killed: 0, answered: 0 };
    R.mm._probeBackendAccess = async () => { n.lsf++; return page.backend; };   // the stand-in fresh check of the provider: ok · denied · unknown · unanswered · hung
    R.mm.onKilled = () => { n.killed++; }; R.mm.onAnswered = () => { n.answered++; };   // the stopped notice: filed, resolved (M7)
    const un = R.mm.unmount; R.mm.unmount = async (id, o) => { n.teardowns++; return un(id, o); };
    const journal = [], seen = [];
    rc.order = []; rc.answer = 'json'; kids.length = 0;
    try {
      for (const s of steps) {
        if (s.text) { page.text = s.text; page.how = 'ok'; }
        if (s.how) page.how = s.how;
        if (s.backend) page.backend = s.backend;
        if (s.ticks != null && cpu) cpu.ticks = s.ticks;
        if (s.pid != null && cpu) cpu.pid = s.pid;
        if (s.heal) { R.st.rootHung = false; const f = late; late = null; if (f) f(); }
        if (s.plant) s.plant(R);
        if (s.at) R.at(s.at);
        const cw = console.warn; console.warn = (...a) => journal.push(a.join(' '));
        try { await R.sweep(); } finally { console.warn = cw; }
        const row = R.mm.list().find((x) => x.id === 'od'), lv = R.mm._liveness.get('od') || {};
        seen.push({ verdict: lv.verdict, strikes: lv.strikes, code: (row && row.errorCode) || null, error: (row && row.error) || '', blocked: !!R.mm.pathBlocked(mpOf(R)), until: (R.mm._blockedPaths && R.mm._blockedPaths.get(mpOf(R))) || 0, parked: !!R.rec().parked, mounts: R.st.mounts });
      }
    } finally { srv.close(); rc.answer = 'none'; rc.ls = null; }
    // the sweep never awaits a kept section (M4); the scene reads the file once ALL landed — 主开发 r9882: a section that waited as the
    // next starts at the pending one's end, so the scene waits until the product's own pending state holds none (one await read the
    // file a section short at the teardown: the kit's quiet UTC reading at the second follow's first form)
    while (R.mm._rootWriting && R.mm._rootWriting.size) await Promise.all([...R.mm._rootWriting.values()]);
    let evidence = ''; try { evidence = fs.readFileSync(R.mm._evidenceFile('od'), 'utf8'); } catch { }
    const sections = evidence.split('\n').filter((l) => l.startsWith('=== '));
    return { R, seen, n, journal, asked: page.asked, blockedAtAsk: page.blockedAtAsk, order: rc.order.slice(), sections, evidence,
      lists: kids.filter((k) => k.cmd === 'ls' && k.args[0] !== '-d').length, roots: kids.filter((k) => k.cmd === 'ls' && k.args[0] === '-d').length };
  });
  const V9 = (S) => S.seen.map((x) => x.verdict).join(' · ');
  const lines = (S, re) => S.journal.filter((l) => re.test(l));

  // (R1) THE SCENE: five sweeps (the second 54 s after the first), the root check hung throughout, the door showing the pacer waiting —
  // «limited» (its ONE sentence, M5), the path blocked BEFORE the door is asked (M3), one ask a sweep, the stacks kept once (r9714 (9))
  const R1 = await rootScene(MM, 'root-lim', [{ text: BOTH }, { at: 0.9 }, { at: 1 }, { at: 1 }, { at: 1 }]);
  ok(R1.seen.every((x) => x.verdict === 'limited' && x.code === 'liveness_limited' && x.blocked && !x.parked && x.strikes === 0) && R1.n.teardowns === 0 && R1.roots === 1,
    `(R1) the root check hung five sweeps (ONE child, then held), the door answered with the pacer waiting ⇒ ${V9(R1)} — no strike, no teardown, no park, the path blocked`);
  ok(R1.asked === 5 && R1.order.length === 0 && R1.lists === 0 && R1.n.lsf === 0 && lines(R1, / od limited: /).length === 1 && R1.blockedAtAsk.every(Boolean),
    `(R1) ONE ask a sweep (${R1.asked} profiles in ${R1.seen.length} sweeps; the path blocked at each: ${R1.blockedAtAsk.join()}), no other ask of the door (${JSON.stringify(R1.order)}), no listing, no fresh check while limited; said once`);
  ok(R1.sections.length === 1 && /the root check hung while the daemon's control socket answered — the run's first/.test(R1.sections[0]) && R1.evidence.includes(`${PACER}.beginCall`),
    `(r9714 (9)) THE STACKS KEPT: ONE section at the run's first hung root check, the profile whole — «${(R1.sections[0] || '').slice(0, 110)}…»`);
  const R1r = await rootScene(RELEASE, 'root-lim-rel', [{ text: BOTH }, { at: 0.9 }]);
  ok(R1r.seen[1].verdict === 'dead' && R1r.n.teardowns === 1, `RED (the release's road, a copy): ${V9(R1r)} — the held check's second strike tore the live daemon down (${R1r.n.teardowns} teardown)`);
  const NOPRE = copyMM(anchored(MOUNTS_SRC, "    if (attr.state === 'hung') this._holdNow(m, mp, gen0);", '', 'the block before the witnesses'), 'r9711-nopre');
  const R1b = await rootScene(NOPRE, 'root-lim-nopre', [{ text: BOTH }]);
  ok(R1b.blockedAtAsk[0] === false, `RED (r9718 M3: the block set only with the verdict, a copy): the door asked with the path OPEN (${R1b.blockedAtAsk.join()}) — readers let in while the root is known hung`);

  // (R2) «UNANSWERED»: the door answers, nothing waits, the provider answers — 15 sweeps, then TODAY's strike road past the bound («the
  // next check»), then the teardown naming its cause and minutes (M7), the stacks kept before it, the stopped notice filed (M7)
  const R2 = await rootScene(MM, 'root-quiet', [{ text: QUIET }, ...Array.from({ length: 16 }, () => ({ at: 1 }))]);
  ok(R2.seen.slice(0, 15).every((x) => x.verdict === 'unanswered' && x.code === 'liveness_unanswered' && x.blocked && x.strikes === 0) && lines(R2, / od unanswered: /).length === 1
    && R2.seen[15].verdict === 'dead' && R2.seen[15].strikes === 1 && R2.seen[15].code === 'liveness_unansweredNext'
    && R2.seen[16].verdict === 'dead' && R2.n.teardowns === 1 && !R2.seen[16].parked && R2.seen[16].code === 'liveness_waitedOut' && R2.seen[16].error.includes('did not answer for 16 min while its process ran')
    && lines(R2, /TEARDOWN: the root check hung while the daemon's own door answered — the folder not answering 16 min, past «unanswered»'s 15 min bound, 2 sweeps past it$/).length === 1 && R2.n.killed === 1,
    `(R2) ${R2.seen.slice(0, 15).length} sweeps unanswered (said once), «the next check», then torn down — its cause on the row («${R2.seen[16].error.slice(0, 90)}…») and in the journal; the stopped notice filed (${R2.n.killed})`);
  ok(R2.sections.length === 2 && /before the teardown/.test(R2.sections[1]), `(r9714 (9)) the stacks kept at the run's first sweep and before its teardown (${R2.sections.length} sections)`);
  const R2r = await rootScene(RELEASE, 'root-quiet-rel', [{ text: QUIET }, { at: 1 }]);
  ok(R2r.seen[1].verdict === 'dead' && R2r.n.teardowns === 1, `RED (the release's road, a copy): ${V9(R2r)}`);

  // (R3) THE DOOR SILENT (law 3): «dead» as today — the RELEASE's codes and strikes (quoted from 7a58503bd: «silent» 1, then «dead» 2), the
  // journal line the release's with the door said
  const SIL = [{ how: 'refused' }, { at: 0.9 }];
  const R3 = await rootScene(MM, 'root-silent', SIL);
  ok(V9(R3) === 'dead · dead' && R3.n.teardowns === 1 && R3.seen.map((x) => x.code).join() === 'liveness_silent,liveness_dead' && R3.seen.map((x) => x.strikes).join() === '1,2'
    && lines(R3, /TEARDOWN: the mount's own process did not answer a root check 2 sweeps in a row \(no CPU progress\); its control socket did not answer either$/).length === 1,
    `(R3) the door silent at both sweeps ⇒ ${V9(R3)}, torn down — the release's own codes and strikes, the line saying the door`);

  // (R4) THE HELD CHECK IS ONE CHECK: the door answering between two silent sweeps — never a teardown
  const BETWEEN = [{ how: 'refused' }, { at: 1, text: QUIET }, { at: 1, how: 'refused' }];
  const R4 = await rootScene(MM, 'root-between', BETWEEN), R4r = await rootScene(RELEASE, 'root-between-rel', BETWEEN);
  ok(V9(R4) === 'dead · unanswered · dead' && R4.n.teardowns === 0 && R4.seen[2].strikes === 1, `(R4) silent · answered · silent ⇒ ${V9(R4)} (strike ${R4.seen[2].strikes}), no teardown`);
  ok(R4r.n.teardowns === 1 && R4r.seen[1].verdict === 'dead', `RED (the release's road, a copy): ${V9(R4r)} — torn down at the held check's second strike`);

  // (R5) THE CPU OF A HELD CHECK over the whole interval, ONE process (pid and start time; r9718 M2): +400 ticks across the minute (the
  // instant around the held check: +0) — busy inside the episode's clock
  const CPU = [{ how: 'refused', ticks: 1000 }, { at: 1, ticks: 1400 }];
  const R5 = await rootScene(MM, 'root-cpu', CPU, { cpu: { ticks: 1000 } });
  const NOWIN = copyMM(anchored(MOUNTS_SRC, 'if (held && prev && pid && prev.pid === pid', 'if (false && held && prev && pid && prev.pid === pid', 'the held check\'s window'), 'r9711-nowin');
  const R5r = await rootScene(NOWIN, 'root-cpu-rel', CPU, { cpu: { ticks: 1000 } });
  ok(V9(R5) === 'dead · slow' && R5.n.teardowns === 0 && R5.seen[1].code === 'liveness_busy' && V9(R5r) === 'dead · dead' && R5r.n.teardowns === 1,
    `(R5) the held check's CPU over its minute: ${V9(R5)} (working, on the episode's clock); RED (the instant around the held check, the release's window, a copy): ${V9(R5r)} — «cpu +0» witnessed nothing`);

  // (R6) THE REMOUNT AT THE NEXT SWEEP (r9714 (8)): BOTH gates named and passed — the first try marked by the sweep's number (no
  // millisecond race with a 60 s step), the teardown's own 90 s block no bar to it (the block stays for the hub's readers until the mount
  // takes it over); the stopped notice resolved at the next answer (M7)
  const NEXT = [{ how: 'refused' }, { at: 0.9 }, { at: 1, heal: true }];
  const R6 = await rootScene(MM, 'root-next', NEXT);
  const OLDSTEP = copyMM(anchored(MOUNTS_SRC, 'else this._noteReconnectBackoff(m.id, { sweep: this._sweepN || 0 });', 'else this._noteReconnectBackoff(m.id);', 'the teardown\'s first step'), 'r9711-oldstep');   // stale-pins: kept — the red rebuilds the release's line
  const R6r = await rootScene(OLDSTEP, 'root-next-rel', NEXT);
  ok(R6.n.teardowns === 1 && R6.seen[2].mounts === 1 && R6.seen[2].verdict === 'alive' && R6.n.killed === 1 && R6.n.answered >= 1 && R6r.n.teardowns === 1 && R6r.seen[2].mounts === 0,
    `(R6) torn down, mounted again at the NEXT sweep (${R6.seen[2].mounts} mount, ${R6.seen[2].verdict}), the stopped notice filed (${R6.n.killed}) and resolved at its answer (${R6.n.answered}); RED (the release's step and block, a copy): ${R6r.seen[2].mounts} mounts at that sweep`);

  // (R7) A REMOUNT NEVER STARTS OVER A DAEMON NOT YET GONE: a daemon this hub killed at the mount point still stands (this very process's
  // identity stands in for it) ⇒ the try is held, said once; once it has ended the next sweep mounts
  const standing = (R) => { R.mm._killedAt = new Map([[mpOf(R), [{ pid: process.pid, starttime: PI.starttimeOf(process.pid) }]]]); };
  const ended = (R) => { R.mm._killedAt = new Map([[mpOf(R), [{ pid: process.pid, starttime: -1 }]]]); };
  const HOLD = [{ how: 'refused' }, { at: 0.9 }, { at: 1, heal: true, plant: standing }, { at: 1 }, { at: 1, plant: ended }];
  const R7 = await rootScene(MM, 'root-hold', HOLD);
  // the hold out = the release's roads: no hold on the remount roads, and (B-a391, r10633) none on the connect a remount road asks either
  const NOHOLD = copyMM(anchored(anchored(MOUNTS_SRC, '    if (!this._killedStanding(mp)) { this._heldSaid?.delete(mp); return false; }', '    { this._heldSaid?.delete(mp); return false; }', 'the hold'), "    { const hm = this._state.mounts.find((x) => x.id === id); if (hm && !this.isMounted(hm) && this._connectHeld(hm)) return 'held'; }\n", '', "the Connect's hold"), 'r9711-nohold');
  const R7r = await rootScene(NOHOLD, 'root-hold-rel', HOLD.slice(0, 3));
  const deadWords = LIVENESS.wordsFor('dead', 'en', { N: 2 });
  const KEEPLESS = copyMM(anchored(MOUNTS_SRC, 'const vars = LIVENESS.HELD_CAUSES.includes(key) ? { ...(c.params || {}), cause: key } : {};', 'const vars = {};', 'the cause kept'), 'r9782-causeless');
  const R7k = await rootScene(KEEPLESS, 'root-hold-causeless', HOLD.slice(0, 3));
  ok(R7.seen[2].error.startsWith(deadWords + ' — ') && R7.seen[2].error.endsWith(LIVENESS.wordsFor('heldAfter', 'en', {})) && R7k.seen[2].error === LIVENESS.wordsFor('remountHeld', 'en', {}),
    `(R7) r9782 (c): the row KEEPS the teardown's cause, the wait beside it — «${R7.seen[2].error.slice(0, 140)}…»; RED (the cause replaced, the tip, a copy): «${R7k.seen[2].error.slice(0, 80)}…»`);
  ok(R7.seen[2].mounts === 0 && R7.seen[3].mounts === 0 && R7.seen[4].mounts === 1 && lines(R7, /remount held: the daemon this hub killed/).length === 1 && R7.seen[2].code === 'liveness_remountHeld' && R7r.seen[2].mounts === 1,
    `(R7) a killed daemon still standing holds the remount (${R7.seen[2].mounts}, ${R7.seen[3].mounts} mounts; said once, on the row: «${R7.seen[2].error.slice(0, 80)}…»), the sweep after its end mounts (${R7.seen[4].mounts}); RED (the hold out, a copy): mounted over it (${R7r.seen[2].mounts})`);
  // (R7c) …and the PARK's own try asks the same hold: a parked mount whose try is due, the killed daemon standing ⇒ no try, said on the row;
  // ended ⇒ the try. RED (the hold out, a copy): the try starts over the standing daemon
  const parkHold = (M, tag) => quiet(async () => {
    const R = rig(M, tag), mp = mpOf(R); R.st.mounted = false; R.st.hung = false;
    R.rec().parked = { at: R.clock.t - 10 * MIN, verdict: 'wedged', reason: 'the listing hung 2 sweeps in a row while the backend answered each time', strikes: 2, n: 1, nextAt: R.clock.t - MIN, provider: 'OneDrive', mp };
    standing(R); await R.sweep();
    const held = R.st.mounts, code = (R.mm.list().find((x) => x.id === 'od') || {}).errorCode;
    ended(R); R.at(1); await R.sweep();
    return { held, code, after: R.st.mounts };
  });
  const PH = await parkHold(MM, 'root-parkhold'), PHr = await parkHold(NOHOLD, 'root-parkhold-rel');
  ok(PH.held === 0 && PH.code === 'liveness_remountHeld' && PH.after === 1 && PHr.held === 1,
    `(R7c) the park's own try, due, a killed daemon standing ⇒ ${PH.held} tries (the row: ${PH.code}); ended ⇒ ${PH.after}; RED (the hold out, a copy): ${PHr.held} — the try over the standing daemon`);
  // (R7d) B-a391 (主开发 r9782 (1) / r10633): …and A PERSON's CONNECT — NEVER A SECOND DAEMON BESIDE ONE THAT STANDS, whoever asks. The
  // storage disconnected (the person's word), a daemon this hub killed at its mount point still standing (this very process's identity):
  // the press starts nothing and is answered at once ('held', the row's wait words, the record wanted again); the For-you Reconnect door
  // the same (the row's own words, never «checking»); once that process has ended, the sweep's first check connects. RED (today's road,
  // a copy without the Connect's hold): the press starts a second daemon over the standing one
  const pressHold = (M, tag) => quiet(async () => {
    const R = rig(M, tag); R.st.mounted = false; R.st.hung = false; R.rec().desired = 'unmounted';
    standing(R);
    const said = await R.mm.mount('od');
    const row = R.mm.list().find((x) => x.id === 'od') || {}, held = R.st.mounts, desired = R.rec().desired;
    const door = await R.mm.reconnect('od');
    const heldAfterDoor = R.st.mounts;
    ended(R); R.at(1); await R.sweep();
    return { said, held, code: row.errorCode, error: String(row.error || ''), desired, door, heldAfterDoor, after: R.st.mounts };
  });
  const PRESS_FREE = copyMM(anchored(MOUNTS_SRC, "    { const hm = this._state.mounts.find((x) => x.id === id); if (hm && !this.isMounted(hm) && this._connectHeld(hm)) return 'held'; }\n", '', "the Connect's hold"), 'a391-pressfree');
  const PR = await pressHold(MM, 'root-presshold'), PRr = await pressHold(PRESS_FREE, 'root-presshold-rel');
  ok(PR.said === 'held' && PR.held === 0 && PR.code === 'liveness_remountHeld' && PR.error === LIVENESS.wordsFor('remountHeld', 'en', {}) && PR.desired === 'mounted'
    && PR.door && PR.door.ok === false && PR.door.code === 'liveness_remountHeld' && PR.heldAfterDoor === 0 && PR.after === 1 && PRr.held === 1,
    `(R7d) a person's Connect, a killed daemon standing ⇒ «${PR.said}», ${PR.held} starts, answered with the row's wait («${PR.error.slice(0, 70)}…», ${PR.code}), the record wanted (${PR.desired}); the For-you Reconnect the same (${PR.door && PR.door.code}, ${PR.heldAfterDoor} starts); ended ⇒ the sweep connects (${PR.after}); RED (today's road, a copy): ${PRr.held} start — a second daemon over the standing one`);
  // (R7e) r10669: «held» IS NO SUCCESS ON AN AUTOMATIC ROAD — a kill that lands between the sweep reconnect's own hold check and its
  // connect (here: inside the clearing pair's window, the stand-in starter's fusermount) makes the connect answer 'held'; the reconnect's
  // count of tries stays (it is cleared only on a connect). RED (24908b75b's line, a copy: any truthy reply clears it)
  const autoHeld = (M, tag) => quiet(async () => {
    const R = rig(M, tag); R.st.mounted = false; R.st.hung = false;
    rc.fuse = async () => { standing(R); };
    try { await R.sweep(); } finally { rc.fuse = null; }
    const st = R.mm._reconnects?.get('od');
    return { starts: R.st.mounts, kept: !!st, attempts: st ? st.attempts : 0, code: (R.mm.list().find((x) => x.id === 'od') || {}).errorCode };
  });
  const CLEARS = copyMM(anchored(MOUNTS_SRC, "    if (ok && ok !== 'held') this._reconnects.delete(m.id);", '    if (ok) this._reconnects.delete(m.id);', 'the count cleared only on a connect'), 'r10669-clears');   // stale-pins: kept (the copy restores 24908b75b's line, as the RED)
  const AH = await autoHeld(MM, 'root-autoheld'), AHr = await autoHeld(CLEARS, 'root-autoheld-rel');
  ok(AH.starts === 0 && AH.kept && AH.attempts === 1 && AH.code === 'liveness_remountHeld' && AHr.starts === 0 && !AHr.kept,
    `(R7e) the sweep's reconnect, a kill landing in the clearing pair's window: ${AH.starts} starts, the reply «held» (the row ${AH.code}), the count of tries KEPT (${AH.attempts}); RED (24908b75b's line, a copy): the count cleared for nothing (${AHr.kept ? 'kept' : 'cleared'})`);

  // (R7b) the RECORD the hold reads is written by the REAL kill: _killMountDaemon over a stand-in /proc (the scene's own folder) and a
  // stand-in kill — the identity it signalled is kept by its mount point, standing while its stat line says so, forgotten at a zombie.
  // RED (the record not kept on the manager, a copy): nothing holds
  const killRec = (M, tag) => quiet(async () => {
    const R = rig(M, tag), mp = mpOf(R), proc = path.join(R.D, 'proc'), sent = [];
    const statLine = (st) => `4242 (rclone) ${[st, '1', '4242', '4242', '0', '-1', ...Array(13).fill('0'), '777', '0', '0'].join(' ')}\n`;
    for (const d of ['self', '4242']) { fs.mkdirSync(path.join(proc, d), { recursive: true }); fs.writeFileSync(path.join(proc, d, 'stat'), statLine('S')); }
    delete R.mm._killMountDaemon;   // the REAL kill
    R.mm._procOpts = { procRoot: proc, kill: (pid, sig) => sent.push([pid, sig]) };
    R.mm._walk = async () => ({ ids: [], unread: 0 });
    R.mm._daemonIds = new Map([[mp, { pid: 4242, starttime: 777 }]]);
    await R.mm._killMountDaemon(mp);
    const standingNow = R.mm._killedStanding(mp);
    fs.writeFileSync(path.join(proc, '4242', 'stat'), statLine('Z'));
    return { sent, standing: standingNow, after: R.mm._killedStanding(mp), kept: R.mm._killedAt ? R.mm._killedAt.has(mp) : false };
  });
  const KR = await killRec(MM, 'root-killrec');
  const NOREC = copyMM(anchored(MOUNTS_SRC, 'const at = (this._killedAt = this._killedAt || new Map()); at.set(mp,', 'const at = new Map(); at.set(mp,', 'the kill\'s record'), 'r9711-norec');
  const KRr = await killRec(NOREC, 'root-killrec-rel');
  ok(JSON.stringify(KR.sent) === '[[4242,"SIGKILL"]]' && KR.standing === true && KR.after === false && KR.kept === false && KRr.sent.length === 1 && KRr.standing === false,
    `(R7b) the REAL kill keeps what it killed by its mount point: standing ${KR.standing} while its stat line says so, ${KR.after} at a zombie (the record forgotten); RED (not kept, a copy): standing ${KRr.standing}`);

  // (R8) THE PERSON's DOORS the row names («Disconnect and Connect»): in the «unanswered» state, the path BLOCKED, the REAL Disconnect
  // (the person's press: the lazy unmount's road through the stand-in starter) ends the mount, and the Connect starts it again — both
  // pressed while the path is blocked
  const R8 = await rootScene(MM, 'root-doors', [{ text: QUIET }, { at: 1 }]);
  const doors = await quiet(async () => {
    const R = R8.R, mp = mpOf(R), blockedAtDisconnect = !!R.mm.pathBlocked(mp);
    delete R.mm.unmount;   // the REAL unmount road
    rc.fuse = async () => { R.st.mounted = false; };   // the lazy detach ends the kernel mount
    let off; try { off = await R.mm.unmount('od', { press: true }); } finally { rc.fuse = null; }
    const desired = R.rec().desired, blockedAtConnect = !!R.mm.pathBlocked(mp), before = R.st.mounts;
    const on = await R.mm.mount('od').catch((e) => String(e && e.message));
    return { blockedAtDisconnect, off, desired, blockedAtConnect, started: R.st.mounts - before, on };
  });
  ok(R8.seen[1].verdict === 'unanswered' && doors.blockedAtDisconnect && doors.off === true && doors.desired === 'unmounted' && !doors.blockedAtConnect && doors.started === 1,
    `(R8) «Disconnect and Connect» work: Disconnect pressed with the path blocked ⇒ ${doors.off} (desired ${doors.desired}); the hold's block ends with the mount (M3, blocked ${doors.blockedAtConnect}); Connect started a new daemon (${doors.started})`, doors);

  // (R9) ONE ASK A SWEEP on the root road (主开发 r9714 (3)): calls waiting in the daemon's own rate limit while the root check hangs ⇒
  // «paced», its words without a rate not already kept — no options ask in that sweep. RED (the listing road's rate ask on the root road,
  // a copy): a second ask of the door in the same sweep
  const TPS = ['golang.org/x/time/rate.(*Limiter).wait', 'golang.org/x/time/rate.(*Limiter).WaitN', 'golang.org/x/time/rate.(*Limiter).Wait', 'github.com/rclone/rclone/fs/accounting.LimitTPS', 'github.com/rclone/rclone/fs/fshttp.(*Transport).RoundTrip', 'net/http.send'];
  const QP = `goroutine profile: total 52\n41 @ 0x43a1e5 0x40b9cd\n${TPS.map(fr).join('\n')}\n\n2 @ 0x43a1e5 0x40b9cd\n${ON_LOCK.map(fr).join('\n')}\n`;
  const R9 = await rootScene(MM, 'root-paced', [{ text: QP }, { at: 1 }]);
  const ASKRATE = copyMM(anchored(MOUNTS_SRC, '(rootHung ? this._keptRate(m) : await this._pacedRate(m))', 'await this._pacedRate(m)', 'the root road\'s rate'), 'r9711-askrate');
  const R9r = await rootScene(ASKRATE, 'root-paced-rel', [{ text: QP }, { at: 1 }]);
  ok(V9(R9) === 'paced · paced' && R9.seen.every((x) => x.code === 'liveness_pacedQueue' && x.strikes === 0) && R9.asked === 2 && R9.order.length === 0 && R9r.order.includes('options/get'),
    `(R9) the root check hung, 41 calls in the daemon's own rate limit, the provider answering ⇒ ${V9(R9)} — ${R9.asked} profiles in ${R9.seen.length} sweeps and no other ask; RED (the rate asked on the root road, a copy): ${JSON.stringify(R9r.order)}`);

  // (R10) r9718 M1 — EVERY OUTCOME OF THE FRESH ASK, one leg each, through the manager's own reading of it: refused (denied), nothing proved
  // (unknown: the provider's «slow down» to the fresh process), no answer from its starter — each «unanswered», never dead; only SILENCE
  // (hung) is «unreachable». RED (the release's road, a copy): the throttled fresh ask's sweep a strike, the next a teardown
  const OUT = {};
  for (const said of ['denied', 'unknown', 'unanswered', 'hung']) OUT[said] = await rootScene(MM, `root-out-${said}`, [{ text: QUIET, backend: said }, { at: 1 }, { at: 1 }]);
  const OUTr = await rootScene(RELEASE, 'root-out-rel', [{ text: QUIET, backend: 'unknown' }, { at: 1 }]);
  ok(['denied', 'unknown', 'unanswered'].every((k) => V9(OUT[k]) === 'unanswered · unanswered · unanswered' && OUT[k].n.teardowns === 0 && OUT[k].seen.every((x) => x.blocked))
    && V9(OUT.hung) === 'unreachable · unreachable · unreachable' && OUT.hung.seen[0].code === 'liveness_unreachableRoot' && OUT.hung.n.teardowns === 0 && OUTr.n.teardowns === 1,
    `(R10) the fresh check refused ⇒ ${OUT.denied.seen[0].verdict}; it proved nothing ⇒ ${OUT.unknown.seen[0].verdict}; its starter silent ⇒ ${OUT.unanswered.seen[0].verdict}; it got no answer ⇒ ${OUT.hung.seen[0].verdict} — no teardown; RED (the release, a copy): ${V9(OUTr)}`);

  // (R11) r9718 M3 — THE PATH BLOCK HAS NO GAP: at a hung root the block outlasts any late or skipped sweep (renewed at every verdict,
  // lifted by the alive one). RED (the hold as the release's 65 s, a copy of the table): a sweep 70 s late finds the path open
  const late = (S) => Math.round((S.seen[0].until - Date.now()) / 1000);
  const R11 = await rootScene(MM, 'root-gap', [{ text: QUIET }, { at: 1 }, { at: 1, heal: true }]);
  const R11r = await rootScene(table9(anchored(LIVSRC9, 'const ROOT_HOLD = Object.freeze({ blockMs: LIMITED.boundMs + 10 * 60e3 });', 'const ROOT_HOLD = Object.freeze({ blockMs: 65000 });', 'the hold'), 'r9711-hold65'), 'root-gap-rel', [{ text: QUIET }]);
  ok(late(R11) > 30 * 60 && R11.seen[2].verdict === 'alive' && !R11.seen[2].blocked && late(R11r) < 70,
    `(R11) the hold's block reaches ${late(R11)} s ahead (no late sweep outruns it); the alive verdict lifts it (blocked ${R11.seen[2].blocked}); RED (the release's 65 s, a copy): ${late(R11r)} s — a sweep 70 s late finds it open`);

  // (R12) r9718 M4 — THE HUNG ROOT's ROAD WAITS ON NO POOL THREAD: readers inside the mount hold every pool thread (here: every file read
  // and stat never answers) and an OLDER release's DEBUG mark stands on the record (r10014 (A): its one ask back goes beside the road,
  // after the verdict) — the sweep still gives its verdict and its block. REDs (copies): the kept stacks awaited by the road; the older
  // mark's ask back awaited on the road — the sweep never ends
  const turns = (k) => new Promise((r) => { const step = (j) => (j ? setImmediate(() => step(j - 1)) : r()); step(k); });
  // r9782 (f): judged on a MARKER, never a count of loop turns — at the FIRST pool call, has the sweep already given its verdict (its
  // words on the row)? A road that awaits the pool gives it only after; the stalled calls are then let go so every copy ends
  const stalled = async (M, tag) => quiet(async () => {
    const R = rig(M, tag), sock = path.join(R.D, 'od.sock');
    const srv = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/plain' }); res.end(QUIET); });
    await new Promise((r) => srv.listen(sock, r));
    R.mm._rcSocketPick = () => ({ path: sock }); delete R.mm._probeMountpoint;
    rc.ls = async (a, o) => { if (a[0] === '-d') { if (o.onTimeout) o.onTimeout(process.pid); return { started: true, timedOut: true }; } return { started: true, code: 0, stdout: '' }; };
    R.mm._probeBackendAccess = async () => 'ok';
    R.rec().wedgeDebug = { at: R.clock.t, size0: 0 };
    const names = ['readFile', 'stat', 'open', 'mkdir', 'rename', 'writeFile', 'chmod', 'rm'], keep = Object.fromEntries(names.map((k) => [k, fs.promises[k]]));
    let calls = 0, said = null, hit = null; const pend = [], first = new Promise((r) => { hit = r; });
    const never = () => { calls++; if (said === null) { said = R.mm._errors.has('od'); hit(); } return new Promise((res, rej) => pend.push(rej)); };
    for (const k of names) fs.promises[k] = never;
    try {
      const sweep = R.sweep();
      await Promise.race([sweep, first]);   // the sweep's end, or its first pool call — whichever comes first
      const lv = R.mm._liveness?.get('od') || {}, blocked = !!R.mm.pathBlocked(mpOf(R));   // a red copy asks the pool before its first verdict
      for (const rej of pend.splice(0)) rej(Object.assign(new Error('the pool let go'), { code: 'ENOENT' }));
      Object.assign(fs.promises, keep);
      await sweep;
      return { r: said === true ? 'done' : said === false ? 'stuck' : 'no pool call', calls, verdict: lv.verdict, blocked };
    } finally { Object.assign(fs.promises, keep); srv.close(); rc.ls = null; }
  });
  const S12 = await stalled(MM, 'root-pool');
  const AWAITED = copyMM(anchored(MOUNTS_SRC, ') this._rootEvidence(m, v, w);', ') await this._rootEvidence(m, v, w);', 'the kept stacks beside the road'), 'r9711-awaited');
  const BOUNDED = copyMM(anchored(MOUNTS_SRC, 'Promise.resolve().then(() => this._levelBack(m)).catch(() => false); }', 'await this._levelBack(m); }', 'the older mark\'s ask back beside the road'), 'r10014-levelawait');
  const S12a = await stalled(AWAITED, 'root-pool-awaited'), S12b = await stalled(BOUNDED, 'root-pool-bounded');
  ok(S12.r === 'done' && S12.verdict === 'unanswered' && S12.blocked && S12.calls >= 1 && S12a.r === 'stuck' && S12b.r === 'stuck',
    `(R12) every file read and stat stalled (${S12.calls} asked, none answered), an older release's DEBUG mark standing: the sweep ${S12.r} — «${S12.verdict}», the path blocked; REDs (copies): the stacks awaited ⇒ ${S12a.r}; the older mark's ask back awaited on the road ⇒ ${S12b.r}`);

  // (R13) the evidence file's OWN KEEP for hung-root sections (r9718): routine runs never push a wedge's account out — five root sections
  // written after one wedge's account: the account stands, at most EVIDENCE.rootKeep root sections stay
  const keepE = await quiet(async () => {
    const R = rig(MM, 'root-keep'), E = R.mm.constructor.EVIDENCE;
    await R.mm._evidenceWrite(R.rec(), `=== 2026-12-07T00:00:00.000Z strike 2/2, before the teardown — the daemon's own account of itself\n--- its stats\n{}\n--- end of this wedge's account\n`, { wedge: true });
    for (let k = 0; k < 5; k++) await R.mm._rootEvidence(R.rec(), { verdict: 'unanswered', reason: `run ${k}`, teardown: false }, { attr: { held: false }, stacks: { ok: true, ms: 3, out: QUIET } });
    const text = fs.readFileSync(R.mm._evidenceFile('od'), 'utf8');
    return { wedge: text.includes("--- end of this wedge's account"), roots: text.split('\n').filter((l) => / the root check hung/.test(l) && l.startsWith('=== ')).length, keep: E.rootKeep, newest: text.includes('(unanswered: run 4)') };
  });
  const oneWriter = (M, tag) => quiet(async () => {
    const R = rig(M, tag), real = fs.promises.readFile; let release = null, first = true;
    const gate = new Promise((r) => { release = r; });
    fs.promises.readFile = (...a) => { if (!first) return real(...a); first = false; const got = real(...a).catch(() => null); return gate.then(() => got).then((x) => { if (x == null) throw Object.assign(new Error('none'), { code: 'ENOENT' }); return x; }); };
    try {
      const p1 = R.mm._rootEvidence(R.rec(), { verdict: 'unanswered', reason: 'the root', teardown: false }, { attr: { held: false }, stacks: { ok: true, ms: 3, out: QUIET } });
      await turns(5);
      const p2 = R.mm._evidenceWrite(R.rec(), '=== 2026-12-07T00:00:00.000Z strike 1/2: the listing hung while the provider answered — its goroutine stacks\n', {});
      await turns(5); release(); await Promise.all([p1, p2]);
    } finally { fs.promises.readFile = real; }
    const text = fs.readFileSync(R.mm._evidenceFile('od'), 'utf8');
    return { root: / the root check hung/.test(text), strike: /strike 1\/2: the listing hung/.test(text) };
  });
  const OW = await oneWriter(MM, 'root-onewriter');
  const NOQ = copyMM(anchored(MOUNTS_SRC, '    if (!queued) {', '    if (false) {', 'one writer a file'), 'r9711-noqueue');
  const OWr = await oneWriter(NOQ, 'root-onewriter-rel');
  ok(OW.root && OW.strike && !(OWr.root && OWr.strike), `(R14) ONE writer a file: a hung root's section pending on a stalled read, then a strike one's — both land (${OW.root}, ${OW.strike}); RED (no queue, a copy): one rewritten over the other (${OWr.root}, ${OWr.strike})`);

  // ── 主开发 r9782's follow ──
  // (R15) MUST ONE — THE HOLD ENDS WITH THE MOUNT DOWN, whoever took it down: a hung root holds the path 40 min; the daemon then DIES by
  // itself (out of memory, a crash, a kill from a terminal): the hold gives way to the release's own short block (the last verdict's
  // 65 s), and once that has passed the next sweep reconnects. RED (the tip: the hold stands, a copy): the reconnect refused for 40 min
  const pass65 = (R) => { for (const [k, v] of R.mm._blockedPaths || []) if (v - Date.now() <= 65e3) R.mm._blockedPaths.set(k, Date.now() - 1); };   // a minute of wall time, for the short blocks only
  const DIE = [{ text: QUIET }, { at: 1, plant: (R) => { R.mm._daemonAlive = async () => false; } }, { at: 1, heal: true, plant: (R) => { R.mm._daemonAlive = async () => R.st.mounted; pass65(R); } }];
  const R15 = await rootScene(MM, 'root-died', DIE);
  const NOEND = copyMM(anchored(MOUNTS_SRC, '  _endHold(m, lastAt, at = null) {\n    const mp = this.pathOf(m);', '  _endHold(m, lastAt, at = null) {\n    return;\n    const mp = this.pathOf(m);', 'the hold\'s end'), 'r9782-noend');
  const R15r = await rootScene(NOEND, 'root-died-rel', DIE);
  const ahead = (S, i) => Math.round((S.seen[i].until - Date.now()) / 1000);
  // (R15b) its read: the NOT-MOUNTED road too — a mount that leaves the table (a kernel mount; here the stand-in's mount gone) after a
  // hung root: the hold cut to the short block, the reconnect after it. RED (that road's end out, a copy): the hold stands 40 min
  const GONE = [{ text: QUIET }, { at: 1, plant: (R) => { R.st.mounted = false; } }, { at: 1, heal: true, plant: (R) => { pass65(R); } }];
  const R15b = await rootScene(MM, 'root-outoftable', GONE);
  const NOTABLE = copyMM(anchored(MOUNTS_SRC, '          this._endHold(m, this._liveness?.get(m.id)?.at);   // r9782 MUST ONE: a mount out of the table — the hold ends with it, whatever is wanted of it', '', 'the not-mounted road\'s end'), 'r9782-notable');
  const R15br = await rootScene(NOTABLE, 'root-outoftable-rel', GONE);
  ok(ahead(R15b, 1) <= 65 && R15b.seen[2].mounts === 1 && R15br.seen[2].mounts === 0 && ahead(R15br, 1) > 30 * 60,
    `(R15b) a hung root, then the mount out of the table: the hold cut to ${ahead(R15b, 1)} s, the reconnect after it (${R15b.seen[2].mounts}); RED (that road's end out, a copy): blocked ${ahead(R15br, 1)} s, ${R15br.seen[2].mounts} mounts`);
  ok(R15.seen[0].verdict === 'unanswered' && R15.seen[1].verdict === 'died' && ahead(R15, 1) <= 65 && R15.seen[2].mounts === 1 && R15r.seen[2].mounts === 0 && ahead(R15r, 1) > 30 * 60,
    `(R15) a hung root, then the daemon died by itself: the hold cut to ${ahead(R15, 1)} s (the release's short block), the reconnect at the sweep after it (${R15.seen[2].mounts} mount); RED (the tip, a copy): blocked ${ahead(R15r, 1)} s, ${R15r.seen[2].mounts} mounts`);
  // (R15c) r9865 (its read): the died road ends the hold of ITS generation only — a person's Connect that lands inside the internal
  // unmount's await, its own root check hung (its own hold set), keeps that hold. RED (e036ade7d's end, any standing hold, a copy): the
  // new mount's hold cut to the short block
  const connectIn = (R) => {
    R.mm._daemonAlive = async () => false;
    const un = R.mm.unmount;
    R.mm.unmount = async (id, o) => {
      const r = await un(id, o);
      if (o && o.internal) {   // the Connect, inside the await: a new generation, its root check hung, its hold
        const mp = mpOf(R), before = R.mm._blockedPaths.get(mp); R.mm._bumpGen('od'); R.mm._holdNow(R.rec(), mp, R.mm._mountGen.get('od'));
        if (R.mm._blockedPaths.get(mp) === before) { const v = before + 1; R.mm._blockedPaths.set(mp, v); R.mm._holds.set(mp, v); }   // the same millisecond (see R16b)
      }
      return r;
    };
  };
  const CONNECTIN = [{ text: QUIET }, { at: 1, plant: connectIn }];
  const R15c = await rootScene(MM, 'root-died-connect', CONNECTIN);
  const GENLESS = copyMM(anchored(MOUNTS_SRC, '    if (!this._holdStands(mp) || (at && this._blockedPaths?.get(mp) !== at.hold)) return;', '    if (!this._holdStands(mp)) return;', 'the end of its own hold'), 'r9865-genless');   // stale-pins: kept (the red rebuilds e036ade7d's line)
  const R15cr = await rootScene(GENLESS, 'root-died-connect-rel', CONNECTIN);
  ok(R15c.seen[1].verdict === 'died' && ahead(R15c, 1) > 30 * 60 && ahead(R15cr, 1) <= 65,
    `(R15c) the daemon died, a Connect inside the internal unmount (its root hung, its own hold): that hold stands (${ahead(R15c, 1)} s); RED (e036ade7d's end, a copy): cut to ${ahead(R15cr, 1)} s`);
  // (R15d) its read: a person's Disconnect inside the internal unmount's await (the generation moved, no new hold; its own unmount road
  // failed) — the hold that stood still ends (the short block), never 40 min on a disconnected path. RED (95a2d3f82's generation
  // compare, a copy): blocked 40 min
  const disconnectIn = (R) => { R.mm._daemonAlive = async () => false; const un = R.mm.unmount; R.mm.unmount = async (id, o) => { const r = await un(id, o); if (o && o.internal) R.mm._bumpGen('od'); return r; }; };
  const DISCIN = [{ text: QUIET }, { at: 1, plant: disconnectIn }];
  const R15d = await rootScene(MM, 'root-died-disconnect', DISCIN);
  const BYGEN = copyMM(anchored(MOUNTS_SRC, '(at && this._blockedPaths?.get(mp) !== at.hold)', '(at && this._mountGen?.get(m.id) !== at.gen)', 'the end by the hold\'s value'), 'r9865-bygen');
  const R15dr = await rootScene(BYGEN, 'root-died-disconnect-rel', DISCIN);
  ok(R15d.seen[1].verdict === 'died' && ahead(R15d, 1) <= 65 && ahead(R15dr, 1) > 30 * 60,
    `(R15d) the daemon died, a person's Disconnect inside the internal unmount (no new hold): the hold still ends (${ahead(R15d, 1)} s); RED (95a2d3f82's generation compare, a copy): blocked ${ahead(R15dr, 1)} s`);

  // (R16) the race two readers found: a person's Disconnect and Connect inside the root check's bound (the new mount's own unblock
  // before this sweep's hold) — the verdict is dropped (the mount moved) and the hold this sweep set is lifted: the new mount is not
  // blocked. RED (the tip, a copy): a healthy new mount blocked 40 min
  const moved = (R) => { R.mm._bumpGen('od'); R.mm.unblockPath(mpOf(R)); };
  let once16 = false; const onRoot16 = (R) => { if (!once16) { once16 = true; moved(R); } };
  const R16 = await rootScene(MM, 'root-moved', [{ text: QUIET }], { onRoot: onRoot16 });
  const MOVED_LINE = "    if (w && w.attr && w.attr.state === 'hung' && ownHold && ownHold === this._blockedPaths?.get(mp) && (!this._state.mounts.some((x) => x.id === m.id) || this._mountGen?.get(m.id) !== w.gen0)) this.unblockPath(mp);";
  const NOMOVE = copyMM(anchored(MOUNTS_SRC, MOVED_LINE, '', 'the moved hold'), 'r9782-nomove');
  once16 = false; const R16r = await rootScene(NOMOVE, 'root-moved-rel', [{ text: QUIET }], { onRoot: onRoot16 });
  ok(!R16.seen[0].blocked && R16r.seen[0].blocked && ahead(R16r, 0) > 30 * 60, `(R16) the mount moved inside the check: the dropped verdict lifts this sweep's hold (blocked ${R16.seen[0].blocked}); RED (the tip, a copy): blocked ${ahead(R16r, 0)} s`);
  // (R16b) its read: the dropped verdict lifts ONLY the hold its own sweep set — a NEWER mount's check (the person's Connect, its root hung
  // too) sets its own hold while the old sweep asks the door: that hold stands. RED (any standing hold lifted, the first follow's rule,
  // a copy): the new hung mount's path opened
  let once16b = false;
  // the nudge in `newer` (r9865, its read): two holds set in the same millisecond share one value, and identity by value cannot tell them
  // apart — the product cannot reach it (a newer mount's hold comes after its own 6 s root check); a scene can, so it gives the newer
  // hold a value of its own
  const newer = (R) => { if (once16b) return; once16b = true; const mp = mpOf(R), before = R.mm._blockedPaths.get(mp); R.mm._holdNow(R.rec(), mp, R.mm._mountGen.get('od')); if (R.mm._blockedPaths.get(mp) === before) { const v = before + 1; R.mm._blockedPaths.set(mp, v); R.mm._holds.set(mp, v); R.mm._holdSet.set(`od:${R.mm._mountGen.get('od')}`, v); } };
  const ANYHOLD = copyMM(anchored(MOUNTS_SRC, MOVED_LINE, "    if (w && w.attr && w.attr.state === 'hung' && this._holdStands(mp) && (!this._state.mounts.some((x) => x.id === m.id) || this._mountGen?.get(m.id) !== w.gen0)) this.unblockPath(mp);", 'any hold'), 'r9782-anyhold');
  once16 = false; const R16b = await rootScene(MM, 'root-newer', [{ text: QUIET }], { onRoot: onRoot16, onAsk: newer });
  once16 = false; once16b = false; const R16br = await rootScene(ANYHOLD, 'root-newer-rel', [{ text: QUIET }], { onRoot: onRoot16, onAsk: newer });
  ok(R16b.seen[0].blocked && ahead(R16b, 0) > 30 * 60 && !R16br.seen[0].blocked, `(R16b) a newer mount's own hold set inside the old sweep stands (blocked ${ahead(R16b, 0)} s); RED (any standing hold lifted, a copy): blocked ${R16br.seen[0].blocked}`);
  // (R16c) r9865 (its read): a hold's entry never outlives its probe or its record — a probe that throws after its hold was set leaves no
  // entry; two generations of one record keep one; a removed record keeps none. RED (e036ade7d: nothing forgets, a copy): they stay
  const entries = (M, tag) => quiet(async () => {
    const R = rig(M, tag), mp = mpOf(R), real = R.mm._probeLiveness;
    R.mm._probeLiveness = async (m, p) => { R.mm._holdNow(m, p, R.mm._mountGen?.get(m.id)); throw new Error('the probe threw'); };
    let threw = false; try { await R.sweep(); } catch { threw = true; }
    const thrown = R.mm._holdSet ? R.mm._holdSet.size : 0;
    let threwC = false; try { await R.mm._afterMounted(R.rec(), mp); } catch { threwC = true; }   // its read: the connect road's own catch
    const thrownC = R.mm._holdSet ? R.mm._holdSet.size : 0;
    R.mm._probeLiveness = real;
    R.mm._holdNow(R.rec(), mp, 1); R.mm._holdNow(R.rec(), mp, 2);
    const twoGens = R.mm._holdSet.size;
    R.st.mounted = false; await R.mm.remove('od');
    return { threw: threw && threwC, thrown, thrownC, twoGens, removed: R.mm._holdSet.size };
  });
  const FORGETLESS = copyMM(anchored(MOUNTS_SRC, '  _holdForget(id, ...gen) {\n    const hs = this._holdSet; if (!hs) return;', '  _holdForget(id, ...gen) {\n    return;\n    const hs = this._holdSet; if (!hs) return;', 'the entries forgotten'), 'r9865-forgetless');
  const H16 = await entries(MM, 'root-entries'), H16r = await entries(FORGETLESS, 'root-entries-rel');
  ok(H16.threw && H16.thrown === 0 && H16.thrownC === 0 && H16.twoGens === 1 && H16.removed === 0 && H16r.thrown === 1 && H16r.thrownC === 1 && H16r.twoGens === 3 && H16r.removed === 3,
    `(R16c) a probe that threw after its hold, in the sweep ⇒ ${H16.thrown} entries, at a connect ⇒ ${H16.thrownC}; two generations of one record ⇒ ${H16.twoGens}; the record removed ⇒ ${H16.removed}; RED (nothing forgets, a copy): ${H16r.thrown} · ${H16r.thrownC} · ${H16r.twoGens} · ${H16r.removed}`);

  // (R17) r9782 (e) + its read + r9865 (its short round) + r10014 (A): THE EVIDENCE KEEP UNDER ITS BYTE BOUND, at real sizes, in the
  // layouts the PRODUCT writes and wrote — an updated instance's file holds both: through this release's writers over a stand-in door,
  // three wedges (each its strike one's stacks, 128 KiB, then its account: stacks 128 KiB and three answers of 32 KiB) — the first two
  // with the level sections an OLDER release wrote between (its strike one's DEBUG section; the second, the DEBUG log's bound too), the
  // third as this release writes it (no level asked); three healed strike ones (one an older release's: its DEBUG section, then the chain
  // broken; two this release's: their stacks alone) — built once below the cap; then, in each copy, two hung roots (127 KiB) through its
  // own writer: past the 1.5 MiB cap the cut is BY KIND — the healed ones
  // go, every wedge stays WHOLE (its strike one with it). REDs: the cut by age alone (the oldest account gone); a strike one counted as no
  // wedge's; e036ade7d's walk (only roots skipped: the DEBUG section ends it); the walk skipping the DEBUG section but not the bound's
  const big17 = (n, ch) => (ch.repeat(1023) + '\n').repeat(n);
  const layout17 = await quiet(async () => {   // r9865 / r10014 (A): the layout ONCE, below the cap
    const R = rig(MM, 'root-bykind-layout'), E = R.mm.constructor.EVIDENCE, big = big17;
    R.mm._rcAsk = async (m, cmd) => ({ ok: true, out: big(32, 's'), ms: 1 });   // every ask answered, the stats at real sizes
    const stacks = (ch) => ({ ok: true, out: big(128, ch), ms: 3 }), ONE = { strikes: { n: 1, N: 2 } }, TWO = { strikes: { n: 2, N: 2 } };
    // an OLDER release's level section, as its writer wrote it (B-edbe's level writer, at 2.369.437 and before): this release writes none
    const older = (why, level) => R.mm._evidenceWrite(R.rec(), `=== ${new Date().toISOString()} ${why} — the daemon asked to log at ${level} through its control socket: answered in 1 ms\n`, {});
    R.mm._mountGen = new Map();
    for (let k = 1; k <= 3; k++) {   // a wedge; each its own daemon (its account asks its stats: once a daemon)
      R.mm._mountGen.set('od', k);
      await R.mm._wedgeStrikeOne(R.rec(), ONE, stacks('xyz'[k - 1]));
      if (k < 3) await older('strike 1/2: the listing hung while the provider answered', 'DEBUG');
      if (k === 2) await older('its log at DEBUG grew past 8 MiB', 'NOTICE');
      await R.mm._wedgeEvidence(R.rec(), TWO, stacks('XYZ'[k - 1]));
    }
    for (let k = 4; k <= 6; k++) {   // a healed strike one: the first as an older release wrote it, the others as this release writes them
      R.mm._mountGen.set('od', k);
      await R.mm._wedgeStrikeOne(R.rec(), ONE, stacks('h'));
      if (k === 4) { await older('strike 1/2: the listing hung while the provider answered', 'DEBUG'); await older('the chain broken: the listing answered', 'NOTICE'); }   // stale-pins: kept (an older release's section, planted as it wrote it)
    }
    const text = fs.readFileSync(R.mm._evidenceFile('od'), 'utf8');
    return { text, kib: Math.round(Buffer.byteLength(text) / 1024), cap: E.capBytes / 1024 };
  });
  const byKind = (M, tag) => quiet(async () => {   // each copy: the product's layout planted, then two hung roots' sections through ITS OWN writer cross the cap
    const R = rig(M, tag), E = R.mm.constructor.EVIDENCE, f = R.mm._evidenceFile('od');
    fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, layout17.text, { mode: 0o600 });
    for (let k = 0; k < 2; k++) await R.mm._rootEvidence(R.rec(), { verdict: 'unanswered', reason: `run ${k}`, teardown: false }, { attr: { held: false }, stacks: { ok: true, ms: 3, out: big17(127, 'r') } });
    const text = fs.readFileSync(f, 'utf8'), has = (ch) => text.includes(ch.repeat(1023));
    return { wedges: text.split("--- end of this wedge's account").length - 1, ones: ['x', 'y', 'z'].filter(has).join(''), first: has('X'),
      debug: text.split('\n').filter((l) => / — the daemon asked to log at DEBUG /.test(l)).length, kib: Math.round(Buffer.byteLength(text) / 1024), cap: E.capBytes / 1024 };
  });
  const BK = await byKind(MM, 'root-bykind');
  const BYAGE = copyMM(anchored(MOUNTS_SRC, `isWedge = (x) => x.includes("--- end of this wedge's account");`, 'isWedge = () => true;', 'the cut by kind'), 'r9782-byage');
  const NOTOWNED = copyMM(anchored(MOUNTS_SRC, 'owned[i] = j < parts.length && isWedge(parts[j]);', 'owned[i] = false;', 'a strike one owned by its wedge'), 'r9782-notowned');
  const OLDWALK = copyMM(anchored(MOUNTS_SRC, 'while (j < parts.length && between(parts[j])) j++;', 'while (j < parts.length && isRoot(parts[j])) j++;', 'the walk over the sections between'), 'r9865-oldwalk');   // stale-pins: kept (the red rebuilds e036ade7d's walk)
  const NOBOUND = copyMM(anchored(MOUNTS_SRC, '|its log at DEBUG grew past )', ')', 'the bound\'s section between'), 'r9865-nobound');
  const BKr = await byKind(BYAGE, 'root-bykind-rel'), BKo = await byKind(NOTOWNED, 'root-bykind-owned'), BKw = await byKind(OLDWALK, 'root-bykind-walk'), BKn = await byKind(NOBOUND, 'root-bykind-bound');
  ok(layout17.kib < layout17.cap && BK.wedges === 3 && BK.first && BK.ones === 'xyz' && BK.debug >= 2 && BK.kib <= BK.cap && BKr.wedges === 2 && !BKr.first && BKo.wedges === 3 && BKo.ones !== 'xyz'
    && BKw.wedges === 3 && BKw.ones !== 'xyz' && BKn.wedges === 3 && !BKn.ones.includes('y'),
    `(R17) the product's own layouts (this release's and an older one's), real sizes past the ${BK.cap} KiB cap: ${BK.wedges} wedges kept whole, each with its strike one (${BK.ones}; ${BK.kib} KiB); REDs (copies): by age alone ${BKr.wedges} kept, the oldest gone; a strike one no wedge's ⇒ ${BKo.ones || 'none'} kept; e036ade7d's walk ⇒ ${BKw.ones || 'none'}; the bound's section not skipped ⇒ ${BKn.ones || 'none'}`);

  // (R18) r9782 (f) + its read — THE CPU WINDOW's SAME-PROCESS LAW, both halves: a daemon restarted between two sweeps — another pid, or
  // the SAME pid with another start time (a stand-in /proc of the scene's own) — falls back to the instant window: «cpu +0» of the new
  // process, the strike stands. RED (the identity check out, a copy): the old process's ticks read as the new one's — «busy», withheld
  const RESTART = [{ how: 'refused', ticks: 1000 }, { at: 1, ticks: 1400, pid: 4343 }];
  const R18 = await rootScene(MM, 'root-cpu-pid', RESTART, { cpu: { ticks: 1000 } });
  const NOID = copyMM(anchored(MOUNTS_SRC, 'prev.pid === pid && prev.start === start && ', '', 'the same process'), 'r9782-noid');
  const R18r = await rootScene(NOID, 'root-cpu-pid-rel', RESTART, { cpu: { ticks: 1000 } });
  const statAt = (R, start) => { const proc = path.join(R.D, 'proc'), line = `4242 (rclone) ${['S', '1', '4242', '4242', '0', '-1', ...Array(13).fill('0'), String(start), '0', '0'].join(' ')}\n`;
    for (const d of ['self', '4242']) { fs.mkdirSync(path.join(proc, d), { recursive: true }); fs.writeFileSync(path.join(proc, d, 'stat'), line); }
    R.mm._procOpts = { procRoot: proc }; };
  const REBORN = [{ how: 'refused', ticks: 1000, plant: (R) => statAt(R, 777) }, { at: 1, ticks: 1400, plant: (R) => statAt(R, 888) }];
  const R18s = await rootScene(MM, 'root-cpu-start', REBORN, { cpu: { ticks: 1000 } }), R18sr = await rootScene(NOID, 'root-cpu-start-rel', REBORN, { cpu: { ticks: 1000 } });
  ok(V9(R18) === 'dead · dead' && R18.n.teardowns === 1 && V9(R18r) === 'dead · slow' && V9(R18s) === 'dead · dead' && V9(R18sr) === 'dead · slow',
    `(R18) a daemon restarted between sweeps — another pid ⇒ ${V9(R18)}, the same pid born again ⇒ ${V9(R18s)} (its own instant window); RED (no identity check, a copy): ${V9(R18r)} · ${V9(R18sr)}`);
  const keepOf = (M, tag) => quiet(async () => {
    const R = rig(M, tag);
    for (let k = 0; k < 5; k++) await R.mm._rootEvidence(R.rec(), { verdict: 'unanswered', reason: `run ${k}`, teardown: false }, { attr: { held: false }, stacks: { ok: true, ms: 3, out: QUIET } });
    return fs.readFileSync(R.mm._evidenceFile('od'), 'utf8').split('\n').filter((l) => / the root check hung/.test(l) && l.startsWith('=== ')).length;
  });
  const NOKEEP = copyMM(anchored(MOUNTS_SRC, '{ rootKeep: E.rootKeep })', '{ rootKeep: 0 })', 'the hung root\'s own keep'), 'r9782-nokeep');
  const keptRed = await keepOf(NOKEEP, 'root-keep-rel');
  ok(keptRed === 5, `(R13) RED (no keep of its own, a copy): ${keptRed} root sections kept of 5`);
  ok(keepE.wedge && keepE.roots === keepE.keep && keepE.newest, `(R13) five hung-root sections after a wedge's account: the account stands (${keepE.wedge}), ${keepE.roots} root sections kept (their own keep ${keepE.keep}), the newest among them`);
}

report();
