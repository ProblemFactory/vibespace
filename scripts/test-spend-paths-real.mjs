#!/usr/bin/env node
// THE SPEND CEILING's REAL LEGS (heavy — slow for the fast tier; B-7e49's form, 主开发 r9911 (2), lane bl-accounts): scripts/test-spend-paths.mjs
// with VS_SPEND_PATHS_REAL=1 — every leg of it, and the legs that start a process of the suite's own (§3h (a)–(d), (f)–(h), (r): a stand-in
// keeper of data/spend-budget.lock, a hub-like process that keeps the ledger and exits), the RED of §3h (p) (its poll runs to its bound),
// §4 and §4b (every fire of the real auto-resume waits a fixed real sleep, then the fire's own state) and §10c (2) and (3) (the real
// channels engine stopped and started again — its boot — and driven over the real store writer's thread). The fast row keeps every
// pure decision leg.
import './scratch.mjs';
process.env.VS_SPEND_PATHS_REAL = '1';
await import('./test-spend-paths.mjs');
