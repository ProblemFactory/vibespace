#!/usr/bin/env node
// THE FIRST HOLD's LONG ROW (heavy — 主开发 r9740 (2)): scripts/test-chat-first-hold.mjs with VS_FIRST_HOLD_LONG=1 — its long holds (the fix
// and its law, the late row in a gap, the controls (1') and (2), the font and scale reads, the search scenes, the carry, the card replaced
// above) and §4i's landing orders. The file run alone is the SHORT row (every short hold of §4h). Every leg is in exactly one row.
import './scratch.mjs';
process.env.VS_FIRST_HOLD_LONG = '1';
await import('./test-chat-first-hold.mjs');
