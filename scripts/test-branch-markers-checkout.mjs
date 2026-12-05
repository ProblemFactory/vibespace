#!/usr/bin/env node
// test-branch-markers' THIS-CHECKOUT LEG (heavy — slow for the fast tier; B-7e49, 主开发 r8916, lane bl-ci): scripts/test-branch-markers.mjs
// with BRANCH_MARKERS_CHECKOUT=1 — the whole file, and its last leg: no commit of THIS checkout's bounded range (from the cut of the
// version the head stands on, read from HEAD's own history), nor its head, carries a conflict marker. Its seconds are the range's: on
// a train every commit since the release's cut. The fast row judges the pass and the bound on scratch repositories, each with its red.
import './scratch.mjs';
process.env.BRANCH_MARKERS_CHECKOUT = '1';
await import('./test-branch-markers.mjs');
