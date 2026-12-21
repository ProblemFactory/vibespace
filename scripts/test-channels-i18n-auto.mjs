#!/usr/bin/env node
// THE i18n CENSUS's AUTO PART (主开发 r14616, lane bl-tests-a, 2026-12-21): test-channels-i18n read 656.9 s alone at fd380547c (an
// eleven-minute row, the long pole of whatever shard holds it), so its three pass families run as three heavy rows. This part: ⑤ THE FETCH BY ITSELF's
// PICTURES — the driver's auto pass (zh + en × desktop + phone, dark): the account card paused and why, its kept line, a room's kept
// pictures, the tiles' finds, a too-large file before and after a person's open, the size's row — every scene witnessed.
// The suite's ONE table (I18N_SECTIONS in test-channels-i18n.mjs) names each section's part; this file sets its part IN ITS OWN PROCESS
// before it loads the sections (no row, kit or machine hands a variable in), and the suite run by itself runs the census part. Each run
// asserts that the three parts are disjoint and cover the table, and that no leg ran outside a section. Its legs, the counter and the
// exit code are the suite's (the suite ends with process.exit). Run: node scripts/test-channels-i18n-auto.mjs (SKIPs without chrome).
import './scratch.mjs';
globalThis.__VS_CHANNELS_I18N_PART = 'auto';
await import('./test-channels-i18n.mjs');
