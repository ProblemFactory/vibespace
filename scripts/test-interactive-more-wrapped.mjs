#!/usr/bin/env node
// THE SECOND LOT OF RECORDED SCENES THROUGH THE WRAPPER OF THE PRODUCT (row B-1c52: the third mode, Chat (interactive)): data/bin/interactive-wrapper.js holds the stand-in's terminal and
// its calls, and what is held to each recording is what a hub hears: the screens put together from a whole one and changes, the calls, the words. The first lot and the wrapper's own rules
// are test-interactive-wrapper's part; the same scenes on the bench's own terminal test-interactive-more's. No program of a vendor is started.
import { endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { playAll } from './lib/interactive-played.mjs';
import { wrapped } from './lib/interactive-wrapped.mjs';
import { MORE } from './interactive-scenes.mjs';
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-more-wrapped'), T0 = Date.now(); endScratchAtExit(ROOT);
const NOT = { 'exit-held': 'the last call of a conversation is told only: the wrapper answers it at once, and no end waits for anybody' }, names = MORE.filter((n) => !NOT[n]);

console.log(`① ${names.length} scenes through the wrapper`);
await playAll(names, { ok, root: ROOT, pace: 0.1, terminal: wrapped });
for (const [n, why] of Object.entries(NOT)) console.log(`  · ${n} is played on the bench’s own terminal alone: ${why}`);
console.log(`  (all ${Date.now() - T0} ms)`);
report();
