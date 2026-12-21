#!/usr/bin/env node
// test-marked-walk — row B-d8f4 (9), 主开发 r1745 (lane bl-jobs): THE WALK FOR WHAT CARRIES A JOB'S MARK RUNS OFF THE HUB'S MAIN THREAD.
// It reads every process's environment (each read takes that process's memory lock: one in uninterruptible sleep would hold the hub),
// so src/jobs.js — the forced end (_killTree), the service clear's kept walk (_clearKeptOnce), the doubt's stop (_stopDoubt) — hands it
// to src/server/marked-walk.js: ONE child through the starter running proc-identity's membersOf ITSELF, ended at a deadline, handing back
// pids, start times and parents only (主开发 r8131 (l): the parent read in the same stat read). Legs, each law with its RED where a copy can bite:
//   §1 no walk on the hub's thread, on all three roads (a counting stub of membersOf in THIS process: 0) — RED: the forced end's old call;
//   §2 the press answers at once: the forced end returns while its walk is still out; the mark's kill lands when the walk answers;
//   §3 an ENDED walk is said (its deadline), nothing from it signalled, the stop goes on — RED: the words cut;
//   §4 the REAL child on a placed /proc answers what membersOf answers on it (the same function), and its one line carries pids, start
//      times and parents only (主开发 r8131 (l)) — a planted environment value never in it. 主开发 r8607 (4): `firstOnly` reads the record's own candidates ALONE (RED: past them).
//   §6 (r8607 (4)) a service clear whose walk ENDED asks once more for the record's own: a child of a recorded process found and signalled,
//      stamped as a cut — RED: the ended walk left as today, the child never signalled.
//   §11 / §12 (B-6eab's follow, 主开发 r11626): the clear's cut and the doubt's stop's words over a shape not read; the kill road's laws — every shape
//      asked in parts (M1), «not read» never «not a hub» (K1), a kept «not a hub» by number, start and one act's life (K2), the group read again
//      before its signal (K3), what the mark walk could not judge told (K4), the child's answer kept up to a read that blocks (K5), the act's own run
//      and a joined press (K6), «still being judged», the scope rung's refusal — each with its RED.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1200) : '')); } };
const okP = (c, n, facts) => { ok(c, n, facts); if (c) console.log('    ' + JSON.stringify(facts)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mwalk-'));
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
const MW = require(path.join(ROOT, 'src/server/marked-walk.js'));
const CS = require(path.join(ROOT, 'src/server/child-starter.js'));
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const MC = mutantCopies('marked-walk', ROOT);
const realJM = require(path.join(ROOT, 'src/jobs.js'));
const WRAPPER = 4194305, STR = 4194307;
// THE STAND-IN for the starter's run of the walk: its calls recorded; its answer given by the leg (rows, a deadline, or held)
let answer = null; const runs = [];
MW.setRunImpl((cmd, args, o) => { runs.push({ cmd, args: [...args], o }); return typeof answer === 'function' ? answer(args) : Promise.resolve(answer); });
const rowsLine = (rows) => ({ started: true, code: 0, signal: null, stdout: JSON.stringify({ rows, scan: { scanned: 3, total: 3, unreadable: 0, others: 0, cut: false } }) + '\n', stderr: '' });
// the hub's own thread: a COUNTING membersOf (any call here is a walk on the hub's loop) and stubbed signals
let inProcess = 0; const sent = [], sentIds = [];
const keep = {}; for (const k of ['treeOf', 'membersOf', 'signalIdentity', 'keptOut', 'pgidOf']) keep[k] = PI[k];
const stubPI = () => { PI.treeOf = () => []; PI.membersOf = () => { inProcess++; return Object.assign([{ pid: STR, starttime: 5, bootId: 'b' }], { scan: { scanned: 1, total: 1, cut: false } }); }; PI.signalIdentity = (id) => { sent.push(id.pid); sentIds.push({ pid: id.pid, starttime: id.starttime, bootId: id.bootId }); return { ok: true }; }; PI.keptOut = () => []; PI.pgidOf = () => 0; };
const restorePI = () => Object.assign(PI, keep);
let seq = 0;
const engine = (Mod, tag, deps = {}) => {
  const dd = path.join(T, tag); fs.mkdirSync(dd, { recursive: true });
  const logs = [];
  const jm = new Mod.JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], ...deps });
  jm._hubTest = () => () => false;
  const job = { id: 'jb-9a1c' + String(++seq).padStart(4, '0'), kind: 'task', runs: [{ startedAt: 1700000000000 }] };
  return { jm, job, logs };
};
const forced = async (Mod, tag, ans) => {
  const { jm, job, logs } = engine(Mod, tag);
  answer = ans; sent.length = 0; sentIds.length = 0; inProcess = 0; runs.length = 0;
  stubPI();
  try { jm._killTree(job, { pid: WRAPPER, starttime: 1 }, { group: true }); if (typeof jm.markWalksSettled === 'function') await jm.markWalksSettled(); else await sleep(20); }
  finally { restorePI(); }
  try { jm.shutdown(); } catch { }
  return { sent: [...sent], ids: sentIds.map((x) => ({ ...x })), inProcess, runs: runs.map((r) => ({ args: r.args.slice(1).map((a, i) => (i === 0 ? path.basename(String(a)) : a)), env: Object.keys((r.o && r.o.env) || {}), whole: !!(r.o && r.o.wholeEnv), timeoutMs: r.o && r.o.timeoutMs })), said: logs.join(' | ') };
};

try {
  console.log('§1 no walk on the hub\'s thread — the forced end, the doubt\'s stop and the service clear\'s kept walk each go through the starter');
  {
    const f = await forced(realJM, 'forced', rowsLine([[STR, 5]]));
    okP(f.inProcess === 0 && f.runs.length === 1 && f.sent.includes(STR) && /1 process carrying its run's mark outside its group/.test(f.said), 'the FORCED END walks nothing on the hub\'s thread (0 membersOf here): ONE run of the starter, and the stranger it found is ended when it answers', f);
    okP(f.ids.length === 1 && f.ids[0].pid === STR && f.ids[0].starttime === 5 && f.ids[0].bootId === PI.bootIdOf(), 'r2228 (3): the identity SIGNALLED is the walked row\'s own — its pid, ITS start time (the child read it), this machine\'s boot — never a start time read again on the hub', f.ids);
    const r = f.runs[0] || { args: [] };
    okP(/marked-walk-child\.js$/.test(r.args[0] || '') && r.args[1] === 'VIBESPACE_JOB_RUN=jb-9a1c0001:1700000000000' && r.whole && JSON.stringify(r.env) === '["PATH"]' && r.timeoutMs === MW.DEADLINE_MS, 'its start: the walker, the run\'s mark, its numbers — a PATH-only whole env, ended at its deadline', r);
    const { jm, job } = engine(realJM, 'doubt');
    answer = rowsLine([]); runs.length = 0; inProcess = 0; stubPI();
    try { jm._runScope = () => null; jm._graceMs = () => 0; await jm._stopDoubt(job, job.runs[0]); } finally { restorePI(); }
    try { jm.shutdown(); } catch { }
    okP(inProcess === 0 && runs.length === 1 && runs[0].args[2] === 'VIBESPACE_JOB_ID=' + job.id, 'the DOUBT\'s stop walks through the starter too (0 here)', { inProcess, mark: runs[0] && runs[0].args[2] });
    const old = MC.load('src/jobs.js', anchored(JSRC, "this._walkMarked({ mark: `VIBESPACE_JOB_RUN=${job.id}:${run0.startedAt}`, since: Number(stamp.starttime) || 0, shapes: true, stop: process.pid })", "Promise.resolve(PI.membersOf({ mark: `VIBESPACE_JOB_RUN=${job.id}:${run0.startedAt}`, since: Number(stamp.starttime) || 0 }))", 'red-walk-on-loop'), 'red-walk-on-loop');
    const fr = await forced(old, 'forced-red', rowsLine([[STR, 5]]));
    okP(fr.inProcess === 1 && fr.runs.length === 0, 'RED: the walk on the hub\'s thread (the road before) — membersOf runs HERE, the starter never asked', fr);
    ok(!/PI\.membersOf\(/.test(JSRC), 'src/jobs.js calls proc-identity\'s membersOf NOWHERE (all three roads walk through src/server/marked-walk.js)');
  }

  console.log('§2 the press answers at once: nothing but the stop waits on the walk');
  {
    const { jm, job, logs } = engine(realJM, 'held');
    let release = null; answer = () => new Promise((r) => { release = () => r(rowsLine([[STR, 5]])); });
    sent.length = 0; stubPI();
    let back = null, t0 = 0, dt = 0, before = null;
    try {
      t0 = performance.now(); back = jm._killTree(job, { pid: WRAPPER, starttime: 1 }, { group: true }); dt = performance.now() - t0;
      before = [...sent];
      const treeDone = await Promise.race([back, sleep(30).then(() => null)]);   // B-6eab: the tree's act — settled while the walk is still out
      const stillOut = sent.length === 0;
      if (release) release(); await jm.markWalksSettled();
      okP(!!back && typeof back.then === 'function' && !!treeDone && typeof treeDone.n === 'number' && before.length === 0 && stillOut && sent.includes(STR), `the forced end RETURNS while its walk is still out — its tree's act (B-6eab: judged by shapes read off the loop) settled, nothing signalled before the walk's answer (the stand-in holds it until released); the mark's kill lands only when the walk answers`, { returned: back, ms: Number(dt.toFixed(1)), signalledBefore: before, signalledAfter: [...sent] });
    } finally { restorePI(); }
    try { jm.shutdown(); } catch { }
    void logs;
  }

  console.log('§3 an ENDED walk is said, nothing from it signalled, the stop goes on');
  {
    const e = await forced(realJM, 'ended', { started: true, timedOut: true, code: null, signal: 'SIGKILL', stdout: '', stderr: '' });
    okP(e.sent.length === 0 && /its walk for what carries its mark was ended at its 3 s bound: what left its group may be left/.test(e.said), 'a walk ended at its deadline is SAID in the job\'s log and the hub\'s; nothing from it is signalled', e);
    const cut = MC.load('src/jobs.js', anchored(JSRC, "      + (marked.ended ? ` — ${require('./server/marked-walk.js').endedWords(marked.ended)}: what left its group may be left` : '');", "      + '';", 'red-ended-unsaid'), 'red-ended-unsaid');
    const er = await forced(cut, 'ended-red', { started: true, timedOut: true, code: null, signal: 'SIGKILL', stdout: '', stderr: '' });
    okP(!/was ended at its/.test(er.said), 'RED: the words cut — an ended walk leaves «may be left» unsaid', er);
  }

  console.log('§4 the REAL child: what membersOf answers, as pids, start times and parents only (主开发 r8131 (l))');
  {
    const root = path.join(T, 'proc'); fs.mkdirSync(path.join(root, 'sys/kernel/random'), { recursive: true }); fs.writeFileSync(path.join(root, 'sys/kernel/random/boot_id'), 'placed-boot\n');
    const MARK = 'VIBESPACE_JOB_RUN=jb-9a1cpl:1700000000000', SECRETISH = ['planted', 'environ', 'value', String(process.pid)].join('-');
    const put = (pid, { state = 'S', pgrp = pid, start = 2000, env = [] }) => { const d = path.join(root, String(pid)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'stat'), `${pid} (x) ${[state, '1', String(pgrp), ...Array(16).fill('0'), String(start), '0', '0'].join(' ')}`); fs.writeFileSync(path.join(d, 'environ'), ['PATH=/usr/bin', ...env].join('\0')); };
    put(7001, { env: [MARK, `HOLDS=${SECRETISH}`] }); put(7002, { env: [`HOLDS=${SECRETISH}`] }); put(7003, { state: 'D', env: [MARK] }); put(7004, { env: [MARK], start: 10 });
    const mine = PI.membersOf({ mark: MARK, since: 1000 }, { procRoot: root });
    const S0 = CS.createChildStarter(); let line = '';
    const w = await MW.walkMarked({ mark: MARK, since: 1000, procRoot: root, runImpl: (c, a, o) => S0.run(c, a, o).then((r) => { line = String(r.stdout || ''); return r; }) });
    try { S0.closePipe(); } catch { }
    const same = JSON.stringify(w.rows.map((r) => [r.pid, r.starttime])) === JSON.stringify(mine.map((r) => [Number(r.pid), Number(r.starttime)]));
    okP(!w.ended && same && w.rows.length === 1 && w.rows[0].pid === 7001, 'the child answers what membersOf answers on the same placed /proc (the same function: the D-state one never read, one started before the bound never its)', { child: w.rows, here: mine.map((r) => [Number(r.pid), Number(r.starttime)]), ended: w.ended });
    const parsed = (() => { try { return JSON.parse(line.trim()); } catch { return null; } })();
    okP(!!parsed && !line.includes(SECRETISH) && parsed.rows.every((x) => Array.isArray(x) && x.length === 3 && x.every(Number.isFinite)), 'its one line carries pids, start times and parents ONLY — three numbers a row (主开发 r8131 (l): the parent read in the same stat read); the planted environment value is nowhere in it', { line: line.trim().slice(0, 200) });
    // 主开发 r8607 (4): `firstOnly` — the job's own candidates ALONE (a service clear's second read after its walk was ended): the
    // recorded pid 7005 and its child 7006 carry the mark, and so does 7001 outside them. The full walk finds all three; the
    // candidates' read finds 7005 and 7006 alone and says it CUT (the rest unread). The real child takes the flag LAST and answers the same
    put(7005, { env: [MARK] }); put(7006, { env: [MARK] }); fs.mkdirSync(path.join(root, '7005/task/7005'), { recursive: true }); fs.writeFileSync(path.join(root, '7005/task/7005/children'), '7006 ');
    const pidsOf = (rows) => rows.map((r) => Number(r.pid)).sort((a, b) => a - b).join(',');
    const full = PI.membersOf({ mark: MARK, since: 1000, first: [7005] }, { procRoot: root }), only = PI.membersOf({ mark: MARK, since: 1000, first: [7005], firstOnly: true }, { procRoot: root });
    const S1 = CS.createChildStarter(); let args1 = [];
    const w1 = await MW.walkMarked({ mark: MARK, since: 1000, first: [7005], firstOnly: true, procRoot: root, runImpl: (c, a, o) => { args1 = [...a]; return S1.run(c, a, o); } });
    try { S1.closePipe(); } catch { }
    okP(pidsOf(full) === '7001,7005,7006' && pidsOf(only) === '7005,7006' && !!only.scan && only.scan.cut === true && !w1.ended && pidsOf(w1.rows) === '7005,7006' && !!w1.scan && w1.scan.cut === true && args1[args1.length - 1] === '--first-only', 'r8607 (4) THE CANDIDATES ALONE: membersOf {firstOnly} reads the record\'s own pid and its child, never 7001 marked outside them, and says it CUT (the rest unread); the real child takes --first-only LAST and answers the same', { full: pidsOf(full), only: pidsOf(only), child: pidsOf(w1.rows), cut: w1.scan && w1.scan.cut, last: args1[args1.length - 1] });
    const PIx = MC.load('src/proc-identity.js', anchored(fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8'), '    if (firstOnly || rest >= maxRows', '    if (rest >= maxRows', 'red-first-only-reads-all'), 'red-first-only-reads-all');
    const allX = PIx.membersOf({ mark: MARK, since: 1000, first: [7005], firstOnly: true }, { procRoot: root });
    okP(pidsOf(allX) === '7001,7005,7006', 'RED (the option read past the candidates): 7001, marked outside the record\'s own, is found — the candidates-alone read bites', { found: pidsOf(allX) });
  }
  console.log('§5 the kill law across the hand-over: the REAL identity signal refuses a pid reused while the walk ran');
  {
    const kid = spawn('sleep', ['30'], { stdio: 'ignore' });   // this suite's own child: the only process these legs may signal
    const exited = () => kid.exitCode !== null || kid.signalCode !== null;
    try {
      let real = null; for (let k = 0; k < 100 && !real; k++) { real = PI.identityOf(kid.pid); if (!real) await sleep(10); }
      // judged by STATE: the real signal's own verdict for this pid (a spy around it, the call unchanged) and the child's own exit
      const lawLeg = async (Mod, tag) => {
        const { jm, job } = engine(Mod, tag);
        answer = rowsLine([[kid.pid, Number(real.starttime) + 1]]); runs.length = 0;   // the walked row: THIS pid with ANOTHER start time — a pid reused during the walk
        const t0 = PI.treeOf, s0 = PI.signalIdentity, verdicts = [];
        PI.treeOf = () => [];   // the tree of a stand-in wrapper: none (the real identity signal is the point)
        PI.signalIdentity = (id, sig, o) => { const r = s0(id, sig, o); if (id && Number(id.pid) === kid.pid) verdicts.push(r && r.ok ? 'ok' : String((r && r.why) || 'refused')); return r; };
        try { jm._killTree(job, { pid: WRAPPER, starttime: 1 }, { group: true }); if (typeof jm.markWalksSettled === 'function') await jm.markWalksSettled(); } finally { PI.treeOf = t0; PI.signalIdentity = s0; }
        try { jm.shutdown(); } catch { }
        return verdicts;
      };
      const v = await lawLeg(realJM, 'law-reused');
      okP(!!real && JSON.stringify(v) === '["pid-recycled"]' && !exited() && PI.aliveIdentity(real) === true, 'r2228 (3): a walked row whose start time is not the live pid\'s is NEVER signalled — the real identity signal re-judges pid, start time and boot in the same call and answers «pid-recycled» (a pid reused while the walk ran)', { pid: kid.pid, verdicts: v });
      const reread = MC.load('src/jobs.js', anchored(JSRC, 'const rows = w.rows.map((r) => ({ pid: r.pid, starttime: r.starttime, bootId: boot, ...(r.ppid ? { ppid: r.ppid } : {}) }));', 'const rows = w.rows.map((r) => ({ pid: r.pid, starttime: PI.starttimeOf(r.pid), bootId: boot, ...(r.ppid ? { ppid: r.ppid } : {}) }));   /* MUTANT: the start time read again on the hub */', 'red-starttime-reread'), 'red-starttime-reread');
      const vx = await lawLeg(reread, 'law-reused-red');
      for (let k = 0; k < 100 && !exited(); k++) await sleep(20);   // the SIGKILL it sent lands when the child exits (a wait on its exit; the guard only ends a wait that never comes)
      okP(JSON.stringify(vx) === '["ok"]' && exited(), 'RED: the start time read again on the hub (not the walked row\'s) — the reused pid is SIGNALLED (the real signal answers ok; the child ends)', { verdicts: vx, exitSignal: kid.signalCode });
    } finally { try { kid.kill('SIGKILL'); } catch { } }
  }

  // a kept service run — what the service clear walks for: its pid.json on this boot, one recorded pid, its scope none
  const KEPT = 4194311;
  const keptSvc = (Mod, tag, { alive = () => false, live = new Set(), killEnds = true, termEnds = false, deps = {} } = {}) => {
    const { jm, job, logs } = engine(Mod, tag, deps);
    const run = job.runs[0], ctl = jm._ctlDir(job, run.startedAt); fs.mkdirSync(ctl, { recursive: true });
    fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid: WRAPPER, starttime: 1, bootId: PI.bootIdOf(), startedAt: run.startedAt }));
    Object.assign(job, { kind: 'service', name: job.id, state: 'down', desiredUp: true, cmd: { argv: ['true'] }, owner: { conversation: { backend: 'claude', id: 'conv-mw-own' }, sessionId: 's-own', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] }, access: { view: 'session', control: 'session' } });
    Object.assign(run, { endedAt: run.startedAt + 1000, cause: 'ok', left: { n: 1, kept: true, pids: [[KEPT, 9]], boot: PI.bootIdOf() } });
    jm.jobs.set(job.id, job); jm._runScope = () => null; jm._graceMs = () => 60;
    const keep2 = {}; for (const k of ['aliveIdentity', 'signalIdentity', 'keptOut', 'pgidOf', 'treeOf']) keep2[k] = PI[k];
    // 主开发 r8777: the hard end now awaits the end it sent — a made-up SIGKILL ends its process, as a real one does (else the clear waits
    // its bound and says it «not stopped»)
    const stub = () => { const killed = new Set(); PI.aliveIdentity = (id) => (id && !killed.has(id.pid) && (id.pid === KEPT ? alive() : live.has(id.pid))); PI.signalIdentity = (id, sig) => { sent.push(`${id.pid}:${sig}`); if ((sig === 'SIGKILL' && killEnds) || (sig === 'SIGTERM' && termEnds)) killed.add(id.pid); return { ok: true }; }; PI.keptOut = () => []; PI.pgidOf = () => 0; PI.treeOf = () => []; };
    return { jm, job, run, logs, stub, unstub: () => Object.assign(PI, keep2) };
  };
  const ENDED = { started: true, timedOut: true, code: null, signal: 'SIGKILL', stdout: '', stderr: '' };

  console.log('§6 an ENDED walk in the service clear: it proves nothing — the next start refused in the ended walk\'s own words');
  {
    const clearEnded = async (Mod, tag) => {
      const s = keptSvc(Mod, tag); answer = ENDED; runs.length = 0; sent.length = 0; s.stub();
      let goes = null; try { goes = await s.jm._clearBefore(s.job, s.run, 'manual'); } finally { s.unstub(); }
      const l = s.run.left, reply = s.jm._cutOf(s.run) ? s.jm._doorWords(s.job, s.run, s.jm._cutOf(s.run)) : '';
      try { s.jm.shutdown(); } catch { }
      return { goes, cut: l.cut || null, gone: !!l.gone, reply, said: s.jm.events.filter((e) => e.jobId === s.job.id).map((e) => e.what).join(' | '), asks: runs.map((r) => (r.args[r.args.length - 1] === '--first-only' ? 'first-only' : 'walk')) };
    };
    const BOTH = `${MW.endedWords('deadline')}; a second read of its record's own was ended at its bound too`;   // 主开发 r8607 (4): the second read, ended too — said by name
    const c = await clearEnded(realJM, 'clear-ended');
    okP(c.goes === false && !c.gone && !!c.cut && c.cut.why === BOTH && c.reply.startsWith(`cannot prove the previous run is gone (${BOTH}) — not restarted`) && c.said.includes(c.reply) && c.asks.join() === 'walk,first-only', 'r2228 (3): the clear\'s kept walk ENDED at its bound proves nothing — the start refused, stamped and said in the ended walk\'s own words; the next press\'s reply is those words', c);
    const cutX = MC.load('src/jobs.js', anchored(JSRC, "        if (found.ended) seen = { scanned: 0, total: 0, ...(seen || {}), cut: true, ended: found.ended };   // B-d8f4 (9): an ended walk proves nothing — said as a cut\n        if (found.endedFirst) seen = { ...seen, cut: true, ended: found.endedFirst, again: found.ended || 'read' };   // r8607 (4): the first read ended; what the second answered\n", '        /* MUTANT: an ended walk read as «nothing left» (both reads) */\n', 'red-clear-ended-cut'), 'red-clear-ended-cut');
    const cx = await clearEnded(cutX, 'clear-ended-red');
    okP(cx.goes === true && cx.gone && !cx.cut, 'RED: the ended check cut — an ended walk reads as «nothing left»: `gone`, and the start goes', cx);
    // r2228 (1): the FIRST walk finishes, something lives through the grace, the LATE walk is ended: its own words, never «could not check 0 of N»
    const lateEnded = async (Mod, tag) => {
      let k = 0; const s = keptSvc(Mod, tag, { alive: () => true }); answer = () => Promise.resolve(++k === 1 ? rowsLine([]) : ENDED); runs.length = 0; sent.length = 0; s.stub();
      try { await s.jm._clearKept(s.job, s.run); } finally { s.unstub(); }
      try { s.jm.shutdown(); } catch { }
      return { walks: k, why: (s.run.left.cut && s.run.left.cut.why) || '', sent: [...sent] };
    };
    const le = await lateEnded(realJM, 'late-ended');
    okP(le.walks === 3 && le.why === `${BOTH}; 1 found and stopped` && !/could not check 0 of/.test(le.why) && le.sent.includes(`${KEPT}:SIGKILL`), 'r2228 (1): a LATE walk ended at its bound (the first one finished; something outlived the grace) is stamped in its OWN words — never «could not check 0 of N»', le);
    // 主开发 r8777: the same late walk, its hard end unable to end KEPT (a SIGKILL that does not end it; the bound 0.1 s here) — the
    // cut's words carry what still stands; RED: the cut's words without it
    const lateDeaf = async (Mod, tag) => {
      let k = 0; const s = keptSvc(Mod, tag, { alive: () => true, killEnds: false, deps: { reapConfirmMs: 100 } }); answer = () => Promise.resolve(++k === 1 ? rowsLine([]) : ENDED); runs.length = 0; sent.length = 0; s.stub();
      try { await s.jm._clearKept(s.job, s.run); } finally { s.unstub(); }
      try { s.jm.shutdown(); } catch { }
      return { why: (s.run.left.cut && s.run.left.cut.why) || '', cleared: !!s.run.left.cleared, sent: [...sent] };
    };
    const ld = await lateDeaf(realJM, 'late-deaf');
    okP(ld.why === `${BOTH}; not stopped: 1 still standing 0.1 s after its SIGKILL` && !ld.cleared && ld.sent.includes(`${KEPT}:SIGKILL`), 'r8777 / r8803: a cut clear whose hard end could not end what it met says so in the cut\'s own words, never counting it stopped — «not stopped: 1 still standing 0.1 s after its SIGKILL», no «found and stopped» for it — the record never cleared', ld);
    const noNs = MC.load('src/jobs.js', anchored(JSRC, "      if (held) l.cut.why = `${cutBase}${stoppedN ? `; ${stoppedN} found and stopped` : ''}; not stopped: ${heldParts}`;", '      /* MUTANT: the stamp as it was — what stands counted «found and stopped» */', 'red-cut-not-stopped-unsaid'), 'red-cut-not-stopped-unsaid');
    const ldx = await lateDeaf(noNs, 'late-deaf-red');
    okP(ldx.why === `${BOTH}; 1 found and stopped` && !ldx.cleared, 'RED: the cut\'s stamp as it was — KEPT met and standing, counted «1 found and stopped», nothing said of it standing', ldx);
    // r8803 (a): a LATE walk ENDED, its second read (the record's own) finds a fresh child whose parent has gone — told to end, it ends —
    // and the walk after it answers whole: the merge keeps the ended walk's words and «read again» as it keeps its cut, never «could not
    // check 0 of N». RED: the merge without the carry
    const LATE_CHILD = 4194315;
    const lateTwice = async (Mod, tag) => {
      let nw = 0; const s = keptSvc(Mod, tag, { alive: () => true, termEnds: true, live: new Set([LATE_CHILD]) }); s.jm._graceMs = () => 1000;
      answer = (args) => Promise.resolve(args[args.length - 1] === '--first-only' ? rowsLine([[LATE_CHILD, 13, KEPT]]) : ++nw === 2 ? ENDED : rowsLine([])); runs.length = 0; sent.length = 0; s.stub();
      try { await s.jm._clearKept(s.job, s.run); } finally { s.unstub(); }
      try { s.jm.shutdown(); } catch { }
      return { why: (s.run.left.cut && s.run.left.cut.why) || '', sent: [...sent], asks: runs.map((r) => (r.args[r.args.length - 1] === '--first-only' ? 'first-only' : 'walk')) };
    };
    const lt = await lateTwice(realJM, 'late-twice');
    okP(lt.why === `${MW.endedWords('deadline')}; its record's own processes read again; 2 found and stopped` && lt.sent.includes(`${LATE_CHILD}:SIGTERM`) && lt.asks.join() === 'walk,walk,first-only,walk', 'r8803 (a): a late walk ENDED, its second read finding a fresh child, the walk after it answering whole — the stamp keeps the ended walk\'s own words and «read again», never «could not check 0 of 3»', lt);
    const noCarry = MC.load('src/jobs.js', anchored(JSRC, ", ...(seen && seen.ended ? { ended: seen.ended, ...(seen.again ? { again: seen.again } : {}) } : {}) }; // round 7", ' }; // round 7', 'red-merge-drops-ended'), 'red-merge-drops-ended');
    const ltx = await lateTwice(noCarry, 'late-twice-red');
    okP(/^could not check 0 of 3 processes/.test(ltx.why), 'RED (the merge without the carry): the whole answer after the ended walk drops its words — «could not check 0 of 3 processes»', ltx);
    const oldWords = MC.load('src/jobs.js', anchored(JSRC, "const cutBase = seen.ended ? endedSaid(seen) : `could not check", "const cutBase = false ? '' : `could not check", 'red-late-words'), 'red-late-words');
    const lx = await lateEnded(oldWords, 'late-ended-red');
    okP(/^could not check 0 of 3 processes/.test(lx.why), 'RED: the late walk\'s ended words cut — «could not check 0 of 3 processes»: zero unchecked, yet refused', lx);
    // 主开发 r8607 (4), THE HOLE: the first walk is ENDED (no row at all) while the record's KEPT stands, and so does its CHILD, forked
    // after the record and in no row of it. The clear asks ONCE more, for the record's own candidates alone; it finds the child and
    // signals it by identity (SIGTERM, then the hard end at the deadline). That read is still a cut: stamped, the next start held.
    // RED (the ended walk left as today: no second read): the child is never signalled and outlives the Stop
    const CHILD = 4194313;
    const holeEnded = async (Mod, tag) => {
      const s = keptSvc(Mod, tag, { alive: () => true, live: new Set([CHILD]) });
      answer = (args) => Promise.resolve(args[args.length - 1] === '--first-only' ? rowsLine([[KEPT, 9], [CHILD, 11]]) : ENDED); runs.length = 0; sent.length = 0; s.stub();
      try { await s.jm._clearKept(s.job, s.run); } finally { s.unstub(); }
      const why = (s.run.left.cut && s.run.left.cut.why) || '', held = !!s.jm._cutOf(s.run);
      try { s.jm.shutdown(); } catch { }
      return { why, held, sent: [...sent], asks: runs.map((r) => (r.args[r.args.length - 1] === '--first-only' ? 'first-only' : 'walk')) };
    };
    const h = await holeEnded(realJM, 'hole-ended');
    okP(h.sent.includes(`${CHILD}:SIGTERM`) && h.sent.includes(`${CHILD}:SIGKILL`) && h.held && h.why === `${MW.endedWords('deadline')}; its record's own processes read again; 2 found and stopped` && h.asks[0] === 'walk' && h.asks[1] === 'first-only', 'r8607 (4) THE CELL — group road · born after the record (a child of a recorded process) · its walk ENDED: the second read of the record\'s own finds it, SIGTERM then the hard end, by identity; stamped as a cut (the next start held), said «its record\'s own processes read again» — the release: never signalled', h);
    const noAgain = MC.load('src/jobs.js', anchored(JSRC, '        if (found.ended) { const again = await ask({ firstOnly: true }); again.endedFirst = found.ended; found = again; }\n', '', 'red-ended-left-as-today'), 'red-ended-left-as-today');
    const hx = await holeEnded(noAgain, 'hole-ended-red');
    okP(!hx.sent.some((x) => x.startsWith(`${CHILD}:`)) && hx.asks.every((a) => a === 'walk'), 'RED (the ended walk left as today: no second read): the child forked after the record is never signalled and outlives the Stop', hx);
  }

  console.log('§7 the refusal told to its presser: only a presser that can still VIEW the job');
  {
    const tellTo = (Mod, tag) => {
      const s = keptSvc(Mod, tag); s.run.left.cut = { at: Date.now(), why: 'could not check 100 of 3100 processes for what it left running' };
      const to = []; s.jm._deliverTo = (cid) => { to.push(cid); };
      const viewer = { conversationId: 'conv-mw-own', sessionId: 's-own', sessionCreatedAt: 1, groups: new Set() }, stranger = { conversationId: 'conv-mw-other', sessionId: 's-other', sessionCreatedAt: 1, groups: new Set() };
      const n = s.jm._tellNotStarted(s.job, s.run, [viewer, stranger]);
      try { s.jm.shutdown(); } catch { }
      return { n, to };
    };
    const tv = tellTo(realJM, 'tell-view');
    okP(tv.n === 1 && JSON.stringify(tv.to) === '["conv-mw-own"]', 'r2228 (3): the refusal reaches the presser that can still VIEW the job — a presser that cannot is never told (its name is the job\'s)', tv);
    const noView = MC.load('src/jobs.js', anchored(JSRC, "if (!cid || told.has(cid) || !M.canView(job, c)) continue;   // the presser must still VIEW the job\n", "if (!cid || told.has(cid)) continue;   /* MUTANT: no view check */\n", 'red-tell-no-view'), 'red-tell-no-view');
    const tx = tellTo(noView, 'tell-view-red');
    okP(tx.n === 2 && tx.to.includes('conv-mw-other'), 'CONTROL (the view check cut, in a copy): the presser that cannot view the job IS told — RED', tx);
  }
  console.log('§8 THE UNREAD MEMBER (主开发 r2215): a living process whose environment AND command line read empty is inside its exec — UNREAD, read once more, counted');
  {
    const PISRC = fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8');
    const root2 = path.join(T, 'proc2'); fs.mkdirSync(path.join(root2, 'sys/kernel/random'), { recursive: true }); fs.writeFileSync(path.join(root2, 'sys/kernel/random/boot_id'), 'placed-boot\n');
    const MARK = 'VIBESPACE_JOB_RUN=jb-9a1cun:1700000000000';
    const put2 = (pid, { state = 'S', flags = 0, start = 2000, env = '', cmd = '' }) => { const d = path.join(root2, String(pid)); fs.mkdirSync(d, { recursive: true }); const f = [state, '1', String(pid), ...Array(16).fill('0'), String(start), '0', '0']; f[6] = String(flags); fs.writeFileSync(path.join(d, 'stat'), `${pid} (x) ${f.join(' ')}`); fs.writeFileSync(path.join(d, 'environ'), env); fs.writeFileSync(path.join(d, 'cmdline'), cmd); };
    put2(7201, {});                                                               // inside its exec: environ AND cmdline empty ⇒ unread
    put2(7202, { cmd: 'sleep\0' + '30\0' });                                      // started with no environment: carries no mark
    put2(7203, { flags: 0x00200000 });                                            // a kernel thread: carries none
    put2(7204, { env: ['PATH=/usr/bin', MARK].join('\0'), cmd: 'sleep\0' });     // a member
    put2(7205, { state: 'D', env: MARK, cmd: 'x\0' });                            // uninterruptible sleep: never read ⇒ unread
    const pids = (rows) => rows.map((r) => Number(r.pid)).sort((a, b) => a - b);
    const m = PI.membersOf({ mark: MARK, since: 1000 }, { procRoot: root2 });
    okP(JSON.stringify(pids(m)) === '[7204]' && m.scan.unreadable === 2 && m.scan.scanned === 5, 'the empty environ AND command line (inside its exec) is UNREAD and counted, as the stuck one is; an empty environ WITH a command line and a kernel thread carry no mark — never «unread»', { rows: pids(m), scan: m.scan });
    const oldRule = MC.load('src/proc-identity.js', anchored(PISRC, "return cmd.text.length ? { env: [] } : endingOf(root, pid, rest) || { unread: 'exec' };", "return { env: [] };   /* MUTANT: the release's «not carrying» */", 'red-empty-not-carrying'), 'red-empty-not-carrying');
    const mx = oldRule.membersOf({ mark: MARK, since: 1000 }, { procRoot: root2 });
    okP(mx.scan.unreadable === 1, 'RED: the release\'s rule — the empty environ read as «not carrying», UNCOUNTED (only the stuck one counted)', { scan: mx.scan });
    // THE WRAPPER's TWIN: the job wrapper's escapee scan — its OWN text, over the same placed table — answers what membersOf answers
    const WT = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
    const cutOut = (s, a, b) => { const i = s.indexOf(a), j = i < 0 ? -1 : s.indexOf(b, i); return i >= 0 && j > i ? s.slice(i, j) : null; };
    const escText = cutOut(WT, 'function escapedOf() {', '\nasync function drainGroup() {'), envText = cutOut(WT, 'function envOf(root, pid, rest) {', '\n// ── SHIPPED TWIN (B-c134) END ──');
    const pfs = { readdirSync: (p, ...a) => fs.readdirSync(String(p).replace(/^\/proc/, root2), ...a), readFileSync: (p, ...a) => fs.readFileSync(String(p).replace(/^\/proc/, root2), ...a) };
    const statOfP = (pid) => { try { const s = pfs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return s.slice(s.lastIndexOf(')') + 2).split(' '); } catch { return null; } };
    const wrapScan = (envSrc, { esc = escText, keptT = () => null } = {}) => new Function('fs', 'statOf', 'envOf', 'keptTest', 'keptAncestors', 'MARK', 'MARK_RUN', 'stamp', 'statRow', `return ${esc}`)(pfs, statOfP, new Function('fs', `return ${envSrc}`)(pfs), keptT, () => new Set(), MARK, '', { starttime: 1000 }, statOfP)();   // eslint-disable-line no-new-func   (r9010: the scan's stat read keeps its row's command — statRow)
    if (!escText || !envText) ok(false, 'ANCHOR (data/bin/job-wrapper.js): escapedOf / envOf not found — the parity leg reads nothing');
    else {
      const w = wrapScan(envText);
      okP(JSON.stringify(w.map((x) => x[0]).sort((a, b) => a - b)) === JSON.stringify(pids(m)) && (w.unread || 0) === m.scan.unreadable, 'THE WRAPPER\'s TWIN: the job wrapper\'s escapee scan, ITS OWN TEXT over the same placed table, answers what membersOf answers — the same members, the same unread (one rule: the shipped twin, pinned byte for byte by test-stop-tree §3b)', { wrapper: w.map((x) => x[0]), unread: w.unread || 0 });
      const wx = wrapScan(envText.replace("return cmd.text.length ? { env: [] } : endingOf(root, pid, rest) || { unread: 'exec' };", 'return { env: [] };'));
      okP((wx.unread || 0) !== m.scan.unreadable, 'RED: a wrapper rule that drifted (the empty environ «not carrying») answers another count than membersOf — the parity leg sees it', { unread: wx.unread || 0, membersOf: m.scan.unreadable });
    }
    // THE SECOND READ decides: one read inside its exec at the first look, carrying the mark at the second (at the walk's end, inside its bound)
    put2(7206, {});
    const at6 = `${root2}/7206/environ`, rf = fs.readFileSync; let k6 = 0;
    const twice = (Mod) => { k6 = 0; fs.readFileSync = function (p, ...a) { if (p === at6) { k6++; return k6 === 1 ? '' : ['PATH=/usr/bin', MARK].join('\0'); } return rf.call(fs, p, ...a); }; try { return Mod.membersOf({ mark: MARK, since: 1000 }, { procRoot: root2 }); } finally { fs.readFileSync = rf; } };
    const m2 = twice(PI);
    okP(JSON.stringify(pids(m2)) === '[7204,7206]' && k6 === 2 && m2.scan.unreadable === 2, 'THE SECOND READ decides: read inside its exec at the first look, it carries the mark at the walk\'s end — a MEMBER (its start time read again), never counted unread; no third read', { rows: pids(m2), reads: k6, scan: m2.scan });
    const noSecond = MC.load('src/proc-identity.js', anchored(PISRC, '  for (const e of again) { if (Date.now() - t1 > maxMs) { if (endingSeen.has(e)) ending++; else unread(e); } else check(e, true); }\n', '  /* MUTANT: no second read */\n', 'red-no-second-read'), 'red-no-second-read');
    const m2x = twice(noSecond);
    okP(!pids(m2x).includes(7206) && k6 === 1, 'RED: no second read — the member read inside its exec is missed (and the unread go uncounted)', { rows: pids(m2x), reads: k6, scan: m2x.scan });
    // round whnhv7lcb (b): a pid REUSED between the two reads — the second stat shows a new start time; the row carries IT (the start time
    // comes from the same read as the mark), never the first read's
    put2(7207, {});
    const at7s = `${root2}/7207/stat`, at7e = `${root2}/7207/environ`; let k7s = 0, k7e = 0;
    const reused = (Mod) => { k7s = 0; k7e = 0; fs.readFileSync = function (p, ...a) { if (p === at7s) { k7s++; const f = ['S', '1', '7207', ...Array(16).fill('0'), k7s === 1 ? '2000' : '2500', '0', '0']; return `7207 (x) ${f.join(' ')}`; } if (p === at7e) { k7e++; return k7e === 1 ? '' : ['PATH=/usr/bin', MARK].join('\0'); } return rf.call(fs, p, ...a); }; try { return Mod.membersOf({ mark: MARK, since: 1000 }, { procRoot: root2 }); } finally { fs.readFileSync = rf; } };
    const mr = reused(PI), row7 = mr.find((r) => Number(r.pid) === 7207);
    okP(!!row7 && row7.starttime === 2500 && k7s === 2, 'round whnhv7lcb (b): a pid REUSED between the two reads (a new start time at the second) — the row carries the SECOND read\'s start time, the one its mark was read with; the signal\'s identity check then judges the process that is there', { row: row7, stats: k7s });
    const firstSt = MC.load('src/proc-identity.js', anchored(anchored(anchored(PISRC, '  const again = [];', '  const again = [], firstSt = new Map();', 'red-first-start-1'), 'else again.push(e); }', 'else { again.push(e); firstSt.set(e, Number(r[19])); } }', 'red-first-start-2'), '    if (hit) out.push({ pid: e, starttime: Number(r[19]), bootId, ppid: Number(r[1]) });', '    if (hit) out.push({ pid: e, starttime: firstSt.has(e) ? firstSt.get(e) : Number(r[19]), bootId, ppid: Number(r[1]) });   /* MUTANT: the first read\'s start time */', 'red-first-start-3'), 'red-first-start');
    const mrx = reused(firstSt), row7x = mrx.find((r) => Number(r.pid) === 7207);
    okP(!!row7x && row7x.starttime === 2000, 'RED: the first read\'s start time handed back — a row naming another process than the one whose mark was read', { row: row7x });
    if (escText && envText) {
      // round whnhv7lcb (c): the WRAPPER's second read FINDS a member (7206: inside its exec at the first look, carrying the mark at the second)
      const wTwice = (esc) => { k6 = 0; fs.readFileSync = function (p, ...a) { if (p === at6) { k6++; return k6 === 1 ? '' : ['PATH=/usr/bin', MARK].join('\0'); } return rf.call(fs, p, ...a); }; try { return wrapScan(envText, { esc }); } finally { fs.readFileSync = rf; } };
      const wf = wTwice(escText);
      okP(wf.some((x) => x[0] === 7206) && k6 === 2, 'round whnhv7lcb (c): the wrapper\'s second read FINDS the member read inside its exec at the first look — the same answer as membersOf\'s', { found: wf.map((x) => x[0]), reads: k6 });
      const pushCut = escText.replace('anc2.has(Number(e))) continue; look(e, r, true); }', 'anc2.has(Number(e))) continue; }');
      const wfx = pushCut !== escText ? wTwice(pushCut) : null;
      okP(!!wfx && !wfx.some((x) => x[0] === 7206), 'RED: the wrapper\'s second read cut — the member read inside its exec is missed', { found: wfx && wfx.map((x) => x[0]) });
      // round whnhv7lcb (a): a HUB caught inside its exec — its command line read empty at the first pass (its hub test said «not kept»),
      // a hub's at the second: the second pass's FRESH test keeps it — the stop never signals it
      put2(7208, {});
      const a8c = `${root2}/7208/cmdline`, a8e = `${root2}/7208/environ`; let k8c = 0, k8e = 0;
      const keptT = () => { const memo = new Map(); return (pid) => { if (!memo.has(Number(pid))) { let c = ''; try { c = pfs.readFileSync(`/proc/${pid}/cmdline`, 'latin1'); } catch { } memo.set(Number(pid), /server\.js/.test(c)); } return memo.get(Number(pid)); }; };
      const hubMid = (esc) => { k8c = 0; k8e = 0; fs.readFileSync = function (p, ...a) { if (p === a8c) { k8c++; return k8c <= 2 ? '' : 'node\0server.js\0'; } if (p === a8e) { k8e++; return k8e === 1 ? '' : ['PATH=/usr/bin', MARK].join('\0'); } return rf.call(fs, p, ...a); }; try { return wrapScan(envText, { esc, keptT }); } finally { fs.readFileSync = rf; } };
      const wh = hubMid(escText);
      okP(!wh.some((x) => x[0] === 7208), 'round whnhv7lcb (a): a hub inside its exec at the first pass is KEPT at the second by a fresh test (its group, its ancestors and the hub test asked again on the fresh stat) — never on the stop\'s list', { found: wh.map((x) => x[0]), cmdlineReads: k8c });
      const OLD_AGAIN = "  for (const e of again) { if (Date.now() - t0 > 250) { out.unread = (out.unread || 0) + 1; continue; } const r = statOf(e); if (r && r[0] !== 'Z' && Number(r[19]) >= stamp.starttime) look(e, r, true); }";   // stale-pins: kept — the red writes the round's loop back into a copy of the scan
      const NEW_AGAIN = escText.slice(escText.indexOf('  for (const e of again) {'), escText.indexOf('\n', escText.indexOf('  for (const e of again) {')));
      const oldLoop = NEW_AGAIN ? escText.replace(NEW_AGAIN, OLD_AGAIN) : escText;
      const whx = oldLoop !== escText ? hubMid(oldLoop) : null;
      okP(!!whx && whx.some((x) => x[0] === 7208), 'RED: the round\'s second read (no skips asked again) — the hub caught inside its exec is put on the stop\'s list', { found: whx && whx.map((x) => x[0]) });
    }
    // r4302 (主开发): A PROCESS THE KERNEL SAYS IS ENDING IS NEVER «could not be read», AND NEVER DROPPED SILENTLY. PLACED rows (the walk's
    // own reader, and the wrapper's twin, over a stand-in /proc): one of OURS EXITING (PF_EXITING: environ and command line empty — what the
    // kernel shows of a process in its end); one of ours HELD with a SIGTERM pending (stopped: it ends once it runs) whose environ cannot be
    // read; one of ours in uninterruptible sleep, nothing pending (it truly cannot be read); one of ours held with a SIGTERM it CATCHES (not
    // ending); ANOTHER user's exiting process (never ours to say); a member (a living read, unchanged)
    {
      const me = process.getuid(), root3 = path.join(T, 'proc3'); fs.mkdirSync(path.join(root3, 'sys/kernel/random'), { recursive: true }); fs.writeFileSync(path.join(root3, 'sys/kernel/random/boot_id'), 'placed-boot\n');
      const Z16 = '0000000000000000';
      const put3 = (pid, { state = 'S', flags = 0, env = '', cmd = '', uid = me, pnd = Z16, shd = Z16, blk = Z16, cgt = Z16, envDir = false } = {}) => {
        const d = path.join(root3, String(pid)); fs.mkdirSync(d, { recursive: true });
        const f = [state, '1', String(pid), ...Array(16).fill('0'), '2000', '0', '0']; f[6] = String(flags);
        fs.writeFileSync(path.join(d, 'stat'), `${pid} (x) ${f.join(' ')}`);
        fs.writeFileSync(path.join(d, 'status'), `Name:\tx\nUid:\t${uid}\t${uid}\t${uid}\t${uid}\nSigPnd:\t${pnd}\nShdPnd:\t${shd}\nSigBlk:\t${blk}\nSigIgn:\t${Z16}\nSigCgt:\t${cgt}\n`);
        if (envDir) fs.mkdirSync(path.join(d, 'environ')); else fs.writeFileSync(path.join(d, 'environ'), env);
        fs.writeFileSync(path.join(d, 'cmdline'), cmd);
      };
      put3(7301, { state: 'R', flags: 0x4 });                                                  // ours, EXITING
      put3(7302, { state: 'T', envDir: true, pnd: '0000000000004000' });                     // ours, held, a SIGTERM pending, environ unreadable
      put3(7303, { state: 'D' });                                                            // ours, uninterruptible, nothing pending: truly unread
      put3(7304, { state: 'R', flags: 0x4, uid: me + 1 });                                   // ANOTHER user's, exiting
      put3(7305, { env: ['PATH=/usr/bin', MARK].join('\0'), cmd: 'sleep\0' });              // a member
      put3(7306, { state: 'T', envDir: true, pnd: '0000000000004000', cgt: '0000000000004000' });   // ours, a SIGTERM pending that it CATCHES
      // r4324 (the round's shoulds): every rung of endingOf placed — a SIGTERM pending to a RUNNING one (ending); SIGKILL in ShdPnd only
      // (ending); a SIGTERM pending that it BLOCKS (not ending). 7302 above (STOPPED, a SIGTERM pending) is HELD, not ending: unread
      put3(7307, { state: 'S', envDir: true, pnd: '0000000000004000' });                     // ours, a SIGTERM pending, not stopped: ending
      put3(7308, { state: 'S', envDir: true, shd: '0000000000000100' });                     // ours, SIGKILL pending in ShdPnd only: ending
      put3(7309, { state: 'S', envDir: true, pnd: '0000000000004000', blk: '0000000000004000' });   // ours, a SIGTERM pending that it BLOCKS
      const scan3 = (Mod) => { const m = Mod.membersOf({ mark: MARK, since: 1000 }, { procRoot: root3 }); return { rows: pids(m), ...m.scan }; };
      const e3 = scan3(PI);
      okP(JSON.stringify(e3.rows) === '[7305]' && e3.ending === 3 && e3.unreadable === 5 && e3.others === 1, 'r4302 / r4324: the walk\'s own reader — EXITING (7301), a SIGTERM pending to a running one (7307) and SIGKILL in ShdPnd (7308) are «still ending» (3), never «could not be read»; a STOPPED one holding its SIGTERM (7302: held, not ending), the truly unread (D), the one that CATCHES and the one that BLOCKS its SIGTERM still count unread; another user\'s exiting process is never ours (others); the member is read as always', e3);
      const noEnding = MC.load('src/proc-identity.js', anchored(PISRC, 'function endingOf(root, pid, rest) {\n', 'function endingOf() { return null; }   /* MUTANT: the release — no ending verdict */\nfunction endingOfCut(root, pid, rest) {\n', 'red-no-ending'), 'red-no-ending');
      const e3x = scan3(noEnding);
      okP(!e3x.ending && e3x.unreadable === 8 && e3x.unreadable - e3x.others === 7, 'RED: the release\'s rule (no ending verdict, in a copy) — the three ENDING processes of ours are counted «could not be read» (7 of ours where 4 truly are)', e3x);
      const noHold = MC.load('src/proc-identity.js', anchored(PISRC, "  if (rest && (rest[0] === 'T' || rest[0] === 't')) return null;\n", '  /* MUTANT: a stopped process\'s SIGTERM read as ending */\n', 'red-stopped-ending'), 'red-stopped-ending');
      const e3h = scan3(noHold);
      okP(e3h.ending === 4 && e3h.unreadable === 4, 'RED: no rung skipped while STOPPED (in a copy) — the stopped process holding its SIGTERM (7302) is called «still ending (the kernel is ending it)» though nothing ends it until it is let go', e3h);
      // r4324 (the round's should): PAST THE BOUND — the second look out of time still counts what read ENDING as ending, never unread
      const all3 = [7301, 7302, 7303, 7304, 7305, 7306, 7307, 7308, 7309];
      const late3 = (Mod) => { const m = Mod.membersOf({ mark: MARK, since: 1000, first: all3, maxMs: -1 }, { procRoot: root3 }); return { rows: pids(m), ...m.scan }; };
      const eL = late3(PI);
      okP(JSON.stringify(eL.rows) === '[7305]' && eL.ending === 3 && eL.unreadable === 5 && eL.others === 1, 'r4324: the second look PAST its bound (placed: a bound of -1 ms, every row read first as a candidate) — what read ENDING is counted ending, never unread', eL);
      const lateCut = MC.load('src/proc-identity.js', anchored(PISRC, '  for (const e of again) { if (Date.now() - t1 > maxMs) { if (endingSeen.has(e)) ending++; else unread(e); } else check(e, true); }\n', '  for (const e of again) { if (Date.now() - t1 > maxMs) unread(e); else check(e, true); }   /* MUTANT: past the bound, all unread */\n', 'red-late-ending'), 'red-late-ending');
      const eLx = late3(lateCut);
      okP(!eLx.ending && eLx.unreadable === 8, 'RED: past the bound read back as unread (in a copy) — the ending ones become «could not be read»', eLx);
      if (escText && envText) {
        const pfs3 = { readdirSync: (q, ...a) => fs.readdirSync(String(q).replace(/^\/proc/, root3), ...a), readFileSync: (q, ...a) => fs.readFileSync(String(q).replace(/^\/proc/, root3), ...a) };
        const statOf3 = (pid) => { try { const s = pfs3.readFileSync(`/proc/${pid}/stat`, 'utf8'); return s.slice(s.lastIndexOf(')') + 2).split(' '); } catch { return null; } };
        const wrap3 = (envSrc, esc = escText) => { const w = new Function('fs', 'statOf', 'envOf', 'keptTest', 'keptAncestors', 'MARK', 'MARK_RUN', 'stamp', 'statRow', `return ${esc}`)(pfs3, statOf3, new Function('fs', `return ${envSrc}`)(pfs3), () => null, () => new Set(), MARK, '', { starttime: 1000 }, statOf3)(); return { found: w.map((x) => x[0]).sort((a, b) => a - b), ending: w.ending || 0, unread: w.unread || 0 }; };   // eslint-disable-line no-new-func
        const w3 = wrap3(envText);
        okP(JSON.stringify(w3.found) === '[7305]' && w3.ending === e3.ending && w3.unread === e3.unreadable, 'r4302: THE WRAPPER\'s TWIN, its own text over the same rows — the same members, «still ending» 2 and unread 3, as membersOf (the scan\'s words say the ending ones by their own sentence)', w3);
        const w3x = wrap3(envText, escText.replace(/\n    if \(v\.ending\) \{[^\n]*/, ''));
        okP(w3x.ending === 0 && w3x.unread === e3.unreadable, 'RED: the wrapper\'s scan without its ending count (in a copy) — the two ending processes are DROPPED SILENTLY (neither ending nor unread)', w3x);
        // r4324: the wrapper's second look PAST its bound (placed in a copy: that loop's bound reads as passed) — ending stays ending
        const LATE_W = 'if (Date.now() - t0 > 250) { if (endingSeen.has(e)) out.ending = (out.ending || 0) + 1; else out.unread = (out.unread || 0) + 1; continue; }';
        const wLate = escText.includes(LATE_W) ? wrap3(envText, escText.replace(LATE_W, LATE_W.replace('Date.now() - t0 > 250', 'true'))) : null;
        const wLateX = escText.includes(LATE_W) ? wrap3(envText, escText.replace(LATE_W, 'if (true) { out.unread = (out.unread || 0) + 1; continue; }')) : null;
        okP(!!wLate && wLate.ending === 3 && wLate.unread === 5, 'r4324: the wrapper\'s second look past its bound (placed) — what read ENDING is counted ending, never unread', wLate || 'the anchor is gone');
        okP(!!wLateX && wLateX.ending === 0 && wLateX.unread === 8, 'RED: past the bound read back as unread (in a copy) — the ending ones become «could not read»', wLateX || 'the anchor is gone');
      }
    }
  }

  console.log('§9 a still-unread member is SAID by the forced end too, in the clear\'s words');
  {
    const UNR = { started: true, code: 0, signal: null, stdout: JSON.stringify({ rows: [], scan: { scanned: 9, total: 9, unreadable: 2, others: 1, cut: false } }) + '\n', stderr: '' };
    const u = await forced(realJM, 'unread-said', UNR);
    okP(/its mark could not be read in 1 process of ours \(in uninterruptible sleep, inside an exec, or not dumpable\): what carries its mark there may be left/.test(u.said) && !/of other users/.test(u.said), 'the forced end says what its walk could not read of OURS, by its true causes (round whnhv7lcb (d)/(e): never «not dumpable» alone, never another user\'s refusals)', { said: u.said });
    const OTH = { started: true, code: 0, signal: null, stdout: JSON.stringify({ rows: [], scan: { scanned: 9, total: 9, unreadable: 2, others: 2, cut: false } }) + '\n', stderr: '' };
    const uo = await forced(realJM, 'unread-others', OTH);
    okP(!/could not be read|unreadable|of other users/.test(uo.said), 'round whnhv7lcb (e): unread rows that are all OTHER users\' (refused reads) — the forced end says nothing of them (on a shared machine every forced end would say it)', { said: uo.said });
    const mute = MC.load('src/jobs.js', anchored(JSRC, '      + (ww.unread ? ', '      + (false && ww.unread ? ', 'red-unread-unsaid'), 'red-unread-unsaid');
    const ux = await forced(mute, 'unread-said-red', UNR);
    okP(!/could not be read/.test(ux.said), 'RED: the words cut — the forced end silent about what it could not read (the release\'s)', { said: ux.said });
    // r4302: the forced end says an ENDING process by its true word, with its count — never «could not be read», never silently
    const ENDG = { started: true, code: 0, signal: null, stdout: JSON.stringify({ rows: [], scan: { scanned: 9, total: 9, unreadable: 0, others: 0, ending: 2, cut: false } }) + '\n', stderr: '' };
    const en = await forced(realJM, 'ending-said', ENDG);
    const MIX = { started: true, code: 0, signal: null, stdout: JSON.stringify({ rows: [], scan: { scanned: 9, total: 9, unreadable: 2, others: 1, ending: 1, cut: false } }) + '\n', stderr: '' };
    const em = await forced(realJM, 'ending-mixed', MIX);
    okP(/its forced end — 2 processes of ours still ending at its last look \(the kernel is ending them\)/.test(en.said) && !/could not be read/.test(en.said) && /could not be read in 1 process of ours/.test(em.said) && /1 process of ours still ending at its last look \(the kernel is ending it\)/.test(em.said), 'r4302: the forced end says the processes its walk met ENDING as «still ending» with their count — never «could not be read»; one truly unread beside them is still said', { ending: en.said, mixed: em.said });
    const endMute = MC.load('src/jobs.js', anchored(JSRC, "      + (ww.stillEnding ? ", "      + (false && ww.stillEnding ? ", 'red-ending-unsaid'), 'red-ending-unsaid');
    const enx = await forced(endMute, 'ending-said-red', ENDG);
    okP(!/still ending|could not be read/.test(enx.said), 'RED: the ending words cut (in a copy) — the forced end silent about the processes still ending', { said: enx.said });
    // r4324 (THE ROUND'S MUST): the service CLEAR before a next start reads the same walk — a walk of ONE ending process is said there, with
    // its count (the base said it «unreadable: 1 of ours»; 79adb4e7b's clear dropped it). The REAL clear (_clearBefore) over a kept run
    const scanLine = (sc) => ({ started: true, code: 0, signal: null, stdout: JSON.stringify({ rows: [], scan: { scanned: 9, total: 9, cut: false, ...sc } }) + '\n', stderr: '' });
    const clearSaid = async (Mod, tag, sc) => {
      const s = keptSvc(Mod, tag); answer = scanLine(sc); runs.length = 0; sent.length = 0; s.stub();
      try { await s.jm._clearBefore(s.job, s.run, 'manual'); } finally { s.unstub(); }
      const said = [...s.logs, ...s.jm.events.filter((e) => e.jobId === s.job.id).map((e) => e.what)].join(' | ');
      try { s.jm.shutdown(); } catch { }
      return { said, gone: !!s.run.left.gone };
    };
    const ce = await clearSaid(realJM, 'clear-ending', { unreadable: 0, others: 0, ending: 1 });
    const cm = await clearSaid(realJM, 'clear-mixed', { unreadable: 3, others: 1, ending: 2 });
    okP(/\(its mark searched in 9 processes; 1 process of ours still ending at its last look \(the kernel is ending it\)\)/.test(ce.said) && /unreadable: 1 of other users, 2 processes of ours \(in uninterruptible sleep, inside an exec, or not dumpable\); 2 processes of ours still ending at its last look \(the kernel is ending them\)/.test(cm.said), 'r4324: the service CLEAR says what its walk met ENDING, with its count (one ending: said; beside the unread of ours and the others\' — all three from the ONE builder)', { ending: ce.said, mixed: cm.said });
    const clearCut = MC.load('src/jobs.js', anchored(JSRC, "${ww.stillEnding ? `; ${ww.stillEnding}` : ''})` : '';", "${''})` : '';   /* MUTANT: the clear's ending clause cut */", 'red-clear-ending'), 'red-clear-ending');
    const cex = await clearSaid(clearCut, 'clear-ending-red', { unreadable: 0, others: 0, ending: 1 });
    okP(!/still ending/.test(cex.said), 'RED: the clear\'s ending clause cut (in a copy) — the ending process dropped from its words (79adb4e7b\'s clear)', { said: cex.said });
    // r4324 (the stop's doubt, brought under the builder — the lane's reading: the person stops a run not proven gone and is told «it may
    // start again»; what its walk could not read, and what it met still ending, are what may still hold the run's port or files)
    const doubtSaid = async (Mod, tag, sc) => {
      const { jm, job, logs } = engine(Mod, tag); answer = scanLine(sc); runs.length = 0; stubPI();
      try { jm._runScope = () => null; jm._graceMs = () => 0; await jm._stopDoubt(job, job.runs[0]); } finally { restorePI(); }
      try { jm.shutdown(); } catch { }
      return { said: logs.join(' | ') };
    };
    const dd = await doubtSaid(realJM, 'doubt-counts', { unreadable: 2, others: 1, ending: 1 });
    okP(/stopped by its owner — the previous run was not proven gone: .*; its mark could not be read in 1 process of ours \(in uninterruptible sleep, inside an exec, or not dumpable\); 1 process of ours still ending at its last look \(the kernel is ending it\); it may start again/.test(dd.said), 'r4324: the DOUBT\'s stop says what its walk could not read of ours and what it met still ending (the base said neither)', dd);
    const doubtCut = MC.load('src/jobs.js', anchored(JSRC, "${ww.unread ? `; its mark could not be read in ${ww.unread}` : ''}${ww.stillEnding ? `; ${ww.stillEnding}` : ''}${marked.ended ?", "${marked.ended ?", 'red-doubt-counts'), 'red-doubt-counts');
    const ddx = await doubtSaid(doubtCut, 'doubt-counts-red', { unreadable: 2, others: 1, ending: 1 });
    okP(!/could not be read|still ending/.test(ddx.said), 'RED: the doubt\'s clauses cut (in a copy) — the base\'s silence', ddx);
  }

  console.log('§10 ONE builder of the walk\'s words (主开发 r4324): every road that says the walk\'s counts says them through proc-identity\'s walkWords — a fourth road cannot be missed by reading');
  {
    const WTS = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
    const PHRASES = ['(in uninterruptible sleep', 'still ending', 'of other users'];
    const outsideTwin = (s) => { const a = s.indexOf('// ── SHIPPED TWIN (B-c134) BEGIN'), b = s.indexOf('// ── SHIPPED TWIN (B-c134) END ──'); return a >= 0 && b > a ? s.slice(0, a) + s.slice(b) : s; };
    // what is no walk's count (named): the job-logs sweep's kept-unreadable set
    const EXEMPT = ['keep.unreadable'];
    const census = (js, wt) => {
      const heads = [...js.matchAll(/\n {2}(?:async )?([_A-Za-z]\w*)\([^\n]*\) \{/g)].map((m) => ({ at: m.index, name: m[1] }));   // a method's header (a one-line method too)
      const roads = [...js.matchAll(/this\._walkMarked\(/g)].map((m) => { const h = heads.filter((x) => x.at < m.index).pop(), next = heads.find((x) => x.at > m.index); const body = js.slice(h ? h.at : 0, next ? next.at : js.length); return { road: h ? h.name : '?', builder: body.includes('PI.walkWords('), shapesOnly: /this\._walkMarked\(\{ shapesOnly: true,/.test(body) }; });   // B-6eab: a shapes-only ask walks no mark — it has no walk's words to say (by its own call, never a name)
      const phrasesJS = PHRASES.filter((ph) => js.includes(ph)), out = outsideTwin(wt), phrasesW = PHRASES.filter((ph) => out.includes(ph));
      const countReads = js.split('\n').map((l, i) => ({ l, i: i + 1 })).filter(({ l }) => [...l.matchAll(/(\w+)\??\.(unreadable|ending|others)\b/g)].some((m) => m[1] !== 'ww') && !EXEMPT.some((x) => l.includes(x))).map(({ l, i }) => `${i}: ${l.trim().slice(0, 100)}`);   // a read off the builder's answer (`ww.`) is the builder's
      const wrapperRaw = out.split('\n').filter((l) => /sayOwn\(/.test(l) && /\bo\.(unread|ending)\b/.test(l)).map((l) => l.trim().slice(0, 100));
      const wrapperBuilder = /walkWords\(\{ unreadable: o && o\.unread, ending: o && o\.ending \}\)/.test(out);
      return { roads, phrasesJS, phrasesW, countReads, wrapperRaw, wrapperBuilder, pass: roads.length >= 3 && roads.every((r) => r.road !== '?' && (r.builder || r.shapesOnly)) && !phrasesJS.length && !phrasesW.length && !countReads.length && !wrapperRaw.length && wrapperBuilder };
    };
    const real = census(JSRC, WTS);
    okP(real.pass, `r4324 THE CENSUS: the engine's ${real.roads.length} walking roads (${real.roads.map((r) => r.road).join(', ')}) each build the walk's words through PI.walkWords; no road of the engine or the wrapper says them itself or reads the walk's counts (the exemptions named: the job-logs sweep's kept-unreadable set, no walk; a shapes-only ask, B-6eab, no mark walked); the wrapper's scan says them through its twin's walkWords`, real);
    // RED 1: the clear's words built by hand again (79adb4e7b's two lines)
    const HAND = "    const others = (seen && seen.others) || 0, ours = seen ? Math.max(0, (seen.unreadable || 0) - others) : 0;\n    const scanned = others || ours ? ` (its mark searched in ${seen.scanned} processes; unreadable: ${[others ? `${others} of other users` : '', ours ? `${ours} of ours (in uninterruptible sleep, inside an exec, or not dumpable)` : ''].filter(Boolean).join(', ')})` : '';\n";
    const BUILT = JSRC.slice(JSRC.indexOf('    const ww = PI.walkWords(seen);'), JSRC.indexOf('\n', JSRC.indexOf('    const scanned = ww.othersUnread')) + 1);
    const r1 = census(BUILT && JSRC.includes(BUILT) ? JSRC.replace(BUILT, HAND) : JSRC, WTS);
    okP(!r1.pass && r1.phrasesJS.length > 0 && r1.countReads.length > 0, 'RED: the clear\'s words built by hand again (in a copy) — the census names the phrases and the count reads', { phrases: r1.phrasesJS, reads: r1.countReads });
    // RED 2: a FOURTH road — a method that walks and says a count without the builder
    const r2 = census(JSRC.replace('\n  markWalksSettled() {', "\n  async _fourthRoad(job) {\n    const m = await this._walkMarked({ mark: `VIBESPACE_JOB_ID=${job.id}` });\n    return m.scan && m.scan.unreadable;\n  }\n  markWalksSettled() {"), WTS);   // the fourth road, a method as the engine writes them: its header, its body, its close
    okP(!r2.pass && r2.roads.some((r) => r.road === '_fourthRoad' && !r.builder), 'RED: a FOURTH walking road (in a copy) that reads the counts without the builder — named by the census', { roads: r2.roads, reads: r2.countReads });
    // RED 3: the wrapper's scan saying its unread by hand (the base's line)
    const WHAND = '    if (o && o.unread && !saidUnread) { saidUnread = true; sayOwn(`[job-wrapper] stop: its scan for what left its group could not read ${o.unread} process${o.unread === 1 ? \'\' : \'es\'} twice (in uninterruptible sleep, or inside an exec) — what they carry is unknown: they may be left running\\n`); }\n';
    const WB = WTS.slice(WTS.indexOf('    const ww = walkWords({ unreadable: o && o.unread'), WTS.indexOf('\n', WTS.indexOf('    if (ww.unread && !saidUnread)')) + 1);
    const r3 = census(JSRC, WB && WTS.includes(WB) ? WTS.replace(WB, WHAND) : WTS);
    okP(!r3.pass && r3.wrapperRaw.length > 0 && !r3.wrapperBuilder, 'RED: the wrapper\'s scan saying its count by hand (in a copy) — named by the census', { raw: r3.wrapperRaw });
    // the builder's own words (the wrapper's twin text = proc-identity's, byte for byte — test-stop-tree pins it)
    const w1 = PI.walkWords({ unreadable: 3, others: 1, ending: 1 }), w2 = PI.walkWords({ unreadable: 2, ending: 0 });
    okP(w1.unread === '2 processes of ours (in uninterruptible sleep, inside an exec, or not dumpable)' && w1.othersUnread === '1 of other users' && w1.stillEnding === '1 process of ours still ending at its last look (the kernel is ending it)' && w2.unread === '2 processes (in uninterruptible sleep, inside an exec, or not dumpable)' && !w2.stillEnding, 'r4324: the ONE builder — the unread of ours, the others\', the ending, each with its count; where no owner was read (the wrapper\'s scan) the unread is never called «of ours»', { w1, w2 });
  }
  console.log('§11 B-6eab\'s follow (主开发 r11626): what the clear and the doubt\'s stop could not judge (its shape not read) is never signalled blind and is SAID — the clear stamps a cut, the doubt\'s stop says it');
  {
    const noShapes = (args) => Promise.resolve(args.includes('--shapes-only') ? { started: true, code: 0, signal: null, stdout: JSON.stringify({ rows: [], scan: null, shapes: [] }) + '\n', stderr: '' } : rowsLine([[STR, 5, 0]]));
    const shapeless = (jm) => { delete jm._hubTest; jm._hubAncestors = () => new Set(); };   // the engine's own hub test: the shapes it judges by
    const realStarts = (pids) => { const st0 = PI.starttimeOf, kb0 = PI.keptByChain; PI.starttimeOf = (p) => (pids[Number(p)] != null ? pids[Number(p)] : st0(p)); PI.keptByChain = (p, k, o = {}) => !!(o.isRoot && o.isRoot(Number(p))); return () => { PI.starttimeOf = st0; PI.keptByChain = kb0; }; };   // a hub by its shape is a root (the engine asks its shape root)
    // THE CLEAR: its kept process KEPT alive, its shape never read (the asks answer none) — not signalled, and the record is NOT cleared: a cut
    // stamped with its words. RED: a copy that counts none it could not judge (the record cleared over it)
    const clearUnshaped = async (Mod, tag) => {
      const s = keptSvc(Mod, tag, { alive: () => true, deps: { killActMs: 300 } }); shapeless(s.jm);
      answer = noShapes; runs.length = 0; sent.length = 0; s.stub(); const undo = realStarts({ [KEPT]: 9 });
      try { await s.jm._clearBefore(s.job, s.run, 'manual'); } finally { s.unstub(); undo(); }
      const out = { cut: (s.run.left && s.run.left.cut && s.run.left.cut.why) || '', signalled: sent.some((x) => String(x).startsWith(`${KEPT}:`)) };
      try { s.jm.shutdown(); } catch { }
      return out;
    };
    const NOUNSHAPED = MC.load('src/jobs.js', anchored(JSRC, "return (pids || []).map(Number).filter((p) => h(p) && !su(p)); };", "return []; };   /* RED: none counted it could not judge */", 'red-clear-unshaped'), 'red-clear-unshaped');
    const cu = await clearUnshaped(realJM, 'clear-unshaped'), cux = await clearUnshaped(NOUNSHAPED, 'clear-unshaped-red');
    okP(!cu.signalled && /^1 process it left could not be judged \(its shape could not be read: never signalled blind\)/.test(cu.cut), `THE CLEAR's CUT: a kept process whose shape could not be read is never signalled, and the record is not cleared over it — stamped «${cu.cut}»`, cu);
    okP(!/could not be judged/.test(cux.cut), 'RED (none counted it could not judge, in a copy): the record cleared over a process that may still run (the law above bites)', cux);
    // THE DOUBT's STOP: what carries the job's mark, its shape never read — not signalled, said «not stopped … shape could not be read». RED:
    // a copy without those words
    const doubtUnshaped = async (Mod, tag) => {
      const { jm, job, logs } = engine(Mod, tag, { killActMs: 300 }); shapeless(jm);
      answer = noShapes; runs.length = 0; sent.length = 0; stubPI(); const undo = realStarts({ [STR]: 5 });
      try { jm._runScope = () => null; jm._graceMs = () => 0; await jm._stopDoubt(job, job.runs[0]); } finally { restorePI(); undo(); }
      try { jm.shutdown(); } catch { }
      return { said: logs.join(' | '), signalled: sent.includes(STR) };
    };
    const DOUBTCUT = MC.load('src/jobs.js', anchored(JSRC, "${unshaped ? `; ${unshaped} not stopped: ${unshaped === 1 ? 'its' : 'their'} shape could not be read (never signalled blind) — left running` : ''}", '', 'red-doubt-unshaped'), 'red-doubt-unshaped');
    const du = await doubtUnshaped(realJM, 'doubt-unshaped'), dux = await doubtUnshaped(DOUBTCUT, 'doubt-unshaped-red');
    okP(!du.signalled && /; 1 not stopped: its shape could not be read \(never signalled blind\) — left running/.test(du.said), 'THE DOUBT\'s STOP: a process carrying the job\'s mark whose shape could not be read is never signalled — said «1 not stopped: its shape could not be read … left running»', du);
    okP(!dux.signalled && !/shape could not be read/.test(dux.said), 'RED (the words cut, in a copy): the doubt\'s stop silent about what it left running (the law above bites)', dux);
  }
  console.log('§12 B-6eab\'s follow (主开发 r11626), the kill road\'s laws over a STUBBED machine and a STAND-IN /proc — M1 every shape asked in parts within the bound; K1 «not read» is never «not a hub»; K2 a kept «not a hub» lives one act\'s bound; K3 the group read again before its signal, the scope before its kill; K4 what the mark walk could not judge reaches the row and the reply, a reused number is gone; K5 the child\'s answer is not all or nothing; K6 the act\'s own run, a press joins the act');
  {
    const fakeStat = (state, ppid, start) => { const r = new Array(20).fill('0'); r[0] = state; r[1] = String(ppid); r[19] = String(start); return r; };
    const until = async (fn, ms = 5000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(20); } return !!(await fn()); };
    const { inProcessWalker } = await import('./lib/mark-walk-in-process.mjs');
    const { spawnSync } = require('node:child_process');
    const MW = require(path.join(ROOT, 'src/server/marked-walk.js')), JS7 = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8'), REAL7 = realJM;
    const WR7 = 4194304 + 9700, T7 = 1700000000000;
    const firstsOf = (a) => { const i = a.findIndex((x) => /marked-walk-child\.js$/.test(String(x))); return String(a[i + 4] || '').split(',').filter(Boolean).map(Number); };
    const markOf = (a) => { const i = a.findIndex((x) => /marked-walk-child\.js$/.test(String(x))); return String(a[i + 1] || ''); };
    // THE ACT over a STUBBED machine (as §13's hard step): `members` [pid, ppid, pgid] under the wrapper WR7 (mutable — a member born
    // during the ask), `marked` [pid, ppid, start] the run's mark walk finds; each shape through the walk's in-process stand-in (its stat
    // lines fake: state, parent, start). Every signal a note: the wrapper's as `group:<bool>`, a member's by its offset from WR7
    const actScene = async (Mod, tag, { members, shapes = {}, marked = [], deps = {}, starts = {}, states = {}, onAsk = null, onMark = null, then = null, pre = null, cuts = null } = {}) => {
      const dd = path.join(T, `b6eab-f-${tag}`); fs.mkdirSync(dd, { recursive: true });
      const logs = [], sent = [], asks = [], marks = [], dones = [];
      const jm = new Mod.JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], ...deps });
      jm._hubAncestors = () => new Set(); jm._runLogLine = (f, l) => logs.push(l); jm._runLogFile = () => null; jm._runScope = () => null; jm._verifyAlive = () => true; jm._runWrapper = () => WR7;
      const run = { startedAt: T7 }, job = { id: `jb-b6eabf-${tag}`, kind: 'task', runs: [run] };
      const keep = {}; for (const k of ['treeOf', 'membersOf', 'signalIdentity', 'keptOut', 'pgidOf', 'hubShapedIn', 'keptByChain', 'statRest', 'starttimeOf']) keep[k] = PI[k];
      const ctx = { rows: members.slice(), job, run, jm, starts, dones };
      const up = () => new Map([...ctx.rows.map(([p, pp]) => [p, pp]), ...marked.map(([p, pp]) => [p, pp || 1])]);
      let treeN = 0; PI.treeOf = () => Object.assign(ctx.rows.map(([pid, ppid, pgid, comm]) => ({ pid, starttime: 5, bootId: 'b', comm: comm || 'sleep', pgid, ppid })), { cut: !!(cuts && cuts[treeN++]), pruned: 0 });   // r11921 (R3): `cuts` — a listing cut at its bound, by call
      PI.membersOf = () => Object.assign(marked.map(([pid, , start]) => ({ pid, starttime: start || 5, bootId: 'b' })), { scan: { scanned: marked.length, total: marked.length, cut: false } });
      PI.statRest = (p) => { const u = up(); return u.has(Number(p)) ? fakeStat(states[p] || 'S', u.get(Number(p)), starts[p] || 5) : null; };
      PI.starttimeOf = (p) => (up().has(Number(p)) ? (starts[p] || 5) : null);
      PI.signalIdentity = (id, sig, o = {}) => { sent.push(Number(id.pid) === WR7 ? `group:${!!o.group}` : Number(id.pid) - WR7); return { ok: true }; };
      PI.keptOut = () => []; PI.pgidOf = (p) => { const m = ctx.rows.find(([q]) => q === Number(p)); return m ? m[2] : 0; };
      PI.hubShapedIn = (p) => !!shapes[p];
      PI.keptByChain = (p, k, o = {}) => { const u = up(); for (let q = Number(p), hop = 0; q > 1 && hop < 8; q = u.get(q) || 0, hop++) { if (o.stop && o.stop.has(q)) return false; if (o.isRoot && o.isRoot(q)) return true; } return false; };   // the chain by the fake parents, a hub by its shape a root
      MW.setRunImpl(inProcessWalker(PI));
      jm.d.shapeWalk = { runImpl: (c, a, o) => { asks.push(firstsOf(a).length); const go = () => inProcessWalker(PI)(c, a, o); const after = (r) => { if (ctx.afterAsk) { const f = ctx.afterAsk; ctx.afterAsk = null; f(); } return r; }; return (onAsk ? Promise.resolve(onAsk(ctx, asks.length)).then(go) : go()).then(after); } };
      jm.d.markWalk = { runImpl: (c, a, o) => { marks.push(markOf(a)); const go = () => inProcessWalker(PI)(c, a, o); return onMark ? Promise.resolve(onMark(ctx)).then(go).then((r) => { if (ctx.afterMark) ctx.afterMark(); return r; }) : go(); } };
      let reply = null;
      if (pre) pre(jm);
      try {
        jm._killAct(job, run, { pid: WR7, starttime: 1 }, false, (x, o = {}) => dones.push({ unjudged: (x && x.unjudged) || 0, leaderAlone: !!(x && x.leaderAlone), late: !!o.late, joined: !!o.joined }));
        ctx.act = job._killAct;
        if (then) await then(ctx);
        reply = {}; await new Promise((res) => jm.stopIntentAnswer(job, reply, res));
        await job._killAct.p; await jm.markWalksSettled();
      } finally { Object.assign(PI, keep); MW.setRunImpl(null); }
      try { jm.shutdown(); } catch { }
      return { sent, asks, marks, dones, reply, said: logs.join(' | '), forced: run.forced || '', act: job._killAct };
    };
    const copy7 = (from, to, why, tag) => MC.load('src/jobs.js', anchored(JS7, from, to, why), tag);

    // M1 (THE MUST): A JOB OF MORE THAN 256 PROCESSES — 300 plain members in its group, nothing kept: every one is asked (in parts of the
    // walk's FIRST_MAX: 256, then 44), all judged, the group's SIGKILL sent — none held, none said «could not be read». RED: the one ask cut
    // at 256 (this tip's) — the 44 past it never asked, held, the group's signal to the wrapper alone, a false reason said
    const wide = Array.from({ length: 300 }, (_, i) => [WR7 + 1 + i, WR7, WR7]);
    const CUT256 = copy7("    const want = [...new Set((pids || []).map(Number))].filter((p) => Number.isInteger(p) && p > 1 && p !== process.pid);\n", "    const want = [...new Set((pids || []).map(Number))].filter((p) => Number.isInteger(p) && p > 1 && p !== process.pid).slice(0, 256);   /* RED: one ask cut at 256 */\n", 'M1: the ask cut at 256', 'b6eabf-cut256');
    const m1 = await actScene(REAL7, 'wide', { members: wide }), m1r = await actScene(CUT256, 'wide-red', { members: wide });
    ok(m1.asks.join() === '256,44' && m1.sent.join() === 'group:true' && m1.dones.length >= 1 && m1.dones[0].unjudged === 0 && !/could not be read/.test(m1.said), `M1 A JOB OF MORE THAN 256 PROCESSES: every member asked (in parts: ${m1.asks.join(' + ')}), all judged — the group's SIGKILL sent, none held`, { asks: m1.asks, sent: m1.sent, dones: m1.dones });
    ok(m1r.asks.join() === '256' && m1r.sent.includes('group:false') && m1r.dones[0] && m1r.dones[0].unjudged === 44, 'RED (one ask cut at 256, in a copy): the 44 past it never asked, held — the group\'s signal to the wrapper alone (the law above bites)', { asks: m1r.asks, sent: m1r.sent.filter((x) => typeof x === 'string'), unjudged: m1r.dones[0] && m1r.dones[0].unjudged });

    // K3: A HUB STARTED INSIDE THE GROUP DURING THE ASK — the act's ask, at its seam, adds N (born in the group, a hub of this checkout by its
    // shape) before it answers. The stat lines read again before the group's signal find N not judged: the signal goes to the wrapper ALONE,
    // M (judged) killed by identity; N met by the run's mark walk (it carries the mark), judged a hub there and never signalled. RED: a copy
    // with no second read — the group's signal reaches N
    const M7 = WR7 + 1, N7 = WR7 + 2;
    const born = (ctx, k) => { if (k === 1) ctx.rows = [...ctx.rows, [N7, WR7, WR7]]; };
    const NOREREAD = copy7('    const bornInGroup = born.filter((m) => m.pgid === Number(stamp.pid)).length;\n', '    const bornInGroup = 0;   /* RED: no read before the group\'s signal */\n', 'K3: no second read', 'b6eabf-noreread');
    const k3 = await actScene(REAL7, 'born', { members: [[M7, WR7, WR7]], shapes: { [N7]: true }, marked: [[N7, WR7]], onAsk: born });
    const k3r = await actScene(NOREREAD, 'born-red', { members: [[M7, WR7, WR7]], shapes: { [N7]: true }, marked: [[N7, WR7]], onAsk: born });
    ok(k3.sent.includes('group:false') && k3.sent.includes(1) && !k3.sent.includes(2) && !k3.sent.includes('group:true'), 'K3 A HUB STARTED INSIDE THE GROUP DURING THE ASK is not killed: the stat lines read again before the group\'s signal find it not judged — the wrapper alone, the judged member by identity, the newcomer judged by the mark walk (a hub) and never signalled', { sent: k3.sent });
    ok(k3r.sent.includes('group:true'), 'RED (no read before the group\'s signal, in a copy): the group\'s SIGKILL goes over the hub born during the ask (the law above bites)', { sent: k3r.sent });

    // r11636: A MEMBER JUDGED «NOT A HUB» THAT EXECs INTO ONE BEFORE ITS SIGNAL (its number and start kept): its shape read 0, then its program
    // changes (sh → node) — the same read before the signals shows the new name: not judged, held, the group's signal to the wrapper alone,
    // said. RED: a copy that never compares the name (the group's SIGKILL reaches the new hub)
    const execs = (ctx, k) => { if (k === 1) ctx.afterAsk = () => { ctx.rows = ctx.rows.map((r) => (r[0] === M7 ? [M7, WR7, WR7, 'node'] : r)); }; };
    const NOEXEC = copy7("    const execd = fresh.filter((m) => { const k = `${m.pid}:${m.starttime}`; return judgedK.has(k) && !held.has(m.pid) && commAt.get(k) !== m.comm; });\n", "    const execd = [];   /* RED: the program's name never compared */\n", 'r11636: no name compared', 'b6eabf-noexec');
    const ex = await actScene(REAL7, 'exec', { members: [[M7, WR7, WR7, 'sh']], onAsk: execs }), exr = await actScene(NOEXEC, 'exec-red', { members: [[M7, WR7, WR7, 'sh']], onAsk: execs });
    ok(ex.sent.includes('group:false') && !ex.sent.includes(1) && !ex.sent.includes('group:true') && ex.dones[0] && ex.dones[0].unjudged === 1 && /1 process not stopped: its program changed after it was judged \(never killed unjudged\)/.test(ex.said), 'r11636 A MEMBER JUDGED «NOT A HUB» THAT EXECs BEFORE ITS SIGNAL (its number and start kept): the new program\'s name in the read before the signals — not judged, held (never signalled), the group\'s signal to the wrapper alone, said', { sent: ex.sent, dones: ex.dones });
    ok(exr.sent.includes('group:true'), 'RED (the name never compared, in a copy): the group\'s SIGKILL reaches what became a hub after its shape was read (the law above bites)', { sent: exr.sent });

    // K4: WHAT THE MARK WALK COULD NOT JUDGE IS TOLD — X carries the run's mark outside the group, in D state (its shape «not read»): the run's
    // row and the forced stop's reply say it (kill.held), not the log alone; the act's words handed again once the walk answered. RED: a copy
    // whose walk keeps it in the log alone
    const X7 = WR7 + 5;
    const NOTOLD = copy7('    if (act) act.marked(unjudgedE);   // the follow\'s K4: what it could not judge reaches the run\'s row and the reply, not the log alone\n', '', 'K4: the log alone', 'b6eabf-notold');
    const k4 = await actScene(REAL7, 'mark-held', { members: [[M7, WR7, WR7]], marked: [[X7, 1]], states: { [X7]: 'D' } });
    const k4r = await actScene(NOTOLD, 'mark-held-red', { members: [[M7, WR7, WR7]], marked: [[X7, 1]], states: { [X7]: 'D' } });
    ok(!!(k4.reply && k4.reply.kill && k4.reply.kill.held === 1) && k4.dones.length >= 1 && k4.dones[k4.dones.length - 1].unjudged === 1 && !k4.sent.includes(5), 'K4 A MARKED PROCESS IT COULD NOT JUDGE (its shape not read) is never killed blind and is TOLD: the forced stop\'s reply (kill.held 1) and the run\'s words (the act\'s words handed again, «not stopped whole»), not the job\'s log alone', { reply: k4.reply, dones: k4.dones });
    ok(!(k4r.reply && k4r.reply.kill) && k4r.dones.length === 1, 'RED (the walk\'s unjudged kept in the log alone, in a copy): the reply holds nothing back and the run is told nothing (the law above bites)', { reply: k4r.reply, dones: k4r.dones });
    // …and once the run already ENDED (its wrapper gone before the walk answered): its own row is amended — never left «stopped by force»
    const k4e = await actScene(REAL7, 'mark-held-ended', { members: [[M7, WR7, WR7]], marked: [[X7, 1]], states: { [X7]: 'D' },
      onMark: (ctx) => new Promise((res) => { ctx.openMark = res; }), then: async (ctx) => { ctx.run.endedAt = Date.now(); ctx.run.forced = 'stopped by force: its owner forced its stop — its process group was killed'; await until(() => !!ctx.openMark, 3000); ctx.openMark(); } });
    ok(/^not stopped whole: its owner forced its stop — its process group was killed; 1 process it could not judge is left running/.test(k4e.forced), `K4 THE RUN ALREADY ENDED when the walk answered: its own row amended — «${k4e.forced}»`, { forced: k4e.forced });
    // a marked row whose number is now ANOTHER process (its start moved between the walk's read and the act's) is GONE — never «left running».
    // RED: a copy that judges it by the new start (unknown: held, «left running»)
    const Y7 = WR7 + 6, k4g = { [Y7]: 4 };
    const reused = { members: [[M7, WR7, WR7]], marked: [[Y7, 1, 4]], starts: k4g, onMark: () => { }, then: null };
    const REUSED = copy7(" && PI.starttimeOf(id.pid) === Number(id.starttime)) unjudgedE++; continue; }", ") unjudgedE++; continue; }   /* RED: a held row counted whatever its start */", 'K4: a reused number judged', 'b6eabf-reused');
    const reuseScene = (Mod, tag) => { const st = { [Y7]: 4 }; return actScene(Mod, tag, { ...reused, starts: st, onMark: (ctx) => { ctx.afterMark = () => { st[Y7] = 5; }; } }); };
    const k4u = await reuseScene(REAL7, 'reused'), k4ur = await reuseScene(REUSED, 'reused-red');
    ok(!k4u.sent.includes(6) && !(k4u.reply && k4u.reply.kill) && !/left running/.test(k4u.said), 'K4 A MARKED ROW WHOSE NUMBER IS NOW ANOTHER PROCESS is gone: not signalled, not counted «left running»', { sent: k4u.sent, reply: k4u.reply });
    ok(!!(k4ur.reply && k4ur.reply.kill && k4ur.reply.kill.held === 1) || /left running/.test(k4ur.said), 'RED (judged by its new start, in a copy): the stranger\'s unknown shape counted «left running» (the law above bites)', { reply: k4ur.reply });

    // K6 (a) THE ACT's OWN RUN: a remembered start makes a new run while the act's ask is out — the mark walk after the act still walks THE
    // ACT's run's mark. RED: a copy reading the job's last run after the await
    const newRun = (ctx, k) => { if (k === 1) ctx.job.runs.push({ startedAt: T7 + 999 }); };
    const LASTRUN = copy7('    const run0 = run || (job.runs && job.runs[job.runs.length - 1]);   // the follow\'s K6 (主开发 r11626): the act\'s OWN run, read before any await\n', '    const run0 = { get startedAt() { return job.runs[job.runs.length - 1].startedAt; } };   /* RED: the job\'s last run, read after the await */\n', 'K6: the last run re-read', 'b6eabf-lastrun');
    const k6a = await actScene(REAL7, 'own-run', { members: [[M7, WR7, WR7]], onAsk: newRun }), k6ar = await actScene(LASTRUN, 'own-run-red', { members: [[M7, WR7, WR7]], onAsk: newRun });
    ok(k6a.marks.join() === `VIBESPACE_JOB_RUN=jb-b6eabf-own-run:${T7}`, 'K6 THE ACT\'s OWN RUN: a new run made while the act\'s ask was out — the mark walk walks the act\'s run\'s mark', { marks: k6a.marks });
    ok(k6ar.marks.join() === `VIBESPACE_JOB_RUN=jb-b6eabf-own-run-red:${T7 + 999}`, 'RED (the job\'s last run read after the await, in a copy): the walk looks for the new run\'s mark (the law above bites)', { marks: k6ar.marks });
    // K6 (b) A PRESS WHILE AN ACT RUNS JOINS IT — answered when it is done, with its own words (`joined`). RED: this tip's line (the press dropped)
    const joinThen = async (ctx) => { ctx.jm._killAct(ctx.job, ctx.run, { pid: WR7, starttime: 1 }, false, (x, o = {}) => ctx.dones.push({ unjudged: (x && x.unjudged) || 0, late: !!o.late, joined: !!o.joined })); };
    const DROPS = copy7('    if (cur && cur.run === run && !cur.done) { if (onDone) cur.joined.push(onDone); return true; }\n', '    if (cur && cur.run === run && !cur.done) return true;   /* RED: a press while an act runs is dropped */\n', 'K6: the joined press dropped', 'b6eabf-drops');
    const k6b = await actScene(REAL7, 'join', { members: [[M7, WR7, WR7]], then: joinThen }), k6br = await actScene(DROPS, 'join-red', { members: [[M7, WR7, WR7]], then: joinThen });
    ok(k6b.dones.some((d) => d.joined) && k6b.dones.some((d) => !d.joined), 'K6 A PRESS WHILE AN ACT RUNS joins it: answered when the act is done, with its own words (its onDone, marked joined)', { dones: k6b.dones });
    ok(!k6br.dones.some((d) => d.joined), 'RED (this tip\'s line, in a copy): the second press\'s words never come (the law above bites)', { dones: k6br.dones });

    // «STILL BEING JUDGED»: the press's reply at the act's bound while the act is not done (its ask later than its bound, a stand-in) — the
    // words said, never a bare reply. RED: a copy without them
    const lateAsk = { killActMs: 300 };
    // r11921 (T1): the ask HELD on a handle, let go only after the press's answer — never a nap against the act's bound
    const slowScene = (Mod, tag) => actScene(Mod, tag, { members: [[M7, WR7, WR7]], deps: lateAsk, pre: (jm) => { const hold = {}; const keep = setInterval(() => { }, 50); jm._askShapes = () => new Promise((res) => { hold.res = (v) => { clearInterval(keep); res(v); }; }); const s0 = jm.stopIntentAnswer.bind(jm); jm.stopIntentAnswer = (j, r, cb, o) => s0(j, r, (...x) => { try { cb(...x); } finally { if (hold.res) hold.res(true); } }, o); } });   // an ask that overran the act's bound (a hub held past it): a stand-in
    const NOPEND = copy7("if (!act.done) r.kill = { pending: true, words: 'its kill is still being judged (the shapes of its processes are read off the hub\\'s loop) — it goes on' }; else if", 'if (false) r.kill = null; else if', 'the pending words', 'b6eabf-nopend');
    const sj = await slowScene(REAL7, 'pending'), sjr = await slowScene(NOPEND, 'pending-red');
    ok(!!(sj.reply && sj.reply.kill && sj.reply.kill.pending && /its kill is still being judged/.test(sj.reply.kill.words)), 'THE PRESS AT THE ACT\'s BOUND, the act not done: «its kill is still being judged … it goes on» (kill.pending)', { reply: sj.reply });
    ok(!(sjr.reply && sjr.reply.kill && sjr.reply.kill.pending && /its kill is still being judged/.test(sjr.reply.kill.words || '')), 'RED (the words cut, in a copy): the reply says nothing of a kill still being judged (the law above bites)', { reply: sjr.reply });

    // K2: A KEPT «NOT A HUB» LIVES ONE ACT's BOUND, kept BY NUMBER AND START — the same number with another start is unknown; past its life
    // it is asked again; the oldest go past SHAPES_KEPT. REDS: a copy keyed by number alone; a copy whose «not a hub» never ages
    const P7 = WR7 + 7;
    const keptScene = (Mod) => {
      const jm = new Mod.JobManager({ dataDir: path.join(T, 'b6eabf-k2'), broadcast() { }, notifyUser() { return { ok: true }; }, log: () => { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [], killActMs: 3000 });
      const keep = PI.starttimeOf; let st = 5;
      PI.starttimeOf = (p) => (Number(p) === P7 ? st : null);
      try {
        jm._keepShapes([{ pid: P7, start: 5, v: 0 }]);
        const ask = () => { const f = jm._hubShapeRoot({ unknownAs: true }); return { v: f(P7), unknown: f.unknown.has(P7) }; };
        const kept = ask(); st = 6; const other = ask(); st = 5;
        for (const e of jm._shapes.values()) if (e && typeof e === 'object') e.at -= 3001;   // every kept answer one act's bound older (a copy keyed by number alone too)
        const aged = ask();
        jm._keepShapes([{ pid: P7, start: 5, v: 0 }]); for (let i = 0; i < 4096; i++) jm._keepShapes([{ pid: WR7 + 100000 + i, start: 1, v: 1 }]); const evicted = ask();
        return { kept, other, aged, evicted };
      } finally { PI.starttimeOf = keep; try { jm.shutdown(); } catch { } }
    };
    const BYPID = MC.load('src/jobs.js', anchored(anchored(JS7, 'const k = `${x.pid}:${x.start}`; m.delete(k);', 'const k = `${x.pid}`; m.delete(k);', 'K2: kept by number alone'), "this._shapes.get(`${k}:${st}`)", 'this._shapes.get(`${k}`)', 'K2: read by number alone'), 'b6eabf-bypid');
    const AGELESS = copy7('const zero = !!s && s.v === 0 && (st == null || (now() - s.at <= this._shapeZeroLife() && (s.comm === undefined || PI.commOf(k) === s.comm)));', 'const zero = !!s && s.v === 0;   /* RED: «not a hub» never ages */', 'K2: ageless', 'b6eabf-ageless');
    const k2 = keptScene(REAL7), k2p = keptScene(BYPID), k2a = keptScene(AGELESS);
    ok(k2.kept.v === false && !k2.kept.unknown && k2.other.v === true && k2.other.unknown && k2.aged.v === true && k2.aged.unknown && k2.evicted.unknown, 'K2 A KEPT «NOT A HUB»: by number AND start (another start: unknown, held), for one act\'s bound (past it: asked again), the oldest gone past SHAPES_KEPT', k2);
    ok(!k2p.other.unknown, 'RED (kept by number alone, in a copy): a reused number judged by the older holder\'s shape (the law above bites)', k2p.other);
    ok(!k2a.aged.unknown, 'RED (a «not a hub» that never ages, in a copy): trusted past its act — an exec into a hub judged by the old answer (the law above bites)', k2a.aged);

    // K1 and the child's reads: over a STAND-IN /proc (the product's own reads of its files): a process in D state, one whose command line
    // reads EMPTY (inside its exec), one whose command line cannot be read — each answered -1 «not read», never 0; a zombie 0; a hub of this
    // checkout 1; a plain program 0. RED: a copy of proc-identity that answers «not a hub» there
    const PR = path.join(T, 'b6eabf-proc'), CO = path.resolve(ROOT);
    const fakeProc = (pid, { state = 'S', ppid = 1, exe = '/usr/bin/node', cmd = null, fifo = false, root = PR } = {}) => {   // `root`: a stand-in /proc of its own (主开发 r14908, K5)
      const d = path.join(root, String(pid)); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'stat'), `${pid} (x) ${fakeStat(state, ppid, 5).join(' ')}`);
      try { fs.symlinkSync(exe, path.join(d, 'exe')); } catch { }
      if (fifo) spawnSync('mkfifo', [path.join(d, 'cmdline')]); else if (cmd !== null) fs.writeFileSync(path.join(d, 'cmdline'), cmd);
    };
    fakeProc(102, { cmd: '' }); fakeProc(103, {}); fakeProc(104, { state: 'Z', cmd: '' }); fakeProc(105, { cmd: `node\0${CO}/server.js\0` }); fakeProc(106, { exe: '/bin/sleep', cmd: 'sleep\0' });
    const k1Of = (PImod) => MW.walkAnswer(['', '0', '0', '102,103,104,105,106', PR, '--shapes-only'], PImod).shapes.map((x) => x[2]).join();
    const PIRED = MC.load('src/proc-identity.js', anchored(anchored(fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8'), "  if (tri && !args.join('')) return -1;\n", '', 'K1: empty read as no hub'), "try { args = fs.readFileSync(`${root}/${p}/cmdline`, 'latin1').split('\\0'); } catch { return unread; }", "try { args = fs.readFileSync(`${root}/${p}/cmdline`, 'latin1').split('\\0'); } catch { return no; }", 'K1: a failed read as no hub'), 'b6eabf-k1-red');
    const k1 = k1Of(PI), k1r = k1Of(PIRED);
    ok(k1 === '-1,-1,0,1,0', `K1 NOT READ IS NEVER «NOT A HUB»: a command line read EMPTY (inside an exec) or not read at all answers -1; a zombie 0, a hub of this checkout 1, a plain program 0 (${k1})`, k1);
    ok(k1r === '0,0,0,1,0', `RED (a copy answering «not a hub» there): the exec window judged not a hub (${k1r}) (the law above bites)`, k1r);
    // a process in D STATE is answered -1 and NEVER read; past the walk's cap (SHAPES_MAX) -1. RED: a copy of the walk without the D check
    const dRead = (Mod) => { const reads = []; const stub = { statRest: (p) => fakeStat(Number(p) === 201 ? 'D' : 'S', 1, 5), hubShapedIn: (p) => { reads.push(Number(p)); return false; } }; const out = Mod.shapesOf(Array.from({ length: 514 }, (_, i) => 201 + i), stub); return { d: out[0][2], dRead: reads.includes(201), reads: reads.length, last: out[out.length - 1][2] }; };
    const NOD = MC.load('src/server/marked-walk.js', anchored(fs.readFileSync(path.join(ROOT, 'src/server/marked-walk.js'), 'utf8'), "else if (r[0] !== 'D' && reads < SHAPES_MAX)", 'else if (reads < SHAPES_MAX)', 'the D check'), 'b6eabf-nod');
    const dr = dRead(MW), drr = dRead(NOD);
    ok(dr.d === -1 && !dr.dRead && dr.reads === 512 && dr.last === -1, 'THE CHILD\'s READS: a process in D state answered -1 and never read; past SHAPES_MAX (512 reads) -1 «not read»', dr);
    ok(drr.dRead, 'RED (the D check gone, in a copy of the walk): the stuck process\'s command line read (the law above bites)', drr);

    // K5 THE CHILD's ANSWER IS NOT ALL OR NOTHING — the product's road (the starter and the walk's own child) over the stand-in /proc: P read,
    // then F, whose command line is a FIFO (its read blocks, as a hung mount's), then Q. Cut at its deadline, the answer keeps P's shape; Q's
    // is unknown. RED: a copy of the child that writes its one answer at the end (all lost at the cut)
    // 主开发 r14908 (K5): THE TWO WALKS SIDE BY SIDE WITH NOTHING SHARED — the red walk on a stand-in /proc of its own (the same three
    // processes; the walk reads only each pid's own files under its root) and each walk on a starter of its own; walkMarked keeps no
    // queue (its runImpl is the call's own): two waits of 1500 ms side by side, each keeping its deadline and its claim (was: 3.0 s)
    const PR5R = path.join(T, 'b6eabf-proc-k5r');
    for (const root of [PR, PR5R]) { fakeProc(111, { cmd: 'sh\0', root }); fakeProc(112, { fifo: true, root }); fakeProc(113, { cmd: 'sh\0', root }); }
    const CHILD = path.join(ROOT, 'src/server/marked-walk-child.js');
    const REDCHILD = MC.write('src/server/marked-walk-child.js', anchored(fs.readFileSync(CHILD, 'utf8'), ", { onShape: (x) => process.stdout.write(JSON.stringify({ shape: x }) + '\\n') })", ')', 'K5: one answer at the end'), 'b6eabf-k5-red');
    const CSK = require(path.join(ROOT, 'src/server/child-starter.js'));
    const ownStarter = (child) => { const S = CSK.createChildStarter({ log: { log() { }, warn() { }, error() { } } }); return { run: (c, a, o) => S.run(c, a.map((x) => (x === MW.WALKER ? child : x)), o), close: () => { try { S.closePipe(); } catch { } } }; };
    const g5 = ownStarter(CHILD), r5 = ownStarter(REDCHILD);
    let k5, k5r;
    try { [k5, k5r] = await Promise.all([MW.walkMarked({ shapesOnly: true, first: [111, 112, 113], procRoot: PR, deadlineMs: 1500, runImpl: g5.run }), MW.walkMarked({ shapesOnly: true, first: [111, 112, 113], procRoot: PR5R, deadlineMs: 1500, runImpl: r5.run })]); } finally { g5.close(); r5.close(); }
    const k5s = (k5.shapes || []).map(({ pid, start, v }) => ({ pid, start, v }));   // r11921 (S1): each shape carries its program's name too
    ok(k5.ended === 'deadline' && JSON.stringify(k5s) === JSON.stringify([{ pid: 111, start: 5, v: 0 }]) && typeof (k5.shapes[0] || {}).comm === 'string', 'K5 THE CHILD\'s ANSWER IS NOT ALL OR NOTHING: a read that blocks (its command line a FIFO) cut at the deadline — the shape read before it kept, the one after unknown', { ended: k5.ended, shapes: k5.shapes });
    ok(k5r.ended === 'deadline' && !k5r.shapes, 'RED (one answer at the end, in a copy of the child): every shape lost at the cut (the law above bites)', { ended: k5r.ended, shapes: k5r.shapes });
    // THE SCOPE RUNG, MEMBERS IT COULD NOT JUDGE (their shapes never read): the scope's kill is NOT written, nothing signalled blind; the reap's
    // pass REFUSED (asked again at its next), and dropped after its tries in words that say «stop what is left of the job one by one» — never
    // the systemctl kill. RED: a copy whose kill around the hub takes «not judged» as done
    const KF7 = path.join(T, 'b6eabf-scope'); fs.mkdirSync(KF7, { recursive: true });
    const P71 = WR7 + 11, P72 = WR7 + 12, upS = { [P71]: WR7, [P72]: WR7 };
    const scopeScene = async (Mod, tag) => {
      fs.writeFileSync(path.join(KF7, 'cgroup.kill'), '');
      const jm = new Mod.JobManager({ dataDir: path.join(T, `b6eabf-${tag}`), broadcast() { }, notifyUser() { return { ok: true }; }, log: () => { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [], hubCgroup: '/not/this/hub', reapReadMs: 2000, reapConfirmMs: 5, killActMs: 300, shapeWalk: { runImpl: () => new Promise(() => { }) } });
      const scope = { unit: `jobs-b6eabf-${tag}.scope`, dir: KF7, cg: '/fake/b6eabf' };
      const keep = {}; for (const k of ['statRest', 'keptByChain', 'identityOf', 'signalIdentity', 'starttimeOf']) keep[k] = PI[k];
      const sent = [];
      PI.statRest = (p) => (upS[p] ? fakeStat('S', upS[p], 5) : null); PI.starttimeOf = (p) => (upS[p] ? 5 : null);
      PI.keptByChain = (p, k, o = {}) => { for (let q = Number(p), hop = 0; q > 1 && hop < 8; q = upS[q] || 0, hop++) { if (o.stop && o.stop.has(q)) return false; if (o.isRoot && o.isRoot(q)) return true; } return false; };
      PI.identityOf = (p) => ({ pid: Number(p), starttime: 5, bootId: 'b' }); PI.signalIdentity = (id) => { sent.push(Number(id.pid) - WR7); return { ok: true }; };
      jm._scopeProcs = async () => [String(P71), String(P72)];
      jm._hubAncestors = () => new Set(); jm._runScope = () => scope; jm._runWrapper = () => WR7; jm._hubIsMain = () => false;
      jm._readExit = () => null; jm._hubMainOf = () => false; jm._wrapperUnproven = () => ''; jm._ctlJson = () => null; jm._reapSaid = () => true;
      const job = { id: `jb-b6eabf-${tag}`, kind: 'task', runs: [{ startedAt: T7 }] };
      let r = null, words = '';
      try { r = await jm._reapOnce(job, job.runs[0]); words = jm._reapDropWords(job.runs[0], scope, 12); } finally { Object.assign(PI, keep); }
      const written = fs.readFileSync(path.join(KF7, 'cgroup.kill'), 'utf8') === '1';
      try { jm.shutdown(); } catch { }
      return { r, written, sent, words, last: (job.runs[0]._reap && job.runs[0]._reap.last) || null };
    };
    const UNSH = JS7.split('\n').find((l) => l.startsWith('    if (unshaped) { out.unshapedLeft = unshaped;'));
    const NOREFUSE = copy7(`${UNSH}\n`, '', 'the scope rung: not judged taken as done', 'b6eabf-norefuse');
    const sc7 = await scopeScene(REAL7, 'scope-unshaped'), sc7r = await scopeScene(NOREFUSE, 'scope-unshaped-red');
    ok(sc7.r === false && !sc7.written && !sc7.sent.length && !!(sc7.last && sc7.last.unshaped === 2) && /not reaped: stop what is left of the job one by one/.test(sc7.words) && !/systemctl --user kill/.test(sc7.words), `THE SCOPE RUNG, MEMBERS IT COULD NOT JUDGE: no kill written, nothing signalled; the pass refused (asked again), dropped in words that never give the systemctl kill: «${sc7.words}»`, sc7);
    ok(sc7r.r !== false || !(sc7r.last && sc7r.last.unshaped), 'RED («not judged» taken as done, in a copy): the reap settles over processes it never judged (the law above bites)', { r: sc7r.r, last: sc7r.last });
    // 主开发 r11673 (B-2c5c R5 and law 4): THE DROP WORDS READ THE LAST TRY's OWN COUNTS — never the scope's kill while its pass KEPT a member
    // (a hub for sure, or one not judged); «holds a hub» only where one was judged a hub for sure (or this hub stands there); «could not judge»
    // where the kept were not judged alone; the systemctl advice only where it kept nothing. A scope scene: `reads` the listings in turn (the
    // reap's own, then each read after it; the last one stays), `shapes` 1 a hub of this checkout / 0 not, `dstate` read «not read» (D),
    // every signal a note (a member listed again after it survived). Each RED first reads its own scene formed (the pass's counts, the cause)
    const KF8 = path.join(T, 'b6eabf-drop'); fs.mkdirSync(KF8, { recursive: true });
    // 主开发 r14908 (M2): THE DRAIN AFTER THE PASS ENDS ON ITS FACT — the kill act still in flight settles, or it is HELD AGAIN: it asks a
    // shape after the held asks were answered, this scene holds that ask too, and nothing ever answers it (its resolver lives in `held`
    // alone); every ask the act makes is an await with no bound of its own (src/jobs.js at 1d1de9cff: 3261, 3497, 3576, 4121, 4397),
    // so a held act cannot settle, and no signal and no kill write can follow it (sent and written are read after the drain as ever).
    // The 3000 ms stays as the drain's bound; which end it took is returned (drained). Was: a race against a fixed 3000 ms that a held
    // act always ran out (d7 and d7r: 6.4 s of the suite, dbg-mw-phases at 6d92ec73c)
    const dropScene = async (Mod, tag, { reads, shapes = {}, dstate = [], thisHub = false, realSaid = false, hold = false, reapMs = 3000, kept = [] }) => {
      fs.writeFileSync(path.join(KF8, 'cgroup.kill'), '');
      const scope = { unit: `jobs-b6eabf-${tag}.scope`, dir: KF8, cg: '/fake/b6eabf-drop' };
      const jm = new Mod.JobManager({ dataDir: path.join(T, `b6eabf-${tag}`), broadcast() { }, notifyUser() { return { ok: true }; }, log: () => { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [], hubCgroup: thisHub ? scope.cg : '/not/this/hub', reapReadMs: reapMs, reapConfirmMs: 5, killActMs: 600 });
      const held = []; let heldAgain = null; if (hold) jm._askShapes = () => new Promise((res) => { held.push(res); if (heldAgain) heldAgain(); });   // r11921 (M2): its shape ask held past the reap's read bound
      if (kept.length) jm._keepShapes(kept);   // a shape kept by an earlier act (a hub for sure)
      const all = new Set(reads.flat()), up = (p) => (all.has(Number(p)) ? WR7 : 0);
      const keep = {}; for (const k of ['statRest', 'keptByChain', 'identityOf', 'signalIdentity', 'starttimeOf', 'hubShapedIn']) keep[k] = PI[k];
      const sent = [];
      PI.statRest = (p) => (up(p) ? fakeStat(dstate.includes(Number(p)) ? 'D' : 'S', up(p), 5) : null); PI.starttimeOf = (p) => (up(p) ? 5 : null);
      PI.hubShapedIn = (p) => !!shapes[Number(p)];
      PI.keptByChain = (p, k, o = {}) => { for (let q = Number(p), hop = 0; q > 1 && hop < 8; q = up(q), hop++) { if (o.stop && o.stop.has(q)) return false; if (o.isRoot && o.isRoot(q)) return true; } return false; };
      PI.identityOf = (p) => ({ pid: Number(p), starttime: 5, bootId: 'b' }); PI.signalIdentity = (id) => { sent.push(Number(id.pid) - WR7); return { ok: true }; };
      MW.setRunImpl(inProcessWalker(PI));
      const q = reads.slice(); jm._scopeProcs = async () => { const x = q.length > 1 ? q.shift() : q[0]; return x === null ? null : x.map(String); };   // null: a read that does not answer
      jm._hubAncestors = () => new Set(); jm._runScope = () => scope; jm._runWrapper = () => WR7; jm._hubIsMain = () => false;
      jm._readExit = () => null; jm._hubMainOf = () => false; jm._wrapperUnproven = () => ''; jm._ctlJson = () => null; if (!realSaid) jm._reapSaid = () => true;
      const outs = []; const ks = jm._killScope.bind(jm); jm._killScope = (sc, out, ...rest) => { outs.push(out); return ks(sc, out, ...rest); };
      const job = { id: `jb-b6eabf-${tag}`, kind: 'task', runs: [{ startedAt: T7 }] };
      let r = null, words = '';
      let lastWhy = null, drained = null;
      try { r = await jm._reapOnce(job, job.runs[0]); lastWhy = (job.runs[0]._reap && job.runs[0]._reap.last && job.runs[0]._reap.last.why) || null; words = r === false ? jm._reapDropWords(job.runs[0], scope, 12) : ''; for (const f of held.splice(0)) f(false); { const k = job.runs[0]._reap && job.runs[0]._reap.kill; if (k && k.p) { let tm = null; drained = await Promise.race([k.p.then(() => 'the act settled', () => 'the act settled'), new Promise((res) => { heldAgain = () => res('the act held again'); if (held.length) heldAgain(); }), new Promise((res) => { tm = setTimeout(() => res('its 3000 ms bound'), 3000); })]); clearTimeout(tm); } } } finally { Object.assign(PI, keep); MW.setRunImpl(null); }
      const o = outs[0] || {}, h = o.hub || {};
      try { jm.shutdown(); } catch { }
      return { r, words, lastWhy, drained, forced: job.runs[0].forced || '', sent: [...new Set(sent)], scene: { kept: h.kept || 0, unjudged: h.unshaped || 0, left: h.left || 0, born: o.born || 0, thisHub: !!thisHub, readNone: !!(h.unread && !o.hubReads), shaped: !!o.shaped }, written: fs.readFileSync(path.join(KF8, 'cgroup.kill'), 'utf8') === '1' };
    };
    const ADVISE = /systemctl --user kill/;
    // its red: the road at 36daf7fcb — the mark taken off for a member not judged or a newcomer, the words then on the last try's «unshaped» alone
    const PASS2 = (() => { const ls = JS7.split('\n'), i = ls.findIndex((l) => l.startsWith('    const pass = k.out && (hp || k.out.thisHub) ? {')); return ls.slice(i, i + 2).join('\n') + '\n'; })();   // the try's counts (two lines)
    const AT36 = MC.load('src/jobs.js', anchored(anchored(JS7, PASS2, '    const pass = null; if (k.out && k.out.hub && !k.out.unshaped && !k.out.born) run._reap.hub = true;   /* RED: the road at 36daf7fcb */\n', 'the try\'s counts'),
      JS7.split('\n').find((l) => l.startsWith('    const keptN = Number(last.kept) || 0,')) + '\n', '    const keptN = 0, unjudgedN = Number(last.unshaped) || 0, sureHub = !!(run._reap && run._reap.hub);   /* RED: the road at 36daf7fcb */\n', 'the drop words\' counts'), 'b6eabf-at36');
    const P81 = WR7 + 21, N81 = WR7 + 22, U81 = WR7 + 23, N82 = WR7 + 24;
    // (1) K3's OWN SCENE WITH A SURVIVOR: the first listing holds no hub; a hub of this checkout is born during the ask; the pass goes around
    // one by one, KEEPS the newcomer (judged a hub), and P survives every round — refused on its survivors
    const s1 = { reads: [[P81], [P81, N81]], shapes: { [N81]: true } };
    const d1 = await dropScene(REAL7, 'drop-born-hub', s1), d1r = await dropScene(AT36, 'drop-born-hub-red', s1);
    ok(d1.r === false && d1.scene.kept === 1 && d1.scene.unjudged === 0 && d1.scene.left === 1 && /its scope holds a VibeSpace hub of this checkout — stop what is left of the job one by one/.test(d1.words) && !ADVISE.test(d1.words) && !d1.sent.includes(22), `r11673 (1) A HUB BORN DURING THE ASK, KEPT, AND A SURVIVOR: the drop words say the scope holds a hub, never its kill — «${d1.words}»`, d1);
    ok(d1r.scene.kept === 1 && d1r.scene.born === 1 && d1r.scene.left === 1 && ADVISE.test(d1r.words), 'RED (36daf7fcb\'s road; its scene formed: the hub kept, a survivor): the scope\'s kill ADVISED over a kept hub (the law above bites)', { scene: d1r.scene, words: d1r.words });
    // (2) A MEMBER NOT JUDGED AND A SURVIVOR in the same last round (the code returns at its survivors first: no «unshaped» on the try)
    const s2 = { reads: [[P81, U81]], dstate: [U81] };
    const d2 = await dropScene(REAL7, 'drop-unjudged-surv', s2), d2r = await dropScene(AT36, 'drop-unjudged-surv-red', s2);
    ok(d2.r === false && d2.scene.kept === 1 && d2.scene.unjudged === 1 && d2.scene.left === 1 && /not reaped: stop what is left of the job one by one \(never systemctl kill its scope: a process it could not judge may be a VibeSpace hub\)/.test(d2.words) && !/holds/.test(d2.words) && !d2.sent.includes(23), `r11673 (2) A MEMBER NOT JUDGED AND A SURVIVOR in its last round: «it could not judge», never the scope's kill, never «holds a hub» — «${d2.words}»`, d2);
    ok(d2r.scene.kept === 1 && d2r.scene.unjudged === 1 && d2r.scene.left === 1 && ADVISE.test(d2r.words), 'RED (36daf7fcb\'s road; its scene formed: one kept not judged, a survivor): the scope\'s kill ADVISED over a member it could not judge (the law above bites)', { scene: d2r.scene, words: d2r.words });
    // (3) A NEWCOMER THAT IS NO HUB, all killed: its own words on the run (never «holds a hub»). RED: a copy without them
    const s3 = { reads: [[P81], [P81, N82], [P81, N82], []], realSaid: true };
    const BORNWORDS = copy7("    if (b) return `its scope gained ${b} process${b === 1 ? '' : 'es'} while its processes were judged — never killed whole: ${k} of its process${k === 1 ? '' : 'es'} killed one by one, each judged first`;   // the follow's K3\n", '', 'the newcomer\'s words', 'b6eabf-bornwords');
    const d3 = await dropScene(REAL7, 'drop-born-plain', s3), d3r = await dropScene(BORNWORDS, 'drop-born-plain-red', s3);
    ok(d3.r === true && d3.scene.born === 1 && d3.scene.kept === 0 && /its scope gained 1 process while its processes were judged — never killed whole: 2 of its processes killed one by one, each judged first/.test(d3.forced) && !/holds/.test(d3.forced), `r11673 (3) A NEWCOMER THAT IS NO HUB, all killed: its own words — «${d3.forced}»`, d3);
    ok(d3r.scene.born === 1 && d3r.scene.kept === 0 && /holds this VibeSpace hub/.test(d3r.forced), 'RED (the newcomer\'s words cut, in a copy; its scene formed: a newcomer, nothing kept): the run told its scope holds this hub (the law above bites)', { scene: d3r.scene, forced: d3r.forced });
    // (4) THIS HUB ITSELF IN THE SCOPE, a survivor: the mark, as before — «holds this VibeSpace hub», never its kill. RED: a copy that drops the fact
    const s4 = { reads: [[P81]], thisHub: true };
    const NOTHIS = copy7("    if (await this._hubInScope(scope)) { out.thisHub = true; return this._killAroundHub(scope, out, wrapper); }", '    if (await this._hubInScope(scope)) { return this._killAroundHub(scope, out, wrapper); }   /* RED: this hub not told */', 'this hub in the scope', 'b6eabf-nothis');
    const d4 = await dropScene(REAL7, 'drop-this-hub', s4), d4r = await dropScene(NOTHIS, 'drop-this-hub-red', s4);
    ok(d4.r === false && d4.scene.left === 1 && /its scope holds this VibeSpace hub — stop what is left of the job one by one \(never systemctl kill its scope: that ends the hub\)/.test(d4.words) && !ADVISE.test(d4.words), `r11673 (4) THIS HUB IN THE SCOPE and a survivor: the mark, as before — «${d4.words}»`, d4);
    ok(d4r.scene.thisHub && d4r.scene.left === 1 && ADVISE.test(d4r.words), 'RED (this hub not told, in a copy; its scene formed: this hub\'s scope, a survivor): the scope\'s kill ADVISED with this hub in it (the law above bites)', { scene: d4r.scene, words: d4r.words });
    // 主开发 r11674: A PASS THAT READ NOTHING knows nothing of what it kept — nought is not known: the try says what its RUNG read. (5) the rung
    // reads a hub by its shape, the pass's first read does not answer: the hub, never the kill; (6) a newcomer alone, the same: could not
    // judge, never the kill. RED: fe8187191's counts (a pass that read nothing counted as one that kept nothing)
    const ATFE = copy7(PASS2, '    const pass = k.out && (k.out.hub || k.out.thisHub) ? { kept: Number((k.out.hub || {}).kept) || 0, unjudged: Number((k.out.hub || {}).unshaped) || 0, ...(k.out.thisHub ? { thisHub: true } : {}) } : null;' + '\n', 'the try\'s counts as at fe8187191', 'b6eabf-atfe');
    const H81 = WR7 + 25;
    const s5 = { reads: [[P81, H81], null], shapes: { [H81]: true } }, s6 = { reads: [[P81], [P81, N82], null] };
    const d5 = await dropScene(REAL7, 'drop-read-none-hub', s5), d5r = await dropScene(ATFE, 'drop-read-none-hub-red', s5);
    ok(d5.r === false && d5.scene.readNone && d5.scene.shaped && /its scope holds a VibeSpace hub of this checkout — stop what is left of the job one by one/.test(d5.words) && !ADVISE.test(d5.words), `r11674 (5) THE RUNG READ A HUB BY ITS SHAPE, THE PASS READ NOTHING: the words say the hub, never the scope's kill — «${d5.words}»`, d5);
    ok(d5r.scene.readNone && d5r.scene.shaped && ADVISE.test(d5r.words), 'RED (fe8187191\'s counts; its scene formed: a hub by its shape, a pass that read nothing): the scope\'s kill ADVISED moments after a hub was read there (the law above bites)', { scene: d5r.scene, words: d5r.words });
    const d6 = await dropScene(REAL7, 'drop-read-none-born', s6), d6r = await dropScene(ATFE, 'drop-read-none-born-red', s6);
    ok(d6.r === false && d6.scene.readNone && d6.scene.born === 1 && /not reaped: stop what is left of the job one by one \(never systemctl kill its scope: a process it could not judge may be a VibeSpace hub\)/.test(d6.words) && !ADVISE.test(d6.words), `r11674 (6) A NEWCOMER ALONE, THE PASS READ NOTHING: «could not judge», never the scope's kill — «${d6.words}»`, d6);
    ok(d6r.scene.readNone && d6r.scene.born === 1 && ADVISE.test(d6r.words), 'RED (fe8187191\'s counts; its scene formed: a newcomer, a pass that read nothing): the scope\'s kill ADVISED over a member never judged (the law above bites)', { scene: d6r.scene, words: d6r.words });

    // ── r11921, THE SECOND FOLLOW (主开发's ruling of the follow's SHORT round) ──
    // (M2, THE LAW COMPLETE) THE TRY ENDS WITH ITS KILL STILL JUDGING (its shape ask held past the reap's read bound, the last try): «its
    // processes were still being judged» — never the scope's kill, never «did not answer a read» (the read answered); with a hub kept for
    // sure in the scope: the hub's words. RED: a8b533abd's try (no such state: «did not answer a read» and the scope's kill advised)
    const AT_A8_TRY = copy7("    if (r === null && k.r === undefined && pids !== null) { st.last = { why: 'judging', ...(pass || {}), ...(k.out.thisHub ? { thisHub: true } : {}), ...(k.out.shaped ? { rungHub: true } : {}) }; return false; }\n", '', 'M2: the try still judging', 'b6eabf2-judging');
    const s7 = { reads: [[P81]], hold: true, reapMs: 200 }, s8 = { reads: [[P81, U81]], hold: true, reapMs: 200, kept: [{ pid: P81, start: 5, v: 1 }] };
    const d7 = await dropScene(REAL7, 'drop-judging', s7), d7r = await dropScene(AT_A8_TRY, 'drop-judging-red', s7);
    console.log(`    · M2's drains (主开发 r14908): ${d7.drained} · its red copy ${d7r.drained}`);
    ok(d7.r === false && d7.lastWhy === 'judging' && /its processes were still being judged when its last try ended \(12 tries\) — not reaped: stop what is left of the job one by one \(never systemctl kill its scope: a process it could not judge may be a VibeSpace hub\)/.test(d7.words) && !ADVISE.test(d7.words) && !/did not answer a read/.test(d7.words), `r11921 (M2) THE KILL STILL JUDGING AT THE TRY's BOUND: «still being judged», «could not judge» — never the scope's kill, never «did not answer a read» — «${d7.words}»`, d7);
    ok(d7r.lastWhy === 'unread' && ADVISE.test(d7r.words) && /did not answer a read/.test(d7r.words), 'RED (a8b533abd\'s try, in a copy; its scene formed: the kill still judging at the try\'s bound): «did not answer a read» and the scope\'s kill ADVISED (the law above bites)', { lastWhy: d7r.lastWhy, words: d7r.words });
    const d8 = await dropScene(REAL7, 'drop-judging-hub', s8), d8r = await dropScene(AT_A8_TRY, 'drop-judging-hub-red', s8);
    ok(d8.r === false && d8.lastWhy === 'judging' && d8.scene.shaped && /its processes were still being judged when its last try ended \(12 tries\) — not reaped: its scope holds a VibeSpace hub of this checkout/.test(d8.words) && !ADVISE.test(d8.words), `r11921 (M2) …WITH A HUB KEPT FOR SURE in the scope, the kill still judging: the hub's words — «${d8.words}»`, d8);
    ok(d8r.scene.shaped && ADVISE.test(d8r.words), 'RED (a8b533abd\'s try, in a copy; its scene formed: a hub judged for sure, the kill still judging): the scope\'s kill ADVISED with a hub in it (the law above bites)', { scene: d8r.scene, words: d8r.words });
    // (R2) A PASS THAT READ, THEN A READ THAT FAILED keeps its count of members it could not judge: «could not judge», never «holds a hub».
    // RED: a copy without the carry
    const R2_RED = copy7('      if (pids === null) { out.hub = { killed, kept, unread: true, ...(unshaped ? { unshaped } : {}) };', '      if (pids === null) { out.hub = { killed, kept, unread: true };', 'R2: the count not carried', 'b6eabf2-nocarry');
    const s9 = { reads: [[P81, U81], [P81, U81], null], dstate: [U81] };
    const d9 = await dropScene(REAL7, 'drop-carry', s9), d9r = await dropScene(R2_RED, 'drop-carry-red', s9);
    ok(d9.r === false && d9.scene.kept === 1 && d9.scene.unjudged === 1 && /not reaped: stop what is left of the job one by one \(never systemctl kill its scope: a process it could not judge may be a VibeSpace hub\)/.test(d9.words) && !/holds/.test(d9.words), `r11921 (R2) A PASS THAT READ, THEN A READ THAT FAILED: its count of members it could not judge kept — «${d9.words}»`, d9);
    ok(d9r.scene.kept === 1 && /holds a VibeSpace hub of this checkout/.test(d9r.words), 'RED (the count not carried, in a copy; its scene formed: one kept not judged, then a read that failed): «holds a hub» with none judged (the law above bites)', { scene: d9r.scene, words: d9r.words });
    // (R3) K3's SECOND LISTING CUT BY ITS BOUND where the first was whole — a member not judged: the group's signal to the leader alone.
    // RED: a copy that ignores the second listing's cut
    const R3_RED = copy7(' || bornInGroup > 0 || secondCut;', ' || bornInGroup > 0;   /* RED: the second listing\'s cut ignored */', 'R3: the second listing\'s cut ignored', 'b6eabf2-cutignored');
    const c3 = await actScene(REAL7, 'second-cut', { members: [[M7, WR7, WR7]], cuts: [false, true] }), c3r = await actScene(R3_RED, 'second-cut-red', { members: [[M7, WR7, WR7]], cuts: [false, true] });
    ok(c3.sent.includes('group:false') && !c3.sent.includes('group:true'), 'r11921 (R3) THE SECOND LISTING CUT where the first was whole: the group\'s SIGKILL goes to its leader alone (a member past the cut was not judged)', { sent: c3.sent });
    ok(c3r.sent.includes('group:true'), 'RED (the second listing\'s cut ignored, in a copy; its scene formed: the second read cut): the group\'s SIGKILL sent over a member not judged (the law above bites)', { sent: c3r.sent });
    // (R1) THE STARTER HANDS A CUT CHILD's OUTPUT ONLY TO A CALLER THAT ASKS (handCut — the walk's alone): a captured caller without it reads
    // its timeout answer EMPTY, as at the release. RED: this tip's starter, in a copy (the cut sent to every captured caller)
    const CS = require(path.join(ROOT, 'src/server/child-starter.js'));
    const TIP_PROC = MC.write('src/server/child-starter-proc.js', anchored(fs.readFileSync(CS.STARTER_SCRIPT, 'utf8'), "if (handCut) send({ id, ev: 'cut'", "if (capture) send({ id, ev: 'cut'", 'R1: the cut to every captured caller'), 'b6eabf2-cut-all');
    const cutOf = async (script, o) => { const S = CS.createChildStarter({ script, log: { log() { }, warn() { }, error() { } } }); try { return await S.run('sh', ['-c', 'printf partial; sleep 5'], { capture: true, timeoutMs: 700, ...o }); } finally { try { S.closePipe(); } catch { } } };
    // 主开发 r14908 (R1): THE THREE CUT RUNS AT ONCE — each on a starter of its own (cutOf makes one a call), nothing shared between them:
    // three waits side by side, each keeping its 700 ms timeout and its claim (was: one after the other, 2.2 s)
    const [c0, c1, c0r] = await Promise.all([cutOf(CS.STARTER_SCRIPT, {}), cutOf(CS.STARTER_SCRIPT, { handCut: true }), cutOf(TIP_PROC, {})]);
    ok(c0.timedOut === true && c0.stdout === '' && c1.timedOut === true && c1.stdout === 'partial', 'r11921 (R1) A CUT CHILD\'s OUTPUT ONLY TO A CALLER THAT ASKS: without the field its timeout answer is empty (the release\'s, byte for byte); the walk\'s field hands what it wrote', { c0: { timedOut: c0.timedOut, stdout: c0.stdout }, c1: { timedOut: c1.timedOut, stdout: c1.stdout } });
    ok(c0r.timedOut === true && c0r.stdout === 'partial', 'RED (this tip\'s starter, in a copy: the cut sent to every captured caller): a caller that never asked reads half an output at its timeout (the law above bites)', { timedOut: c0r.timedOut, stdout: c0r.stdout });
    // r11925 (W2's pin): EVERY PLACE THAT WORDS THE REAP's LAST TRY KNOWS EVERY WORD A TRY CAN WRITE — the writers' words read from the file
    // (`last = { why: '<w>'`); each reader (a method with a `last.why === '…'` chain) names each of them; a gate on ONE word is named here
    // with its reason. RED: a word planted as a try writes it, that the readers lack
    const ONE_WORD_GATES = { _unreadAhead: 'a gate on one word: an unread try is held uncounted while its scope\'s blind kill is not due', _exitAhead: 'a gate on one word: a try that waited for its run\'s exit record is held uncounted while the record does not answer (row B-1ec1 slice B, 主开发 r14450 R2 / r14484 (1))' };
    const KW = new Set(['if', 'for', 'while', 'switch', 'return', 'catch', 'function']);
    const lastWords = (src) => {
      const writers = [...new Set([...src.matchAll(/\blast = \{ why: '(\w+)'/g)].map((m) => m[1]))];
      const heads = [...src.matchAll(/^ {2}(?:async )?([A-Za-z_$][\w$]*)\s*\(/gm)].filter((m) => !KW.has(m[1])).map((m) => ({ name: m[1], at: m.index }));
      const readers = heads.map((h, k) => ({ name: h.name, body: src.slice(h.at, k + 1 < heads.length ? heads[k + 1].at : src.length) })).filter((m) => /\blast\.why === '/.test(m.body));
      const lacks = readers.filter((m) => !ONE_WORD_GATES[m.name]).map((m) => ({ name: m.name, lacks: writers.filter((w) => !m.body.includes(`'${w}'`)) })).filter((m) => m.lacks.length);
      return { writers, readers: readers.map((m) => m.name), lacks };
    };
    const lw = lastWords(JS7), lwR = lastWords(JS7.replace("st.last = { why: 'survived', n: e };", "st.last = { why: 'survived', n: e }; if (false) st.last = { why: 'planted' };"));
    ok(['judging', 'unread', 'refused', 'survived', 'bound', 'unproven'].every((w) => lw.writers.includes(w)) && lw.readers.includes('_reapDropWords0') && lw.readers.includes('_clearBefore') && !lw.lacks.length, `r11925 (W2) EVERY PLACE THAT WORDS THE REAP's LAST TRY KNOWS EVERY WORD A TRY CAN WRITE: ${lw.writers.join(', ')} — read by ${lw.readers.join(', ')} (a gate on one word: ${Object.keys(ONE_WORD_GATES).join(', ')})`, lw);
    ok(lwR.lacks.length >= 2 && lwR.lacks.every((m) => m.lacks.includes('planted')), 'RED (a word planted as a try writes it): each reader that lacks it is named (the census bites)', lwR.lacks);
    MW.setRunImpl((cmd, args, o) => { runs.push({ cmd, args: [...args], o }); return typeof answer === 'function' ? answer(args) : Promise.resolve(answer); });   // the suite's own stand-in again
  }
} catch (e) {
  fail++; console.error('  ✗ the suite threw: ' + ((e && e.stack) || e));
} finally {
  MW.setRunImpl(null);
  try { fs.rmSync(T, { recursive: true, force: true }); } catch { }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
