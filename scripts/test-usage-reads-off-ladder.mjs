#!/usr/bin/env node
// THE AUTOMATIC USAGE READ's LADDER, ITS WORLD-LEVEL PROOFS (heavy — slow for the fast tier; B-7e49, 主开发 r8156, lane bl-ci):
// scripts/test-usage-reads-off.mjs with USAGE_READS_OFF_LADDER=1 — its sections ⑥, ⑥b and ⑦ whole: each law's own leg with its red
// (the fast row runs those too) AND, moved here verbatim, the counts a law makes over time and scale (L1's hour of ticks, L1d's day
// (a) and (b), L2's fifty conversations at one wall) and the variants of a law that keeps its own fast leg (L5, L6, L10; ⑥b (f),
// (g); ⑦ (h), (i), (j), (m), (n)), each with its red. The fast row test-usage-reads-off keeps ①–⑤ and every law's own leg.
import './scratch.mjs';
process.env.USAGE_READS_OFF_LADDER = '1';
await import('./test-usage-reads-off.mjs');
