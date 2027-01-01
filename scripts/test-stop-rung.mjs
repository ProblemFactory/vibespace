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
import { heldEnds } from './lib/held-ends.mjs';
import { inProcessWalker } from './lib/mark-walk-in-process.mjs';
import { gitEnvFrom } from './git-env.mjs';   // §14: the census lists the TRACKED files   // B-d8f4 (9): the engine's mark walk left the hub's loop — this suite's membersOf stub answers it in-process
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new Error('ok(condition, name): the name is no string — a swapped call'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 5000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(20); } return !!(await fn()); };
const { endKnown } = heldEnds((n, e) => ok(false, n, e));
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
  const slept = () => PI.identityOf(Number(String(spawnSync('sh', ['-c', 'sleep 341 >/dev/null 2>&1 & echo $!'], { encoding: 'utf8' }).stdout || '').trim())) || { pid: 0 };   // number AND start, read right after its start (B-a2fc)
  const vid = slept(), sid = slept(), vp = vid.pid, sp = sid.pid; mine.push(vid, sid);
  await until(() => PI.stateOf(sp) === 'S' && PI.stateOf(vp) === 'S', 3000);
  endKnown(vid, 'the sleep whose kill is placed', 'SIGSTOP'); await until(() => PI.stateOf(vp) === 'T', 3000);
  endKnown(vid, 'the sleep whose kill is placed', 'SIGTERM');
  const atOnce = PI.aliveIdentity(vid) === true, factNow = quietOrGone(vid), spared = quietOrGone(sid);
  setTimeout(() => endKnown(vid, 'the sleep whose kill is placed', 'SIGCONT'), 300);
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
// ── §13, §13b and §15 (the engine's hard step: a hub in the job, the shapes read off the loop, the stop at its intent's bound):
// test-stop-hard-step (split 2026-12-22, 主开发 r15728)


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
    ['src/jobs.js', "sent = live ? PI.signalIdentity(stamp, 'SIGKILL', { group: !leaderAlone, what: `job ${job.id}`, ...this._actRead(stamp) })", 'job', 1, [/const leaderAlone = !!\(inGroup \|\| t\.hubInGroup\);/, /const hubInGroup = t\.some\(\(m\) => held\.has\(m\.pid\) && m\.pgid === Number\(stamp\.pid\)\) \|\| bornInGroup > 0 \|\| secondCut;/, /let safe = judge\(true\);\n\s+if \(safe\.unknown\.size\) \{ await this\._askShapes\(\[\.\.\.safe\.unknown\], by, asked\); startNow\.clear\(\); safe = judge\(true\); \}/, /const fresh = PI\.treeOf\(\[Number\(stamp\.pid\)\], \{ since: Number\(stamp\.starttime\) \|\| 0 \}\);\n\s+const born = fresh\.filter\(/, /const execd = fresh\.filter\(/]],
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
    ['src/agentd/program-act.js', PK + '-c.pid, sig)', 'own', 1, 'the group of the npm, or the program\'s own updater, that a person\'s press started there (detached); behind its leader\'s end only on proof that one of it is alive'],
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
