#!/usr/bin/env node
// THE AUTO-RESUME RECORD's STALL SCENES WITH THEIR RED CONTROLS (heavy — slow for the fast tier; 主开发 r8228, lane bl-windows):
// scripts/test-auto-resume-record.mjs with VS_AR_RECORD_STALLS=1 — every leg of it, and the red-control RUNS of its real-writer stall
// scenes moved here by the tier rule: M's three copies (F1's two guards removed; laneHeld's question removed; the tick's refusal never
// ended), M4's (the in-flight job not marked held), O's («written» alone read as landed) and TC's (the lane's mark asked before the tick's
// bound); and the follow's (主开发 r11891 / r11894): F1's four (the kill the product's way — the list never read), F2's (today's free), T2's five
// (each check of the yes removed alone), T3's (the bulk's stop on its yes removed) and T4's (the hold left on the charge); and B-ae8c's
// (r12002): J2's (the head line's words whatever twin is handed) and J4's (the raw id where the journal word stands). The fast row
// test-auto-resume-record keeps every law's own leg and every other red.
import './scratch.mjs';
process.env.VS_AR_RECORD_STALLS = '1';
await import('./test-auto-resume-record.mjs');
