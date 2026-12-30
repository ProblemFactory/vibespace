#!/usr/bin/env node
// THE STAND-IN FOR THE INTERACTIVE CLAUDE CODE IS HELD TO ITS SECOND LOT OF RECORDINGS (row B-1c52: the third mode, Chat (interactive)): what the mode had to know before it could be
// built, recorded by the coordinator with Claude Code 2.1.358 in a made-up world with a loopback model. How a conversation is opened again, in which modes, with whose settings; every
// end; Stop in every state; messages that wait, are taken back, come between two steps; a model that fails; commands as in life; every answer given by our reply or in the terminal.
// The first lot, the recordings against themselves and what no recording shows are test-interactive-fake's part. No program of a vendor is started.
//   ① each scene as recorded, and none of them leans on something the stand-in only assumes · RED: one word of a screen renamed is caught
//   ② the call with the words of an answer goes out beside whatever comes next: heard behind the end of the turn it is the same play · RED: not there at all, and a call
//     that the program waits for in another place, are caught
//   ③ a scene that nobody has recorded yet (WANTED) comes to its end whatever the stand-in says, so that one sitting with the real program is enough; what it refuses there it names. What it plays goes to the last point: a wait that nothing ends would say nothing of the real program either
import fs from 'node:fs';
import path from 'node:path';
import { endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { playAll } from './lib/interactive-played.mjs';
import { differences, readTimeline } from './lib/interactive-timeline.mjs';
import { FIXTURES, MORE, RECORDED, WANTED, playScene } from './interactive-scenes.mjs';
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-more'), PACE = 0.1, T0 = Date.now(); endScratchAtExit(ROOT);

console.log(`① ${MORE.length} scenes on the stand-in`);
const HINT = 'Queued  ·  ctrl+x ctrl+s to send now', [leaning, p, late] = await Promise.all([playAll(MORE, { ok, root: ROOT, pace: PACE }), playScene('two-waiting', { root: path.join(ROOT, 'red'), pace: PACE, faults: { rename: { [HINT]: 'Waiting' } } }), playScene('bypass', { root: path.join(ROOT, 'late'), pace: PACE, faults: { lateDisplay: 2000 } })]);
ok(leaning.length === 0, 'none of them leans on something the stand-in only assumes', leaning.join('\n      ')); ok(p.differs.some((l) => l.includes('Waiting') && l.includes(HINT)), 'RED: one row in other words is caught', p.differs.join('\n      '));

console.log('② the call that goes out beside the others');
{ const at = (ev) => late.text.indexOf(`\ncall ${ev} `), behind = at('Stop') > 0 && at('MessageDisplay') > at('Stop');
  ok(behind && !late.differs.length && !late.faults.length, 'heard behind the end of the turn: the same play', [`Stop ${at('Stop')}, the words ${at('MessageDisplay')}`, ...late.faults, ...late.differs]);
  const text = fs.readFileSync(path.join(FIXTURES, 'bypass.txt'), 'utf8'), LIST = 'PreToolUse, PostToolUse, MessageDisplay, Stop', as = (list) => { const t = text.replace(LIST, list); return t === text ? ['the recording has no such point'] : differences(readTimeline(text), readTimeline(t)); }, got = [as('PreToolUse, PostToolUse, Stop, MessageDisplay'), as('PreToolUse, PostToolUse, Stop'), as('PreToolUse, MessageDisplay, Stop'), as('PostToolUse, PreToolUse, MessageDisplay, Stop')].map((l) => l.filter((x) => /^the walk: verdicts/.test(x)).length);
  ok(got.join() === '0,1,1,1', 'RED: that call not there at all, another one not there, and one that the program waits for in another place: each is caught', got); }
console.log(`③ ${Object.keys(WANTED).length} scenes that nobody has recorded yet`);
{ const names = Object.keys(WANTED), REFUSED = /^the stand-in was asked for something no recording shows: /, UNKNOWN = /^RED (?:the first paragraph is there before its end|the first text is told as whole while no command is there|the half line is told behind the stop|the words of the first try stand as it breaks off|it asks again by itself|they stand till the second one begins|they are gone behind its first line|the words of the first try are gone from the screen|the second try has a number of its own|the turn ends well|its end waits for the last answer)$/, BROKEN = / broke: |did not end in|the scene’s model|the scene's answer|without this start's token|another machine/;
  ok(names.every((n) => !RECORDED[n] && !fs.existsSync(path.join(FIXTURES, `${n}.txt`))), 'a scene is recorded or not yet, never both', names);
  const said = {}; await Promise.all(names.map(async (name) => {
    const began = Date.now(), w = await playScene(name, { root: path.join(ROOT, `wanted-${name}`), pace: PACE, say: (kind, x) => { if (kind === 'TIME') (said[name] ||= []).push(x); } }), refused = w.faults.filter((f) => REFUSED.test(f)).map((f) => f.replace(REFUSED, '')), own = w.faults.filter((f) => !REFUSED.test(f) && (!refused.length || BROKEN.test(f)));   // (behind something it refused a wait may fail too)
    ok(!own.length && w.played.screens.length > 0, `${name}: it comes to its end (${Date.now() - began} ms, ${w.played.screens.length} screens${refused.length ? `; refused: ${refused.join(' · ')}` : ''}${w.assumed.length ? `; assumed: ${w.assumed.join(' · ')}` : ''})`, own.join('\n      '));
    const red = w.played.verdicts.filter((v) => /^RED /.test(v) && !UNKNOWN.test(v)); ok(!red.length && w.played.verdicts.length > 2 && w.played.verdicts.includes('OK a first message goes'), `${name}: every point it passes comes out, but for the ones only the program can answer`, w.played.verdicts.join('\n      '));
  }));
  const calls = ['', '-none', '-wrapper'].map((k) => [...(said[`letters-long${k}`] || []).join(' ').matchAll(/ (\d+) calls/g)].map((m) => Number(m[1]))); ok(calls.every((l) => l.length === 2) && calls[0].every((n) => n > 20) && calls[1].join() === '0,0' && JSON.stringify(calls[2]) === JSON.stringify(calls[0]), 'a long reply, at the pace of a model and at once, is measured with the call for its lines, without it, and with that call answered by the wrapper that stands alone, which hears each of them', [calls, said]); }
console.log(`  (all ${Date.now() - T0} ms)`);
report();
