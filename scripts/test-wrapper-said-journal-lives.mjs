#!/usr/bin/env node
// test-wrapper-said-journal's LIVE RESTARTS (heavy — slow for the fast tier; row B-54e3, 主开发 r15257 (6) / r15307, lane hub-loop-stalls):
// scripts/test-wrapper-said-journal.mjs with WRAPPER_SAID_LIVES=1 — the whole file, and the seventeen restarts of a hub over a real ACP or
// Antigravity wrapper with its stand-in agent that sections ⑰ and ⑳ to ㉒ guard: the ask before the catch-up, the older wrappers at each of three
// moments, the release's hub over the new wrappers. The fast row keeps one restart, both wrappers' own lives and every in-process scene.
import './scratch.mjs';
process.env.WRAPPER_SAID_LIVES = '1';
await import('./test-wrapper-said-journal.mjs');
