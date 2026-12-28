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
let pass = 0, fail = 0, LOOPED = '';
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
    put(9007001, { env: [MARK, `HOLDS=${SECRETISH}`] }); put(9007002, { env: [`HOLDS=${SECRETISH}`] }); put(9007003, { state: 'D', env: [MARK] }); put(9007004, { env: [MARK], start: 10 });
    const mine = PI.membersOf({ mark: MARK, since: 1000 }, { procRoot: root });
    const S0 = CS.createChildStarter(); let line = '';
    const w = await MW.walkMarked({ mark: MARK, since: 1000, procRoot: root, runImpl: (c, a, o) => S0.run(c, a, o).then((r) => { line = String(r.stdout || ''); return r; }) });
    try { S0.closePipe(); } catch { }
    const same = JSON.stringify(w.rows.map((r) => [r.pid, r.starttime])) === JSON.stringify(mine.map((r) => [Number(r.pid), Number(r.starttime)]));
    okP(!w.ended && same && w.rows.length === 1 && w.rows[0].pid === 9007001, 'the child answers what membersOf answers on the same placed /proc (the same function: the D-state one never read, one started before the bound never its)', { child: w.rows, here: mine.map((r) => [Number(r.pid), Number(r.starttime)]), ended: w.ended });
    const parsed = (() => { try { return JSON.parse(line.trim()); } catch { return null; } })();
    okP(!!parsed && !line.includes(SECRETISH) && parsed.rows.every((x) => Array.isArray(x) && x.length === 3 && x.every(Number.isFinite)), 'its one line carries pids, start times and parents ONLY — three numbers a row (主开发 r8131 (l): the parent read in the same stat read); the planted environment value is nowhere in it', { line: line.trim().slice(0, 200) });
    // 主开发 r8607 (4): `firstOnly` — the job's own candidates ALONE (a service clear's second read after its walk was ended): the
    // recorded pid 9007005 and its child 9007006 carry the mark, and so does 9007001 outside them. The full walk finds all three; the
    // candidates' read finds 9007005 and 9007006 alone and says it CUT (the rest unread). The real child takes the flag LAST and answers the same
    put(9007005, { env: [MARK] }); put(9007006, { env: [MARK] }); fs.mkdirSync(path.join(root, '9007005/task/9007005'), { recursive: true }); fs.writeFileSync(path.join(root, '9007005/task/9007005/children'), '9007006 ');
    const pidsOf = (rows) => rows.map((r) => Number(r.pid)).sort((a, b) => a - b).join(',');
    const full = PI.membersOf({ mark: MARK, since: 1000, first: [9007005] }, { procRoot: root }), only = PI.membersOf({ mark: MARK, since: 1000, first: [9007005], firstOnly: true }, { procRoot: root });
    const S1 = CS.createChildStarter(); let args1 = [];
    const w1 = await MW.walkMarked({ mark: MARK, since: 1000, first: [9007005], firstOnly: true, procRoot: root, runImpl: (c, a, o) => { args1 = [...a]; return S1.run(c, a, o); } });
    try { S1.closePipe(); } catch { }
    okP(pidsOf(full) === '9007001,9007005,9007006' && pidsOf(only) === '9007005,9007006' && !!only.scan && only.scan.cut === true && !w1.ended && pidsOf(w1.rows) === '9007005,9007006' && !!w1.scan && w1.scan.cut === true && args1[args1.length - 1] === '--first-only', 'r8607 (4) THE CANDIDATES ALONE: membersOf {firstOnly} reads the record\'s own pid and its child, never 9007001 marked outside them, and says it CUT (the rest unread); the real child takes --first-only LAST and answers the same', { full: pidsOf(full), only: pidsOf(only), child: pidsOf(w1.rows), cut: w1.scan && w1.scan.cut, last: args1[args1.length - 1] });
    const PIx = MC.load('src/proc-identity.js', anchored(fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8'), '    if (firstOnly || rest >= maxRows', '    if (rest >= maxRows', 'red-first-only-reads-all'), 'red-first-only-reads-all');
    const allX = PIx.membersOf({ mark: MARK, since: 1000, first: [9007005], firstOnly: true }, { procRoot: root });
    okP(pidsOf(allX) === '9007001,9007005,9007006', 'RED (the option read past the candidates): 9007001, marked outside the record\'s own, is found — the candidates-alone read bites', { found: pidsOf(allX) });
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
    put2(9007201, {});                                                               // inside its exec: environ AND cmdline empty ⇒ unread
    put2(9007202, { cmd: 'sleep\0' + '30\0' });                                      // started with no environment: carries no mark
    put2(9007203, { flags: 0x00200000 });                                            // a kernel thread: carries none
    put2(9007204, { env: ['PATH=/usr/bin', MARK].join('\0'), cmd: 'sleep\0' });     // a member
    put2(9007205, { state: 'D', env: MARK, cmd: 'x\0' });                            // uninterruptible sleep: never read ⇒ unread
    const pids = (rows) => rows.map((r) => Number(r.pid)).sort((a, b) => a - b);
    const m = PI.membersOf({ mark: MARK, since: 1000 }, { procRoot: root2 });
    okP(JSON.stringify(pids(m)) === '[9007204]' && m.scan.unreadable === 2 && m.scan.scanned === 5, 'the empty environ AND command line (inside its exec) is UNREAD and counted, as the stuck one is; an empty environ WITH a command line and a kernel thread carry no mark — never «unread»', { rows: pids(m), scan: m.scan });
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
    put2(9007206, {});
    const at6 = `${root2}/9007206/environ`, rf = fs.readFileSync; let k6 = 0;
    const twice = (Mod) => { k6 = 0; fs.readFileSync = function (p, ...a) { if (p === at6) { k6++; return k6 === 1 ? '' : ['PATH=/usr/bin', MARK].join('\0'); } return rf.call(fs, p, ...a); }; try { return Mod.membersOf({ mark: MARK, since: 1000 }, { procRoot: root2 }); } finally { fs.readFileSync = rf; } };
    const m2 = twice(PI);
    okP(JSON.stringify(pids(m2)) === '[9007204,9007206]' && k6 === 2 && m2.scan.unreadable === 2, 'THE SECOND READ decides: read inside its exec at the first look, it carries the mark at the walk\'s end — a MEMBER (its start time read again), never counted unread; no third read', { rows: pids(m2), reads: k6, scan: m2.scan });
    const noSecond = MC.load('src/proc-identity.js', anchored(PISRC, '  for (const e of again) { if (Date.now() - t1 > maxMs) { if (endingSeen.has(e)) ending++; else unread(e); } else check(e, true); }\n', '  /* MUTANT: no second read */\n', 'red-no-second-read'), 'red-no-second-read');
    const m2x = twice(noSecond);
    okP(!pids(m2x).includes(9007206) && k6 === 1, 'RED: no second read — the member read inside its exec is missed (and the unread go uncounted)', { rows: pids(m2x), reads: k6, scan: m2x.scan });
    // round whnhv7lcb (b): a pid REUSED between the two reads — the second stat shows a new start time; the row carries IT (the start time
    // comes from the same read as the mark), never the first read's
    put2(9007207, {});
    const at7s = `${root2}/9007207/stat`, at7e = `${root2}/9007207/environ`; let k7s = 0, k7e = 0;
    const reused = (Mod) => { k7s = 0; k7e = 0; fs.readFileSync = function (p, ...a) { if (p === at7s) { k7s++; const f = ['S', '1', '9007207', ...Array(16).fill('0'), k7s === 1 ? '2000' : '2500', '0', '0']; return `9007207 (x) ${f.join(' ')}`; } if (p === at7e) { k7e++; return k7e === 1 ? '' : ['PATH=/usr/bin', MARK].join('\0'); } return rf.call(fs, p, ...a); }; try { return Mod.membersOf({ mark: MARK, since: 1000 }, { procRoot: root2 }); } finally { fs.readFileSync = rf; } };
    const mr = reused(PI), row7 = mr.find((r) => Number(r.pid) === 9007207);
    okP(!!row7 && row7.starttime === 2500 && k7s === 2, 'round whnhv7lcb (b): a pid REUSED between the two reads (a new start time at the second) — the row carries the SECOND read\'s start time, the one its mark was read with; the signal\'s identity check then judges the process that is there', { row: row7, stats: k7s });
    const firstSt = MC.load('src/proc-identity.js', anchored(anchored(anchored(PISRC, '  const again = [];', '  const again = [], firstSt = new Map();', 'red-first-start-1'), 'else again.push(e); }', 'else { again.push(e); firstSt.set(e, Number(r[19])); } }', 'red-first-start-2'), '    if (hit) { out.push({ pid: e, starttime: Number(r[19]), bootId,', '    if (hit) { out.push({ pid: e, starttime: firstSt.has(e) ? firstSt.get(e) : Number(r[19]), bootId,   /* MUTANT: the first read\'s start time */', 'red-first-start-3'), 'red-first-start');
    const mrx = reused(firstSt), row7x = mrx.find((r) => Number(r.pid) === 9007207);
    okP(!!row7x && row7x.starttime === 2000, 'RED: the first read\'s start time handed back — a row naming another process than the one whose mark was read', { row: row7x });
    if (escText && envText) {
      // round whnhv7lcb (c): the WRAPPER's second read FINDS a member (9007206: inside its exec at the first look, carrying the mark at the second)
      const wTwice = (esc) => { k6 = 0; fs.readFileSync = function (p, ...a) { if (p === at6) { k6++; return k6 === 1 ? '' : ['PATH=/usr/bin', MARK].join('\0'); } return rf.call(fs, p, ...a); }; try { return wrapScan(envText, { esc }); } finally { fs.readFileSync = rf; } };
      const wf = wTwice(escText);
      okP(wf.some((x) => x[0] === 9007206) && k6 === 2, 'round whnhv7lcb (c): the wrapper\'s second read FINDS the member read inside its exec at the first look — the same answer as membersOf\'s', { found: wf.map((x) => x[0]), reads: k6 });
      const pushCut = escText.replace('anc2.has(Number(e))) continue; look(e, r, true); }', 'anc2.has(Number(e))) continue; }');
      const wfx = pushCut !== escText ? wTwice(pushCut) : null;
      okP(!!wfx && !wfx.some((x) => x[0] === 9007206), 'RED: the wrapper\'s second read cut — the member read inside its exec is missed', { found: wfx && wfx.map((x) => x[0]) });
      // round whnhv7lcb (a): a HUB caught inside its exec — its command line read empty at the first pass (its hub test said «not kept»),
      // a hub's at the second: the second pass's FRESH test keeps it — the stop never signals it
      put2(9007208, {});
      const a8c = `${root2}/9007208/cmdline`, a8e = `${root2}/9007208/environ`; let k8c = 0, k8e = 0;
      const keptT = () => { const memo = new Map(); return (pid) => { if (!memo.has(Number(pid))) { let c = ''; try { c = pfs.readFileSync(`/proc/${pid}/cmdline`, 'latin1'); } catch { } memo.set(Number(pid), /server\.js/.test(c)); } return memo.get(Number(pid)); }; };
      const hubMid = (esc) => { k8c = 0; k8e = 0; fs.readFileSync = function (p, ...a) { if (p === a8c) { k8c++; return k8c <= 2 ? '' : 'node\0server.js\0'; } if (p === a8e) { k8e++; return k8e === 1 ? '' : ['PATH=/usr/bin', MARK].join('\0'); } return rf.call(fs, p, ...a); }; try { return wrapScan(envText, { esc, keptT }); } finally { fs.readFileSync = rf; } };
      const wh = hubMid(escText);
      okP(!wh.some((x) => x[0] === 9007208), 'round whnhv7lcb (a): a hub inside its exec at the first pass is KEPT at the second by a fresh test (its group, its ancestors and the hub test asked again on the fresh stat) — never on the stop\'s list', { found: wh.map((x) => x[0]), cmdlineReads: k8c });
      const OLD_AGAIN = "  for (const e of again) { if (Date.now() - t0 > 250) { out.unread = (out.unread || 0) + 1; continue; } const r = statOf(e); if (r && r[0] !== 'Z' && Number(r[19]) >= stamp.starttime) look(e, r, true); }";   // stale-pins: kept — the red writes the round's loop back into a copy of the scan
      const NEW_AGAIN = escText.slice(escText.indexOf('  for (const e of again) {'), escText.indexOf('\n', escText.indexOf('  for (const e of again) {')));
      const oldLoop = NEW_AGAIN ? escText.replace(NEW_AGAIN, OLD_AGAIN) : escText;
      const whx = oldLoop !== escText ? hubMid(oldLoop) : null;
      okP(!!whx && whx.some((x) => x[0] === 9007208), 'RED: the round\'s second read (no skips asked again) — the hub caught inside its exec is put on the stop\'s list', { found: whx && whx.map((x) => x[0]) });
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
      put3(9007301, { state: 'R', flags: 0x4 });                                                  // ours, EXITING
      put3(9007302, { state: 'T', envDir: true, pnd: '0000000000004000' });                     // ours, held, a SIGTERM pending, environ unreadable
      put3(9007303, { state: 'D' });                                                            // ours, uninterruptible, nothing pending: truly unread
      put3(9007304, { state: 'R', flags: 0x4, uid: me + 1 });                                   // ANOTHER user's, exiting
      put3(9007305, { env: ['PATH=/usr/bin', MARK].join('\0'), cmd: 'sleep\0' });              // a member
      put3(9007306, { state: 'T', envDir: true, pnd: '0000000000004000', cgt: '0000000000004000' });   // ours, a SIGTERM pending that it CATCHES
      // r4324 (the round's shoulds): every rung of endingOf placed — a SIGTERM pending to a RUNNING one (ending); SIGKILL in ShdPnd only
      // (ending); a SIGTERM pending that it BLOCKS (not ending). 9007302 above (STOPPED, a SIGTERM pending) is HELD, not ending: unread
      put3(9007307, { state: 'S', envDir: true, pnd: '0000000000004000' });                     // ours, a SIGTERM pending, not stopped: ending
      put3(9007308, { state: 'S', envDir: true, shd: '0000000000000100' });                     // ours, SIGKILL pending in ShdPnd only: ending
      put3(9007309, { state: 'S', envDir: true, pnd: '0000000000004000', blk: '0000000000004000' });   // ours, a SIGTERM pending that it BLOCKS
      const scan3 = (Mod) => { const m = Mod.membersOf({ mark: MARK, since: 1000 }, { procRoot: root3 }); return { rows: pids(m), ...m.scan }; };
      const e3 = scan3(PI);
      okP(JSON.stringify(e3.rows) === '[9007305]' && e3.ending === 3 && e3.unreadable === 5 && e3.others === 1, 'r4302 / r4324: the walk\'s own reader — EXITING (9007301), a SIGTERM pending to a running one (9007307) and SIGKILL in ShdPnd (9007308) are «still ending» (3), never «could not be read»; a STOPPED one holding its SIGTERM (9007302: held, not ending), the truly unread (D), the one that CATCHES and the one that BLOCKS its SIGTERM still count unread; another user\'s exiting process is never ours (others); the member is read as always', e3);
      const noEnding = MC.load('src/proc-identity.js', anchored(PISRC, 'function endingOf(root, pid, rest) {\n', 'function endingOf() { return null; }   /* MUTANT: the release — no ending verdict */\nfunction endingOfCut(root, pid, rest) {\n', 'red-no-ending'), 'red-no-ending');
      const e3x = scan3(noEnding);
      okP(!e3x.ending && e3x.unreadable === 8 && e3x.unreadable - e3x.others === 7, 'RED: the release\'s rule (no ending verdict, in a copy) — the three ENDING processes of ours are counted «could not be read» (7 of ours where 4 truly are)', e3x);
      const noHold = MC.load('src/proc-identity.js', anchored(PISRC, "  if (rest && (rest[0] === 'T' || rest[0] === 't')) return null;\n", '  /* MUTANT: a stopped process\'s SIGTERM read as ending */\n', 'red-stopped-ending'), 'red-stopped-ending');
      const e3h = scan3(noHold);
      okP(e3h.ending === 4 && e3h.unreadable === 4, 'RED: no rung skipped while STOPPED (in a copy) — the stopped process holding its SIGTERM (9007302) is called «still ending (the kernel is ending it)» though nothing ends it until it is let go', e3h);
      // r4324 (the round's should): PAST THE BOUND — the second look out of time still counts what read ENDING as ending, never unread
      const all3 = [9007301, 9007302, 9007303, 9007304, 9007305, 9007306, 9007307, 9007308, 9007309];
      // THE NUMBERS OF PLANTED PROCESSES lie over the kernel's highest (pid_max is 4194304 at most). The walk leaves out its own process by its number, whatever table it reads: planted as 7301 to 7309, one of them
      // was this suite's own on a hosted runner, where numbers are small, and a row was missing from every count (red once, 2026-12-28)
      put3(process.pid, { state: 'R', flags: 0x4 }); const own3 = scan3(PI); fs.rmSync(path.join(root3, String(process.pid)), { recursive: true });
      okP(e3.total === all3.length && own3.total === all3.length && own3.ending === e3.ending && all3.every((n) => n > 4194304), 'every planted process is one the walk can see, for no real one has such a number (CONTROL: one planted under this suite\'s own number is in no count)', { all: e3.total, own: own3.total });
      const late3 = (Mod) => { const m = Mod.membersOf({ mark: MARK, since: 1000, first: all3, maxMs: -1 }, { procRoot: root3 }); return { rows: pids(m), ...m.scan }; };
      const eL = late3(PI);
      okP(JSON.stringify(eL.rows) === '[9007305]' && eL.ending === 3 && eL.unreadable === 5 && eL.others === 1, 'r4324: the second look PAST its bound (placed: a bound of -1 ms, every row read first as a candidate) — what read ENDING is counted ending, never unread', eL);
      const lateCut = MC.load('src/proc-identity.js', anchored(PISRC, '  for (const e of again) { if (Date.now() - t1 > maxMs) { if (endingSeen.has(e)) ending++; else unread(e); } else check(e, true); }\n', '  for (const e of again) { if (Date.now() - t1 > maxMs) unread(e); else check(e, true); }   /* MUTANT: past the bound, all unread */\n', 'red-late-ending'), 'red-late-ending');
      const eLx = late3(lateCut);
      okP(!eLx.ending && eLx.unreadable === 8, 'RED: past the bound read back as unread (in a copy) — the ending ones become «could not be read»', eLx);
      if (escText && envText) {
        const pfs3 = { readdirSync: (q, ...a) => fs.readdirSync(String(q).replace(/^\/proc/, root3), ...a), readFileSync: (q, ...a) => fs.readFileSync(String(q).replace(/^\/proc/, root3), ...a) };
        const statOf3 = (pid) => { try { const s = pfs3.readFileSync(`/proc/${pid}/stat`, 'utf8'); return s.slice(s.lastIndexOf(')') + 2).split(' '); } catch { return null; } };
        const wrap3 = (envSrc, esc = escText) => { const w = new Function('fs', 'statOf', 'envOf', 'keptTest', 'keptAncestors', 'MARK', 'MARK_RUN', 'stamp', 'statRow', `return ${esc}`)(pfs3, statOf3, new Function('fs', `return ${envSrc}`)(pfs3), () => null, () => new Set(), MARK, '', { starttime: 1000 }, statOf3)(); return { found: w.map((x) => x[0]).sort((a, b) => a - b), ending: w.ending || 0, unread: w.unread || 0 }; };   // eslint-disable-line no-new-func
        const w3 = wrap3(envText);
        okP(JSON.stringify(w3.found) === '[9007305]' && w3.ending === e3.ending && w3.unread === e3.unreadable, 'r4302: THE WRAPPER\'s TWIN, its own text over the same rows — the same members, «still ending» 2 and unread 3, as membersOf (the scan\'s words say the ending ones by their own sentence)', w3);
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
    const until = async (fn, ms = 5000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(2); } return !!(await fn()); };
    const { inProcessWalker } = await import('./lib/mark-walk-in-process.mjs');
    const { spawnSync } = require('node:child_process');
    const MW = require(path.join(ROOT, 'src/server/marked-walk.js')), JS7 = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8'), REAL7 = realJM;
    const WR7 = 4194304 + 9700, T7 = 1700000000000;
    const firstsOf = (a) => { const i = a.findIndex((x) => /marked-walk-child\.js$/.test(String(x))); return String(a[i + 4] || '').split(',').filter(Boolean).map(Number); };
    const markOf = (a) => { const i = a.findIndex((x) => /marked-walk-child\.js$/.test(String(x))); return String(a[i + 1] || ''); };
    // THE ACT over a STUBBED machine (as §13's hard step): `members` [pid, ppid, pgid] under the wrapper WR7 (mutable — a member born
    // during the ask), `marked` [pid, ppid, start] the run's mark walk finds; each shape through the walk's in-process stand-in (its stat
    // lines fake: state, parent, start). Every signal a note: the wrapper's as `group:<bool>`, a member's by its offset from WR7
    const actScene = async (Mod, tag, { members, shapes = {}, marked = [], deps = {}, starts = {}, states = {}, others = [], onAsk = null, onMark = null, then = null, pre = null, cuts = null, replied = null } = {}) => {
      const dd = path.join(T, `b6eab-f-${tag}`); fs.mkdirSync(dd, { recursive: true });
      const logs = [], sent = [], sentAt = [], asks = [], marks = [], dones = [];   // `sentAt`: each signal by its offset AND the start it was judged by
      const jm = new Mod.JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], ...deps });
      jm._hubAncestors = () => new Set(); jm._runLogLine = (f, l) => logs.push(l); jm._runLogFile = () => null; jm._runScope = () => null; jm._verifyAlive = () => true; jm._runWrapper = () => WR7;
      jm._killNoted = (j, r, st, go) => go(() => { });   // B-dc30: a kill's record, before its signal (test-job-kill-restart's to judge) — its own tree read would take one of this scene's
      const run = { startedAt: T7 }, job = { id: `jb-b6eabf-${tag}`, kind: 'task', runs: [run] };
      const keep = {}; for (const k of ['treeOf', 'membersOf', 'signalIdentity', 'keptOut', 'pgidOf', 'hubShapedIn', 'keptByChain', 'statRest', 'starttimeOf']) keep[k] = PI[k];
      const ctx = { rows: members.slice(), job, run, jm, starts, dones, sent };
      const up = () => new Map([...ctx.rows.map(([p, pp]) => [p, pp]), ...others.map(([p, pp]) => [p, pp]), ...marked.map(([p, pp]) => [p, pp || 1])]);
      // B-54fd: a tree read answers what is UNDER its roots, as the product's does (never a root itself): the wrapper's is every member
      const under = (p, roots) => { const u = up(); for (let q = u.get(p) || 0, hop = 0; q > 1 && hop < 16; q = u.get(q) || 0, hop++) if (roots.includes(q)) return true; return false; };
      let treeN = 0; const ended = (l) => { const f = ctx.afterTree; ctx.afterTree = null; if (f) f(); return l; };   // B-54fd: what happens right after a tree read, before any stat line after it
      PI.treeOf = (roots) => ended(Object.assign(ctx.rows.filter(([pid]) => [].concat(roots).map(Number).includes(WR7) || under(pid, [].concat(roots).map(Number))).map(([pid, ppid, pgid, comm]) => ({ pid, starttime: starts[pid] || 5, bootId: 'b', comm: comm || 'sleep', pgid, ppid })), { cut: !!(cuts && cuts[treeN++]), pruned: 0 }));   // r11921 (R3): `cuts` — a listing cut at its bound, by call
      PI.membersOf = () => Object.assign(marked.map(([pid, ppid, start]) => ({ pid, starttime: start || 5, bootId: 'b', ppid: ppid || 0 })), { scan: { scanned: marked.length, total: marked.length, cut: false } });
      PI.statRest = (p) => { const u = up(); return u.has(Number(p)) ? fakeStat(states[p] || 'S', u.get(Number(p)), starts[p] || 5) : null; };
      PI.starttimeOf = (p) => (up().has(Number(p)) ? (starts[p] || 5) : null);
      // B-54fd: an identity is a number AND a start, as the product's own signal judges it: a number that is another process now is never signalled
      PI.signalIdentity = (id, sig, o = {}) => { const p = Number(id.pid); if (p !== WR7 && (starts[p] || 5) !== Number(id.starttime)) return { ok: false, why: 'pid-recycled' }; sent.push(p === WR7 ? `group:${!!o.group}` : p - WR7); if (p !== WR7) sentAt.push(`${p - WR7}:${id.starttime}`); return { ok: true }; };
      PI.keptOut = () => []; PI.pgidOf = (p) => { const m = ctx.rows.find(([q]) => q === Number(p)); return m ? m[2] : 0; };
      PI.hubShapedIn = (p) => !!shapes[p];
      PI.keptByChain = (p, k, o = {}) => { const u = up(); for (let q = Number(p), hop = 0; q > 1 && hop < 8; q = u.get(q) || 0, hop++) { if (o.stop && o.stop.has(q)) return false; if (o.isRoot && o.isRoot(q)) return true; } return false; };   // the chain by the fake parents, a hub by its shape a root
      MW.setRunImpl(inProcessWalker(PI));
      jm.d.shapeWalk = { runImpl: (c, a, o) => { asks.push(firstsOf(a).length); const go = () => inProcessWalker(PI)(c, a, o); const after = (r) => { if (ctx.afterAsk) { const f = ctx.afterAsk; ctx.afterAsk = null; f(); } return r; }; return (onAsk ? Promise.resolve(onAsk(ctx, asks.length)).then(go) : go()).then(after); } };
      jm.d.markWalk = { runImpl: (c, a, o) => { marks.push(markOf(a)); const go = () => inProcessWalker(PI)(c, a, o); return onMark ? Promise.resolve(onMark(ctx)).then(go).then((r) => { if (ctx.afterMark) ctx.afterMark(); return r; }) : go(); } };
      let reply = null, replyMs = 0;
      if (pre) pre(jm);
      try {
        jm._killAct(job, run, { pid: WR7, starttime: 1 }, false, (x, o = {}) => dones.push({ unjudged: (x && x.unjudged) || 0, leaderAlone: !!(x && x.leaderAlone), late: !!o.late, joined: !!o.joined }));
        ctx.act = job._killAct;
        if (then) await then(ctx);
        reply = {}; await new Promise((res) => jm.stopIntentAnswer(job, reply, res)); replyMs = Date.now() - ctx.act.at; if (replied) replied(ctx);
        await job._killAct.p; await jm.markWalksSettled();
      } finally { Object.assign(PI, keep); MW.setRunImpl(null); }
      try { jm.shutdown(); } catch { }
      return { sent, sentAt, asks, marks, dones, reply, replyMs, said: logs.join(' | '), forced: run.forced || '', act: job._killAct };
    };
    const copy7 = (from, to, why, tag) => MC.load('src/jobs.js', anchored(JS7, from, to, why), tag);

    // M1 (THE MUST): A JOB OF MORE THAN 256 PROCESSES — 300 plain members in its group, nothing kept: every one is asked (in parts of the
    // walk's FIRST_MAX: 256, then 44), all judged, the group's SIGKILL sent — none held, none said «could not be read». RED: the one ask cut
    // at 256 (this tip's) — the 44 past it never asked, held, the group's signal to the wrapper alone, a false reason said
    // (B-54fd: the legs of the act's FIRST pass — M1, r11636, K4 — hold off its further asks, which have legs of their own below)
    const oneAsk = (jm) => { jm._shapePause = () => 0; };
    const wide = Array.from({ length: 300 }, (_, i) => [WR7 + 1 + i, WR7, WR7]);
    const CUT256 = copy7("    const want = [...new Set((pids || []).map(Number))].filter((p) => Number.isInteger(p) && p > 1 && p !== process.pid);\n", "    const want = [...new Set((pids || []).map(Number))].filter((p) => Number.isInteger(p) && p > 1 && p !== process.pid).slice(0, 256);   /* RED: one ask cut at 256 */\n", 'M1: the ask cut at 256', 'b6eabf-cut256');
    const m1 = await actScene(REAL7, 'wide', { members: wide }), m1r = await actScene(CUT256, 'wide-red', { members: wide, pre: oneAsk });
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
    const ex = await actScene(REAL7, 'exec', { members: [[M7, WR7, WR7, 'sh']], onAsk: execs, pre: oneAsk }), exr = await actScene(NOEXEC, 'exec-red', { members: [[M7, WR7, WR7, 'sh']], onAsk: execs, pre: oneAsk });
    ok(ex.sent.includes('group:false') && !ex.sent.includes(1) && !ex.sent.includes('group:true') && ex.dones[0] && ex.dones[0].unjudged === 1 && /1 process not stopped: its program changed after it was judged \(never killed unjudged\)/.test(ex.said), 'r11636 A MEMBER JUDGED «NOT A HUB» THAT EXECs BEFORE ITS SIGNAL (its number and start kept): the new program\'s name in the read before the signals — not judged, held (never signalled), the group\'s signal to the wrapper alone, said', { sent: ex.sent, dones: ex.dones });
    ok(exr.sent.includes('group:true'), 'RED (the name never compared, in a copy): the group\'s SIGKILL reaches what became a hub after its shape was read (the law above bites)', { sent: exr.sent });

    // K4: WHAT THE MARK WALK COULD NOT JUDGE IS TOLD — X carries the run's mark outside the group, in D state (its shape «not read»): the run's
    // row and the forced stop's reply say it (kill.held), not the log alone; the act's words handed again once the walk answered. RED: a copy
    // whose walk keeps it in the log alone
    const X7 = WR7 + 5;
    const NOTOLD = copy7('    if (act) act.marked(count([...leftT, ...leftM]));   // the follow\'s K4: what it could not judge reaches the run\'s row and the reply, not the log alone\n', '', 'K4: the log alone', 'b6eabf-notold');
    const k4 = await actScene(REAL7, 'mark-held', { members: [[M7, WR7, WR7]], marked: [[X7, 1]], states: { [X7]: 'D' }, pre: oneAsk });
    const k4r = await actScene(NOTOLD, 'mark-held-red', { members: [[M7, WR7, WR7]], marked: [[X7, 1]], states: { [X7]: 'D' }, pre: oneAsk });
    ok(!!(k4.reply && k4.reply.kill && k4.reply.kill.held === 1) && k4.dones.length >= 1 && k4.dones[k4.dones.length - 1].unjudged === 1 && !k4.sent.includes(5), 'K4 A MARKED PROCESS IT COULD NOT JUDGE (its shape not read) is never killed blind and is TOLD: the forced stop\'s reply (kill.held 1) and the run\'s words (the act\'s words handed again, «not stopped whole»), not the job\'s log alone', { reply: k4.reply, dones: k4.dones });
    ok(!(k4r.reply && k4r.reply.kill) && k4r.dones.length === 1, 'RED (the walk\'s unjudged kept in the log alone, in a copy): the reply holds nothing back and the run is told nothing (the law above bites)', { reply: k4r.reply, dones: k4r.dones });
    // …and once the run already ENDED (its wrapper gone before the walk answered): its own row is amended — never left «stopped by force»
    const k4e = await actScene(REAL7, 'mark-held-ended', { members: [[M7, WR7, WR7]], marked: [[X7, 1]], states: { [X7]: 'D' }, pre: oneAsk,
      onMark: (ctx) => new Promise((res) => { ctx.openMark = res; }), then: async (ctx) => { ctx.run.endedAt = Date.now(); ctx.run.forced = 'stopped by force: its owner forced its stop — its process group was killed'; await until(() => !!ctx.openMark, 3000); ctx.openMark(); } });
    ok(/^not stopped whole: its owner forced its stop — its process group was killed; 1 process it could not judge is left running/.test(k4e.forced), `K4 THE RUN ALREADY ENDED when the walk answered: its own row amended — «${k4e.forced}»`, { forced: k4e.forced });
    // a marked row whose number is now ANOTHER process (its start moved between the walk's read and the act's) is GONE — never «left running».
    // RED: a copy that judges it by the new start (unknown: held, «left running»)
    const Y7 = WR7 + 6, k4g = { [Y7]: 4 };
    const reused = { members: [[M7, WR7, WR7]], marked: [[Y7, 1, 4]], starts: k4g, onMark: () => { }, then: null };
    const REUSED = MC.load('src/jobs.js', anchored(anchored(JS7, '{ if (this._standing(id)) leftE.push(', '{ /* RED: a held row counted whatever its start */ leftE.push(', 'K4: a reused number judged'), ' && !!this._standing(m), leftT = ', ', leftT = ', 'K4: …and said'), 'b6eabf-reused');
    const reuseScene = (Mod, tag) => { const st = { [Y7]: 4 }; return actScene(Mod, tag, { ...reused, pre: oneAsk, starts: st, onMark: (ctx) => { ctx.afterMark = () => { st[Y7] = 5; }; } }); };
    const k4u = await reuseScene(REAL7, 'reused'), k4ur = await reuseScene(REUSED, 'reused-red');
    ok(!k4u.sent.includes(6) && !(k4u.reply && k4u.reply.kill) && !/left running/.test(k4u.said), 'K4 A MARKED ROW WHOSE NUMBER IS NOW ANOTHER PROCESS is gone: not signalled, not counted «left running»', { sent: k4u.sent, reply: k4u.reply });
    ok(!!(k4ur.reply && k4ur.reply.kill && k4ur.reply.kill.held === 1) || /left running/.test(k4ur.said), 'RED (judged by its new start, in a copy): the stranger\'s unknown shape counted «left running» (the law above bites)', { reply: k4ur.reply });

    // B-54fd (主开发 r16510): WHAT AN ACT COULD NOT JUDGE IS ASKED ABOUT AGAIN, INSIDE ITS ONE BOUND. Found at a load of 55 in the law's own leg
    // (test-stop-hard-step §13b): the act asked once, was answered «not read» at once, and left the job's processes running with nearly all of
    // its twenty seconds unspent
    {
    const C7 = WR7 + 3, S7 = WR7 + 4;
    const ONEASK = copy7('more = first.length && this._shapePause(0, room()) ? this._askLeft(', 'more = false && first.length ? this._askLeft(', 'B-54fd: the act asks once', 'b54fd-oneask');
    // what the scene does inside a pause, by the count of the act's looks at what is left of its bound: 1 before the stage begins, 2 the pause before the
    // second ask, 3 the one before the third (a timer of its own: the act's turn that looked — its first pass's signals too — is over by then)
    // The pauses themselves are 5 ms here, at most three of them, while the bound has room for the shortest; a scene that takes no `quick` waits the act's own
    const quick = (at = {}) => (jm) => { const p0 = jm._shapePause.bind(jm); let n = 0; jm._shapePause = (r, room) => { const ms = r < 3 && p0(0, room) ? 5 : 0, f = ms ? at[++n] : null; if (f) setTimeout(f, 1); return ms; }; };
    // (i) «NOT READ» ONCE, THEN TRULY: judged and ended by identity, C under it too; nothing left, nothing said left; and what the first pass
    // could judge (S, outside the group) had its signal BEFORE any further ask — nothing is held back for what is unread
    const once = () => { const states = { [M7]: 'D' }, seen = {}; return { seen, o: { members: [[M7, WR7, WR7], [C7, M7, WR7], [S7, WR7, S7]], states, onAsk: (ctx, k) => { if (k === 1) ctx.afterAsk = () => { delete states[M7]; }; else if (!seen.sent) seen.sent = ctx.sent.slice(); } } }; };
    const o1 = once(), g1 = await actScene(REAL7, 'again', o1.o), g1r = await actScene(ONEASK, 'again-red', once().o);
    ok(g1.asks.length === 2 && g1.sentAt.slice().sort().join() === '1:5,3:5,4:5' && !g1.sent.includes('group:true') && !/left running/.test(g1.said) && /2 processes it could judge only when asked again \(sleep\)/.test(g1.said) && !(g1.reply && g1.reply.kill) && g1.dones[0].unjudged === 2 && g1.dones[g1.dones.length - 1].unjudged === 0,
      `B-54fd (i) «NOT READ» ONCE, THEN TRULY: asked about again inside the act's bound (${g1.asks.length} asks) — judged, ended by identity with what it started; nothing left, nothing said left (the first pass's count, 2, replaced)`, { asks: g1.asks, sent: g1.sent, dones: g1.dones, reply: g1.reply });
    ok(!!o1.seen.sent && o1.seen.sent.includes(4) && o1.seen.sent.includes('group:false') && !o1.seen.sent.includes(1), 'B-54fd (i) NOTHING IS HELD BACK for what is unread: what the first pass judged, and the wrapper, had their signals before the second ask', { before: o1.seen.sent });
    ok(g1r.asks.length === 1 && !g1r.sent.includes(1) && !g1r.sent.includes(3) && g1r.dones[0] && g1r.dones[0].unjudged === 2 && /2 processes not stopped/.test(g1r.said), 'RED (the act of before: one ask, in a copy): both left running with the bound unspent (the law above bites)', { asks: g1r.asks, sent: g1r.sent, dones: g1r.dones });
    // (ii) UNREAD TO THE END — M in D state for good, every other ask's child not even started: never signalled, nor C under it; the asks one at a
    // time, none begun past the bound; the words say how many, for how long, by how many asks, and which. RED: a copy that takes «not read» for
    // «no hub» when it asks again; CONTROL: the act of before says its one ask and the instant it took, never the bound
    const held2 = { from: [], busy: 0, most: 0 };
    const stuck = (tally = null) => ({ members: [[M7, WR7, WR7], [C7, M7, WR7]], states: { [M7]: 'D' }, deps: { killActMs: 900 }, pre: (jm) => { if (!tally) quick()(jm); const s0 = jm.d.shapeWalk.runImpl; jm.d.shapeWalk = { runImpl: async (c, a, o) => { if (!tally) return s0(c, a, o); tally.from.push(Date.now()); tally.busy++; tally.most = Math.max(tally.most, tally.busy); try { await new Promise((res) => setTimeout(res, 5)); return tally.from.length % 2 ? s0(c, a, o) : { unknown: true }; } finally { tally.busy--; } } }; } });
    const BLIND = MC.load('src/jobs.js', anchored(anchored(JS7, 'const hubs = this._hubTest(wrapper, { unknownAs: true }), sure = this._hubTest(wrapper, { unknownAs: false }), line = list()', 'const hubs = this._hubTest(wrapper, { unknownAs: false }), sure = this._hubTest(wrapper, { unknownAs: false }), line = list()', 'B-54fd: asked again, an unread shape read as «no hub»'), 'if (seen && x && x.v === 0 && !x.z && ', 'if (seen && ', 'B-54fd: …whatever the ask answered'), 'b54fd-blind');
    const g2 = await actScene(REAL7, 'stuck', stuck(held2)), g2b = await actScene(BLIND, 'stuck-blind', stuck()), g2r = await actScene(ONEASK, 'stuck-red', stuck());
    const saidOf = (r) => { const m = /2 processes not stopped: (?:their shape could not be read|they could not be judged) in ([\d.]+) s \((\d+) asks?; never killed blind\) — left running: sleep (\d+)[^,]*, sleep (\d+)/.exec(r.said); return m ? { s: Number(m[1]), asks: Number(m[2]), pids: `${m[3]},${m[4]}` } : null; };
    const w2 = saidOf(g2), spent2 = (g2.act.askEnd - g2.act.at) / 1000, w2r = saidOf(g2r);
    ok(held2.from.length >= 2 && held2.most === 1 && held2.from.every((x) => x <= g2.act.at + 800) && !g2.sent.includes(1) && !g2.sent.includes(3) && g2.sent.join() === 'group:false' && g2.dones[g2.dones.length - 1].unjudged === 2,
      `B-54fd (ii) UNREAD TO THE END is never signalled, nor what is under it: asked ${held2.from.length} times, one ask at a time, none begun past the act's bound — a child that could not be started is asked again like one that answered «not read»`, { from: held2.from.map((x) => x - g2.act.at), most: held2.most, sent: g2.sent, dones: g2.dones });
    ok(g2b.sent.includes(1), 'RED (asked again, an unread shape read as «no hub», in a copy): the member no ask could read is ended blind (the law above bites)', { sent: g2b.sent });
    ok(!!w2 && w2.asks === held2.from.length && Math.abs(w2.s - spent2) <= 0.11 && w2.pids === `${M7},${C7}`, `B-54fd (ii) ITS WORDS ARE TRUE: how many, how long, by how many asks, and which — «${(/2 processes not stopped[^—]*—[^;—|]*/.exec(g2.said) || [''])[0].trim()}»`, { said: w2, spent: spent2, asks: held2.from.length });
    ok(!!w2r && w2r.asks === 1 && w2r.s < 0.8, 'CONTROL (the act of before, in a copy): the same words tell its one ask and the instant it took — never the bound it did not spend', w2r);
    // (iii) A NUMBER WHOSE START CHANGES BETWEEN TWO ASKS is another process: M unread, then gone and its number a stranger's (a plain program, so
    // nothing but its start tells it): never taken in, never signalled, never said left. RED: a copy that asks again by the number alone
    const stranger = () => { const states = { [M7]: 'D' }, starts = {}; return { members: [[M7, WR7, M7]], states, starts, pre: quick({ 2: () => { delete states[M7]; starts[M7] = 9; } }) }; };
    const BYNUMBER = copy7("return q && q[0] !== 'Z' && Number(q[19]) === Number(m.starttime) ? q : null; }", "if (q && q[0] !== 'Z') m.starttime = Number(q[19]); return q; }   /* RED: by its number alone */", 'B-54fd: asked again by the number alone', 'b54fd-bynumber');
    const g3 = await actScene(REAL7, 'stranger', stranger()), g3r = await actScene(BYNUMBER, 'stranger-red', stranger());
    ok(!g3.sent.includes(1) && !/left running/.test(g3.said) && g3.dones[g3.dones.length - 1].unjudged === 0, 'B-54fd (iii) A NUMBER WHOSE START CHANGED BETWEEN TWO ASKS is another process: never signalled, not counted left', { asks: g3.asks, sent: g3.sent, dones: g3.dones });
    ok(g3r.sentAt.includes('1:9'), 'RED (asked again by its number alone, in a copy): the stranger under that number is ended (the law above bites)', { sent: g3r.sentAt });
    // (iv) A PARENT THAT ENDS UNREAD tells nothing of what it started: C, listed under M, is not judged by a chain M has left — left, and said. RED: a
    // copy that forgets the parents it could not read
    const orphan = () => { const states = { [M7]: 'D' }; const o = { members: [[M7, WR7, WR7], [C7, M7, WR7]], states, deps: { killActMs: 900 }, onAsk: (ctx) => { o.ctx = ctx; } }; o.pre = quick({ 2: () => { o.ctx.rows = [[C7, 1, WR7]]; } }); return o; };
    const FORGETS = copy7('      return !!r && r.v === 0 && (!here', '      if (!here && !(r && r.v === 0)) return true;   /* RED */\n      return !!r && r.v === 0 && (!here', 'B-54fd: a parent gone unread is taken for no hub', 'b54fd-forgets');
    const g4 = await actScene(REAL7, 'orphan', orphan()), g4r = await actScene(FORGETS, 'orphan-red', orphan());
    ok(!g4.sent.includes(3) && g4.dones[g4.dones.length - 1].unjudged === 1 && /1 process not stopped: it could not be judged in [\d.]+ s \(\d+ asks?; never killed blind\) — left running: sleep \d+ \(under one not read\)/.test(g4.said), 'B-54fd (iv) WHAT A PARENT THAT ENDED UNREAD HAD STARTED is never judged by the chain it left (that parent may have been a hub): left, and said so', { sent: g4.sent, dones: g4.dones });
    ok(g4r.sent.includes(3), 'RED (a parent gone unread is taken for no hub, in a copy): its child is ended as if nothing had been above it (the law above bites)', { sent: g4r.sent });
    // (v) ANOTHER PROGRAM SINCE ITS JUDGE (r11636) is asked about again too: M became a HUB by exec — read as one, never signalled, said as one; and
    // one that is another program at every ask is held to the bound and said by that reason. RED: a copy that never compares the names there
    const namesOf = (ctx) => { PI.commOf = (p) => { const m = ctx.rows.find(([q]) => q === Number(p)); return m ? m[3] || 'sleep' : null; }; };
    const becomes = () => { const shapes = {}; return { members: [[M7, WR7, WR7, 'sh']], shapes, onAsk: (ctx, k) => { if (k === 1) ctx.afterAsk = () => { shapes[M7] = true; ctx.rows = [[M7, WR7, WR7, 'node']]; }; } }; };
    const everNew = () => ({ members: [[M7, WR7, WR7, 'p0']], deps: { killActMs: 900 }, pre: quick(), onAsk: (ctx, k) => { namesOf(ctx); ctx.afterAsk = () => { ctx.rows = [[M7, WR7, WR7, `p${k}`]]; }; } });
    const NONAME = MC.load('src/jobs.js', anchored(anchored(JS7, 'if (cur && cur.comm !== seen.comm) {', 'if (false) {', 'B-54fd: the names not compared'), '(s.comm === undefined || PI.commOf(k) === s.comm)', 'true', 'B-54fd: a kept shape under any name'), 'b54fd-noname');
    const commOf0 = PI.commOf; let g5, g5e, g5r;
    try { g5 = await actScene(REAL7, 'becomes', becomes()); g5e = await actScene(REAL7, 'ever-new', everNew()); g5r = await actScene(NONAME, 'ever-new-red', everNew()); } finally { PI.commOf = commOf0; }
    ok(g5.asks.length === 2 && !g5.sent.includes(1) && !g5.sent.includes('group:true') && /left alone 1 process: a VibeSpace hub started inside the job/.test(g5.said) && !/left running/.test(g5.said), 'B-54fd (v) A MEMBER THAT BECAME A HUB by exec after its judge: asked about again, read as one — never signalled, said as one', { asks: g5.asks, sent: g5.sent });
    ok(g5e.asks.length >= 2 && !g5e.sent.includes(1) && g5e.dones[g5e.dones.length - 1].unjudged === 1 && /1 process not stopped: its program changed after it was judged \(never killed unjudged\) — left running: p\d+ \d+/.test(g5e.said) && !/could not be read/.test(g5e.said), 'B-54fd (v) ONE THAT IS ANOTHER PROGRAM AT EVERY ASK is held to the act\'s bound (never signalled), said by its own reason', { asks: g5e.asks, sent: g5e.sent, dones: g5e.dones });
    ok(g5r.sent.includes(1), 'RED (the names never compared when asked again, in a copy): judged by what it no longer is (the law above bites)', { sent: g5r.sent });
    const leftWords = (r) => REAL7.JobManager.prototype._actLeft(r), lw5 = [{ unjudged: 1 }, { unjudged: 1, execd: 1 }, { unjudged: 3, execd: 1 }, { unjudged: 2, under: 1 }, { unjudged: 1, asking: 1 }, { unjudged: 1, later: 1 }, { unjudged: 3, execd: 1, later: 1 }, { unjudged: 2, execd: 1, later: 1 }].map(leftWords);
    ok(/ is left running \(its shape could not be read: never killed blind\)$/.test(lw5[0]) && / is left running \(its program changed after it was judged: never killed blind\)$/.test(lw5[1]) && / are left running \(their shape could not be read, the program of 1 changed after it was judged: never killed blind\)$/.test(lw5[2]) && / are left running \(their shape or the shape of one above them was not read: never killed blind\)$/.test(lw5[3]) && / is left running for now \(its shape could not be read: never killed blind\) — asked about again$/.test(lw5[4]) && / is left running \(first seen since the last ask: never killed blind\)$/.test(lw5[5]) && / are left running \(their shape could not be read, the program of 1 changed after it was judged, 1 first seen since the last ask: never killed blind\)$/.test(lw5[6]) && / are left running \(the program of 1 changed after it was judged, 1 first seen since the last ask: never killed blind\)$/.test(lw5[7]), 'B-54fd (4) THE RUN\'s ROW AND THE REPLY give what is left its own reason: not read, one above it not read, another program since it was judged, or first seen since the last ask', lw5);
    // (vi) THE RUN's MARK WALK, THE SAME: X carries the mark, in D state when the walk reads it, readable a moment later — asked about again inside the
    // act's bound, judged, ended. RED: the mark judged by its one read
    const ONEMARK = copy7('leftE.length ? this._askLeft({ job, left: leftE,', 'false ? this._askLeft({ job, left: leftE,', 'B-54fd: the mark judged by one read', 'b54fd-onemark');
    const markD = () => { const states = { [X7]: 'D' }; return { members: [[M7, WR7, WR7]], marked: [[X7, 1]], states, pre: quick(), onMark: (ctx) => { ctx.afterMark = () => { delete states[X7]; }; } }; };
    const g6 = await actScene(REAL7, 'mark-again', markD()), g6r = await actScene(ONEMARK, 'mark-again-red', markD());
    ok(g6.sent.includes(5) && !/left running/.test(g6.said) && g6.dones.every((d) => d.unjudged === 0) && !(g6.reply && g6.reply.kill), 'B-54fd (vi) WHAT CARRIES THE RUN\'s MARK, «not read» at the walk and readable a moment later, is asked about again inside the act\'s bound: judged and ended, nothing said left', { sent: g6.sent, dones: g6.dones, reply: g6.reply });
    ok(!g6r.sent.includes(5), 'RED (the mark judged by its one read, in a copy): it is left running (the law above bites)', { sent: g6r.sent });
    // (vii) ONE BEGUN BETWEEN TWO ASKS UNDER A PARENT THAT ENDS UNREAD: D is listed under M, read as no hub, and M — never read — is gone when the
    // signals are due: what M was decides D, so D stays. RED: a copy that notes at no listing who stands above
    const D7 = WR7 + 8, U7 = WR7 + 9;
    const NOABOVE = copy7('          kin.note([...out.values()]);\n', '', 'B-54fd: nobody above noted at a listing', 'b54fd-noabove');
    const newcomer = () => { const o = { members: [[M7, WR7, WR7]], states: { [M7]: 'D' }, deps: { killActMs: 900 }, onAsk: (ctx, k) => { o.ctx = ctx; if (k === 2) ctx.afterAsk = () => { ctx.rows = [[D7, 1, WR7]]; }; } }; o.pre = quick({ 2: () => { o.ctx.rows = [...o.ctx.rows, [D7, M7, WR7]]; } }); return o; };
    const g7 = await actScene(REAL7, 'newcomer', newcomer()), g7r = await actScene(NOABOVE, 'newcomer-red', newcomer());
    ok(g7.asks.length >= 2 && g7.asks[1] === 2 && !g7.sent.includes(8) && g7.dones[g7.dones.length - 1].unjudged === 1 && /left running: sleep \d+ \(under one not read\)/.test(g7.said), 'B-54fd (vii) ONE BEGUN BETWEEN TWO ASKS whose parent ended unread is not judged by its own shape alone: left, and said so', { asks: g7.asks, sent: g7.sent, dones: g7.dones });
    ok(g7r.sent.includes(8), 'RED (nobody above noted at a listing, in a copy): what an unread parent began is ended blind to it (the law above bites)', { sent: g7r.sent });
    // (viii) THE SAME FOR WHAT CARRIES THE MARK: X and its parent U both unread at the walk, U ended since — before the walk's answer was taken, or in the
    // pause after it — and X readable again: X stays. RED: a copy whose marked rows know nobody above them
    const NOROW = copy7('kin.note([...marked, ...(marked.shapes || []).map((x) => ({ pid: x.pid, starttime: x.start, ppid: x.ppid || 0 }))]);', '', 'B-54fd: a marked row knows nobody above it', 'b54fd-norow');
    const markUnder = (early) => { const states = { [X7]: 'D', [U7]: 'D' }, marked = [[X7, U7], [U7, 1]], ends = () => { marked.length = 1; marked[0][1] = 1; delete states[X7]; }; return { members: [[M7, WR7, WR7]], marked, states, deps: { killActMs: 900 }, ...(early ? { pre: quick(), onMark: (ctx) => { ctx.afterMark = ends; } } : { pre: quick({ 2: ends }) }) }; };
    for (const early of [true, false]) {
      const at = early ? 'before the answer was taken' : 'in the pause after it', g8 = await actScene(REAL7, `mark-under-${early}`, markUnder(early)), g8r = await actScene(NOROW, `mark-under-red-${early}`, markUnder(early));
      ok(!g8.sent.includes(5) && g8.dones[g8.dones.length - 1].unjudged === 1 && /1 process carrying its run's mark not stopped: it could not be judged in [\d.]+ s \(\d+ asks?; never killed blind\) — left running: \S+ \d+ \(under one not read\)/.test(g8.said), `B-54fd (viii) WHAT CARRIES THE MARK under a parent that ended unread (${at}) is left, and said so`, { sent: g8.sent, dones: g8.dones });
      ok(g8r.sent.includes(5), `RED (a marked row knows nobody above it, in a copy; ${at}): it is ended though what stood above it was never read (the law above bites)`, { sent: g8r.sent });
    }
    // (ix) WHAT IS SAID LEFT IS THERE STILL: C, set apart when its parent M ended unread, ends too while S keeps the asking going. RED: a copy that never
    // looks again at what it set apart
    const NOWSTILL = ['still = (m) => !over.has(keyOf(m)) && !!this._standing(m)', 'still = (m) => !over.has(keyOf(m))', 'B-54fd: what is said left never looked at when it is said'];
    const STAYS = MC.load('src/jobs.js', anchored(anchored(JS7, '.filter((m) => !over.has(keyOf(m)) && same(m));', '.filter((m) => !over.has(keyOf(m)));', 'B-54fd: what was set apart never looked at again'), ...NOWSTILL), 'b54fd-stays');
    const apartEnds = () => { const o = { members: [[M7, WR7, WR7], [C7, M7, WR7], [S7, WR7, WR7]], states: { [M7]: 'D', [S7]: 'D' }, deps: { killActMs: 1100 }, onAsk: (ctx) => { o.ctx = ctx; } }; o.pre = quick({ 2: () => { o.ctx.rows = [[C7, 1, WR7], [S7, WR7, WR7]]; }, 3: () => { o.ctx.rows = [[S7, WR7, WR7]]; } }); return o; };
    const g9 = await actScene(REAL7, 'apart-ends', apartEnds()), g9r = await actScene(STAYS, 'apart-ends-red', apartEnds());
    ok(g9.dones[0].unjudged === 3 && g9.dones[g9.dones.length - 1].unjudged === 1 && new RegExp(`1 process not stopped: its shape could not be read in .* left running: \\S+ ${S7}(?!\\d)`).test(g9.said) && !g9.said.includes(String(C7)), 'B-54fd (ix) WHAT IS SAID LEFT IS THERE STILL: one set apart that ended since is counted no more', { dones: g9.dones });
    ok(g9r.dones[g9r.dones.length - 1].unjudged === 2, 'RED (what was set apart never looked at again, in a copy): one that ended is said left running (the law above bites)', { dones: g9r.dones });
    // (x) THE LATER COUNT TAKES THE FIRST ONE's PLACE, fewer as well as more: the run ENDED in between with the first pass's words, then nothing is left;
    // and a WRAPPER ALREADY GONE (the act's own signal did not go) — the reply says what is left at the end. RED: a copy that only ever counts up, and
    // only where that signal went
    const ONLYMORE = copy7('    act.r = { ...was, ...left };\n', '    if (!was.ok || (left.unjudged || 0) <= (was.unjudged || 0)) return;   /* RED: only ever more */\n    act.r = { ...was, ...left };\n', 'B-54fd: a count that only grows', 'b54fd-onlymore');
    const endsBetween = async (Mod, tag) => { let first = ''; const r = await actScene(Mod, tag, { ...once().o, pre: quick(), then: (ctx) => ctx.act.p.then(() => { ctx.run.endedAt = Date.now(); first = ctx.run.forced = `not stopped whole: its owner forced its stop — ${ctx.jm._actWords(ctx.act.r)}`; }) }); return { first, last: r.forced, sent: r.sent }; };
    const wrapperGone = (Mod, tag) => actScene(Mod, tag, { ...once().o, pre: (jm) => { quick()(jm); jm._verifyAlive = () => false; } });
    const g10 = await endsBetween(REAL7, 'ends-between'), g10w = await wrapperGone(REAL7, 'wrapper-gone'), g10r = await endsBetween(ONLYMORE, 'ends-between-red'), g10wr = await wrapperGone(ONLYMORE, 'wrapper-gone-red');
    ok(/; 2 processes it could not judge are left running for now \(their shape or the shape of one above them was not read: never killed blind\) — asked about again$/.test(g10.first) && /^stopped by force: its owner forced its stop — its wrapper was killed \([^;]*\)$/.test(g10.last), 'B-54fd (x) THE RUN ENDED BETWEEN THE FIRST COUNT AND THE LAST: its row said two left running for now, asked about again (what its owner was told at that end is true); once both are ended it says «stopped by force», nothing left', g10);
    ok(g10w.sent.join() === '4,1,3' && g10w.act.r.ok === false && g10w.act.r.unjudged === 0 && !(g10w.reply && g10w.reply.kill), 'B-54fd (x) A WRAPPER ALREADY GONE: the act\'s own signal did not go, what it left was judged and ended — the reply holds nothing back', { sent: g10w.sent, reply: g10w.reply });
    ok(/left running/.test(g10r.last) && !!(g10wr.reply && g10wr.reply.kill && g10wr.reply.kill.held === 2), 'RED (a count that only grows, in a copy): the row and the reply say two processes left running that were ended (the law above bites)', { last: g10r.last, reply: g10wr.reply });
    // (xi) THE MARK's WALK AND THE ASKING JUDGE BY ONE RECORD: D, begun by M and carrying the mark, was listed under M; M ended unread and the asking set D
    // apart; then the walk answers, D under the machine's first by now and itself no hub: D stays, said once. RED: the walk judges by the chain of now
    const askedOut = (ctx) => until(() => !!(ctx.act && ctx.act.done && !ctx.act.asking));   // the asking is over (it began before the act was done)
    const MARKNOW = copy7('if (up || kin.unread(keyOf(id)) || !stood.every(known)) {', 'if (up) {', 'B-54fd: a marked row judged by its chain of now', 'b54fd-marknow');
    const markLate = () => { const marked = [], o = { members: [[M7, WR7, WR7]], marked, states: { [M7]: 'D' }, deps: { killActMs: 900 }, onAsk: (ctx, k) => { o.ctx = ctx; if (k === 2) ctx.afterAsk = () => { ctx.rows = [[D7, 1, WR7]]; marked.push([D7, 1]); }; }, onMark: askedOut }; o.pre = quick({ 2: () => { o.ctx.rows = [...o.ctx.rows, [D7, M7, WR7]]; } }); return o; };
    const g11 = await actScene(REAL7, 'mark-late', markLate()), g11r = await actScene(MARKNOW, 'mark-late-red', markLate());
    ok(g11.asks[1] === 2 && !g11.sent.includes(8) && g11.dones[g11.dones.length - 1].unjudged === 1 && new RegExp(`left running: \\S+ ${D7} \\(under one not read\\)`).test(g11.said) && !/carrying its run's mark/.test(g11.said), 'B-54fd (xi) WHAT THE ASKING SET APART the mark\'s walk leaves too: its parent ended unread, whatever its chain says by then; said once', { sent: g11.sent, dones: g11.dones });
    ok(g11r.sent.includes(8), 'RED (a marked row judged by its chain of now, in a copy): ended after the asking had set it apart (the law above bites)', { sent: g11r.sent });
    // (xii) THE WHOLE CHAIN THE WALK SAW: X carries the mark under E under U, both of these unread and without it; U ends before the answer is taken and E can be
    // read again: X stays (U was never known). RED: the parents the walk's chains went on to not taken in
    const E7 = WR7 + 10;
    const NOCHAIN = copy7('ppid: x.ppid || 0 }))]);', 'ppid: 0 }))]);', 'B-54fd: a chain\'s own parents not taken in', 'b54fd-nochain');
    const markChain = () => { const states = { [E7]: 'D', [U7]: 'D' }, others = [[E7, U7], [U7, 1]]; return { members: [[M7, WR7, WR7]], marked: [[X7, E7]], others, states, deps: { killActMs: 900 }, pre: quick(), onMark: (ctx) => { ctx.afterMark = () => { others.length = 1; others[0][1] = 1; delete states[E7]; }; } }; };
    const g12 = await actScene(REAL7, 'mark-chain', markChain()), g12r = await actScene(NOCHAIN, 'mark-chain-red', markChain());
    ok(!g12.sent.includes(5) && g12.dones[g12.dones.length - 1].unjudged === 1 && /1 process carrying its run's mark not stopped: it could not be judged in/.test(g12.said), 'B-54fd (xii) A MARKED ROW KNOWS THE WHOLE CHAIN THE WALK SAW: one two above it that ended unread leaves it undecided though its parent was read since', { sent: g12.sent, dones: g12.dones });
    ok(g12r.sent.includes(5), 'RED (a chain\'s own parents not taken in, in a copy): ended though what stood two above it was never read (the law above bites)', { sent: g12r.sent });
    // (xiii) …AND THE WHOLE LISTING's: M began E, E began D, both met first by the second listing; M, never read, ends right after that tree read and before
    // any stat line after it: E and D stay. RED: a record of parents that is never climbed
    const NOCLIMB = copy7('{ out.add(p); next.push(p); }', '{ out.add(p); }', 'B-54fd: only a row\'s own parent, never the one above that', 'b54fd-noclimb');
    const lineage = () => { const o = { members: [[M7, WR7, WR7]], states: { [M7]: 'D' }, deps: { killActMs: 900 }, onAsk: (ctx) => { o.ctx = ctx; } }; o.pre = quick({ 2: () => { o.ctx.rows = [...o.ctx.rows, [E7, M7, WR7], [D7, E7, WR7]]; o.ctx.afterTree = () => { o.ctx.rows = [[E7, 1, WR7], [D7, E7, WR7]]; }; } }); return o; };
    const g13 = await actScene(REAL7, 'lineage', lineage()), g13r = await actScene(NOCLIMB, 'lineage-red', lineage());
    ok(g13.asks[1] === 3 && !g13.sent.includes(8) && !g13.sent.includes(10) && g13.dones[g13.dones.length - 1].unjudged === 2 && /2 processes not stopped: they could not be judged in/.test(g13.said), 'B-54fd (xiii) A ROW KNOWS THE WHOLE LISTING ABOVE IT: a grandparent that ended unread right after the tree read leaves both under it undecided', { asks: g13.asks, sent: g13.sent, dones: g13.dones });
    ok(g13r.sent.includes(8) && !g13r.sent.includes(10), 'RED (a record of parents never climbed, in a copy): the grandchild is ended, its own parent left (the law above bites)', { sent: g13r.sent });
    // (xiv) WHAT IS SAID LEFT STANDS WHEN IT IS SAID: C is set apart and the asking is over, C ends by itself, and only then the mark's walk answers. RED: the
    // asking's list taken as it was
    const GOES = copy7(...NOWSTILL, 'b54fd-goes');
    const goes = () => { const o = { members: [[M7, WR7, WR7], [C7, M7, WR7]], states: { [M7]: 'D' }, deps: { killActMs: 900 }, onAsk: (ctx) => { o.ctx = ctx; }, onMark: async (ctx) => { await askedOut(ctx); o.mid = ctx.act.r.unjudged; ctx.rows = []; } }; o.pre = quick({ 2: () => { o.ctx.rows = [[C7, 1, WR7]]; } }); return o; };
    const o14 = goes(), g14 = await actScene(REAL7, 'goes', o14), g14r = await actScene(GOES, 'goes-red', goes());
    ok(o14.mid === 1 && !g14.sent.includes(3) && g14.dones[g14.dones.length - 1].unjudged === 0 && !/left running/.test(g14.said) && !(g14.reply && g14.reply.kill), 'B-54fd (xiv) ONE SET APART THAT ENDED BY ITSELF before the mark\'s walk answered is not said left: in the log, on the row, in the reply', { mid: o14.mid, dones: g14.dones, reply: g14.reply });
    ok(g14r.dones[g14r.dones.length - 1].unjudged === 1 && /left running/.test(g14r.said), 'RED (the asking\'s list taken as it was, in a copy): a process that is gone is said left running (the law above bites)', { dones: g14r.dones });
    // WHAT AN ACT KNOWS OF ONE ABOVE IS ITS LAST READING, and an end is none
    // (xv) A PARENT THAT ENDED DURING THE FIRST ASK was never read either: M and C under it, neither read by it, M gone when it is over, C readable: C
    // stays. RED: (iv)'s copy
    const inFirst = () => { const states = { [M7]: 'D', [C7]: 'D' }; return { members: [[M7, WR7, WR7], [C7, M7, WR7]], states, deps: { killActMs: 900 }, pre: quick(), onAsk: (ctx, k) => { if (k === 1) ctx.afterAsk = () => { ctx.rows = [[C7, 1, WR7]]; delete states[C7]; }; } }; };
    const g15 = await actScene(REAL7, 'in-first', inFirst()), g15r = await actScene(FORGETS, 'in-first-red', inFirst());
    ok(!g15.sent.includes(3) && g15.dones[g15.dones.length - 1].unjudged === 1 && new RegExp(`left running: \\S+ ${C7} \\(under one not read\\)`).test(g15.said), 'B-54fd (xv) A PARENT THAT ENDED DURING THE FIRST ASK was never read: what it had started is left, and said so', { sent: g15.sent, dones: g15.dones });
    ok(g15r.sent.includes(3), 'RED (a parent gone unread is taken for no hub, in a copy): ended blind to it (the law above bites)', { sent: g15r.sent });
    // (xvi) A ZOMBIE WAS NOT READ: E, begun by M between two asks, began D and has ended when the shapes are read, not yet reaped (it answers «no hub» with
    // nothing of it read): D stays, M — read — is ended. And the same above what carries the mark. RED: a zombie taken for a reading
    const NOZOMBIE = copy7('        if (x.z) continue;   // it has ended', '        // RED: it has ended', 'B-54fd: a zombie taken for one read', 'b54fd-nozombie');
    const undead = () => { const states = { [M7]: 'D' }, o = { members: [[M7, WR7, WR7]], states, deps: { killActMs: 900 }, onAsk: (ctx, k) => { o.ctx = ctx; if (k === 1) ctx.afterAsk = () => { delete states[M7]; }; if (k === 2) { states[E7] = 'Z'; ctx.rows = [[M7, WR7, WR7], [E7, M7, WR7], [D7, 1, WR7]]; } } }; o.pre = quick({ 2: () => { o.ctx.rows = [...o.ctx.rows, [E7, M7, WR7], [D7, E7, WR7]]; } }); return o; };
    const undeadMark = () => ({ members: [[M7, WR7, WR7]], marked: [[X7, U7]], others: [[U7, 1]], states: { [U7]: 'Z' }, deps: { killActMs: 900 }, pre: quick() });
    const g16 = await actScene(REAL7, 'undead', undead()), g16r = await actScene(NOZOMBIE, 'undead-red', undead()), g16m = await actScene(REAL7, 'undead-mark', undeadMark()), g16mr = await actScene(NOZOMBIE, 'undead-mark-red', undeadMark());
    ok(g16.asks[1] === 3 && g16.sent.includes(1) && !g16.sent.includes(8) && g16.dones[g16.dones.length - 1].unjudged === 1 && new RegExp(`left running: \\S+ ${D7} \\(under one not read\\)`).test(g16.said), 'B-54fd (xvi) A ZOMBIE ABOVE ONE was never read as no hub: what it had started is left, and said so; the parent that was read is ended', { asks: g16.asks, sent: g16.sent, dones: g16.dones });
    ok(!g16m.sent.includes(5) && g16m.dones[g16m.dones.length - 1].unjudged === 1, 'B-54fd (xvi) …and above what carries the run\'s mark', { sent: g16m.sent, dones: g16m.dones });
    ok(g16r.sent.includes(8) && g16mr.sent.includes(5), 'RED (a zombie taken for one read, in a copy): both are ended though what stood above them was never read (the laws above bite)', { sent: g16r.sent, mark: g16mr.sent });
    // (xvii) AN ASK THAT WAS NOT ANSWERED TELLS NOTHING, so it takes nothing back: E, read as no hub under M (unread), ends after an ask whose child did not
    // start; then M is read: M and D — which E had begun — are ended, nothing is left. RED: a reading lost to that ask
    const NOLAST = copy7('        const mine = new Map();   // what THIS ask answers', '        for (const k of rows.keys()) { kin.read.delete(k); if (this._shapes) this._shapes.delete(k); }   /* RED */\n        const mine = new Map();   // what THIS ask answers', 'B-54fd: a reading lost to an ask not answered', 'b54fd-nolast');
    const unanswered = () => { const states = { [M7]: 'D' }, o = { members: [[M7, WR7, WR7]], states, deps: { killActMs: 1200 }, onAsk: (ctx) => { o.ctx = ctx; } }; o.pre = (jm) => { quick({ 2: () => { o.ctx.rows = [...o.ctx.rows, [E7, M7, WR7], [D7, E7, WR7]]; }, 4: () => { o.ctx.rows = [[M7, WR7, WR7], [D7, 1, WR7]]; } })(jm); const s0 = jm.d.shapeWalk.runImpl; let k = 0; jm.d.shapeWalk = { runImpl: (c, a, x) => { if (++k !== 3) return s0(c, a, x); delete states[M7]; return Promise.resolve({ unknown: true }); } }; }; return o; };
    const g17 = await actScene(REAL7, 'unanswered', unanswered()), g17r = await actScene(NOLAST, 'unanswered-red', unanswered());
    ok(g17.asks.join() === '1,3,2' && g17.sent.includes(1) && g17.sent.includes(8) && g17.dones[g17.dones.length - 1].unjudged === 0 && !/left running/.test(g17.said), 'B-54fd (xvii) AN ASK NOT ANSWERED takes no reading back: one read as no hub that ended after it leaves nothing undecided', { asks: g17.asks, sent: g17.sent, dones: g17.dones });
    ok(!g17r.sent.includes(8) && g17r.dones[g17r.dones.length - 1].unjudged === 1, 'RED (a reading lost to an ask not answered, in a copy): what it had started is left for good (the law above bites)', { sent: g17r.sent, dones: g17r.dones });
    // (xviii) AN ANSWER ASKED FOR EARLIER NEVER TAKES A LATER ONE's PLACE: the mark's walk, begun before the second ask, had read E (begun by M) and M as no
    // hub; that ask read neither; then the walk's answer comes: E stays. RED: the last answer to land is the one kept
    const NOTURN = copy7('(was.v === 1 || (was.turn > turn && x.v !== 1))', '(was.v === 1)', 'B-54fd: the last answer to land is kept', 'b54fd-noturn');
    const handed = (rows, shapes) => ({ started: true, code: 0, signal: null, stdout: JSON.stringify({ rows, scan: null, shapes }) + '\n', stderr: '' });   // a walk's answer as its child hands it
    const lateWalk = () => { const o = { members: [[M7, WR7, WR7]], states: { [M7]: 'D', [E7]: 'D' }, deps: { killActMs: 900 }, onAsk: (ctx, k) => { o.ctx = ctx; if (k === 3 && o.open) { o.open(handed([[E7, 5, M7]], [[E7, 5, 0, null, M7], [M7, 5, 0, null, WR7]])); return new Promise((res) => setTimeout(res, 1)); } } }; o.pre = (jm) => { quick({ 2: () => { o.ctx.rows = [...o.ctx.rows, [E7, M7, WR7]]; } })(jm); jm.d.markWalk = { runImpl: () => new Promise((res) => { o.open = res; }) }; }; return o; };
    const g18 = await actScene(REAL7, 'late-walk', lateWalk()), g18r = await actScene(NOTURN, 'late-walk-red', lateWalk());
    ok(g18.asks.length >= 3 && !g18.sent.includes(10) && !g18.sent.includes(1) && g18.dones[g18.dones.length - 1].unjudged === 2, 'B-54fd (xviii) AN ANSWER ASKED FOR EARLIER never takes a later one\'s place: what the later ask could not read is left, whatever a walk begun before it had read', { asks: g18.asks, sent: g18.sent, dones: g18.dones });
    ok(g18r.asks.length >= 3 && g18r.sent.includes(10), 'RED (the last answer to land is kept, in a copy): a shape read before a later ask could not read it judges it (the law above bites)', { sent: g18r.sent });
    // (xix) A HUB's IS SAID ONCE: the asking set D apart (M ended unread by it); the mark's walk, begun before, had read M as a hub: D is a hub's, left alone,
    // not «left running» beside it. RED: what the walk spared not taken off the asking's list
    const TWICESAID = copy7(', ...hubsM, ...asHub]), still = ', ']), still = ', 'B-54fd: a hub\'s said twice', 'b54fd-twicesaid');
    const hubsOne = () => { const o = { members: [[M7, WR7, WR7]], states: { [M7]: 'D' }, deps: { killActMs: 900 }, onAsk: (ctx, k) => { o.ctx = ctx; if (k === 2) ctx.afterAsk = () => { ctx.rows = [[D7, 1, WR7]]; }; } }; o.pre = (jm) => { quick({ 2: () => { o.ctx.rows = [...o.ctx.rows, [D7, M7, WR7]]; } })(jm); jm.d.markWalk = { runImpl: async () => { await askedOut(o.ctx); o.mid = o.ctx.act.r.unjudged; return handed([[D7, 5, M7]], [[D7, 5, 0, null, M7], [M7, 5, 1, null, WR7]]); } }; }; return o; };
    const o19 = hubsOne(), g19 = await actScene(REAL7, 'hubs-one', o19), g19r = await actScene(TWICESAID, 'hubs-one-red', hubsOne());
    ok(o19.mid === 1 && !g19.sent.includes(8) && /left alone 1 process: a VibeSpace hub started inside the job/.test(g19.said) && !/left running/.test(g19.said) && g19.dones[g19.dones.length - 1].unjudged === 0, 'B-54fd (xix) ONE UNDER A HUB THE MARK\'s WALK READ is said once, as a hub\'s, though the asking had set it apart', { mid: o19.mid, sent: g19.sent, dones: g19.dones });
    ok(/left alone 1 process/.test(g19r.said) && /left running/.test(g19r.said), 'RED (what the walk spared not taken off the asking\'s list, in a copy): the log says it twice, each its own way (the law above bites)', { dones: g19r.dones });
    // (xx) TWO ASKINGS OVER ONE PROCESS: D, begun by M between two asks and carrying the mark, is asked about by the tree's asking and by the mark's, each
    // begun while the other's ask is out; the mark's ask reads both: D is ended by it, before the tree's next ask. RED: what one asking sets aside is set
    // aside for every other (each refuses the other's answer, to the end)
    const ASIDE = MC.load('src/jobs.js', anchored(anchored(JS7, '        await this._within(this._askShapes([...rows.values()]', '        this._aside = this._walkTurns + 1;\n        await this._within(this._askShapes([...rows.values()]', 'B-54fd: an asking sets aside for all'),
      '.then((w) => { if (w.shapes) this._keepShapes(w.shapes, askedAt, turn);', '.then((w) => { if (turn < (this._aside || 0)) for (const x of w.shapes || []) x.v = -1;   /* RED: an answer asked for before it is refused */\n      if (w.shapes) this._keepShapes(w.shapes, askedAt, turn);', 'B-54fd: …an earlier ask\'s answer refused'), 'b54fd-aside');
    const queued = (o) => (jm) => { const a0 = jm._askShapes.bind(jm); o.queued = 0; jm._askShapes = (...x) => { o.queued++; return a0(...x); }; };   // an ask counts as begun when it is queued: one alone is out at a time
    const twoAsk = () => { const states = { [M7]: 'D' }, marked = [], o = { members: [[M7, WR7, WR7]], marked, states, onMark: () => new Promise((res) => { o.open = res; }), onAsk: async (ctx, k) => { o.ctx = ctx; if (k === 2) { o.open(); await until(() => o.queued >= 3); } if (k === 3) { await until(() => o.queued >= 4); delete states[M7]; } if (k === 4) { await new Promise((res) => setTimeout(res, 1)); o.at4 = ctx.sent.slice(); } } }; o.pre = (jm) => { quick({ 2: () => { o.ctx.rows = [...o.ctx.rows, [D7, M7, WR7]]; marked.push([D7, M7]); } })(jm); queued(o)(jm); }; return o; };
    const o20 = twoAsk(), o20r = twoAsk(), g20 = await actScene(REAL7, 'two-ask', o20), g20r = await actScene(ASIDE, 'two-ask-red', o20r);
    ok(!!o20.at4 && o20.at4.includes(8) && !o20.at4.includes(1) && g20.sent.includes(1) && g20.dones[g20.dones.length - 1].unjudged === 0 && !/left running/.test(g20.said), 'B-54fd (xx) TWO ASKINGS OVER ONE PROCESS refuse each other nothing: the ask that read it judges it, at once', { at4: o20.at4, asks: g20.asks, sent: g20.sent, dones: g20.dones });
    ok(!!o20r.at4 && !o20r.at4.includes(8), 'RED (set aside for every other, in a copy): read, and still not judged (the law above bites)', { at4: o20r.at4 });
    // (xxi) …NOR ANOTHER ROAD: the scope's kill asks about M (_shapeHeldIn) while this act's asking begins its next round over it: read, it answers «no hub»
    // and the scope is killed whole. RED: (xx)'s copy
    const otherRoad = () => { const states = { [M7]: 'D' }, o = { members: [[M7, WR7, WR7]], states, onAsk: async (ctx, k) => { if (k === 1) o.held = ctx.jm._shapeHeldIn([M7], Date.now() + 2500); if (k === 2) { await until(() => o.queued >= 3); delete states[M7]; } } }; o.pre = (jm) => { quick()(jm); queued(o)(jm); }; return o; };
    const o21 = otherRoad(), o21r = otherRoad(), g21 = await actScene(REAL7, 'other-road', o21), h21 = await o21.held; await actScene(ASIDE, 'other-road-red', o21r); const h21r = await o21r.held;
    ok(h21 === false && g21.sent.includes(1) && g21.dones[g21.dones.length - 1].unjudged === 0, 'B-54fd (xxi) ANOTHER ROAD\'s READING is refused nothing by an act that asks again: the scope\'s kill reads what it asked for', { held: h21, sent: g21.sent, dones: g21.dones });
    ok(h21r === 'unread', 'RED (set aside for every other, in a copy): the scope\'s kill is told «not read» of one that was (the law above bites)', { held: h21r });
    // (xxii) READ AS A HUB IN THIS ACT: the asking read M (ended) and E, begun by M and carrying the mark, as a hub; then the mark's walk answers, begun before,
    // with E as no hub: E stays, and what the hub keeps of E stays «a hub» for every other road. RED: a marked row judged by the last answer that landed;
    // …and the older «no hub» kept over it
    const OLDKEPT = ['if (was && was.v === 1 && x.v === 0 && turn < (was.turn || 0)) continue; ', '', 'B-54fd: an older «no hub» kept over a hub'];
    const OLDHUB = MC.load('src/jobs.js', anchored(anchored(JS7, 'if ([keyOf(id), ...stood].some(kin.hub)) {', 'if (stood.some(kin.hub)) {', 'B-54fd: a marked row\'s own reading as a hub not asked'), ...OLDKEPT), 'b54fd-oldhub'), KEPTOLD = copy7(...OLDKEPT, 'b54fd-oldkept');
    const hubSince = () => { const states = { [M7]: 'D' }, shapes = {}, o = { members: [[M7, WR7, WR7]], states, shapes, deps: { killActMs: 900 }, onAsk: (ctx) => { o.ctx = ctx; } }; o.kept = () => (o.ctx.jm._shapes.get(`${E7}:5`) || {}).v; o.pre = (jm) => { quick({ 2: () => { delete states[M7]; shapes[E7] = true; o.ctx.rows = [...o.ctx.rows, [E7, M7, WR7]]; } })(jm); jm.d.markWalk = { runImpl: async () => { await askedOut(o.ctx); return handed([[E7, 5, M7]], [[E7, 5, 0, null, M7], [M7, 5, 0, null, WR7]]); } }; }; return o; };
    const o22 = hubSince(), o22k = hubSince(), g22 = await actScene(REAL7, 'hub-since', o22), g22k = await actScene(KEPTOLD, 'hub-since-kept', o22k), g22r = await actScene(OLDHUB, 'hub-since-red', hubSince());
    ok(g22.asks.join() === '1,2' && g22.sent.includes(1) && !g22.sent.includes(10) && o22.kept() === 1 && /left alone 1 process: a VibeSpace hub started inside the job/.test(g22.said) && g22.dones[g22.dones.length - 1].unjudged === 0, 'B-54fd (xxii) ONE THIS ACT READ AS A HUB is never ended by the mark\'s walk, whatever a walk begun earlier had read; and the shape the hub keeps of it stays a hub\'s', { asks: g22.asks, sent: g22.sent, kept: o22.kept(), dones: g22.dones });
    ok(!g22k.sent.includes(10) && o22k.kept() === 0, 'RED (an older «no hub» kept over a hub, in a copy): this act spares it by its own record, but every other road reads it as none (the law above bites)', { sent: g22k.sent, kept: o22k.kept() });
    // …and for good: another walk begun before that one, which read it as a hub too, takes nothing of it. RED: the kept hub's turn falls with it
    const FALLS = copy7('x.v === 1 && was.turn > turn ? was.turn : turn;', 'x.v === 1 && was.turn > turn ? turn : turn;', 'B-54fd: a kept hub\'s turn falls', 'b54fd-falls');
    const threeWalks = (Mod) => { const jm = new Mod.JobManager({ dataDir: path.join(T, 'b54fd-three'), broadcast() { }, notifyUser() { return { ok: true }; }, log: () => { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [] }); try { for (const [v, turn] of [[1, 5], [1, 3], [0, 4]]) jm._keepShapes([{ pid: E7, start: 5, v }], Date.now(), turn); return jm._shapes.get(`${E7}:5`).v; } finally { try { jm.shutdown(); } catch { } } };
    const w22 = [threeWalks(REAL7), threeWalks(FALLS)].join();
    ok(w22 === '1,0', 'B-54fd (xxii) …AND STAYS ONE whichever older walks answer after it, with its RED (the kept turn falls, in a copy: an older «no hub» takes its place)', w22);
    ok(g22r.sent.includes(10), 'RED (…and its own reading not asked, in a copy): the hub is ended by the walk\'s older answer (the law above bites)', { sent: g22r.sent });
    // (xxiii) A NAME GOES WITH WHAT IS KNOWN, the act's record alone: one the first pass judged is known though its reading is older than the bound by now; one judged,
    // then listed as another program, and gone; one met by walks alone, seen as another program while it stood, and gone; a zombie of another name, an
    // older «no hub» after it: none of these three is known; one listed as a shell and read, by a walk begun since, as the program it had become, and gone:
    // known; one judged, looked at while a walk was out, and read by that walk as another program, and gone: not known. RED: the four lines undone, each
    // answer turned
    const record = (Mod) => {
      const jm = new Mod.JobManager({ dataDir: path.join(T, 'b54fd-record'), broadcast() { }, notifyUser() { return { ok: true }; }, log: () => { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [], killActMs: 900 }), keep = { statRest: PI.statRest, commOf: PI.commOf }, here = {}, [a, b, c, d, e, f] = [21, 22, 23, 24, 25, 26].map((n) => WR7 + n);
      const key = (p) => `${p}:5`, row = (p, comm) => ({ pid: p, starttime: 5, ppid: 1, comm }), no = (p, comm, more = {}) => ({ pid: p, start: 5, v: 0, comm, ...more });
      PI.statRest = (p) => (here[p] ? fakeStat('S', 1, 5) : null); PI.commOf = (p) => here[p] || null;
      try {
        const kin = jm._kin([WR7]), known = (p) => kin.known()(key(p));
        jm._keepShapes([no(a, 'sh')], Date.now() - 1000); jm._keepShapes([no(b, 'sh')]); here[a] = here[b] = 'sh'; kin.note([row(a, 'sh'), row(b, 'sh')]); kin.settle(key(a), 'sh', true); kin.settle(key(b), 'sh', true);
        const late = known(a); kin.note([row(b, 'node')]); delete here[b]; const renamed = known(b);
        kin.heard([no(c, 'sh')], 2); here[c] = 'node'; known(c); delete here[c]; const gone = known(c);
        kin.heard([no(d, 'node', { z: true })], 3); kin.heard([no(d, 'sh')], 2);
        kin.note([row(e, 'sh')]); kin.heard([no(e, 'node')], 4);
        jm._keepShapes([no(f, 'sh')]); here[f] = 'sh'; kin.note([row(f, 'sh')]); kin.settle(key(f), 'sh', true); jm._walkTurns = 5; known(f); kin.heard([no(f, 'node', { v: -1 })], 5); delete here[f];
        return [late, renamed, gone, known(d), known(e), known(f)].join();
      } finally { Object.assign(PI, keep); try { jm.shutdown(); } catch { } }
    };
    const NAMELESS = MC.load('src/jobs.js', anchored(anchored(anchored(anchored(JS7, 'const r = judged ? kept(k) : read.get(k);', 'const r = read.get(k);', 'B-54fd: judged, and too old by now'), 'if (j && readAs(j, names.get(k)) && !(r && r.comm !== undefined && !readAs(j, r.comm))) return true;', 'if (j) return true;', 'B-54fd: judged under any name'), '      named(k, name);   // it may end before it is met again\n', '', 'B-54fd: a name seen is forgotten'), '        if (x.z || turn > (namedAt.get(k) ?? -1)) named(', '        if (false) named(', 'B-54fd: a walk\'s name is forgotten'), 'b54fd-nameless');
    const g23 = record(REAL7), g23r = record(NAMELESS);
    ok(g23 === 'true,false,false,false,true,false', 'B-54fd (xxiii) WHAT AN ACT KNOWS OF ONE is known under the name it was judged or read by: judged and the bound over — known; another program since, listed, seen or as a zombie — not; read since its listing as what it had become — known; judged, then read as another by a walk that was out — not', g23);
    ok(g23r === 'false,true,true,true,false,true', 'RED (the four lines undone, in a copy): each answer turned (the law above bites)', g23r);
    // …and one that IS a hub itself: M, unread by every ask, is left; then the walk's answer has read it as one: said as a hub's, not «could not be read»
    const hubItself = () => { const o = { members: [[M7, WR7, WR7]], states: { [M7]: 'D' }, deps: { killActMs: 900 }, onAsk: (ctx) => { o.ctx = ctx; } }; o.pre = (jm) => { quick()(jm); jm.d.markWalk = { runImpl: async () => { await askedOut(o.ctx); o.mid = o.ctx.act.r.unjudged; return handed([[M7, 5, WR7]], [[M7, 5, 1, null, WR7]]); } }; }; return o; };
    const o19i = hubItself(), g19i = await actScene(REAL7, 'hub-itself', o19i), g19ir = await actScene(TWICESAID, 'hub-itself-red', hubItself());
    ok(o19i.mid === 1 && !g19i.sent.includes(1) && /left alone 1 process: a VibeSpace hub started inside the job/.test(g19i.said) && !/left running/.test(g19i.said) && g19i.dones[g19i.dones.length - 1].unjudged === 0, 'B-54fd (xix) …AND ONE THE WALK READ AS A HUB ITSELF, left unread by every ask before: said once, as a hub\'s', { mid: o19i.mid, sent: g19i.sent, dones: g19i.dones });
    ok(/left alone 1 process/.test(g19ir.said) && /left running/.test(g19ir.said), 'RED (the same copy): said twice, once as one that could not be read (the law above bites)', { dones: g19ir.dones });
    const PW = REAL7.JobManager.prototype, pend = [{ asking: 1 }, { markOut: true }, { asking: 1, markOut: true }].map((o) => PW._actPending({ r: { unjudged: 1 }, asking: 0, markOut: false, ...o }));
    ok(/never killed blind\); what it could not judge is asked about again — it goes on$/.test(pend[0]) && /never killed blind\); what carries its run's mark outside its group is still being judged — it goes on$/.test(pend[1]) && /asked about again, and what carries its run's mark outside its group is still being judged — it goes on$/.test(pend[2]), 'B-54fd (4) A REPLY AT THE BOUND names what is still out and nothing else: what is asked about again, the mark\'s walk, or both', pend);
    // (xxiv) A PARENT's NUMBER GIVEN OUT AGAIN: M, never read, ends, and its number goes to a process C itself begins, a plain one. What stood above C is M by
    // its number AND its start, and that one was never read: C stays, and nothing under M's number is signalled. RED: whoever has the number now answers for
    // the one that had it; …and the record itself: the start noted for a parent is the one met before, not a younger one's under the same number
    const BYNUM = copy7('out.add(p); next.push(p); } return [...out]; };', "out.add(p); next.push(p); } return [...out].map((x) => { const n = x.split(':')[0], st = PI.starttimeOf(Number(n)); return st == null ? x : `${n}:${st}`; }); };   /* RED: by its number alone */", 'B-54fd: one above kept by its number alone', 'b54fd-bynum');
    const givenAgain = () => { const states = { [M7]: 'D' }, starts = {}, o = { members: [[M7, WR7, WR7], [C7, M7, WR7]], states, starts, deps: { killActMs: 900 }, onAsk: (ctx) => { o.ctx = ctx; } }; o.pre = quick({ 2: () => { delete states[M7]; starts[M7] = 9; o.ctx.rows = [[C7, 1, WR7], [M7, C7, WR7]]; } }); return o; };
    const g24 = await actScene(REAL7, 'given-again', givenAgain()), g24r = await actScene(BYNUM, 'given-again-red', givenAgain());
    ok(!g24.sentAt.length && g24.sent.includes('group:false') && g24.dones[g24.dones.length - 1].unjudged === 1 && new RegExp(`left running: \\S+ ${C7} \\(under one not read\\)`).test(g24.said), 'B-54fd (xxiv) A PARENT IS KEPT BY ITS NUMBER AND ITS START: its number given out again to a plain process says nothing of the one that ended unread — what that one had started is left, and said so', { sent: g24.sentAt, dones: g24.dones });
    ok(g24r.sentAt.includes('3:5'), 'RED (one above kept by its number alone, in a copy): the number\'s new holder answers for the one that was never read, and its child is ended (the law above bites)', { sent: g24r.sentAt });
    const notedAs = (Mod) => {
      const jm = new Mod.JobManager({ dataDir: path.join(T, 'b54fd-noted'), broadcast() { }, notifyUser() { return { ok: true }; }, log: () => { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [] }), stat0 = PI.statRest, P = WR7 + 31, Q = WR7 + 32;
      PI.statRest = (p) => (Number(p) === P ? fakeStat('S', 1, 9) : null);
      try { const kin = jm._kin([WR7]); kin.note([{ pid: P, starttime: 3, ppid: 1, comm: 'sh' }]); kin.note([{ pid: Q, starttime: 5, ppid: P, comm: 'sh' }]); return kin.above(`${Q}:5`).map((k) => k.split(':')[1]).join(); } finally { PI.statRest = stat0; try { jm.shutdown(); } catch { } }
    };
    const YOUNGER = copy7('at = q && old(Number(q.starttime)) ? Number(q.starttime) : ', 'at = q ? Number(q.starttime) : ', 'B-54fd: a parent younger than its child', 'b54fd-younger'), w24 = [notedAs(REAL7), notedAs(YOUNGER)].join();
    ok(w24 === '3,9', 'B-54fd (xxiv) …A PARENT IS NO YOUNGER THAN ITS CHILD: the start noted is the one met before, with its RED (the number\'s holder of now noted, in a copy)', w24);
    // (xxv) THE PAUSE, by itself: doubled to its longest; nought where the bound holds no ask after it (a copy that never answers nought hangs the scenes above)
    const pauses = (Mod) => { const f = (r, room) => Mod.JobManager.prototype._shapePause(r, room); return [f(0, 3000), f(1, 3000), f(2, 3000), f(3, 3000), f(4, 3000), f(0, 301), f(0, 300), f(4, 701), f(4, 700), f(0, -1)].join(); };
    const NEVERNOUGHT = copy7('return room > ms + SHAPE_ROOM_MS ? ms : 0; }', 'return ms; }', 'B-54fd: a pause whatever the room', 'b54fd-nevernought'), w25 = pauses(REAL7), w25r = pauses(NEVERNOUGHT);
    ok(w25 === '100,200,400,500,500,100,0,500,0,0', 'B-54fd (xxv) THE PAUSE before a further ask: 100, 200, 400, 500, 500 ms; nought once the bound has no room for the pause and an ask after it', w25);
    ok(w25r === '100,200,400,500,500,100,100,500,500,100', 'RED (a pause whatever the room, in a copy): never nought — the asking would not end (the law above bites)', w25r);
    // (xxvi) THE PRESS's REPLY AT THE BOUND, WHILE AN ASK IS OUT: the second ask's child never answers, nor does the mark's walk, before the reply went. The reply
    // goes at the act's bound, not later; the ask was given up inside it, so the reply says «left running», and only the walk is still out. RED: a reply that
    // waits for the last answer whatever the bound, and an ask never given up (one copy: `before`, the reply went before an answer was let come; `asking`, how
    // many were still being asked about at that moment)
    const unheard = (bound, ms) => { const o = { members: [[M7, WR7, WR7]], states: { [M7]: 'D' }, deps: { killActMs: bound }, pre: (jm) => { jm._shapePause = (r) => (r ? 0 : 5); }, let: false, before: false, asking: -1 }; const gate = new Promise((res) => { o.open = () => { o.let = true; o.asking = o.ctx.act.asking; clearTimeout(o.tm); res(); }; }); o.tm = setTimeout(() => o.open(), ms); o.replied = () => { o.before = !o.let; if (!o.let) o.open(); }; o.onAsk = (ctx, k) => { o.ctx = ctx; return k === 2 ? gate : null; }; o.onMark = () => gate; return o; };
    const UNBOUND = MC.load('src/jobs.js', anchored(anchored(JS7, 'const tm = setTimeout(resume, Math.max(0, act.at + (this.d.killActMs ?? KILL_ACT_MS) - now()));', 'const tm = setTimeout(resume, 60000);   /* RED: no bound */', 'B-54fd: a reply with no bound'), 'await this._within(this._askShapes([...rows.values()].map((m) => m.pid), now() + room(), asked), room());', 'await this._askShapes([...rows.values()].map((m) => m.pid), now() + 60000, asked);   /* RED */', 'B-54fd: an ask never given up'), 'b54fd-unbound');
    const o26 = unheard(600, 8000), g26 = await actScene(REAL7, 'unheard', o26), o26r = unheard(300, 450), g26r = await actScene(UNBOUND, 'unheard-red', o26r), k26 = (g26.reply && g26.reply.kill) || {};
    ok(o26.before && o26.asking === 0 && g26.replyMs >= 590 && k26.pending === true && k26.held === 1 && /^1 process it could not judge is left running \(its shape could not be read: never killed blind\); what carries its run's mark outside its group is still being judged — it goes on$/.test(k26.words || '') && !g26.sentAt.length, `B-54fd (xxvi) A PRESS IS ANSWERED AT THE ACT's BOUND (600 ms here: ${g26.replyMs} ms) though an ask was never answered: the ask given up inside the bound, what it left said, and only what is still out named (it went before either answer was let come)`, { ms: g26.replyMs, before: o26.before, asking: o26.asking, kill: g26.reply && g26.reply.kill });
    ok(!o26r.before && o26r.asking === 1, 'RED (a reply with no bound, an ask never given up, in one copy): past the bound the reply still waits and the ask is still out (the two laws above bite)', { ms: g26r.replyMs, before: o26r.before, asking: o26r.asking });
    // (xxvii) ONE CAUSE, ONE WORD: D, begun by M after the last ask, is «first seen since the last ask» in the log, on the row and in the reply; and what a person does
    // with what was left is said, once. RED: D counted under «one above it not read», and nothing said of what to do
    const HAND = " + (leftT.length || leftM.length ? ' — what is left can be ended by hand, by its number, if it is yours and no VibeSpace hub' : '')";
    const TWOWORDS = MC.load('src/jobs.js', anchored(anchored(JS7, "l.filter((m) => m.why === 'under').length, later: l.filter((m) => m.why === 'new').length })", "l.filter((m) => m.why === 'under' || m.why === 'new').length })", 'B-54fd: first seen since the last ask, counted under'), HAND, '', 'B-54fd: what a person does with it'), 'b54fd-twowords');
    const begunLast = () => ({ members: [[M7, WR7, WR7]], states: { [M7]: 'D' }, deps: { killActMs: 900 }, pre: (jm) => { jm._shapePause = (r) => (r ? 0 : 5); }, onAsk: (ctx, k) => { if (k === 2) ctx.afterAsk = () => { ctx.rows = [...ctx.rows, [D7, M7, WR7]]; }; } });
    const g27 = await actScene(REAL7, 'begun-last', begunLast()), g27r = await actScene(TWOWORDS, 'begun-last-red', begunLast()), k27 = (r) => ((r.reply && r.reply.kill) || {}).words || '';
    ok(/^2 processes it could not judge are left running \(their shape could not be read, 1 first seen since the last ask: never killed blind\)$/.test(k27(g27)) && new RegExp(`left running: \\S+ ${M7}, \\S+ ${D7} \\(first seen since the last ask\\) — what is left can be ended by hand, by its number, if it is yours and no VibeSpace hub( \\||$)`).test(g27.said) && !g27.sentAt.length, 'B-54fd (xxvii) ONE CAUSE, ONE WORD: what was first seen since the last ask is said so in the log, on the row and in the reply; and the log says what a person does with what is left', { reply: k27(g27), said: g27.said.slice(-300) });
    ok(/ or the shape of one above them was not read/.test(k27(g27r)) && !/by hand/.test(g27r.said), 'RED (counted as under one not read, and nothing said of what to do, in a copy): the reply gives a reason that is not the log\'s (the law above bites)', { reply: k27(g27r) });
    // …and where the mark's walk met D after that, and its own asking asked about D once more (M above it still unread), D is said by what that one read. RED: the
    // tree's older reason kept
    const OLDWHY = copy7(".map((m) => (m.why === 'new' && mr.left.find((x) => keyOf(x) === keyOf(m))) || m), inT", ', inT', 'B-54fd: first seen since the last ask, though asked about after it', 'b54fd-oldwhy');
    const metLater = () => { const marked = [], o = begunLast(); return { ...o, marked, onMark: async (ctx) => { await askedOut(ctx); marked.push([D7, M7]); } }; };
    const g27m = await actScene(REAL7, 'met-later', metLater()), g27mr = await actScene(OLDWHY, 'met-later-red', metLater());
    ok(g27m.asks.join() === '1,1,1' && /^2 processes it could not judge are left running \(their shape or the shape of one above them was not read: never killed blind\)$/.test(k27(g27m)) && new RegExp(`${D7} \\(under one not read\\)`).test(g27m.said) && !/first seen since/.test(g27m.said) && !g27m.sentAt.length, 'B-54fd (xxvii) …ONE THE MARK\'s ASKING ASKED ABOUT SINCE is said by what that ask read', { asks: g27m.asks, reply: k27(g27m) });
    ok(/1 first seen since the last ask/.test(k27(g27mr)), 'RED (the tree\'s older reason kept, in a copy): said unasked though it was asked about (the law above bites)', { reply: k27(g27mr) });
    const LW = REAL7.JobManager.prototype, w27 = [LW._leftWords([{ pid: 11, comm: 'sh', why: 'unread' }], { n: 0, from: 0, end: 0 }), LW._leftWords(Array.from({ length: 10 }, (_, i) => ({ pid: 11 + i, comm: 'sh', why: 'unread' })), { n: 2, from: 0, end: 1500 })];
    ok(w27[0] === '; 1 process not stopped: its shape could not be read in 0.00 s (no ask: its bound left no time for one; never killed blind) — left running: sh 11' && w27[1] === `; 10 processes not stopped: their shape could not be read in 1.5 s (2 asks; never killed blind) — left running: ${[11, 12, 13, 14, 15, 16, 17, 18].map((n) => `sh ${n}`).join(', ')} and 2 more`, 'B-54fd (4) THE LOG\'s WORDS where no ask was made, and for more than eight', w27);
    // (xxviii) THE HUB's LOOP UNDER AN ASKING (主开发 r16626 (e)): three hundred made-up processes, never readable — fifty under the wrapper, five under each — asked
    // about again twice. A read of a process's line is one real read of THIS suite's own stat line (three for each process a tree read lists: its threads, its
    // children, its line); a turn is everything the loop ran before it came round again; the child's own work is not the hub's (its answer is handed). A machine's
    // speed is no law: what is pinned is how many reads a turn makes for each one left, and how many trees one listing reads; the time is said on the last line
    const crowd = async (Mod, tag, weigh = true) => {
      const tops = Array.from({ length: 50 }, (_, i) => WR7 + 100 + i * 6), rows = tops.flatMap((p) => [[p, WR7, WR7], ...Array.from({ length: 5 }, (_, j) => [p + 1 + j, p, WR7])]), up = new Map(rows.map(([p, pp]) => [p, pp]));
      const worst = { first: { ms: 0, cpu: 0, reads: 0 }, again: { ms: 0, cpu: 0, reads: 0 } }, commOf0 = PI.commOf; let phase = 'first', turn = null, trees = 0;
      const read = (n = 1) => {
        if (!turn) { turn = { of: worst[phase], t: performance.now(), c: process.cpuUsage(), n: 0 }; setImmediate(() => { const c = process.cpuUsage(turn.c), w = turn.of; w.ms = Math.max(w.ms, performance.now() - turn.t); w.cpu = Math.max(w.cpu, (c.user + c.system) / 1000); w.reads = Math.max(w.reads, turn.n); turn = null; }); }
        for (let i = 0; i < n; i++) { turn.n++; if (weigh) fs.readFileSync('/proc/self/stat', 'utf8'); }
      };
      const pre = (jm) => {
        PI.statRest = (p) => { read(); const u = up.get(Number(p)); return u ? fakeStat('D', u, 5) : null; };
        PI.starttimeOf = (p) => { read(); return up.has(Number(p)) ? 5 : null; };
        PI.commOf = (p) => { read(); return up.has(Number(p)) ? 'sleep' : null; };
        PI.keptByChain = (p, k, o = {}) => { for (let q = Number(p), hop = 0; q > 1 && hop < 64; hop++) { if (o.stop && o.stop.has(q)) return false; read(); if (o.isRoot && o.isRoot(q)) return true; q = up.get(q) || 0; } return false; };
        PI.treeOf = (roots) => { const l = [].concat(roots).map(Number), of = l.includes(WR7) ? rows : rows.filter(([, pp]) => l.includes(pp)); if (!l.includes(WR7)) trees = Math.max(trees, l.length); read(2 * l.length + 3 * of.length); return Object.assign(of.map(([pid, ppid, pgid]) => ({ pid, starttime: 5, bootId: 'b', comm: 'sleep', pgid, ppid })), { cut: false, pruned: 0 }); };
        jm._shapePause = (r) => { phase = 'again'; return r < 2 ? 5 : 0; };
        jm.d.shapeWalk = { runImpl: (c, a) => new Promise((res) => setTimeout(() => res(handed([], firstsOf(a).map((p) => [p, 5, -1, null, up.get(p) || 0]))), 1)) };
      };
      try { const g = await actScene(Mod, tag, { members: rows, deps: { killActMs: 20000 }, pre }); return { g, worst, trees }; } finally { PI.commOf = commOf0; }
    };
    const ALLTREES = copy7('PI.treeOf(tops.slice(0, SHAPE_TREES), ', 'PI.treeOf(tops, ', 'B-54fd: every tree read at one listing', 'b54fd-alltrees');
    const c28 = await crowd(REAL7, 'crowd'), c28r = await crowd(ALLTREES, 'crowd-red', false), said28 = (w) => `${w.ms.toFixed(0)} ms (${w.cpu.toFixed(0)} ms of the processor), ${w.reads} reads`;
    LOOPED = `the longest turn of the hub's loop over 300 processes left: ${said28(c28.worst.again)}; of the act's first pass: ${said28(c28.worst.first)}`;
    ok(c28.g.dones[c28.g.dones.length - 1].unjudged === 300 && !c28.g.sentAt.length && c28.worst.again.reads > 300 && c28.worst.again.reads <= 15 * 300 && c28.trees === 32 && /its tree was read only in part/.test(c28.g.said), `B-54fd (xxviii) THE HUB's LOOP UNDER AN ASKING: at most fifteen reads a turn for each one left, 32 trees a listing — ${LOOPED}`, { worst: c28.worst, trees: c28.trees });
    ok(c28r.trees === 50, 'RED (every tree read at one listing, in a copy): fifty of them in one turn (the law above bites)', { worst: c28r.worst.again, trees: c28r.trees });
    }

    // K6 (a) THE ACT's OWN RUN: a remembered start makes a new run while the act's ask is out — the mark walk after the act still walks THE
    // ACT's run's mark. RED: a copy reading the job's last run after the await
    const newRun = (ctx, k) => { if (k === 1) ctx.job.runs.push({ startedAt: T7 + 999 }); };
    const LASTRUN = copy7('    const run0 = run || (job.runs && job.runs[job.runs.length - 1]);   // the follow\'s K6 (主开发 r11626): the act\'s OWN run, read before any await\n', '    const run0 = { get startedAt() { return job.runs[job.runs.length - 1].startedAt; } };   /* RED: the job\'s last run, read after the await */\n', 'K6: the last run re-read', 'b6eabf-lastrun');
    const k6a = await actScene(REAL7, 'own-run', { members: [[M7, WR7, WR7]], onAsk: newRun }), k6ar = await actScene(LASTRUN, 'own-run-red', { members: [[M7, WR7, WR7]], onAsk: newRun });
    ok(k6a.marks.join() === `VIBESPACE_JOB_RUN=jb-b6eabf-own-run:${T7}`, 'K6 THE ACT\'s OWN RUN: a new run made while the act\'s ask was out — the mark walk walks the act\'s run\'s mark', { marks: k6a.marks });
    ok(k6ar.marks.join() === `VIBESPACE_JOB_RUN=jb-b6eabf-own-run-red:${T7 + 999}`, 'RED (the job\'s last run read after the await, in a copy): the walk looks for the new run\'s mark (the law above bites)', { marks: k6ar.marks });
    // K6 (b) A PRESS WHILE AN ACT RUNS JOINS IT — answered when it is done, with its own words (`joined`). RED: this tip's line (the press dropped)
    const joinThen = async (ctx) => { ctx.jm._killAct(ctx.job, ctx.run, { pid: WR7, starttime: 1 }, false, (x, o = {}) => ctx.dones.push({ unjudged: (x && x.unjudged) || 0, late: !!o.late, joined: !!o.joined })); };
    const DROPS = copy7('    if (cur && cur.run === run && !cur.done) { if (onDone) cur.joined.push(onDone); this._killWhose(job, run); return true; }\n', '    if (cur && cur.run === run && !cur.done) return true;   /* RED: a press while an act runs is dropped */\n', 'K6: the joined press dropped', 'b6eabf-drops');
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
    const BYPID = MC.load('src/jobs.js', anchored(anchored(JS7, 'const k = `${x.pid}:${x.start}`, was = m.get(k);', 'const k = `${x.pid}`, was = m.get(k);', 'K2: kept by number alone'), "this._shapes.get(`${k}:${st}`)", 'this._shapes.get(`${k}`)', 'K2: read by number alone'), 'b6eabf-bypid');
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
    const k1z = MW.walkAnswer(['', '0', '0', '104,106', PR, '--shapes-only'], PI).shapes.map((x) => x[5] === 1).join();
    ok(k1z === 'true,false', 'K1 A ZOMBIE is handed as one (B-54fd: it has ended — nothing of it was read, what it started may stand), a plain program is not', k1z);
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
console.log(`\n${pass} passed, ${fail} failed${LOOPED ? `, ${LOOPED}` : ''}`);
process.exit(fail ? 1 : 0);
