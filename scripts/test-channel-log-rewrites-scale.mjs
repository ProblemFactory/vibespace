#!/usr/bin/env node
// test-channel-log-rewrites' ⑱ (k) AT r7787's OWN SCALE (heavy — slow for the fast tier; B-7e49, 主开发 r8916, lane bl-ci):
// scripts/test-channel-log-rewrites.mjs with CHANNEL_LOG_REWRITES_SCALE=1 — the whole file, its ⑱ (k) at 20 000 sets, every one the
// poll's, past a ceiling of 10 000 sets' weight (one more costs a constant number of let-go steps), and its RED (the cure's first form
// walks the use order past every set the poll holds: thousands of steps for one append, quadratic over the run). The fast row judges
// the same law and its red at 2 000 sets past a ceiling of 1 000.
import './scratch.mjs';
process.env.CHANNEL_LOG_REWRITES_SCALE = '1';
await import('./test-channel-log-rewrites.mjs');
