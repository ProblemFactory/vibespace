#!/usr/bin/env node
// test-msg-retry-held-stamp — test-msg-retry-held's ⑬ to ⑮, THE STAMP LAW, moved word for word (主开发 r11063 / r11130, lane bl-tests-a:
// the row stood past nine seconds; each file now under it) over the ONE world scripts/lib/msg-retry-held-world.mjs:
//   ⑬ 主开发 r9100 (a), THE MONEY POINT: a post whose stamp did not land is NOT posted — the frame put back for a short step, said;
//   ⑭ 主开发 r9153: a stall must not multiply the loop's waits — the stamp's synchronous wait is paid ONCE a spell, the landing starts
//      the frames put back;
//   ⑮ 主开发 r9181: the stamp's own budget — the three stamp doors wait at most 500 ms for the park's landing, never the writer's sync
//      bound.
// Their costly red controls run in the heavy twin test-msg-retry-held-stamp-reds (MSG_RETRY_HELD_REDS=1, this whole file); three skip
// lines name that twin (they named test-msg-retry-held-reds before the move); every other moved line is the old suite's own.
// In-process: the real deliverer over scratch data/, a manual clock; nothing is posted anywhere.
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';   // §113's order (主开发 r1845): the first import after node's own
import { closingLog } from './lib/park-landing.mjs';   // r10947: a landing NOT FORMED is counted in the closing line
import { checker } from './lib/check.mjs';
import { require, REPO, ROOT, DELIVER0, DSRC, A, B, stand, tick, world, cut } from './lib/msg-retry-held-world.mjs';   // 主开发 r11130: the ONE world of the two suites

const { ok, report } = checker({ log: closingLog });   // r10947: a landing NOT FORMED is counted in the closing line
// B-7e49 (主开发 r9310 / r9355, lane bl-ci): the red controls whose runs cost seconds (⑭a's alone 10.1 s: the multiplied waits it shows;
// ⑬'s, ⑭b-d's) run in the heavy twin scripts/test-msg-retry-held-stamp-reds.mjs (MSG_RETRY_HELD_REDS=1, this whole file)
const REDS = process.env.MSG_RETRY_HELD_REDS === '1';

let wn = 0;

console.log('⑬ 主开发 r9100 (a), THE MONEY POINT: a post whose stamp did not land is NOT posted — the frame put back for a short step, said');
{
  const SW = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
  const PARK = 'msg-retry.json';
  const run13 = async (DL) => {
    const sdir = path.join(ROOT, `ws${++wn}`); fs.mkdirSync(sdir, { recursive: true });
    const S = STAND.make(sdir), wr = SW.create({ log: () => { }, workerPath: S.path, now: () => 1e9 });
    const posts = [];
    const w = world(DL, { writer: wr, posts, landings: false });   // r10825: its storage REFUSES on purpose — the leg reads the put-back itself
    try {
      w.d.registerOwedWake('test-held', { render: () => ({ text: 'the words of the wake', kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
      w.park(A, 'k-m1');   // parked and on disk: the storage answers
      S.failOn(PARK, true);   // now it refuses — the post's stamp cannot land
      await w.advanceTo(w.c.now + 61_000);   // the wake falls due: the sweep reaches its post
      const refused = S.applied(PARK).filter((x) => x === 'fail').length;
      const said = w.logs.some((l) => /is NOT posted — its stamp did not land on disk/.test(l));
      const left = w.d.retryPeek(A);
      return { refused, posts: posts.length, said, kept: left.length, nextIn: left[0] ? Number(left[0].nextAt) - w.c.now : null };
    } finally { try { w.d.closeRetries(); } catch { } try { wr.stop(); } catch { } }
  };
  const m = await run13(DELIVER0);
  if (!(m.refused >= 1)) console.log(`  SKIP ⑬: the placed refusal was never applied (${JSON.stringify(m)})`);
  else ok(m.posts === 0 && m.said && m.kept === 1 && m.nextIn > 0 && m.nextIn <= 5000, '⑬ a post whose stamp did not land is NOT posted (a hard kill inside it would post it again at the next start: a second billed turn) — the frame kept, put back for a short step, said', m);
  if (!REDS) console.log('    ⑬ RED CONTROL (the stamp door that ignores what its write came back with): run by the heavy twin test-msg-retry-held-stamp-reds (B-7e49; moved by 主开发 r11130)');
  if (REDS) {
  const mx = await run13(cut(DSRC, "    if (stampSpellOpen() || (!writeRetryNow('msg-retry.json: the post\\'s claim stamp', STAMP_FLUSH) && !retryHeld)) {", "    if (stampSpellOpen() || (!writeRetryNow('msg-retry.json: the post\\'s claim stamp', STAMP_FLUSH) && false)) {", 'the stamp door that ignores what its write came back with', 'mr-stamp-ignored'));
  if (!(mx.refused >= 1)) console.log(`  SKIP ⑬ RED: the placed refusal was never applied (${JSON.stringify(mx)})`);
  else ok(mx.posts === 1, '⑬ RED CONTROL (the stamp door that ignores what its write came back with — the release\'s hole): the post goes with its stamp only owed', mx);
  }
}


console.log('⑭ 主开发 r9153, A STALL MUST NOT MULTIPLY THE LOOP\'s WAITS: the stamp\'s synchronous wait is paid ONCE a spell; the landing starts the put-back frames; the step grows; said once');
{
  const SW = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
  const PARK = 'msg-retry.json', NOT_POSTED = /is NOT posted — its stamp did not land on disk/, SPELL_END = /put back in this spell/;
  const cidN = (k) => `bbbbbbbb-0000-4000-8000-${String(k).padStart(12, '0')}`;
  // the suite's clock moved to `to`, every timer fired in its order, each attempt settled with a SHORT bound (a writer that never lands
  // would hold the settle's own landing wait to its bound at every timer)
  const adv = async (w, to) => { for (;;) { w.c.timers.sort((x, y) => x.at - y.at); const t = w.c.timers[0]; if (!t || t.at > to) break; w.c.timers.shift(); w.c.now = Math.max(w.c.now, t.at); t.fn(); await w.d.settleRetries(100); await tick(); } w.c.now = to; await tick(); };   // park-landing: bare — ⑭ places the park's landing itself (a writer that never lands)
  const rig14 = (DL) => {
    const sdir = path.join(ROOT, `ws${++wn}`); fs.mkdirSync(sdir, { recursive: true });
    const wclock = { t: 1e9 }, S = STAND.make(sdir), wr = SW.create({ log: () => { }, workerPath: S.path, now: () => wclock.t });
    const realFlush = wr.flushSync; const F = { n: 0 };
    wr.flushSync = function (names, o) { if ((names || []).some((f) => path.basename(String(f)) === PARK)) F.n++; return realFlush.call(this, names, o); };
    const posts = [], w = world(DL, { writer: wr, posts });
    w.d.registerOwedWake('test-held', { render: () => ({ text: 'the words of the wake', kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
    return { S, wr, wclock, F, posts, w };
  };
  // (a)(b)(d): twelve conversations parked, a writer that never lands, sixty seconds of the suite's clock past their due; then the landing
  const run12 = async (DL) => {
    const R = rig14(DL), { S, wr, wclock, F, posts, w } = R;
    try {
      for (let k = 1; k <= 12; k++) w.park(cidN(k), 'k-s' + k);   // parked and on disk: the storage answers
      S.failOn(PARK, true); F.n = 0;
      const due = w.c.now + 61_000;
      await adv(w, due + 60_000);
      const flushes = F.n, opened = w.logs.filter((l) => NOT_POSTED.test(l)).length, before = posts.length;
      S.failOn(PARK, false); wclock.t += 600000;
      await w.d.whenRetryOnDisk({ timeoutMs: 10000 });   // the writer's own retry lands
      await new Promise((r) => setImmediate(r)); await tick();
      await adv(w, w.c.now + 1);   // ONE millisecond of the suite's clock — far under any put-back step
      return { refused: S.applied(PARK).filter((x) => x === 'fail').length, flushes, opened, before, after: posts.length, ends: w.logs.filter((l) => SPELL_END.test(l)), opened2: w.logs.filter((l) => NOT_POSTED.test(l)).length };
    } finally { try { w.d.closeRetries(); } catch { } try { wr.stop(); } catch { } }
  };
  const g = await run12(DELIVER0);
  if (!(g.refused >= 1)) console.log(`  SKIP ⑭: the placed refusal was never applied (${JSON.stringify(g)})`);
  else {
    ok(g.before === 0 && g.flushes === 1, `⑭a twelve conversations parked, a writer that never lands, sixty seconds of the suite's clock: ONE synchronous flush of the park asked (${g.flushes}) — every later post put back with no wait; none posted (${g.before})`, g);
    ok(g.after === 12, `⑭b the landing starts every put-back frame without waiting for its step: ${g.after} of 12 posted within one millisecond of the suite's clock`, g);
    ok(g.opened === 1 && g.ends.length === 1 && /: (\d+) posts were put back in this spell/.test(g.ends[0]) && Number(/: (\d+) posts were/.exec(g.ends[0])[1]) >= 12, `⑭d said ONCE a spell: its opening line (${g.opened}) and its end with the count («${(g.ends[0] || '').slice(0, 120)}»)`, g);
  }
  if (!REDS) console.log('    ⑭a, ⑭b, ⑭d RED CONTROLS (no spell, the landing starts nothing, a line a try): run by the heavy twin test-msg-retry-held-stamp-reds (B-7e49; moved by 主开发 r11130)');
  if (REDS) {
  const ga = await run12(cut(DSRC, "  const stampSpellOpen = () => (!!stampSpell && (!!parkFailing || !!SW().pending(retryFile))) || spellStuck(retryFile) || slowLeft(retryFile) > 0;", "  const stampSpellOpen = () => false;", 'no spell: a flush a try', 'mr-stamp-flush-each'));
  if (ga.refused >= 1) ok(ga.flushes >= 12, `⑭a RED CONTROL (no spell: the bounded wait paid again at every try): ${ga.flushes} synchronous flushes of the park`, ga);
  const gb = await run12(cut(DSRC, "    for (const e of back) e.nextAt = clock.now() + rest;\n", "", 'the landing starts nothing', 'mr-stamp-landing-idle'));
  if (gb.refused >= 1) ok(gb.after === 0, `⑭b RED CONTROL (the landing starts nothing: each frame waits its step): ${gb.after} posted within the millisecond`, gb);
  const gd = await run12(cut(DSRC, "    if (!stampSpell) {\n      stampSpell = { at: clock.now(), n: 0, entries: new Set() };\n", "    if (true) {\n      if (!stampSpell) stampSpell = { at: clock.now(), n: 0, entries: new Set() };\n", 'a line a try', 'mr-stamp-line-each'));
  if (gd.refused >= 1) ok(gd.opened >= 12, `⑭d RED CONTROL (a line a try): ${gd.opened} lines in one spell`, gd);
  }
  // (c) THE STEP GROWS inside a spell: 5 s doubled to 60 s
  const runSteps = async (DL) => {
    const { S, wr, w } = rig14(DL), X = cidN(99);
    try {
      w.park(X, 'k-c'); S.failOn(PARK, true);
      let prev = Number(w.d.retryPeek(X)[0].nextAt);   // its due: each try runs exactly at the last due, so a step is the next due minus the last
      await adv(w, prev);
      const steps = [];
      for (let i = 0; i < 5; i++) { const e = w.d.retryPeek(X)[0]; if (!e) break; const n = Number(e.nextAt); steps.push(n - prev); prev = n; await adv(w, n); }
      return { refused: S.applied(PARK).filter((x) => x === 'fail').length, steps };
    } finally { try { w.d.closeRetries(); } catch { } try { wr.stop(); } catch { } }
  };
  const c = await runSteps(DELIVER0);
  if (!(c.refused >= 1)) console.log(`  SKIP ⑭c: the placed refusal was never applied (${JSON.stringify(c)})`);
  else ok(c.steps.join() === '5000,10000,20000,40000,60000', `⑭c the step grows inside a spell, 5 s doubled to 60 s: ${c.steps.join(', ')} ms`, c);
  if (!REDS) console.log('    ⑭c RED CONTROL (a fixed step): run by the heavy twin test-msg-retry-held-stamp-reds (B-7e49; moved by 主开发 r11130)');
  if (REDS) {
  const cx = await runSteps(cut(DSRC, "    const step = Math.min(STAMP_STEP_MAX_MS, STAMP_STEP_MS * 2 ** (tries - 1));", "    const step = STAMP_STEP_MS;", 'a fixed step', 'mr-stamp-fixed-step'));
  if (cx.refused >= 1) ok(cx.steps.every((x) => x === 5000), `⑭c RED CONTROL (a fixed step): ${cx.steps.join(', ')} ms`, cx);
  }
}


console.log('⑮ 主开发 r9181, THE STAMP\'s OWN BUDGET: the three stamp doors wait at most 500 ms for the park\'s landing, never the writer\'s sync bound; a stamp that misses it opens the spell; the landing posts it');
{
  const SW = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
  const PARK = 'msg-retry.json';
  const cidN = (k) => `cccccccc-0000-4000-8000-${String(k).padStart(12, '0')}`;
  const isPark = (names) => (names || []).some((f) => path.basename(String(f)) === PARK);
  // the deliverer's clock moved to `to`, every timer fired in its order — NO settle between them (a settle waits for the park's
  // landing, the very thing this leg places after the attempt)
  const adv0 = async (w, to) => { for (;;) { w.c.timers.sort((x, y) => x.at - y.at); const t = w.c.timers[0]; if (!t || t.at > to) break; w.c.timers.shift(); w.c.now = Math.max(w.c.now, t.at); t.fn(); await tick(); await tick(); } w.c.now = to; await tick(); };
  // (1) THE MEASURE (printed, judged nothing): a healthy landing of the park on THIS machine — the real store writer, its own thread's
  // write and rename, timed around each synchronous flush of the park a door that answers «parked» at once asks
  {
    const wr = SW.create({ log: () => { } }), took = [];
    const realFlush = wr.flushSync;
    wr.flushSync = function (names, o) { const t0 = process.hrtime.bigint(); const r = realFlush.call(this, names, o); if (isPark(names) && r && !(r.left || []).length) took.push(Number(process.hrtime.bigint() - t0) / 1e6); return r; };
    const w = world(DELIVER0, { writer: wr, posts: [] });
    try {
      w.d.registerOwedWake('test-held', { render: () => ({ text: 'the words of the wake', kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
      for (let k = 1; k <= 20; k++) w.park(cidN(k), 'k-m' + k);
      const sorted = took.slice().sort((x, y) => x - y), med = sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
      let bytes = 0; try { bytes = fs.statSync(w.file).size; } catch { bytes = 0; }
      console.log(`  ⏱ ⑮ a healthy landing of the park on this machine (the real store writer: its thread's write and rename, the loop's synchronous wait): ${took.length} landings, the median ${med == null ? '—' : med.toFixed(2)} ms, the longest ${sorted.length ? sorted[sorted.length - 1].toFixed(2) : '—'} ms${bytes ? `, the park ${bytes} bytes at the end` : ''} — measured, judged nothing`);
    } finally { try { w.d.closeRetries(); } catch { } try { wr.stop(); } catch { } }
  }
  // (2) A WRITER THAT LANDS AFTER ONE SECOND of its clock (the stand-in thread holds the park's first write; the writer's clock runs
  // twice real time, so one second of it is 500 ms): two conversations due at once. Judged by FACTS, never by a wall-clock bound
  // (test-ci-gate-scripts): the flush came back with the park NOT landed and nothing posted — its milliseconds are read, not judged
  const runSlow = async (DL) => {
    const sdir = path.join(ROOT, `ws${++wn}`); fs.mkdirSync(sdir, { recursive: true });
    const R0 = Date.now(), S = STAND.make(sdir), wr = SW.create({ log: () => { }, workerPath: S.path, now: () => 1e9 + (Date.now() - R0) * 2 });
    const realFlush = wr.flushSync, F = { n: 0, first: null };
    wr.flushSync = function (names, o) { const r = realFlush.call(this, names, o); if (isPark(names)) { F.n++; if (!F.first) F.first = { ms: r && r.ms, budgetMs: r && r.budgetMs, left: !!(r && (r.left || []).some((x) => path.basename(String(x.file)) === PARK)) }; } return r; };
    const posts = [], w = world(DL, { writer: wr, posts });
    try {
      w.d.registerOwedWake('test-held', { render: () => ({ text: 'the words of the wake', kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
      w.park(cidN(31), 'k-x'); w.park(cidN(32), 'k-y');   // parked and on disk: the storage answers
      S.holdSeq(PARK, [500, 0]); F.n = 0; F.first = null;
      await adv0(w, w.c.now + 61_000);
      const flushes = F.n, before = posts.length, first = F.first;
      const landed = await w.d.whenRetryOnDisk({ timeoutMs: 10000 });
      await new Promise((r) => setImmediate(r)); await tick();
      await adv0(w, w.c.now + 1);   // ONE millisecond of the deliverer's clock — far under any put-back step
      return { applied: S.applied(PARK), flushes, before, first, landed, after: posts.length };
    } finally { try { w.d.closeRetries(); } catch { } try { wr.stop(); } catch { } }
  };
  const g = await runSlow(DELIVER0);
  if (!g.applied.includes('hold')) ok(false, `⑮ NOT FORMED: the placed hold of the park's write was never applied (${JSON.stringify(g)})`, g);
  else {
    ok(!!g.first && g.first.budgetMs === 500 && g.first.left && g.before === 0, `⑮ a writer that lands after one second: the stamp's wait ends at its budget (${g.first && g.first.budgetMs} ms) — the flush came back with the park NOT landed (it waited ${g.first && g.first.ms} ms of the writer's clock, read), the frame put back, no post goes (${g.before})`, g);
    ok(g.flushes === 1, `⑮ the count of synchronous flushes of the park stays ONE a spell (${g.flushes}): the second conversation's post put back with no wait`, g);
    ok(g.landed === true && g.after === 2, `⑮ at the landing the frames go at once: ${g.after} of 2 posted within one millisecond of the deliverer's clock`, g);
  }
  const gx = await runSlow(cut(DSRC, "  const STAMP_FLUSH = { budgetMs: AT_ONCE_MS, stamp: true };", "  const STAMP_FLUSH = { budgetMs: null, stamp: true };", 'the default bound', 'mr-stamp-default-bound'));
  if (gx.applied.includes('hold')) ok(!!gx.first && !gx.first.left && gx.before >= 1, `⑮ RED CONTROL (the default bound): the stamp's wait runs until the held write lands — the park landed inside the flush (${gx.first && gx.first.ms} ms of the writer's clock, read) — and the post goes late, inside it (${gx.before} posted)`, gx);
  else ok(false, `⑮ RED CONTROL NOT FORMED: the placed hold was never applied (${JSON.stringify(gx)})`, gx);
}

report();
