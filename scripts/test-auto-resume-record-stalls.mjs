#!/usr/bin/env node
// THE AUTO-RESUME RECORD's STALL SCENES WITH THEIR RED CONTROLS (heavy — slow for the fast tier; 主开发 r8228, lane bl-windows):
// scripts/test-auto-resume-record.mjs with VS_AR_RECORD_STALLS=1 — every leg of it, and the red-control RUNS of its real-writer stall
// scenes moved here by the tier rule: M's three copies (F1's two guards removed; laneHeld's question removed; the tick's refusal never
// ended), M4's (the in-flight job not marked held), O's («written» alone read as landed) and TC's (the lane's mark asked before the tick's
// bound). The fast row test-auto-resume-record keeps every law's own leg and every other red.
import './scratch.mjs';
process.env.VS_AR_RECORD_STALLS = '1';
await import('./test-auto-resume-record.mjs');
