#!/usr/bin/env node
// test-agent-tools-landing's RED COPIES (heavy — slow for the fast tier; 主开发 r11208's follow under r11007's rule, lane lg-store-writes):
// scripts/test-agent-tools-landing.mjs with AGENT_TOOLS_LANDING_REDS=1 — the whole file and its red copies (① no wait, S2 the bound on
// the whole, S1 no join, S7 the heal without its wait, S5 no sweep, ② the write in place, ③ the exact mode, ④ the failure unsaid, ⑤ a
// planted synchronous write, ⑥ (a)–(e) 307aa967b's acts on the opt-out mark), each a mutant copy of src/server/agent-tool-generators.js
// run through its scene. The fast row keeps every green scene and every control that is not a mutant copy.
import './scratch.mjs';
process.env.AGENT_TOOLS_LANDING_REDS = '1';
await import('./test-agent-tools-landing.mjs');
