#!/usr/bin/env node
// THE FIVE-HOUR LAW's TABLE (heavy — slow for the fast tier, B-7e49's form): scripts/test-reading-truth.mjs with READING_TRUTH_FIVE_HOUR=1 —
// its FIVE-HOUR block (主开发 r8606 → r8710: the law through the real engine and the real statusline, the round's musts, the snap, the
// request rule's second form, THE GENERATOR over every small world, and their reds) runs beside the file's other legs.
import './scratch.mjs';
process.env.READING_TRUTH_FIVE_HOUR = '1';
await import('./test-reading-truth.mjs');
