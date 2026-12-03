#!/usr/bin/env node
// THE TURN-WALL UNIT's LEGS (heavy — slow for the fast tier, 主开发 r8750, B-7e49's form): scripts/test-reading-truth.mjs with
// READING_TRUTH_TURN_WALL=1 — the TURN-WALL sections' legs beyond each law's own (L2, L1, L3: the reds, the rounds' musts, THE TABLE)
// run beside the file's other legs.
import './scratch.mjs';
process.env.READING_TRUTH_TURN_WALL = '1';
await import('./test-reading-truth.mjs');
