#!/usr/bin/env node
// test-browser-tabs' COSTLY RED CONTROLS (heavy — slow for the fast tier; B-7e49, 主开发 r9150, lane bl-ci — the payer of r9030's
// over): scripts/test-browser-tabs.mjs with BROWSER_TABS_REDS=1 — the whole file, and the red controls whose RUNS cost seconds: the
// keeper's three (② a copy without the agent verdict closes B's page; ②b a keeper that trusts `driving` read before the awaits; one
// that records the act only after its exec) and ③e's five bridge reds (M1, M2, r8117 (1), r8117 (3), the follow). The fast row keeps
// every law's green leg and the cheaper copy controls (measured: the 42 copies' loads cost 132 ms in all, probe 6cf072f2a).
import './scratch.mjs';
process.env.BROWSER_TABS_REDS = '1';
await import('./test-browser-tabs.mjs');
