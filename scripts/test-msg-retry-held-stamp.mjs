#!/usr/bin/env node
// test-msg-retry-held-stamp — test-msg-retry-held's ⑬ to ⑮, THE STAMP LAW, moved word for word (主开发 r11063 / r11130, lane bl-tests-a:
// the row stood past nine seconds; each file now under it) over the ONE world scripts/lib/msg-retry-held-world.mjs:
//   ⑬ 主开发 r9100 (a), THE MONEY POINT: a post whose stamp did not land is NOT posted — the frame put back for a short step, said;
//   ⑭ 主开发 r9153: a stall must not multiply the waits — the stamp's wait is paid ONCE a spell, the landing starts the frames put back;
//   ⑮ B-574d (主开发 r15177, lane lg-store-writes; r9181's 500 ms ON the loop before it): a stamp is waited for OFF the loop, three seconds at
//      most — a disk that takes 700 ms for each write posts at the landing; a landing past the bound puts the frame back and sends it;
//   ⑯ …and what changed while it was waited for is read again before the post: a clear, the stop (the next start posts it), another road's post, a new
//      inbox, a conversation that ended (no post, its letter kept); a hand-over asking meanwhile keeps the floor; a wake that goes down a wrapper's
//      queue (no inbox here) reads the clear and the stop again as well.
// Their costly red controls run in the heavy twin test-msg-retry-held-stamp-reds (MSG_RETRY_HELD_REDS=1, this whole file); three skip
// lines name that twin (they named test-msg-retry-held-reds before the move); ⑬ and ⑭ are the old suite's own but for how a stamp is waited for.
// In-process: the real deliverer over scratch data/, a manual clock; nothing is posted anywhere.
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';   // §113's order (主开发 r1845): the first import after node's own
import { closingLog, parkSettled } from './lib/park-landing.mjs';   // r10947: a landing NOT FORMED is counted in the closing line
import { roomyDoors } from './lib/door-budget.mjs';   // 主开发 r15177: a healthy disk on a loaded machine — the doors of these legs' own writers get room where nothing is placed
import { checker } from './lib/check.mjs';
import { require, REPO, ROOT, DELIVER0, DSRC, A, B, tick, world, cut } from './lib/msg-retry-held-world.mjs';   // 主开发 r11130: the ONE world of the two suites

const { ok, report } = checker({ log: closingLog });   // r10947: a landing NOT FORMED is counted in the closing line
// B-7e49 (主开发 r9310 / r9355, lane bl-ci): the red controls whose runs cost seconds (⑭a's alone 10.1 s: the multiplied waits it shows;
// ⑬'s, ⑭b-d's) run in the heavy twin scripts/test-msg-retry-held-stamp-reds.mjs (MSG_RETRY_HELD_REDS=1, this whole file)
const REDS = process.env.MSG_RETRY_HELD_REDS === '1';

let wn = 0;
const PARK_FILE = 'msg-retry.json', isPark = (names) => (names || []).some((f) => path.basename(String(f)) === PARK_FILE);
/** every attempt in flight ended — a FACT (the deliverer's own count), never a margin; the park's landing is not waited for here (each leg
 *  places it). A sweep runs its conversations one after the other: none in flight over two turns of the loop = the sweep is over */
const idle = async (w, boundMs = 20000) => { const end = Date.now() + boundMs; for (let still = 0; still < 2;) { await tick(); if (!w.d.retryInFlightCount()) { still++; continue; } still = 0; if (Date.now() > end) return false; await new Promise((r) => setTimeout(r, 2)); } return true; };
/** the suite's clock moved to `to`, every timer fired in its order, the attempts it started ended */
const adv = async (w, to) => { for (;;) { w.c.timers.sort((x, y) => x.at - y.at); const t = w.c.timers[0]; if (!t || t.at > to) break; w.c.timers.shift(); w.c.now = Math.max(w.c.now, t.at); t.fn(); await idle(w); } w.c.now = to; await tick(); };   // park-landing: bare — these legs place the park's landing themselves
/** what the stamps asked the writer: `waits` = a stamp handed and waited for off the loop (afterLanding names it), `bounds` = the milliseconds
 *  each named, `flushes` = the park's waits ON the loop. `room`: that wait's own room on a loaded machine — the number the product NAMED is judged, never the machine's time */
const watchStamps = (wr, S, room = 20000) => {
  const F = { waits: 0, flushes: 0, bounds: [], room }; roomyDoors(wr, S);
  const flush = wr.flushSync, after = wr.afterLanding, durable = wr.durable; let stamp = false;
  wr.flushSync = function (names, o) { if (isPark(names)) F.flushes++; return flush.call(this, names, o); };
  wr.afterLanding = function (file, step, o) { if (isPark([file]) && /stamp|posting mark/.test(String(o && o.what))) { F.waits++; stamp = true; } return after.call(this, file, step, o); };
  wr.durable = function (file, o) { if (!stamp || !isPark([file])) return durable.call(this, file, o); stamp = false; F.bounds.push(o.timeoutMs); return durable.call(this, file, { ...o, timeoutMs: Math.max(o.timeoutMs, F.room) }); };
  return F;
};

const IGNORES = ['    if (!wait || await wait({ timeoutMs: stampLandMs })) return true;\n', '    if (!wait || await wait({ timeoutMs: stampLandMs }) || true) return true;\n'];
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
  const mx = await run13(cut(DSRC, IGNORES[0], IGNORES[1], 'the stamp door that ignores what its write came back with', 'mr-stamp-ignored'));
  if (!(mx.refused >= 1)) console.log(`  SKIP ⑬ RED: the placed refusal was never applied (${JSON.stringify(mx)})`);
  else ok(mx.posts === 1, '⑬ RED CONTROL (the stamp door that ignores what its write came back with — the release\'s hole): the post goes with its stamp only owed', mx);
  }
}


console.log('⑭ 主开发 r9153, A STALL MUST NOT MULTIPLY THE WAITS: the stamp\'s wait is paid ONCE a spell, off the loop; the landing starts the put-back frames; the step grows; said once');
{
  const SW = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
  const PARK = 'msg-retry.json', NOT_POSTED = /is NOT posted — its stamp did not land on disk/, SPELL_END = /put back in this spell/;
  const cidN = (k) => `bbbbbbbb-0000-4000-8000-${String(k).padStart(12, '0')}`;
  const rig14 = (DL, o = {}) => {
    const sdir = path.join(ROOT, `ws${++wn}`); fs.mkdirSync(sdir, { recursive: true });
    const wclock = { t: 1e9 }, S = STAND.make(sdir), wr = SW.create({ log: () => { }, workerPath: S.path, now: () => wclock.t });
    const F = watchStamps(wr, S, o.stampLandMs ? 0 : 20000), posts = [], w = world(DL, { writer: wr, posts, ...o });
    w.d.registerOwedWake('test-held', { render: () => ({ text: 'the words of the wake', kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
    return { S, wr, wclock, F, posts, w };
  };
  // (a)(b)(d): twelve conversations parked, a writer that never lands, sixty seconds of the suite's clock past their due; then the landing
  const run12 = async (DL, o = {}) => {
    const R = rig14(DL, o), { S, wr, wclock, F, posts, w } = R;
    try {
      for (let k = 1; k <= 12; k++) w.park(cidN(k), 'k-s' + k);   // parked and on disk: the storage answers
      S.failOn(PARK, true); F.waits = 0; F.flushes = 0;
      const due = w.c.now + 61_000;
      await adv(w, due + 60_000);
      const { waits, flushes } = F, opened = w.logs.filter((l) => NOT_POSTED.test(l)).length, before = posts.length;
      S.failOn(PARK, false); wclock.t += 600000;
      await w.d.whenRetryOnDisk({ timeoutMs: 10000 });   // the writer's own retry lands
      await new Promise((r) => setImmediate(r)); await tick();
      await adv(w, w.c.now + 1);   // ONE millisecond of the suite's clock — far under any put-back step
      return { refused: S.applied(PARK).filter((x) => x === 'fail').length, waits, flushes, opened, before, after: posts.length, ends: w.logs.filter((l) => SPELL_END.test(l)), opened2: w.logs.filter((l) => NOT_POSTED.test(l)).length };
    } finally { try { w.d.closeRetries(); } catch { } try { wr.stop(); } catch { } }
  };
  const g = await run12(DELIVER0);
  if (!(g.refused >= 1)) console.log(`  SKIP ⑭: the placed refusal was never applied (${JSON.stringify(g)})`);
  else {
    ok(g.before === 0 && g.waits === 1 && g.flushes === 0, `⑭a twelve conversations parked, a writer that never lands, sixty seconds of the suite's clock: ONE stamp waited for (${g.waits}), off the loop (${g.flushes} synchronous flushes of the park) — every later post put back with no wait; none posted (${g.before})`, g);
    ok(g.after === 12, `⑭b the landing starts every put-back frame without waiting for its step: ${g.after} of 12 posted within one millisecond of the suite's clock`, g);
    ok(g.opened === 1 && g.ends.length === 1 && /: (\d+) posts were put back in this spell/.test(g.ends[0]) && Number(/: (\d+) posts were/.exec(g.ends[0])[1]) >= 12, `⑭d said ONCE a spell: its opening line (${g.opened}) and its end with the count («${(g.ends[0] || '').slice(0, 120)}»)`, g);
  }
  if (!REDS) console.log('    ⑭a, ⑭b, ⑭d RED CONTROLS (no spell, the landing starts nothing, a line a try): run by the heavy twin test-msg-retry-held-stamp-reds (B-7e49; moved by 主开发 r11130)');
  if (REDS) {
  const ga = await run12(cut(DSRC, "  const stampSpellOpen = () => (!!stampSpell && (!!parkFailing || !!SW().pending(retryFile))) || slowLeft(retryFile) > 0;", "  const stampSpellOpen = () => false;", 'no spell: a wait a try', 'mr-stamp-wait-each'), { stampLandMs: 40 });
  if (ga.refused >= 1) ok(ga.waits >= 12, `⑭a RED CONTROL (no spell: the bounded wait paid again at every try): ${ga.waits} waits for a stamp`, ga);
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


console.log('⑮ B-574d (主开发 r15177), A STAMP IS WAITED FOR OFF THE LOOP, three seconds at most: a disk that takes 700 ms for each write posts at the landing; a landing past the bound puts the frame back, said, and sends it');
{
  const SW = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
  const PARK = PARK_FILE, cidN = (k) => `cccccccc-0000-4000-8000-${String(k).padStart(12, '0')}`;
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
  const rig15 = (DL, o = {}) => {
    const sdir = path.join(ROOT, `ws${++wn}`); fs.mkdirSync(sdir, { recursive: true });
    const S = STAND.make(sdir), wr = SW.create({ log: () => { }, workerPath: S.path }), F = watchStamps(wr, S, o.stampLandMs ? 0 : 20000), posts = [], w = world(DL, { writer: wr, posts, ...o });
    w.d.registerOwedWake('test-held', { render: () => ({ text: 'the words of the wake', kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
    return { S, wr, F, posts, w, end: () => { S.unhold(PARK); try { w.d.closeRetries(); } catch { } try { wr.stop(); } catch { } } };
  };
  const putBacks = (w) => w.logs.filter((l) => /is NOT posted — its stamp did not land on disk \(still in flight at the bound\)/.test(l)).length;
  // (2) A DISK THAT TAKES 700 ms FOR EACH WRITE of the park (the stand-in thread holds every one). Judged by FACTS: what was asked on the loop,
  // what was put back, what was posted by its second landing
  const runSlow = async (DL) => {
    const { S, F, posts, w, end } = rig15(DL);
    try {
      w.park(cidN(31), 'k-x');   // parked and on disk: the storage answers
      S.hold(PARK, 700); F.waits = 0; F.flushes = 0; F.bounds.length = 0;
      await adv(w, w.c.now + 61_000);
      const first = posts.length;
      if (!first) { await w.d.whenRetryOnDisk({ timeoutMs: 20000 }); await tick(); await tick(); await adv(w, w.c.now + 1); }   // …the landing starts it again: one more try
      return { applied: S.applied(PARK).length, waits: F.waits, bounds: F.bounds.join(), flushes: F.flushes, first, posted: posts.length, putBacks: putBacks(w) };
    } finally { end(); }
  };
  const g = await runSlow(DELIVER0);
  if (!g.applied) ok(false, `⑮ NOT FORMED: the placed hold of the park's write was never applied (${JSON.stringify(g)})`, g);
  else ok(g.first === 1 && g.posted === 1 && g.bounds === '3000' && g.flushes === 0 && g.putBacks === 0, `⑮ a disk that takes 700 ms for each write of the park: the due wake is posted at its stamp's landing (${g.first}), nothing put back (${g.putBacks}); the stamp asked for ${g.bounds} ms off the loop, which never waited for it (${g.flushes} synchronous flushes)`, g);
  const gx = await runSlow(cut(DSRC, '  const stampLanded = async (what) => {\n', "  const stampLanded = async (what) => {\n    if (what) { const s0 = spells.get(retryFile); if (s0 && s0.landed) spells.delete(retryFile); return writeRetryNow(what) || retryHeld; }\n", 'the stamp waited for on the loop, 500 ms', 'mr-stamp-on-loop'));
  if (gx.applied) ok(gx.flushes >= 2 && gx.posted === 0, `⑮ RED CONTROL (the stamp waited for ON the loop, half a second: the form before): ${gx.flushes} waits held the loop and the wake was never posted, landing after landing`, gx);
  else ok(false, `⑮ RED CONTROL NOT FORMED: the placed hold was never applied (${JSON.stringify(gx)})`, gx);
  // (3) A LANDING PAST THE BOUND: put back, said once, a door of the park waits for nothing meanwhile; the landing posts it, once
  const runLate = async (DL) => {
    const { S, F, posts, w, end } = rig15(DL, { stampLandMs: 60 });
    try {
      w.park(cidN(41), 'k-l'); S.holdUntil(PARK); F.waits = 0; F.flushes = 0;
      await adv(w, w.c.now + 61_000);
      const before = posts.length, said = putBacks(w), n = F.flushes;
      w.park(cidN(42), 'k-door');   // a delivery parked meanwhile: a door that answers at once
      const door = F.flushes - n;
      F.room = 20000; S.unhold(PARK); const landed = await w.d.whenRetryOnDisk({ timeoutMs: 20000 });
      await tick(); await tick(); await adv(w, w.c.now + 1);   // ONE millisecond of the deliverer's clock — far under any put-back step
      return { applied: S.applied(PARK).length, before, said, door, landed, after: posts.filter((p) => p.cid === cidN(41)).length };
    } finally { end(); }
  };
  const l = await runLate(DELIVER0);
  if (!l.applied) ok(false, `⑮ NOT FORMED: the placed hold of the park's write was never applied (${JSON.stringify(l)})`, l);
  else ok(l.before === 0 && l.said === 1 && l.door === 0 && l.landed === true && l.after === 1, `⑮ a landing past the bound: no post goes (${l.before}), put back and said once (${l.said}), a delivery parked meanwhile waits for nothing (${l.door}); at the landing it goes within one millisecond of the deliverer's clock (${l.after})`, l);
  const lx = await runLate(cut(DSRC, "    if (!parkFailing) openSpell(retryFile);   // late,", "    if (false) openSpell(retryFile);   // late,", 'a late stamp opens nothing for the doors', 'mr-stamp-late-doors'));
  if (lx.applied) ok(lx.door === 1, `⑮ RED CONTROL (a late stamp opens nothing for the doors): the next delivery parked holds the loop for its wait (${lx.door})`, lx);
  else ok(false, `⑮ RED CONTROL NOT FORMED: the placed hold was never applied (${JSON.stringify(lx)})`, lx);
}


console.log('⑯ B-574d (主开发 r15177), THE LOOP TURNS WHILE A STAMP IS WAITED FOR: a clear, the stop, another road\'s post, a new inbox, an end — each read again before the post');
{
  const SW = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
  const PARK = PARK_FILE, OLD = 'the words before the clear', NEW = 'the cleared sentence';
  /** one wake due (`plain`: a letter whose first post timed out), its stamp's write held; `during` runs while the stamp is waited for, then the
   *  storage answers. The owed wake's words are its producer's: its entry holds none of them, as a group's or a job's never does */
  const run16 = async (DL, during, { after = async () => { }, plain = false, queue = false } = {}) => {
    const sdir = path.join(ROOT, `ws${++wn}`); fs.mkdirSync(sdir, { recursive: true });
    const S = STAND.make(sdir), wr = SW.create({ log: () => { }, workerPath: S.path }), F = watchStamps(wr, S), posts = [], inbox = { n: 1 }, dead = queue ? [A] : [], spend = { asked: [], noted: [], given: [] }, sessions = new Map(), w = world(DL, { writer: wr, posts, inbox, dead, spend, sessions, stampLandMs: 20000 });
    const words = { text: OLD };
    if (queue) {   // no inbox on this machine: a live wrapper whose queue takes the frame (its own sidecar says so)
      const wid = 'w-queue', dir = path.join(w.dataDir, 'session-buffers'); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${wid}.json`), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: 'codex', threadId: A, caps: { peerMessage: true } }));
      sessions.set(wid, { backend: 'codex', mode: 'chat', backendSessionId: A, name: 'Stand-in', host: null, socketPath: path.join(w.dataDir, 'sockets', `cw-${wid}`), pty: { write: (x) => { posts.push({ cid: A, text: String(JSON.parse(String(x)).text), lane: 'queue' }); } } });
    }
    try {
      w.d.registerOwedWake('test-held', { render: () => ({ text: words.text, kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
      if (plain) { inbox.fail = { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 }; await w.d.deliverToConversation(A, OLD, { kind: 'notification', spendReason: 'job-notification', fromName: 'Stand-in', retry: { producer: 'test-plain' } }); delete inbox.fail; }
      else w.park(A, 'k-16');
      F.waits = 0;
      S.holdUntil(PARK);
      w.c.timers.sort((x, y) => x.at - y.at); const t = w.c.timers.shift(); w.c.now = t.at; t.fn();   // the wake falls due: its stamp is handed
      for (const end = Date.now() + 20000; !(F.waits && S.applied(PARK).length) && Date.now() < end;) await new Promise((r) => setTimeout(r, 2));
      const formed = F.waits === 1 && S.applied(PARK).length >= 1 && posts.length === 0 && !!(w.d.retryPeek(A)[0] || {}).inflight;
      const seen = await during({ w, S, words, inbox, posts, dead });
      S.unhold(PARK); await idle(w);
      const at = posts.slice();
      await after({ w, wr, posts, landed: () => w.d.whenRetryOnDisk({ timeoutMs: 20000 }) });
      return { formed, at, posts, seen, dir: w.dataDir, now: w.c.now, asked: spend.asked.length, charged: spend.noted.length, given: spend.given.length, left: w.d.retryCount(A), list: w.d.stashEntries(A).map((e) => String(e.text || '')), logs: w.logs.filter((x) => /cleared while its frame/.test(x)).length, disk: w.onDisk() };
    } finally { S.unhold(PARK); try { w.d.closeRetries(); } catch { } try { wr.stop(); } catch { } }
  };
  const judge = (x, cond, words) => (x.formed ? ok(cond, words, x) : ok(false, `NOT FORMED (the stamp's wait was not standing): ${words}`, x));
  const BACK = "    const back = retryClosed ? { at: clock.now(), why: 'the hub stops' } : !landed ? { late: true } : cleared ? { at: clock.now(), why: 'cleared' } : floor > clock.now() ? { at: floor, why: 'floor' } : null;\n";
  const without = (from, to, tag) => cut(DSRC, BACK, BACK.replace(from, to), tag, `mr-stamp-${tag}`);
  const again = async ({ w, landed }) => { await landed(); await adv(w, w.c.now + 1); await idle(w); };
  // (a) A CLEAR reaches the words while the stamp is waited for: nothing had left yet, so the words before it never do. Its matcher reads the words a
  // copy holds (as the groups' and the jobs' do): an owed wake's entry holds none, so it matches nothing there
  const clear = async ({ w, words }) => { words.text = NEW; w.d.redactStash((e) => (e && String(e.text || '').includes(OLD) ? { text: NEW } : null)); };
  // …and it is judged again IN THE SAME SWEEP: the deliverer's clock has not moved (`at`), where the sweep's belt would pace it thirty seconds
  const c = await run16(DELIVER0, clear, { after: again });
  judge(c, c.at.length === 1 && c.posts.length === 1 && c.posts[0].text.includes(NEW) && !c.posts[0].text.includes(OLD) && c.logs === 0, `⑯a a clear during the wait: the frame is made anew and posted at once, one time, with the cleared sentence (${c.at.length} of ${c.posts.length}), never called «on the wire» (${c.logs})`);
  judge(c, c.asked === 2 && c.given === 1 && c.charged === 1, `⑯a …and charged once: the hold of the frame that never left is given back (asked ${c.asked}, given back ${c.given}, charged ${c.charged})`);
  const ONCE = "    if (putBackNow.delete(cid)) await runAttempt(cid, 'timer');";
  const cb = await run16(cut(DSRC, ONCE, '    putBackNow.delete(cid);', 'a frame put back left to the belt', 'mr-stamp-belt'), clear, { after: again });
  judge(cb, cb.posts.length === 0 && cb.left === 1, `⑯a RED CONTROL (put back and left to the sweep's belt): nothing is posted a millisecond later (${cb.posts.length}), the wake waits thirty seconds more`);
  const cx = await run16(without("cleared ? { at: clock.now(), why: 'cleared' } : ", '', 'clear-unread'), clear, { after: again });
  judge(cx, cx.posts.length >= 1 && cx.posts[0].text.includes(OLD), '⑯a RED CONTROL (the clear is not read again): the words before the clear are posted after it');
  const cw = await run16(cut(DSRC, '    for (const e of stamping.keys()) if (isOwed(e)) stamping.set(e, true);\n', '', 'an owed wake read by the matcher alone', 'mr-stamp-owed-unmarked'), clear, { after: again });
  judge(cw, cw.posts.length >= 1 && cw.posts[0].text.includes(OLD), '⑯a RED CONTROL (the matcher alone judges an owed wake, whose entry holds no words): the words before the clear are posted after it');
  const cp = await run16(DELIVER0, clear, { after: again, plain: true });
  judge(cp, cp.at.length === 1 && cp.posts.length === 1 && cp.posts[0].text.includes(NEW) && !cp.posts[0].text.includes(OLD) && cp.logs === 0, `⑯a a plain letter cleared during the wait: posted at once, one time, with the cleared sentence (${cp.at.length} of ${cp.posts.length}), never called «on the wire» (${cp.logs})`);
  const cpx = await run16(cut(DSRC, '        if (stamping.has(e)) stamping.set(e, true);\n        else if (e.inflight)', '        if (e.inflight)', 'a letter whose stamp is waited for called on the wire', 'mr-stamp-called-wired'), clear, { after: again, plain: true });
  judge(cpx, cpx.posts.length >= 1 && cpx.posts[0].text.includes(OLD) && cpx.logs === 1, '⑯a RED CONTROL (called «on the wire» while nothing had left): the words before the clear are posted after it');
  // (b) THE STOP begins while the stamp is waited for: no post leaves after it and nothing is charged (the fresh hold given back), the file says
  // «parked», never «may have been posted», and THE NEXT START posts the frame, once, charged once (主开发 r15230)
  const stop = async ({ w, S }) => { S.unhold(PARK); w.d.closeRetries(); }, settled = async ({ w, wr }) => { await parkSettled(w.d, path.join(w.dataDir, PARK), wr); };
  const s = await run16(DELIVER0, stop, { after: settled });
  judge(s, s.posts.length === 0 && /k-16/.test(String(s.disk)) && !/"inflight":\d/.test(String(s.disk)), `⑯b the stop during the wait: nothing is posted (${s.posts.length}); the file keeps the wake, parked, with no mark of a post`);
  judge(s, s.charged === 0 && s.asked === 1 && s.given === 1, `⑯b …and nothing is charged: the one hold asked for (${s.asked}) is given back (${s.given})`);
  const next = async (x) => {   // the next start, over the same file, through the process's own writer
    const posts = [], spend = { asked: [], noted: [], given: [] }, w2 = world(DELIVER0, { dir: x.dir, posts, spend, c: { now: x.now + 60_000, timers: [] } });
    w2.d.registerOwedWake('test-held', { render: () => ({ text: OLD, kind: 'peer', fromName: 'Stand-in' }), fell: () => true, cancelled: () => { } });
    await adv(w2, w2.c.now + 10 * 60_000); await idle(w2);
    const out = { posts: posts.map((p) => p.text), charged: spend.noted.length, left: w2.d.retryCount(A) }; w2.d.closeRetries(); return out;
  };
  const s2 = await next(s);
  judge(s, s2.posts.length === 1 && s2.posts[0].includes(OLD) && s2.charged === 1 && s2.left === 0, `⑯b …the next start posts the frame once (${s2.posts.length}), charged once (${s2.charged}); the park is empty`);
  const sx = await run16(without("retryClosed ? { at: clock.now(), why: 'the hub stops' } : ", '', 'stop-unread'), stop, { after: settled });
  judge(sx, sx.posts.length === 1, `⑯b RED CONTROL (the stop is not read again): a post leaves after the stop began (${sx.posts.length})`);
  // (b2) THE LADDER'S ROAD (主开发 r15417): the conversation has no inbox on this machine — a wrapper's queue takes the owed wake's frame, after a stamp of
  // its own. The clear and the stop are read again there too: its gate is asked AFTER the stamp, so a frame put back was never charged
  const q = await run16(DELIVER0, clear, { after: again, queue: true });
  judge(q, q.at.length === 1 && q.posts.length === 1 && q.posts[0].lane === 'queue' && q.posts[0].text.includes(NEW) && !q.posts[0].text.includes(OLD) && q.charged === 1, `⑯b2 a clear during the wait of a wake a wrapper's queue takes: made anew, written once with the cleared sentence (${q.at.length} of ${q.posts.length}), charged once (${q.charged})`);
  const qs = await run16(DELIVER0, stop, { after: settled, queue: true });
  judge(qs, qs.posts.length === 0 && qs.asked === 0 && qs.left === 1 && /k-16/.test(String(qs.disk)) && !/"inflight":\d/.test(String(qs.disk)), `⑯b2 …the stop during that wait: nothing written (${qs.posts.length}), its gate never asked (${qs.asked}); the file keeps the wake, parked, with no mark of a post`);
  const QBACK = "      if (back) { giveBack({ attempted: false }); putBack(cid, shown, back, 'the ladder\\'s post'); return; }\n", QRED = cut(DSRC, QBACK, '', 'the ladder posts whatever changed', 'mr-stamp-ladder-unread');
  const qx = await run16(QRED, clear, { after: again, queue: true }), qsx = await run16(QRED, stop, { after: settled, queue: true });
  judge(qx, qx.posts.length >= 1 && qx.posts[0].text.includes(OLD), '⑯b2 RED CONTROL (the ladder posts whatever changed): the words before the clear are written after it');
  judge(qsx, qsx.posts.length === 1, `⑯b2 RED CONTROL (the same): a frame is written after the stop began (${qsx.posts.length})`);
  // (c) ANOTHER ROAD posts to the same conversation while the stamp is waited for: the floor stands again, never two posts inside it
  const other = async ({ w }) => { await w.d.deliverToConversation(A, 'a peer\'s message', { kind: 'peer', spendReason: 'agent-message', fromName: 'a made-up peer' }); };
  const floorOver = async ({ w, landed }) => { await landed(); await adv(w, w.c.now + w.d.RETRY_FLOOR_MS + 1); await idle(w); };
  const f = await run16(DELIVER0, other, { after: floorOver });
  judge(f, f.at.length === 1 && f.at[0].text.includes('a peer') && f.posts.length === 2 && f.posts[1].text.includes(OLD), `⑯c another road's post during the wait: the wake waits for the floor (${f.at.length} post inside it) and goes after it (${f.posts.length})`);
  const fx = await run16(without(" floor > clock.now() ? { at: floor, why: 'floor' } :", '', 'floor-unread'), other, { after: floorOver });
  judge(fx, fx.at.length === 2, `⑯c RED CONTROL (the floor is not read again): two posts inside the floor (${fx.at.length})`);
  // (d) THE CLI STARTS AGAIN while the stamp is waited for: the post goes to the inbox the conversation has NOW
  const restart = async ({ inbox }) => { inbox.n = 2; };
  const n = await run16(DELIVER0, restart);
  judge(n, n.at.length === 1 && n.at[0].inbox === 2, `⑯d a new inbox during the wait: the post goes to it (inbox ${n.at[0] && n.at[0].inbox})`);
  const nx = await run16(cut(DSRC, '    const to = back || picked ? null : peerMsg.findPeer(cid);', '    const to = back ? null : peer;', 'the inbox read before the wait', 'mr-stamp-old-inbox'), restart);
  judge(nx, nx.at.length === 1 && nx.at[0].inbox === 1, `⑯d RED CONTROL (the inbox read before the wait): the post goes to the one that is gone (inbox ${nx.at[0] && nx.at[0].inbox})`);
  // (e) THE CONVERSATION ENDS while the stamp is waited for (its inbox gone, 主开发 r15230): no post at all, nothing charged, and its letter is kept
  // by today's own road — the attempt that follows at once finds no inbox, and the words go to the list its next turn reads
  const ends = async ({ dead }) => { dead.push(A); };
  const e1 = await run16(DELIVER0, ends, { after: again, plain: true });
  judge(e1, e1.posts.length === 0 && e1.charged === 0 && e1.left === 0 && e1.list.length === 1 && e1.list[0].includes(OLD), `⑯e the conversation ended during the wait: no post (${e1.posts.length}), nothing charged (${e1.charged}), its letter in the list (${e1.list.length})`);
  const ex = await run16(cut(DSRC, '    const to = back || picked ? null : peerMsg.findPeer(cid);', '    const to = back ? null : peerMsg.findPeer(cid) || peer;', 'the inbox of before when there is none now', 'mr-stamp-dead-inbox'), ends, { after: again, plain: true });
  judge(ex, ex.posts.length === 1, `⑯e RED CONTROL (the inbox of before the wait when there is none now): a post goes to a conversation that ended (${ex.posts.length})`);
  // (f) A HAND-OVER asks how long ago the last post went: while a stamp is waited for the answer is «just now», else both go at the one landing
  const ask = async ({ w }) => w.d.sincePost(A);
  const h = await run16(DELIVER0, ask), hx = await run16(cut(DSRC, 'for (const e of stamping.keys()) if (e.cid === cid) return 0; const at = lastPostAt.get(cid);', 'const at = lastPostAt.get(cid);', 'a waited stamp not counted as a post', 'mr-stamp-since'), ask);
  judge(h, h.seen === 0 && h.at.length === 1, `⑯f a hand-over asking during the wait hears a post is on its way (${h.seen} ms since the last), so it keeps the floor`);
  judge(hx, hx.seen === Infinity, `⑯f RED CONTROL (only a landed post counts): it hears none ever went (${hx.seen}) and posts beside the one that waits`);
}

report();
