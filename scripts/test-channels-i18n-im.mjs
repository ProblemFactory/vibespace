#!/usr/bin/env node
// THE i18n CENSUS's IM PART (主开发 r14616, lane bl-tests-a, 2026-12-21): test-channels-i18n read 656.9 s alone at fd380547c (an
// eleven-minute row, the long pole of whatever shard holds it), so its three pass families run as three heavy rows. This part: ④ THE LOOK — the rect
// census's own planted controls first (before chrome), then the driver's IM pass (zh / ja / en × desktop at 200 / 260 / 340 / 500 px +
// phone × dark + en light, the runner's face) and the rect census over every shot.
// The suite's ONE table (I18N_SECTIONS in test-channels-i18n.mjs) names each section's part; this file sets its part IN ITS OWN PROCESS
// before it loads the sections (no row, kit or machine hands a variable in), and the suite run by itself runs the census part. Each run
// asserts that the three parts are disjoint and cover the table, and that no leg ran outside a section. Its legs, the counter and the
// exit code are the suite's (the suite ends with process.exit). Run: node scripts/test-channels-i18n-im.mjs (SKIPs without chrome).
import './scratch.mjs';
globalThis.__VS_CHANNELS_I18N_PART = 'im';
await import('./test-channels-i18n.mjs');
