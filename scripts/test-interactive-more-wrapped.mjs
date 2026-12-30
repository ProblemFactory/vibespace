#!/usr/bin/env node
// THE SECOND LOT OF RECORDED SCENES THROUGH THE WRAPPER OF THE PRODUCT (row B-1c52: the third mode, Chat (interactive)): data/bin/interactive-wrapper.js holds the stand-in's terminal and
// its calls, and what is held to each recording is what a hub hears: the screens put together from a whole one and changes, the calls, the words. The first lot and the wrapper's own rules
// are test-interactive-wrapper's part; the same scenes on the bench's own terminal test-interactive-more's. No program of a vendor is started.
import fs from 'node:fs';
import path from 'node:path';
import { endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { playAll } from './lib/interactive-played.mjs';
import { begun, maybe } from './lib/interactive-wanted.mjs';
import { wrapped } from './lib/interactive-wrapped.mjs';
import { MORE, playScene } from './interactive-scenes.mjs';
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-more-wrapped'), T0 = Date.now(); endScratchAtExit(ROOT);
const NOT = { 'exit-held': 'the last call of a conversation is told only: the wrapper answers it at once, and no end waits for anybody' }, names = MORE.filter((n) => !NOT[n]);

console.log(`① ${names.length} scenes through the wrapper`);
// a start as a loaded machine makes it, longer than eight seconds of the stand-in's own clock (0.8 s): beside the others, for it only waits
const LATE = (ms) => ({ pace: 0.1, faults: { startLate: ms } }), waited = async () => {
  const root = path.join(ROOT, 'late-start'); fs.mkdirSync(root); const a = await openBench({ root, scene: { trusted: false }, knobs: LATE(2500), terminal: wrapped() }), there = () => a.has(/^Enter y\/n:/); try { return [await maybe(a, there), await begun(a, there), a.faults]; } finally { await a.end(); }
};
const [, both, slow] = await Promise.all([playAll(names, { ok, root: ROOT, pace: 0.1, terminal: wrapped }), waited(), Promise.all(['mode-no', 'trust-again'].map(async (n) => [n, await playScene(n, { root: path.join(ROOT, `late-${n}`), ...LATE(1200), terminal: wrapped() })]))]);
for (const [n, why] of Object.entries(NOT)) console.log(`  · ${n} is played on the bench’s own terminal alone: ${why}`);
console.log('② a program that begins late, as on a loaded machine');
ok(JSON.stringify(both) === '[false,true,[]]', 'the wait of a scene that runs by the stand-in’s clock is over before the program stands; the one for a start is not', both);
for (const [n, p] of slow) ok(!p.faults.length && !p.differs.length, `${n}: as recorded`, [...p.faults, ...p.differs]);
console.log(`  (all ${Date.now() - T0} ms)`);
report();
