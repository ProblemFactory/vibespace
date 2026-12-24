#!/usr/bin/env node
// test-pool-restart-rest's RED COPIES (heavy — slow for the fast tier; B-4b27, lane lg-store-writes, the form of 主开发 r11007): scripts/test-pool-restart-rest.mjs with
// POOL_RESTART_REDS=1 — the whole file, and each red copy of the engine loaded and run through its scene.
import './scratch.mjs';
process.env.POOL_RESTART_REDS = '1';
await import('./test-pool-restart-rest.mjs');
