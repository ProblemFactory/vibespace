#!/usr/bin/env node
// THE BILLING SLOT's LATER STAGES (fast — the part twin of scripts/test-billing-slot-differential.mjs, 主开发 r18795, lane bl-ci): the same file
// with BILLING_SLOT_PART=stages runs its readings, pool and routes stage alone, each row against THE ONE ANSWER over the transition record in
// the nine scenes, with their cures and reds, the live cost's price (r12929 (a)) and a device's report (B-574d) — then its copies' census. The
// main file keeps the spend stage, (A), (B) and the cost stage, and stops before these. Every line of the scenes stands in the one file.
import './scratch.mjs';
process.env.BILLING_SLOT_PART = 'stages';
await import('./test-billing-slot-differential.mjs');
