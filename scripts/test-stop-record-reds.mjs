#!/usr/bin/env node
// test-stop-record's COSTLY RED CONTROLS (heavy — slow for the fast tier; 主开发 r9007 (2) / r9236, lane bl-jobs — the split, in lane
// bl-ci's form of record 3257): scripts/test-stop-record.mjs with STOP_RECORD_REDS=1 — the whole file, and the red scenes whose RUNS
// cost a second or more each: §1's three (the stop without the record; recordNow without its start comparison; the record without the
// stop's keep-out) and §2's two (the count before r7534; the exit record without its reach). The fast row keeps every law's green leg
// and the reds that run side by side or compiled (§5, §6, §7) — measured ALONE by probe 9be78996e, run 9be78996e-20261206011808-both.
import './scratch.mjs';
process.env.STOP_RECORD_REDS = '1';
await import('./test-stop-record.mjs');
