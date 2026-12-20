#!/usr/bin/env node
// THE BROWSER PIN's SOCKET-ROOT HALF (主开发 r14370 (2) / r14411 (6) (a), lane lg-vault-file, 2026-12-20): test-browser-pin read 25.6 s
// quiet, so its sections run in two processes, each a fast row of its own. This half: ⑦ (row B-ae3c) — a named profile on a long home
// with no runtime folder starts under the short socket folder; a refusal decided again; the decided folder made again; a browser keeps
// the root it started under; the panel's press says the refusal; an ephemeral start looks too; no wait that cannot be won (the look's
// bound, one check in flight a folder); on the hub an unanswered look never replaces the held root — with every red control of its own.
// The suite's ONE table (SECTIONS in test-browser-pin.mjs) names each section's half; this file sets its part IN ITS OWN PROCESS (no
// row, kit or machine hands a variable in) before it loads the sections, and the suite run by itself runs the rest. Each run asserts
// that the two halves are disjoint and cover the table, and that no leg ran outside a section. Its legs, the counter and the exit code
// are the suite's (the suite ends with process.exit).
// Run: node scripts/test-browser-pin-socket-root.mjs
import './scratch.mjs';
globalThis.__VS_BROWSER_PIN_PART = 'socket-root';
await import('./test-browser-pin.mjs');
