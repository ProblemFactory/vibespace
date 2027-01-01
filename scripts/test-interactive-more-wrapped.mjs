#!/usr/bin/env node
// THE SECOND LOT OF RECORDED SCENES THROUGH THE WRAPPER OF THE PRODUCT (row B-1c52: the third mode, Chat (interactive)): data/bin/interactive-wrapper.js holds the stand-in's terminal and
// its calls, and what is held to each recording is what a hub hears: the screens put together from a whole one and changes, the calls, the words. The first lot and the wrapper's own rules
// are test-interactive-wrapper's part; the same scenes on the bench's own terminal test-interactive-more's. No program of a vendor is started.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { playAll } from './lib/interactive-played.mjs';
import { amid, begun, maybe } from './lib/interactive-wanted.mjs';
import { wrapped } from './lib/interactive-wrapped.mjs';
import { MORE, playScene } from './interactive-scenes.mjs';
const { create } = createRequire(import.meta.url)('../src/server/interactive-session.js'), { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-more-wrapped'), T0 = Date.now(); endScratchAtExit(ROOT);
const NOT = { 'exit-held': 'the last call of a conversation is told only: the wrapper answers it at once, and no end waits for anybody',
  'letters-late': 'the wrapper answers the call of a finished line at once, so none of them is late', 'letters-wrapper': 'it is the wrapper already, one that stands alone beside the bench’s terminal and hears this call' }, names = MORE.filter((n) => !NOT[n]);

console.log(`① ${names.length} scenes through the wrapper`);
// a start as a loaded machine makes it, longer than eight seconds of the stand-in's own clock (0.8 s): beside the others, for it only waits
const LATE = (ms) => ({ pace: 0.1, faults: { startLate: ms } }), waited = async () => {
  const root = path.join(ROOT, 'late-start'); fs.mkdirSync(root); const a = await openBench({ root, scene: { trusted: false }, knobs: LATE(2500), terminal: wrapped() }), there = () => a.has(/^Enter y\/n:/); try { return [await maybe(a, there), await begun(a, there), a.faults]; } finally { await a.end(); }
};
// …and what goes between them is as late: what the wrapper says of the first call, and a person's keys on their way to it
const later = (ms, f) => new Promise((r) => { setTimeout(() => r(f()), ms); }), FIRST = (o) => create({ ...o, told: (f) => (f.type === 'call' && f.name === 'SessionStart' ? void later(300, () => o.told(f)) : o.told(f)) }), KEYS = (o) => { const s = create(o), { keys } = s; s.keys = (...x) => later(250, () => keys(...x)); return s; };
const inTurn = async (hub, ...scenes) => { const out = []; for (const n of scenes) out.push([n, await playScene(n, { root: path.join(ROOT, `slow-${n}`), pace: 0.1, terminal: wrapped({ hub }) })]); return out; };
/** no clock: the leg itself lets the key through, once it has looked */
const looked = async () => {
  let go; const way = new Promise((r) => { go = r; }), root = path.join(ROOT, 'late-key'); let shut = false; fs.mkdirSync(root);
  const a = await openBench({ root, scene: { model: () => [{ text: ['The first words. ', { hold: 'more' }, 'The late words.'] }] }, knobs: { pace: 0.1 }, terminal: wrapped({ hub: (o) => { const s = create(o), { keys } = s; s.keys = (...x) => (shut ? way.then(() => keys(...x)) : keys(...x)); return s; } }) });
  try { await a.ready(); await a.ask('go'); await a.rest(); shut = true; await a.type('behind it'); a.key('queue'); await a.pause(700); const before = a.has(/^Queued/), picture = amid(a, 'queued', 0); go(); await picture; return [before, a.has(/^Queued/), a.faults]; } finally { await a.end(); }
};
const READ = ['letters', 'letters-broken'], readLate = (hasty) => Promise.all(READ.map((n) => playScene(n, { root: path.join(ROOT, `read-${hasty ? 'hasty' : 'late'}-${n}`), pace: 0.1, faults: { readLate: 250 }, hasty, terminal: wrapped() })));
const [, both, slow, picture, readOnes, hastyOnes, ...late] = await Promise.all([playAll(names, { ok, root: ROOT, pace: 0.1, terminal: wrapped }), waited(), Promise.all(['mode-no', 'trust-again'].map(async (n) => [n, await playScene(n, { root: path.join(ROOT, `late-${n}`), ...LATE(1200), terminal: wrapped() })])),
  looked(), readLate(false), readLate(true), inTurn(KEYS, 'ctrl-c'), inTurn(KEYS, 'backslash-busy', 'between-now'), inTurn(FIRST, 'dont-ask')]);
for (const [n, why] of Object.entries(NOT)) console.log(`  · ${n} is played on the bench’s own terminal alone: ${why}`);
console.log('② a program that begins late, is heard late and gets its keys late, as on a loaded machine');
ok(JSON.stringify(both) === '[false,true,[]]', 'the wait of a scene that runs by the stand-in’s clock is over before the program stands; the one for a start is not', both);
for (const [n, p] of slow) ok(!p.faults.length && !p.differs.length, `${n}: as recorded`, [...p.faults, ...p.differs]);
ok(JSON.stringify(picture) === '[false,true,[]]', 'the time of a scene alone is over before the key has come; the picture of a running turn is taken when it has', picture);
readOnes.forEach((p, i) => ok(!p.faults.length && !p.differs.length, `${READ[i]}: as recorded, each piece of its reply read 0.25 s late`, [...p.faults, ...p.differs]));
hastyOnes.forEach((p, i) => ok(!p.faults.length && p.differs.length > 0, `RED (the time alone ends a wait): ${READ[i]} differs then`, [...p.faults, ...p.differs]));
for (const [n, p] of late.flat()) ok(!p.faults.length && !p.differs.length, `${n}: as recorded, ${n === 'dont-ask' ? 'its first call heard 0.3 s behind its answer' : 'each key 0.25 s on its way'}`, [...p.faults, ...p.differs]);
console.log(`  (all ${Date.now() - T0} ms)`);
report();
