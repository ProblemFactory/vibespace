#!/usr/bin/env node
// test-hub-boot's COSTLY RED CONTROLS (heavy — slow for the fast tier; B-7e49, 主开发 r9218, lane bl-ci): scripts/test-hub-boot.mjs
// with HUB_BOOT_REDS=1 — the whole file, and the red controls whose RUNS cost seconds: ⑧ the stand-in browser WITHOUT the root's
// HOME (a real child); ⑫'s seven, each a real child in its own fresh root (no copy at the end, no worktree removal at exit, the
// exit-code form, the exit listeners not wrapped, no wrap and no end after the emit, the exit event alone) and a clean at start;
// r9166 (B)'s red (the release's form, reread: false — a graced end's wait). SINCE r10097 (主开发, B-1279 U0) it also carries the
// fast row's costliest GREEN legs: ⑧'s exit and thrown roads and ⑨'s signal road — read HERE ALONE; the fast row reads every other
// law's green leg.
import './scratch.mjs';
process.env.HUB_BOOT_REDS = '1';
await import('./test-hub-boot.mjs');
