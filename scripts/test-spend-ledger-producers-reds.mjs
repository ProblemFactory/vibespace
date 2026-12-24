#!/usr/bin/env node
// test-spend-ledger-producers' RED COPIES of section ⑨ (heavy — slow for the fast tier; B-574d, lane lg-store-writes, the form of 主开发 r11007): scripts/test-spend-ledger-producers.mjs
// with SPEND_LEDGER_PRODUCERS_REDS=1 — the whole file, and each mutant copy of the ladder, the jobs engine and the wake run through its scene of the first wake. The fast row
// keeps every green scene, and the red copies of ① to ⑧.
import './scratch.mjs';
process.env.SPEND_LEDGER_PRODUCERS_REDS = '1';
await import('./test-spend-ledger-producers.mjs');
