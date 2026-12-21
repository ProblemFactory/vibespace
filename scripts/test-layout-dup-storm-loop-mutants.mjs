#!/usr/bin/env node
// THE LOOP's MUTANTS PART (主开发 r14676 (2), lane bl-tests-a, 2026-12-21): test-layout-dup-storm-loop read 803 s alone at f2f19259d
// after its real cut — the rest is the product's own 1 s gate after a relayed record's apply, which no fact shortens — so its §6
// MUTANTS (B's rearm restored, B's kept rows removed, E's door removed and the rounds' own mutants: each fix removed turns its own legs
// RED) run as a heavy row of their own. The suite's ONE table (LOOP_SECTIONS in test-layout-dup-storm-loop.mjs) names each section's
// part; this file sets its part IN ITS OWN PROCESS before it loads the sections (no row, kit or machine hands a variable in), and the
// suite run by itself runs the main part. Each run asserts that the two parts are disjoint and cover the table, that this process runs
// its own row's part, and that no leg ran outside a section. A MUTANT's VERDICT LEANS ON ITS LEG BEING GREEN ON THE REAL CODE, which
// the MAIN row shows (主开发 r14692): the two rows are read together — a red here with the main row red too says nothing of a mutant. Its legs, the counter and the exit code are the suite's (the suite ends
// with process.exit). Run: node scripts/test-layout-dup-storm-loop-mutants.mjs
import './scratch.mjs';
globalThis.__VS_LDS_LOOP_PART = 'mutants';
await import('./test-layout-dup-storm-loop.mjs');
