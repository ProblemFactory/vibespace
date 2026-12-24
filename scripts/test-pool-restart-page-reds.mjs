#!/usr/bin/env node
// test-pool-restart-page's RED COPIES (heavy — slow for the fast tier; B-4b27, lane lg-store-writes, the form of 主开发 r11007): scripts/test-pool-restart-page.mjs with
// POOL_RESTART_REDS=1 — the whole file, and each red copy of the engine and of the members dialog's route loaded and run through its scene. The fast row keeps every green
// scene and the page's own red copy, which costs nothing.
import './scratch.mjs';
process.env.POOL_RESTART_REDS = '1';
await import('./test-pool-restart-page.mjs');
