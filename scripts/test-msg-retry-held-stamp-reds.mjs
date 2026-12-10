#!/usr/bin/env node
// test-msg-retry-held-stamp's COSTLY RED CONTROLS (heavy — slow for the fast tier): scripts/test-msg-retry-held-stamp.mjs with
// MSG_RETRY_HELD_REDS=1 — the whole file, and ⑬ the stamp door that ignores what its write came back with; ⑭ no spell (the bounded wait
// paid at every try — 10.1 s alone by itself), the landing that starts nothing, a line a try, a fixed step. Moved with their legs out of
// test-msg-retry-held-reds by the split of 主开发 r11063 / r11130 (lane bl-tests-a); their first home: B-7e49, 主开发 r9310 / r9355, lane bl-ci.
import './scratch.mjs';
process.env.MSG_RETRY_HELD_REDS = '1';
await import('./test-msg-retry-held-stamp.mjs');
