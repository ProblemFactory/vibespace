#!/usr/bin/env node
// test-store-writer-laws' COSTLY RED CONTROLS (heavy — slow for the fast tier; 主开发 r10348's writer follow, lane lg-store-writes — the
// payer of the row the follow made slow): scripts/test-store-writer-laws.mjs with STORE_WRITER_LAWS_REDS=1 — the whole file, and ⑩'s red
// controls whose RUNS start a real writer thread and wait on it: FEATURE ONE's mkdir-alone copy, FEATURE TWO's three (a removal that
// ignores its stores, the removal before the exit's flush, every job given the field) and the follow's three (the removal dropped with
// its thread, an unknown name counted as landed, a fresh third of the grace for each). The fast row keeps every law's green leg and the
// controls that start no thread.
import './scratch.mjs';
process.env.STORE_WRITER_LAWS_REDS = '1';
await import('./test-store-writer-laws.mjs');
