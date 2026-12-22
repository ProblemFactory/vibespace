#!/usr/bin/env node
// test-attach-rebuild's KEPT HEAD AND ITS SEAM (heavy — slow for the fast tier; row B-54e3, 主开发 r15458, lane hub-loop-stalls):
// scripts/test-attach-rebuild.mjs with ATTACH_REBUILD_HEADS=1 — the whole file, and the block its two marks name: what an ACP conversation keeps
// of its journal past the ring's bound (src/server/journal-head.js), that head's join with the ring across a restart, every road of its end.
// The fast row runs every other scene. test-ci-gate §2f counts that the two rows leave no check of the file out.
import './scratch.mjs';
process.env.ATTACH_REBUILD_HEADS = '1';
await import('./test-attach-rebuild.mjs');
