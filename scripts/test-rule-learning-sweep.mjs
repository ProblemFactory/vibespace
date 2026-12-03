#!/usr/bin/env node
// THE RULE DRAFTER's WIRE SWEEP (heavy — slow for the fast tier; B-7e49, 主开发 r8156, lane bl-ci): scripts/test-rule-learning.mjs with
// RULE_LEARNING_SWEEP=1 — every section AND ⑪b: every status 300–599, a reset, a non-JSON body, no choices, a half body, five 3xx
// redirects and a hang, on both tiers through the real engine's client (620 answers), each ONE request with the routing, and its
// seven REDs, moved here verbatim. The fast row test-rule-learning keeps ⑪: one answer of every kind and its four REDs.
import './scratch.mjs';
process.env.RULE_LEARNING_SWEEP = '1';
await import('./test-rule-learning.mjs');
