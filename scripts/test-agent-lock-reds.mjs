#!/usr/bin/env node
// test-agent-lock's COSTLY RED CONTROL (heavy — slow for the fast tier; B-7e49, 主开发 r9310 / r9355, lane bl-ci):
// scripts/test-agent-lock.mjs with AGENT_LOCK_REDS=1 — the whole file, and the red control whose RUN costs seconds: the device
// block without its subshell, where a person's hook ending in `wait` waits for the agent and never returns (judged by its 4 s
// timeout). The fast row keeps its law's green leg (measured by probe 6ed2549f9, alone on the first machine).
import './scratch.mjs';
process.env.AGENT_LOCK_REDS = '1';
await import('./test-agent-lock.mjs');
