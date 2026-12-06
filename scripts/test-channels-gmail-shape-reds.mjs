#!/usr/bin/env node
// test-channels-gmail-shape's COSTLY RED CONTROLS (heavy — slow for the fast tier; B-7e49, 主开发 r9310 / r9355, lane bl-ci):
// scripts/test-channels-gmail-shape.mjs with CHANNELS_GMAIL_SHAPE_REDS=1 — the whole file, and the red controls whose RUNS cost
// seconds: B-8edd's fan-out copy and its defence-in-depth copies (the guard, Connect's end, both); ㉗ (1)'s and ㉗ (1b)'s engine
// copies, one line gone each, with their copy censuses. The fast row keeps every law's green leg (probe 6ed2549f9).
import './scratch.mjs';
process.env.CHANNELS_GMAIL_SHAPE_REDS = '1';
await import('./test-channels-gmail-shape.mjs');
