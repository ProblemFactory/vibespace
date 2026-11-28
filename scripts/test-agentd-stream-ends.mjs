#!/usr/bin/env node
// test-agentd-stream-ends — B-27e8 (lane bl-loop-a; 主开发 r5680): THE STREAM MODULES' ENDS, DRIVEN ON THE MACHINE THAT RUNS THEM
// (desktop-sound, stream-screen, stream-window-source, stream-mac — through the spawn each takes as a parameter: the OS's own failed
// start, a held start with no pid, a live child). The legs are scripts/lib/stream-ends-legs.mjs (read its head); this file runs
// them in the fast tier WITH the nine reds — a copy of each module with its pid guard cut (scripts/mutant-copy.mjs), each judged
// with its witness. A hosted macOS and Windows machine runs the same legs without the copies: scripts/agentd-stream-ends-hosted.mjs
// (.github/workflows/agentd-stream-ends.yml, workflow_dispatch).
// Run: node scripts/test-agentd-stream-ends.mjs
import fs from 'node:fs';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { runStreamEnds, REPO } from './lib/stream-ends-legs.mjs';

const { ok, report } = checker();
const MUT = mutantCopies('stream-ends', REPO);
const root = scratch('stream-ends-world');
fs.mkdirSync(root, { recursive: true });
const done = await runStreamEnds({ ok, root, reds: { anchored, load: (rel, text, tag) => MUT.load(rel, text, tag) } });
ok(done.reds === true, 'the nine reds were run (the copies handed to the legs)');
for (const x of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 9, label: 'B-27e8 ' })) ok(x.pass, x.name + (x.pass ? '' : ' — ' + x.detail));
report();
