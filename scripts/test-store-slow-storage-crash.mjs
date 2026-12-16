#!/usr/bin/env node
// test-store-slow-storage's SECOND HALF (主开发 r13228 — the row split by the suite's own leg names, each half its own 1200 s budget;
// the whole ran 1202.9 s at 155c7c78c, row 3323): scripts/test-store-slow-storage.mjs with STORE_SLOW_LEGS=i,k,j,h,o,control —
// (i) the crash path and its control and red, (k) the keeper from the boot, (j) the restart over the conversations, (h) the busy minute
// at 1 200 ms a call, (o) the fake adapter's passes, and the base controls (the tree before the store writer). The first half (b, a, d,
// g, D) is the suite's own row. A box-only mount row, as its first half.
import './scratch.mjs';
if (!process.env.STORE_SLOW_LEGS) process.env.STORE_SLOW_LEGS = 'i,k,j,h,o,control';
await import('./test-store-slow-storage.mjs');
