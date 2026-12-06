#!/usr/bin/env node
// test-msg-retry-held's COSTLY RED CONTROLS (heavy — slow for the fast tier; B-7e49, 主开发 r9310 / r9355, lane bl-ci):
// scripts/test-msg-retry-held.mjs with MSG_RETRY_HELD_REDS=1 — the whole file, and the red controls whose RUNS cost seconds: ⑨a the
// release's write on the loop (a placed stall held); ⑨b the failure not said; ⑬ the stamp door that ignores what its write came back
// with; ⑭ no spell (the bounded wait paid at every try — 10.1 s alone by itself), the landing that starts nothing, a line a try, a
// fixed step. The fast row keeps every law's green leg (measured by probe 6ed2549f9, alone on the first machine).
import './scratch.mjs';
process.env.MSG_RETRY_HELD_REDS = '1';
await import('./test-msg-retry-held.mjs');
