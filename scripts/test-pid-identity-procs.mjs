#!/usr/bin/env node
// test-pid-identity-procs — test-pid-identity's REAL-PROCESS legs, MOVED VERBATIM (B-0bd4 U1 follow, lane bl-chat-c, 主开发 r7364 and the
// tier rule's named-debt bound of three: test-pid-identity read 13.1 s alone, and these legs took 10.8 s of it — each stops or
// signals real processes, and a keeper's stop waits its own 2.5 s before its second signal by design). Here: THE REAL KEEPER's stop
// over stub children (a true / a wrong birth / two birth-less records — never signalled since B-0bd4 U2; two mutant keepers RED: one
// that compares nothing, one with the release's command-line rung), A BIRTH-LESS META STAYING BIRTH-LESS (a real older-shaped daemon:
// a run attaches to it by its liveness and writes no birth, a stop signals neither; RED: U2's first liveness), THE MAY-RUN MARK
// (B-0bd4 U2 (b), 主开发 r7574 / r7640: the mark for a reader that said --caps mayrun, the degradation for one that did not, the way out
// through stop; each with its RED), and THE TWO SH KILLS over a local sh (the writer sweep's shared legs and the ssh kill's template,
// each with the release's legacy rung planted back RED). Their in-process neighbours (the
// keeper's SHIPPED TWIN pin, the sweep's parse and words) stay in the fast scripts/test-pid-identity.mjs.
// Heavy: real processes, a 2.5 s grace per stop; no browser, no hub. Run: node scripts/test-pid-identity-procs.mjs
import './scratch.mjs';
import { anchored } from './scratch.mjs';   // r7941: a planted edit of a handed text goes through the anchored door (test-suite-files-parse)   // FIRST (B-ba47): the re-home before any of its code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { armEnds } from './lib/held-ends.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — swapped arguments (B-1747: a swap is a crash, never a green leg)`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-pid-procs-'));
const PI = require(path.join(REPO, 'src/proc-identity.js'));
const E = await import('./lib/ends-by-identity.mjs');   // the kill law's identity ends
const KEEPER = path.join(REPO, 'data/bin/vibespace-remote-keeper');
const keeperSrc = fs.readFileSync(KEEPER, 'utf8');
const sleeper = () => { const c = spawn('sleep', ['30'], { stdio: 'ignore' }); return { c, gone: new Promise((r) => c.on('exit', (code, sg) => r(sg))) }; };

console.log('— the real keeper\'s stop, a birth-less meta, the may-run mark, the two sh kills (real processes)');
// ── THE REAL KEEPER's stop over a stub child (a scratch sleep standing in for claude): a meta per case, `stop <sid>`
const keeperRun = (file, dir, args, opt = {}) => new Promise((res) => {
  const k = spawn(process.execPath, [file, ...args], { env: { ...process.env, VIBESPACE_KEEPER_DIR: dir }, stdio: ['ignore', 'pipe', 'pipe'], ...opt });
  let out = '', err = ''; k.stdout.on('data', (d) => { out += d; }); k.stderr.on('data', (d) => { err += d; });
  k.on('exit', (code) => res({ code, out, err }));
});
const isAlive = (pid) => { try { process.kill(pid, 0); } catch { return false; } const st = (() => { try { return fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); } catch { return ''; } })(); return st ? st[st.lastIndexOf(')') + 2] !== 'Z' : true; };
const stopCase = async (file, meta, tag) => {
  const dir = fs.mkdtempSync(path.join(tmp, 'run-')); const sid = 'pid-close-' + tag;
  const S = sleeper(); await new Promise((r) => setTimeout(r, 50));
  const m = meta(S.c.pid);
  fs.writeFileSync(path.join(dir, sid + '.json'), JSON.stringify(m)); fs.writeFileSync(path.join(dir, sid + '.out'), '');
  const r = await keeperRun(file, dir, ['stop', sid]);
  await new Promise((rr) => setTimeout(rr, 100));
  const lived = isAlive(S.c.pid);
  const after = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, sid + '.json'), 'utf8')); } catch { return null; } })();
  try { S.c.kill('SIGKILL'); } catch { }
  return { ...r, lived, pid: S.c.pid, after };
};
const CASES = {
  trueBirth: (pid) => ({ childPid: pid, childStart: PI.startToken(pid), bootId: PI.bootToken(), cmd: ['sleep', '30'], mode: 'fifo', startedAt: Date.now() }),
  wrongBirth: (pid) => ({ childPid: pid, childStart: 'l1', bootId: PI.bootToken(), cmd: ['sleep', '30'], mode: 'fifo', startedAt: Date.now() }),
  birthlessOurs: (pid) => ({ childPid: pid, cmd: ['sleep', '30'], mode: 'fifo', startedAt: Date.now() }),       // an older keeper's meta: no birth, argv0 matches
  birthlessStranger: (pid) => ({ childPid: pid, cmd: ['claude', '-p'], mode: 'fifo', startedAt: Date.now() }), // no birth, argv0 does NOT match
};
const keeperTable = async (file) => Object.fromEntries(await Promise.all(Object.entries(CASES).map(async ([k, f]) => [k, await stopCase(file, f, k + '-' + path.basename(file))])));
// mutants on the same table: a copy that compares nothing, and a copy with the release's command-line rung planted back
const mutKeeper = (name, from, to) => { const t = keeperSrc.replace(from, to); if (t === keeperSrc) throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`); const f = path.join(tmp, name); fs.writeFileSync(f, t); return f; };
// (主开发 r7941 (1): the stop reads the child through childVerdict — r8261: childLife's one read — so the copy that compares nothing
// compares nothing THERE too)
const mNoCompare = (() => {
  const f = mutKeeper('keeper-no-compare', "  if (v === 'same') return true;", '  return true;');
  const t = fs.readFileSync(f, 'utf8'), u = t.replace("  const v = tokenVerdict(pid, m.childStart, m.bootId);\n  return { life: v === 'same' ? 'same' :", "  const v = 'same';\n  return { life: v === 'same' ? 'same' :");
  if (u === t) throw new Error('ANCHOR GONE: childVerdict\'s compare — move the control\'s anchor with the product line (B-0d3e)');
  fs.writeFileSync(f, u); return f;
})();
// B-0bd4 U2: THE RELEASE's RUNG — a birth-less record proven by its command line (the child by its argv0, the keeper by its own path and session)
// …and the release's STOP with it (主开发 r7811 (A)): the stop's hold over a child that may still be ours would refuse that record before
// any rung is asked, so the control plants the release's stop whole — the rung AND the targets taken with no hold
const STOP_HOLD = "    const cv = childVerdict(m);\n    if (cv === 'may') {\n      proven(m, 'keeper');   // the daemon's own refusal line only: it decides nothing here, and nothing is signalled\n      for (const r of REFUSED) console.log('REFUSED:' + r);\n      for (const p of UNPROVEN) console.log('UNPROVEN:' + p);\n      console.log('not stopped');\n      process.exit(0);\n    }\n    const targets = [...(cv === 'ours' ? ['child'] : []), ...(proven(m, 'keeper') ? ['keeper'] : [])];\n";   // the stop's one read and its hold (主开发 r7811 (a) / r7941 (1))
const mCmdline = (() => {
  const f = mutKeeper('keeper-cmdline-rung', "  if (!tok) {   // B-0bd4 U2", "  if (!tok) { const c = pidCmdline(pid); return pidAlive(pid) && (role === 'child' ? (c === '' || (!!(m.cmd && m.cmd[0]) && c.includes(path.basename(String(m.cmd[0]))))) : isKeeperPid(pid));   // RED: the release's rung —");
  const t = fs.readFileSync(f, 'utf8'), u = t.replace(STOP_HOLD, "    const targets = ['child', 'keeper'].filter((role) => proven(m, role));\n");   // stale-pins: kept (the release's stop line, planted back)
  if (u === t) throw new Error('ANCHOR GONE: the stop\'s hold — move the control\'s anchor with the product line (B-0d3e)');
  fs.writeFileSync(f, u); return f;
})();
const [KT, MT1, MT2] = await Promise.all([keeperTable(KEEPER), keeperTable(mNoCompare), keeperTable(mCmdline)]); // stop waits 2.5 s — the 12 stops run at once
ok(!KT.trueBirth.lived && /stopped/.test(KT.trueBirth.out), `keeper stop, the TRUE birth: the child is signalled (${JSON.stringify(KT.trueBirth.out.trim())})`);
ok(KT.wrongBirth.lived && new RegExp(`^REFUSED:${KT.wrongBirth.pid}:pid-recycled$`, 'm').test(KT.wrongBirth.out) && /now belongs to another process — pid-recycled, not signalled/.test(KT.wrongBirth.err), `keeper stop, a WRONG birth: never signalled, refused BY NAME on stdout (REFUSED:<pid>:pid-recycled) + its journal line (${JSON.stringify(KT.wrongBirth.out.trim())})`);
const BO = KT.birthlessOurs;
ok(BO.lived && new RegExp(`^UNPROVEN:${BO.pid}$`, 'm').test(BO.out) && /^not stopped$/m.test(BO.out) && !/^stopped$/m.test(BO.out) && !!BO.after && BO.after.exited === undefined && (BO.err.match(/its record holds no birth — not signalled/g) || []).length === 1,
  `keeper stop, a BIRTH-LESS meta whose argv0 matches (an older keeper wrote it): NEVER signalled (B-0bd4 U2) — UNPROVEN and «not stopped», nothing written as ended, said once (${JSON.stringify(BO.out.trim())})`);
ok(KT.birthlessStranger.lived && /^not stopped$/m.test(KT.birthlessStranger.out) && !!KT.birthlessStranger.after && KT.birthlessStranger.after.exited === undefined, 'keeper stop, a birth-less meta whose argv0 does not match: not signalled either, «not stopped»');
ok(!!MT1 && !MT1.wrongBirth.lived, 'CONTROL: a keeper copy that compares nothing SIGTERMs the wrong-birth child — the wrong-birth leg above is RED on it');
ok(!!MT2 && !MT2.birthlessOurs.lived && /^stopped$/m.test(MT2.birthlessOurs.out) && MT2.birthlessStranger.lived, 'RED: the release\'s command-line rung planted back signals the birth-less record whose argv0 matches and writes it «stopped» — the birth-less leg above is RED on it');


// ── 主开发 r8258 / r8261: THE NEAR-TWINS MADE ONE (childLife, the boot's proof FIRST, read by the stop and the sweep). A birth-less
//    record from ANOTHER BOOT of this machine whose pid answers now (this suite's own sleep: a stranger of this boot): the stop
//    signals NOTHING (the sleep lives) and writes the end — never «not stopped» for good. RED: the boot's proof taken out of
//    childLife (the stop as U2 stood: a birth-less record read «may», «not stopped» at every stop).
{
  const OTHER_BOOT = '00000000-0000-0000-0000-000000000100';   // the kernel's boot id shape, never this boot's
  const otherBootBirthless = (pid) => ({ childPid: pid, bootId: OTHER_BOOT, cmd: ['sleep', '30'], mode: 'fifo', startedAt: Date.now() });
  const mNoBoot = mutKeeper('keeper-no-boot-proof', "  if (!(Number(pid) > 1) || otherBoot(m) || !pidAlive(pid)) return { life: 'not', why: null };", "  if (!(Number(pid) > 1) || !pidAlive(pid)) return { life: 'not', why: null };");   // stale-pins: kept (the stop as U2 stood)
  const [OB, OBR] = await Promise.all([stopCase(KEEPER, otherBootBirthless, 'other-boot'), stopCase(mNoBoot, otherBootBirthless, 'other-boot-red')]);
  if (!PI.bootToken()) ok(false, 'NOT FORMED (r8261): this host gives no boot id — the other-boot stop is not judged');
  else {
    ok(OB.lived && /^stopped$/m.test(OB.out) && !/^not stopped$/m.test(OB.out) && !/^UNPROVEN:/m.test(OB.out) && !!OB.after && OB.after.exited !== undefined,
      `keeper stop, a BIRTH-LESS record from ANOTHER BOOT whose pid answers now (a stranger of this boot): NOT signalled (it lives), the end WRITTEN, «stopped», no UNPROVEN line (${JSON.stringify(OB.out.trim())})`);
    ok(OBR.lived && /^not stopped$/m.test(OBR.out) && !!OBR.after && OBR.after.exited === undefined,
      `RED (the boot's proof taken out of childLife, the stop as U2 stood): the same record reads «may» — «not stopped», nothing written as ended, at every stop (${JSON.stringify(OBR.out.trim())})`);
  }
}
// ── A BIRTH-LESS META STAYS BIRTH-LESS (B-0bd4 U2: nothing re-records a birth; the release wrote both back here): a real keeper daemon,
//    its meta stripped of the births (an older keeper's shape). A `run` ATTACHES to the live daemon — its liveness by its command line
//    (alive()), never a second daemon — writes no birth and says so once; `stop` then signals NEITHER (UNPROVEN for both, «not stopped»,
//    nothing written). RED: the liveness by the birth alone (U2's first form) reads the live older daemon as dead and starts an
//    output-only takeover daemon beside it.
const birthlessDaemon = async (tag) => {
  const dir = fs.mkdtempSync(path.join(tmp, 'run-')); const sid = 'pid-birthless-' + tag;
  const d = spawn(process.execPath, [KEEPER, 'daemon', sid, '--', 'sleep', '30'], { env: { ...process.env, VIBESPACE_KEEPER_DIR: dir }, stdio: 'ignore', detached: true });
  const metaP = path.join(dir, sid + '.json');
  const until = Date.now() + 5000;
  while (Date.now() < until && !(fs.existsSync(path.join(dir, sid + '.sock')) && fs.existsSync(metaP))) await new Promise((r) => setTimeout(r, 50));
  const born = JSON.parse(fs.readFileSync(metaP, 'utf8'));
  const { childStart, keeperStart, bootId, ...older } = born;
  fs.writeFileSync(metaP, JSON.stringify(older));
  return { dir, sid, d, metaP, born };
};
// 主开发 r7941 (8): the run ends on its FACT under a named counted expiry, never a fixed 700 ms — the real run on its own line that it
// read the birth-less meta (the branch follows it in the same turn), its RED on the takeover's own record in the meta
const RUN_EXPIRY_MS = 15000;
const runUntil = async (file, B, fact) => {
  const att = spawn(process.execPath, [file, 'run', B.sid, '0'], { env: { ...process.env, VIBESPACE_KEEPER_DIR: B.dir }, stdio: ['pipe', 'ignore', 'pipe'] });
  let e = ''; att.stderr.on('data', (x) => { e += x; });
  const t0 = Date.now(); let formed = false;
  while (Date.now() - t0 < RUN_EXPIRY_MS && !(formed = fact(e))) await new Promise((r) => setTimeout(r, 50));
  try { att.kill('SIGKILL'); } catch { }   // this suite's own spawn (the run's attach), by its handle
  return { e, formed };
};
// the belt: the keeper's child by ITS RECORDED BIRTH, the daemon through the handle this suite holds — never a bare number (the kill
// law: scripts/lib/ends-by-identity.mjs)
const endDaemon = (B) => { E.endId(PI.identityFromToken(Number(B.born.childPid), String(B.born.childStart), String(B.born.bootId || '')), 'SIGKILL'); E.endChild(B.d, 'SIGKILL'); };
{
  const [B, BX] = await Promise.all([birthlessDaemon('real'), birthlessDaemon('red')]);
  ok(B.born.childStart === PI.startToken(B.born.childPid) && B.born.keeperStart === PI.startToken(B.d.pid) && B.born.bootId === PI.bootToken(), `a new keeper daemon records each pid WITH its birth in the same write (childStart ${B.born.childStart}, keeperStart ${B.born.keeperStart})`);
  const mLive = mutKeeper('keeper-liveness-by-birth', "  if (!(m.keeperStart ? proven(m, 'keeper') : isKeeperPid(m.keeperPid))) return false;", "  if (!proven(m, 'keeper')) return false;");   // stale-pins: kept — U2's first liveness, planted by this RED on purpose
  const tookOver = () => { try { const x = JSON.parse(fs.readFileSync(BX.metaP, 'utf8')); return !!x.keeperPid && x.keeperPid !== BX.born.keeperPid; } catch { return false; } };
  const [RA, RX] = await Promise.all([runUntil(KEEPER, B, (e) => /nothing is re-recorded/.test(e)), runUntil(mLive, BX, (e) => /a takeover for its output only/.test(e) && tookOver())]);
  const attErr = RA.e, redErr = RX.e;
  if (!RA.formed || !RX.formed) ok(false, `NOT FORMED: the run did not reach its branch within ${RUN_EXPIRY_MS / 1000} s (the real run ${RA.formed}, the red ${RX.formed}) — what it said: ${JSON.stringify({ real: attErr.slice(-200), red: redErr.slice(-200) })}`);
  const re = JSON.parse(fs.readFileSync(B.metaP, 'utf8'));
  ok(re.childStart === undefined && re.keeperStart === undefined && re.keeperPid === B.born.keeperPid && /this meta holds no recorded birth for its child and its keeper — nothing is re-recorded, nothing of it is signalled/.test(attErr) && !/takeover/.test(attErr),
    `a run on a birth-less meta ATTACHES to the live older daemon (its liveness by its command line), writes no birth, says it once (${JSON.stringify((attErr.match(/this meta holds no recorded birth[^\n]*/) || [''])[0])})`);
  ok(/a takeover for its output only/.test(redErr), 'RED: the liveness by the birth alone (U2\'s first form) reads the live older daemon as dead and starts an output-only takeover daemon beside it');
  // the RED's takeover daemon (the copy's own spawn) ends by ITS recorded birth when it wrote one — never a bare number
  const rx = (() => { try { return JSON.parse(fs.readFileSync(BX.metaP, 'utf8')); } catch { return {}; } })();
  if (rx.keeperPid && rx.keeperStart && rx.keeperPid !== BX.born.keeperPid) E.endId(PI.identityFromToken(Number(rx.keeperPid), String(rx.keeperStart), String(rx.bootId || '')), 'SIGKILL');
  const st = await keeperRun(KEEPER, B.dir, ['stop', B.sid]);
  await new Promise((r) => setTimeout(r, 400));
  const after = JSON.parse(fs.readFileSync(B.metaP, 'utf8'));
  ok(/^not stopped$/m.test(st.out) && new RegExp(`^UNPROVEN:${B.born.childPid}$`, 'm').test(st.out) && new RegExp(`^UNPROVEN:${B.born.keeperPid}$`, 'm').test(st.out) && isAlive(B.born.childPid) && isAlive(B.d.pid) && after.exited === undefined,
    `stop then signals NEITHER (UNPROVEN for the child and the keeper, «not stopped», nothing written as ended): ${JSON.stringify(st.out.trim())}`);
  endDaemon(B); endDaemon(BX);
}

// ── THE TAKEOVER FOR ITS OUTPUT ONLY (B-0bd4 U2, 主开发 r6855 (a)): a FIFO claude (this suite's scratch sleep) whose daemon is gone and
//    whose record holds no birth. A run takes it over FOR ITS OUTPUT ONLY: the takeover daemon records its own birth, marks the meta
//    outputOnly and never mints the child's; its SIGTERM leaves the child alone and writes nothing ended. RED: a takeover whose SIGTERM
//    has no output-only branch writes the crash (143) over a child that may still run.
{
  const fifoOrphan = async (tag, inDir = null) => {   // inDir: a run folder under a scratch home (the stop's legs below)
    const dir = inDir ? (fs.mkdirSync(inDir, { recursive: true }), inDir) : fs.mkdtempSync(path.join(tmp, 'run-')); const sid = 'pid-takeover-' + tag;
    const S = sleeper(); await new Promise((r) => setTimeout(r, 50));
    fs.writeFileSync(path.join(dir, sid + '.json'), JSON.stringify({ childPid: S.c.pid, cmd: ['sleep', '30'], mode: 'fifo', startedAt: Date.now() }));
    fs.writeFileSync(path.join(dir, sid + '.out'), '');
    // 主开发 r7806 (box row 2252): a record that says mode fifo has its FIFO beside it, as the keeper's own daemon makes it (mkfifo -m 600
    // <sid>.in). Planted without it, the takeover daemon ended at «takeover: fifo gone» in its own journal (<sid>.err), on every host
    const fifo = spawnSync('mkfifo', ['-m', '600', path.join(dir, sid + '.in')], { stdio: 'ignore' }).status === 0;
    return { dir, sid, S, fifo, meta: () => { try { return JSON.parse(fs.readFileSync(path.join(dir, sid + '.json'), 'utf8')); } catch { return null; } },
      daemonJournal: () => { try { return fs.readFileSync(path.join(dir, sid + '.err'), 'utf8'); } catch { return ''; } } };
  };
  const mNoOut = mutKeeper('keeper-takeover-ends-it', "      else if (cvT === 'may') { log('stopped watching pid ' + childPid + ': not stopped — it may still run'); process.exit(0); }\n", '');
  // r7735: the run is ended on the FACT — the takeover daemon's own record in the meta — under a NAMED, counted expiry, never a fixed
  // 700 ms. r7806: the box's rows 2230 and 2252 were not the clock (2252 ran alone, unloaded) but the scene, a fifo record with no FIFO;
  // a scene that does not form SAYS WHAT IT SAW: the takeover daemon's pid, whether it still lives, and its own journal's last lines
  const TAKEOVER_EXPIRY_MS = 15000;
  const runUntilRecorded = async (file, O) => {
    const att = spawn(process.execPath, [file, 'run', O.sid, '0'], { env: { ...process.env, VIBESPACE_KEEPER_DIR: O.dir }, stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; att.stderr.on('data', (x) => { err += x; });
    const t0 = Date.now(); let m = null, formed = false;
    while (Date.now() - t0 < TAKEOVER_EXPIRY_MS) { m = O.meta(); if (m && m.keeperPid && m.keeperStart) { formed = true; break; } await new Promise((r) => setTimeout(r, 50)); }
    // what a scene that did not form saw: the daemon is the keeper's detached spawn (its exit code is not this suite's to read): whether
    // it still lives (signal 0 sends nothing) and its own journal, whose last line says its end
    const dpid = Number((/daemon starting pid=(\d+)/.exec(err) || [])[1]) || null;
    const saw = formed ? null : { daemon: dpid ? `pid ${dpid} ${isAlive(dpid) ? 'still lives' : 'is gone'}` : 'never started', itsJournalEnds: O.daemonJournal().slice(-200) };
    try { att.kill('SIGKILL'); } catch { }   // this suite's own spawn (the run's attach), by its handle
    return { err, m, formed, saw };
  };
  const [T, TR] = await Promise.all([fifoOrphan('real'), fifoOrphan('red')]);
  const [t, tr] = await Promise.all([runUntilRecorded(KEEPER, T), runUntilRecorded(mNoOut, TR)]);
  const daemonId = (x) => (x.m && x.m.keeperPid && x.m.keeperStart ? PI.identityFromToken(Number(x.m.keeperPid), String(x.m.keeperStart), String(x.m.bootId || '')) : null);
  if (!T.fifo || !TR.fifo) {
    ok(false, `NOT FORMED: mkfifo made no FIFO beside the planted fifo record (the real scene ${T.fifo}, the red ${TR.fifo}) — nothing of the takeover is judged`);
  } else if (!t.formed || !tr.formed) {
    ok(false, `NOT FORMED: the takeover daemon wrote no record within ${TAKEOVER_EXPIRY_MS / 1000} s (the real keeper ${t.formed}, the red copy ${tr.formed}) — nothing of the takeover is judged; what it saw: ${JSON.stringify({ real: t.saw, red: tr.saw })}; the run's journal ends ${JSON.stringify(((t.formed ? tr : t).err || '').slice(-200))}`);
  } else {
    ok(/a takeover for its output only/.test(t.err) && t.m.outputOnly === true && !t.m.childStart && t.m.keeperPid > 0 && isAlive(T.S.c.pid),
      `the takeover of a birth-less FIFO child is for its OUTPUT ONLY (marked), the child's birth never minted, the child alive (${JSON.stringify({ outputOnly: t.m.outputOnly, childStart: t.m.childStart })})`);
    const ids = [t, tr].map(daemonId);
    for (const id of ids) if (id) E.endId(id, 'SIGTERM');   // the takeover daemons, by THEIR recorded births (the kill law)
    // 主开发 r10342 (C): NO FIXED SLEEP. Each takeover daemon writes its record at its end and then exits, so its END — its recorded birth
    // no longer standing — is waited on, under a named expiry; one that outlives it is said and nothing is judged. The 3600 ms this
    // replaced stood on the wrong side of the clock for the green leg too: a late wrong write after it would have been missed.
    const DAEMON_END_EXPIRY_MS = 15000, tEnd = Date.now();
    const standing = () => ids.filter((id) => id && PI.aliveIdentity(id) !== false);
    while (standing().length && Date.now() - tEnd < DAEMON_END_EXPIRY_MS) await new Promise((r) => setTimeout(r, 50));
    const outlived = standing();
    if (outlived.length) {
      ok(false, `NOT FORMED: ${outlived.length} takeover daemon(s) still stand ${DAEMON_END_EXPIRY_MS / 1000} s after their SIGTERM (pid ${outlived.map((id) => id.pid).join(', ')}) — neither record is judged`);
    } else {
      const tm = T.meta() || {}, trm = TR.meta() || {};
      ok(isAlive(T.S.c.pid) && tm.exited === undefined, 'its SIGTERM leaves the child alone and writes nothing ended (it may still run) — read after its daemon ended');
      ok(trm.exited === 143, 'RED: a takeover whose SIGTERM has no output-only branch writes the crash (143) over a child that may still run — read after its daemon ended');
    }
  }
  for (const x of [t, tr]) { const id = daemonId(x); if (id) E.endId(id, 'SIGKILL'); }
  for (const o of [T, TR]) { try { o.S.c.kill('SIGKILL'); } catch { } }

  // ── 主开发 r7809 / r7811 (a): a STOP over a LIVE output-only takeover. Its record holds the takeover daemon's birth (proven) and none
  //    for the child (UNPROVEN). The stop ends BEFORE any signal: «not stopped», the daemon still serving, the pipe and the record kept,
  //    nothing written as ended; and the NEXT Resume (U1's writer sweep over the same record) is refused again: the second writer never
  //    comes. RED: the stop as it stood signals the daemon and counts it «sent»: it writes the end (130) over the child, removes the
  //    pipe, and the next sweep skips the ended record, so the Resume is admitted beside a child that may still run.
  {
    const WSx = require(path.join(REPO, 'src/writer-sweep.js'));
    const HOLD = STOP_HOLD;
    const mStopRel = mutKeeper('keeper-stop-counts-its-daemon', HOLD, "    const targets = ['child', 'keeper'].filter((role) => proven(m, role));\n");   // stale-pins: kept (the RED plants the stop's line as it stood)
    const stopScene = async (stopFile, tag) => {
      const home = fs.mkdtempSync(path.join(tmp, 'home-stop-'));
      const O = await fifoOrphan('stop-' + tag, path.join(home, '.vibespace', 'run'));
      const rf = path.join(O.dir, O.sid + '.json');
      fs.writeFileSync(rf, JSON.stringify({ ...JSON.parse(fs.readFileSync(rf, 'utf8')), claudeSessionId: 'rid-777' }));   // the conversation's id, as the keeper's sniff records it (the sweep finds its record by it)
      const r = await runUntilRecorded(KEEPER, O);
      const res = { O, r, formed: r.formed };
      if (!r.formed) return res;
      fs.mkdirSync(path.join(home, '.vibespace', 'bin'), { recursive: true });
      fs.copyFileSync(stopFile, path.join(home, '.vibespace', 'bin', 'vibespace-remote-keeper'));
      const env = { ...process.env, HOME: home }; delete env.VIBESPACE_KEEPER_DIR;   // the run folder by the home, as on a machine
      const sh = (script) => new Promise((done) => { const k = spawn('sh', ['-c', script], { env, stdio: ['ignore', 'pipe', 'ignore'] }); let o = ''; k.stdout.on('data', (d) => { o += d; }); k.on('exit', () => done(o.trim())); });
      res.stop = await sh(`node "$HOME/.vibespace/bin/vibespace-remote-keeper" stop ${O.sid}`);   // the Terminate's road (ws-handler runs this line)
      res.sweep = await sh(`RID=rid-777\n${WSx.sweepSharedLegs()}`);   // the NEXT Resume's road: U1's writer sweep over the same record
      const m = O.meta() || {};
      let out = ''; try { out = fs.readFileSync(path.join(O.dir, O.sid + '.out'), 'utf8'); } catch { }
      res.after = { exited: m.exited, pipe: fs.existsSync(path.join(O.dir, O.sid + '.in')), daemonLives: !!(r.m.keeperPid && isAlive(r.m.keeperPid)), childLives: isAlive(O.S.c.pid), endInBuffer: /_remote_exit/.test(out) };
      return res;
    };
    const [sr, srR] = await Promise.all([stopScene(KEEPER, 'real'), stopScene(mStopRel, 'red')]);
    if (!sr.formed || !srR.formed) {
      ok(false, `NOT FORMED: the takeover the stop is asked over wrote no record within ${TAKEOVER_EXPIRY_MS / 1000} s (the real scene ${sr.formed}, the red ${srR.formed}) — nothing of the stop is judged; what it saw: ${JSON.stringify({ real: sr.r.saw, red: srR.r.saw })}`);
    } else {
      const cp = sr.O.S.c.pid, a = sr.after;
      ok(sr.stop === `UNPROVEN:${cp}\nnot stopped` && a.daemonLives && a.pipe && a.exited === undefined && !a.endInBuffer && a.childLives,
        `a STOP over a live output-only takeover signals NOTHING, not its daemon either: «UNPROVEN» and «not stopped», the daemon still serving, the pipe and the record kept, nothing written as ended (${JSON.stringify({ stop: sr.stop, after: a })})`);
      ok(sr.sweep === `UNPROVEN:${cp}`, `…and the NEXT Resume (U1's writer sweep over the same record) is refused again: the second writer never comes (${JSON.stringify(sr.sweep)})`);
      const b = srR.after;
      ok(/^UNPROVEN:\d+\nstopped$/.test(srR.stop) && b.exited === 130 && b.endInBuffer && !b.pipe && srR.sweep === '',
        `RED: the stop as it stood signals the daemon, counts it «sent», writes the end (130) over the child and removes the pipe; the next sweep skips the ended record, so the Resume is admitted beside a child that may still run (${JSON.stringify({ stop: srR.stop, sweep: srR.sweep, after: b })})`);
    }
    for (const x of [sr, srR]) { const id = x.r && daemonId(x.r); if (id) E.endId(id, 'SIGKILL'); }   // the takeover daemons, by THEIR recorded births (the kill law)
    for (const x of [sr, srR]) { try { x.O.S.c.kill('SIGKILL'); } catch { } }
  }
}

// ── THE MAY-RUN MARK (B-0bd4 U2 (b), 主开发 r7574 / r7640): a PIPE-mode orphan — its daemon gone, its claude (this suite's scratch sleep)
//    still answering, its record with no birth. `run --caps mayrun` (a reader that said it reads the word): the meta gets the mark
//    {pid, why no-birth}, the buffer the sentinel {type _remote_mayrun, pid, why}, NOTHING ended and nothing signalled; the attach
//    drains it and ends. THE DEGRADATION (an older reader, no --caps): today's form unchanged — the crash written (143) with its
//    _remote_exit sentinel, the process still not signalled. THE WAY OUT: stop while it answers — UNPROVEN, «not stopped», nothing
//    written; once it is gone (this suite ends its own sleep) the same stop writes the end (exited 130) and says «stopped».
//    REDS: a keeper without the mark's branch writes the crash for a reader that reads the mark; a keeper without the «not stopped»
//    guard writes «stopped» (exited 130) over a process that still answers.
{
  const orphan = async (tag) => {
    const dir = fs.mkdtempSync(path.join(tmp, 'run-')); const sid = 'pid-mayrun-' + tag;
    const S = sleeper(); await new Promise((r) => setTimeout(r, 50));
    fs.writeFileSync(path.join(dir, sid + '.json'), JSON.stringify({ childPid: S.c.pid, cmd: ['sleep', '30'], mode: 'pipe', startedAt: Date.now() }));
    fs.writeFileSync(path.join(dir, sid + '.out'), '');
    return { dir, sid, S, meta: () => { try { return JSON.parse(fs.readFileSync(path.join(dir, sid + '.json'), 'utf8')); } catch { return null; } }, out: () => { try { return fs.readFileSync(path.join(dir, sid + '.out'), 'utf8'); } catch { return ''; } } };
  };
  const mNoMark = mutKeeper('keeper-no-mark', "  } else if (cv === 'may' && caps.includes('mayrun')) {", '  } else if (false) {');
  // 主开发 r7941 (2): THE DEGRADATION's red — the keeper as it stood (the crash form written for an older reader: an END the sweep skips)
  const mOldDeg = mutKeeper('keeper-degradation-writes-the-crash', "  } else if (cv === 'may') {\n", '  } else if (false) {\n');
  // (主开发 r7941 (1): the hold ends the stop by itself, so the copy without the «not stopped» guard loses BOTH: the hold's own exit
  // and the guard after the signals)
  const mNoGuard = (() => {
    const f = mutKeeper('keeper-stopped-over-it', "      if (!sent && (REFUSED.length || UNPROVEN.length)) { console.log('not stopped'); process.exit(0); }", '      void sent;');
    const t = fs.readFileSync(f, 'utf8'), HOLD_IF = STOP_HOLD.slice(STOP_HOLD.indexOf("    if (cv === 'may') {"), STOP_HOLD.indexOf('    const targets')), u = t.replace(HOLD_IF, '');
    if (!HOLD_IF || u === t) throw new Error('ANCHOR GONE: the stop\'s hold — move the control\'s anchor with the product line (B-0d3e)');
    fs.writeFileSync(f, u); return f;
  })();
  const [A, D, RM, W, RW, RD] = await Promise.all(['mark', 'older', 'red-mark', 'way', 'red-way', 'red-older'].map(orphan));
  const CAPS = ['--caps', 'mayrun'];
  const [a, dd] = await Promise.all([keeperRun(KEEPER, A.dir, ['run', A.sid, '0', ...CAPS]), keeperRun(KEEPER, D.dir, ['run', D.sid, '0']), keeperRun(mNoMark, RM.dir, ['run', RM.sid, '0', ...CAPS]),
    keeperRun(KEEPER, W.dir, ['run', W.sid, '0', ...CAPS]), keeperRun(KEEPER, RW.dir, ['run', RW.sid, '0', ...CAPS]), keeperRun(mOldDeg, RD.dir, ['run', RD.sid, '0'])]);
  const am = A.meta();
  ok(a.out.includes(JSON.stringify({ type: '_remote_mayrun', pid: A.S.c.pid, why: 'no-birth' })) && !!am && !!am.mayRun && am.mayRun.pid === A.S.c.pid && am.mayRun.why === 'no-birth' && am.exited === undefined && !A.out().includes('_remote_exit') && isAlive(A.S.c.pid) && /may still run \(no-birth\) — not stopped, nothing written as ended/.test(a.err),
    `THE MARK (a reader that said --caps mayrun): the meta names the pid and why, the sentinel reaches the attach (${JSON.stringify(a.out.trim())}), NOTHING ended, nothing signalled`);
  const dm = D.meta();
  ok(!!dm && dm.exited === undefined && !dm.mayRun && !D.out().includes('_remote_exit') && !D.out().includes('_remote_mayrun') && !dd.out.includes('_remote_mayrun') && !dd.out.includes('_remote_exit') && dd.code === 4 && /an older reader: nothing written, not stopped/.test(dd.err) && isAlive(D.S.c.pid),
    `THE DEGRADATION NEVER ADMITS A SECOND WRITER (主开发 r7941 (2); an older reader, no --caps): NOTHING is written while the child may still run — no end, no mark, the record without «exited», so the next Resume's sweep still refuses it; the attach ends «unknown» (${dd.code}) and the reader keeps reconnecting; the process not signalled`);
  const rdm = RD.meta() || {};
  ok(rdm.exited === 143 && RD.out().includes('"type":"_remote_exit","code":143') && isAlive(RD.S.c.pid), 'RED: the keeper as it stood writes the crash (143) for an older reader over a child that may still run — an END the writer sweep skips, so a Resume would be admitted beside it');
  const rmm = RM.meta() || {};
  ok(!rmm.mayRun && !RM.out().includes('_remote_mayrun') && rmm.exited === undefined, 'RED: a keeper without the mark\'s branch gives a reader that reads the mark NO mark (the leg above is not blind; and, since r7941 (2), no end either)');
  // THE WAY OUT (r7574 (3)): stop while it answers — refused, nothing written; once it is gone, the same stop writes the end
  const [w1, rw1] = await Promise.all([keeperRun(KEEPER, W.dir, ['stop', W.sid]), keeperRun(mNoGuard, RW.dir, ['stop', RW.sid])]);
  const wm1 = W.meta() || {}, rwm = RW.meta() || {};
  ok(/^not stopped$/m.test(w1.out) && new RegExp(`^UNPROVEN:${W.S.c.pid}$`, 'm').test(w1.out) && wm1.exited === undefined && !!wm1.mayRun && isAlive(W.S.c.pid),
    `the way out, while the pid answers: stop refuses (UNPROVEN, «not stopped»), the mark and the record stay (${JSON.stringify(w1.out.trim())})`);
  ok(rwm.exited === 130 && /^stopped$/m.test(rw1.out) && isAlive(RW.S.c.pid), 'RED: a keeper without the «not stopped» guard writes «stopped» (exited 130) over a process that still answers — a Resume would be admitted beside it');
  try { W.S.c.kill('SIGKILL'); } catch { }
  await W.S.gone;
  const w2 = await keeperRun(KEEPER, W.dir, ['stop', W.sid]);
  const wm2 = W.meta() || {};
  ok(/^stopped$/m.test(w2.out) && !/UNPROVEN/.test(w2.out) && wm2.exited === 130 && W.out().includes('"type":"_remote_exit","code":130'),
    `the way out, once the pid is gone: the same stop reads it again and writes the end (exited 130, its sentinel) — the mark falls by that read, never a timer (${JSON.stringify(w2.out.trim())})`);
  for (const o of [A, D, RM, RW, RD]) { try { o.S.c.kill('SIGKILL'); } catch { } }
}

// ── 主开发 r7941 (1): THE HOLD DECIDES, AND ONE ACT TAKES ONE READ. A STAND-IN reader (planted into a copy): the FIRST birth read of the
//    child's pid answers «unread», every later read is the real one, «same». The record holds the child's TRUE birth (a scratch sleep,
//    pipe form, its daemon gone). The keeper as it stands reads once: its stop HOLDS (REFUSED unknown, «not stopped», nothing ended),
//    its run writes the MARK (why unread) — never an end. RED: the keeper as it stood at 4d9c459b0 (each act read the birth twice),
//    with the same stand-in: its stop judged the hold on the first read, collected nothing on the second, and wrote the end (130) and
//    «stopped» over a child never signalled; its run read «unknown», then «same», and wrote the crash (143) over a live child of ours.
{
  const FLIP_AT = 'function startTokenOf(pid, io, own) {';
  const flip = (src) => anchored(src, FLIP_AT, "let __flipReads = 0;   // THE STAND-IN (r7941 (1)): the first birth read of VS_FLIP_PID answers «unread», every later one is the real read\nfunction startTokenOf(pid, io, own) { if (String(pid) === String(process.env.VS_FLIP_PID || '-') && __flipReads++ === 0) return { token: '', unread: true }; return __startTokenOfReal(pid, io, own); }\nfunction __startTokenOfReal(pid, io, own) {", 'the stand-in reader (r7941 (1))');
  const OLD_MAYLIVE = "function __oldMayLive(m) { if (!m || !m.childPid || !pidAlive(m.childPid)) return false; if (!m.childStart) return true; return tokenVerdict(m.childPid, m.childStart, m.bootId) === 'unknown'; }\n";
  const PLANTS = [   // the keeper as it stood at 4d9c459b0: the stop's hold and the run's branches, each reading the birth again
    [STOP_HOLD, "    const holdChild = __oldMayLive(m);\n    if (holdChild) { proven(m, 'child'); proven(m, 'keeper'); }\n    const targets = holdChild ? [] : ['child', 'keeper'].filter((role) => proven(m, role));\n"],   // stale-pins: kept (the stop as it stood, planted back)
    ["  } else if ((cv = childVerdict(m)) === 'ours') {", "  } else if (m && proven(m, 'child')) {"],   // stale-pins: kept (a red plants the release's text back)
    ["  } else if (cv === 'may' && m.mode === 'fifo') {", "  } else if (m && m.mode === 'fifo' && __oldMayLive(m)) {"],
    ["  } else if (cv === 'may' && caps.includes('mayrun')) {", "  } else if (m && __oldMayLive(m) && caps.includes('mayrun')) {"],
    ["  } else if (cv === 'may') {\n", "  } else if (false) {\n"],
    ["if (mode === 'run') {\n", OLD_MAYLIVE + "if (mode === 'run') {\n"],
  ];
  const asItStood = PLANTS.reduce((t, [a, b], i) => anchored(t, a, b, `the keeper as it stood at 4d9c459b0, plant ${i + 1}`), keeperSrc);
  const fNow = path.join(tmp, 'keeper-flip-now'), fOld = path.join(tmp, 'keeper-flip-as-it-stood');
  fs.writeFileSync(fNow, flip(keeperSrc)); fs.writeFileSync(fOld, flip(asItStood));
  const flipScene = async (tag) => {
    const dir = fs.mkdtempSync(path.join(tmp, 'run-')); const sid = 'pid-flip-' + tag;
    const S = sleeper(); await new Promise((r) => setTimeout(r, 50));
    fs.writeFileSync(path.join(dir, sid + '.json'), JSON.stringify({ childPid: S.c.pid, childStart: PI.startToken(S.c.pid), bootId: PI.bootToken(), cmd: ['sleep', '30'], mode: 'pipe', startedAt: Date.now() }));
    fs.writeFileSync(path.join(dir, sid + '.out'), '');
    const env = { env: { ...process.env, VIBESPACE_KEEPER_DIR: dir, VS_FLIP_PID: String(S.c.pid) } };
    return { dir, sid, S, env, meta: () => { try { return JSON.parse(fs.readFileSync(path.join(dir, sid + '.json'), 'utf8')); } catch { return {}; } }, out: () => { try { return fs.readFileSync(path.join(dir, sid + '.out'), 'utf8'); } catch { return ''; } } };
  };
  const [SN, SO, RN, RO] = await Promise.all(['stop-now', 'stop-old', 'run-now', 'run-old'].map(flipScene));
  const [sn, so, rn, ro] = await Promise.all([keeperRun(fNow, SN.dir, ['stop', SN.sid], SN.env), keeperRun(fOld, SO.dir, ['stop', SO.sid], SO.env),
    keeperRun(fNow, RN.dir, ['run', RN.sid, '0', '--caps', 'mayrun'], RN.env), keeperRun(fOld, RO.dir, ['run', RO.sid, '0', '--caps', 'mayrun'], RO.env)]);
  const snm = SN.meta(), som = SO.meta(), rnm = RN.meta(), rom = RO.meta();
  ok(sn.out.trim() === `REFUSED:${SN.S.c.pid}:unknown\nnot stopped` && snm.exited === undefined && !SN.out().includes('_remote_exit') && isAlive(SN.S.c.pid),
    `THE STOP, one read (a first read unread, the second «same»): the hold decides — «not stopped» with its refusal line from that same read, nothing written, the child alive (${JSON.stringify(sn.out.trim())})`);
  ok(/^stopped$/m.test(so.out) && som.exited === 130 && isAlive(SO.S.c.pid), `RED: the stop as it stood (two reads) wrote the end (130) and «stopped» over a child never signalled and ours (${JSON.stringify(so.out.trim())})`);
  ok(!!rnm.mayRun && rnm.mayRun.why === 'unread' && rnm.exited === undefined && RN.out().includes('_remote_mayrun') && isAlive(RN.S.c.pid),
    `THE RUN, one read: the branch takes the one value («unknown»): the MARK (why unread), never an end (${JSON.stringify({ mayRun: rnm.mayRun, exited: rnm.exited })})`);
  ok(rom.exited === 143 && rom.crashed === true && isAlive(RO.S.c.pid), `RED: the run as it stood read «unknown», then «same», and wrote the crash (143) over a live child of ours (${JSON.stringify({ exited: rom.exited, crashed: rom.crashed })})`);
  for (const o of [SN, SO, RN, RO]) { try { o.S.c.kill('SIGKILL'); } catch { } }   // this suite's own sleeps, by their handles
}

// ── 主开发 r8124 (2): THE MIRROR — the child read «ours» is read again at its signal (the kill law); when THAT read is not «same» the
//    child is not signalled, and a child still standing that this act could not signal makes it «NOT STOPPED»: no end, no crash. A
//    STAND-IN reader: the FIRST birth read of the child's pid is the real one («same»), every later one «unread». STOP: its keeper's
//    record proven (a second sleep of this suite's, signalled), the child standing: «not stopped», its REFUSED line, nothing ended.
//    RUN (pipe form, its daemon gone, a reader of the mark): the child ignores SIGTERM and stands at the hard signal: the MARK (why
//    unread), never the crash. RED: the keeper as it stood at 6f73678a7 — «stopped» (130) over the standing child; the crash (143)
{
  const AFTER_AT = 'function startTokenOf(pid, io, own) {';
  const flipAfter = (src) => anchored(src, AFTER_AT, "let __afterReads = 0;   // THE STAND-IN (r8124 (2)): the FIRST birth read of VS_FLIP_PID is the real one, every later one answers «unread»\nfunction startTokenOf(pid, io, own) { if (String(pid) === String(process.env.VS_FLIP_PID || '-') && __afterReads++ >= 1) return { token: '', unread: true }; return __startTokenOfReal(pid, io, own); }\nfunction __startTokenOfReal(pid, io, own) {", 'the stand-in reader (r8124 (2))');
  const TIP_FORM = [   // the keeper as it stood at 6f73678a7: the stop without the withheld child, the run's three-second leg without its stand
    // (the stop's first signal line is planted back by its two withheld parts only: the kill law's ratchet counts every spelled signal
    // call in a suite's text, a planted one too)
    ["    let withheld = false;\n", ''],
    [" else if (role === 'child' && pidAlive(m.childPid)) withheld = true; }\n", " }\n"],   // stale-pins: kept (the tip's stop, planted back)
    ["        else if (standing && role === 'child') withheld = true;\n", ''],
    ["      if (withheld) { log('pid ' + m.childPid + ' (the child) still stands and was not signalled — not stopped, nothing written as ended'); console.log('not stopped'); process.exit(0); }\n", ''],
    ["        else if (standing) {\n          // 主开发 r8124 (2)", "        else if (false) {\n          // 主开发 r8124 (2)"],
  ];
  const tipForm = TIP_FORM.reduce((t, [a, b], i) => anchored(t, a, b, `the keeper as it stood at 6f73678a7, plant ${i + 1}`), keeperSrc);
  const fNow2 = path.join(tmp, 'keeper-after-now'), fTip2 = path.join(tmp, 'keeper-after-tip');
  fs.writeFileSync(fNow2, flipAfter(keeperSrc)); fs.writeFileSync(fTip2, flipAfter(tipForm));
  const stubborn = () => { const c = spawn('sh', ['-c', "trap '' TERM; while :; do sleep 1; done"], { stdio: 'ignore' }); return { c, gone: new Promise((r) => c.on('exit', () => r())) }; };
  const scene2 = async (tag, mode) => {
    const dir = fs.mkdtempSync(path.join(tmp, 'run-')); const sid = 'pid-after-' + tag;
    const C = mode === 'run' ? stubborn() : sleeper(), K = mode === 'stop' ? sleeper() : null;
    await new Promise((r) => setTimeout(r, 80));
    fs.writeFileSync(path.join(dir, sid + '.json'), JSON.stringify({ childPid: C.c.pid, childStart: PI.startToken(C.c.pid), bootId: PI.bootToken(), cmd: ['sleep', '30'], mode: mode === 'run' ? 'pipe' : 'fifo', startedAt: Date.now(),
      ...(K ? { keeperPid: K.c.pid, keeperStart: PI.startToken(K.c.pid) } : {}) }));
    fs.writeFileSync(path.join(dir, sid + '.out'), '');
    return { dir, sid, C, K, env: { env: { ...process.env, VIBESPACE_KEEPER_DIR: dir, VS_FLIP_PID: String(C.c.pid) } }, meta: () => { try { return JSON.parse(fs.readFileSync(path.join(dir, sid + '.json'), 'utf8')); } catch { return {}; } }, out: () => { try { return fs.readFileSync(path.join(dir, sid + '.out'), 'utf8'); } catch { return ''; } } };
  };
  const [AS, ASt, AR, ARt] = await Promise.all([scene2('stop-now', 'stop'), scene2('stop-tip', 'stop'), scene2('run-now', 'run'), scene2('run-tip', 'run')]);
  const [as, ast, ar, art] = await Promise.all([keeperRun(fNow2, AS.dir, ['stop', AS.sid], AS.env), keeperRun(fTip2, ASt.dir, ['stop', ASt.sid], ASt.env),
    keeperRun(fNow2, AR.dir, ['run', AR.sid, '0', '--caps', 'mayrun'], AR.env), keeperRun(fTip2, ARt.dir, ['run', ARt.sid, '0', '--caps', 'mayrun'], ARt.env)]);
  const asm = AS.meta(), astm = ASt.meta(), arm = AR.meta(), artm = ARt.meta();
  ok(/^not stopped$/m.test(as.out) && !/^stopped$/m.test(as.out) && new RegExp(`^REFUSED:${AS.C.c.pid}:unknown$`, 'm').test(as.out) && asm.exited === undefined && !AS.out().includes('_remote_exit') && isAlive(AS.C.c.pid),
    `THE STOP, its child unprovable at the signal and standing: «not stopped», its refusal line, nothing ended — though its keeper was signalled (${JSON.stringify(as.out.trim())})`);
  ok(/^stopped$/m.test(ast.out) && astm.exited === 130 && isAlive(ASt.C.c.pid), `RED: the stop as it stood at 6f73678a7 wrote the end (130) and «stopped» over a child it did not signal (${JSON.stringify(ast.out.trim())})`);
  ok(!!arm.mayRun && arm.mayRun.why === 'unread' && arm.exited === undefined && AR.out().includes('_remote_mayrun') && isAlive(AR.C.c.pid),
    `THE RUN's hard signal, its child standing and unprovable: the MARK (why unread), never the crash (${JSON.stringify({ mayRun: arm.mayRun, exited: arm.exited })})`);
  ok(artm.exited === 143 && isAlive(ARt.C.c.pid), `RED: the run as it stood at 6f73678a7 wrote the crash (143) over a child still standing (${JSON.stringify({ exited: artm.exited })})`);
  for (const o of [AS, ASt, AR, ARt]) { for (const x of [o.C, o.K]) { try { x && x.c.kill('SIGKILL'); } catch { } } }   // this suite's own children, by their handles
}

// 主开发 r19368: A STOP WHOSE CHILD ENDS AND IS COLLECTED BY NOBODY (its parent became a program that collects none, as a container's first process often is): it ended at the first signal, and the stop says so.
// RED (its liveness by signal 0 alone, as it was): «not stopped», its record left open, at every stop for good
{
  const orphan = async (file, tag) => {
    const dir = fs.mkdtempSync(path.join(tmp, 'run-')), sid = 'pid-uncollected-' + tag, P = spawn('sh', ['-c', 'sleep 300 & echo $!; exec sleep 300'], { stdio: ['ignore', 'pipe', 'ignore'] }); let child = null; try {
    const pid = Number(await new Promise((r) => { let b = ''; P.stdout.on('data', (d) => { b += d; if (b.includes('\n')) r(b.trim()); }); P.on('exit', () => r('')); })), comm = (p) => { try { return fs.readFileSync(`/proc/${p}/comm`, 'utf8').trim(); } catch { return ''; } };
    child = pid > 1 ? PI.identityOf(pid) : null; for (let i = 0; i < 1500 && !(comm(P.pid) === 'sleep' && comm(pid) === 'sleep'); i++) await new Promise((r) => setTimeout(r, 10));
    fs.writeFileSync(path.join(dir, sid + '.json'), JSON.stringify(CASES.trueBirth(pid))); fs.writeFileSync(path.join(dir, sid + '.out'), '');
    const r = await keeperRun(file, dir, ['stop', sid]), state = PI.stateOf(pid), after = JSON.parse(fs.readFileSync(path.join(dir, sid + '.json'), 'utf8'));
    return { said: r.out.trim(), state, exited: after.exited };
    } finally { try { if (child) E.endId(child, 'SIGKILL'); } catch { } try { P.kill('SIGKILL'); } catch { } }
  };
  const mAlone = mutKeeper('keeper-number-alone', 'return !hasEnded(pid); }', 'return true; }'), [now, red] = await Promise.all([orphan(KEEPER, 'now'), orphan(mAlone, 'red')]);
  ok(/^stopped$/m.test(now.said) && now.state === 'Z' && now.exited === 130, `a stop whose child ended at its signal and is collected by nobody: «stopped», its end written (${JSON.stringify(now)})`);
  ok(/^not stopped$/m.test(red.said) && red.state === 'Z' && red.exited === undefined, `RED (a copy that asks signal 0 alone): «not stopped» of a program that has ended, nothing written (${JSON.stringify(red)})`);
}

// ── THE TWO SH KILLS, executed over a local `sh` with a fake HOME (no ssh): an agentd session meta naming a REAL sleep with
//    its true startTime / a wrong one / none. The writer sweep's shared legs print SWEPT / REFUSED / LEGACY; the ssh kill
//    line (src/ws-handler.js, its template evaluated as written) kills / refuses by name / keeps today's rung
{
  const WS = require(path.join(REPO, 'src/writer-sweep.js'));
  const wsSrc = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  // 主开发 r13927 S0 (b): the Terminate's FIXED text is src/proc-identity.js sshTerminateScript, handed on the far sh's stdin with the
  // stripped id as its argument (src/ws-handler.js) — run here as written, «$1» set as the built command sets it
  const tm = wsSrc.includes("RCT.remoteCommand(RCT.ARGV_SCRIPT, ['sh', '-s', '--', sshSidSafe, convSafe])") && wsSrc.includes("termChild.stdin.end(PI.sshTerminateScript() + '\\n');");
  const sshKill = tm ? `set -- sid-x sid-x\n${PI.sshTerminateScript()}` : '';
  const shCase = async (kind, startOf, given = null) => {
    const home = fs.mkdtempSync(path.join(tmp, 'home-')); const S = sleeper(); await new Promise((r) => setTimeout(r, 50));
    const dir = path.join(home, '.vibespace/agentd/state/sessions'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'sid-x.json'), JSON.stringify({ sid: 'sid-x', rid: 'rid-777', childPid: S.c.pid, ...startOf(S.c.pid) }));
    const script = given || (kind === 'sweep' ? `RID=rid-777\n${WS.sweepSharedLegs()}` : sshKill);
    const r = await new Promise((res) => { const k = spawn('sh', ['-c', script], { env: { ...process.env, HOME: home }, stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; k.stdout.on('data', (d) => { o += d; }); k.on('exit', () => res(o)); });
    await new Promise((rr) => setTimeout(rr, 100));
    const lived = isAlive(S.c.pid); try { S.c.kill('SIGKILL'); } catch { }
    return { out: r.trim(), lived, pid: S.c.pid };
  };
  const births = { true: (pid) => ({ startTime: PI.startToken(pid) }), wrong: () => ({ startTime: 'l1' }), none: () => ({}) };
  const runs = await Promise.all(['sweep', 'ssh'].flatMap((k) => Object.entries(births).map(async ([b, f]) => [k + ':' + b, await shCase(k, f)])));
  const R = Object.fromEntries(runs);
  ok(!!tm && /vs_same_proc "\$P" "\$T"/.test(sshKill) && PI.sshTerminateScript().startsWith('vs_same_proc() {'), 'the ssh kill embeds the sh twin and compares before both of its signals (template read off src/ws-handler.js)');
  ok(!R['sweep:true'].lived && R['sweep:true'].out === `SWEPT:${R['sweep:true'].pid}`, `writer sweep, the TRUE startTime: SWEPT (${R['sweep:true'].out})`);
  ok(R['sweep:wrong'].lived && R['sweep:wrong'].out === `REFUSED:${R['sweep:wrong'].pid}:pid-recycled`, `writer sweep, a WRONG startTime: REFUSED by name, the sleep lives (${R['sweep:wrong'].out})`);
  // B-0bd4 U1: a birth-less meta whose pid answers is UNPROVEN — never signalled, and the resume it guards is refused by name
  ok(R['sweep:none'].lived && R['sweep:none'].out === `UNPROVEN:${R['sweep:none'].pid}`, `writer sweep, a birth-less meta: UNPROVEN, nothing signalled, the sleep lives (${JSON.stringify(R['sweep:none'].out)})`);
  ok(!R['ssh:true'].lived && R['ssh:true'].out === '', 'ssh kill, the TRUE startTime: the CLI is signalled');
  ok(R['ssh:wrong'].lived && R['ssh:wrong'].out === `REFUSED:${R['ssh:wrong'].pid}:pid-recycled`, `ssh kill, a WRONG startTime: REFUSED by name, nothing signalled (${R['ssh:wrong'].out})`);
  ok(R['ssh:none'].lived && R['ssh:none'].out === `UNPROVEN:${R['ssh:none'].pid}`, `ssh kill, a birth-less meta: UNPROVEN, nothing signalled, the sleep lives (${R['ssh:none'].out})`);
  // RED: the release's LEGACY rung planted back into each shell — it signals the birth-less sleep
  const relSweep = `RID=rid-777\n${editAnchor(WS.sweepSharedLegs(), 'kill -0 "$cpid" 2>/dev/null && ! vs_ended "$cpid" && echo "UNPROVEN:$cpid"', 'echo "LEGACY:$cpid"; kill -TERM "$cpid" 2>/dev/null && echo "SWEPT:$cpid"', 'src/writer-sweep.js')}`;
  const relSsh = editAnchor(sshKill, 'if [ -n "$P" ] && [ -z "$T" ]; then kill -0 "$P" 2>/dev/null && ! vs_ended "$P" && echo "UNPROVEN:$P"; P=; fi;', '[ -n "$P" ] && [ -z "$T" ] && echo "LEGACY:$P";', 'src/ws-handler.js');   // stale-pins: kept
  const [rs, rh] = await Promise.all([shCase('sweep', births.none, relSweep), shCase('ssh', births.none, relSsh)]);
  ok(!rs.lived && !rh.lived, `CONTROL: the release's LEGACY rung signals the birth-less sleep in both shells (sweep ${JSON.stringify(rs.out)}, ssh ${JSON.stringify(rh.out)}) — RED`);
}
// ── WHAT A STOPPED HUB LEFT (scripts/lib/hub-ends.mjs, B-a2fc, 主开发 r16016): fifteen suites ended it by a pattern over a folder's name. Real
// stand-ins: each is started through a short-lived starter, so nothing leads from it to this run — what a hub's hard stop makes of its agent
{
  const { hubEnds } = await import('./lib/hub-ends.mjs');
  const { scratch } = await import('./scratch.mjs');
  const W = scratch('hubends-wt'), H = scratch('hubends-home'), ELSE = scratch('hubends-else'), STATE = path.join(H, '.vibespace', 'agentd', 'state');
  for (const d of [W, STATE, ELSE]) fs.mkdirSync(d, { recursive: true });
  const born = [], prog = (dir, name) => { const f = path.join(dir, name + '.js'); fs.writeFileSync(f, 'setInterval(() => {}, 1000);\n'); return f; };
  const START = "const c = require('child_process').spawn(process.execPath, [process.argv[1]], { detached: true, stdio: 'ignore', cwd: '/' }); c.unref(); process.stdout.write(String(c.pid));";
  const start = (dir, name) => { const r = spawnSync(process.execPath, ['-e', START, prog(dir, name)], { encoding: 'utf8', timeout: 10000 }); const id = E.idOf(Number(r.stdout)); if (id) born.push(id); return id; };
  const stands = (id) => PI.aliveIdentity(id) === true && PI.stateOf(id.pid) !== 'Z';
  const record = (id) => fs.writeFileSync(path.join(STATE, 'agentd.birth'), JSON.stringify({ pid: id.pid, start: `l${id.starttime}`, boot: PI.bootToken() }));   // the agent's own record, in its own form
  const row = () => { const rows = []; return { rows, chk: (n, c) => rows.push([c, n]) }; };
  try {
    const mine = start(ELSE, 'another-folder');
    { // the agent of a hub the scene stopped, its record written over by the next hub's
      const HUB = hubEnds([W, H]), first = start(H, 'agent-one'); record(first);
      const held = HUB.before({ HOME: H }, 'the first stop'), next = start(H, 'agent-two'); record(next);
      const r = row(), left = HUB.rest(r.chk);
      ok(!!held && held.pid === first.pid && left.length === 0 && r.rows.length === 1 && r.rows[0][0] === true && !stands(first) && !stands(next), `hub-ends: the agent of a STOPPED hub, held before the stop, is ended by its number and start though the next hub's agent wrote over its record; the next one by the record that names it; the reading finds nothing and its one row is green (${r.rows.map((x) => x[1]).join(' · ')})`);
    }
    { // RED: the same scene, the hold forgotten — said by name, not signalled
      const HUB = hubEnds([W, H], { restMs: 300 }), first = start(H, 'agent-three'); record(first);
      const next = start(H, 'agent-four'); record(next);
      const r = row(), left = HUB.rest(r.chk);
      ok(left.length === 1 && left[0].pid === first.pid && r.rows.length === 1 && r.rows[0][0] === false && r.rows[0][1].includes(`LEFT STANDING, not signalled: ${first.pid} `) && stands(first) && !stands(next), `RED — the same scene with no hold before the stop: the first hub's agent is left standing, its number said in a red row, and nothing signalled it (${r.rows.map((x) => x[1]).join(' · ')})`);
      ok(E.endId(first).ok, 'hub-ends: …and this suite, which holds its start, ends it itself');
    }
    { // a process no record names, its command line holding a folder of the run: what the pattern ended without a word
      const HUB = hubEnds(() => [W, null, H], { restMs: 300 }), stray = start(W, 'stray'), r = row(), left = HUB.rest(r.chk);
      ok(left.length === 1 && left[0].pid === stray.pid && r.rows[0][0] === false && stands(stray) && Object.keys(left[0]).sort().join() === 'comm,pid', 'hub-ends: a process nothing names, a folder of the run in its command line — a red row by its number and program, no signal, and the reading hands out no start (nothing can be ended by it)');
      E.endId(stray);
    }
    { // a hub not stopped before: no record, so nothing held, said; the exit's road answers what it named
      fs.rmSync(path.join(STATE, 'agentd.birth'), { force: true });
      const HUB = hubEnds([W, H]), none = HUB.before({ HOME: H }, 'a stop with no agent'), outside = HUB.before({ HOME: ELSE }, 'a home that is none of its roots'), e = HUB.end();
      ok(none === null && outside === null && HUB.held.ids.size === 0 && e.held.length === 0 && e.named.length === 0, 'hub-ends: no birth record, or a home under none of the roots — nothing held, nothing ended');
    }
    ok(stands(mine), 'hub-ends: a process of another folder stood through every end above — never named, never signalled');
    const thrown = (f) => { try { f(); return null; } catch (e) { return e; } };
    ok(thrown(() => hubEnds([])) instanceof TypeError && thrown(() => hubEnds([null])) instanceof TypeError && thrown(() => hubEnds([W]).rest(true)) instanceof TypeError, 'hub-ends: no root, or no check, is a thrown mistake — never an end that covers nothing and reads green');
  } finally {
    for (const id of born) if (stands(id)) E.endId(id);
    for (const d of [W, H, ELSE]) fs.rmSync(d, { recursive: true, force: true });
  }
}

// B-1279 (主开发 r8061 / r8213 / r8222 / r8285): THE RUN's OWN RECORDS (scripts/lib/keeper-record-ends.mjs) over REAL stand-in processes
// THIS suite starts — MOVED from the fast test-pid-identity (r8285 (a): about four seconds of real processes stood in the fast suite
// every lane runs; each law stays there on a stand-in table). Each stand-in SAYS it is ready (the ones that ignore the soft signal
// print a line once their handler is set; the parent prints its child's number) and the legs wait for that line, bounded — «NOT
// FORMED» past the bound; no fixed wait stands in for readiness (r8285's must). The waits after an end stay: a zombie is gone.
{
  const K = await import('./lib/keeper-record-ends.mjs');
  const { scratch, anchored } = await import('./scratch.mjs');
  const KR = scratch('keeper-rec'), DATA = path.join(KR, 'data'), SOCK = path.join(KR, 'sock'), R = K.KEEPER_RECORD, NEVER = 2 ** 22;
  for (const d of [DATA, path.join(KR, 'empty-data'), path.join(KR, 'nomap'), path.join(KR, 'desk', 'desktop-apps', 'da-0000000a01'), path.join(KR, 'vnc'), path.join(KR, 'meta', 'session-meta'), ...['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((x) => path.join(SOCK, x))]) fs.mkdirSync(d, { recursive: true });
  fs.symlinkSync(SOCK, path.join(KR, 'lnk'));
  const startOf = (pid) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[19] || null; } catch { return null; } };
  const lives = (c) => { try { const t = fs.readFileSync(`/proc/${c.pid}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[0] !== 'Z'; } catch { return false; } };
  const kids = Array.from({ length: 8 }, () => spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }));
  const DEAF = "process.on('SIGTERM', () => {}); process.stdout.write('ready\\n'); setInterval(() => {}, 1000)";   // ready once its handler is set
  const deaf = Array.from({ length: 3 }, () => spawn(process.execPath, ['-e', DEAF], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] }));   // ends only on the hard signal
  const parent = spawn('bash', ['-c', 'sleep 300 & echo $!; wait'], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] });   // a parent and its own child (its number printed)
  /** the stand-in's own word, bounded: the line it prints when it is ready, or null (NOT FORMED) */
  const marker = (c, re, ms = 15000) => new Promise((res) => { let b = ''; const t = setTimeout(() => res(null), ms); c.stdout.on('data', (d) => { b += d; const m = re.exec(b); if (m) { clearTimeout(t); res(m); } }); c.once('exit', () => { clearTimeout(t); res(null); }); });
  const [s1, s2, s3, s4, s5, s6, s7, s8] = kids, [d1, d2, d3] = deaf;
  const all = [...kids, ...deaf, parent];
  const rec = (pid, starttime, socketDir, more = {}) => ({ [R.pid]: pid, [R.start]: starttime, [R.socket]: socketDir, ...more });
  const reg = (browsers, dir = DATA) => fs.writeFileSync(path.join(dir, R.file), JSON.stringify({ profiles: [], [R.key]: browsers }));
  const quiet = { say: () => { }, graceMs: 600 };
  const settle = () => new Promise((r) => setTimeout(r, 200));
  const lnkRoot = scratch('keeper-lnk');
  try {
    const readyDeaf = await Promise.all(deaf.map((c) => marker(c, /^ready$/m))), childLine = await marker(parent, /^(\d+)$/m);
    const st = all.map((c) => startOf(c.pid));
    const child = childLine ? Number(childLine[1]) : 0;
    const formed = readyDeaf.every(Boolean) && all.every(lives) && st.every((x) => x != null) && child > 1;
    ok(formed, `the run's own records: the premise — twelve stand-in processes of this suite (three end only on the hard signal, one is a parent with its own child), each with its start read${formed ? '' : ' — NOT FORMED'}`, st);
    if (formed) {
      const [t1, t2, t3, t4, , , t7, t8, td1, td2, td3] = st;
      // THE BROWSER KEEPER's records
      reg({
        ended: rec(s1.pid, t1, path.join(SOCK, 'a')),                          // a recorded daemon, its socket folder under the root
        handed: rec(s2.pid, String(Number(t2) + 7), path.join(SOCK, 'b')),     // the number another process's now: its start not the record's
        nostart: rec(s3.pid, null, path.join(SOCK, 'c')),                      // no start
        outside: rec(s4.pid, t4, os.tmpdir()),                                 // its socket folder outside the root
        linked: rec(s4.pid, t4, path.join(KR, 'lnk', 'd')),                    // under the root only through a link
        madeup: rec(NEVER + 1001, '123456', path.join(SOCK, 'd')),             // a number no kernel hands out
        paired: rec(s7.pid, t7, path.join(SOCK, 'g'), { [R.host]: 'dev-a' }),  // ANOTHER MACHINE's record (a paired machine's browser)
        hard: rec(d1.pid, td1, path.join(SOCK, 'h')),                          // a daemon that ends only on the hard signal
      });
      const r1 = K.endKeeperRecords(KR, [DATA], quiet);
      await settle();
      const leftOf = (pid) => r1.left.filter((x) => x.pid === pid).map((x) => x.why).join(' | ');
      ok(!lives(s1) && r1.signalled.some((x) => x.pid === s1.pid), 'the browser keeper\'s records: a recorded daemon whose socket folder lies under the root is ENDED by its pid and start', r1);
      ok(lives(s2) && !r1.signalled.some((x) => x.pid === s2.pid) && /no longer the recorded process/.test(leftOf(s2.pid)), 'the browser keeper\'s records: the recorded number handed to another process (its start not the record\'s) is NOT signalled — left and said', leftOf(s2.pid));
      ok(lives(s3) && /no start: never signalled/.test(leftOf(s3.pid)), 'the browser keeper\'s records: a record with no start is NEVER signalled', leftOf(s3.pid));
      ok(lives(s4) && (leftOf(s4.pid).match(/is not under/g) || []).length === 2, 'the browser keeper\'s records: a socket folder outside the root, or under it only through a link, is LEFT and said', leftOf(s4.pid));
      ok(!r1.signalled.some((x) => x.pid === NEVER + 1001) && /no longer the recorded process/.test(leftOf(NEVER + 1001)), 'the browser keeper\'s records: a made-up number at or above 2^22 is nobody — nothing signalled', leftOf(NEVER + 1001));
      ok(lives(s7) && /another machine's \(dev-a\): not judged/.test(leftOf(s7.pid)), 'r8213 (3): a record of ANOTHER MACHINE (its hostId) is not judged — said, never signalled', leftOf(s7.pid));
      ok(!lives(d1) && r1.hard.some((x) => x.pid === d1.pid), 'r8213 (6): THE HARD SIGNAL\'s OWN ROAD — a daemon that does not end on the soft one is ended by the hard one, its identity read again', r1.hard);
      const r2 = K.endKeeperRecords(KR, [path.join(KR, 'empty-data')], quiet);
      ok(r2.signalled.length === 0 && r2.left.some((x) => /was not read/.test(x.why)), 'a registry NOT READ is left and said — nothing it would name is ended', r2.left);
      fs.writeFileSync(path.join(KR, 'nomap', R.file), JSON.stringify({ profiles: [] }));
      const r2b = K.endKeeperRecords(KR, [path.join(KR, 'nomap')], quiet);
      ok(r2b.signalled.length === 0 && r2b.left.some((x) => /has no browsers map \(not taken for empty\)/.test(x.why)), 'r8213 (5): a store with NO browsers map is said, never taken for empty', r2b.left);
      const r3 = K.endKeeperRecords(KR, [os.tmpdir()], quiet);
      ok(r3.signalled.length === 0 && r3.left.some((x) => /refused by name/.test(x.why)), 'a data folder not under the root is refused by name — nothing of it read', r3.left);
      let refused = null, refusedMixed = null, refusedLink = null;
      try { K.endKeeperRecords(os.tmpdir(), [DATA], quiet); } catch (e) { refused = e && e.code; }
      try { K.endKeeperRecords([KR, os.homedir()], [DATA], quiet); } catch (e) { refusedMixed = e && e.code; }
      try { fs.rmSync(lnkRoot, { recursive: true, force: true }); } catch { }
      fs.symlinkSync(KR, lnkRoot);
      try { K.endKeeperRecords(lnkRoot, [path.join(lnkRoot, 'data')], quiet); } catch (e) { refusedLink = e && /is a link/.test(e.message) ? e.code : 'other: ' + (e && e.message); }
      ok(refused === 'not-own-root' && refusedMixed === 'not-own-root' && refusedLink === 'not-own-root' && K.ownScratchRoot(KR) && !K.ownScratchRoot(path.join(os.tmpdir(), 'vs-keeper-rec-1')) && !K.ownScratchRoot(os.homedir()), 'a root that is not THIS run\'s own scratch folder is REFUSED by name — a mixed list too, and r8213 (1): a root named as the run\'s but itself a LINK (the root is looked at, not only its name)', { refused, refusedMixed, refusedLink });
      // THE IDENTITY NO LONGER MATCHES AT THE HARD MOMENT: not signalled (the seam reads the moment)
      reg({ late: rec(d2.pid, td2, path.join(SOCK, 'e')) });
      const hl = K.createHeld(quiet); K.holdBrowserRecords(hl, KR, [DATA], quiet);
      const rl = K.endHeld(hl, { graceMs: 400, same: (id, phase) => (phase === 'hard' ? false : K.sameProcess(id)) });
      await settle();
      ok(lives(d2) && !rl.hard.some((x) => x.pid === d2.pid) && hl.left.some((x) => x.pid === d2.pid && /no longer the process held at that moment/.test(x.why)), 'r8213 (6): a process whose identity no longer matches at the hard signal\'s moment is NOT given it — left and said', hl.left);
      // THE REDS, each the same record with the one fact that kept it from a signal set right: then it IS ended
      reg({ handedRed: rec(s5.pid, st[4], path.join(SOCK, 'e')), outsideRed: rec(s6.pid, st[5], path.join(SOCK, 'f')), pairedRed: rec(s7.pid, t7, path.join(SOCK, 'g')) });
      const rr = K.endKeeperRecords(KR, [DATA], quiet);
      await settle();
      ok(!lives(s5) && !lives(s6) && !lives(s7) && rr.signalled.length === 3, 'CONTROL: the same records with the start their process HAS, a socket folder under the root by its own path and no other machine named — all three ENDED (the legs above are not blind)', rr);
      ok(K.tiedUnder(path.join(SOCK, 'd'), KR) && !K.tiedUnder(path.join(KR, 'lnk', 'd'), KR) && !K.tiedUnder(os.tmpdir(), KR), 'CONTROL: the tie reads path segments through no link (under: tied; through a link: not; outside: not)');
      // THE PLANTED COPIES: the no-start guard and the unread guard each removed in a copy of the helper (outside the tree) — RED
      const SRC = fs.readFileSync(path.join(REPO, 'scripts', 'lib', 'keeper-record-ends.mjs'), 'utf8');
      const EBI = pathToFileURL(path.join(REPO, 'scripts', 'lib', 'ends-by-identity.mjs')).href, FG = path.join(REPO, 'src', 'fixture-guard.js');
      const plant = (name, from, to) => {   // its edit through anchored(): an anchor gone or doubled FAILS BY NAME (ANCHOR GONE «the planted … copy»)
        const f = path.join(KR, `planted-${name}.mjs`);
        fs.writeFileSync(f, anchored(SRC, from, to, `the planted ${name} copy`).split("from './ends-by-identity.mjs'").join(`from ${JSON.stringify(EBI)}`).split("from '../scratch-run.mjs'").join(`from ${JSON.stringify(path.join(REPO, 'scripts', 'scratch-run.mjs'))}`).split("require('../../src/fixture-guard.js')").join(`require(${JSON.stringify(FG)})`));
        return f;
      };
      const pNo = plant('nostart', 'st = rec[R.start];\n      if (!(Number.isInteger(n) && n > 1)) continue;   // no daemon recorded', 'st = rec[R.start] == null ? (idOf(Number(rec[R.pid])) || {}).starttime : rec[R.start];   // PLANTED: a missing start filled from the process seen now\n      if (!(Number.isInteger(n) && n > 1)) continue;   // no daemon recorded');
      const pUn = plant('unread', "  if (!j.ok) { held.leave(`${file} in ${dir} was not read (${j.code}): nothing it names is ended`); return null; }", '  if (!j.ok) return {};   // PLANTED: an unread store taken for empty');
      if (ok(!!pNo && !!pUn, 'the planted copies: each guard\'s line found exactly once in the helper', { pNo: !!pNo, pUn: !!pUn })) {
        const KN = await import(pathToFileURL(pNo).href), KU = await import(pathToFileURL(pUn).href);
        reg({ nostart2: rec(s8.pid, null, path.join(SOCK, 'c')) });
        const rn = KN.endKeeperRecords(KR, [DATA], quiet);
        await settle();
        ok(!lives(s8) && rn.signalled.some((x) => x.pid === s8.pid), 'RED (planted copy, the no-start guard filled from the process seen now): the same no-start record IS ended — the guard, not a message, is what keeps it', rn);
        const ru = KU.endKeeperRecords(KR, [path.join(KR, 'empty-data')], quiet);
        ok(!ru.left.some((x) => /was not read/.test(x.why)), 'RED (planted copy, an unread store taken for empty): the store goes UNSAID — the real reader\'s «not read» above is its guard', ru.left);
      }
      // A CHILD HELD WHILE ITS PARENT LIVED is ended by identity, whoever ended the parent first (the crash handler's and the hub
      // session's shape, r8222)
      const hc = K.createHeld(quiet);
      hc.add({ pid: parent.pid, starttime: st[11] }, 'a parent', 'the leg');
      const nKids = hc.addTree({ pid: parent.pid, starttime: st[11] }, 'a parent', 'the leg');
      try { parent.kill('SIGKILL'); } catch { }   // the parent ends first (its handle): the child is orphaned
      await settle();
      const orphanAlive = lives({ pid: child });
      const rc = K.endHeld(hc, quiet);
      await settle();
      const vc = K.verdict(hc);
      ok(nKids >= 1 && orphanAlive && !lives({ pid: child }) && vc.standing.length === 0 && /^the run named \d+; standing after its end: 0$/.test(vc.line), `a child held while its parent lived is ended by its identity after the parent is gone — and the suite's verdict line reads «${vc.line}»`, { nKids, orphanAlive, rc });
      // THE DESKTOP KEEPER's record, THE VNC KEEPER's, A CONVERSATION's META
      const DR = K.DESKTOP_RECORD, VR = K.VNC_RECORD, MR = K.META_RECORD;
      fs.writeFileSync(path.join(KR, 'desk', DR.file), JSON.stringify({ [DR.key]: {
        'da-0000000a01': { [DR.pids]: { x: d3.pid, app: null }, [DR.starts]: { x: td3, app: null }, [DR.host]: DR.local },
        'da-0000000a02': { [DR.pids]: { x: s2.pid }, [DR.starts]: { x: t2 }, [DR.host]: DR.local },        // its own app folder absent
        'da-0000000a03': { [DR.pids]: { x: s2.pid }, [DR.starts]: { x: t2 }, [DR.host]: 'dev-a' },         // another machine's
      } }));
      fs.writeFileSync(path.join(KR, 'vnc', VR.file), JSON.stringify({ [VR.display]: ':4999', [VR.port]: 45999, [VR.pid]: s3.pid, [VR.start]: t3 }));
      fs.writeFileSync(path.join(KR, 'meta', MR.dir, 'cw-0000000a01.json'), JSON.stringify({ [MR.pid]: s4.pid, [MR.start]: 'l' + t4, [MR.child]: NEVER + 7, [MR.childStart]: 'l12' }));
      const hd = K.createHeld(quiet);
      K.holdDesktopRecords(hd, KR, [path.join(KR, 'desk')], quiet);
      K.holdVncRecord(hd, KR, [path.join(KR, 'vnc')], { display: ':4999', port: '45999', ...quiet });
      K.holdVncRecord(hd, KR, [path.join(KR, 'vnc')], { display: ':4998', port: '45998', ...quiet });
      K.holdSessionMetas(hd, KR, [path.join(KR, 'meta')], quiet);
      const kinds = [...hd.ids.values()].map((x) => `${x.pid}:${x.kind}`);
      ok(hd.ids.has(d3.pid) && hd.ids.has(s3.pid) && hd.ids.has(s4.pid) && !hd.ids.has(s2.pid) && !hd.ids.has(NEVER + 7), 'r8222 (1): the desktop keeper\'s record (its own app folder under the root), the VNC keeper\'s (its display and port the run\'s own) and a conversation\'s meta (its wrapper by its start token) are HELD; a desktop record whose app folder is absent, another machine\'s, and a made-up child are not', kinds);
      ok(hd.left.some((x) => /own app folder .* is gone/.test(x.why)) && hd.left.some((x) => /another machine's \(dev-a\)/.test(x.why)) && hd.left.some((x) => /not this run's own \(:4998, 45998\)/.test(x.why)), 'r8222 (1): each refusal of the three new readers is SAID (no app folder of its own under the root; another machine\'s record; a display and port not the run\'s own)', hd.left);
      const rd = K.endHeld(hd, quiet);
      await settle();
      ok(!lives(d3) && !lives(s3) && !lives(s4) && rd.hard.some((x) => x.pid === d3.pid), 'r8222: what the three readers held is ENDED by identity (the desktop part that ignores the soft signal by the hard one)', rd);
      // r8222 (3) THE VERDICT READ AT ONCE: a process that ended only on the hard signal is gone when endHeld returns, so the suites'
      // verdict on the very next line (no settle) never counts it standing (positive only: the kernel's moment of death is no placeable red)
      const dz = spawn(process.execPath, ['-e', DEAF], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] }); all.push(dz);
      const dzReady = await marker(dz, /^ready$/m);
      ok(!!dzReady, `r8222 (3): its premise — a stand-in that ignores the soft signal, its handler set (its own word)${dzReady ? '' : ' — NOT FORMED'}`);
      const hz = K.createHeld(quiet);
      hz.add({ pid: dz.pid, starttime: startOf(dz.pid) }, 'a TERM-deaf stand-in', 'the leg', { group: true });
      const rz = K.endHeld(hz, { ...quiet, graceMs: 300 }), vz = K.verdict(hz);
      ok(rz.hard.some((x) => x.pid === dz.pid) && vz.standing.length === 0 && /standing after its end: 0$/.test(vz.line), 'r8222 (3): a process that ended only on the HARD signal is gone when endHeld returns — the verdict read at once (no settle) counts it ended (a zombie is gone)', { hard: rz.hard, line: vz.line });
      // THE DRIVER, ASKED (K1b): a stand-in binary answering the one launch-free question; one that does not answer; one with no daemon
      const fakeBin = (name, body) => { const f = path.join(KR, name); fs.writeFileSync(f, `#!/bin/sh\n${body}\n`, { mode: 0o755 }); return f; };
      const sx = spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }); all.push(sx);
      const ans = fakeBin('ab-answers', `echo '${JSON.stringify({ success: true, data: { active: true, pid: sx.pid, socketDir: path.join(SOCK, 'a') } })}'`);
      const deafBin = fakeBin('ab-deaf', 'exec sleep 5');   // exec: the bound's kill reaches the sleep itself, nothing left standing
      const none = fakeBin('ab-none', `echo '${JSON.stringify({ success: true, data: { active: false } })}'`);
      const ha = K.createHeld(quiet);
      const ida = K.askDriverDaemon(ha, { bin: ans, roots: KR, what: 'session s-a', ...quiet });
      const idd = K.askDriverDaemon(ha, { bin: deafBin, roots: KR, timeoutMs: 400, what: 'session s-deaf', ...quiet });
      const idn = K.askDriverDaemon(ha, { bin: none, roots: KR, what: 'session s-none', ...quiet });
      ok(!!ida && ida.pid === sx.pid && ha.ids.has(sx.pid) && idd === null && ha.left.some((x) => /session s-deaf: the driver did not answer/.test(x.why)) && idn === null, 'r8222 (2): the driver ASKED — its answer naming a daemon (socket folder under the root, born since the run) is held; a driver that does not answer leaves its daemon, said; a session with no daemon holds nothing (the ask is its one launch-free call: it starts none)', ha.left);
      K.endHeld(ha, quiet);
    }
  } finally {
    for (const c of all) { try { if (lives(c)) c.kill('SIGKILL'); } catch { } }
    try { fs.rmSync(lnkRoot, { force: true }); } catch { }
  }
}

// B-a2fc (主开发 r16016, lane bl-tests-a): WHAT A SUITE'S STAND-INS START, EACH BY ITS OWN BIRTH (scripts/lib/suite-births.mjs) — over real
// processes a real stand-in program starts and leaves, the shape test-browser-ephemeral's fake agent-browser has
{
  const SB = await import('./lib/suite-births.mjs');
  const { scratchDir } = await import('./scratch.mjs');
  const BR = scratchDir('suite-births'), LIB = path.join(REPO, 'scripts', 'lib');
  const rows = [], chk = (c, n, d) => { rows.push({ c, n, d }); return c; }, take = () => rows.splice(0);
  const B = SB.suiteBirths(BR, chk);
  /** a stand-in that starts one long sleep for each word it is given («tree»: a shell with a sleep of its own, whose number the shell writes), writes each birth and exits */
  const standIn = (dir, src) => { const f = path.join(dir, 'stand-in.cjs'); fs.writeFileSync(f, `const { spawn } = require('child_process');\n${src}\nprocess.stdout.write(process.argv.slice(2).map((what) => { const c = what === 'tree' ? spawn('sh', ['-c', 'sleep 300 & echo $! > "$0"; wait', ${JSON.stringify(path.join(dir, 'tree.pid'))}], { detached: true, stdio: 'ignore' }) : spawn('sleep', ['300'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, what); return c.pid; }).join(' '));\n`); return f; };
  const prog = standIn(BR, B.src), startBy = (f, ...whats) => String(spawnSync(process.execPath, [f, ...whats], { encoding: 'utf8', timeout: 15000 }).stdout).split(' ').map(Number);
  const asks = path.join(BR, 'asks.cjs'); fs.writeFileSync(asks, `${B.src}\nprocess.stdout.write(String(signalBorn(Number(process.argv[2]), process.argv[3])));\n`);
  const signalledBy = (pid, sig) => spawnSync(process.execPath, [asks, String(pid), sig], { encoding: 'utf8', timeout: 15000 }).stdout;
  const own = [sleeper(), sleeper(), sleeper()], [other, bare, unborn] = own.map((x) => x.c), write = (o) => fs.appendFileSync(B.file, JSON.stringify(o) + '\n');
  /** what this section's planted copies leave standing on purpose, by the births and the reading beside each: ended on every road out, a stop from
   *  outside included. A birth of another start names nobody here and is not signalled */
  const endPlanted = () => {
    let dirs = []; try { dirs = fs.readdirSync(BR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(BR, d.name)); } catch { }
    for (const d of dirs) for (const f of ['births.log', 'display.json']) { let t = ''; try { t = fs.readFileSync(path.join(d, f), 'utf8'); } catch { continue; } for (const l of t.split('\n').filter(Boolean)) { let id = null; try { id = JSON.parse(l); } catch { } if (id && id.starttime != null) E.endId(id); } }
  };
  const endHere = () => { endPlanted(); B.endAll(); endPlanted(); };   // read again behind the end: a hub ended by it starts one more on its way out and writes that birth then
  armEnds(endHere);
  let stray = 0;
  try {
    const [p1, p2] = startBy(prog, 'the first', 'the second'), formed = p1 > 1 && p2 > 1 && isAlive(p1) && isAlive(p2);
    const r1 = B.sceneEnd('the section'), w1 = take();
    ok(formed && r1.stood.map((x) => x.pid).join() === [p1, p2].join() && r1.left.length === 0 && !isAlive(p1) && !isAlive(p2) && w1.length === 1 && w1[0].c === true && /\(2 held so far by pid and start, 0 legs ended\)$/.test(w1[0].n), `the births of a suite's stand-ins: two processes a program started and left are ended at the section's end by their own births, read again, one green row${formed ? '' : ' — NOT FORMED'}`);
    const [p3] = startBy(prog, 'the third'), sent = B.end(p3, 'its browser', 'SIGTERM'); await new Promise((r) => setTimeout(r, 100));
    ok(sent.ok && !isAlive(p3) && take().length === 0 && B.legEnd('a leg').stood.length === 0 && take().length === 0, 'a process a leg ends itself goes by the birth written under its number; a leg\'s end with nothing left says nothing');
    const [p4] = startBy(prog, 'the fourth'), by4 = signalledBy(p4, 'SIGKILL'); await new Promise((r) => setTimeout(r, 100));
    ok(by4 === 'true' && !isAlive(p4), 'a stand-in ends what it started by the same birth (its signalBorn)');
    startBy(prog, 'tree'); const childFile = path.join(BR, 'tree.pid'); let kid = 0;
    for (let i = 0; i < 200 && !kid; i++) { try { kid = Number(fs.readFileSync(childFile, 'utf8')) || 0; } catch { } if (!kid) await new Promise((r) => setTimeout(r, 25)); }
    const kidLived = kid > 1 && isAlive(kid), rT = B.legEnd('the tree');
    ok(kidLived && rT.stood.some((x) => x.pid === kid && x.kind === 'tree\'s child') && !isAlive(kid) && take().length === 0, `what runs under a birth is held while its parent lives and ended with it${kidLived ? '' : ' — NOT FORMED'}`);
    // ANOTHER PROCESS's NUMBER: the birth names a start this process does not have
    write({ what: 'a browser long gone', pid: other.pid, starttime: Number(E.idOf(other.pid).starttime) + 7 });
    const nO = B.end(other.pid, 'its browser'), wO = take(), byO = signalledBy(other.pid, 'SIGKILL'), rO = B.legEnd('the number came back');
    ok(!nO.ok && wO.length === 1 && wO[0].c === false && /^END NOT SENT: SIGKILL to its browser \(\d+\) — pid-recycled$/.test(wO[0].n) && byO === 'false' && rO.stood.length === 0 && take().length === 0 && isAlive(other.pid), 'a number that is another process\'s now is signalled by nobody (the leg\'s own end a red by name, the stand-in\'s answer false, the leg\'s end silent): it runs on');
    // NO START: never signalled, and a red of the leg that made it
    write({ what: 'a browser with no start', pid: bare.pid });
    const nB = B.end(bare.pid, 'its browser'), wB = take(), byB = signalledBy(bare.pid, 'SIGKILL'); B.legEnd('no start'); const wB2 = take(), wB3 = (B.legEnd('the next leg'), take());
    ok(!nB.ok && wB.length === 1 && /its birth has no start$/.test(wB[0].n) && byB === 'false' && wB2.length === 1 && wB2[0].c === false && wB2[0].d.noStart[0].what === 'a browser with no start' && wB3.length === 0 && isAlive(bare.pid), 'a birth with no start is never signalled: a red by its name at the end of the leg that made it, once, and the process runs on');
    const nU = B.end(unborn.pid, 'its browser'), wU = take();
    ok(!nU.ok && wU.length === 1 && /no birth under that number$/.test(wU[0].n) && isAlive(unborn.pid), 'a number no stand-in wrote a birth for is a red by name and never signalled');
    // RED: a copy whose end signals nothing — what the end reads AGAIN is what judges, never what it sent
    const url = (n) => JSON.stringify(pathToFileURL(path.join(LIB, n)).href), bd = path.join(BR, 'planted'); fs.mkdirSync(bd);
    const SRC = fs.readFileSync(path.join(LIB, 'suite-births.mjs'), 'utf8');
    /** a copy of the helper with one text changed, beside nothing of the tree: its own imports by their places → its address */
    const planted = (name, from, to, keeper = url('keeper-record-ends.mjs')) => { const f = path.join(bd, `${name}.mjs`); fs.writeFileSync(f, anchored(anchored(SRC, from, to, `the births copy: ${name}`), "resolve('../../src/proc-identity.js')", `resolve(${JSON.stringify(path.join(REPO, 'src', 'proc-identity.js'))})`, 'the births copy\'s own path').replace("'./ends-by-identity.mjs'", () => url('ends-by-identity.mjs')).replace("'./keeper-record-ends.mjs'", () => keeper)); return pathToFileURL(f).href; };
    const BP = (await import(planted('ends-nothing', 'endHeld(held); const left = held.standing();', 'const left = held.standing();   // PLANTED: nothing is signalled'))).suiteBirths(bd, chk); [stray] = startBy(standIn(bd, BP.src), 'the one that stays');
    const idS = E.idOf(stray), rP = BP.sceneEnd('the planted section'), wP = take();
    ok(!!idS && rP.left.length === 1 && isAlive(stray) && wP.length === 1 && wP[0].c === false && wP[0].d.left[0].startsWith(`the one that stays, pid ${stray} (`), 'RED (planted copy, an end that signals nothing): the one that stays is a red by its name, pid and section');
    // NOTHING STARTED (a suite that skipped its whole body): a line, no row; and a stand-in that asks before any birth is written is answered
    const nd = path.join(BR, 'nothing'); fs.mkdirSync(nd); const BN = SB.suiteBirths(nd, chk); BN.sceneEnd('a body that was skipped'); const wN = take();
    const askIn = (url_, dir) => { const f = path.join(dir, 'ask.cjs'); fs.writeFileSync(f, `${url_.src}\nprocess.stdout.write(String(signalBorn(4242, 'SIGKILL')));\n`); return spawnSync(process.execPath, [f], { encoding: 'utf8', timeout: 15000 }); };
    const noFile = askIn(BN, nd), gd = path.join(BR, 'no-guard'); fs.mkdirSync(gd);
    const noFileR = askIn((await import(planted('no-guard', "catch (e) { if (e.code !== 'ENOENT') throw e; }   // no birth was written yet", 'catch (e) { throw e; }   // PLANTED: no birth was written yet'))).suiteBirths(gd, chk), gd);
    ok(wN.length === 0 && noFile.status === 0 && noFile.stdout === 'false' && noFileR.status !== 0, `nothing started: no row is counted (${wN.length}), and a stand-in that asks for a number before any birth is written is told «no» (${noFile.stdout}); RED (planted copy, no guard): it dies of the missing file (${noFileR.status})`);
    // A LINE CUT SHORT (a full disk): not whole yet, it is passed over; once another append stands behind it, it can never be read and is a red
    // by name, once; the births before and after it count either way
    const [p5] = startBy(prog, 'the fifth'); fs.appendFileSync(B.file, '{"what":"torn'); const rL = B.legEnd('a line not whole yet'), wL = take(), upL = isAlive(p5);
    const [p6] = startBy(prog, 'the sixth'), byT = signalledBy(unborn.pid, 'SIGKILL'), rM = B.legEnd('a line cut short'), wM = take(), wM2 = (B.legEnd('the leg after it'), take());
    ok(rL.stood.some((x) => x.pid === p5) && !upL && wL.length === 0, 'a last line that is not whole yet is passed over: the births before it are read and ended');
    ok(rM.stood.some((x) => x.pid === p6) && !isAlive(p6) && byT === 'false' && wM.length === 1 && wM[0].c === false && wM[0].d.noStart.length === 1 && wM[0].d.noStart[0].what === 'a line of the births that cannot be read («{"what":"torn»)' && wM2.length === 0, 'a line that can never be read is a red by its name, once; the births behind it are read and ended, and a stand-in that asks is answered', { byT, wM });
    const ld = path.join(BR, 'lost'); fs.mkdirSync(ld); const BL = (await import(planted('no-line-of-its-own', "appendFileSync(FILE, '\\\\n' + JSON", 'appendFileSync(FILE, JSON'))).suiteBirths(ld, chk);
    fs.appendFileSync(BL.file, '{"what":"torn'); const [pL] = startBy(standIn(ld, BL.src), 'the one behind it'), idL = E.idOf(pL), rX = BL.legEnd('the planted leg'), upX = isAlive(pL); take(); if (idL) E.endId(idL);
    ok(upX && !rX.stood.some((x) => x.pid === pL), 'RED (planted copy, a birth that opens no line of its own): it is the rest of the line cut short, nobody holds it, and its process runs on');
    const td = path.join(BR, 'torn'); fs.mkdirSync(td); const BT = (await import(planted('torn-throws', 'const birthOf = (l) => { try {', 'const birthOf = (l) => { return JSON.parse(l); try {'))).suiteBirths(td, chk); fs.appendFileSync(BT.file, '{"what":"torn\n');
    let threw = ''; try { BT.legEnd('the planted leg'); } catch (e) { threw = e.name; }
    ok(threw === 'SyntaxError' && take().length === 0, `RED (planted copy, each line taken as whole): the leg's end throws, and nothing behind that line is ended (${threw})`);
    // HANDED WITH NO START: a number that names nobody (past the limit of a Linux kernel's numbers), said by name
    B.add(4194309, 'a hub started by hand'); B.legEnd('handed with no start'); const wA = take(), wA2 = (B.legEnd('the leg after it'), take());
    const hd = path.join(BR, 'handed'); fs.mkdirSync(hd); const BH = (await import(planted('add-drops', 'else noStart.push({ pid: Number(pid) || null, what }); },', '},   // PLANTED: dropped'))).suiteBirths(hd, chk); BH.add(4194309, 'a hub started by hand'); BH.legEnd('the planted leg');
    ok(wA.length === 1 && wA[0].c === false && wA[0].d.noStart[0].what === 'a hub started by hand' && wA[0].d.noStart[0].pid === 4194309 && wA2.length === 0 && take().length === 0, 'a process handed to the helper with no start to read is a red by its name, once; RED (planted copy): it is dropped without a word');
    // THE BIRTHS' PROGRAM IS GONE (the folder was taken away under a stand-in on its way): it dies at its first line, before it starts anything
    const early = (dir, src) => { const f = path.join(dir, 'early.cjs'); fs.writeFileSync(f, `${src}\nconst c = require('child_process').spawn('sleep', ['3'], { detached: true, stdio: 'ignore' }); c.unref(); require('fs').writeSync(1, 'started'); born(c.pid, 'a browser');\n`); fs.rmSync(path.join(dir, 'births.cjs')); return spawnSync(process.execPath, [f], { encoding: 'utf8', timeout: 15000 }); };
    const ed = path.join(BR, 'early'), eb = path.join(BR, 'early-red'); fs.mkdirSync(ed); fs.mkdirSync(eb);
    const e1 = early(ed, SB.suiteBirths(ed, chk).src), e2 = early(eb, (await import(planted('at-its-spawn', 'src: `const { born, signalBorn } = require(${mod});`', 'src: `const born = (pid, what) => require(${mod}).born(pid, what);`'))).suiteBirths(eb, chk).src);
    ok(e1.status !== 0 && e1.stdout === '' && /births\.cjs/.test(e1.stderr), `a stand-in whose births' program is gone starts nothing (exit ${e1.status})`);
    ok(e2.status !== 0 && e2.stdout === 'started', `RED (planted copy, loaded behind the first start): it has started one by then, and nobody holds it (exit ${e2.status}; that one is a sleep of three seconds)`);
    write({ what: 'counted', pid: other.pid, starttime: 1 }); const r0 = B.sceneEnd('the words'); const w0 = take();
    ok(r0.left.length === 0 && w0.length === 1 && w0[0].c === true && /^the end of «the words»: nothing its stand-ins started runs on \(/.test(w0[0].n), 'a section\'s row speaks of what the stand-ins started, and of no more');
    // THE OTHER ROADS OUT, in a suite of its own: a signal, and the last end, which takes a child that wrote no birth; a hub of the suite's own
    // that calls a stand-in while it ends, itself or as a PROGRAM whose birth comes later (主开发 r16278 (b)); a birth with no start on the way out
    const suite = path.join(BR, 'suite.mjs');
    fs.writeFileSync(suite, `import fs from 'node:fs'; import { spawn, spawnSync } from 'node:child_process';
const { suiteBirths } = await import(process.argv[4]), dir = process.argv[2], B = suiteBirths(dir, (c, n) => { process.stdout.write((c ? 'green ' : 'red ') + n + '\\n'); }, JSON.parse(process.argv[5])); B.arm(() => process.stdout.write('cleaned\\n'));
fs.writeFileSync(dir + '/one.cjs', "const c = require('child_process').spawn('sleep', ['300'], { detached: true, stdio: 'ignore' }); c.unref(); " + B.src + " born(c.pid, 'a browser'); process.stdout.write(String(c.pid));");
const pid = spawnSync(process.execPath, [dir + '/one.cjs'], { encoding: 'utf8' }).stdout;
if (process.argv[3].startsWith('bare')) { fs.appendFileSync(B.file, JSON.stringify({ what: 'a browser with no start', pid: 4242 }) + '\\n'); process.stdout.write('pids ' + pid + ' 0\\n'); process.exit(0); }
if (process.argv[3].startsWith('program')) {   // it starts its long sleep eight tenths of a second after the hub that started it is gone
  fs.writeFileSync(dir + '/prog.cjs', B.src + " setTimeout(() => { const c = require('child_process').spawn('sleep', ['300'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'started by a program of a hub that was ending'); require('fs').writeFileSync(" + JSON.stringify(dir + '/late') + ", String(c.pid)); }, 800);");
  fs.writeFileSync(dir + '/hub.cjs', "process.on('SIGTERM', () => { require('child_process').spawn(process.execPath, [" + JSON.stringify(dir + '/prog.cjs') + "], { detached: true, stdio: 'ignore' }).unref(); process.exit(0); }); process.stdout.write('up'); setInterval(() => {}, 1000);");
}
if (/^(hub|program)/.test(process.argv[3])) {
  if (process.argv[3].startsWith('hub')) fs.writeFileSync(dir + '/hub.cjs', "const fs = require('fs'); " + B.src + " process.on('SIGTERM', () => { const c = require('child_process').spawn('sleep', ['300'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'started by a hub that was ending'); fs.writeFileSync(" + JSON.stringify(dir + '/late') + ", String(c.pid)); process.exit(0); }); process.stdout.write('up'); setInterval(() => {}, 1000);");
  const h = spawn(process.execPath, [dir + '/hub.cjs'], { stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((r) => h.stdout.once('data', r));
  process.stdout.write('pids ' + pid + ' ' + h.pid + '\\n'); process.exit(0);
}
if (process.argv[3].startsWith('display')) {   // a hub that opens a display in a session of its own and writes no birth of it: the last row's to find
  fs.writeFileSync(dir + '/hub.cjs', "const PI = require(" + JSON.stringify(process.argv[6]) + "), d = require('child_process').spawn('sleep', ['300'], { detached: true, stdio: 'ignore' }); d.unref(); require('fs').writeFileSync(" + JSON.stringify(dir + '/display.json') + ", JSON.stringify(PI.identityOf(d.pid))); process.stdout.write('up'); setInterval(() => {}, 1000);");
  const h = spawn(process.execPath, [dir + '/hub.cjs'], { stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((r) => h.stdout.once('data', r));
  process.stdout.write('pids ' + pid + ' ' + h.pid + '\\n'); B.sceneEnd('the whole suite', { last: true }); process.exit(0);
}
if (process.argv[3] === 'last') { const c = spawn('sleep', ['300'], { stdio: 'ignore' }); process.stdout.write('pids ' + pid + ' ' + c.pid + '\\n'); B.sceneEnd('the whole suite', { last: true }); process.exit(0); }
process.stdout.write('pids ' + pid + ' 0\\n'); setInterval(() => {}, 1000);\n`);
    const runSuite = (tag, from = JSON.parse(url('suite-births.mjs')), opts = {}) => new Promise((res) => { const dir = path.join(BR, tag); fs.mkdirSync(dir); const c = spawn(process.execPath, [suite, dir, tag, from, JSON.stringify(opts), path.join(REPO, 'src', 'proc-identity.js')], { stdio: ['ignore', 'pipe', 'inherit'] }); let out = '', asked = false; const t = setTimeout(() => c.kill('SIGKILL'), 20000); c.stdout.on('data', (d) => { out += d; if (tag === 'signal' && !asked && /^pids \d+ 0$/m.test(out)) { asked = true; c.kill('SIGTERM'); } }); c.on('close', (code) => { clearTimeout(t); const m = /^pids (\d+) (\d+)$/m.exec(out) || []; res({ code, out, pids: [Number(m[1]), Number(m[2])].filter((x) => x > 1) }); }); });
    // what the end holds, written down before it is ended; and no group is signalled from there, whatever a copy asks for
    const spy = path.join(bd, 'spy.mjs'), SPY = JSON.stringify(pathToFileURL(spy).href);
    fs.writeFileSync(spy, `import fs from 'node:fs'; import { endId } from ${url('ends-by-identity.mjs')}; import { endHeld as real } from ${url('keeper-record-ends.mjs')}; export * from ${url('keeper-record-ends.mjs')};
export function endHeld(h, o = {}) { for (const x of h.ids.values()) fs.appendFileSync(process.argv[2] + '/held.log', JSON.stringify({ kind: x.kind, group: x.group === true }) + '\\n'); return real(h, { ...o, signal: (id, sig) => endId({ pid: id.pid, starttime: id.starttime }, sig) }); }\n`);
    const ADD = 'held.add(id, what, scene); note(); };', [prL, prR, , ] = await Promise.all([runSuite('program', undefined, { lateMs: 8000 }), runSuite('program-red', undefined, { lateMs: 0 }),
      runSuite('hub-held', planted('held-as-it-is', ADD, ADD + ' ', SPY)), runSuite('hub-group', planted('held-as-a-group', ADD, 'held.add(id, what, scene, { group: true }); note(); };', SPY))]);
    const [sg, la, di, diR, hu, huR, ba, baR] = await Promise.all([runSuite('signal'), runSuite('last'), runSuite('display'), runSuite('display-red', planted('children-alone', "held.addTree(id, 'a child of this suite', scene);", ';')), runSuite('hub'), runSuite('hub-red', planted('one-reading', 'i < 5; i++', 'i < 1; i++')),
      runSuite('bare'), runSuite('bare-red', planted('exit-as-it-was', 'if (!process.exitCode) process.exitCode = 1;', ''))]);
    /** the one a hub started while it was ending: by the birth it wrote itself */
    const late = (tag) => { let p = 0; try { p = Number(fs.readFileSync(path.join(BR, tag, 'late'), 'utf8')); } catch { } const b = fs.readFileSync(path.join(BR, tag, 'births.log'), 'utf8').split('\n').slice(0, -1).filter(Boolean).map((l) => JSON.parse(l)).find((x) => x.pid === p); return { formed: p > 1 && !!b, lives: !!b && PI.judge(b).verdict === 'same', birth: b }; };
    const l1 = late('hub'), l2 = late('hub-red'); if (l2.birth) E.endId(l2.birth);
    for (let i = 0; i < 100 && !late('program-red').formed; i++) await new Promise((r) => setTimeout(r, 100));   // the red one is born after its suite is gone
    const g1 = late('program'), g2 = late('program-red'); if (g2.birth) E.endId(g2.birth);
    ok(prL.code === 0 && g1.formed && !g1.lives && prL.pids.length === 2 && prL.pids.every((p) => !isAlive(p)), `… and one whose hub starts a stand-in PROGRAM and is gone at once: the end waits once for a birth that comes later, and nobody stays (exit ${prL.code}, ${JSON.stringify({ formed: g1.formed, lives: g1.lives })})`);
    ok(g2.formed && g2.lives, `RED (the same with no wait): what that program started runs on (exit ${prR.code}, ${JSON.stringify({ formed: g2.formed, lives: g2.lives })})`);
    const heldOf = (tag) => { try { return fs.readFileSync(path.join(BR, tag, 'held.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } }, h1 = heldOf('hub-held'), h2 = heldOf('hub-group'), itsOwn = (h) => h.filter((x) => x.kind === 'a child of this suite that wrote no birth');
    ok(itsOwn(h1).length > 0 && h1.every((x) => x.group === false), `what the end takes from the suite's own children is held as single processes, never as a process group (${h1.length} entries, ${itsOwn(h1).length} of its children)`);
    ok(itsOwn(h2).length > 0 && itsOwn(h2).some((x) => x.group === true), `RED (planted copy, held as a group; the leg signals no group): the reading above sees it (${h2.length} entries)`);
    ok(hu.code === 0 && l1.formed && !l1.lives && hu.pids.length === 2 && hu.pids.every((p) => !isAlive(p)), `a run cut short whose hub calls a stand-in while it ends: the hub is ended with the rest, the births are read again after it, and nobody stays (exit ${hu.code}, ${JSON.stringify({ formed: l1.formed, lives: l1.lives })})`);
    ok(l2.formed && l2.lives, `RED (planted copy, one reading): what the ending hub started runs on (exit ${huR.code}, ${JSON.stringify({ formed: l2.formed, lives: l2.lives })})`);
    ok(ba.code === 1 && /^  ✗ the end on the way out: .*born with no start, not signalled: a browser with no start, pid 4242$/m.test(ba.out) && /^cleaned$/m.test(ba.out) && baR.code === 0, `an end on the way out that is not clean reddens the exit, by its name (exit ${ba.code}); RED (planted copy): the answer is dropped (exit ${baR.code})`);
    ok(sg.code === 130 && sg.pids.length === 1 && !isAlive(sg.pids[0]) && /^the end on SIGTERM: 1 held; still running: none$/m.test(sg.out) && /^cleaned$/m.test(sg.out), `a suite ended by a signal ends what its stand-in started, says so and cleans up after (exit ${sg.code})`);
    ok(la.code === 0 && la.pids.length === 2 && la.pids.every((p) => !isAlive(p)) && /a child of this suite that wrote no birth, pid \d+ \(the whole suite\)/.test(la.out) && /^green the end of «the whole suite»: nothing this suite started runs on \(/m.test(la.out), 'the last end takes the suite\'s own child too, and names the birth it never had');
    /** the display such a hub opened, by the number and start the hub read of it: read, then ended if it stands */
    const display = (tag) => { let id = null; try { id = JSON.parse(fs.readFileSync(path.join(BR, tag, 'display.json'), 'utf8')); } catch { } const lives = !!id && PI.judge(id).verdict === 'same'; if (lives) E.endId(id); return { formed: !!id && id.starttime != null, lives }; };
    const d1 = display('display'), d2 = display('display-red'), says = (r) => /^green the end of «the whole suite»: nothing this suite started runs on \(/m.test(r.out);
    ok(di.code === 0 && d1.formed && !d1.lives && says(di) && di.pids.length === 2 && di.pids.every((p) => !isAlive(p)) && /a child of this suite's child, pid \d+ \(the whole suite\)/.test(di.out), `the last end takes what the suite's hub opened in a session of its own, by the hub's tree read while it runs (exit ${di.code}, ${JSON.stringify(d1)})`);
    ok(d2.formed && d2.lives && says(diR), `RED (planted copy, the children alone): the hub is over, what it opened runs on, and the row says that nothing does (exit ${diR.code}, ${JSON.stringify(d2)})`);
    let wrong = null; try { SB.suiteBirths(BR); } catch (e) { wrong = e; }
    ok(wrong instanceof TypeError && /the suite's own check is a undefined/.test(wrong.message), 'a helper handed no check of its suite refuses by name: a red would have nowhere to be said');
  } finally { for (const x of own) { try { x.c.kill('SIGKILL'); } catch { } } endHere(); }
}

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
