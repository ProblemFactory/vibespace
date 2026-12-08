#!/usr/bin/env node
// A HOLD IS NAMED BY WHAT FILLS IT: BLOCKED, NOT CPU (lane hub-loop-stalls, the find of (g), 主开发 r6456). src/server/boot-trace.js, in
// process. Measured (the boot suite's clock over a hub whose side file was placed slow as a FIFO, no signal): the trace's CPU sampler
// said a 396 ms hold whose main thread spent 6 ms of CPU was «cpu wrapped (src/server/loop-blame.js:72)» for 377 ms — its ticks inside
// a BLOCKING call land on the JS frame above the call. Now each hold carries the main thread's CPU over it (`cpuMs`), and a hold whose
// CPU is under BLOCKED_SHARE of its span is `blocked`, its sampled frames said «blocked in <frame>».
//   ① THE RULE (PURE): blockedHold(cpu, span) — under a quarter is blocked; at or over it is not; an unknown CPU is never blocked.
//   ② THE FIFO SCENE: the trace running (the sampler on), the main thread reads a FIFO a worker thread answers 300 ms after the
//      read waits in it — the hold is BLOCKED, its CPU a small part of it, its frames «blocked in …».
//   ③ THE CPU CONTROL: 300 ms of pure CPU in this file's frame — the hold is NOT blocked, its frames «cpu …», its CPU most of it.
//   RED: the release's naming (the same trace with the blocked rule taken out) says the FIFO's hold «cpu …».
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const BT = require(path.join(REPO, 'src/server/boot-trace.js'));
const M = mutantCopies('boot-trace-blocked', REPO);
const DIR = scratchDir('boot-trace-blocked');
// a bound that HOLDS the loop (a ref'd timer, cleared once the race is decided): an unref'd one beside a top-level await is exit 13
const within = (p, ms, late = 'late') => { let t = null; const bound = new Promise((r) => { t = setTimeout(() => r(late), ms); }); return Promise.race([p, bound]).finally(() => clearTimeout(t)); };
const until = async (fn, ms) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v || Date.now() > end) return v; await new Promise((r) => setTimeout(r, 20)); } };

console.log('① the rule (PURE)');
ok(BT.blockedHold(6, 396) === true && BT.blockedHold(99, 400) === true, 'a hold whose main thread spent under a quarter of its span on CPU is BLOCKED (6 of 396 ms: the measured create hold)');
ok(BT.blockedHold(100, 400) === false && BT.blockedHold(300, 310) === false, 'a quarter or more is not (the hold is the CPU\'s)');
ok(BT.blockedHold(null, 400) === false && BT.blockedHold(undefined, 400) === false && BT.blockedHold(5, 0) === false, 'an unknown CPU (a runtime without threadCpuUsage) or no span is never said blocked — the release\'s naming');

// the FIFO's server: its only writer; it opens once a reader waits in it (O_WRONLY|O_NONBLOCK succeeds only then), holds HOLD_MS,
// writes, closes, rests 100 ms (a reader's end-of-file read must never meet a second writer)
const HOLD_MS = 300;
const FIFO_SERVER = "const { workerData, parentPort } = require('worker_threads'); const fs = require('fs'); let busy = false, rest = 0;"
  + " const t = setInterval(() => { if (busy || Date.now() < rest) return; let fd; try { fd = fs.openSync(workerData.file, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch { return; }"
  + " busy = true; setTimeout(() => { try { fs.writeSync(fd, 'x'); } catch { } try { fs.closeSync(fd); } catch { } busy = false; rest = Date.now() + 100; }, workerData.D); }, 5);"
  + " parentPort.on('message', (m) => { if (m === 'stop') { clearInterval(t); parentPort.close(); } });";
const fifo = path.join(DIR, 'slow');
const mk = spawnSync('mkfifo', [fifo]);
/** one trace (a module's own start), the FIFO's hold and a CPU hold in it → the two holds as the report says them */
const scene = async (mod, tag) => {
  const T = require(mod);
  const one = T.start({ dataDir: null, env: { VIBESPACE_BOOT_TRACE_CPU: '1' }, windowMs: 60000 });
  one.mainEnd();
  const ticked = await until(() => one.report().mainMs != null, 3000);   // the trace's first turn
  const w = new Worker(FIFO_SERVER, { eval: true, workerData: { file: fifo, D: HOLD_MS } });
  const t0 = performance.now();
  const got = fs.readFileSync(fifo, 'utf8');   // THE BLOCKED HOLD: the main thread waits in the read
  const readMs = Math.round(performance.now() - t0);
  await until(() => one.report().holds.some((h) => h.ms >= HOLD_MS - 50), 3000);   // the trace's next turn recorded it
  const spun = performance.now();
  while (performance.now() - spun < HOLD_MS) JSON.parse('{"n":1}');   // THE CPU HOLD: this file's frame, no call
  await until(() => one.report().holds.filter((h) => h.ms >= HOLD_MS - 50).length >= 2, 3000);
  const rep = one.report({ cpu: true });
  one.close();
  await within(one.done, 3000);
  w.postMessage('stop');
  const big = rep.holds.filter((h) => h.ms >= HOLD_MS - 50).sort((a, b) => a.at - b.at);
  return { tag, ticked: !!ticked, got, readMs, blockedHold: big[0] || null, cpuHold: big[1] || null, sampler: rep.cpu };
};
const words = (h) => (h ? `${h.ms} ms, cpu ${h.cpuMs} ms, ${h.blocked ? 'BLOCKED' : 'not blocked'}: ${[...(h.sites || []), ...(h.faint || [])].map((x) => `${x.ms} ms ${x.what}`).join(' · ') || 'no site'}` : 'no hold');
if (mk.status !== 0) ok(false, `the FIFO is made (mkfifo: ${String(mk.stderr || mk.error || '').trim().slice(0, 120)})`);
else if (typeof process.threadCpuUsage !== 'function') console.log('  ⊘ SKIP: ② ③ — this runtime has no process.threadCpuUsage (the trace then names as the release did)');
else {
  console.log('② ③ the FIFO scene and the CPU control, on the tip\'s trace');
  const tip = await scene(path.join(REPO, 'src/server/boot-trace.js'), 'tip');
  const b = tip.blockedHold, c = tip.cpuHold;
  ok(tip.ticked && tip.got === 'x' && tip.readMs >= HOLD_MS - 20, `the scene is real: the read waited ${tip.readMs} ms in the FIFO and got its byte`);
  ok(!!b && b.blocked === true && Number.isFinite(b.cpuMs) && b.cpuMs < b.ms * BT.BLOCKED_SHARE, `② the FIFO's hold is BLOCKED — ${words(b)}`);
  ok(!!b && [...(b.sites || []), ...(b.faint || [])].length > 0 && [...(b.sites || []), ...(b.faint || [])].every((x) => /^blocked in /.test(x.what)), `② …its sampled frames are said «blocked in …», never «cpu …» — ${words(b)}`);
  ok(!!c && !c.blocked && Number.isFinite(c.cpuMs) && c.cpuMs >= c.ms * BT.BLOCKED_SHARE && (c.sites || []).some((x) => /^cpu .*test-boot-trace-blocked\.mjs/.test(x.what)), `③ THE CPU CONTROL: 300 ms of pure CPU is NOT blocked, its frame «cpu …» in this file — ${words(c)}`);
  // RED: the release's naming — the same trace with the blocked rule taken out
  const src = fs.readFileSync(path.join(REPO, 'src/server/boot-trace.js'), 'utf8');
  const rel = M.write('src/server/boot-trace.js', anchored(src, "    if (blockedHold(g.cpuMs, w.ms)) for (const x of sampled) x.what = String(x.what).replace(/^cpu /, 'blocked in ');", '', 'the release\'s naming'), 'release');
  const red = await scene(rel, 'release');
  const rb = red.blockedHold;
  ok(!!rb && [...(rb.sites || []), ...(rb.faint || [])].some((x) => /^cpu /.test(x.what)) && ![...(rb.sites || []), ...(rb.faint || [])].some((x) => /^blocked in /.test(x.what)), `RED (the release's naming): the same FIFO hold is said «cpu …» — ${words(rb)}`);
}

console.log('④ r10024 / r10118 a hold with no step of its own is named as having none — never the name of a span open at the time');
{
  const nameScene = async (mod) => {
    const T = require(mod);
    const one = T.start({ dataDir: null, env: {}, windowMs: 60000 });
    one.mainEnd();
    await until(() => one.report().mainMs != null, 3000);
    one.span('usage-ledger-warm', new Promise(() => { }));   // a span OPEN across the hold, with no step of its own
    await new Promise((r) => setTimeout(r, BT.TICK_MS * 4));   // the trace's clock turns after it opened: the hold below starts inside the span
    const t0 = performance.now(); while (performance.now() - t0 < BT.HOLD_MS + 60) { }   // the hold: this suite's own loop, no step
    await until(() => one.report().holds.some((h) => h.ms >= BT.HOLD_MS), 3000);
    const h = one.report().holds.find((x) => x.ms >= BT.HOLD_MS);
    return h ? h.name : 'no hold';
  };
  const tipName = await nameScene(path.join(REPO, 'src/server/boot-trace.js'));
  ok(tipName === null, `a hold with no step of its own is named as having none (${JSON.stringify(tipName)}), not after the span open then`);
  const src4 = fs.readFileSync(path.join(REPO, 'src/server/boot-trace.js'), 'utf8');
  const bor = M.write('src/server/boot-trace.js', anchored(src4, '    return null;\n  };\n  // a hold is the span between two turns', "    const sp = spans.filter((x) => x.at <= g.at && (x.ms == null || g.at <= x.at + x.ms)).sort((a, b) => b.at - a.at)[0];\n    return sp ? sp.name : null;\n  };\n  // a hold is the span between two turns", 'r10118-borrowed-name'), 'r10118-borrowed-name');
  const redName = await nameScene(bor);
  ok(redName === 'usage-ledger-warm', `RED (the borrowed name): the same hold named ${JSON.stringify(redName)}, the open span's`);
}
report();
