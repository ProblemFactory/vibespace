#!/usr/bin/env node
// THE LATE REGISTRATION OF A SURVIVOR WHOSE FILES WERE STILL BEING READ (lane hub-loop-stalls, unit 2 of (g), 主开发 r6695 / r6829 / r6937) — the REAL boot-restore in
// process over scratch folders. A survivor whose read is still out at the probes' cap is LISTED and registered when its own read lands, on the RUNNING loop:
//   ① ITS PIN is decided as the registration's road decides it, and written back into its record the same.
//   ② IT READS NOTHING SYNCHRONOUSLY: the slow disk placed under its record, its socket and its pin record; its three late writes are handed the record
//      in hand. RED: the ordinary registration, the late write, and the two other writes without that record.
// These two were ③b's last legs in test-restore-reads, which holds the rest (what is listed, a Stop meanwhile, the seed, the words); moved word for word (row B-434b, lane
// bl-fleet, 主开发 r18760: that suite read close to its ten seconds, and four of these scenes hold the loop on purpose). One world: scripts/lib/restore-reads-world.mjs.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { performance } from 'node:perf_hooks';
import { checker } from './lib/check.mjs';
import { require, REPO, M, BR_REL, BR_SRC, NP, cpuWaitMs, until, sceneOf, restore, FIFO_SERVER, settleFifo, shortCap } from './lib/restore-reads-world.mjs';
const { ok, report } = checker();

await shortCap(async (restoreCapped) => {
  console.log('① the late road\'s pin');
  // THE LATE ROAD's PIN (r6695 (1)): its record read off the loop and decided by restorePin's own rule — the same pin, written back
  // into the meta the same, as the registration's road gives it
  const pinned = async (tag, late) => {
    const sc = sceneOf(tag, [{ fifo: late, side: late ? undefined : { pid: NP(861), childPid: NP(862) }, buf: 'pinned\n', meta: { accountId: 'pool-1' } }]);
    require(path.join(REPO, 'src/pool-pin-record.js')).write(path.dirname(sc.META), 'pool-1', sc.ids[0].sock, { memberId: 'member-2', at: 1793300000500, by: 'user' });
    await restore(sc);
    const listed = !!sc.active.get(sc.ids[0].sock);
    const w = late ? new Worker(FIFO_SERVER, { eval: true, workerData: { file: path.join(sc.BUF, sc.ids[0].id + '.json'), D: 50, text: JSON.stringify({ pid: NP(861), childPid: NP(862) }) } }) : null;
    const recOf = () => { try { return JSON.parse(fs.readFileSync(path.join(sc.META, sc.ids[0].sock + '.json'), 'utf8')); } catch { return null; } };
    await until(() => sc.active.has(sc.ids[0].id) && (recOf() || {}).poolPin);   // registered, and its pin back in its record (the write itself)
    if (w) { w.postMessage('stop'); await settleFifo(path.join(sc.BUF, sc.ids[0].id + '.json'), JSON.stringify({ pid: NP(861), childPid: NP(862) })); }
    const s1 = sc.active.get(sc.ids[0].id), rec = recOf();
    return { listed, pin: s1 ? s1._poolPin : null, metaPin: rec ? rec.poolPin : null };
  };
  const onTime = await pinned('pin-ontime', false), lateP = await pinned('pin-late', true);
  ok(!onTime.listed && lateP.listed && !!lateP.pin && lateP.pin.memberId === 'member-2' && JSON.stringify(lateP.pin) === JSON.stringify(onTime.pin) && JSON.stringify(lateP.metaPin) === JSON.stringify(onTime.metaPin),
    `THE LATE ROAD's PIN is the registration road's: the record decides (${lateP.pin && lateP.pin.memberId}), written back into the meta the same (${JSON.stringify(lateP.metaPin)})`, { onTime, lateP });

  console.log('② the late registration reads nothing synchronously on the running loop');
  // r6695 (1): THE LATE REGISTRATION READS NOTHING SYNCHRONOUSLY ON THE RUNNING LOOP — the slow disk placed under its RECORD as well
  // (a read of it waits 400 ms, a worker answers it), the running loop's longest turn read by the suite's own clock. THE FACT IS THE COUNT of
  // the calls; beside it a turn is judged by its HOLD (主开发 r14289; r18302): its wall gap less the main thread's own wait for a CPU inside
  // it (cpuWaitMs) and less the stand-in writer's own writes. A call that blocks the loop
  // stays in it: the three REDs hold it by such calls. The gap is printed beside it; a machine with no such count is judged by the gap
  // THE SLOW DISK PLACED IN PROCESS: every synchronous file call under the folders the late REGISTRATION reaches — its record, its
  // socket, its pin record — waits REC_MS (the clock blocked, as a slow storage blocks it) and is counted, then answers what the disk
  // holds. The history's catch-up at its ATTACH (restoreCatchUp: one open of the .buf, in the attach's own turn as every survivor's —
  // S3, the piece unit 3 of (g) takes, r6456) is counted apart and named, never slowed here
  const HOLD_IS = cpuWaitMs() !== null ? 'held it' : 'took (this machine keeps no count of the wait for a CPU: the wall gap)';
  const REC_MS = 400;   // a turn that makes one such call holds at least this; one that makes none stays under half of it
  const SYNC_OPS = ['readFileSync', 'statSync', 'lstatSync', 'existsSync', 'openSync', 'readSync', 'readlinkSync', 'readdirSync', 'fstatSync'];
  // r6829 + r6937 (1): the survivor makes ALL THREE late writes — the pin write-back (pool-billed, its pin record naming a member its
  // meta does not), the held-start write (a pool-billed record that never kept its start: persistNoStart) and the billing write (its
  // history's apiKeySource, written once the start's backfill ran: the scene waits on the backfill's own witness, its 3 s made 0)
  const WROTE_ALL = (rec) => !!rec.poolPin && rec.poolPin.memberId === 'member-2' && rec.heldPoolOrigin === 'no-start' && rec.apiKeySource === 'ANTHROPIC_API_KEY';
  const late = async (tag, mod) => {
    const sc = sceneOf(tag, [{ fifo: true, buf: '{"type":"system","subtype":"init","apiKeySource":"ANTHROPIC_API_KEY"}\nlate on a slow disk\n', meta: { accountId: 'pool-1', createdAt: undefined } }], { mod, backfillMs: 0 });
    require(path.join(REPO, 'src/pool-pin-record.js')).write(path.dirname(sc.META), 'pool-1', sc.ids[0].sock, { memberId: 'member-2', at: 1793300000500, by: 'user' });
    const fifo = path.join(sc.BUF, sc.ids[0].id + '.json'), root = path.dirname(sc.META), bufDir = sc.BUF + path.sep;
    await restoreCapped(sc);
    const listed = !!sc.active.get(sc.ids[0].sock);
    await until(() => sc.backfills.n > 0);   // the late billing write is the one AFTER the start's backfill (a fact, its witness)
    const real = {}, wait = new Int32Array(new SharedArrayBuffer(4));
    let calls = 0, attachReads = 0;
    for (const op of SYNC_OPS) { real[op] = fs[op]; fs[op] = function (f, ...a) { if (typeof f === 'string' && f.startsWith(root)) { if (f.startsWith(bufDir)) attachReads++; else { calls++; Atomics.wait(wait, 0, 0, REC_MS); } } return real[op].call(this, f, ...a); }; }
    const ws = new Worker(FIFO_SERVER, { eval: true, workerData: { file: fifo, D: 50, text: JSON.stringify({ pid: NP(841), childPid: NP(842) }) } });   // before the clock: its start is the suite's own work
    let worst = 0, wall = 0, last = performance.now(), lastWait = cpuWaitMs(), lastWrote = sc.wrote.ms, ticks = 0;
    const clock = setInterval(() => { const w = cpuWaitMs(), t = performance.now(), gap = t - last; worst = Math.max(worst, gap - (sc.wrote.ms - lastWrote) - (w === null || lastWait === null ? 0 : w - lastWait)); wall = Math.max(wall, gap); last = t; lastWait = w; lastWrote = sc.wrote.ms; ticks++; }, 10);
    let reg = null;
    try { reg = await until(() => sc.active.has(sc.ids[0].id)); const t0 = ticks; await until(() => ticks >= t0 + 3); }   // the turns after it read by the clock (three of its ticks)
    finally { clearInterval(clock); for (const op of SYNC_OPS) fs[op] = real[op]; ws.postMessage('stop'); }
    await settleFifo(fifo, JSON.stringify({ pid: NP(841), childPid: NP(842) }));
    let wrote = false; try { wrote = WROTE_ALL(JSON.parse(fs.readFileSync(path.join(sc.META, sc.ids[0].sock + '.json'), 'utf8'))); } catch { }
    return { listed, reg: !!reg, worst: Math.round(worst), wall: Math.round(wall), calls, attachReads, wrote };
  };
  const lt = await late('late-loop', path.join(REPO, BR_REL));
  ok(lt.listed && lt.reg && lt.wrote && lt.calls === 0 && lt.worst < REC_MS / 2, `THE LATE REGISTRATION READS NOTHING SYNCHRONOUSLY ON THE RUNNING LOOP (r6695 (1), r6829): on a slow disk under its record, its socket and its pin record (each synchronous call waits ${REC_MS} ms) it is registered when its read lands AND MAKES ITS THREE WRITES — the pin back, the held start, the billing source (r6937 (1)), each handed the record in hand — with ${lt.calls} synchronous calls there; the running loop's longest turn meanwhile ${HOLD_IS} ${lt.worst} ms (by the wall ${lt.wall} ms)`, lt);
  ok(lt.attachReads === 1, `NAMED, NOT CURED HERE: its ATTACH's catch-up opens the history once (${lt.attachReads}), in the attach's own turn as every survivor's — S3, unit 3 of (g)'s (r6456)`, lt);
  const lr = await late('late-loop-red', M.write(BR_REL, anchored(BR_SRC, 'it = registerEach([sockFile], queue, inHand);', 'it = registerEach([sockFile], queue);', 'the late road\'s ordinary registration'), 'late-red'));   // stale-pins: kept — unit 2's late road (the ordinary registration after the listen), planted back as the RED
  const lw = await late('late-write-red', M.write(BR_REL, anchored(BR_SRC, 'writeSessionMeta(sockFile, { ...inHand.meta, ...inHand.patch }, { prev });', 'writeSessionMeta(sockFile, { ...inHand.meta, ...inHand.patch });', 'the late write with no earlier record'), 'late-write-red'));   // stale-pins: kept — the follow's write with no earlier record, planted back as the RED
  ok(lw.reg && lw.wrote && lw.calls >= 1 && lw.worst >= REC_MS * 0.85, `RED (the follow's late write with no earlier record handed, 87c51a689): the writer's owner check read the record on the slow disk (${lw.calls} synchronous call), the running loop held ${lw.worst} ms`, lw);
  ok(lr.reg && lr.calls >= 2 && lr.worst >= REC_MS * 0.85, `RED (unit 2's late road: the ordinary registration again after the listen): ${lr.calls} synchronous calls on the slow disk (its socket's look, its record's read) held the running loop ${lr.worst} ms`, lr);
  // r6937 small (1): THE OTHER TWO LATE WRITES each read the record when it is not handed: the green above makes all three writes with
  // 0 synchronous calls; with the held-start write's and the billing write's earlier record both taken away (the pin write's kept) the
  // same scene makes EXACTLY two — one a write, so a later change that drops either is red above
  const l2 = await late('late-two-red', M.write(BR_REL, anchored(anchored(BR_SRC, 'writeSessionMeta: (s, m) => writeSessionMeta(s, m, { prev: { ...inHand.meta, ...inHand.patch } })', 'writeSessionMeta: (s, m) => writeSessionMeta(s, m)', 'the held-start write with no earlier record'), 'writeSessionMeta(late.sockName, { ...inHand.meta, ...inHand.patch, apiKeySource: src }, { prev: { ...inHand.meta, ...inHand.patch } })', 'writeSessionMeta(late.sockName, { ...inHand.meta, ...inHand.patch, apiKeySource: src })', 'the billing write with no earlier record'), 'late-two-red'));   // stale-pins: kept — the follow's two late writes with no earlier record, planted back as the RED
  ok(l2.reg && l2.wrote && l2.calls === 2 && l2.worst >= REC_MS * 0.85, `RED (the held-start write and the billing write handed no earlier record): the writer's owner check read the record on the slow disk ${l2.calls} times — once a write — the loop held ${l2.worst} ms`, l2);
});
report();
