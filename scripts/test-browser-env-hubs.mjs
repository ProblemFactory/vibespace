#!/usr/bin/env node
// ROW B-4112's TWO HUB LIVES (heavy — some two hundred starts of the stand-in driver, slow for the fast tier): scripts/test-browser-env.mjs
// with BROWSER_ENV_HUB_LIVES=1 — its B-4112 ⑤ to ⑩ beside the file's other legs: one keeper starts a conversation's own browser and a named
// profile's and ends as a hub ends at an update, the next one adopts them over the same store; a browser that runs on is never started
// again, and the launch's stamp goes with the process it was written for. Each scene with its red keeper copy.
import './scratch.mjs';
process.env.BROWSER_ENV_HUB_LIVES = '1';
await import('./test-browser-env.mjs');
