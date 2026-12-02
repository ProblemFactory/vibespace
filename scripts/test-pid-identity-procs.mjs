#!/usr/bin/env node
// test-pid-identity-procs — test-pid-identity's REAL-PROCESS legs, MOVED VERBATIM (B-0bd4 U1 follow, lane bl-chat-c, 主开发 r7364 and the
// tier rule's named-debt bound of three: test-pid-identity read 13.1 s alone, and these legs took 10.8 s of it — each stops or
// signals real processes, and a keeper's stop waits its own 2.5 s before its second signal by design). Here: THE REAL KEEPER's stop
// over stub children (a true / a wrong / two legacy births; two mutant keepers RED), THE LEGACY WINDOW CLOSING BY ITSELF (a real
// keeper daemon re-records its births at its first run, then stops by them), and THE TWO SH KILLS over a local sh (the writer sweep's
// shared legs and the ssh kill's template, each with the release's legacy rung planted back RED). Their in-process neighbours (the
// keeper's SHIPPED TWIN pin, the sweep's parse and words) stay in the fast scripts/test-pid-identity.mjs.
// Heavy: real processes, a 2.5 s grace per stop; no browser, no hub. Run: node scripts/test-pid-identity-procs.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of its code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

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

console.log('— the real keeper\'s stop, the legacy window, the two sh kills (real processes; moved from test-pid-identity)');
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
  try { S.c.kill('SIGKILL'); } catch { }
  return { ...r, lived, pid: S.c.pid };
};
const CASES = {
  trueBirth: (pid) => ({ childPid: pid, childStart: PI.startToken(pid), bootId: PI.bootToken(), cmd: ['sleep', '30'], mode: 'fifo', startedAt: Date.now() }),
  wrongBirth: (pid) => ({ childPid: pid, childStart: 'l1', bootId: PI.bootToken(), cmd: ['sleep', '30'], mode: 'fifo', startedAt: Date.now() }),
  legacyOurs: (pid) => ({ childPid: pid, cmd: ['sleep', '30'], mode: 'fifo', startedAt: Date.now() }),       // an older keeper's meta: no birth, argv0 matches
  legacyStranger: (pid) => ({ childPid: pid, cmd: ['claude', '-p'], mode: 'fifo', startedAt: Date.now() }), // no birth, argv0 does NOT match
};
const keeperTable = async (file) => Object.fromEntries(await Promise.all(Object.entries(CASES).map(async ([k, f]) => [k, await stopCase(file, f, k + '-' + path.basename(file))])));
// mutants on the same table: a copy that compares nothing, and a copy that signals an unprovable (birth-less) record
const mutKeeper = (name, from, to) => { const t = keeperSrc.replace(from, to); if (t === keeperSrc) throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`); const f = path.join(tmp, name); fs.writeFileSync(f, t); return f; };
const mNoCompare = mutKeeper('keeper-no-compare', "    if (v === 'same') return true;", '    return true;');
const mUnprovable = mutKeeper('keeper-unprovable', "  const ok = role === 'child' ? isOurChildPid(pid, m) : isKeeperPid(pid);", '  const ok = true;');
const [KT, MT1, MT2] = await Promise.all([keeperTable(KEEPER), mNoCompare && keeperTable(mNoCompare), mUnprovable && keeperTable(mUnprovable)]); // stop waits 2.5 s — the 12 stops run at once
ok(!KT.trueBirth.lived && /stopped/.test(KT.trueBirth.out), `keeper stop, the TRUE birth: the child is signalled (${JSON.stringify(KT.trueBirth.out.trim())})`);
ok(KT.wrongBirth.lived && new RegExp(`^REFUSED:${KT.wrongBirth.pid}:pid-recycled$`, 'm').test(KT.wrongBirth.out) && /now belongs to another process — pid-recycled, not signalled/.test(KT.wrongBirth.err), `keeper stop, a WRONG birth: never signalled, refused BY NAME on stdout (REFUSED:<pid>:pid-recycled) + its journal line (${JSON.stringify(KT.wrongBirth.out.trim())})`);
ok(!KT.legacyOurs.lived && /legacy pid record, cmdline-only — re-recorded at its next start/.test(KT.legacyOurs.err) && (KT.legacyOurs.err.match(/legacy pid record/g) || []).length === 1, 'keeper stop, a LEGACY (birth-less) meta whose argv0 matches: today\'s cmdline rung signals it, said ONCE');
ok(KT.legacyStranger.lived && !/legacy pid record/.test(KT.legacyStranger.err), 'keeper stop, a legacy meta whose argv0 does not match: not signalled (today\'s rung refuses as before)');
ok(!!MT1 && !MT1.wrongBirth.lived, 'CONTROL: a keeper copy that compares nothing SIGTERMs the wrong-birth child — the wrong-birth leg above is RED on it');
ok(!!MT2 && !MT2.legacyStranger.lived, 'CONTROL: a keeper copy that signals an unprovable (birth-less, cmdline-mismatched) record kills the stranger — the legacy-stranger leg is RED on it');

// ── THE LEGACY WINDOW CLOSES BY ITSELF: a real keeper daemon, its meta stripped of the births (an older keeper's shape),
//    then one `run` (the first wake after the update) writes them back; `stop` then signals both by birth
{
  const dir = fs.mkdtempSync(path.join(tmp, 'run-')); const sid = 'pid-close-rerecord';
  const d = spawn(process.execPath, [KEEPER, 'daemon', sid, '--', 'sleep', '30'], { env: { ...process.env, VIBESPACE_KEEPER_DIR: dir }, stdio: 'ignore', detached: true });
  const metaP = path.join(dir, sid + '.json');
  const until = Date.now() + 5000;
  while (Date.now() < until && !(fs.existsSync(path.join(dir, sid + '.sock')) && fs.existsSync(metaP))) await new Promise((r) => setTimeout(r, 50));
  const born = JSON.parse(fs.readFileSync(metaP, 'utf8'));
  ok(born.childStart === PI.startToken(born.childPid) && born.keeperStart === PI.startToken(d.pid) && born.bootId === PI.bootToken(), `a new keeper daemon records each pid WITH its birth in the same write (childStart ${born.childStart}, keeperStart ${born.keeperStart})`);
  const { childStart, keeperStart, bootId, ...legacy } = born;
  fs.writeFileSync(metaP, JSON.stringify(legacy));
  const att = spawn(process.execPath, [KEEPER, 'run', sid, '0'], { env: { ...process.env, VIBESPACE_KEEPER_DIR: dir }, stdio: ['pipe', 'ignore', 'pipe'] });
  let attErr = ''; att.stderr.on('data', (x) => { attErr += x; });
  await new Promise((r) => setTimeout(r, 700));
  try { att.kill('SIGKILL'); } catch { }
  const re = JSON.parse(fs.readFileSync(metaP, 'utf8'));
  ok(re.childStart === born.childStart && re.keeperStart === born.keeperStart && /legacy pid record, cmdline-only/.test(attErr), `the first run on a birth-less meta re-records both births (the legacy rung said once: ${JSON.stringify((attErr.match(/legacy pid record[^\n]*/) || [''])[0])})`);
  const st = await keeperRun(KEEPER, dir, ['stop', sid]);
  await new Promise((r) => setTimeout(r, 400));
  ok(/stopped/.test(st.out) && !isAlive(born.childPid) && !isAlive(d.pid) && !/legacy pid record/.test(st.err), 'stop then signals the child and the daemon BY BIRTH (no legacy line any more)');
  // the belt after the stop (both are gone by now): the keeper's child by ITS RECORDED BIRTH, the daemon through the handle this suite
  // holds — never a bare number (the kill law: scripts/lib/ends-by-identity.mjs)
  E.endId(PI.identityFromToken(Number(born.childPid), String(born.childStart), String(born.bootId || '')), 'SIGKILL'); E.endChild(d, 'SIGKILL');
}

// ── THE TWO SH KILLS, executed over a local `sh` with a fake HOME (no ssh): an agentd session meta naming a REAL sleep with
//    its true startTime / a wrong one / none. The writer sweep's shared legs print SWEPT / REFUSED / LEGACY; the ssh kill
//    line (src/ws-handler.js, its template evaluated as written) kills / refuses by name / keeps today's rung
{
  const WS = require(path.join(REPO, 'src/writer-sweep.js'));
  const wsSrc = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  const tm = /execFile\('ssh', \[\.\.\.hosts\.sshArgs\(h\), '--',\n([\s\S]*?)\],\n\s*\{ env: hosts\.sshEnv\(\), timeout: 15000 \}/.exec(wsSrc);   // lane spawn-env-debts: every ssh road hands hosts.sshEnv()
  const sshKill = tm ? new Function('PI', 'sshSidSafe', 'data', 'return ' + tm[1].trim())(PI, 'sid-x', { sessionId: 'sid-x' }) : '';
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
  ok(!!tm && /vs_same_proc "\$P" "\$T"/.test(sshKill) && sshKill.startsWith('vs_same_proc() {'), 'the ssh kill embeds the sh twin and compares before both of its signals (template read off src/ws-handler.js)');
  ok(!R['sweep:true'].lived && R['sweep:true'].out === `SWEPT:${R['sweep:true'].pid}`, `writer sweep, the TRUE startTime: SWEPT (${R['sweep:true'].out})`);
  ok(R['sweep:wrong'].lived && R['sweep:wrong'].out === `REFUSED:${R['sweep:wrong'].pid}:pid-recycled`, `writer sweep, a WRONG startTime: REFUSED by name, the sleep lives (${R['sweep:wrong'].out})`);
  // B-0bd4 U1: a birth-less meta whose pid answers is UNPROVEN — never signalled, and the resume it guards is refused by name
  ok(R['sweep:none'].lived && R['sweep:none'].out === `UNPROVEN:${R['sweep:none'].pid}`, `writer sweep, a birth-less meta: UNPROVEN, nothing signalled, the sleep lives (${JSON.stringify(R['sweep:none'].out)})`);
  ok(!R['ssh:true'].lived && R['ssh:true'].out === '', 'ssh kill, the TRUE startTime: the CLI is signalled');
  ok(R['ssh:wrong'].lived && R['ssh:wrong'].out === `REFUSED:${R['ssh:wrong'].pid}:pid-recycled`, `ssh kill, a WRONG startTime: REFUSED by name, nothing signalled (${R['ssh:wrong'].out})`);
  ok(R['ssh:none'].lived && R['ssh:none'].out === `UNPROVEN:${R['ssh:none'].pid}`, `ssh kill, a birth-less meta: UNPROVEN, nothing signalled, the sleep lives (${R['ssh:none'].out})`);
  // RED: the release's LEGACY rung planted back into each shell — it signals the birth-less sleep
  const relSweep = `RID=rid-777\n${editAnchor(WS.sweepSharedLegs(), 'kill -0 "$cpid" 2>/dev/null && echo "UNPROVEN:$cpid"', 'echo "LEGACY:$cpid"; kill -TERM "$cpid" 2>/dev/null && echo "SWEPT:$cpid"', 'src/writer-sweep.js')}`;
  const relSsh = editAnchor(sshKill, 'if [ -n "$P" ] && [ -z "$T" ]; then kill -0 "$P" 2>/dev/null && echo "UNPROVEN:$P"; P=; fi;', '[ -n "$P" ] && [ -z "$T" ] && echo "LEGACY:$P";', 'src/ws-handler.js');   // stale-pins: kept
  const [rs, rh] = await Promise.all([shCase('sweep', births.none, relSweep), shCase('ssh', births.none, relSsh)]);
  ok(!rs.lived && !rh.lived, `CONTROL: the release's LEGACY rung signals the birth-less sleep in both shells (sweep ${JSON.stringify(rs.out)}, ssh ${JSON.stringify(rh.out)}) — RED`);
}

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
