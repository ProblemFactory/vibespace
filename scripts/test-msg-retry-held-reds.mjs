#!/usr/bin/env node
// test-msg-retry-held's COSTLY RED CONTROLS (heavy — slow for the fast tier; B-7e49, 主开发 r9310 / r9355, lane bl-ci):
// scripts/test-msg-retry-held.mjs with MSG_RETRY_HELD_REDS=1 — the whole file, and the red controls whose RUNS cost seconds: ⑨a the
// release's write on the loop (a placed stall held); ⑨b the failure not said. The fast row keeps every law's green leg. ⑬'s and ⑭'s
// moved with their legs (the split of 主开发 r11063 / r11130, lane bl-tests-a) to test-msg-retry-held-stamp-reds.
import './scratch.mjs';
process.env.MSG_RETRY_HELD_REDS = '1';
await import('./test-msg-retry-held.mjs');
