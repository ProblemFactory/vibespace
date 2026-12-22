#!/usr/bin/env node
// test-stop-rung — B-d8f4 (lane bl-jobs, 2026-11-21; moved out of test-stop-tree for its fast bound): a task's stop on the GROUP RUNG
// (no scope) — its counts and its words, on the REAL wrapper and engine: no /proc placed (two errnos), the drain's early return, an
// escapee that ignores SIGTERM, a signal that does not land (EPERM, placed), the engine's mark kill over a stubbed scan.
// (the header below is test-stop-tree's: the same helpers) src/proc-identity.js childTreeOf /
// treeOf read the tree under a root by the PARENT CHAIN (the children lists: the tree's own cost, synchronous) BEFORE the first
// signal; endTree ends members through the identity-checked signal, the grace, the hard signal; treeLine says it. The doors: a
// job's stop through its WRAPPER's one table (data/bin/job-wrapper.js carries childTreeOf as a SHIPPED TWIN — pinned here), the
// engine's SIGKILL of a force stop / its kill step (_killTree), a local conversation's kill (ws-handler, survivors only).
// FAST, in-process: every process is this suite's own child (sh, sleep, setsid, env, timeout, flock), each ended at exit.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { inProcessWalker } from './lib/mark-walk-in-process.mjs';
import { gitEnvFrom } from './git-env.mjs';   // §14: the census lists the TRACKED files   // B-d8f4 (9): the engine's mark walk left the hub's loop — this suite's membersOf stub answers it in-process
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new Error('ok(condition, name): the name is no string — a swapped call'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 5000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(20); } return !!(await fn()); };
const mine = [];   // every identity this suite made or found under its own children — ended at exit, by identity
const endMine = () => { for (const id of mine) { try { if (id) PI.signalIdentity(id, 'SIGKILL'); } catch { } } };
process.on('exit', endMine);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { endMine(); process.exit(1); });
const have = (cmd) => spawnSync('sh', ['-c', `command -v ${cmd}`]).status === 0;
const TOOLS = ['setsid', 'timeout', 'env', 'flock'].filter((c) => !have(c));
if (TOOLS.length) { console.log(`SKIP (by name): this machine has no ${TOOLS.join(', ')}`); process.exit(0); }
const D = scratch('stop-rung'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
process.on('exit', () => { try { fs.rmSync(D, { recursive: true, force: true }); } catch { } });
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const MJ = mutantCopies('stop-rung', ROOT);
import { stopScenes } from './lib/stop-scenes.mjs';
const { jobScene, timed, escScene, settleOn, quietOrGone, expired } = stopScenes({ D, mine, ROOT });
// B-6eab: a fake process's stat line after its comm (state, its parent at [1], its start at [19]) — what the walk's stand-in reads shapes by
const fakeStat = (state, ppid, start) => { const r = new Array(20).fill('0'); r[0] = state; r[1] = String(ppid); r[19] = String(start); return r; };

console.log('§1 B-d8f4 — the group rung\'s counts and words (the scenes run together)');
{
  // B-d8f4 (10): WHERE THERE IS NO /proc the sweep cannot run — said in the job's log, never silent. The absence is PLACED in a copy: its
  // escapee scan lists a /proc path that does not exist (every other /proc read of the wrapper stays real). CONTROL: the copy without the line
  const NP = "  try { ents = fs.readdirSync('/proc').filter((e) => /^\\d+$/.test(e))";
  const noProc = anchored(WRAP, NP, "  try { ents = fs.readdirSync('/proc/b-d8f4-none').filter((e) => /^\\d+$/.test(e))", 'd8f4-no-proc');
  const noList = anchored(WRAP, NP, "  try { ents = fs.readdirSync('/proc/self/stat').filter((e) => /^\\d+$/.test(e))", 'd8f4-no-list');   // r902: the OTHER branch — a listing that fails with another errno (placed: ENOTDIR)
  const NPW = "    if (o && o.none && stopping && !saidNone) {";
  const noProcSilent = anchored(noProc, NPW, "    if (false) {", 'd8f4-no-proc-silent');
  // r902: the drain's early returns — nothing alive at the drain (a tree member in a group of its own that the stop step's SIGTERM ended at
  // once: a bare sleep has no handler), and the exit record still counts what the stop reached. CONTROL: the fold cut (the release's returns)
  const foldScene = timed(async (wrapperText, tag) => jobScene(wrapperText, tag, { argv: ['sh', '-c', 'setsid sleep 337 & wait'],
    ready: (tree) => tree.some((m) => m.comm === 'sleep'),
    before: ({ jm }) => { const job = [...jm.jobs.values()][0]; return { after: async () => ({ left: (job && job.runs[job.runs.length - 1] || {}).left || null }) }; } }));
  const FOLD = "  if (!left.length && !out.length && !stepReached.length) return {};";
  const foldCut = anchored(WRAP, FOLD, "  if (!left.length && !out.length) return {};   /* MUTANT: the release's early return */", 'd8f4-fold-cut');
  // B-d8f4 UNIT 2 — (8)'s legs on the REAL wrapper, a 400 ms grace (the engine's seam: memorySample.stopMs)
  const GRACE = { memorySample: { stopMs: 400 } };
  // (8a) THE KILL PASS'S OWN FILTER: an escapee of this run that IGNORES the polite signal (SIG_IGN survives its exec) — the stop step's
  // SIGTERM does nothing, the drain waits the grace, the kill pass ends it (killed: counted outside). CONTROL: the kill pass without its
  // escapees (the filter cut) — it is left running
  const deafScene = timed(async (wrapperText, tag) => {
    const E = path.join(D, tag, 'deaf.pid');
    return jobScene(wrapperText, tag, { deps: GRACE, argv: ['sh', '-c', `(setsid sh -c 'trap "" TERM; echo $$ > ${JSON.stringify(E)}; exec sleep 343' &); sleep 344 & wait`],
      ready: () => fs.existsSync(E) && Number(fs.readFileSync(E, 'utf8').trim()) > 1,
      before: ({ jm }) => { const id = PI.identityOf(Number(fs.readFileSync(E, 'utf8').trim())); mine.push(id); const job = [...jm.jobs.values()][0];
        return { after: async () => { await settleOn(id, `${tag}: the deaf escapee`); const alive = PI.aliveIdentity(id) === true; if (alive) PI.signalIdentity(id, 'SIGKILL'); return { alive, left: (job.runs[job.runs.length - 1] || {}).left || null }; } }; } });
  });
  const KF = "    const esc = mine ? rawE : taskStop ? rawE.filter(ours) : [];";
  const killFilterCut = anchored(WRAP, KF, "    const esc = mine ? rawE : [];   /* MUTANT: the kill pass without this run's escapees */", 'd8f4-kill-filter');
  // (unit 1's round, lens 1) A SIGTERM THAT DID NOT LAND (EPERM) never makes a process «reached»: PLACED in a copy — both its signals to
  // the re-parented escapee throw EPERM (the pid is read from the scene's own file). It is left running, said «not stopped», never counted
  // outside. CONTROL: the copy counting by «termed» alone (the unit-1 count)
  const EP = path.join(D, 'esc-eperm', 'esc.pid'), EPX = path.join(D, 'esc-eperm-mut', 'esc.pid');
  const epermOf = (pidFile) => {
    const T1 = "try { process.kill(p[0], 'SIGTERM'); rec.ok = true; return true; } catch { return false; } };";
    const T2 = "const killNow = (p) => { if (!same(p)) return false; try { process.kill(p[0], 'SIGKILL'); return true; } catch { return false; } };";
    const thrower = `(() => { let x = ''; try { x = fs.readFileSync(${JSON.stringify(pidFile)}, 'utf8').trim(); } catch { } if (String(p[0]) === x) throw Object.assign(new Error('EPERM (placed)'), { code: 'EPERM' }); })(); `;
    return anchored(anchored(WRAP, T1, `try { ${thrower}process.kill(p[0], 'SIGTERM'); rec.ok = true; return true; } catch { return false; } };`, 'd8f4-eperm-term'), T2, `const killNow = (p) => { if (!same(p)) return false; try { ${thrower}process.kill(p[0], 'SIGKILL'); return true; } catch { return false; } };`, 'd8f4-eperm-kill');
  };
  const HEARD = "const landed = (k) => !!(termed.get(k) || {}).ok;";
  const epermOld = anchored(epermOf(EPX), HEARD, "const landed = (k) => termed.has(k);   /* MUTANT: «termed» alone */", 'd8f4-heard-cut');
  const treeOutOf = (r) => { const m = ((r && r.log) || '').match(/stop: (\d+) process(?:es)? it started outside its group \([^)]*\) hears? it from the wrapper(?: \((\d+) could not be signalled)?/); return m ? Number(m[1]) - Number(m[2] || 0) : 0; };
  // 主开发 r1045 (THE LAW: every writer of the termed table says whether its signal landed): the ENGINE's group signal reaches a member of
  // the job's group, which then LEAVES the group (its TERM trap execs `setsid`: the same process, a session of its own) and ends during the
  // drain. The stop reached it — counted outside its group. CONTROL: the engine's mark on the group's members without its field (r1045's
  // shape: «not landed»: never counted)
  // B-3dbd (主开发 r5969): the scene's meeting was FORMED BY SPEED — the member left 150 ms after the engine's signal (`sleep 0.15`),
  // assumed late enough that the wrapper's stop step had read and marked it IN the group. Under the second test machine's load the
  // stop step came later: the member had left, was found as an escapee and counted by the wrapper's own signal, so the CONTROL's
  // copy (the engine's mark without its field) was never applied to it and read «counted» (red once, box zone). Now each step waits
  // on its FACT: the member leaves only once the wrapper's stop line («[job-wrapper] stop:», written AFTER it marked its group) is in
  // the job's log (it writes what it saw: its witness), and the main ends only once the member has left. form 'old' = the release's
  // timed shape (the red control below); `late` = a stall PLACED in the copy's stop step before it reads the group (its witness: a file)
  // 主开发 r11345 (3): THE STOP's ROAD IS THE SCENE's FACT. The control reads «no count» only on the ENGINE's road (its mark on the group
  // in hand). At the box's load 60 (lane lg-rewind's gate at 799af9ca0) the stop's intent landed later than the engine's 2 s bound and the
  // release wrapper's 2 s clock: the stop took the SIGNAL road, the wrapper signalled its group itself (landed), and the control read
  // «counted» — the leg and the placed one both. A fixed wait where a fact is awaited now: each scene's engine signals at the intent's
  // LANDING (its bound a 30 s hang guard), the wrapper takes it by its identity (unit A, no clock), and every scene's road is read from
  // its stop line. `land` = the intent's landing PLACED by a stand-in writer: 'past' = the form before this cure (the bound in force,
  // placed at 300 ms; landed only once the engine's record says «not landed» and the wrapper's read is done); 'late' = 600 ms after
  // its bytes were handed (twice that placed bound: a floor — later only makes it later)
  const placeLanding = (jm, job, land, logNow) => {
    const W = jm._writer(), late = Object.create(W), isStop = (file) => /[/\\]stop\.json$/.test(String(file));
    let go = null, handed = 0; const landing = new Promise((r) => { go = r; });
    late.dirty = (file, o) => { if (!isStop(file)) return W.dirty(file, o); handed = Date.now(); landing.then(() => W.dirty(file, o)); };
    late.durable = (file, o = {}) => { if (!isStop(file)) return W.durable(file, o); let said = false; const answer = (v) => { if (said) return; said = true; if (o.answer) o.answer(v); }; const tb = setTimeout(() => answer(false), o.timeoutMs); landing.then(() => W.durable(file, { timeoutMs: o.timeoutMs, answer: (v) => { clearTimeout(tb); answer(v); } })); };
    jm._writer = () => late;
    const stopLine = () => /\[job-wrapper\] stop: SIG[A-Z]+ — /.test(logNow());
    const when = land === 'past' ? () => { const si = job.runs[job.runs.length - 1]._stopIntent; return !!si && si.landed === false && stopLine(); } : () => handed > 0 && Date.now() - handed >= 600;
    (async () => { await until(when, 30000); go(); })();   // a hang guard, never a verdict: the scene's road is read from its stop line
  };
  const roadOf = (log) => (/\[job-wrapper\] stop: SIG[A-Z]+ — [\d.]+ s to end \(the engine signalled its process group/.test(log || '') ? 'engine' : /\[job-wrapper\] stop: SIG[A-Z]+ — [\d.]+ s to end \(a signal/.test(log || '') ? 'signal' : 'none');
  const leaverScene = timed(async (wrapperText, tag, { form = 'fact', late = 0, land = null } = {}) => {
    const dd = path.join(D, tag); fs.mkdirSync(dd, { recursive: true });
    const LP = path.join(dd, 'leaver.pid'), LS = path.join(dd, 'leaver.sh'), LEFT = path.join(dd, 'left'), STALLED = path.join(dd, 'stalled');
    const logs = `${JSON.stringify(path.join(dd, 'job-logs'))}/*/*/current.log`;
    const wrapper = late ? anchored(wrapperText, "  const listed = scoped() ? scopeRows() : null;\n", `  { require('fs').writeFileSync(${JSON.stringify(STALLED)}, '1'); const t = Date.now() + ${late}; while (Date.now() < t) { } }   /* PLACED (B-3dbd): the stop step ${late} ms late */\n  const listed = scoped() ? scopeRows() : null;\n`, `d8f4-stop-late-${tag}`) : wrapperText;
    fs.writeFileSync(LS, form === 'old'
      ? `echo $$ > ${JSON.stringify(LP)}\ntrap 'sleep 0.15; exec setsid sleep 0.6' TERM\nwhile :; do sleep 0.05; done\n`
      : `echo $$ > ${JSON.stringify(LP)}\ntrap 'n=0; w=timeout; while [ $n -lt 250 ]; do if grep -qs "\\[job-wrapper\\] stop:" ${logs}; then w=after-mark; break; fi; n=$((n+1)); sleep 0.02; done; exec setsid sh -c "echo $w > ${LEFT.replace(/"/g, '\\"')}; exec sleep 0.6"' TERM\nwhile :; do sleep 0.05; done\n`);
    // the member is RE-PARENTED before the stop (its subshell exits) and stays in the job's group: in no tree the stop reads; it leaves
    // the group (`exec setsid`: the same process, a session of its own) and ends during the drain
    const mainTrap = form === 'old' ? "trap 'sleep 0.35; exit 0' TERM" : `trap 'n=0; while [ ! -e ${LEFT} ] && [ $n -lt 300 ]; do n=$((n+1)); sleep 0.02; done; exit 0' TERM`;
    const r = await jobScene(wrapper, tag, { deps: { memorySample: { stopMs: form === 'old' ? 1000 : 3000 }, stopIntentMs: land === 'past' ? 300 : 30000, ...(land === 'past' ? { stopWordRoot: null } : {}) /* r12417: the form before the stop's word too — no memory place, so a missed bound takes the group road and the wrapper walks */ }, argv: ['sh', '-c', `${mainTrap}; (sh ${JSON.stringify(LS)} &); while :; do sleep 0.05; done`],
      ready: () => fs.existsSync(LP) && Number(fs.readFileSync(LP, 'utf8').trim()) > 1,
      before: ({ jm }) => { const id = PI.identityOf(Number(fs.readFileSync(LP, 'utf8').trim())); mine.push(id); const job = [...jm.jobs.values()][0];
        if (land) placeLanding(jm, job, land, () => { try { return fs.readFileSync(path.join(dd, 'job-logs', job.id, String(job.runs[job.runs.length - 1].startedAt), 'current.log'), 'utf8'); } catch { return ''; } });
        return { after: async () => { await until(() => PI.aliveIdentity(id) === false, 4000); const alive = PI.aliveIdentity(id) === true; if (alive) PI.signalIdentity(id, 'SIGKILL'); return { alive, left: (job.runs[job.runs.length - 1] || {}).left || null }; } }; } });
    r.saw = (() => { try { return fs.readFileSync(LEFT, 'utf8').trim(); } catch { return form === 'old' ? 'timed' : 'never left'; } })();   // after-mark = it left only after the stop step marked the group
    r.stalled = late ? fs.existsSync(STALLED) : null;
    r.road = roadOf(r.log);   // r11345 (3): the road its stop took, from its own stop line
    return r;
  });
  const ER = "if (p[2] === process.pid && !termed.has(termKey(p))) termed.set(termKey(p), { at, pass: 'stop', ok: true });";
  const engineRowsUnlanded = anchored(WRAP, ER, "if (p[2] === process.pid && !termed.has(termKey(p))) termed.set(termKey(p), { at, pass: 'stop' });   /* MUTANT: the field unset */", 'd8f4-engine-rows-landed');
  const [np, npx, nl, fo, fox, dp, dpx, ep, epx, lv, lvx, lvl, lvo, lvp, lvc] = await Promise.all([
    escScene(noProc, 'esc-no-proc'),
    escScene(noProcSilent, 'esc-no-proc-mut'),
    escScene(noList, 'esc-no-list'),
    foldScene(WRAP, 'fold'),
    foldScene(foldCut, 'fold-mut'),
    deafScene(WRAP, 'deaf'),
    deafScene(killFilterCut, 'deaf-mut'),
    escScene(epermOf(EP), 'esc-eperm', { deps: GRACE }),   // the escapee no signal reaches: the drain waits the grace, never the default 10 s
    escScene(epermOld, 'esc-eperm-mut', { deps: GRACE }),
    leaverScene(WRAP, 'leaver'),
    leaverScene(engineRowsUnlanded, 'leaver-mut'),
    // B-3dbd: the stop step PLACED 300 ms late in the control's copy (never load) — the fact form still forms (the member waits for the
    // stop line), and the release's timed form meets it as the second test machine's load once did
    leaverScene(engineRowsUnlanded, 'leaver-mut-late', { late: 300 }),
    leaverScene(engineRowsUnlanded, 'leaver-mut-late-old', { form: 'old', late: 300 }),
    // r11345 (3): the intent's landing PLACED late — past the bound in the form before this cure (the load's red), and late under the cure
    leaverScene(engineRowsUnlanded, 'leaver-mut-past', { land: 'past' }),
    leaverScene(engineRowsUnlanded, 'leaver-mut-landed-late', { land: 'late' })
  ]);
  console.log(`    facts (r1045 leaver) ${JSON.stringify({ leaver: { ...lv.after, saw: lv.saw, road: lv.road }, cut: { ...lvx.after, saw: lvx.saw, road: lvx.road }, late: { ...lvl.after, saw: lvl.saw, stalled: lvl.stalled, road: lvl.road }, lateOld: { ...lvo.after, saw: lvo.saw, stalled: lvo.stalled, road: lvo.road }, past: { ...lvp.after, saw: lvp.saw, road: lvp.road }, landedLate: { ...lvc.after, saw: lvc.saw, road: lvc.road } })}`);
  // a scene that did not form (the member never saw the stop line) is a RED by name, never a judgement either way
  ok(lv.road === 'engine' && lvx.road === 'engine' && lvl.road === 'engine', `r11345 (3): the leaver scenes' stops took the ENGINE's road (each engine signalled at its intent's landing; the wrapper took it by identity) — the leg ${lv.road}, the control ${lvx.road}, the placed late step ${lvl.road}`, { leaver: lv.road, cut: lvx.road, late: lvl.road });
  ok(lvc.road === 'engine' && lvc.saw === 'after-mark' && !!lvc.after && !(lvc.after.left && lvc.after.left.outside), 'r11345 (3) PLACED: the control with its intent landed LATE (600 ms after it was handed: twice the placed bound of the form before) — the engine waits for the landing, the stop takes its road, and the control still reads no count', { road: lvc.road, saw: lvc.saw, after: lvc.after });
  ok(lvp.road === 'signal' && !!lvp.after && !!(lvp.after.left && lvp.after.left.outside), 'RED (the form before this cure, placed: the engine\'s bound in force at 300 ms, the intent landed past it — a disk slower than the bound, as the box\'s load made it): the stop takes the signal road and the control reads «counted» (the load\'s red)', { road: lvp.road, after: lvp.after });
  ok(lv.saw === 'after-mark' && lvx.saw === 'after-mark', `B-3dbd: the leaver scene FORMED on its fact — the member left its group only after the wrapper's stop line said it marked the group (the leg ${lv.saw}, the control ${lvx.saw})`, { leaver: lv.saw, cut: lvx.saw });
  ok(lv.after && !lv.after.alive && lv.after.left && lv.after.left.outside === 1, 'B-d8f4 (主开发 r1045): a member the ENGINE\'s group signal reached, which then LEFT the group and ended during the drain, is the stop\'s — counted outside its group (every writer of the table says its signal landed)', lv.after);
  ok(lvx.after && !(lvx.after.left && lvx.after.left.outside), 'CONTROL (the engine\'s mark on the group without its field, in a copy): the member the stop reached is left out of what the stop reached — no count at all (red)', lvx.after);
  ok(lvl.stalled === true && lvl.saw === 'after-mark' && lvl.after && !(lvl.after.left && lvl.after.left.outside), 'B-3dbd PLACED: the control\'s copy with its stop step 300 ms late (witnessed) — the member still waits for the stop line, the control still reads no count: the scene forms on its fact, not on the stop step\'s speed', { stalled: lvl.stalled, saw: lvl.saw, after: lvl.after });
  ok(lvo.stalled === true && !!lvo.after && !!(lvo.after.left && lvo.after.left.outside), 'B-3dbd RED CONTROL, the old form: the release\'s timed leaver (it leaves 150 ms after the signal) under the same placed late stop step is found as an escapee and COUNTED — the old control read red on a quiet machine, as the second test machine\'s load once made it', { stalled: lvo.stalled, after: lvo.after });
  ok(np.after && np.after.alive && /this machine has no process file system \(\/proc\)/.test(np.log), 'B-d8f4 (10): where the escapee scan cannot list /proc (placed: the copy\'s path does not exist) the re-parented child is not found — and the job\'s log SAYS so', { alive: np.after && np.after.alive, log: (np.log || '').slice(-400) });
  ok(npx.after && npx.after.alive && !/no process file system/.test(npx.log || ''), 'CONTROL (B-d8f4 (10), the line cut, in a copy): the child is left running and nothing says why (red)', { alive: npx.after && npx.after.alive });
  ok(nl.after && nl.after.alive && /it could not list the processes in \/proc \(ENOTDIR\) — what left its group cannot be found/.test(nl.log || ''), 'B-d8f4 (10, 主开发 r902): a listing that fails with ANOTHER errno (placed: ENOTDIR) — said with its errno, never as «no process file system»', { alive: nl.after && nl.after.alive, log: (nl.log || '').slice(-300) });
  const kFo = treeOutOf(fo), kFox = treeOutOf(fox);
  console.log(`    facts (r902 fold) ${JSON.stringify({ fo: { left: fo.after && fo.after.left, k: kFo }, fox: { left: fox.after && fox.after.left, k: kFox } })}`);
  ok(fo.after && kFo === 1 && fo.after.left && fo.after.left.n === 1 && fo.after.left.outside === 1, 'B-d8f4 (主开发 r902): nothing alive at the drain — the stop step\'s SIGTERM ended the tree\'s member in a group of its own at once — and the exit record still counts it (n 1, outside 1)', { left: fo.after && fo.after.left, k: kFo });
  ok(fox.after && kFox === 1 && !(fox.after.left && fox.after.left.n), 'CONTROL (the fold cut, in a copy): the release\'s early return — the record has no count at all (red)', { left: fox.after && fox.after.left, k: kFox });
  console.log(`    facts (B-d8f4 unit 2) ${JSON.stringify({ deaf: dp.after, deafCut: dpx.after, eperm: ep.after && ep.after.left, epermOld: epx.after && epx.after.left })}`);
  ok(dp.after && !dp.after.alive && dp.after.left && dp.after.left.outside === 1 && dp.after.left.force, 'B-d8f4 (8): an escapee of this run that IGNORES the polite signal is ended by the kill pass at the grace — counted outside its group, the stop said «by force»', dp.after);
  ok(dpx.after && dpx.after.alive, 'CONTROL (the kill pass without this run\'s escapees, in a copy): the deaf escapee is left running (red)', dpx.after);
  const kEp = treeOutOf(ep), kEpx = treeOutOf(epx);
  ok(ep.after && ep.after.alive && ep.after.left && ep.after.left.outside === kEp && (ep.after.left.escaped || 0) >= 1, 'B-d8f4 (unit 1\'s round): an escapee whose signals did not land (EPERM, placed) is left running and said «not stopped» — never counted outside its group', { left: ep.after && ep.after.left, k: kEp });
  ok(epx.after && epx.after.left && epx.after.left.outside === kEpx + 1, 'CONTROL (the count by «termed» alone, in a copy): the escapee no signal reached is counted outside (red)', { left: epx.after && epx.after.left, k: kEpx });
  // §2's words control: the engine copy with its failed-listing words cut (§2 below reads it)
  const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const NW = " + (mscan.unread ? ` — its mark's scan could not list the processes (${mscan.unread}): what left its group may be left` : '')";   // B-d8f4 (10) — (9) moved the line's end: the ended walk's words follow it
  ok(JSRC.split(NW).length === 2, 'control setup: the engine\'s words for a failed listing are found once in jobs.js');
  const noMark = MJ.load('src/jobs.js', anchored(JSRC, NW, " + ''   /* MUTANT: a failed listing unsaid */", 'd8f4-unread-words'), 'd8f4-unread-words');
  console.log('§2 B-d8f4 — the engine\'s mark kill (a force stop on the group rung): its exclusions, and its words for a cut scan and a failed listing');
  {
    // the engine's _killTree over a STUBBED scan (the same proc-identity module the engine requires): what it signals is recorded, nothing
    // real is signalled. The members its mark's scan returns: the job's WRAPPER (the caller's own signal), THE HUB (this process), a holder
    // another stop keeps out (PI.keptOut), and a stranger of this run's — only the stranger is the mark kill's. The fake pids sit above the
    // kernel's limit (4194304): no process can hold them. Each control takes ONE exclusion's input away (no copy loaded)
    const WRAPPER = 4194305, KEPT = 4194306, STR = 4194307;
    let seq12 = 0;
    const engineKill = async (Mod, tag, { members, scan, keptOut = [[KEPT, 1]], stampPid = WRAPPER, hubOff = false }) => {
      const dd = path.join(D, tag); fs.mkdirSync(dd, { recursive: true });
      const logs = [];
      const jm = new Mod.JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [] });
      if (hubOff) jm._hubTest = () => () => false;
      const job = { id: 'jb-d8f4' + String(++seq12).padStart(4, '0'), kind: 'task', runs: [{ startedAt: 1700000000000 }] };
      const keep = {}; for (const k of ['treeOf', 'membersOf', 'signalIdentity', 'keptOut', 'pgidOf']) keep[k] = PI[k];
      const sent = [];
      PI.treeOf = () => []; PI.membersOf = () => Object.assign(members.map((pid) => ({ pid, starttime: 5, bootId: 'b' })), { scan }); PI.signalIdentity = (id) => { sent.push(id.pid); return { ok: true }; }; PI.keptOut = () => keptOut; PI.pgidOf = () => 0;
      const MW = require(path.join(ROOT, 'src/server/marked-walk.js')); MW.setRunImpl(inProcessWalker(PI));
      try { jm._killTree(job, { pid: stampPid, starttime: 1 }, { group: true }); if (typeof jm.markWalksSettled === 'function') await jm.markWalksSettled(); } finally { Object.assign(PI, keep); MW.setRunImpl(null); }   // B-d8f4 (9): the mark's kills land when its walk answers
      try { jm.shutdown(); } catch { }
      return { sent, said: logs.join(' | ') };
    };
    const ALL = [WRAPPER, process.pid, KEPT, STR], whole = { scanned: 4, total: 4, cut: false }, real = require(path.join(ROOT, 'src/jobs.js'));
    const ex = await engineKill(real, 'mark-excl', { members: ALL, scan: whole });
    ok(JSON.stringify(ex.sent) === JSON.stringify([STR]) && /1 process carrying its run's mark outside its group \(re-parented\)/.test(ex.said), 'B-d8f4 (8): the engine\'s mark kill signals only the stranger of this run — never its wrapper, the hub, or what another stop keeps out', ex);
    const exK = await engineKill(real, 'mark-excl-ko', { members: ALL, scan: whole, keptOut: [] });
    const exH = await engineKill(real, 'mark-excl-hub', { members: ALL, scan: whole, hubOff: true });
    const exW = await engineKill(real, 'mark-excl-wrap', { members: ALL, scan: whole, stampPid: 4194308 });
    ok(exK.sent.includes(KEPT) && exH.sent.includes(process.pid) && exW.sent.includes(WRAPPER), 'CONTROLS (each exclusion\'s input taken away): no keep-out — the held process is signalled; no hub test — the HUB is signalled; another wrapper stamp — this wrapper is signalled (red, each)', { keptOut: exK.sent, hub: exH.sent, wrapper: exW.sent });
    const cut = await engineKill(real, 'mark-cut', { members: [STR], scan: { scanned: 5, total: 9, cut: true } });
    ok(/its mark's scan read 5 of 9 processes: what left its group may be left/.test(cut.said), 'B-d8f4 (8): a mark scan cut at its bound is said with its count — «its mark\'s scan read 5 of 9 processes»', cut.said);
    const unread = await engineKill(real, 'mark-unread', { members: [], scan: { scanned: 0, total: 0, cut: false, unread: 'EMFILE' } });
    const HEAD = "what = [...(n ? [`${n} process${es(n)} it started outside its group (${[...new Set(killed)].join(', ') || '—'})`] : []), ...(escaped ? [`${escaped} process${es(escaped)} carrying its run's mark outside its group (re-parented)`] : [])], line = `its forced end${what.length ? ` killed ${what.join(' and ')}` : ''}`";
    const oldHead = MJ.load('src/jobs.js', anchored(JSRC, HEAD, "what = [], line = `its forced end killed ${[...(n || !escaped ? [`${n} process${es(n)} it started outside its group (${[...new Set(killed)].join(', ') || '—'})`] : []), ...(escaped ? [`${escaped} process${es(escaped)} carrying its run's mark outside its group (re-parented)`] : [])].join(' and ')}`   /* MUTANT: the old head */", 'd8f4-old-head'), 'd8f4-old-head');
    const unreadOld = await engineKill(oldHead, 'mark-unread-old', { members: [], scan: { scanned: 0, total: 0, cut: false, unread: 'EMFILE' } });
    ok(/its forced end killed 0 processes/.test(unreadOld.said), 'CONTROL (主开发 r1045: the old head, in a copy): a failed listing with nothing killed opens «killed 0 processes …» (red)', unreadOld.said);
    ok(/its forced end — its mark's scan could not list the processes \(EMFILE\): what left its group may be left/.test(unread.said) && !/killed 0/.test(unread.said), 'B-d8f4 (10): a force stop whose mark scan could not list the processes says so with its errno (the hub\'s log); 主开发 r902: nothing killed never opens with «killed 0»', unread.said);
    const unreadX = await engineKill(noMark, 'mark-unread-mut', { members: [], scan: { scanned: 0, total: 0, cut: false, unread: 'EMFILE' } });
    ok(!/could not list the processes/.test(unreadX.said), 'CONTROL (the words cut, in a copy): a failed listing and nothing said (red)', unreadX.said);
  }
}
// ── §11 (moved from scripts/test-stop-tree.mjs by the split of 主开发 r1529 (3), word for word): B-7ca1's group rung and B-d8f4 (7)/(8) ──
console.log('§11 B-7ca1 — the group rung (no scope): a TASK\'s stop ends what carries its mark outside its group, re-parented before the stop');
{
  // the reported shape where jobs have no scope (a container, a pod): a child that made its OWN group (setsid) and was re-parented
  // BEFORE the stop (its parent, a subshell, ended at once) — neither in the job's process group nor under the tree the stop reads;
  // it still carries the job's mark (VIBESPACE_JOB_ID, inherited). It writes its pid, so the scene can follow it
  // (a) a stop through the wrapper (its stop step and its drain)
  const VW = 'escaped: run.left.escaped || 0, outside: run.left.outside || 0, short: run.left.short || 0 } } : {})';
  const viewCut = MJ.load('src/jobs.js', anchored(fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8'), VW, 'escaped: run.left.escaped || 0, short: run.left.short || 0 } } : {})', 'b7ca1-view-cut'), 'b7ca1-view-cut');   // stale-pins: kept (the control plants the release's text in a copy)
  const TS = "  let taskStop = !keeps && !!stopping;", SS = "    for (const p of escapedOf()) if (keeps || p[2]) { if (termOnce(p) && !keeps) stopEsc.set(termKey(p), p); }";
  const LS = "  if (!taskStop && !keeps && stopping) {";   // B-d8f4 (its read, M1): the release had no late stop's branch either — without this cut the copy's road rode a race (the tree's timeout alive at the drain or not)
  const relEsc = anchored(anchored(anchored(WRAP, TS, "  let taskStop = false;   // MUTANT: the release — a task's escapees are said, not stopped", 'b7ca1-taskstop-cut'), SS, "    if (keeps) for (const p of escapedOf()) termOnce(p);", 'b7ca1-stopstep-cut'), LS, "  if (false) {", 'd8f4-late-cut');   // stale-pins: kept (the control plants the release's text in a copy)
  const OURS = "  const ours = (p) => !!p[2];";
  const anyRun = anchored(WRAP, OURS, "  const ours = () => true;   // MUTANT: the job's mark alone", 'b7ca1-run-mark-cut');
  // (b) a FORCE stop: the wrapper is SIGKILLed (its stop step never runs) — the ENGINE ends what carries THIS run's mark, beside the tree
  const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const MK = "      if (id.pid === Number(stamp.pid) || inTree.has(`${id.pid}:${id.starttime}`) || (!(group || hubInGroup) && PI.pgidOf(id.pid) === Number(stamp.pid)) || ko.has(id.pid)) continue;";   // r9097 (1): the group skipped only when its signal was sent (B-6eab: the hub's test on the next line)
  const RM = "mark: `VIBESPACE_JOB_RUN=${job.id}:${run0.startedAt}`";
  ok(JSRC.split(MK).length === 2 && JSRC.split(RM).length === 2, 'control setup: the engine\'s mark kill and its run\'s mark are found once each in jobs.js');
  const noMark = MJ.load('src/jobs.js', anchored(JSRC, MK, '      continue;   /* MUTANT: no mark kill */', 'b7ca1-engine-mark-cut'), 'b7ca1-engine-mark-cut');
  const jobMark = MJ.load('src/jobs.js', anchored(JSRC, RM, 'mark: `VIBESPACE_JOB_ID=${job.id}`', 'b7ca1-engine-runmark-cut'), 'b7ca1-engine-runmark-cut');
  // (c) its read r2 (S1): a task that restarted the hub with a LAUNCHER — `(setsid sh -c '<the hub> & echo $! > server.pid; wait' &)`:
  // the launcher carries this run's mark, sits in its own group, re-parented, and is the hub's PARENT (never under it): a stop of
  // this run never ends it (the engine's _hubAncestors; the wrapper's keptAncestors)
  const launchScene = timed(async (wrapperText, tag) => {
    const dd = path.join(D, tag), LP = path.join(dd, 'launcher.pid'), SP = path.join(dd, 'server.pid');
    const hub = `node -e "require('child_process').spawn('sleep', ['322'], { stdio: 'ignore' }); setInterval(() => { }, 1e9)"`;
    const argv = ['sh', '-c', `(setsid sh -c 'echo $$ > ${JSON.stringify(LP)}; ${hub.replace(/'/g, `'\\''`)} & echo $! > ${JSON.stringify(SP)}; wait' &); timeout 323 sleep 323 & wait`];
    return jobScene(wrapperText, tag, { argv, signalAlone: true,
      ready: (tree) => tree.some((m) => m.comm === 'timeout') && fs.existsSync(LP) && fs.existsSync(SP) && Number(fs.readFileSync(SP, 'utf8').trim()) > 1,
      before: () => {
        const lid = PI.identityOf(Number(fs.readFileSync(LP, 'utf8').trim())), hid = PI.identityOf(Number(fs.readFileSync(SP, 'utf8').trim())); mine.push(lid, hid);
        return { after: async () => { await settleOn(lid, `${tag}: the launcher`); await settleOn(hid, `${tag}: the hub`); const out = { launcher: PI.aliveIdentity(lid) === true, hub: PI.aliveIdentity(hid) === true };   // the run has ended: the stop's work is done (lesson (c): no fixed sleep)
          for (const x of [...PI.treeOf([hid.pid]), lid, hid]) if (PI.aliveIdentity(x) === true) PI.signalIdentity(x, 'SIGKILL'); return out; } };   // the stand-in's own sleep too (its read r3: it outlived the scene)
      } });
  });
  const KA = "    if ((kept && kept(e)) || anc.has(Number(e))) continue;";
  // B-d8f4 (7): THE «OUTSIDE» COUNT IS NEVER LOW — the escapee scene's `timeout` program is a member of the stop's TREE in a group of its own
  // (outside the job's group): the stop reaches it, so it is counted outside its group with the re-parented child (2). CONTROL: the count
  // before B-d8f4 (the first scan and the stop step only) — the tree's member outside the group is in n but not «outside» (1)
  const OC = "  const outsideReached = reachedKeys.length;";
  const oldCount = anchored(WRAP, OC, "  const outsideReached = runStopped.length; /* MUTANT: the count before B-d8f4 */", 'd8f4-outside-count');
  // the eight scenes are INDEPENDENT (their own folders, managers, marks and processes): they run together — the suite's time is the
  // slowest scene's, not their sum (it measured 9.9 s alone with them in a row; the fast tier's bound is 10 s)
  // 主开发 r902 (its round's race): the count the product keeps is what the stop step's signal HEARD — the line's total less its «(N could
  // not be signalled: gone, or not ours)» (the timeout program may end its sleep before the wrapper's own signal reads it again)
  const treeOutOf = (r) => { const m = ((r && r.log) || '').match(/stop: (\d+) process(?:es)? it started outside its group \([^)]*\) hears? it from the wrapper(?: \((\d+) could not be signalled)?/); return m ? Number(m[1]) - Number(m[2] || 0) : 0; };
  const [sa, sx, sr, fa, fx, fj, la, lx, ox, fjs, fjh] = await Promise.all([
    escScene(WRAP, 'esc-stop', { viewMod: viewCut }),
    escScene(relEsc, 'esc-stop-mut'),
    escScene(anyRun, 'esc-run-mut'),
    escScene(WRAP, 'esc-force', { force: true }),
    escScene(WRAP, 'esc-force-mut', { force: true, jobsMod: noMark }),
    escScene(WRAP, 'esc-force-jobmark', { force: true, jobsMod: jobMark }),
    launchScene(WRAP, 'esc-launcher'),
    launchScene(anchored(anchored(WRAP, KA, "    if (kept && kept(e)) continue;   // MUTANT: no ancestors kept", 'b7ca1-ancestors-cut'), '  const hub = Number(all.hub) || 0, above = hub > 1 && keep.has(hub) ? hubChain(hub, { stop: process.pid }).pids : new Set();\n', '  const hub = 0, above = new Set();   // MUTANT: no ancestors kept (r1263: nor the keep test\'s chain)\n', 'b7ca1-ancestors-cut-2'), 'esc-launcher-mut'),
    escScene(oldCount, 'esc-count-mut'),
    escScene(WRAP, 'esc-force-jobmark-stall', { force: true, jobsMod: jobMark, stall: true, settle: false }),   // 主开发 r1979: the stall placed, no settle
    escScene(WRAP, 'esc-force-jobmark-held', { force: true, jobsMod: jobMark, stall: true })   // the same stall, the scene held still
  ]);   // B-d8f4's other scenes (no /proc, the fold, the deaf escapee, EPERM) and its engine legs run in scripts/test-stop-rung.mjs (this suite's fast bound)
  // B-d8f4 (7): the stop step names the tree's members outside its group it signalled (`timeout` and its `sleep`, in timeout's own group) —
  // K, read from the job's log; «outside» = the re-parented child + those K, whatever the drain still finds alive, and never above n
  const kSa = treeOutOf(sa), kOx = treeOutOf(ox);
  console.log(`    facts (B-d8f4 (7)) ${JSON.stringify({ sa: { left: sa.after && sa.after.left, k: kSa }, ox: { left: ox.after && ox.after.left, k: kOx } })}`);
  ok(sa.after && !sa.after.inTree && sa.after.ownGroup && !sa.after.alive && sa.state === 'interrupted' && sa.after.left && kSa >= 1 && sa.after.left.outside === 1 + kSa && sa.after.left.outside <= sa.after.left.n,
    'B-7ca1: a task\'s STOP on the group rung ends the child that left its group and was re-parented before the stop (it carried THIS run\'s mark) — counted as stopped outside its group, never «not stopped»; B-d8f4 (7): with the K tree members the stop step heard outside its group (timeout, its sleep) — never above n', { left: sa.after && sa.after.left, k: kSa });
  ok(ox.after && !ox.after.alive && ox.after.left && kOx >= 1 && ox.after.left.outside === 1 && ox.after.left.outside < 1 + kOx, 'CONTROL (B-d8f4 (7), the count before it, in a copy — r1501: judged by its «outside» alone, never by how many of the tree the drain still found alive): the stop reached its tree\'s members outside the group, counted in n but NOT «outside» — the count low (red)', { left: ox.after && ox.after.left, k: kOx });
  ok(sa.after && sa.after.strangerOwn && sa.after.stranger && sa.after.left && sa.after.left.escaped === 1, 'B-7ca1 (its read\'s MUST): a process carrying the job\'s mark but ANOTHER run\'s (an earlier run\'s leftover\'s fork) is NOT ended by this run\'s stop — said «left its group — not stopped»', sa.after);
  ok(sa.after && sa.after.view && sa.after.view.outside === sa.after.left.outside, 'B-7ca1: the API\'s view of the run (the card\'s row) carries what was stopped outside its group — its walk found the view dropped it (a list of named fields)', sa.after && sa.after.view);
  ok(sa.after && sa.after.left && sa.after.left.outside >= 1 && sa.after.viewCut && !sa.after.viewCut.threw && sa.after.view && sa.after.viewCut.n === sa.after.view.n && !sa.after.viewCut.outside, 'CONTROL (the view without `outside`, in a copy — over the same run): the run records it but the card\'s row never sees it — RED', sa.after && sa.after.viewCut);
  ok(sx.after && sx.after.alive && sx.after.left && sx.after.left.escaped >= 1 && !sx.after.left.outside, 'CONTROL (the release\'s wrapper, in a copy): the re-parented child is LEFT RUNNING — said «left its group — not stopped» — RED', sx.after);
  ok(sr.after && sr.after.strangerOwn && !sr.after.stranger, 'CONTROL (the job\'s mark alone, in a copy): the STRANGER — another run\'s — is ended by this run\'s stop — RED', sr.after);
  ok(fa.after && !fa.after.alive && fa.after.stranger && /carrying its run's mark outside its group \(re-parented\)/.test(fa.said), 'B-7ca1: a FORCE stop (the wrapper SIGKILLed) — the engine kills the re-parented child carrying the run\'s mark, said in the log; the stranger (another run\'s) lives', { after: fa.after, said: fa.said.slice(0, 400) });
  ok(fx.after && fx.after.alive, 'CONTROL (the engine without its mark kill, in a copy): the force stop leaves the re-parented child RUNNING — RED', fx.after);
  ok(fj.after && fj.after.strangerOwn && !fj.after.stranger, 'CONTROL (the engine by the job\'s mark, in a copy): the force stop kills the STRANGER — another run\'s — RED', fj.after);
  // 主开发 r1979 (the control above read green once in a whole tier, UTC): its scene raced itself — the stranger counted ready by its pid
  // file, stopped before its exec landed. Each scene now holds still first; the stall below makes that window at will, with no load
  const notSettled = [sa, sx, sr, fa, fx, fj, ox, fjh].filter((r) => !(r.after && r.after.settled && r.after.settled.escapee && r.after.settled.stranger)).map((r) => r.after && r.after.settled);
  ok(!notSettled.length, 'r1979: every scene holds still before its stop — its escapee and its stranger SETTLED (their exec landed: `sleep`, state S, the mark read by the walk\'s own reader), never «ready» by a pid file alone', { notSettled });
  ok(fjs.after && fjs.after.strangerOwn && fjs.after.stranger && fjs.after.settled === null, 'r1979 THE PLACED STALL (in a copy, no load): a stranger stopped inside its window — its pid written, its mark not yet what the walk reads — is SPARED by the job-mark copy: that control reads green, the miss made at will', fjs.after);
  ok(fjh.after && fjh.after.strangerOwn && !fjh.after.stranger && fjh.after.settled && fjh.after.settled.stranger, 'r1979: the same stall with the scene held still — it waits until the window is released, and the job-mark copy kills the stranger (the control red as designed)', fjh.after);
  ok(la.after && la.after.launcher && la.after.hub, 'B-7ca1 (its read r2, S1): a task\'s stop never ends the hub\'s LAUNCHER (it carries this run\'s mark, re-parented, its own group — the hub\'s parent) nor the hub', { ...la.after, state: la.state, ms: la.ms });
  ok(lx.after && !lx.after.launcher, 'CONTROL (the hub\'s ancestors not kept, in a copy): the stop ends the hub\'s launcher — RED', lx.after);
  // a hub started INSIDE a job never hands that run's mark to what it starts (its env loses it at the engine's construction)
  // r2271: the drop is the hub's BOOT act (src/server/throwaway-root.js dropHandedAtBoot, before the jobs engine) — asked over a copy of the env
  const envOf = (Mod) => { const env = { ...process.env, VIBESPACE_JOB_RUN: 'jb-0000aaaa:1' }; let threw = null; try { Mod.dropHandedAtBoot({ env }); } catch (e) { threw = String((e && e.message) || e); } return threw ? `threw: ${threw}` : 'VIBESPACE_JOB_RUN' in env; };   // its round: an act that throws is a red, never «dropped»
  const TRSRC = fs.readFileSync(path.join(ROOT, 'src/server/throwaway-root.js'), 'utf8');
  const STRIP = "    const job = k.startsWith('VIBESPACE_JOB_');";   // B-2c5c (5): every job name, the run mark among them
  ok(envOf(require(path.join(ROOT, 'src/server/throwaway-root.js'))) === false && envOf(MJ.load('src/server/throwaway-root.js', anchored(TRSRC, STRIP, "    const job = false;   /* MUTANT: the mark kept */", 'b7ca1-env-strip-cut'), 'b7ca1-env-strip-cut')) === true,
    'B-7ca1 (its read r2, S1): the hub drops an inherited VIBESPACE_JOB_RUN (a hub started inside a job: its double-forked daemons never read as that run\'s escapees); CONTROL (the drop cut, in a copy): kept — RED');
}
for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 0, label: 'B-d8f4 ' })) ok(r.pass, r.name + (r.pass ? '' : ' — ' + r.detail));
// r4294 THE KILL IN FLIGHT, PLACED (no load): a process with a fatal signal PENDING is the hosted runner's moment at will — a `sleep`,
// stopped (SIGSTOP), then sent SIGTERM: the signal waits until it runs again. The release's read (its life at once) calls it alive; the
// fact does not; the wait on the fact reads it gone once it runs (SIGCONT, 300 ms later). A spared process (asleep, nothing pending) is
// read at once: the wait costs a survivor nothing
{
  const pidOf = () => Number(String(spawnSync('sh', ['-c', 'sleep 341 >/dev/null 2>&1 & echo $!'], { encoding: 'utf8' }).stdout || '').trim());
  const vp = pidOf(), sp = pidOf(), vid = PI.identityOf(vp), sid = PI.identityOf(sp); mine.push(vid, sid);
  await until(() => PI.stateOf(sp) === 'S' && PI.stateOf(vp) === 'S', 3000);
  process.kill(vp, 'SIGSTOP'); await until(() => PI.stateOf(vp) === 'T', 3000);
  process.kill(vp, 'SIGTERM');
  const atOnce = PI.aliveIdentity(vid) === true, factNow = quietOrGone(vid), spared = quietOrGone(sid);
  setTimeout(() => { try { process.kill(vp, 'SIGCONT'); } catch { } }, 300);
  const t0 = Date.now(), settled = await settleOn(vid, 'r4294 placed: the kill in flight'), waited = Date.now() - t0, gone = PI.aliveIdentity(vid) !== true;
  const placed = { atOnce, factNow, settled, waited, gone, spared, sparedAlive: PI.aliveIdentity(sid) === true };
  for (const x of [vid, sid]) if (PI.aliveIdentity(x) === true) PI.signalIdentity(x, 'SIGKILL');
  ok(atOnce && !factNow && settled && gone && waited >= 200, 'r4294 THE KILL IN FLIGHT, PLACED: a process whose SIGTERM is pending (stopped, then signalled) reads ALIVE at once — the release\'s read, the hosted red made at will — while the fact reads it not yet quiet, and the wait on the fact reads it GONE once it runs (no fixed span)', placed);
  ok(spared && placed.sparedAlive, 'r4294: a spared process (asleep, nothing pending) is quiet at once — read alive without a wait', placed);
}
console.log('§12 主开发 r8122 — a write into the job\'s input whose reader is gone is the CHILD\'s end, never the wrapper\'s crash');
{
  // a task with its input open whose shell CLOSES that input at once and runs on until the scene releases it; an answer is written for it — the
  // wrapper's tail (its pace placed at 100 ms in the copy: the product's is 2 s) writes into a pipe nobody reads: EPIPE on the stream.
  // The run must end as its child ends — its exit record written, code 0. RED: a copy without the input's listener dies of the error
  const PACE_IN = (src) => anchored(src, '  }, 2000);\n  ansTimer.unref?.();', '  }, 100);\n  ansTimer.unref?.();', 'the answers tail at a 100 ms pace');
  const NO_LISTENER = (src) => anchored(src, "  if (c.stdin) c.stdin.on('error', () => { });\n", '', 'the input without its error listener');
  // FORMED BY CONSTRUCTION, NEVER BY TIME (主开发 r15466, lane bl-ci). The child lived 0.6 s: on a loaded machine it had ended before the answer
  // was written — nothing went into a closed input, the red copy read a clean end, and the law's leg beside it was green for nothing. So the
  // child ends when the scene RELEASES it, and the release waits for the wrapper copy's own word on its write (MARKED: how the write ended, by
  // its callback, which node runs BEFORE the stream's error event), or for the wrapper's death. A leg whose write did not meet EPIPE says NOT
  // FORMED and judges nothing. `late` = that loaded machine at will: the child is released, and has ended, before the answer is written
  const MARKED = (src) => anchored(src, 'try { child.stdin.write(buf); } catch { }', "try { child.stdin.write(buf, (e) => { try { fs.writeFileSync(path.join(ctlDir, 'answer-met'), (e && e.code) || 'taken'); } catch { } }); } catch { }", 'the answer\'s write says how it ended');
  const inputScene = async (wrapperText, tag, { late = false } = {}) => {
    const dd = path.join(D, tag); fs.mkdirSync(path.join(dd, 'bin'), { recursive: true });
    fs.writeFileSync(path.join(dd, 'bin', 'job-wrapper.js'), wrapperText);
    const go = path.join(dd, 'go'); let wrapper = null;   // the child's release, a file; the wrapper's identity
    const { JobManager } = require(path.join(ROOT, 'src/jobs.js'));
    const jm = new JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log() { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [] });
    jm.init();
    const caller = { conversationId: 'conv-in', sessionId: 'sess-in', sessionCreatedAt: 1, groups: new Set() };
    const owner = { conversation: { backend: 'claude', id: 'conv-in' }, sessionId: 'sess-in', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] };
    const r = jm.create({ kind: 'task', name: 'input-gone', cmd: { argv: ['sh', '-c', 'exec 0<&-; echo ready; i=0; while [ ! -e "$1" ] && [ $i -lt 600 ]; do i=$((i+1)); sleep 0.05; done', 'sh', go] }, stdinOpen: true, owner }, caller);
    const job = jm.jobs.get(r.job.id);
    const logOf = () => { try { const run = job.runs[job.runs.length - 1]; return fs.readFileSync(path.join(dd, 'job-logs', job.id, String(run.startedAt), 'current.log'), 'utf8'); } catch { return ''; } };
    const up = await until(async () => { await jm._sweep(); const st = jm._readStamp(job); if (st && st.pid) { const id = PI.identityOf(Number(st.pid)); if (id) { mine.push(id); wrapper = id; } } return /ready/.test(logOf()); }, 8000);
    const run = job.runs[job.runs.length - 1], ctl = jm._ctlDir(job, run.startedAt);
    const answer = () => fs.appendFileSync(path.join(ctl, 'answers.jsonl'), JSON.stringify({ answer: 'yes' }) + '\n'), release = () => fs.writeFileSync(go, '');
    const metOf = () => { try { return fs.readFileSync(path.join(ctl, 'answer-met'), 'utf8') || null; } catch { return null; } };
    const endOf = () => until(async () => { await jm._sweep(); return ['interrupted', 'failed', 'done'].includes(job.state); }, 8000);
    let ended;
    if (late) { release(); ended = await endOf(); answer(); }
    else { answer(); await until(() => metOf() || (wrapper && PI.aliveIdentity(wrapper) !== true), 8000); release(); ended = await endOf(); }
    const met = metOf();
    let ex = null; try { ex = JSON.parse(fs.readFileSync(path.join(ctl, 'exit.json'), 'utf8')); } catch { }
    const st = jm._readStamp(job); if (st) PI.signalIdentity(st, 'SIGKILL');   // the wrapper, by its identity (gone already when the run ended)
    jm.shutdown && jm.shutdown();
    return { up, met, ended, exit: !!ex, code: ex ? ex.code : null, state: job.state, epipe: /EPIPE/.test(logOf()) };
  };
  const BITTEN = NO_LISTENER(MARKED(PACE_IN(WRAP)));
  const [I, Ir, Il] = await Promise.all([inputScene(MARKED(PACE_IN(WRAP)), 'input-gone'), inputScene(BITTEN, 'input-gone-red'), inputScene(BITTEN, 'input-gone-late', { late: true })]);
  const notFormed = (r) => (!r.up ? 'the job never said ready' : !r.met ? 'no answer was written into its input' : r.met !== 'EPIPE' ? `its input took the answer (${r.met})` : '');
  if (notFormed(I)) ok(false, `NOT FORMED — r8122, an answer written into an input its job had closed: ${notFormed(I)} — nothing of it is judged`, I);
  else ok(I.ended && I.exit && I.code === 0 && I.state === 'done' && !I.epipe, 'r8122: an answer written into an input its job had closed — the wrapper\'s write meets EPIPE on the stream, and the run still ends as its child ends: exit record written, code 0, done, no stack in its log', I);
  if (notFormed(Ir)) ok(false, `NOT FORMED — RED (the input without its error listener): ${notFormed(Ir)} — nothing of it is judged`, Ir);
  else ok(!Ir.exit, 'RED (the input without its error listener): the wrapper dies of the write\'s error — no exit record (the law above bites)', Ir);
  ok(Il.up && Il.ended && Il.exit && Il.code === 0 && notFormed(Il) === 'no answer was written into its input', 'r15466 THE LOADED MACHINE, PLACED: the child ended before the answer was written — the copy without the listener ends clean, code 0 (the red a gate read by load), and the scene says «no answer was written into its input»: it judges nothing', Il);
}
console.log('§13 B-25a2\'s round (主开发 r9010 (e)): THE ENGINE\'s HARD STEP — a hub of this checkout the job started (by its shape) and what is listed under it are no stop\'s; the shape test itself over a scratch process folder');
{
  // the shape test (PI.hubShapedIn) over a SCRATCH folder of made-up process files — never the machine's; every number 2^22 or above
  const FP = path.join(D, 'shape-proc'), CO = '/made-up/checkout';
  const proc = (pid, { cmdline, exe = null, cwd = null }) => { const d = path.join(FP, String(pid)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'cmdline'), cmdline); if (exe) fs.symlinkSync(exe, path.join(d, 'exe')); if (cwd) fs.symlinkSync(cwd, path.join(d, 'cwd')); };
  const [SA1, SB1, SC1, SE1, SF1] = [11, 12, 13, 14, 15].map((k) => 4194304 + 9000 + k);
  proc(SA1, { cmdline: `/usr/bin/node\0${CO}/server.js\0`, exe: '/usr/bin/node' });         // by its argv
  proc(SB1, { cmdline: 'node\0server.js\0', exe: '/usr/bin/node', cwd: CO });                 // server.js, the checkout its cwd
  proc(SC1, { cmdline: 'node\0server.js\0', exe: '/usr/bin/node', cwd: '/elsewhere' });      // server.js in another folder
  proc(SE1, { cmdline: `/usr/bin/tail\0-f\0${CO}/server.js\0`, exe: '/usr/bin/tail' });     // not node
  proc(SF1, { cmdline: `node\0${CO}/tools/lint.js\0`, exe: '/usr/bin/node' });               // node, another script
  const at = (p) => PI.hubShapedIn(p, CO, { procRoot: FP });
  ok(at(SA1) && at(SB1) && !at(SC1) && !at(SE1) && !at(SF1), 'PI.hubShapedIn — the wrapper\'s hubShaped for the engine: node with <checkout>/server.js by its argv, or server.js with the checkout as its cwd; never another folder\'s, a reader that is not node, or another script', { byArgv: at(SA1), byCwd: at(SB1), elsewhere: at(SC1), notNode: at(SE1), other: at(SF1) });
  // THE TREE's LISTED PARENTS (the pick form's meeting by meaning, its gate e8263bd3d-20261205232112-both): treeOf notes each row's
  // listed parent for the engine (B-25a2), and the session end (B-318f) hands its OWN map to read its master's wrapper from — a map of
  // treeOf's own shadowed the caller's: the end never found the wrapper and answered «gone». Over a scratch folder: R → C → G
  const FP2 = path.join(D, 'tree-proc'), [TR, TC, TG] = [0, 1, 2].map((k) => 4194304 + 9400 + k);
  const stat = (pid, ppid, start) => `${pid} (sleep) S ${ppid} ${TC} ${TC} 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 ${start} 0`;
  for (const [pid, kids, ppid, start] of [[TR, `${TC}`, 1, 4], [TC, `${TG}`, TR, 5], [TG, '', TC, 6]]) {
    fs.mkdirSync(path.join(FP2, String(pid), 'task', String(pid)), { recursive: true });
    fs.writeFileSync(path.join(FP2, String(pid), 'task', String(pid), 'children'), kids);
    fs.writeFileSync(path.join(FP2, String(pid), 'stat'), stat(pid, ppid, start));
  }
  const treeRead = (P) => { const m = new Map(), t = P.treeOf([TR], { under: m }, { procRoot: FP2 }); return { under: [...m].map(([c, p]) => `${c - TR}<${p - TR}`).join(' '), rows: t.map((x) => `${x.pid - TR}<${x.ppid - TR}`).join(' ') }; };
  const PISRC = fs.readFileSync(path.join(ROOT, 'src/proc-identity.js'), 'utf8');
  const SHADOW = MJ.load('src/proc-identity.js', anchored(PISRC, 'const under = opts.under instanceof Map ? opts.under : new Map(), t = childTreeOf(', 'const under = new Map(), t = childTreeOf(', 'the tree\'s own map, shadowing the caller\'s'), 'tree-under-shadow');
  const tu = treeRead(PI), tx = treeRead(SHADOW);
  ok(tu.under === '1<0 2<1' && tu.rows === '1<0 2<1', `PI.treeOf FILLS THE CALLER's MAP: each row's listed parent in the map the caller handed (the session end reads its master's wrapper from it — B-318f) and on each row (the engine's, B-25a2): ${tu.under}`, tu);
  ok(tx.under === '' && tx.rows === '1<0 2<1', 'RED (a map of treeOf\'s own, as the unit first had it): the caller\'s map stays empty — the end would find no wrapper (the law above bites)', tx);
}
{
  // the hard step over a STUBBED tree (as §2's mark kill): its listing — J a hub by its shape under the wrapper, H a conversation listed
  // under J, P a plain job process; G a plain member of the job's group (the group's case). Every signal a note, nothing real signalled
  const WR = 4194304 + 9100, J = WR + 1, H = WR + 2, P = WR + 3, G = WR + 4;
  const hardStep = async (tag, { members, shapes }) => {
    const dd = path.join(D, tag); fs.mkdirSync(dd, { recursive: true });
    const logs = [], sent = [];
    const jm = new (require(path.join(ROOT, 'src/jobs.js')).JobManager)({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [] });
    jm._hubAncestors = () => new Set(); jm._runLogLine = () => { }; jm._runLogFile = () => null;   // (the suite reads no machine chain, writes no run log)
    const job = { id: `jb-r9010-${tag}`, kind: 'task', runs: [] };
    const keep = {}; for (const k of ['treeOf', 'signalIdentity', 'keptOut', 'hubShapedIn', 'keptByChain', 'statRest', 'starttimeOf']) keep[k] = PI[k];
    PI.treeOf = () => Object.assign(members.map(([pid, ppid, pgid, comm]) => ({ pid, starttime: 5, bootId: 'b', comm, pgid, ppid })), { cut: false, pruned: 0 });
    PI.signalIdentity = (id) => { sent.push(id.pid); return { ok: true }; }; PI.keptOut = () => []; PI.hubShapedIn = (p) => !!shapes[p]; PI.keptByChain = () => false;
    // B-6eab: the shapes reach the engine through the walk's child — here its in-process stand-in over this stubbed module (each fake
    // member's stat line: its parent and its start, 5)
    const up = new Map(members.map(([pid, ppid]) => [pid, ppid]));
    PI.statRest = (p) => (up.has(Number(p)) ? fakeStat('S', up.get(Number(p)), 5) : null); PI.starttimeOf = (p) => (up.has(Number(p)) ? 5 : null);
    const MW = require(path.join(ROOT, 'src/server/marked-walk.js')); MW.setRunImpl(inProcessWalker(PI));
    let tr = null;
    try { tr = await jm._killTree(job, { pid: WR, starttime: 1 }, { group: false }); await jm.markWalksSettled(); } finally { Object.assign(PI, keep); MW.setRunImpl(null); }
    try { jm.shutdown(); } catch { }
    return { sent: sent.map((p) => p - WR), said: logs.join(' | '), hubInGroup: !!(tr && tr.hubInGroup) };
  };
  const tree = [[J, WR, J, 'node'], [H, J, H, 'claude'], [P, WR, P, 'sleep']];
  const e = await hardStep('e', { members: tree, shapes: { [J]: true } }), er = await hardStep('e-red', { members: tree, shapes: {} });
  ok(e.sent.join() === '3' && /left alone 2 processes: a VibeSpace hub started inside the job and what it runs/.test(e.said), '(e) THE ENGINE\'s HARD STEP judges its tree by its listing: J (a hub of this checkout by its shape, standing) and H (listed under it) are never killed — P is; said in the job\'s log', e);
  ok(er.sent.includes(1) && er.sent.includes(2), 'RED (the shape rule\'s input taken away — no hub by its shape): the hard step kills the hub and its conversation (the law above bites)', er);
  const g = await hardStep('e-group', { members: [[J, WR, WR, 'node'], [H, J, H, 'claude'], [G, WR, WR, 'sleep']], shapes: { [J]: true } });
  ok(g.hubInGroup === true && g.sent.join() === '4', '(e) A HUB IN THE JOB\'s GROUP: the group\'s members killed one by one (G), the hub and H left — and the group\'s SIGKILL goes to the leader alone (_killGroup reads it)', g);
}
{
  // 主开发 r9097, THE TEST LIVES AT THE WRITER: a scope holding J (a hub of this checkout by its shape, standing), its conversation H and the
  // job's own P (deaf). PI stubbed (no read of the machine, every signal a note); the fake kernel's cgroup.kill a scratch file (written ⇒
  // the scope killed whole). Each road with its RED: a copy of the engine whose writer has no test
  const WR2 = 4194304 + 9200, J2 = WR2 + 1, H2 = WR2 + 2, P2 = WR2 + 3, KF = path.join(D, 'r9097-scope');
  fs.mkdirSync(KF, { recursive: true });
  const parents2 = { [J2]: WR2, [H2]: J2, [P2]: WR2 };
  const writerScene = async (Mod, tag, road, opts = {}) => {
    const dd = path.join(D, `r9097-${tag}`); fs.mkdirSync(dd, { recursive: true });
    fs.writeFileSync(path.join(KF, 'cgroup.kill'), '');
    const jm = new Mod.JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: () => { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [], hubCgroup: '/not/this/hub', reapReadMs: 2000, reapConfirmMs: 5 });
    const scope = { unit: `jobs-r9097-${tag}.scope`, dir: KF, cg: '/fake/r9097' };
    const keep = {}; for (const k of ['statRest', 'hubShapedIn', 'keptByChain', 'identityOf', 'signalIdentity', 'starttimeOf']) keep[k] = PI[k];
    const sent = [];
    PI.statRest = (p) => (parents2[p] ? fakeStat('S', parents2[p], 5) : null); PI.starttimeOf = (p) => (parents2[p] ? 5 : null);   // B-6eab: each start, 5
    const MW = require(path.join(ROOT, 'src/server/marked-walk.js')); MW.setRunImpl(inProcessWalker(PI));   // B-6eab: the shapes through the walk's stand-in
    PI.hubShapedIn = (p) => Number(p) === J2;
    PI.keptByChain = (p, k, o = {}) => { for (let q = Number(p), hop = 0; q > 1 && hop < 8; q = parents2[q] || 0, hop++) { if (o.stop && o.stop.has(q)) return false; if (o.isRoot && o.isRoot(q)) return true; } return false; };
    PI.identityOf = (p) => ({ pid: Number(p), starttime: 5, bootId: 'b' });
    PI.signalIdentity = (id) => { sent.push(id.pid); return { ok: true }; };
    const reads = (opts.reads || [[J2, H2, P2]]).slice(); jm._scopeProcs = async () => { const r = reads.length > 1 ? reads.shift() : reads[0]; return r === null ? null : r.map(String); };
    jm._hubAncestors = () => new Set(); jm._runScope = () => scope; jm._runWrapper = () => WR2; jm._hubIsMain = () => false;
    let r = null;
    try {
      if (road === 'retry') {   // the FIRST way round answered «refused»: this is the NEXT tick of the kill step
        const job = { id: `jb-r9097-${tag}`, kind: 'task', runs: [{ startedAt: 1 }] };
        job._scopeKilled = { unit: scope.unit, at: Date.now(), r: 'refused' };
        let p = null; const ks = jm._killScope.bind(jm); jm._killScope = (...a) => (p = ks(...a));
        jm._escalate(job, scope, 'it did not end');
        r = p ? await p : 'not asked';
      } else {   // the reap: the wrapper's end said «not empty» (or left none) — its one read of the pass handed to the writer
        const job = { id: `jb-r9097-${tag}`, kind: 'task', runs: [{ startedAt: 1 }] };
        jm._readExit = () => null; jm._hubMainOf = () => false; jm._wrapperUnproven = () => ''; jm._ctlJson = () => null; if (!opts.realSaid) jm._reapSaid = () => true;
        r = await jm._reapOnce(job, job.runs[0]);
        if (opts.then) {   // a later pass of the same reap (the first's kill no longer in flight: a fresh one) — what the first did, read before it
          const w1 = fs.readFileSync(path.join(KF, 'cgroup.kill'), 'utf8') === '1', s1 = sent.map((p) => p - WR2);
          r = { first: r, firstWritten: w1, firstSent: s1, then: await opts.then(jm, job, scope) };
        }
        if (r && typeof r === 'object') r.forced = job.runs[0].forced;
      }
    } finally { Object.assign(PI, keep); MW.setRunImpl(null); }
    const written = fs.readFileSync(path.join(KF, 'cgroup.kill'), 'utf8') === '1';
    try { jm.shutdown(); } catch { }
    return { r, written, sent: [...new Set(sent)].map((p) => p - WR2), forced: r && r.forced };
  };
  const real2 = require(path.join(ROOT, 'src/jobs.js')), JSRC2 = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const NOTEST = MJ.load('src/jobs.js', anchored(JSRC2, "      if (held) { if (held === 'hub') out.shaped = true; else out.unshaped = true; return this._killAroundHub(scope, out, wrapper, at); }\n", '', 'r9097: the writer without its test'), 'r9097-notest');
  for (const road of ['retry', 'reap']) {
    const c = await writerScene(real2, road, road), x = await writerScene(NOTEST, `${road}-red`, road);
    ok(!c.written && !c.sent.includes(1) && !c.sent.includes(2) && c.sent.includes(3), `r9097 THE TEST AT THE WRITER — ${road === 'retry' ? 'the kill step\'s NEXT tick after a first way round that answered «refused»' : 'the reap, its one read handed to the writer'}: the scope's kill is NOT written; nothing of J (a hub by its shape) or H is signalled; the job's P one by one (answer ${c.r})`, c);
    ok(x.written, `RED (the test taken out of the writer) — ${road}: cgroup.kill written over J and H (the law above bites)`, x);
  }
  // 主开发 r9134, NOT READ IS NEVER YES FOR GOOD, AND NEVER NO AT ONCE — the reap of an ENDED run (its wrapper gone) whose scope's list
  // does not read: its first pass writes no kill (said by the caller, read again at every pass); at the bound — UNREAD_KILL_MS from its
  // first unread pass, a CLOCK SEAM (the engine's stamp moved back), never a real minute — the kill is written all the same and said
  // with its own reason. A second scene: the list reads inside the bound — killed around the hub, nothing blind. RED: a copy whose
  // writer kills at once on an unread list — over J, a hub by its shape
  const AT_ONCE = MJ.load('src/jobs.js', anchored(JSRC2, '      if (!ended || unreadMs < (this.d.unreadKillMs ?? UNREAD_KILL_MS)) {', '      if (false) {', 'r9134: the blind kill at once'), 'r9134-at-once');
  const atBound = (jm, job, scope) => { jm._unreadSince.set(scope.unit, jm._unreadSince.get(scope.unit) - 60000); return jm._reapOnce(job, job.runs[0]); };
  const readsLater = (jm, job) => jm._reapOnce(job, job.runs[0]);
  const BLIND = /^stopped by force: its wrapper was gone and its scope did not answer a read in 2 s — its list could not be read for 6\d s: its scope was killed all the same \(whatever was in it ended — a VibeSpace hub the job started among it, if there was one\)$/;
  const b = await writerScene(real2, 'r9134-blind', 'reap', { reads: [null], then: atBound, realSaid: true });
  ok(b.r.first === false && !b.r.firstWritten && !b.r.firstSent.length && b.r.then === true && b.written && BLIND.test(b.forced || ''), `r9134 AN UNREAD LIST WRITES NO KILL AT ONCE: the reap's first pass over a scope whose list does not read wrote nothing (answer ${b.r.first}); at the bound (its first unread pass's stamp 60 s back — a seam) its kill is written all the same: «${b.forced}»`, b);
  // its reads: the first pass's (none), the next pass's and the kill around the hub's first look (J, H, P), then its look after P's kill (J, H)
  const READS = [null, [J2, H2, P2], [J2, H2, P2], [J2, H2]];
  const w = await writerScene(real2, 'r9134-reads', 'reap', { reads: READS, then: readsLater, realSaid: true });
  ok(w.r.first === false && !w.r.firstWritten && w.r.then === true && !w.written && !w.sent.includes(1) && !w.sent.includes(2) && w.sent.includes(3) && /its scope holds a VibeSpace hub of this checkout/.test(w.forced || '') && !/all the same/.test(w.forced || ''), `r9134 THE LIST READS INSIDE THE BOUND: its first pass unread (nothing written), the next reads J, H, P — killed around the hub (P alone), nothing blind: «${w.forced}»`, w);
  for (const [tag, then, reads] of [['blind', atBound, [null]], ['reads', readsLater, READS]]) {
    const x = await writerScene(AT_ONCE, `r9134-${tag}-red`, 'reap', { reads, then });
    ok(x.r.firstWritten, `RED (the kill at once on an unread list) — ${tag}: the first pass wrote cgroup.kill over J (a hub by its shape) and H (the law above bites)`, x);
  }
}
{
  // r9097 (1) THE GROUP RUNG's OTHER HALF: a hub J in the job's GROUP sends the group's SIGKILL to the leader alone — so the marked walk
  // must not skip the group's members: G, the job's own helper re-parented out of the tree but still in its group, carrying the run's
  // mark, is signalled by the walk; RED: the old skip (as if the group's signal had reached it)
  const WR3 = 4194304 + 9300, J3 = WR3 + 1, G3 = WR3 + 2;
  const walkScene = async (Mod, tag) => {
    const dd = path.join(D, `r9097g-${tag}`); fs.mkdirSync(dd, { recursive: true });
    const logs = [], sent = [];
    const jm = new Mod.JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [] });
    jm._hubAncestors = () => new Set(); jm._runLogLine = () => { }; jm._runLogFile = () => null; jm._runScope = () => null;
    const job = { id: `jb-r9097g-${tag}`, kind: 'task', runs: [{ startedAt: 1700000000000 }] };
    const keep = {}; for (const k of ['treeOf', 'membersOf', 'signalIdentity', 'keptOut', 'pgidOf', 'hubShapedIn', 'keptByChain', 'statRest', 'starttimeOf']) keep[k] = PI[k];
    const up3 = new Map([[J3, WR3], [G3, 1]]);   // B-6eab: the fake stat lines the walk's stand-in reads the shapes by (start 5)
    PI.statRest = (p) => (up3.has(Number(p)) ? fakeStat('S', up3.get(Number(p)), 5) : null); PI.starttimeOf = (p) => (up3.has(Number(p)) ? 5 : null);
    PI.treeOf = () => Object.assign([{ pid: J3, starttime: 5, bootId: 'b', comm: 'node', pgid: WR3, ppid: WR3 }], { cut: false, pruned: 0 });
    PI.membersOf = () => Object.assign([{ pid: G3, starttime: 5, bootId: 'b' }], { scan: { scanned: 1, total: 1, cut: false } });
    PI.signalIdentity = (id) => { sent.push(id.pid); return { ok: true }; }; PI.keptOut = () => []; PI.pgidOf = (p) => (Number(p) === G3 ? WR3 : 0);
    PI.hubShapedIn = (p) => Number(p) === J3; PI.keptByChain = () => false;
    const MW = require(path.join(ROOT, 'src/server/marked-walk.js')); MW.setRunImpl(inProcessWalker(PI));
    let tr = null;
    try { tr = await jm._killTree(job, { pid: WR3, starttime: 1 }, { group: false }); if (typeof jm.markWalksSettled === 'function') await jm.markWalksSettled(); } finally { Object.assign(PI, keep); MW.setRunImpl(null); }
    try { jm.shutdown(); } catch { }
    return { sent: sent.map((p) => p - WR3), hubInGroup: !!(tr && tr.hubInGroup) };
  };
  const JSRC3 = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const OLDSKIP = MJ.load('src/jobs.js', anchored(JSRC3, '(!(group || hubInGroup) && PI.pgidOf(id.pid) === Number(stamp.pid))', '(!group && PI.pgidOf(id.pid) === Number(stamp.pid))', 'r9097 (1): the old skip'), 'r9097-oldskip');
  const g = await walkScene(require(path.join(ROOT, 'src/jobs.js')), 'cure'), gx = await walkScene(OLDSKIP, 'red');
  ok(g.hubInGroup === true && g.sent.includes(2) && !g.sent.includes(1), 'r9097 (1) A HUB IN THE JOB\'s GROUP: the group\'s SIGKILL goes to the leader alone, so the marked walk ends G (the job\'s helper out of the tree, still in its group, carrying the run\'s mark) — J never', g);
  ok(!gx.sent.includes(2), 'RED (the old skip — as if the group\'s signal had reached it): G survives the force, unsaid (the law above bites)', gx);
}
console.log('§13b B-6eab (主开发 r11363) — the kill road reads no job process\'s command line on the hub\'s loop: the shapes are read off it (the walk\'s child), kept by number and start; one unread is never killed blind');
{
  const MW = require(path.join(ROOT, 'src/server/marked-walk.js'));
  const JS6 = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const cut6 = (from, to) => { const a = JS6.indexOf(from), b = JS6.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`B-6eab: the copy's anchor is not in the source (${from.slice(0, 60)})`); return JS6.slice(a, b + to.length); };
  // the job: its main (sh) in its group, and under it a member OUTSIDE its group (setsid) — the tree's to judge by its shape; `late`: the
  // main forks one more outside its group when the leg drops its trigger file (born on the leg's word)
  // 主开发 r14772 (a): that one is born RE-PARENTED (a subshell starts it and ends at once) — in no tree under the wrapper, so no act's tree
  // read, the first or a later one (the sweep honours a forced stop again while the wrapper lives), can list it: only the run's mark reaches it
  const argvOf = (dd, { late = false } = {}) => ['sh', '-c', `setsid sh -c 'echo $$ > ${JSON.stringify(path.join(dd, 'out.pid'))}; exec sleep 341' & `
    + `while :; do ${late ? `if [ -e ${JSON.stringify(path.join(dd, 'trig'))} ]; then rm -f ${JSON.stringify(path.join(dd, 'trig'))}; ( setsid sh -c 'echo $$ > ${JSON.stringify(path.join(dd, 'late.pid'))}; exec sleep 342' & ); fi; ` : ''}sleep 0.05; done`];
  const pidIn = (f) => { try { return Number(fs.readFileSync(f, 'utf8').trim()) || 0; } catch { return 0; } };
  // A PID FILE SAYS A PROCESS BEGAN, not that it is what the act will judge: between its `echo $$` and its `exec sleep` a member is a shell,
  // then reads EMPTY, then is another program — and the act never kills one it could not read, nor one whose program changed after it was
  // judged (主开发 r11636). At a load of 28 the press fell into that window: THE LAW red with the product right (run
  // a68773b16-20261222175248-both, first try: 9118 ms, its neighbours' 1.1 s and the two waits of 4 s for a member left alive by law). So a
  // scene presses only once its member's exec has LANDED: its name, asleep, its command line read
  const landed = (p) => { try { return p > 1 && PI.commOf(p) === 'sleep' && PI.stateOf(p) === 'S' && fs.readFileSync(`/proc/${p}/cmdline`).length > 0; } catch { return false; } };
  const logOf = (r) => r.log || '';
  // the press, captured: the forced stop's reply as the routes send it (stopIntentAnswer) — when it came, what it said, whether the act was done
  const pressOf = (jm, cap, onAnswer = null) => { const s0 = jm.stop.bind(jm); jm.stop = (j, o) => { const r = s0(j, o); cap.at = Date.now(); jm.stopIntentAnswer(j, r, () => { cap.answeredAt = Date.now(); cap.reply = JSON.parse(JSON.stringify(r)); cap.actDone = !!(j._killAct && j._killAct.done); cap.askIn = j._killAct && j._killAct.askEnd != null ? j._killAct.askEnd - j._killAct.at : null; if (onAnswer) onAnswer(); }); return r; }; };
  // `expect`: the processes the scene expects GONE (waited for on their fact); none expected alive is ever waited for (the suite's time)
  const scene6 = timed(async (Mod, tag, { deps = {}, late = false, hook = null, keepAll = false, expect = keepAll ? [] : ['out'], pids = null } = {}) => {
    const dd = path.join(D, tag); fs.mkdirSync(dd, { recursive: true });
    const cap = {}, ids = {};
    const r = await jobScene(WRAP, tag, { force: true, jobsMod: Mod, deps, argv: argvOf(dd, { late }), ready: () => landed(pidIn(path.join(dd, 'out.pid'))),
      before: ({ jm, tree, stamp }) => {
        ids.out = PI.identityOf(pidIn(path.join(dd, 'out.pid'))); mine.push(ids.out);
        cap.baseOut = tree.filter((m) => m.pid !== Number(stamp && stamp.pid) && m.pgid !== Number(stamp && stamp.pid)).length;   // the scene's own members outside the wrapper's group at the press — printed as a FACT, never the formation's measure (主开发 r14598 (3))
        if (pids) for (const m of [...tree, ids.out]) pids.add(Number(m.pid));   // the law's witness: this scene's own processes
        if (hook) hook({ jm, dd, cap, ids, stamp });
        if (!cap.hooked) pressOf(jm, cap);
        return { ...(keepAll ? { keep: new Set(tree.map((m) => m.pid)) } : {}), after: async () => {
          for (const k of expect) if (ids[k]) await until(() => PI.aliveIdentity(ids[k]) === false, 4000);
          const run = jm.jobs.size ? [...jm.jobs.values()][0].runs.slice(-1)[0] : null;
          return { outAlive: PI.aliveIdentity(ids.out) === true, lateAlive: ids.late ? PI.aliveIdentity(ids.late) === true : null, forced: (run && run.forced) || '' };
        } };
      } });
    for (const id of [ids.out, ids.late]) if (id && PI.aliveIdentity(id) === true) PI.signalIdentity(id, 'SIGKILL');
    return { ...r, cap };
  });

  // THE LAW (placed): a read of a command line that HOLDS (a hung mount's memory lock), stubbed on this process's PI — 100 ms a call on
  // whatever thread calls it. The forced stop's act judges its tree by shapes the walk's OWN child read (its own process: the stub never
  // reaches it): no call on the hub's thread, the member outside the group judged and killed. RED: this tip's sync read, in a copy
  const OLD_ROOT = '  _hubShapeRoot() { const shaped = new Map(); return (q) => { const k = Number(q); if (!shaped.has(k)) shaped.set(k, k !== process.pid && PI.hubShapedIn(k, require(\'path\').resolve(__dirname, \'..\'))); return shaped.get(k); }; }\n';
  const R_SYNC = MJ.load('src/jobs.js', anchored(JS6, cut6('  _hubShapeRoot({ unknownAs = true } = {}) {\n', '    f.unknown = unknown; f.misses = 0;\n    return f;\n  }\n'), OLD_ROOT, 'B-6eab: this tip\'s shape read on the hub\'s loop'), 'b6eab-sync');
  // the stub stands over every scene below (they run at once); a call is COUNTED by the scene whose process it asks, and HELD (100 ms) only
  // on the law scenes' own processes — the other scenes' in-process walks pass through it untouched
  const lawPids = new Set(), lawRPids = new Set(), calls = [];
  let heldMs = 0; const sh0 = PI.hubShapedIn;
  // the law says WHERE the shapes are read, never how soon: its act's bound is wide (the engine's own is 3 s), and what the act itself says it
  // left running — a shape not read, a program changed after it was judged — with the member alive is NOT FORMED by name, never this law broken
  const LAW_ACT_MS = 20000, lawOf = (Mod, tag, pids) => scene6(Mod, tag, { pids, deps: { killActMs: LAW_ACT_MS } });

  // (b) A SHAPE NEVER READ: the shape ask never answers (the shape seam held for good), the act's bound 400 ms. Nothing it could not
  // judge is killed: the wrapper alone (the group holds members not judged), the job's processes left running — said in the job's log,
  // on the run's end words (never «stopped»), and in the press's reply. RED: a copy whose judge reads an unread shape as «no hub»
  // its mark walk answers marks but NO shapes (the walk's child reads none here either): a member outside the group that the act's tree
  // read missed (a listing cut under load) meets that walk unjudged too — held, never killed blind
  const NEVER = { shapeWalk: { runImpl: () => new Promise(() => { }) }, markWalk: { runImpl: (c, a, o) => inProcessWalker(PI)(c, a.filter((x) => !/^--shapes|^--stop=/.test(String(x))), o) }, killActMs: 400 };
  const R_BLIND6 = MJ.load('src/jobs.js', anchored(anchored(JS6, '    let safe = judge(true);\n    if (safe.unknown.size) { await this._askShapes([...safe.unknown], by); startNow.clear(); safe = judge(true); }\n',
    '    let safe = judge(false);\n    if (safe.unknown.size) { await this._askShapes([...safe.unknown], by); startNow.clear(); safe = judge(false); }   /* RED: an unread shape read as «no hub» */\n', 'B-6eab: killed blind'),
    'hubs = this._hubTest(w0, { unknownAs: true }), hubsU', 'hubs = this._hubTest(w0, { unknownAs: false }), hubsU', 'B-6eab: killed blind (its mark walk too)'), 'b6eab-blind');
  // (c) THE BOUND FROM THE ACT's START: an earlier shape ask HELD (the seam's first call never answers until the leg releases it, when the
  // press is answered); the act's bound 600 ms. The act ends inside its bound — its wait for the earlier ask counted in it — and the
  // press is answered while the earlier ask is still held. RED: a copy whose wait for an earlier ask is not bounded
  // each scene its own held ask; a later ask answers only after 200 ms, as a walk's child at best does (its start alone takes more than a
  // millisecond) — so an ask left a millisecond of its bound by the earlier one's wait (the timers' clock and Date.now() part by a hair)
  // finds no time, as on a machine (the 12-13 QUIET reading's UTC red: the stand-in answered at once inside that hair)
  const C_ACT_MS = 600;   // the act's bound handed to the engine (killActMs) — and the leg's one more wait after the press's answer
  const PRIOR = (held) => { let first = true; return { shapeWalk: { runImpl: (c, a, o) => { if (first) { first = false; return new Promise((res) => { held.res = res; }); } return new Promise((res) => setTimeout(res, 200)).then(() => inProcessWalker(PI)(c, a, o)); } }, killActMs: C_ACT_MS }; };
  const R_UNBOUND = MJ.load('src/jobs.js', anchored(JS6, '    const p = this._within(prior, Math.max(0, by - now())).then(go, go);\n', '    const p = prior.then(go, go);   /* RED: the wait for an earlier ask not bounded */\n', 'B-6eab: the earlier ask\'s wait unbounded'), 'b6eab-unbound');
  const cScene = async (Mod, tag) => {
    const heldAsk = {}, deps = PRIOR(heldAsk);
    return scene6(Mod, tag, { deps, keepAll: true, hook: ({ jm, cap }) => {
      jm._askShapes([Number(PI.ppidOf(process.pid)) || 2], Date.now() + 60000);   // the earlier ask: the seam's first call, held
      // HARDENED (the follow's own leg, read red twice at load — f4 gate 2 UTC at load 13.5, B-8e39 gate 1 box at load 41: {actDone false,
      // askIn null}): the act's bounded wait for the held ask and the press's wait for the act end at ONE deadline, so at load either timer
      // could fire first, and the leg let the held ask go AT the press's answer — a loaded cure read like its red. Now the held ask STAYS
      // held past the answer; the leg lets it go only once the act has ended, or one more act bound after the answer (the mechanism's own
      // constant): the cure's act ENDS ON ITS OWN while the earlier ask is still held (its wait bounded); the red's waits on, never ending
      const actOf = () => [...jm.jobs.values()].map((x) => x._killAct).find(Boolean);
      const release = () => { if (cap.released) return; const act = actOf(); cap.released = true; cap.doneAtRelease = !!(act && act.done); cap.askInAtRelease = act && act.askEnd != null ? act.askEnd - act.at : null; if (heldAsk.res) heldAsk.res({ started: true, code: 0, signal: null, stdout: JSON.stringify({ rows: [], scan: null, shapes: [] }) + '\n', stderr: '' }); };
      cap.hooked = true; pressOf(jm, cap, () => { cap.priorHeldAtAnswer = !cap.released; until(() => { const act = actOf(); return !!(act && act.done); }, C_ACT_MS).then(release, release); });
    } });
  };
  // (a) A CHILD BORN BETWEEN THE LISTING AND THE WALK's ANSWER: the act's shape ask, at the seam, drops the trigger and waits for the child
  // the main forks on it (outside its group, carrying the run's mark — in no listing of the act) before it answers (the shapes read here, by
  // the walk's own answer). What catches it: the run's mark walk the act starts AFTER its kills (it reads after the child was born), judged
  // by the shapes that walk read. RED: a copy with no mark walk after the act — the child born in the gap is left
  // train 2.369.452's hosted try (主开发 r14530): THE SCENE FORMS BY CONSTRUCTION — the trigger drops only at a shape ask made while the act is
  // in flight (its record on the job, not done): the child is then born after the act read its tree, never before it
  // 主开发 r14772 (a) — run 50803377467's hosted try (listed 2 against base 1, road none): THE DROP ONLY AFTER THE ACT's OWN RECORD OF ITS
  // LISTING. The scene's wrap of the tree read (below) marks the act in flight whose tree it has read; the trigger drops only at an ask made
  // while THAT act is in flight — the child is born after that act's first listing by a fact the leg holds, not by the code's order alone
  const LATE = (dd, ids, at = {}) => { let first = true; return { shapeWalk: { runImpl: (c, a, o) => {
    const act = at.jm ? [...at.jm.jobs.values()].map((j) => j._killAct).find((x) => x && !x.done) : null;
    const inAct = !!act && at.listedAct === act;
    if (!first || !inAct) return inProcessWalker(PI)(c, a, o);
    first = false; fs.writeFileSync(path.join(dd, 'trig'), '');
    // 主开发 r14598 (1), (2): THE DROP MARKED, THE CHILD's WAIT's OWN RESULT KEPT — and that wait sits well INSIDE the act's own shape ask (3 s of
    // its 5 s bound: a child born at 4.9 s would time the act's ask out and read the leg red with the product right)
    const lf = at.facts || (at.facts = {}); lf.droppedAt = Date.now();
    // r14772 (a): its birth waited for as a fact — alive, AND in no tree under the wrapper (re-parented: its starter's subshell ended)
    const lp = () => pidIn(path.join(dd, 'late.pid'));
    return until(() => landed(lp()) && PI.aliveIdentity(PI.identityOf(lp())) === true && !tree0([at.wpid]).some((m) => Number(m.pid) === lp()), 3000).then((born) => { lf.childWait = born ? `born (re-parented) ${Date.now() - lf.droppedAt} ms after the drop` : `TIMED OUT after ${Date.now() - lf.droppedAt} ms (its bound 3 s)`; ids.late = PI.identityOf(pidIn(path.join(dd, 'late.pid'))); if (ids.late) mine.push(ids.late); return inProcessWalker(PI)(c, a, o); });
  } } }; };
  const R_NOMARK = MJ.load('src/jobs.js', anchored(JS6, '    const marks = !!(run0 && run0.startedAt) && !(sc && sc.dir), ko = marks ? ', '    const marks = false, ko = marks ? ', 'B-6eab: no mark walk after the act'), 'b6eab-nomark');
  const lateAts = [];   // r14772 (a): the late scenes, read by the tree read's and the signal's wraps below
  const aScene = (Mod, tag, expect) => { const dd = path.join(D, tag), ids0 = {}, at = { ids: ids0 }; lateAts.push(at); fs.mkdirSync(dd, { recursive: true }); return scene6(Mod, tag, { late: true, expect, deps: { ...LATE(dd, ids0, at), killActMs: 5000 }, hook: ({ ids, jm, cap, stamp }) => { at.jm = jm; at.wpid = Number(stamp && stamp.pid) || 0; cap.lateFacts = at.facts || (at.facts = {}); Object.defineProperty(ids, 'late', { get: () => ids0.late, set: (v) => { ids0.late = v; }, enumerable: true }); } }); };
  MW.setRunImpl(null);   // the walk's own child (the product's road) — a scene's stand-in rides its own engine's seam
  PI.hubShapedIn = (p, ...rest) => { const k = Number(p); calls.push(k); if (lawPids.has(k) || lawRPids.has(k)) { const t = Date.now(); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); heldMs += Date.now() - t; } return sh0(p, ...rest); };
  // r14772 (a): THE ACT's OWN RECORD OF ITS LISTING — a tree read rooted at a late scene's wrapper, made while that scene's act is in flight,
  // marks that act once the read is made; and every SIGKILL of the late child (by its identity) is kept with the step that sent it (the
  // act's tree «job …'s tree», its mark walk «job …'s mark», the scene's own end): the facts its formation is judged by
  const tree0 = PI.treeOf, sig0 = PI.signalIdentity;
  PI.treeOf = function (roots, ...rest) {
    const out = tree0.call(this, roots, ...rest);
    for (const at of lateAts) {
      if (!at.jm || !at.wpid || !Array.isArray(roots) || !roots.some((p) => Number(p) === at.wpid)) continue;
      const act = [...at.jm.jobs.values()].map((j) => j._killAct).find((x) => x && !x.done);
      if (act) at.listedAct = act;
    }
    return out;
  };
  PI.signalIdentity = function (id, sig, o, ...rest) {
    const r = sig0.call(this, id, sig, o, ...rest);
    for (const at of lateAts) { const L = at.ids.late; if (sig !== 'SIGKILL' || !L || !id || Number(id.pid) !== Number(L.pid) || Number(id.starttime) !== Number(L.starttime)) continue; const lf = at.facts || (at.facts = {}); (lf.lateBy || (lf.lateBy = [])).push({ by: (o && o.what) || 'the scene', ok: !!(r && r.ok), ...(r && !r.ok ? { why: r.why } : {}) }); }
    return r;
  };
  let law, lawR, b, bR, c, cR, a, aR;
  try {
    [law, lawR, b, bR, c, cR, a, aR] = await Promise.all([lawOf(require(path.join(ROOT, 'src/jobs.js')), 'b6eab-law', lawPids), lawOf(R_SYNC, 'b6eab-law-red', lawRPids),
      scene6(require(path.join(ROOT, 'src/jobs.js')), 'b6eab-never', { deps: NEVER, keepAll: true }), scene6(R_BLIND6, 'b6eab-never-red', { deps: NEVER }),
      cScene(require(path.join(ROOT, 'src/jobs.js')), 'b6eab-bound'), cScene(R_UNBOUND, 'b6eab-bound-red'),
      aScene(require(path.join(ROOT, 'src/jobs.js')), 'b6eab-late', ['out', 'late']), aScene(R_NOMARK, 'b6eab-late-red', ['out'])]);
  } finally { PI.hubShapedIn = sh0; PI.treeOf = tree0; PI.signalIdentity = sig0; }
  const lw = { calls: calls.filter((k) => lawPids.has(k)).length, outAlive: law.after && law.after.outAlive }, lwR = { calls: calls.filter((k) => lawRPids.has(k)).length, heldMs, outAlive: lawR.after && lawR.after.outAlive };
  const lwLeft = (/[^;—|]*(?:shape could not be read in [\d.]+ s|program changed after (?:it was|they were) judged)/.exec(`${logOf(law)} | ${law.said || ''}`) || [''])[0].trim();
  if (lw.calls === 0 && lw.outAlive === true && lwLeft) ok(false, 'NOT FORMED — B-6eab THE LAW: the member outside the group stands and the act says it left what it could not judge, so nothing is said of where the shapes are read', { ...lw, act: lwLeft });
  else ok(lw.calls === 0 && lw.outAlive === false, `B-6eab THE LAW: the forced stop's act read NO command line of its job's processes on the hub's thread (${lw.calls} calls of the held read for them) — the shapes came from the walk's child; the member outside the group was judged and killed`, { ...lw, said: law.said, forced: law.after && law.after.forced });
  ok(lwR.calls > 0 && lwR.heldMs >= 100, `RED (this tip's shape read on the loop, in a copy): the act called the held read on the hub's thread for its job's processes ${lwR.calls} time(s) — the hub held ${lwR.heldMs} ms (the law above bites)`, lwR);
  const bw = { outAlive: b.after && b.after.outAlive, forced: b.after && b.after.forced, reply: b.cap.reply, said: /not stopped: their shape could not be read in 0\.4 s \(never killed blind\) — left running/.test(logOf(b)) };
  ok(bw.outAlive === true && /^not stopped whole: its owner forced its stop — its wrapper was killed/.test(bw.forced || '') && / it could not judge are left running/.test(bw.forced || '') && bw.said && !!(bw.reply && bw.reply.kill && bw.reply.kill.held >= 1),
    '(b) A SHAPE NEVER READ: nothing it could not judge is killed — the wrapper alone, the job\'s processes left running; said in the job\'s log, on the run\'s end («not stopped whole», never «stopped») and in the press\'s reply (kill.held); one ask in the act, inside its bound (nothing asks after the run ended: said)', bw);
  ok(bR.after && bR.after.outAlive === false, 'RED (an unread shape read as «no hub», in a copy): the member outside the group is killed blind (the law above bites)', { outAlive: bR.after && bR.after.outAlive });
  const cw = { actDone: c.cap.actDone, priorHeld: c.cap.priorHeldAtAnswer, answeredIn: c.cap.answeredAt - c.cap.at, askIn: c.cap.askIn, kill: c.cap.reply && c.cap.reply.kill, doneAtRelease: c.cap.doneAtRelease, askInAtRelease: c.cap.askInAtRelease };
  // judged on THE ACT's OWN RECORD of where its asks ended (the follow, 主开发 r11626 — never the wall clock between two processes' timers)
  // the reply's own words are the act's (done: what it held, if any; at its bound: «still being judged») — judged in §12, not here
  ok(cw.priorHeld === true && cw.doneAtRelease === true && cw.askInAtRelease != null, `(c) THE BOUND FROM THE ACT's START: with an earlier shape ask HELD — still held when the act ended — the act ENDED ON ITS OWN, its asks ending ${cw.askInAtRelease} ms into its ${C_ACT_MS} ms bound (its own record; its wait for that ask counted in it); the press answered while the earlier ask was still held (${cw.actDone ? 'the act done' : cw.kill && cw.kill.pending ? '«still being judged» at its bound' : 'its reply in'} at ${cw.answeredIn} ms)`, cw);
  ok(cR.cap.priorHeldAtAnswer === true && cR.cap.doneAtRelease === false, 'RED (the wait for an earlier ask not bounded, in a copy): one act bound past the press\'s answer the act was still waiting on the earlier ask — it never ends on its own (the law above bites)', { actDone: cR.cap.actDone, doneAtRelease: cR.cap.doneAtRelease });
  // 主开发 r14530 / r14539: THE LAW JUDGED BY THE ROAD THE PRODUCT TOOK, AND SAID — the forced end's own line and the job's [jobs] lines
  // printed beside the facts (every forced-end line: the act's tree and its mark walk may say theirs on two lines; the act's count of what it
  // killed outside its group and the scene's own members there at the press, as facts). THE CHILD IS BORN AFTER THE ACT's FIRST LISTING BY
  // CONSTRUCTION: its trigger rides the act's own shape ask, which _killTreeAct makes after it read its tree (src/jobs.js: the listing, then
  // _askShapes) — never a count that a transient member could move; NOT FORMED by name for a child never born. ROAD ONE: the act's own
  // mark walk signalled the child (its sentence «… carrying its run's mark outside its group (re-parented)»). ROAD TWO (a loaded machine's
  // lawful road): a forced line says the mark could not be read whole, and a later line of the job's log names what carried its mark (the
  // next road's own words). Red only for a child left alive or an end that no road said
  const logLines = (r) => logOf(r).split('\n');
  const formOf = (r) => {
    const L = logLines(r), F = L.filter((l) => l.includes('its forced end')), lastF = L.map((l) => l.includes('its forced end')).lastIndexOf(true);
    const counts = F.map((l) => /killed (\d+) process(?:es)? it started outside its group/.exec(l)).filter(Boolean).map((m) => Number(m[1]));
    const listed = counts.length ? Math.max(...counts) : 0, base = r.cap && Number.isFinite(r.cap.baseOut) ? r.cap.baseOut : null;
    const born = !!(r.after && r.after.lateAlive !== null && r.after.lateAlive !== undefined), lf = (r.cap && r.cap.lateFacts) || {}, dropped = !!lf.droppedAt, childWait = lf.childWait || (dropped ? 'not ended' : null);
    const roadOne = F.some((l) => /carrying its run's mark outside its group \(re-parented\)/.test(l)), partial = F.some((l) => /its mark could not be read|its mark's scan read|its walk for what carries its mark was ended at its/.test(l));   // r14598 (3): an ended walk's honest «may be left» too
    const later = lastF >= 0 ? L.slice(lastF + 1).filter((x) => x.includes('[jobs]') && /mark/.test(x)) : [];
    // 主开发 r14772 (a): A CHILD AN ACT's TREE KILL ENDED (by its identity, the step's own name on the signal) stood in that act's listing —
    // in its count, never in no listing of the act: NOT FORMED by name, whatever the count says
    const lateBy = lf.lateBy || [], byTree = lateBy.some((x) => x.ok && /'s tree$/.test(String(x.by)));
    return { born, dropped, childWait, listed, base, lateBy, byTree, formed: born && !byTree, road: roadOne ? 'one' : partial && later.length ? 'two' : partial ? 'two (no later line)' : 'none', forced: F.map((x) => x.slice(-300)), later: later.map((x) => x.slice(0, 300)), jobsLines: L.filter((x) => x.includes('[jobs]')).slice(-6).map((x) => x.slice(0, 300)) };
  };
  // 主开发 r14783 (2): «BY THE TREE» RESTS ON THE PRODUCT's OWN WORD — the act's tree kill (src/jobs.js _killTreeAct) hands its signal the
  // step name «job <id>'s tree»; pinned where it is passed, so a changed word reads red HERE, never the formation above silently true
  const TREE_WORD = "for (const m of tree) { const r = PI.signalIdentity(m, 'SIGKILL', { what: `job ${job.id}'s tree` });";
  const ktaAt = JS6.indexOf('  async _killTreeAct('), twAt = ktaAt < 0 ? -1 : JS6.indexOf(TREE_WORD, ktaAt), endAt = ktaAt < 0 ? -1 : JS6.indexOf('\n  _walkMarked(', ktaAt);
  ok(ktaAt >= 0 && twAt > ktaAt && endAt > twAt && JS6.split(TREE_WORD).length === 2, '(a) THE STEP\'s NAME PINNED (r14783 (2)): the act\'s tree kill passes «job …\'s tree» to its signal, once, inside _killTreeAct — the word the leg\'s «by the tree» fact reads', { ktaAt, twAt, endAt });
  const aForm = formOf(a), aRForm = formOf(aR);
  const aw = { lateAlive: a.after && a.after.lateAlive, outAlive: a.after && a.after.outAlive, ...aForm };
  const whyNot = (fm) => (!fm.dropped ? 'the trigger never dropped (no shape ask while an act whose own listing was read ran)' : fm.byTree ? `the child stood in an act's listing: that act's tree kill ended it by its identity (its count «killed ${fm.listed} …», the scene's own outside its group at the press ${fm.base}) — no road of the mark walk's` : `the trigger dropped and the late child's own wait ${fm.childWait}`);
  if (!aForm.formed) ok(false, `NOT FORMED — (a) A CHILD BORN BETWEEN THE LISTING AND THE WALK's ANSWER: ${whyNot(aForm)} — nothing of it is judged`, aw);
  else ok(aw.lateAlive === false && aw.outAlive === false && (aForm.road === 'one' || aForm.road === 'two'), `(a) A CHILD BORN BETWEEN THE LISTING AND THE WALK's ANSWER (outside its group, in no listing of the act) does not escape — judged by the road the product took: ${aForm.road === 'one' ? 'ROAD ONE, the run\'s mark walk the act starts after its kills signalled it (its sentence said)' : aForm.road === 'two' ? 'ROAD TWO, the act\'s walk could not read the mark whole (said) and the next road ended it (its own words)' : `NO ROAD SAID its end (road: ${aForm.road})`}`, aw);
  if (!aRForm.formed) ok(false, `NOT FORMED — RED (no mark walk after the act, in a copy): ${whyNot(aRForm)} — nothing of it is judged`, { lateAlive: aR.after && aR.after.lateAlive, ...aRForm });
  else ok(aR.after && aR.after.lateAlive === true, 'RED (no mark walk after the act, in a copy): the child born in the gap is left running (the law above bites) — red by a child ALIVE, whatever the road', { lateAlive: aR.after && aR.after.lateAlive, ...aRForm });
}
console.log('§15 主开发 r12408 / r12417 / r12425 — THE STOP AT ITS INTENT\'s BOUND: one telling a process, by construction (the word in memory before the group\'s signal)');
{
  // THE HOSTED RED (the train tip 155c7c78c, test-jobs-memory-scopes ㊾ on a slow runner): the intent missed its bound, the engine's group
  // SIGTERM went all the same, and the wrapper — finding no intent on disk — told every member again: the deaf helper heard it TWICE. The
  // cure: at the bound, on the group branch, the engine WRITES THE STOP's WORD in a memory place and only then makes the group's signal.
  // THE SCENES' ROADS ARE FORMED, never timed: a stand-in writer whose stop.json NEVER lands and whose durable answers «not landed» when the
  // scene's own fact holds (the bound, by construction); the helper a node process (each SIGTERM it takes, one line). Where two tellings
  // could reach the helper together (one pending bit: the kernel merges them), the scene HOLDS the wrapper (SIGSTOP, through its identity)
  // until the helper has noted the kernel's telling, then continues it: a second telling is then a second line, by construction. The
  // engine's own group signals are counted in this process, per job (the scenes run together). THE KILL LAW: every signal of these scenes
  // is the engine's own (its group signal reaches only the scene's own job group: the job's wrapper leads it) or goes through
  // PI.signalIdentity on an identity the scene read (the held wrapper's SIGSTOP / SIGCONT) — no bare number, no group of the suite's own
  const SHM = '/dev/shm', memOK = (() => { try { return [0x01021994, 0x858458f6].includes(Number(fs.statfsSync(SHM).type) >>> 0); } catch { return false; } })();
  const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const placeOf = (dd) => path.join(SHM, `vibespace-${process.getuid()}-${require('node:crypto').createHash('sha256').update(path.resolve(dd)).digest('hex').slice(0, 12)}`);
  // the bound by construction: stop.json is never written; its durable answers «not landed» once the scene's own fact holds (`when`)
  const neverLands = (jm, when) => {
    const W = jm._writer(), w = Object.create(W), isStop = (file) => /[/\\]stop\.json$/.test(String(file));
    w.dirty = (file, o) => (isStop(file) ? undefined : W.dirty(file, o));
    w.durable = (file, o = {}) => { if (!isStop(file)) return W.durable(file, o); (async () => { await until(when, 15000); if (o.answer) o.answer(false); })(); };
    jm._writer = () => w;
  };
  // the engine's own group signals, per wrapper pid (each one the kernel's telling of that job's whole group); a scene may ask its
  // group-only signal to fail (the word's taking back), the word's presence read just after the act returns
  const groupSends = [], allSends = [], failGroup = new Map(), takenBack = new Map(), realSig = PI.signalIdentity;
  PI.signalIdentity = (id, sig, o = {}) => {
    const pid = Number(id && id.pid);
    if (sig === 'SIGTERM') allSends.push({ pid, group: !!(o && o.group) });   // every SIGTERM the engine makes at this wrapper (its group or it alone)
    if (sig === 'SIGTERM' && o && o.group && o.groupOnly && failGroup.has(pid)) { groupSends.push({ pid, ok: false, only: true }); const wf = failGroup.get(pid); setImmediate(() => takenBack.set(pid, !fs.existsSync(wf))); return { ok: false, why: 'gone' }; }
    const r = realSig(id, sig, o);
    if (sig === 'SIGTERM' && o && o.group) groupSends.push({ pid, ok: !!(r && r.ok), only: !!o.groupOnly });
    return r;
  };
  const HELPER = (f, pidf) => `const fs=require('fs');process.on('SIGTERM',()=>fs.appendFileSync(${JSON.stringify(f)},'T\\n'));fs.writeFileSync(${JSON.stringify(pidf)},String(process.pid));setInterval(()=>{},1e5);`;
  const linesOf = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
  // ONE scene: a task whose main ignores SIGTERM and whose node helper (in its group) notes each SIGTERM; its stop at the bound
  // r12574: `endsFirst` — the main ENDS BY ITSELF (its own flag) and the wrapper's exit is handled FIRST: the scene's copy of the wrapper is
  // held at the top of ended() (a stall of the suite's own: it notes its instant, then waits for the scene's go) across the engine's word and
  // group signal, let go once the helper noted the kernel's telling — the order of the exit and the signal made by construction, never by a
  // signal's arrival. `spawnRoot` — the place the engine judges at the SPAWN (null: none), the stop's place `root` judged again before the
  // press, as a later hub life does
  const boundScene = timed(async (tag, { jobsMod = null, wrapper = WRAP, hold = false, root = SHM, plantStopping = false, plantWord = null, alone = false, landed = false, second = null, fail = false, outside = false, go = false, goAt = 'own', endsFirst = false, spawnRoot } = {}) => {
    const dd = path.join(D, tag); fs.mkdirSync(dd, { recursive: true });
    const END = path.join(dd, 'main.end'), EH = path.join(dd, 'end-held'), EG = path.join(dd, 'end-go');
    let endHeld = false, groupHeard = false;
    const HT = path.join(dd, 'helper.terms'), HP = path.join(dd, 'helper.pid'), HJ = path.join(dd, 'helper.js');
    const OT = path.join(dd, 'out.terms'), OP = path.join(dd, 'out.pid'), OJ = path.join(dd, 'out.js');
    fs.writeFileSync(HJ, HELPER(HT, HP)); if (outside) fs.writeFileSync(OJ, HELPER(OT, OP));
    const wrapperText = typeof wrapper === 'function' ? wrapper(dd) : wrapper;
    let pressed = false, wpid = 0, heldHeard = false, exitPath = '', place = null;
    const mineSends = () => groupSends.filter((g) => g.pid === wpid), mineAll = () => allSends.filter((g) => g.pid === wpid);
    const r = await jobScene(wrapperText, tag, { jobsMod, signalAlone: alone, deps: { memorySample: { stopMs: 800 }, stopIntentMs: 30000, stopWordRoot: spawnRoot === undefined ? root : spawnRoot },
      argv: ['sh', '-c', `${process.execPath} ${JSON.stringify(HJ)} & ${outside ? `setsid ${process.execPath} ${JSON.stringify(OJ)} & ` : ''}trap '' TERM; while ${endsFirst ? `[ ! -e ${JSON.stringify(END)} ]` : ':'}; do sleep 0.05; done${endsFirst ? '; exit 0' : ''}`],
      ready: () => fs.existsSync(HP) && Number(fs.readFileSync(HP, 'utf8')) > 1 && (!outside || (fs.existsSync(OP) && Number(fs.readFileSync(OP, 'utf8')) > 1)),
      before: async ({ jm, stamp }) => {   // r12574: async — the end's scene waits on its own held fact
        const job = [...jm.jobs.values()][0], run = job.runs[job.runs.length - 1];
        wpid = Number(stamp.pid); exitPath = path.join(dd, 'job-logs', job.id, String(run.startedAt), 'exit.json');
        mine.push(PI.identityOf(Number(fs.readFileSync(HP, 'utf8'))));
        if (outside) mine.push(PI.identityOf(Number(fs.readFileSync(OP, 'utf8'))));
        if (spawnRoot !== undefined) { jm.d.stopWordRoot = root; delete jm._wordPlaceRes; }   // the stop's hub judges its place again (a later life's)
        const wp = jm._wordPlace(); place = wp.dir ? jm._wordPaths(wp.dir, job.id, run.startedAt) : null;
        if (plantStopping && place) fs.writeFileSync(place.stopping, JSON.stringify({ at: Date.now(), by: 'drain', wrapper: [wpid, Number(stamp.starttime) || 0] }), { mode: 0o600 });   // the wrapper's own word that it is stopping, as its drain writes it
        if (plantWord && place) fs.writeFileSync(place.word, JSON.stringify(plantWord(stamp, run)), { mode: 0o600 });   // a stray word in its place
        if (fail && place) failGroup.set(wpid, place.word);
        if (endsFirst) { fs.writeFileSync(END, '1'); await until(() => fs.existsSync(EH), 15000); endHeld = fs.existsSync(EH); }   // the main ends by itself; its exit handled, held
        if (endsFirst) (async () => { await until(() => mineSends().length > 0 && linesOf(HT) >= 1, 15000); groupHeard = linesOf(HT) >= 1; fs.writeFileSync(EG, '1'); })();   // let go once the helper noted the kernel's telling
        if (hold) PI.signalIdentity(stamp, 'SIGSTOP');   // the wrapper held across the group's signal (by its identity)
        if (!landed && !alone) neverLands(jm, () => pressed && (!second || second.done));
        if (second) second.arm(jm, job);
        if (hold) (async () => { await until(() => mineSends().length > 0 && linesOf(HT) >= 1, 15000); heldHeard = linesOf(HT) >= 1; PI.signalIdentity(stamp, 'SIGCONT'); })();   // continued only once the helper noted the kernel's telling
        if (go) (async () => { await until(() => fs.existsSync(path.join(dd, `${goAt}-held`)), 15000); fs.writeFileSync(path.join(dd, `${goAt}-go`), '1'); })();   // the held write let go once it noted its instant
        setImmediate(() => { pressed = true; });
        return { after: async () => ({ limitN: jm._wordLimitN || 0 }) };
      } });
    r.helper = linesOf(HT); r.groups = mineSends(); r.sends = mineAll(); r.heldHeard = heldHeard; r.place = place; r.takenBack = takenBack.get(wpid); r.endHeld = endHeld; r.groupHeard = groupHeard;
    if (outside) { r.outside = linesOf(OT); try { r.outAtHold = Number(fs.readFileSync(path.join(dd, `${goAt}-held`), 'utf8')); } catch { r.outAtHold = null; } }
    try { r.exit = JSON.parse(fs.readFileSync(exitPath, 'utf8')); } catch { r.exit = null; }
    try { fs.rmSync(placeOf(dd), { recursive: true, force: true }); } catch { }   // the scene's own memory folder (keyed by its own data folder)
    if (spawnRoot) { try { fs.rmSync(spawnRoot, { recursive: true, force: true }); } catch { } }   // a spawn's own memory root (the scene's)
    return r;
  });
  if (!memOK) console.log(`  - SKIP §15 (by name): ${SHM} is not a memory file system on this machine — the word's road is not this machine's (R6: the group as before)`);
  else {
    const NO_WORD = MJ.load('src/jobs.js', anchored(JSRC, "this._killGroup(job, 'SIGTERM', landed ? null : { run, intent })", "this._killGroup(job, 'SIGTERM')", 'r12417 red: the bound without its word (today)'), 'bound-no-word');
    const NO_JOIN = MJ.load('src/jobs.js', anchored(JSRC, "    if (run && !run.endedAt && run._stopIntent && (run._termPending || job._termAt) && this._runLive(job, run)) {", "    if (false) {", 'r12417 red: a second cause makes a second stop'), 'bound-no-join');
    const NO_TAKEBACK = MJ.load('src/jobs.js', anchored(JSRC, "if (!r.ok) { try { fs.unlinkSync(p.word); } catch { } log(", "if (!r.ok) { log(", 'r12417 red: a word kept after its signal was not made'), 'bound-no-takeback');
    // 主开发 r13200 (2)'s red: the word's act marks nothing — the bound's words chosen with no road read (the base's words on every road)
    const NO_MARK = MJ.load('src/jobs.js', anchored(JSRC, '    if (r.ok && run._stopIntent) run._stopIntent.word = true;', '    /* RED: the road never marked */', 'r13200 red: the bound\'s words with no road read'), 'bound-no-mark');
    const NO_STOPPING = MJ.load('src/jobs.js', anchored(JSRC, "    if (sp && Array.isArray(sp.wrapper) && Number(sp.wrapper[0]) === Number(stamp.pid)", "    if (false && sp && Array.isArray(sp.wrapper) && Number(sp.wrapper[0]) === Number(stamp.pid)", 'r12417 red: the wrapper\'s stopping not read at the act'), 'bound-no-stopping');
    const CLAIM = "  ...(STOP_WORD ? { hears: ['stop-word'], stopWord: STOP_WORD.word } : {}),\n";
    const OLD_STAMP = anchored(WRAP, CLAIM, '', 'r12417: an older wrapper (no capability in its stamp)');
    // r12574 M2's reds: the lined tip's form — the claim made whatever the wrapper was handed — and the engine with no compare of its path
    const CLAIM_ANY = anchored(WRAP, CLAIM, "  hears: ['stop-word'],\n", 'r12574 red: the claim made whatever was handed (the lined tip)');
    const NO_COMPARE = MJ.load('src/jobs.js', anchored(JSRC, '    if (stamp.stopWord !== p.word) {', '    if (false) {', 'r12574 red: the claim trusted, its path never compared'), 'bound-no-compare');
    // r12574 M1: the scene's stall at the top of ended(), before the word's read there; its red, that read taken out
    const END_AT = "async function ended(code, signal) {\n  if (exited) return;\n  exited = true;\n";
    const endHeldAt = (text, dd) => anchored(text, END_AT, `${END_AT}  { const g = new Int32Array(new SharedArrayBuffer(4)); fs.writeFileSync(${JSON.stringify(path.join(dd, 'end-held'))}, '1'); for (let i = 0; i < 300 && !fs.existsSync(${JSON.stringify(path.join(dd, 'end-go'))}); i++) Atomics.wait(g, 0, 0, 50); }   /* r12574 M1's scene: the exit handled first, held */\n`, 'r12574: the end held');
    const END_NO_WORD = anchored(WRAP, "  if (!stopping) { const ws = wordOfThisStop(); if (ws) takeWord(ws, 'SIGTERM'); }\n", '', 'r12574 red: the end reads no word (the lined tip)');
    const OWN_AT = "  try { fs.writeSync(fd, b); logSize += b.length; lastNl = true; } catch { }";
    // at that instant it notes whether ITS OWN TABLE already holds the SIGTERM it sent the process outside the group (its record of
    // the telling, never a race against that process's own note), then waits for the scene's go (a stalled disk, formed)
    const heldAt = (text, dd) => anchored(text, OWN_AT, `  if (stopping && !globalThis.__ownHeldOnce) { globalThis.__ownHeldOnce = 1; let n = 0; try { const op = Number(fs.readFileSync(${JSON.stringify(path.join(dd, 'out.pid'))}, 'utf8')); n = [...termed.keys()].some((k) => k.startsWith(op + ':')) ? 1 : 0; } catch { n = -1; } fs.writeFileSync(${JSON.stringify(path.join(dd, 'own-held'))}, String(n)); const g = new Int32Array(new SharedArrayBuffer(4)); for (let i = 0; i < 300 && !fs.existsSync(${JSON.stringify(path.join(dd, 'own-go'))}); i++) Atomics.wait(g, 0, 0, 50); }   /* r12436: the stop's first own-line write HELD */\n${OWN_AT}`, 'r12436: the own line held');
    const NO_OWN_HOLD = anchored(WRAP, "  if (wordRoad) { ownHeld = true; stoppingInMemory(by); } else markStopping(by);", "  if (wordRoad) { stoppingInMemory(by); } else markStopping(by);", 'r12436 red: the own line before the tellings (the line as it stood)');
    // r12630: the hub's number record's read (keptOutHere's disk branch) HELD the first time it runs with a word in hand — at that instant it
    // notes whether its own table already holds the SIGTERM it sent the process outside the group; its red, the guard as it stood (the
    // memory branch only while the own lines are held: the main door asks first)
    const KO_AT = "  try { const f = path.join(__dirname, '..', 'server.pid'), p = Number(String(fs.readFileSync(f, 'utf8')).trim());";
    const koHeldAt = (text, dd) => anchored(text, KO_AT, `  if (stopWordInHand && !globalThis.__koHeldOnce) { globalThis.__koHeldOnce = 1; let n = 0; try { const op = Number(fs.readFileSync(${JSON.stringify(path.join(dd, 'out.pid'))}, 'utf8')); n = [...termed.keys()].some((k) => k.startsWith(op + ':')) ? 1 : 0; } catch { n = -1; } fs.writeFileSync(${JSON.stringify(path.join(dd, 'ko-held'))}, String(n)); const g = new Int32Array(new SharedArrayBuffer(4)); for (let i = 0; i < 300 && !fs.existsSync(${JSON.stringify(path.join(dd, 'ko-go'))}); i++) Atomics.wait(g, 0, 0, 50); }   /* r12630: the hub record's read HELD */\n${KO_AT}`, 'r12630: the hub record read held');
    const KO_LINES = anchored(WRAP, '  if (stopWordInHand && wordTelling) {', '  if (stopWordInHand && ownHeld) {', 'r12630 red: the memory branch only while the own lines are held (the follow as lined)');
    const ANY_WORD = anchored(WRAP, "return wv && wv.engine && !wv.old && intentStands(w, senderStartOf).stands ? { w, id: wv.id } : null; }", "return w ? { w, id: (wv && wv.id) || 'any' } : null; }", 'r12417 red: a judge that takes any word');
    const timeLimit = () => { const st = { done: false, arm: (jm, job) => { (async () => { await until(() => job.runs[job.runs.length - 1]._termPending, 15000); job.timeoutMs = 1; await jm._sweep(); st.done = true; })(); } }; return st; };
    const stray = (st, run) => ({ sig: 'SIGTERM', at: Date.now(), id: 'stray-1', run: String(Number(run.startedAt) + 1), wrapper: [Number(st.pid), Number(st.starttime) || 0], sender: [process.pid, 0] });
    const OTHER = path.join(SHM, `vs-stop-rung-${process.pid}-other`), OTHER_RED = `${OTHER}-red`;
    for (const d of [OTHER, OTHER_RED]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });   // a spawn's memory root of the scene's own (removed with it)
    // 主开发 r14028: (vi)'s «disk folder» is a folder the ENGINE's OWN place judge takes for not memory (its MEMORY_FS, read from its
    // source; statfs as it reads it) — this suite's scratch first, else this tree; where the machine offers none (its temp root and the
    // tree both memory), that one leg is skipped by name. (On a machine whose temp root is a memory file system, the scratch is memory.)
    const MEM_FS = ((fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8').match(/const MEMORY_FS = new Set\(\[([^\]]+)\]\)/) || [])[1] || '').split(',').map((x) => Number(x.trim())).filter((x) => Number.isFinite(x));
    const notMemory = (d) => { try { return MEM_FS.length > 0 && !MEM_FS.includes(Number(fs.statfsSync(d).type) >>> 0); } catch { return false; } };
    ok(MEM_FS.length > 0, `(vi) the engine's memory numbers (its MEMORY_FS) are read from src/jobs.js: ${MEM_FS.map((x) => '0x' + x.toString(16)).join(', ') || 'NONE FOUND — the constant renamed or reshaped: the leg cannot judge a place, a red, never a skip'} (主开发 r14118)`, { found: MEM_FS });
    const NOTMEM = [D, ROOT].find(notMemory) || null;
    const kindOf = (d) => { try { return '0x' + (Number(fs.statfsSync(d).type) >>> 0).toString(16); } catch (e) { return `unread (${(e && e.code) || e})`; } };
    const NOTMEM_WORDS = NOTMEM === D ? `this suite's scratch (statfs ${kindOf(D)})` : NOTMEM === ROOT ? `this tree — this suite's scratch is memory here (statfs ${kindOf(D)}; the tree ${kindOf(ROOT)})` : 'none';   // r14028: said in its check, the place by its kind (never its path)
    const [A, H, Hr, L, S, Sr, O, N, J, Jr, P, Pr, T, Tr, X, Xr, E, Er, U, Ur, Q, Qr, K, Kr, Wr] = await Promise.all([
      boundScene('w-bound'),                                                 // (i) the bound: its word, then the group's signal
      boundScene('w-held', { hold: true }),                                  // (iii) the wrapper held across the signal: the word is there when it runs
      boundScene('w-held-red', { hold: true, jobsMod: NO_WORD }),            //       RED: today's bound (no word) — the held wrapper walks
      boundScene('w-landed', { landed: true }),                              // (ii) the landing: the intent on disk (the control)
      boundScene('w-stray', { alone: true, plantWord: stray }),              // (iv) another run's word; the wrapper signalled alone
      boundScene('w-stray-red', { alone: true, wrapper: ANY_WORD, plantWord: stray }),
      boundScene('w-old', { wrapper: OLD_STAMP }),                           // (vi) an older stamp: the group as before, said and counted
      NOTMEM ? boundScene('w-notmem', { root: NOTMEM }) : Promise.resolve(null),   // (vi) a place that is not memory: the group as before
      boundScene('w-join', { second: timeLimit() }),                         // (vii) a time limit inside the window joins the stop
      boundScene('w-join-red', { second: timeLimit(), jobsMod: NO_JOIN }),
      boundScene('w-stopping', { plantStopping: true }),                     // (viii) the wrapper already stopping: its leader alone, no word
      boundScene('w-stopping-red', { plantStopping: true, jobsMod: NO_STOPPING }),
      boundScene('w-takeback', { fail: true }),                              // (v) the group's signal not made: the word taken back
      boundScene('w-takeback-red', { fail: true, jobsMod: NO_TAKEBACK }),
      boundScene('w-order', { outside: true, wrapper: (dd) => heldAt(WRAP, dd), go: true }),             // (x) r12436: the own line's write HELD — every telling before it
      boundScene('w-order-red', { outside: true, wrapper: (dd) => heldAt(NO_OWN_HOLD, dd), go: true }),  //     RED: the line as it stood — the own line first
      boundScene('w-end', { endsFirst: true, wrapper: (dd) => endHeldAt(WRAP, dd) }),                    // (xi) r12574 M1: the main ended by itself, its exit handled FIRST
      boundScene('w-end-red', { endsFirst: true, wrapper: (dd) => endHeldAt(END_NO_WORD, dd) }),        //      RED: the end reads no word
      boundScene('w-unhanded', { spawnRoot: null }),                                                    // (xii) r12574 M2: no place at the spawn, a place at the stop
      boundScene('w-unhanded-red', { spawnRoot: null, wrapper: CLAIM_ANY, jobsMod: NO_COMPARE }),       //       RED: the lined tip's form (the claim whatever, no compare)
      boundScene('w-other', { spawnRoot: OTHER }),                                                      // (xiii) r12574 M2: handed another place than the stop's hub's
      boundScene('w-other-red', { spawnRoot: OTHER_RED, jobsMod: NO_COMPARE }),                         //        RED: the path never compared
      boundScene('w-hubrec', { outside: true, wrapper: (dd) => koHeldAt(WRAP, dd), go: true, goAt: 'ko' }),       // (xiv) r12630: the hub record's read HELD — every telling before it
      boundScene('w-hubrec-red', { outside: true, wrapper: (dd) => koHeldAt(KO_LINES, dd), go: true, goAt: 'ko' }), //      RED: the guard as it stood — read at the main door
      boundScene('w-words-red', { jobsMod: NO_MARK }),                                                  // (xv) r13200 (2) RED: the bound's words with no road read
    ]);
    const stopLine = (x) => (/\[job-wrapper\] stop: SIG[A-Z]+ — [\d.]+ s to end \(([^)]*)/.exec(x.log || '') || [])[1] || '';
    ok(A.helper === 1 && A.groups.length === 1 && A.groups[0].only && /at its intent's bound — its word in memory said so/.test(stopLine(A)) && !!A.exit && A.exit.stopWord === true,
      `(i) THE BOUND: the engine wrote its word, then made the group's signal (group-only); the wrapper took it and walked none — the helper heard the stop ONCE (${A.helper})`, { helper: A.helper, groups: A.groups, line: stopLine(A).slice(0, 140), exit: A.exit && A.exit.stopBy });
    ok(H.helper === 1 && H.heldHeard && /its word in memory said so/.test(stopLine(H)),
      `(iii) THE WRAPPER HELD ACROSS THE SIGNAL (its TERM pending when it continued): it found the word — ONE telling (${H.helper})`, { helper: H.helper, heldHeard: H.heldHeard, line: stopLine(H).slice(0, 140) });
    ok(Hr.helper === 2 && Hr.heldHeard && /a signal/.test(stopLine(Hr)),
      `(iii) RED, today's bound (no word): the held wrapper found no intent and walked — the helper heard the stop TWICE (${Hr.helper}): the hosted red, formed`, { helper: Hr.helper, line: stopLine(Hr).slice(0, 140) });
    ok(L.helper === 1 && L.groups.length === 1 && !L.groups[0].only && /the engine signalled its process group/.test(stopLine(L)) && !/its word/.test(stopLine(L)),
      `(ii) THE LANDING (the control: the tellings are read at all): the intent on disk, the engine's road — ONE telling (${L.helper}), no word`, { helper: L.helper, groups: L.groups, line: stopLine(L).slice(0, 140) });
    ok(S.helper === 1 && S.groups.length === 0 && /a signal/.test(stopLine(S)),
      `(iv) A STRAY WORD (another run's) is never taken: the wrapper signalled alone walks — the helper told ONCE, by the walk (${S.helper})`, { helper: S.helper, line: stopLine(S).slice(0, 140) });
    ok(Sr.helper === 0, `(iv) RED: a listener that takes any word marks its group told by a signal never made — the helper told NONE (${Sr.helper})`, { helper: Sr.helper, line: stopLine(Sr).slice(0, 140) });
    ok(O.groups.length === 1 && !O.groups[0].only && O.after && O.after.limitN === 1 && /its wrapper cannot have the stop's word \(an older wrapper, or one handed no word place: it reads no word\): its job's processes may hear the stop twice \(1 stop at its bound without its word since this hub started\)/.test(O.log),
      '(vi) AN OLDER WRAPPER (no capability in its stamp): the group as before — no word, said in the run\'s log and counted (1)', { groups: O.groups, after: O.after });
    if (!N && MEM_FS.length) console.log(`  - SKIP (vi) a place that is not memory (by name): this machine offers no folder outside a memory file system — this suite's scratch (${D}) and this tree (${ROOT}) are both memory; that one leg alone (主开发 r14028)`);
    if (N) ok(N.groups.length === 1 && !N.groups[0].only && N.place === null && N.after && N.after.limitN === 1 && /\(\S+ is not a memory file system\)/.test(N.log),
      `(vi) A PLACE THAT IS NOT MEMORY (a disk folder — here ${NOTMEM_WORDS}): no place, no word — the group as before, said with the place judge's own reason (r12630) and counted (1)`, { groups: N.groups, after: N.after });
    ok(J.groups.length === 1 && J.sends.length === 1 && /its time limit joins the stop already in flight \(its intent not yet on disk\) — no second signal/.test(J.log),
      `(vii) A TIME LIMIT INSIDE THE WINDOW JOINS the stop in flight: ONE signal (${J.sends.length}, the group's), said`, { sends: J.sends });
    ok(Jr.sends.length === 2, `(vii) RED: a copy without the join — the time limit makes a second intent and a SECOND signal (${Jr.sends.length}: its group's again, or its wrapper alone where that wrapper already said it was stopping)`, { sends: Jr.sends });
    ok(P.groups.length === 0 && /its wrapper is already stopping \(drain\) — the wrapper alone hears it and tells its processes once/.test(P.log) && P.helper === 1,
      `(viii) THE WRAPPER ALREADY STOPPING (its own word in memory): the act signals its leader alone — no group signal (${P.groups.length}), no word; the helper told once (${P.helper})`, { groups: P.groups, helper: P.helper });
    ok(Pr.groups.length === 1, `(viii) RED: an act that reads no stopping — the group signalled over a stopping wrapper (${Pr.groups.length})`, { groups: Pr.groups });
    ok(T.groups.length === 1 && T.groups[0].ok === false && T.takenBack === true && T.after && T.after.limitN === 1 && /its group's signal was not made \(gone\) — its word taken back \(1 stop at its bound without its word since this hub started\)/.test(T.log),
      '(v) A WORD WHOSE GROUP SIGNAL WAS NOT MADE is TAKEN BACK at once (never a leader after it): gone from the place, said and COUNTED (r12574 A4: 1)', { groups: T.groups, takenBack: T.takenBack, after: T.after });
    ok(Tr.takenBack === false, '(v) RED: a copy that keeps the word after its signal was not made — it stays in the place for a later TERM to read', { takenBack: Tr.takenBack });
    ok(X.outAtHold === 1 && X.outside === 1 && X.helper === 1,
      `(x) 主开发 r12436: WITH THE WORD IN HAND A STALLED DISK HOLDS NOTHING ONLY THE WRAPPER TELLS — its first own-line write HELD (a stalled disk, formed): its own table already held the SIGTERM it sent the process OUTSIDE the group (${X.outAtHold}); that process heard the stop once (${X.outside})`, { outAtHold: X.outAtHold, outside: X.outside, helper: X.helper });
    ok(Xr.outAtHold === 0, `(x) RED, the line as it stood: the own stop line written FIRST — the process outside the group not yet told when the write was held (${Xr.outAtHold})`, { outAtHold: Xr.outAtHold, outside: Xr.outside });
    ok(E.endHeld && E.groupHeard && E.helper === 1 && E.groups.length === 1 && E.groups[0].only && /at its intent's bound — its word in memory said so; its main process had already ended/.test(stopLine(E)) && !!E.exit && E.exit.stopWord === true,
      `(xi) 主开发 r12574 M1: THE MAIN ENDED BY ITSELF AND ITS EXIT WAS HANDLED FIRST (the wrapper held in ended() across the word and the group's signal): the end read the word by the listener's own judge before any drain — the helper left in the group heard the stop ONCE (${E.helper})`, { endHeld: E.endHeld, groupHeard: E.groupHeard, helper: E.helper, groups: E.groups, line: stopLine(E).slice(0, 160) });
    ok(Er.endHeld && Er.groupHeard && Er.helper === 2, `(xi) RED, the end that reads no word (the lined tip): its drain told the helper again — TWICE (${Er.helper})`, { endHeld: Er.endHeld, groupHeard: Er.groupHeard, helper: Er.helper, line: stopLine(Er).slice(0, 160) });
    ok(K.outAtHold === 1 && K.outside === 1 && K.helper === 1 && /its word in memory said so/.test(stopLine(K)),
      `(xiv) 主开发 r12630: FROM THE WORD's TAKE NOTHING SYNCHRONOUS TO THE DATA DISK BEFORE THE LAST TELLING — the hub's number record's first read with the word in hand HELD (a stalled disk, formed): the wrapper's own table already held the SIGTERM it sent the process OUTSIDE the group (${K.outAtHold}); that process heard the stop once (${K.outside})`, { outAtHold: K.outAtHold, outside: K.outside, helper: K.helper, line: stopLine(K).slice(0, 140) });
    ok(Kr.outAtHold === 0, `(xiv) RED, the guard as it stood (memory only while the own lines are held): the main door read the hub's record on the disk BEFORE any telling — the process outside the group not yet told when that read was held (${Kr.outAtHold})`, { outAtHold: Kr.outAtHold, outside: Kr.outside });
    const LIMIT = (why) => new RegExp(`its wrapper cannot have the stop's word \\(${why}\\): its job's processes may hear the stop twice \\(1 stop at its bound without its word since this hub started\\)`);
    ok(U.groups.length === 1 && !U.groups[0].only && U.after && U.after.limitN === 1 && LIMIT('an older wrapper, or one handed no word place: it reads no word').test(U.log),
      `(xii) 主开发 r12574 M2: NO PLACE AT THE SPAWN, ONE AT THE STOP — the wrapper claims nothing it was not handed: the group as before, said and counted (1; the helper ${U.helper}: the named limit)`, { groups: U.groups, after: U.after, helper: U.helper });
    ok(Ur.groups.length === 1 && Ur.groups[0].only && Ur.after && Ur.after.limitN === 0 && Ur.helper === 2 && !/its wrapper cannot have the stop's word/.test(Ur.log),
      `(xii) RED, the lined tip's form (the claim made whatever was handed, the path never compared): a word nobody reads and a group-only signal — the helper TWICE (${Ur.helper}), nothing said, nothing counted`, { groups: Ur.groups, after: Ur.after, helper: Ur.helper });
    ok(Q.groups.length === 1 && !Q.groups[0].only && Q.after && Q.after.limitN === 1 && LIMIT('its wrapper was handed another word place, or none').test(Q.log),
      `(xiii) 主开发 r12574 M2: HANDED ANOTHER PLACE than the stopping hub's own (another life's): its path compared — the group as before, said and counted (1; the helper ${Q.helper}: the named limit)`, { groups: Q.groups, after: Q.after, helper: Q.helper });
    ok(Qr.groups.length === 1 && Qr.groups[0].only && Qr.after && Qr.after.limitN === 0 && Qr.helper === 2 && !/its wrapper cannot have the stop's word/.test(Qr.log),
      `(xiii) RED, the path never compared: the word written where the wrapper never reads — the helper TWICE (${Qr.helper}), nothing said, nothing counted`, { groups: Qr.groups, after: Qr.after, helper: Qr.helper });
    // 主开发 r13200 (2): THE BOUND's WORDS ARE THE ROAD's, said once its signal is made — read in the journal's line (its run's log and the
    // Stop's reply carry the same words)
    const BW = (x) => (/its stop's intent [^|]*/.exec(x.said || '') || [''])[0].trim();
    const WORD_TAIL = " — its group was signalled with the stop's word in memory: the wrapper takes the stop as the engine's", OWN_TAIL = ' — the wrapper stops by its own walk', NONE_TAIL = ' — no signal was sent';
    ok(BW(A).endsWith(WORD_TAIL) && BW(H).endsWith(WORD_TAIL) && BW(O).endsWith(OWN_TAIL) && BW(P).endsWith(OWN_TAIL) && BW(T).endsWith(NONE_TAIL),
      '(xv) 主开发 r13200 (2): THE BOUND\'s WORDS SAY THE ROAD TAKEN — on the word\'s road (i, iii) «its group was signalled with the stop\'s word in memory: the wrapper takes the stop as the engine\'s»; where no word went (vi an older wrapper, viii a wrapper already stopping) «the wrapper stops by its own walk»; where the group\'s signal was not made (v) «no signal was sent» (主开发 r15427)', { A: BW(A), H: BW(H), O: BW(O), P: BW(P), T: BW(T) });
    ok(Wr.groups.length === 1 && Wr.groups[0].only && Wr.helper === 1 && BW(Wr).endsWith(OWN_TAIL),
      `(xv) RED (a copy whose word's act marks nothing: the words chosen with no road read, as before this unit): the word's road — its group signalled with its word, the helper told once (${Wr.helper}) — says «the wrapper stops by its own walk»`, { groups: Wr.groups, helper: Wr.helper, words: BW(Wr) });
  }
  PI.signalIdentity = realSig;
}

console.log('§14 主开发 r9097 THE CENSUS — every place in the tree that writes a scope\'s kill file or signals a process group is a row; a job\'s scope or group asks for a hub first; a new site, or a job\'s without its test, is red');
{
  const PK = 'process' + '.kill(';   // (never the literal: the kill law's census counts a suite's signal sites)
  const SITE14 = /cgroup\.kill'|'cgroup\.kill|process\.kill\(\s*-|signalIdentity\([^)]*group: *(true|!)|'kill', `--signal=/, COMMENT14 = /^\s*(\/\/|\/?\*|#)/;
  const WRAP_HELD = /const judge = list && kept && kept\.listing \? kept\.listing\(listingOf\(list\)\) : kept;\n\s+const held = list === null \? keptInScope\(\) : judge \?/;
  const WRAP_TERM = /const scopeTerm = \(sig\) => \{[^\n]*const inside = keptInScope\(\); if \(inside\)/;
  // [file, needle, kind, sites, tests (job: each must match the file) | why (own)]
  const KR = [
    ['data/bin/job-wrapper.js', "'kill', `--signal=${sig}`, `${unit}.scope`", 'job', 1, [WRAP_HELD, WRAP_TERM]],   // the manager's kill: forceScope's held judge (its listing); scopeTerm only on an UNREAD list, its kept-out roots by their cgroup file (named: a hub by its shape there is not known)
    ['data/bin/job-wrapper.js', "path.join(scopeDir, 'cgroup.kill')", 'job', 1, [WRAP_HELD]],
    ['src/jobs.js', "const r = PI.signalIdentity(stamp, sig, { group: !inGroup, what: `job ${job.id}`, ...this._actRead(stamp) });", 'job', 1, [/let inGroup = this\._hubInGroup\(stamp\);/, /if \(sig === 'SIGKILL'\) return this\._killAct\(job, run0, stamp, inGroup, onDone\);/]],
    // B-6eab (主开发 r11363): the SIGKILL's group signal is the ACT's — after its tree is judged by shapes read off the loop: the leader alone
    // where a hub, or a process not judged, is in the group
    // B-6eab's follow (主开发 r11626): K3 — the stat lines read again right before the group's signal (a member born during the ask: the leader alone)
    ['src/jobs.js', "sent = live ? PI.signalIdentity(stamp, 'SIGKILL', { group: !leaderAlone, what: `job ${job.id}`, ...this._actRead(stamp) })", 'job', 1, [/const leaderAlone = !!\(inGroup \|\| t\.hubInGroup\);/, /const hubInGroup = t\.some\(\(m\) => held\.has\(m\.pid\) && m\.pgid === Number\(stamp\.pid\)\) \|\| bornInGroup > 0 \|\| secondCut;/, /let safe = judge\(true\);\n\s+if \(safe\.unknown\.size\) \{ await this\._askShapes\(\[\.\.\.safe\.unknown\], by\); startNow\.clear\(\); safe = judge\(true\); \}/, /const fresh = PI\.treeOf\(\[Number\(stamp\.pid\)\], \{ since: Number\(stamp\.starttime\) \|\| 0 \}\);\n\s+const born = fresh\.filter\(/, /const execd = fresh\.filter\(/]],
    ['src/jobs.js', "path.join(scope.dir, 'cgroup.kill')", 'job', 1, [/async _killScope\(scope, out = \{\}, wrapper = 0, listed = undefined, \{ ended = false \} = \{\}\) \{/, /const held = await this\._shapeHeldIn\(listing, this\._askBy\(at\)\);\n\s+if \(held\) \{ if \(held === 'hub'\) out\.shaped = true; else out\.unshaped = true; return this\._killAroundHub\(scope, out, wrapper, at\); \}/, /const again = await this\._scopeProcs\(scope, Math\.max\(1, this\._askBy\(at\) - now\(\)\)\);[\s\S]{0,400}if \(born\) \{ out\.born = born; return this\._killAroundHub\(scope, out, wrapper, at\); \}/]],
    ['src/jobs.js', "{ group: !hubInGroup, what: `job ${l.job.id}'s late wrapper`, ...this._actRead(st) }", 'job', 1, [/const hubInGroup = this\._hubInGroup\(st\);/]],
    // 主开发 r12417 R4 / R6 (the stop at its intent's bound): the group's SIGTERM WITH its word, and the group as today where the word cannot
    // be had — both only on _killGroup's group branch, after its own judgements (the main door, the act's identity, the act's inGroup read)
    ['src/jobs.js', "group = () => tried(PI.signalIdentity(stamp, 'SIGTERM', { group: true, what, ...read }));", 'job', 1, [/if \(word && sig === 'SIGTERM' && !inGroup\) return this\._groupWithWord\(job, stamp, word\);/]],
    ['src/jobs.js', "PI.signalIdentity(stamp, 'SIGTERM', { group: true, groupOnly: true, what, ...read });", 'job', 1, [/if \(word && sig === 'SIGTERM' && !inGroup\) return this\._groupWithWord\(job, stamp, word\);/, /if \(!r\.ok\) \{ try \{ fs\.unlinkSync\(p\.word\); \} catch \{ \} log\(`its group's signal was not made/]],   // SIGTERM, a stop's soft signal: this hub in the group ⇒ the leader alone; a hub by its shape there hears it as it hears every stop (r9010 (a)'s premise)
    ['src/claude-oat-probe.js', PK + "-c.pid, 'SIGKILL')", 'own', 1, 'the tracer groups it spawned itself (detached)'],
    ['src/claude-oat-probe.js', PK + "-child.pid, 'SIGKILL')", 'own', 3, 'the tracer group it spawned'],
    ['src/claude-oat-probe.js', PK + "-vc.pid, 'SIGKILL')", 'own', 2, 'its --version run\'s tracer group'],
    ['src/codex-reset-helper.js', PK + '-child.pid, sig)', 'own', 1, 'its own reset child\'s group'],
    ['src/desktop-serve.js', PK + "-leaderPid, 'SIGTERM')", 'own', 1, 'the display session it started'],
    ['src/desktop-serve.js', PK + "-leaderPid, 'SIGKILL')", 'own', 1, 'the display session it started'],
    ['src/device-mount.js', PK + "-rc.pid, 'SIGKILL')", 'own', 1, 'its own rclone child\'s group'],
    ['src/server/browser-cli-install.js', PK + "-child.pid, 'SIGTERM')", 'own', 1, 'its own install step\'s group'],
    ['src/server/browser-installs.js', PK + "-pid, 'SIGTERM')", 'own', 1, 'a stalled install step it started'],
    ['src/server/child-starter-proc.js', PK + "-c.pid, 'SIGKILL')", 'own', 1, 'the starter\'s session child\'s own group'],
    ['src/server/child-starter.js', PK + "-c.pid, 'SIGKILL')", 'own', 1, 'the old road\'s session child\'s own group'],
    ['src/server/cli-models-door.js', PK + "-child.pid, 'SIGKILL')", 'own', 1, 'its own CLI child\'s group'],
    ['src/server/cli-models-door.js', PK + "-held, 'SIGKILL')", 'own', 1, 'its own CLI group after the leader\'s exit (proven)'],
    ['src/server/provider-test.js', PK + "-held, 'SIGKILL')", 'own', 1, 'the provider Test\'s own CLI group after the leader\'s exit (proven)'],
    ['src/server/provider-test.js', PK + "-child.pid, 'SIGKILL')", 'own', 1, 'the provider Test\'s own CLI group'],
    ['src/mounts.js', PK + '-child.pid, sig)', 'own', 1, 'its own direct rclone run\'s group (B-1e09: spawned detached; its bound, a lock, the caller gone, an access ended, a removal, the hub\'s exit — only while its leader is unreaped)'],
    ['src/server/vault-run-door.js', PK + '-child.pid, sig)', 'own', 1, 'its own vault run child\'s group'],
  ];
  const tracked = spawnSync('git', ['-C', ROOT, 'ls-files', '-z', '--', 'src', 'data/bin', 'server.js'], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 1 << 24 }).stdout.split('\0').filter(Boolean);
  const census14 = (read) => {
    const found = [];
    for (const f of tracked) { let t = ''; try { t = read(f); } catch { continue; } for (const l of t.split('\n')) if (!COMMENT14.test(l) && SITE14.test(l)) found.push({ f, l }); }
    const unlisted = found.filter((x) => !KR.some((r) => r[0] === x.f && x.l.includes(r[1]))).map((x) => `${x.f}: ${x.l.trim().slice(0, 100)}`);
    const wrong = KR.filter((r) => found.filter((x) => x.f === r[0] && x.l.includes(r[1])).length !== r[3]).map((r) => `${r[0]} «${r[1].slice(0, 50)}»`);
    const untested = KR.filter((r) => r[2] === 'job' && !r[4].every((rx) => rx.test(read(r[0])))).map((r) => `${r[0]} «${r[1].slice(0, 50)}»`);
    return { found: found.length, unlisted, wrong, untested };
  };
  const readTree = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const c14 = census14(readTree);
  ok(c14.found === KR.reduce((n, r) => n + r[3], 0) && !c14.unlisted.length && !c14.wrong.length && !c14.untested.length, `r9097 THE CENSUS: ${c14.found} sites in ${tracked.length} tracked files — ${KR.filter((r) => r[2] === 'job').length} rows of a JOB's scope or group, each asking for a hub before it writes or signals; ${KR.filter((r) => r[2] === 'own').length} rows of a group a module spawned itself`, c14);
  const planted = census14((f) => (f === 'src/jobs.js' ? readTree(f) + "\n  try { " + PK + "-made.pid, 'SIGKILL'); } catch { }\n" : readTree(f)));
  ok(planted.unlisted.length === 1, 'RED (a new site with no row): the census names it (the law above bites)', planted.unlisted);
  const bare = census14((f) => (f === 'src/jobs.js' ? readTree(f).replace("      if (held) { if (held === 'hub') out.shaped = true; else out.unshaped = true; return this._killAroundHub(scope, out, wrapper, at); }\n", '') : readTree(f)));
  ok(bare.untested.length === 1 && /cgroup\.kill/.test(bare.untested[0]), 'RED (the writer without its test): the census names the job\'s row (the law above bites)', bare.untested);
}
ok(!expired.length, 'r4294 HARNESS: every wait of the stop scenes met its fact inside its bound — a process read gone or quiet, the forced end\'s sentences in the job\'s log; an expiry is NAMED here, never read silently', expired);

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
