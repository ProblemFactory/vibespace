#!/usr/bin/env node
// THE RESET MARK's TABLE, ITS SECOND AXIS WHOLE (heavy — slow for the fast tier, 主开发 r8865 (7), B-7e49's form): scripts/test-pool-mark-proof.mjs
// with POOL_MARK_PROOF_AXIS=1 — every outcome × every next step (Dismiss, Undo, Try again, the mark pressed again, a restart, another
// conversation walls, the two chains) and the re-press chains (the same parts, fewer, more, another part) run beside the file's other legs.
import './scratch.mjs';
process.env.POOL_MARK_PROOF_AXIS = '1';
await import('./test-pool-mark-proof.mjs');
