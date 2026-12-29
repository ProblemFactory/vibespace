#!/usr/bin/env node
// A WRAPPER HELD IN THE MIDDLE OF A LOOK AT ITS TERMINAL (data/bin/interactive-wrapper.js, `afterLook`; row B-1c52: the third mode, Chat (interactive)). It may
// lose the processor anywhere, for seconds under load, and what its program prints meanwhile lies there unread: a key pressed on the screen of before must not
// answer the question that stands there now (first try of a hosted run, 2026-12-28). Copies of the wrapper are held by files, not by a clock. No program of a vendor is started.
//   ① held behind a look, before it is noted: a key that comes then, the key whose look it was, a plan · ② between two pieces of what was printed; a terminal that was full
//   ③ every look is old before it is over · ④ a hub that reads nothing makes no old screen young · ⑤ keys in a flood wait for no pause · ⑥ the last words of a program
//   RED beside each: the same scene with one rule taken away
import './scratch.mjs';
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { AT_ONCE, badDay, inGroups } from './lib/interactive-strained.mjs';
const T0 = Date.now(), { ok, report } = checker({ whole: true }), { world, LATER, patient, caught, STALE, OWED, LITTLE, LONGER, FEWER } = badDay('interactive-looks', ok);

console.log(`① to ⑥, ${AT_ONCE} at a time`);
await inGroups([
  () => world('red-four', async (a) => { await LATER.four(a); ok(a.k.some((k) => k.code === 'old-screen'), 'RED: each waits a second of its own, and the last ones are too late', a.k); }, caught('red-four', ['run() - vain >= FLOW_MS', 'run() - inbox[0].from >= READ_MS', 'a second for each'])),
  () => world('untold', async (a) => { await LATER.untold(a); ok(a.k.code === 'old-screen', 'the hub reads nothing, so it has not heard that the screen was replaced long ago: a key of that screen does not go in', a.k); }, caught('untold', OWED)),
  () => world('red-untold', async (a) => { await LATER.untold(a); ok(a.k.type === 'pressed', 'RED: the age of a change counted from when it was first held back: the key goes in', a.k); }, caught('red-untold', OWED, ['(now() - (changing ? stoodTo : clear ? now() : Math.max(readTo, shownTo)) < OLD_MS || (clear && !W.changeOf(told, { rev: told.rev + 1, ...view() })))', '!(owed && now() - owed > 20 * OLD_MS)', 'counted from when it was held back'])),
  () => world('caught', async (a) => { await LATER.key(a); ok(a.k.code === 'old-screen', 'it stood still in the middle of a look, and the program printed meanwhile: what it had looked at before is not taken for the screen of now, and the key of before does not go in', a.k); }, caught('caught')),
  () => world('red-caught', async (a) => { await LATER.key(a); const n = Number(fs.readFileSync(`${a.t.journal}.fact`, 'utf8')); ok(n > 3000, `RED: a look noted by the clock at its end: the screen of ${n} ms before counts as the one of now, and its key would go in for three seconds more`, [n, a.k]); }, caught('red-caught',   // (whether that very key goes in hangs on how soon the machine brings it: at load 74 it came too late, 12-29)
    ['readTo = Math.max(readTo, asked)', '(now() - asked > OLD_MS && fs.writeFileSync(`${journalFile}.fact`, String(now() - asked)), readTo = now())', 'the clock at the end of a look'])),
  () => world('caught-own', async (a) => { await LATER.own(a); ok(a.k.code === 'old-screen', 'the same in the look the key itself waited for: a look that has grown old is taken again', a.k); }, caught('caught-own')),
  () => world('red-own', async (a) => { await LATER.own(a); ok(a.k.type === 'pressed', 'RED: an old look is as good as a new one: the key goes in on a screen nobody has looked at', a.k); }, caught('red-own', ['readTo < at || stale()', 'readTo < at', 'an old look for a key'])),
  () => world('slow', async (a) => { await LATER.slow(a); ok(a.k.code === 'old-screen' && a.kn.type === 'pressed' && a.r.state === 'stopped' && a.r.why === 'unread' && a.r.wrote === 0 && a.k2.type === 'pressed', 'every look is old before it is over: neither a key nor a plan goes in, each is told so, but a Stop does, which asks for no look; and once there is time again a key does', [a.k, a.kn, a.r, a.k2]); }, caught('slow', ...FEWER)),
  () => world('red-slow', async (a) => { await LATER.slow(a); ok(a.k.type === 'pressed' && a.r.wrote === 1, 'RED: after some old looks it presses all the same', [a.k, a.r]); }, caught('red-slow', ...FEWER, ["      if (ask.type === 'keys') {", '      if (false) {', 'a key goes in after its second'], ["if (again++ < 3) lookIn(0); else breakOff('unread'); return; }", 'if (again++ < 3) { lookIn(0); return; } }', 'after so many an old look is good enough'])),
  () => world('four', async (a) => { await LATER.four(a); ok(a.k.every((k) => k.type === 'pressed'), 'four keys in a flood, one behind the other: none waits for a pause that does not come', a.k); }, patient),
  () => world('full', async (a) => { await LATER.full(a); ok(a.r.state === 'stopped' && a.r.step === 2 && a.r.why === 'stands' && a.r.wrote === 1, 'it printed more than a terminal holds: whoever is stopped by that goes on a moment later, its last words may be a small piece of their own, and the plan waits for it', a.r); }, caught('full', ...LONGER)),
  () => world('red-full', async (a) => { await LATER.full(a); ok(a.r.wrote === 2, 'RED: a short silence is the end of it: the plan presses before the question is there', a.r); }, caught('red-full', ...LONGER, ['heap >= FULL ? FULL_MS : QUIET_MS', 'QUIET_MS', 'the same silence behind a flood'])),
  () => world('red-tail', async (a) => { await LATER.full(a); ok(a.r.wrote === 2, 'RED: a small piece that comes a moment later is one of its own: the plan presses before the question is there', a.r); }, caught('red-tail', ...LONGER, ['tail = heap >= FULL && !tail && came - before <= FULL_MS;', 'tail = false;', 'each piece by itself'])),
  () => world('caught-plan', async (a) => { await LATER.plan(a); ok(a.r.state === 'stopped' && a.r.why === 'stands' && a.r.wrote === 0, 'and in the look of a plan: it looks again, one row differs, nothing is pressed', a.r); }, caught('caught-plan')),
  () => world('red-plan', async (a) => { await LATER.plan(a); ok(a.r.wrote === 1, 'RED: …and the plan presses on it', a.r); }, caught('red-plan', [STALE, 'if (false) {', 'an old look for a plan'])),
  () => world('pieces', async (a) => { await LATER.pieces(a); ok(a.r.state === 'stopped' && a.r.why === 'stands' && a.r.step === 2 && a.r.wrote === 0, 'what it printed meanwhile comes in many pieces: the plan judges nothing before the last one is read', a.r); }, caught('pieces', LITTLE)),
  () => world('red-pieces', async (a) => { await LATER.pieces(a); ok(a.r.wrote === 1, 'RED: all that was read is all there is: the plan presses between two pieces', a.r); }, caught('red-pieces', LITTLE, ['shownTo = before; lookForMarks();', 'shownTo = readTo = Math.max(readTo, before); clear = true; lookForMarks(); if (playing) play();', 'a look by what was read'])),
  () => world('bye', async (a) => { await LATER.bye(a); ok(a.r.state === 'done' && a.r.wrote === 1, 'a plan that ends its program: its last words are judged before it is said that it ended', a.r); }, caught('bye')),
  () => world('red-bye', async (a) => { await LATER.bye(a); ok(a.r.state === 'stopped' && a.r.why === 'ended', 'RED: …it is said to have been cut off', a.r); }, caught('red-bye', ['if (playing) { clear = true; readTo = now(); play(); } if (playing)', 'if (playing)', 'the last words are not judged'])),
]);
console.log(`  (${Date.now() - T0} ms)`);
report();
