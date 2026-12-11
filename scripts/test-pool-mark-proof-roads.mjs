#!/usr/bin/env node
// THE RESET MARK's RESTART CELL — ITS ROADS (fast — the part twin of scripts/test-pool-mark-proof.mjs, 主开发 r11343, lane hub-loop-stalls):
// the same file with POOL_MARK_PROOF_PART=roads runs ONLY its restart cell's roads block, then its copies' census — r11153 F5 (i) a try
// recorded and never sent is not held; F5 (ii) a sent try held on an open road is judged at its bound in true words (r11273 G7: the
// bound's own red); F7 a held try is judged the moment its road closes; r11273 G1 a live conversation's try is neither held nor judged
// by the bound, at the recovery, and r11311 (1) at the bound — each leg with its red on a patched copy of the real engine. The main file
// passes the block (said in place); the heavy twin test-pool-mark-proof-axis does not run it.
import './scratch.mjs';
process.env.POOL_MARK_PROOF_PART = 'roads';
await import('./test-pool-mark-proof.mjs');
