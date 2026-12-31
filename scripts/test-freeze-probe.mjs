#!/usr/bin/env node
// THE FREEZE PROBE's PURE verdicts. 2.369.141 (owner: "没有实际卡顿但我切回标签页的时候
// 突然提示抓取卡顿现场") gave the self-gap rule; 2.369.143 the jank storm; 2.369.339
// (inc-mvi50qdh-ygmh «9.1 s» / inc-mvi5ggqh-1tz8 «620.8 s», the owner's idle Windows
// desktop) the PAINT-GAP rule — a gap in painting is jank only with a busy main
// thread or a person there. PURE functions, every branch a leg, the pre-fix / base
// rule as the negative control. 2.369.343 (lane vault-slow-load — inc-mvk5jyv3 «保险库操作好像加载时间有点长» carried no
// timing at all) the page's last 20 requests: fetchTimingOf + the ring the incident snapshot carries.
import { anchored } from './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import { selfGapIsFreeze, jankStormVerdict, paintGapKind } from '../src/lib/telemetry-client.js';
import * as tc from '../src/lib/telemetry-client.js';
import fs from 'node:fs';
import { verdictOf, gateOf } from './lib/check.mjs';
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + JSON.stringify(e) : ''}`); } };
const T = 1_000_000;
// a real freeze: visible since long ago, ticks 1 s apart, then one 20 s gap
ok(selfGapIsFreeze({ tickGap: 20000, prevTick: T + 100000, now: T + 120000, hiddenNow: false, visibleSince: T, hiddenAt: 0 }) === true, 'a 20 s gap on a page visible throughout is a freeze');
ok(selfGapIsFreeze({ tickGap: 1000, prevTick: T + 100000, now: T + 101000, hiddenNow: false, visibleSince: T, hiddenAt: 0 }) === false, 'a normal 1 s tick is not');
// the owner's case: tab hidden at T+50s, back at T+110s, first tick fires at T+110.2s with a 60 s gap
const ret = { tickGap: 60200, prevTick: T + 50000, now: T + 110200, hiddenNow: false, visibleSince: T + 110000, hiddenAt: T + 50000 };
ok(selfGapIsFreeze(ret) === false, 'the first tick after a tab RETURN (gap spans the hidden span) is NOT a freeze (owner\'s false capture)', ret);
ok((ret.tickGap > 4000 && !ret.hiddenNow) === true, 'NEGATIVE CONTROL: the pre-fix rule (gap > 4 s && !hidden) called that same return a freeze');
// hidden right now
ok(selfGapIsFreeze({ tickGap: 9000, prevTick: T + 1000, now: T + 10000, hiddenNow: true, visibleSince: T, hiddenAt: T + 2000 }) === false, 'a gap while hidden now is not a freeze');
// went hidden DURING the gap and came back within it (hiddenAt after prevTick)
ok(selfGapIsFreeze({ tickGap: 8000, prevTick: T + 1000, now: T + 9000, hiddenNow: false, visibleSince: T + 8500, hiddenAt: T + 2000 }) === false, 'a hide+return inside the gap is not a freeze');
// visible for a while, then a gap that starts after the return (prevTick after visibleSince) and no hide since: a freeze
ok(selfGapIsFreeze({ tickGap: 6000, prevTick: T + 20000, now: T + 26000, hiddenNow: false, visibleSince: T + 10000, hiddenAt: T + 5000 }) === true, 'a gap that starts after the return, with no hide since, IS a freeze');
// the return spike: visible 2 s ago, a 5 s gap whose prevTick sits after visibleSince cannot happen (tick every 1 s) — but a late-arriving tick within 3 s of the return is excused
ok(selfGapIsFreeze({ tickGap: 4500, prevTick: T + 30500, now: T + 35000, hiddenNow: false, visibleSince: T + 33000, hiddenAt: T + 30000 }) === false, 'the return spike (visible < 3 s ago) is excused');
ok(selfGapIsFreeze({ tickGap: 4001, prevTick: T + 100000, now: T + 104001, hiddenNow: false, visibleSince: T, hiddenAt: 0, minGapMs: 4000 }) === true && selfGapIsFreeze({ tickGap: 4000, prevTick: T + 100000, now: T + 104000, hiddenNow: false, visibleSince: T, hiddenAt: 0 }) === false, 'the 4 s threshold is exclusive');
// ── the JANK STORM verdict (2.369.143) — frames alive but slow, AND (2.369.339) the
// main thread busy or a person there; an idle desktop's slow "frames" are not a storm ──
{
  const now = T + 100000;
  const storm = [1500, 1200, 1800, 900, 1000].map((gap, i) => ({ t: now - 15000 + i * 3000, gap }));   // 6.4 s of slow frames in 15 s
  const busy = storm.map((f) => ({ at: f.t, ms: f.gap }));   // a long task spans each slow frame — the main thread WAS busy
  const v = jankStormVerdict(storm, { now, longTasks: busy });
  ok(v.storm === true && v.slowFrames === 5 && v.coveredMs === 6400 && v.worstMs === 1800, "five 0.9–1.8 s frames over a busy main thread cover 6.4 s of the last 20 s = a storm (the owner's felt stall: timers alive, frames slow)", v);
  ok(jankStormVerdict(storm, { now, inputs: storm.map((f) => f.t) }).storm === true, 'a storm the person typed through (inputs during it) fires too');
  const idle = jankStormVerdict(storm, { now });
  ok(idle.storm === false && idle.coveredMs === 0, 'NEGATIVE CONTROL: the SAME slow frames with no busy thread and nobody there are NOT a storm (an idle desktop that stopped painting)', idle);
  ok(jankStormVerdict([{ t: now - 500, gap: 20000 }], { now, longTasks: [{ at: now - 500, ms: 20000 }] }).storm === true, 'one 20 s frame gap with a 20 s long task is a storm too (it also trips the rAF-dead arm — both may fire)');
  ok(jankStormVerdict([{ t: now - 100, gap: 400 }, { t: now - 5000, gap: 450 }], { now, longTasks: [{ at: now - 100, ms: 400 }, { at: now - 5000, ms: 450 }] }).storm === false, 'frames under 500 ms never count, busy or not');
  ok(jankStormVerdict(storm, { now: now + 30000, longTasks: busy }).storm === false, 'a storm ages out of the 20 s window');
  ok(jankStormVerdict([{ t: now - 1000, gap: 2000 }, { t: now - 2000, gap: 2000 }], { now, longTasks: [{ at: now - 1000, ms: 2000 }, { at: now - 2000, ms: 2000 }] }).storm === false && jankStormVerdict([{ t: now - 1000, gap: 3000 }, { t: now - 2000, gap: 3000 }], { now, longTasks: [{ at: now - 1000, ms: 3000 }, { at: now - 2000, ms: 3000 }] }).storm === true, 'the 6 s coverage threshold (4 s no, 6 s yes), both gaps busy');
  ok(jankStormVerdict([], { now }).storm === false, 'no frames, no storm');
}
// ── A TAB RETURN IS NOT A JANK STORM (inc-mudv05ja-n5rv): the auto incident
// "jank storm — 13.3s" was ONE rAF interval spanning a 254 s hidden period — the
// return frame passed the `!document.hidden` gate (already false at the return)
// and the verdict read it 3 s later as 13.3 s of slow frames. The numbers below
// are that bundle's timestamps (numbers only — no names, no paths).
{
  const HID = 1790152237901, VIS = 1790152491821;           // hidden → visible (254 s away)
  const retGap = { t: 1790152491822, gap: 13288 };          // the ring's frame gap, logged 1 ms after the return
  const retTask = [{ at: retGap.t, ms: retGap.gap }];       // make the gap LOOK busy, so ONLY the return filter can drop it
  const verdictAt = VIS + 3000 + 79;                        // the first tick allowed to judge (tickNow − visibleSince ≥ 3000)
  const fgr = tc.frameGapIsReturn;
  ok(typeof fgr === 'function' && fgr({ now: retGap.t, gap: retGap.gap, visibleSince: VIS, hiddenAt: HID }) === true, 'the return frame (starts 13.3 s before the page came back) is a RETURN, never pushed to the frame ring');
  ok(typeof fgr === 'function' && fgr({ now: VIS + 5000, gap: 900, visibleSince: VIS, hiddenAt: HID }) === false, 'a 900 ms frame that starts after the return is a real slow frame');
  ok(typeof fgr === 'function' && fgr({ now: VIS - 100000, gap: 2000, visibleSince: VIS - 200000, hiddenAt: VIS - 100500 }) === true, 'a frame the page went hidden during (hiddenAt after its start) is a return too');
  ok(typeof fgr === 'function' && fgr({ now: 5000, gap: 400, visibleSince: 0, hiddenAt: 0 }) === false, 'no visibility history (visible since install) ⇒ nothing is excused');
  const v = jankStormVerdict([retGap], { now: verdictAt, visibleSince: VIS, longTasks: retTask });
  ok(v.storm === false && v.coveredMs === 0, 'the verdict handed visibleSince never counts the interval that straddles the return — even one that looks busy (the auto incident\'s whole evidence)', v);
  ok(jankStormVerdict([retGap], { now: verdictAt, longTasks: retTask }).storm === true, 'NEGATIVE CONTROL: without visibleSince the pre-fix verdict calls that busy-looking return a 13.3 s storm');
  // the tick lag of the same return (13 356 ms, visibleAgo 69) was already excused by the self-gap rule
  ok(selfGapIsFreeze({ tickGap: 13356, prevTick: VIS + 69 - 13356, now: VIS + 69, hiddenNow: false, visibleSince: VIS, hiddenAt: HID }) === false, 'the same return\'s 13.4 s tick lag is not a renderer freeze');
  // GENUINE-STORM CONTROL: 8 × 900 ms busy slow frames inside a visible 20 s window still fire — before AND after a return
  const genuine = Array.from({ length: 8 }, (_, i) => ({ t: VIS + 10000 + i * 1500, gap: 900 }));
  const genuineTasks = genuine.map((f) => ({ at: f.t, ms: f.gap }));
  const g = jankStormVerdict(genuine, { now: VIS + 22000, visibleSince: VIS, longTasks: genuineTasks });
  ok(g.storm === true && g.slowFrames === 8 && g.coveredMs === 7200, 'eight 900 ms busy frames after the return (7.2 s of a visible 20 s) are still a storm', g);
  ok(jankStormVerdict([retGap, ...genuine], { now: VIS + 22000, visibleSince: VIS, longTasks: [...retTask, ...genuineTasks] }).slowFrames === 8, 'a storm after a return counts its own frames and not the return');
}
// ── PAINT GAP ≠ JANK (2.369.339, inc-mvi50qdh-ygmh «9.1 s» / inc-mvi5ggqh-1tz8
// «620.8 s»): the auto recorder filed two «jank storm» incidents for an idle Windows
// desktop (monitor off / lock screen / an occluded window) — the window simply
// stopped PAINTING; the main thread never blocked (the 1 s timer kept ticking) and
// nobody was there. A paint gap is JANK only with a busy main thread (a long task
// over half of it) or a person present (a pointer/key during it or ≤ 1 s after). ──
{
  const now = T + 100000;
  // the 13:30 incident shape: a 620.8 s paint gap; the two long tasks are minutes
  // before it (690 / 306 ms); no input in the action ring the whole time
  const bigGap = { t: now - 1000, gap: 620780 };
  const farTasks = [{ at: now - 700000, ms: 690 }, { at: now - 680000, ms: 306 }];
  ok(paintGapKind(bigGap, { longTasks: farTasks, inputs: [] }) === 'unpainted', 'the 620 s gap with long tasks minutes before it and no input is UNPAINTED (the window was not painting)');
  // the 13:18 incident shape: a 9.1 s paint gap, same story
  ok(paintGapKind({ t: now - 1000, gap: 9144 }, { longTasks: farTasks, inputs: [] }) === 'unpainted', 'the 9 s gap with no busy thread and nobody there is UNPAINTED');
  // a 9 s gap WITH a 9 s long task over it ⇒ jank (the main thread was busy)
  ok(paintGapKind({ t: now - 1000, gap: 9000 }, { longTasks: [{ at: now - 1000, ms: 9000 }], inputs: [] }) === 'jank', 'a 9 s gap with a 9 s long task over it is JANK (busy main thread)');
  // a 6 s gap with a key press 300 ms after it ends ⇒ jank (a person was there)
  ok(paintGapKind({ t: now - 1000, gap: 6000 }, { longTasks: [], inputs: [now - 700] }) === 'jank', 'a 6 s gap with a key press 300 ms after it is JANK (a person present)');
  // a 71 s compositor stall with no input ⇒ unpainted (the compositor arm must not file it)
  ok(paintGapKind({ t: now, gap: 71266 }, { longTasks: [], inputs: [] }) === 'unpainted', 'a 71 s compositor stall with no input is UNPAINTED (the arm must not file it)');
  // edges
  ok(paintGapKind({ t: now, gap: 6000 }, { longTasks: [], inputs: [now + 1100] }) === 'unpainted', 'an input more than 1 s after the gap does not make it jank');
  ok(paintGapKind({ t: now, gap: 6000 }, { longTasks: [], inputs: [now - 6000] }) === 'jank', 'an input at the very start of the gap makes it jank');
  ok(paintGapKind({ t: now, gap: 10000 }, { longTasks: [{ at: now, ms: 4000 }], inputs: [] }) === 'unpainted', 'a long task covering under half the gap does not make it jank');
  ok(paintGapKind({ t: now, gap: 10000 }, { longTasks: [{ at: now, ms: 5000 }], inputs: [] }) === 'jank', 'a long task covering exactly half the gap makes it jank');
  // THE STORM VERDICT counts only jank gaps now
  const two = [bigGap, { t: now - 3000, gap: 9144 }];
  const vU = jankStormVerdict(two, { now, longTasks: farTasks, inputs: [] });  // visibleSince 0 = visible since install (the window never hid; it stopped painting while visible)
  ok(vU.storm === false && vU.coveredMs === 0 && vU.slowFrames === 0, 'the two incident gaps (unpainted) are NOT a storm — zero slow frames filed', vU);
  const vB = jankStormVerdict(two, { now, longTasks: [{ at: bigGap.t, ms: bigGap.gap }, { at: now - 3000, ms: 9144 }] });
  ok(vB.storm === true && vB.slowFrames === 2, 'RED CONTROL: the base verdict counted every slow frame (no busy/present test) — a busy main thread over them files both incidents again', vB);
}
// ── WIRING PINS: the live loop reads the busy/present facts, names an unpainted gap
// a metric (not an incident), and the recorder carries the new screen facts ──
{
  const src = fs.readFileSync(new URL('../src/lib/telemetry-client.js', import.meta.url), 'utf8');
  // lane window-close-stall C (主开发's read of the first form: «how long since the last answer» of a once-a-second heartbeat
  // filed «compositor stall … GPU side» for a plain 1.1–1.9 s main-thread task, 4 to 44 of 50 phases): A VIRTUAL PAGE — one
  // main thread, the 1-s tick, rAF answered at the next 10-ms vsync when the thread is free (or WITHHELD: the compositor), long
  // tasks that hold everything, the long-animation-frame entry after a task — over the REAL telemetry-client.js (input stamp,
  // long-task watch, stall watch installed), in a child process. THE LAW: the arm counts how long a frame the page ASKED FOR
  // went undelivered while its timers ran; a main-thread task is never a compositor stall.
  {
    const os = await import('node:os'), cp = await import('node:child_process'), path = (await import('node:path')).default, { fileURLToPath } = await import('node:url');
    const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-stall-sim-'));
    const SIM = `import { pathToFileURL } from 'node:url';
const [mod, kind, arg, actArg] = process.argv.slice(2), L = Number(arg), ACT = Number(actArg || 0), PHASES = 50, VSYNC = 10;
let now = 1800000000000; const RD = Date; globalThis.Date = class extends RD { static now() { return now; } };
let timers = [], rafs = [], seq = 0, busyUntil = 0, withheldUntil = 0, pendingLoaf = null;
globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms, due: now + ms, id: ++seq, rep: true }); return seq; };
globalThis.setTimeout = (fn, ms = 0) => { timers.push({ fn, ms, due: now + ms, id: ++seq, rep: false }); return seq; };
globalThis.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); }; globalThis.clearInterval = globalThis.clearTimeout;
globalThis.requestAnimationFrame = (cb) => { rafs.push(cb); return ++seq; };
const ls = {}; globalThis.document = { activeElement: null, body: {}, hidden: false, addEventListener: () => {}, visibilityState: 'visible' };
globalThis.window = { addEventListener: (t, f) => { (ls[t] ||= []).push(f); }, requestAnimationFrame: globalThis.requestAnimationFrame };
globalThis.performance = { timeOrigin: now, now: () => now - globalThis.performance.timeOrigin };
let loafCb = null, ltCb = null;
globalThis.PerformanceObserver = class { constructor(cb) { this.cb = cb; } observe(o) { if (o.type === 'long-animation-frame') loafCb = this.cb; if (o.type === 'longtask' || (o.entryTypes || []).includes('longtask')) ltCb = this.cb; } disconnect() {} static get supportedEntryTypes() { return ['longtask', 'long-animation-frame']; } };
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'sim', sendBeacon: () => true }, configurable: true }); globalThis.location = { href: 'http://x/', pathname: '/' }; globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
const T = await import(pathToFileURL(mod).href);
const filed = []; T.onRendererFreeze((f) => filed.push(f));
T.installInputStamp(); T.installLongTaskWatch(); T.installCompositorStallWatch();
const step = (ms) => { const end = now + ms; while (now < end) {
  if (now < busyUntil) { now = Math.min(busyUntil, end); continue; }
  if (pendingLoaf) { const e = pendingLoaf; pendingLoaf = null; if (ltCb) ltCb({ getEntries: () => [e] }); if (loafCb) loafCb({ getEntries: () => [e] }); }
  for (let i = 0; i < timers.length; i++) { const t = timers[i]; if (t.due <= now) { if (t.rep) t.due = now + t.ms; else { timers.splice(i, 1); i--; } try { t.fn(); } catch (e) { } if (now < busyUntil) break; } }
  if (rafs.length && now >= withheldUntil && now >= busyUntil && now % VSYNC === 0) { const q = rafs; rafs = []; for (const cb of q) cb(); }
  let next = end; for (const t of timers) if (t.due < next) next = t.due;
  if (rafs.length) next = Math.min(next, Math.max(withheldUntil, Math.ceil((now + 1) / VSYNC) * VSYNC));
  now = Math.max(now + 1, Math.min(next, end));
} };
const click = () => { for (const f of (ls.pointerdown || [])) f({}); };
const out = { comp: 0, ring: 0, lens: [] };
if (kind === 'task') for (let p = 0; p < PHASES; p++) {
  step(5000 + p * (1000 / PHASES)); const b = filed.length, r = T.recentCompositorStalls().length;
  click(); const start = now; busyUntil = now + L; pendingLoaf = { startTime: start - globalThis.performance.timeOrigin, duration: L };
  step(L + 6000); out.comp += filed.slice(b).filter((f) => f.kind === 'compositor').length; out.ring += T.recentCompositorStalls().length - r;
}
else if (kind === 'storm') for (let p = 0; p < 10; p++) { // a STORM: tasks of L ms back to back, each started by a timer right after the tick — the frame never gets a free vsync
  step(5000 + p * 100); const b = filed.length, r = T.recentCompositorStalls().length; click(); let n = 0;
  const go = () => { if (n++ >= 5) return; const s0 = now; busyUntil = now + L; pendingLoaf = { startTime: s0 - globalThis.performance.timeOrigin, duration: L }; timers.push({ fn: go, ms: 0, due: now + L, id: ++seq, rep: false }); };
  go(); step(6 * L + 6000); out.comp += filed.slice(b).filter((f) => f.kind === 'compositor').length; out.ring += T.recentCompositorStalls().length - r;
}
else if (kind === 'stall-act') for (let p = 0; p < PHASES; p++) { // every frame withheld L ms, the thread free; ONE act ACT ms into it (the way a person meets a frozen window: a click, then nothing paints)
  step(5000 + p * (1000 / PHASES)); const b = filed.length; withheldUntil = now + L;
  if (ACT) step(ACT); click(); step(L - ACT + 4000); if (filed.slice(b).some((x) => x.kind === 'compositor')) out.comp++;
}
else for (let p = 0; p < 5; p++) { // the compositor withholds every frame for L ms, the main thread free; a person there (or not)
  step(5000 + p * 200); const b = filed.length, r = T.recentCompositorStalls().length;
  if (kind === 'stall-person') click(); withheldUntil = now + L; if (kind === 'stall-person') { step(L / 2); click(); step(L / 2); } else step(L);
  step(4000); const f = filed.slice(b).filter((x) => x.kind === 'compositor'); out.comp += f.length; out.ring += T.recentCompositorStalls().length - r; for (const x of f) out.lens.push(x.s);
}
console.log(JSON.stringify(out));`;
    fs.writeFileSync(path.join(dir, 'sim.mjs'), SIM);
    const TC = path.join(ROOT, 'src/lib/telemetry-client.js'), TSRC = fs.readFileSync(TC, 'utf8');
    const bv = path.join(ROOT, 'src/lib/build-version.js');
    fs.writeFileSync(path.join(dir, 'build-version.js'), fs.existsSync(bv) ? fs.readFileSync(bv, 'utf8') : "export const BUILD_VERSION = 'test';\n");
    // the copy's one relative import outside src/lib (B-402f: the browser's notes, PURE) points at the real module
    const notesUrl = JSON.stringify(new URL('../src/browser-notes.js', import.meta.url).href);
    const copy = (name, src) => { const f = path.join(dir, name + '.mjs'); fs.writeFileSync(f, src.replace("from './build-version.js'", "from './build-version.js'").replace("from '../browser-notes.js'", `from ${notesUrl}`)); return f; };
    const sim = (mod, kind, L, act = 0) => { try { return JSON.parse(cp.execFileSync(process.execPath, [path.join(dir, 'sim.mjs'), mod, kind, String(L), String(act)], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').pop()); } catch (e) { return { error: String(e.message || e).slice(0, 200) }; } };
    const real = copy('telemetry-client', TSRC);
    const tasks = [1100, 1200, 1500, 1900, 2500].map((L) => [L, sim(real, 'task', L)]);
    ok(verdictOf(tasks.every(([, r]) => r.comp === 0 && r.ring === 0)), `A MAIN-THREAD TASK IS NEVER A COMPOSITOR STALL: tasks of ${tasks.map(([L]) => L).join(' / ')} ms (a click just before), each at 50 phases of the tick ⇒ 0 compositor incidents, 0 stall-ring lines (C's first form: 4 / 9 / 24 / 44 of 50; master 50 of 50 at 2 500)`, tasks);
    const s3 = sim(real, 'stall-person', 3000), s6 = sim(real, 'stall-person', 6000), idle = sim(real, 'stall-idle', 3000);
    const storm = sim(real, 'storm', 1200);
    ok(storm.comp === 0 && storm.ring === 0, `…nor a STORM of them: six tasks of 1 200 ms back to back (the frame never gets a free vsync, each tick ~1.2 s apart) at 10 phases ⇒ 0 incidents, 0 ring lines`, storm);
    ok(s3.comp === 5 && gateOf(s3.lens.every((x) => Math.abs(x - 3) <= 1)) && s6.comp === 5 && verdictOf(s6.lens.every((x) => Math.abs(x - 6) <= 1)), `A REAL COMPOSITOR STALL (every frame withheld 3 s / 6 s, the main thread free, a person there) is still filed ONCE each, its length within a second of the truth (${J(s3.lens)} / ${J(s6.lens)})`, { s3, s6 });
    ok(idle.comp === 0 && idle.ring === 5, `…the same 3-s stall with NOBODY there is a paint gap (a ring line, ${idle.ring} of 5) — never an incident (${idle.comp})`, idle);
    // 主开发's second driver, as a row: ONE act at 0 / 300 / 700 / 1 200 ms into a 3-s and a 6-s stall, 50 phases each ⇒ an
    // incident in every phase — «a person was there» asked from the LAST FRAME the page knows arrived, not from the unanswered
    // request (C round 2's window lost 50 / 38 / 17 of 50 at 0 / 300 / 700 ms)
    const acts = [];
    for (const S of [3000, 6000]) for (const A of [0, 300, 700, 1200]) acts.push([S, A, sim(real, 'stall-act', S, A).comp]);
    ok(verdictOf(acts.every(([, , n]) => n === 50)), `A PERSON WHO MET THE FROZEN WINDOW IS THERE: one act at 0 / 300 / 700 / 1 200 ms into a 3-s and a 6-s stall ⇒ an incident in ${acts.map(([S, A, n]) => `${S / 1000}s@${A}:${n}`).join(' · ')} of 50 phases`, acts);
    const M3 = TSRC.replace('        if (stallStart) endStall(now, presenceFrom);', '        if (stallStart) endStall(now);');
    const m3 = M3 !== TSRC ? sim(copy('m3', M3), 'stall-act', 3000, 0).comp : null;
    ok(m3 !== null && m3 < 50, `CONTROL: the presence window opened at the probe's request (round 2's) ⇒ an act at the stall's first ms is «nobody there» in ${m3 === null ? 'ANCHOR GONE' : 50 - m3} of 50 phases — RED`, m3);
    // MUTANTS — each RED by name: a stall opened after ONE held tick (the tick a task delayed); the first form's «time since the
    // last answer», asked at every tick
    const M1 = TSRC.replace('if (tickGap < 1500 && !mainHeld(prevTick, tickNow)) heldTicks++;', 'if (tickGap < 1500) heldTicks++;');
    // r7482 (lane bl-tests-a, the anchor census's find at 2.369.428): M2 BUILT WHOLE from the one edit that is still the defect —
    // the product itself now declares lastAnswer (its probe state) and stamps it at each answer, so the first form's two other edits
    // had nothing left to add (one anchor stood no longer, the other doubled the product's own line); its third edit, a stall opened
    // from the time since the last answer at every tick, IS the first form: applied exactly once (anchored() fails by name)
    const M2 = anchored(TSRC, '    flushProbeGap();\n    if (!probeAt) { probe(); return; }', '    flushProbeGap();\n    if (tickNow - lastAnswer > 2000 && !stallStart) stallStart = lastAnswer;\n    if (!probeAt) { probe(); return; }', 'M2: the first form, a stall from the time since the last answer');
    const m1 = M1 !== TSRC ? sim(copy('m1', M1), 'storm', 1200) : null, m2 = M2 !== TSRC ? sim(copy('m2', M2), 'task', 1500) : null;
    ok(!!m1 && (m1.comp + m1.ring) > 0 && !!m2 && m2.comp > 0, `CONTROLS: a held tick that does not ask whether the page's own long frames held it ⇒ ${m1 && m1.ring} of 10 storms written as a compositor stall (ring lines, ${m1 && m1.comp} incidents); the first form's time since the last answer ⇒ ${m2 && m2.comp} of 50 of 1 500 ms — both RED`, { m1, m2 });
    if (process.env.VS_STALL_SIM_KEEP) console.log('    (sim kept in ' + dir + ')'); else try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
  }
  ok(verdictOf(/const pushGap = \(end, gap\) => \{\n    if \(gap >= 300 && !document\.hidden && !frameGapIsReturn\(\{ now: end, gap, visibleSince, hiddenAt \}\)\)/.test(src)), 'WIRING: a frame gap (a long frame, a late probe, the fallback loop) is pushed only when it is not a return');
  // lane window-close-stall (the owner's recording: this watch's rAF loop forced a frame at every vsync, ≈ 190 ms of main thread
  // a second with nobody acting): THE PAGE NEVER ASKS FOR A FRAME IT DOES NOT PAINT — long frames from the observer, one probe a
  // second from the tick, the per-frame loop only without the observer and only while a person acts
  const W2 = (src.match(/export function installCompositorStallWatch\(\) \{[\s\S]*?\n\}\n/) || [''])[0];
  ok(gateOf(/\.observe\(\{ type: 'long-animation-frame' \}\)/.test(W2)) && gateOf(/    if \(!probeAt\) \{ probe\(\); return; \} \/\/ the one frame this second asks for/.test(W2)) && gateOf(/if \(now - lastInput < 2000\) requestAnimationFrame\(loop\); else \{ running = false;/.test(W2)) && gateOf(/if \(!observed\) \{/.test(W2)) && (W2.match(/requestAnimationFrame\(/g) || []).length === 3,
    'NO PERMANENT rAF: frame gaps from the long-animation-frame observer, ONE rAF a second asked by the tick (the stall arm\'s heartbeat), the per-frame loop only where the observer is missing and only ≤ 2 s after an input — three requestAnimationFrame calls in the watch, none unconditional', (W2.match(/requestAnimationFrame\(/g) || []).length);
  ok(verdictOf(/jankStormVerdict\(_frameGaps, \{ now: tickNow, visibleSince, longTasks: _longTasks, inputs: _inputs \}\)/.test(src)), 'WIRING: the live jank-storm verdict is handed the long tasks and the input stamps');
  ok(verdictOf(/if \(paintGapKind\(f, \{ longTasks, inputs \}\) !== 'jank'\) continue;/.test(src)), 'WIRING: the storm verdict drops any gap that is not jank (unpainted never counts)');
  ok(verdictOf(/paintGapKind\(\{ t: ended, gap: ended - Math\.min\(from \|\| stallStart, stallStart\) \}, \{ longTasks: _longTasks, inputs: _inputs \}\) === 'jank'/.test(src)), 'WIRING: the compositor arm classifies its stall by the same verdict (its presence window from the last frame the page knows arrived)');
  ok(gateOf(/metric\('paint-gap-s', dur\);/.test(src)) && verdictOf(/track\('event', 'paint-gap',/.test(src)), 'WIRING: an unpainted compositor stall is a paint-gap metric + a ring line');
  const ci = src.indexOf("paintGapKind({ t: ended, gap: ended - Math.min(from || stallStart, stallStart) }");
  const compBlock = src.slice(ci, src.indexOf('stallStart = 0;', ci));
  ok(gateOf(compBlock.includes("notifyFreeze({ kind: 'compositor'")) && gateOf(compBlock.includes('} else {')) && gateOf(compBlock.includes("metric('paint-gap-s'")) && compBlock.indexOf("notifyFreeze({ kind: 'compositor'") < compBlock.indexOf('} else {'), 'WIRING: notifyFreeze for a compositor stall is in the jank branch; the unpainted (else) branch files only a metric — no auto incident');
  ok(gateOf(/window\.addEventListener\('pointerdown', noteInput/.test(src)) && verdictOf(/window\.addEventListener\('keydown', noteInput/.test(src)), 'WIRING: the input-stamp ring listens to pointerdown + keydown');
  ok(gateOf(/document\.addEventListener\('freeze'/.test(src)) && gateOf(/document\.addEventListener\('resume'/.test(src)) && gateOf(/pushScreen\(\{ k: 'focus' \}\)/.test(src)) && verdictOf(/pushScreen\(\{ k: 'idle'/.test(src)), 'WIRING: installScreenWatch records freeze/resume, focus/blur and the idle verdict');
  ok(verdictOf(/p\.state !== 'granted'\) return;/.test(src)), 'WIRING: Idle Detection is read only if the permission is ALREADY granted (never a new prompt)');
  const client = fs.readFileSync(new URL('../src/client.js', import.meta.url), 'utf8');
  ok(verdictOf(/installInputStamp\(\);/.test(client)), 'WIRING: client.js installs the input-stamp ring at boot');
  const rec = fs.readFileSync(new URL('../src/lib/incident-recorder.js', import.meta.url), 'utf8');
  ok(verdictOf(/out\.screenEvents = window\.__vsScreenEvents/.test(rec)), 'WIRING: the incident snapshot carries screenEvents (the window\'s screen facts reach the bundle)');
  ok(verdictOf(/window\.__vsInputs \|\|= recentInputs/.test(src)), 'WIRING: the input ring is exposed as window.__vsInputs (like the sibling rings)');
  // lane window-close-stall: the lazy doc editor bundle carries a SECOND copy of telemetry-client.js — every ring accessor is set
  // only when unset, so that copy never re-points the recorder at its own empty rings (test-incident «rings» drives it in Chrome)
  ok(!/window\.__vs\w+ = /.test(src) && (src.match(/window\.__vs\w+ \|\|= /g) || []).length === 6, 'WIRING: every window.__vs* ring accessor in telemetry-client.js is set ONLY WHEN UNSET (||=) — six, none assigned bare', (src.match(/window\.__vs\w+ \|?\|?= /g) || []));
  ok(verdictOf(/out\.inputs = window\.__vsInputs/.test(rec)), 'WIRING: the snapshot carries the input ring (the paint-gap verdict\'s present-person evidence)');
}
// ── THE PAGE'S LAST REQUESTS (lane vault-slow-load): a resource-timing entry ⇒ { at, route, ms } for the page's own
// /api/ requests — the route = the first three path segments (the server's slow-request rule: no query, no id, no path) ──
{
  const O = 'https://hub.example.test';
  const e = (name, o = {}) => ({ name, initiatorType: 'fetch', startTime: 1000, responseEnd: 1812.6, duration: 812.6, ...o });
  const r = tc.fetchTimingOf(e(O + '/api/vault/contents?x=1'), O, 1_700_000_000_000);
  ok(!!r && r.route === '/api/vault/contents' && r.ms === 813 && r.at === 1_700_000_001_000 && Object.keys(r).join() === 'at,route,ms', 'a request to the hub ⇒ { at, route, ms } — its route without the query, request to last byte', r);
  ok(tc.fetchTimingOf(e(O + '/api/automation/keys/ak-1/audit?limit=50'), O)?.route === '/api/automation/keys' && tc.fetchTimingOf(e(O + '/api/vault/totp/my-bank'), O)?.route === '/api/vault/totp', 'an id or a name never rides — the first three segments');
  ok(tc.fetchTimingOf(e(O + '/api/file/serve/home/u/notes.txt'), O)?.route === '/api/file/serve', '… nor a file path');
  ok(tc.fetchTimingOf(e(O + '/api/vault/state', { initiatorType: 'xmlhttprequest' }), O)?.route === '/api/vault/state', 'an XHR counts like a fetch');
  ok(tc.fetchTimingOf(e('https://elsewhere.example/api/vault/state'), O) === null, 'another origin ⇒ nothing');
  ok(tc.fetchTimingOf(e(O + '/bundle.js'), O) === null && tc.fetchTimingOf(e(O + '/api/vault/state', { initiatorType: 'img' }), O) === null && tc.fetchTimingOf(e('not a url'), O) === null && tc.fetchTimingOf(null, O) === null, 'not an /api/ request, not a fetch / XHR, no URL ⇒ nothing');
  ok(tc.fetchTimingOf(e(O + '/api/vault/state', { responseEnd: 0, duration: 40.2 }), O)?.ms === 40, 'no responseEnd ⇒ the entry\'s duration');
  ok(tc.FETCH_TIMINGS_KEPT === 20, 'the ring keeps the last 20');
  const src = fs.readFileSync(new URL('../src/lib/telemetry-client.js', import.meta.url), 'utf8');
  const client = fs.readFileSync(new URL('../src/client.js', import.meta.url), 'utf8');
  const rec = fs.readFileSync(new URL('../src/lib/incident-recorder.js', import.meta.url), 'utf8');
  ok(gateOf(/po\.observe\(\{ type: 'resource', buffered: true \}\)/.test(src)) && gateOf(/const rec = fetchTimingOf\(e, location\.origin, performance\.timeOrigin\);/.test(src)) && verdictOf(/if \(_fetchTimings\.length > FETCH_TIMINGS_KEPT\) _fetchTimings\.shift\(\);/.test(src)), 'WIRING: the ring observes the resource timings through fetchTimingOf and keeps the last FETCH_TIMINGS_KEPT');
  ok(gateOf(/window\.__vsFetchTimings \|\|= recentFetchTimings/.test(src)) && verdictOf(/installFetchTimingWatch\(\);/.test(client)), 'WIRING: exposed as window.__vsFetchTimings (like the sibling rings), installed by client.js at boot');
  const carries = (t) => /out\.fetchTimings = window\.__vsFetchTimings \? window\.__vsFetchTimings\(\)\.slice\(-20\) : null;/.test(t);
  ok(verdictOf(carries(rec)), 'WIRING: the incident snapshot carries the page\'s last 20 requests (route, ms)');
  ok(!carries(rec.replace(/\n.*out\.fetchTimings = .*/, '')), 'RED CONTROL: the base recorder (no such line) carries no timing — inc-mvk5jyv3\'s bundle');
}
// ── B-402f: THE BROWSER'S RESIZEOBSERVER LOOP NOTE IS A NOTE, NEVER A CLIENT ERROR (the Diagnostics rail badge read 3 → 4 → 5
// at page loads in turn-never-silent's picture walks — one «ResizeObserver loop completed with undelivered notifications.» each)
{
  const { createRequire } = await import('node:module');
  const path = await import('node:path');
  const os = await import('node:os');
  const { execFileSync } = await import('node:child_process');
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const req = createRequire(import.meta.url);
  const REPO = path.resolve(new URL('..', import.meta.url).pathname);
  const BN = req('../src/browser-notes.js');
  const CHROME = 'ResizeObserver loop completed with undelivered notifications.', OLD = 'ResizeObserver loop limit exceeded';
  ok(gateOf(BN.isBrowserNote(CHROME)) && gateOf(BN.isBrowserNote(OLD)) && gateOf(BN.isBrowserNote('Uncaught ' + CHROME)) && verdictOf(BN.isBrowserNote('Error: ' + OLD)),
    'B-402f: both ResizeObserver loop notes (Chrome\'s / Firefox\'s, the older wording, an «Uncaught» / «Error:» head) are the browser\'s notes');
  ok(!BN.isBrowserNote('ResizeObserver is not defined') && !BN.isBrowserNote("Cannot read properties of undefined (reading 'x')") && !BN.isBrowserNote('my ' + CHROME) && !BN.isBrowserNote(null),
    'B-402f: a real error — even one naming ResizeObserver — is never a note');
  const note = tc.windowErrorEntry({ message: CHROME, error: null, filename: '', lineno: 0 });
  const err = new TypeError('x is not a function');
  const real = tc.windowErrorEntry({ message: 'Uncaught TypeError: x is not a function', error: err, filename: 'https://h/bundle.js', lineno: 1 });
  ok(note.kind === 'event' && note.name === BN.BROWSER_NOTE && note.detail === CHROME && real.kind === 'error' && real.name === 'x is not a function' && real.detail === 'https://h/bundle.js:1' && real.stack === err.stack,
    'B-402f: windowErrorEntry — the note becomes kind «event» named browser-note; a real error stays kind «error» with its name, place and stack', [note, { ...real, stack: !!real.stack }]);
  const src = fs.readFileSync(new URL('../src/lib/telemetry-client.js', import.meta.url), 'utf8');
  const wired = (t) => /window\.addEventListener\('error', \(e\) => \{\s*const x = windowErrorEntry\(e\);\s*if \(x\.kind !== 'error'\) \{ if \(noted\) return; noted = true; \}\s*track\(x\.kind, x\.name, x\.detail, x\.stack\);/.test(t);
  ok(verdictOf(wired(src)), 'B-402f WIRING: the page\'s window error listener tracks what windowErrorEntry says, the note ONCE per page');
  let base = ''; try { base = execFileSync('git', ['show', 'b06f36e90:src/lib/telemetry-client.js'], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch { base = ''; }
  if (base) ok(!wired(base) && verdictOf(/track\('error', \(e\.error && e\.error\.message\) \|\| e\.message \|\| 'window\.onerror'/.test(base)), 'B-402f RED CONTROL: the release b06f36e90\'s listener tracked EVERY window error as an error (the note included)');
  else console.log('  · SKIP: the release b06f36e90 is not in this clone');
  // the hub's summary: a stored note (an older page sent it as kind «error») is no error group; a real one is
  // B-360d unit 2: the summary reads and sums in its worker (src/telemetry-summary-worker.js); this leg judges the AGGREGATE — the
  // module's own PURE summarizeEvents over the shards the instance wrote (a copy's aggregate is the copy's)
  const summarize = async (Mod) => {
    const Tele = Mod.Telemetry || Mod;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-browser-note-'));
    try {
      const T = new Tele({ dataDir: dir, version: 'x' });
      const now = Date.now();
      T.record({ kind: 'error', name: CHROME, detail: ':0', t: now });
      T.record({ kind: 'error', name: CHROME, detail: ':0', t: now });
      T.record({ kind: 'error', name: 'x is not a function', detail: 'bundle.js:1', t: now });
      T.record({ kind: 'event', name: BN.BROWSER_NOTE, detail: CHROME, t: now });
      T.flush();
      if (typeof T.whenWritten === 'function') await T.whenWritten();   // B-574d: the flush hands the lines to the store writer's thread (off the loop); this reader of the FILES waits for them
      const td = path.join(dir, 'telemetry'), texts = fs.readdirSync(td).filter((f) => Mod.SHARD_RE.events.test(f)).sort().slice(-3).map((f) => fs.readFileSync(path.join(td, f), 'utf8'));
      const r = Mod.summarizeEvents(texts, { days: 1 });
      return (r.errors || []).reduce((a, g) => a + (g.count || 0), 0) + ':' + (r.errors || []).map((g) => g.name).join('|');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  };
  const live = await summarize(req('../src/telemetry.js'));
  ok(live === '1:x is not a function', 'B-402f: the summary the Diagnostics badge sums counts the real error only — two stored notes and a note event add nothing', live);
  const rel = 'src/telemetry.js', tsrc = fs.readFileSync(path.join(REPO, rel), 'utf8');
  const needle = "        if ((r.kind === 'error' || r.kind === 'server-error') && !(r.kind === 'error' && isBrowserNote(r.name))) {";
  ok(verdictOf(tsrc.includes(needle)), 'B-402f control needle exists');
  const MUT = mutantCopies('browser-note', REPO);
  const mut = MUT.write(rel, tsrc.split(needle).join("        if (r.kind === 'error' || r.kind === 'server-error') {"), 'no-note-filter');
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { label: 'B-402f ' })) ok(verdictOf(row.pass), row.name, row.detail);
  const M = req(mut);
  const red = await summarize(M);
  ok(red === '3:' + [CHROME, 'x is not a function'].sort((a, b) => (a === CHROME ? -1 : 1)).join('|') || verdictOf(red.startsWith('3:')), 'B-402f RED CONTROL: the summary without the filter counts the two stored notes as errors (the red badge)', red);
}

// ── WHOSE CODE A LONG STOP RAN (row B-7cb3) ──
{
  const O = 'http://127.0.0.1:3000', run = (o) => ({ duration: 10, sourceURL: O + '/bundle.js?v=1', sourceFunctionName: 'draw', sourceCharPosition: 7, invokerType: 'user-callback', invoker: 'TimerHandler:setTimeout', ...o });
  const E = { startTime: 1000, duration: 3400.4, styleAndLayoutStart: 4000, scripts: [run({ duration: 90, sourceFunctionName: 'small' }), run({ duration: 2500.6, forcedStyleAndLayoutDuration: 1800.2, sourceFunctionName: '_render', sourceCharPosition: 123456 }), run({ duration: 200, invokerType: 'event-listener', invoker: 'BUTTON#conv-c0ffee.b.onclick', sourceFunctionName: 'press' }), run({ duration: 150, sourceURL: 'chrome-extension://abcdef/content.js', invokerType: 'classic-script', invoker: 'chrome-extension://abcdef/content.js', sourceFunctionName: '', sourceCharPosition: -1 })] };
  const s = tc.frameStory(E, O), said = JSON.stringify(s);
  ok(said === JSON.stringify({ ms: 3400, script: 2941, layout: 400, top: [{ ms: 2501, forced: 1800, fn: '_render', pos: 123456, from: 'bundle.js', by: 'TimerHandler:setTimeout' }, { ms: 200, forced: 0, fn: 'press', pos: 7, from: 'bundle.js', by: 'BUTTON.onclick' }, { ms: 150, forced: 0, fn: '', pos: null, from: 'an extension', by: 'classic-script' }] }), 'a long frame says what its scripts took, what the style and layout behind them took, and the three that took longest: the function, its place in the built file, how much of it laid the page out, who called it', s);
  const words = tc.stopWords(s); ok(words.startsWith('3400 ms: script 2941, layout 400 · _render@bundle.js:123456 2501 (forced 1800, TimerHandler:setTimeout) · press@') && words.length < 400, 'and in one line for the report', words);
  const odd = [tc.frameStory({ startTime: 5, duration: 60 }), tc.frameStory({ startTime: 5, duration: 60, scripts: [run({ sourceURL: 'https://user:pw@elsewhere.example/a?key=1', invoker: 'IMG[src=https://elsewhere.example/a?key=1].onload', invokerType: 'event-listener' }), run({ invoker: 'https://elsewhere.example/x.js', invokerType: 'module-script', sourceURL: O + '/plugins/p/client.js#k' }), run({ sourceURL: O + '/proxy/http://10.0.0.9/plans/a-persons-words.js', sourceFunctionName: 'theirWords' })] }, O)], rest = ['/svc/box/plan/their-words.js', '/p/abc123/their-words.js', '/their words.js', '/proxy/http://x/bundle.js'].map((u) => tc.frameStory({ startTime: 5, duration: 60, scripts: [run({ sourceURL: O + u, sourceFunctionName: 'theirWords' })] }, O).top[0]);
  ok(odd[0].script === 0 && odd[0].layout === 0 && odd[0].top.length === 0 && JSON.stringify(odd[1].top.map((x) => [x.from, x.by])) === '[["elsewhere","IMG.onload"],["a plugin","module-script"],["a page","TimerHandler:setTimeout"]]' && odd[1].top[1].fn === 'draw' && rest.every((x) => x.from === 'a page' && x.fn === '' && x.pos === null) && !/c0ffee|abcdef|elsewhere\.example|key=1|pw@|words|theirWords/i.test(said + JSON.stringify([odd, rest])), 'names of functions and numbers alone: no address, no element\'s id, no key of a link, whatever the browser hands over; what a person opens by the hub\'s own address is «a page» without a name; a frame without a script says so', { odd, rest });
  // the ring, by the observer the page installs: 200 ms and more, while it is looked at; an older browser has none
  const src = fs.readFileSync(new URL('../src/lib/telemetry-client.js', import.meta.url), 'utf8'), rec = fs.readFileSync(new URL('../src/lib/incident-recorder.js', import.meta.url), 'utf8');
  ok(verdictOf(/longFrames\.shift\(\);\n          noteLongStop\(e, end\);\n          pushGap\(end, gap\);/.test(src)) && verdictOf(/if \(!\(e\.duration >= 200\) \|\| document\.hidden\) return;/.test(src)) && verdictOf(/out\.longStops = window\.__vsLongStops \? window\.__vsLongStops\(\)\.slice\(-20\) : null;/.test(rec)) && verdictOf(/\$\{longestOf\(f\)\}\)`\); \}\); \} catch \{ \}/.test(rec)), 'WIRING: the one observer of long frames keeps them, the captured scene carries them, and the note of an automatic one names the longest');
}
// ── HOW LONG THE HAND WAITS (the page follows the hand) ──
{
  const h = tc.handTimes([24, 32, 120, 48], 10), few = tc.handTimes([24], 0), J = JSON.stringify;
  ok(J(h) === J({ n: 10, p50: 16, p90: 120 }) && J(few) === J({ n: 1, p50: 24, p90: 24 }) && tc.handTimes([], 0) === null, 'of ten moves the browser named the four that took 16 ms and more: the others were quicker, and count', { h, few });
  ok(J(tc.handTimes([24, 32, 120, 48], 4)) === J({ n: 4, p50: 48, p90: 120 }), 'RED CONTROL: read off the slow ones alone, the half stands at 48 and not at 16');
}
{ // the hand's numbers have a bound of their own: the page's 500, spent by its long tasks within hours, neither stop them nor pay for them
  const at = { fetch: globalThis.fetch, nav: Object.getOwnPropertyDescriptor(globalThis, 'navigator') }, sent = []; globalThis.fetch = async (u, o) => { sent.push(...JSON.parse(o.body).events); return { ok: true }; }; Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'suite' }, configurable: true });
  try { for (let i = 0; i < 520; i++) tc.metric('made-up', i); for (let i = 0; i < 10; i++) tc.metric('hand-key-p50-ms', 24, { own: true }); } finally { globalThis.fetch = at.fetch; if (at.nav) Object.defineProperty(globalThis, 'navigator', at.nav); else delete globalThis.navigator; }
  const n = (name) => sent.filter((e) => e.name === name).length; ok(n('made-up') === 500 && n('hand-key-p50-ms') === 10, 'a page that has said its 500 numbers goes on saying how long the hand waits; RED CONTROL in the same run: the twenty others behind the 500 are not said', { others: n('made-up'), hand: n('hand-key-p50-ms') });
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
