#!/usr/bin/env node
// test-global-search's COSTLY RED CONTROLS (heavy — slow for the fast tier; B-7e49, 主开发 r9218, lane bl-ci):
// scripts/test-global-search.mjs with GLOBAL_SEARCH_REDS=1 — the whole file, and §10's fourteen red controls, each a whole scene
// (a real groups engine, a clear, the index worker) over a patched copy: no judge at the write, no sweep, no group gate, no
// whole-message digest, a 4-unit substring floor, the record's own bytes only, the set not grown by the clear, a boot that reads the
// set on the loop, no wait for the whole set at a boot, the schema step that drops the index, every release user row as a peer
// card, no card-key branch, the live door that drops the card's group, every row of no group judged whole; and §6b's five (E7 step
// four unit A's follow, lane bl-chat-a, 主开发 r11151 T8: no move handed, the moves thrown with the cursor, the fallback left out, no
// ceiling, only the captured key out of «sent» — each a whole scene over its own index worker), and its three of the cards kept for the older
// pages (lane lg-vault-file, 主开发 r16333: sent again by their number, their row left in place, the mark not put back at a refusal). The
// fast row keeps every law's green leg.
import './scratch.mjs';
process.env.GLOBAL_SEARCH_REDS = '1';
await import('./test-global-search.mjs');
