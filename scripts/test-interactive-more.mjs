#!/usr/bin/env node
// THE STAND-IN FOR THE INTERACTIVE CLAUDE CODE IS HELD TO ITS SECOND LOT OF RECORDINGS (row B-1c52: the third mode, Chat (interactive)): what the mode had to know before it could be
// built, recorded by the coordinator with Claude Code 2.1.358 in a made-up world with a loopback model. How a conversation is opened again, in which modes, with whose settings; every
// end; Stop in every state; messages that wait, are taken back, come between two steps; a model that fails; commands as in life; every answer given by our reply or in the terminal.
// The first lot, the recordings against themselves and what no recording shows are test-interactive-fake's part. No program of a vendor is started.
//   ① each scene as recorded, and none of them leans on something the stand-in only assumes · RED: one word of a screen renamed is caught
//   ② the call with the words of an answer goes out beside whatever comes next: heard behind the end of the turn it is the same play · RED: not there at all, and a call
//     that the program waits for in another place, are caught
import fs from 'node:fs';
import path from 'node:path';
import { endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { playAll } from './lib/interactive-played.mjs';
import { differences, readTimeline } from './lib/interactive-timeline.mjs';
import { FIXTURES, MORE, playScene } from './interactive-scenes.mjs';
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-more'), PACE = 0.1, T0 = Date.now(); endScratchAtExit(ROOT);

console.log(`① ${MORE.length} scenes on the stand-in`);
const HINT = 'Queued  ·  ctrl+x ctrl+s to send now', [leaning, p, late] = await Promise.all([playAll(MORE, { ok, root: ROOT, pace: PACE }), playScene('two-waiting', { root: path.join(ROOT, 'red'), pace: PACE, faults: { rename: { [HINT]: 'Waiting' } } }), playScene('bypass', { root: path.join(ROOT, 'late'), pace: PACE, faults: { lateDisplay: 2000 } })]);
ok(leaning.length === 0, 'none of them leans on something the stand-in only assumes', leaning.join('\n      ')); ok(p.differs.some((l) => l.includes('Waiting') && l.includes(HINT)), 'RED: one row in other words is caught', p.differs.join('\n      '));

console.log('② the call that goes out beside the others');
{ const at = (ev) => late.text.indexOf(`\ncall ${ev} `), behind = at('Stop') > 0 && at('MessageDisplay') > at('Stop');
  ok(behind && !late.differs.length && !late.faults.length, 'heard behind the end of the turn: the same play', [`Stop ${at('Stop')}, the words ${at('MessageDisplay')}`, ...late.faults, ...late.differs]);
  const text = fs.readFileSync(path.join(FIXTURES, 'bypass.txt'), 'utf8'), LIST = 'PreToolUse, PostToolUse, MessageDisplay, Stop', as = (list) => { const t = text.replace(LIST, list); return t === text ? ['the recording has no such point'] : differences(readTimeline(text), readTimeline(t)); }, got = [as('PreToolUse, PostToolUse, Stop, MessageDisplay'), as('PreToolUse, PostToolUse, Stop'), as('PreToolUse, MessageDisplay, Stop'), as('PostToolUse, PreToolUse, MessageDisplay, Stop')].map((l) => l.filter((x) => /^the walk: verdicts/.test(x)).length);
  ok(got.join() === '0,1,1,1', 'RED: that call not there at all, another one not there, and one that the program waits for in another place: each is caught', got); }
console.log(`  (all ${Date.now() - T0} ms)`);
report();
