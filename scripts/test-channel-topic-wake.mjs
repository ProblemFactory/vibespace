#!/usr/bin/env node
// test-channel-topic-wake.mjs — A LONG TOPIC THAT COMES OVER SEVERAL PASSES WAKES AN AGENT ONCE (row B-7169): a wake is a billed turn, and what the first pass brought waits on the row for the rest.
//   ① four hundred replies over two passes: one wake, when the last of them is there (RED: one a pass); it shows the last ones said (RED: the last ones that came), and a message that came by itself meanwhile goes after them
//   ② it waits an hour at the longest (RED: for as long as the walk takes), from the first one that still waits (RED: from one that has left with another wake); where the hub reads the conversation no more it is told at the next look (RED: never)
//   ③ an account that is switched off meanwhile: nothing is billed before it is on again (RED: at once), and after a day its owner is asked (RED: billed)
//   ④ the program is stopped between two passes: what waited stands on the row, and the start tells it (RED: it waits for a message that may never come)
// What happens while they wait: test-channel-topic-wake-meanwhile. The REAL engine and store over a folder; a scripted service (scripts/channel-stretch-world.mjs). In process; no vendor.
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { M, F, ENG, ENG_SRC, ENG_REL, A, ROOM, msg, until, engineWith } from './channel-files-world.mjs';
import { hearing, NEWEST, LAST } from './channel-stretch-world.mjs';

const { ok, report } = checker();

console.log('① one wake, and what it shows');
{
  const g = await hearing(ENG, 'told-topic'), r = await hearing(engineWith('told-each-pass', '(more || [...x.keys].some(', '(more || [].some('), 'told-topic-red');
  ok(g.follows && g.press === 1 && g.turns === '0,1' && g.left === 0 && g.says === '400 messages in 300 s, one wake', 'four hundred replies of a topic come over two passes, and wake the agent that follows it once, when the last of them is there', g);
  ok(r.turns === '1,1', 'RED, told at the end of each pass: a wake for each', r);
  const o = await hearing(engineWith('as-they-came', '.forEach((p, n) => { e2.pending[idx[n]] = p; });', ';'), 'told-order-red'), p = await hearing(engineWith('page-by-page', '.sort((a, b) => Number(a.at) - Number(b.at));   // in the order said: a walk', ';   // in the order said: a walk'), 'told-press-red', { passes: 0 });
  ok(g.pressed === NEWEST && g.shown === LAST, 'what either wake shows are the last ones said, and the others are older, as it says', g);
  ok(o.turns === '0,1' && o.shown !== LAST && p.pressed !== NEWEST, `RED, in the order they came: the hub's shows ${o.shown}, the press's ${p.pressed}`, { o: o.shown, p: p.pressed });
  const row = (at, walk) => ({ record: { at }, ...(walk ? { walk: 1 } : {}) }), order = (list) => F.walkOrder(list).map((x) => `${x.record.at}${x.walk ? 'w' : ''}`).join(' ');
  ok(order([row(9), row(5, 1), row(6, 1), row(2), row(3, 1), row(4, 1)]) === '9 3w 4w 5w 6w 2' && order([row(9), row(2)]) === '9 2' && order([row(undefined, 1), row(1, 1)]) === 'undefinedw 1w', 'what waited before the walk goes first, its own in the order said, and what came by itself since goes last, however old it is', order([row(9), row(5, 1), row(6, 1), row(2), row(3, 1), row(4, 1)]));
}

console.log('② how long it waits');
{
  // two pages a pass, and thirty-five minutes between two of them: the walk takes over two hours
  const SLOW = anchored(ENG_SRC, 'const HUB_THREAD_PAGES = 5;', 'const HUB_THREAD_PAGES = 2;', 'two pages a pass'), TWO = M.load(ENG_REL, SLOW, 'two-a-pass'), slow = { min: 35, passes: 5 };
  const h = await hearing(TWO, 'told-slow', slow), hr = await hearing(M.load(ENG_REL, anchored(SLOW, '(x.at > 0 && t - x.at >= HEAR_HOLD_MS) || ', '', 'no hour'), 'two-a-pass-red'), 'told-slow-red', slow);
  ok(h.turns === '0,0,1,0,1' && h.left === 0, 'a walk that takes longer than an hour is told once an hour, and at its end', h);
  ok(hr.turns === '0,0,0,0,1', 'RED, no hour: two hours and more nobody hears of the first of them', hr);
  // an answer is said in the chat itself after the first pass, and its wake takes along what waits
  const along = { ...slow, then: async (w, { said }) => { await w.push(ROOM, msg(ROOM, 'now', 1500, 'ada', 'the answer to all of it')); await until(() => w.woke.length); return said(); } };
  const l = await hearing(TWO, 'told-along', along), lr = await hearing(M.load(ENG_REL, anchored(SLOW, 'if (x) x.at = ats.length ? Math.min(...ats) : 0;', '', 'the old hour'), 'two-a-pass-along-red'), 'told-along-red', along);
  ok(l.then === 1 && l.turns === '0,0,0,1,0' && l.left === 0, 'another wake has taken along what waited: the hour is that of the first one that came after it', l);
  ok(lr.then === 1 && lr.turns === '0,0,1,0,1', 'RED, the hour of one that has left: those that came since are told within it', lr);
  // its person pauses the conversation after the first of the two passes
  const once = { passes: 1, then: async (w, { said }) => { await w.eng.setRefresh(A, ROOM, 'paused'); w.eng.tick(); return said(); } }, q = await hearing(ENG, 'told-paused', once), qr = await hearing(engineWith('no-look', 'for (const id of new Set([...heldHears.values()].map((x) => x.adapterId))) hearHeld(id);', ''), 'told-paused-red', once);
  ok(q.turns === '0' && q.then === 1 && q.left === 150, 'paused half way: no pass comes any more, and what had come is told at the next look', q);
  ok(qr.turns === '0' && qr.then === 0, 'RED, asked at the end of a pass alone: nobody hears of it', qr);
}

console.log('③ an account that is switched off');
{
  /** off after the first pass, a look, and on again `hours` later; the service answers the next walk with a fault, so that nothing else comes */
  const off = (hours) => ({ passes: 1, then: async (w, { t, said, cards }) => {
    await w.eng.setEnabled(A, false); w.now += 60e3; w.eng.tick(); const away = await said(); w.now += hours * 3600e3; t.refuse = t.calls + 1;
    await w.eng.setEnabled(A, true); w.eng.tick(); await until(() => w.woke.length || cards.length, 400); return { away, on: await said(), asked: cards.join() };
  } });
  const s = await hearing(ENG, 'told-off', off(2)), sr = await hearing(engineWith('off-and-billed', "if (stopped || rec.enabled === false || indexHeld()) return;\n    const over", 'if (stopped || indexHeld()) return;\n    const over'), 'told-off-red', off(2));
  ok(s.turns === '0' && s.then.away === 0 && s.then.on === 1 && s.then.asked === '', 'switched off half way: nothing is billed for it before it is on again, and then it is one wake', s);
  ok(sr.then.away === 1, 'RED, not asked whether it is on: a wake for an account that is off', sr);
  const d = await hearing(ENG, 'told-off-days', off(96)), dr = await hearing(engineWith('days-old-and-billed', '(x.at > 0 && F.heldTooOld(null, x.at, t) ? ', '(false ? '), 'told-off-days-red', off(96));
  ok(d.then.away === 0 && d.then.on === 0 && d.then.asked === 'channel-held-digest', 'on again after four days: too old to be told by itself, its owner is asked', d);
  ok(dr.then.on === 1 && dr.then.asked === '', 'RED, its age not asked: a wake for what was said four days ago', dr);
}

console.log('④ a stop between two passes');
{
  /** the program stops after the first pass, and starts again five minutes later: its start tells what it finds on the row, and the pass after it what is said since */
  const stop = { passes: 1, then: async (w, { said, pass }) => {
    const held = w.row(ROOM).pending.length; w.now += 5 * 60e3; await w.restart(); w.eng.start(); await until(() => w.woke.length, 100); const start = await said(); await pass(5); return { held, start, end: await said(), untold: (w.row(ROOM).pending || []).length };
  } };
  const SOON = anchored(ENG_SRC, 'const BOOT_PENDING_DELAY_MS = 5000;', 'const BOOT_PENDING_DELAY_MS = 20;', 'a start that tells at once');   // it leaves five seconds to whoever comes back with it
  const s = await hearing(M.load(ENG_REL, SOON, 'soon'), 'told-stopped', stop), sr = await hearing(M.load(ENG_REL, anchored(SOON, 'track(owedAtBoot.completed.length ? completing.then(pendingNow) : pendingNow());', '', 'kept by heart'), 'soon-red'), 'told-stopped-red', stop);
  ok(s.turns === '0' && s.then.held === 30 && s.then.start === 1 && s.then.end === 1 && s.then.untold === 0 && s.left === 0, 'stopped half way: the start tells what stood on the row, the walk goes on and its end tells the rest. Two wakes, and nobody is told of nothing', s);
  ok(sr.then.start === 0, 'RED, a start that does not look at the rows: the first two hundred and fifty wait for the next message', sr);
}

report();
