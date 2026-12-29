#!/usr/bin/env node
// THE ORDER OF A WRAPPER'S FILE (fast — the part twin of scripts/test-wrapper-ends.mjs, 主开发 r19419, lane bl-ci): the same file with WRAPPER_ENDS_PART=order runs
// its ③ ⑤ and ⑥ alone, each with its red: a line behind a piece stands behind it, Codex's file read anew is ordered by time, between turns the
// file is let go. The main file keeps ① ② and ④ (who ends in the middle, a hub that reads meanwhile, a line changed in its place).
import './scratch.mjs';
process.env.WRAPPER_ENDS_PART = 'order';
await import('./test-wrapper-ends.mjs');
