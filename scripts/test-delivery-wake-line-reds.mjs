#!/usr/bin/env node
// test-delivery-wake-line's RED COPIES (heavy — slow for the fast tier; 主开发 r11007, lane lg-store-writes — the payer of the row the
// resume stamp's tiny follow made slow): scripts/test-delivery-wake-line.mjs with DELIVERY_WAKE_LINE_REDS=1 — the whole file, and the
// fourteen red copies of sections ㉖ to ㉘ (the stamp law at the resume line: r10846, r10937, r10993, r11759) and the three of ⑫c and ⑫d (what
// changed while the posting mark was waited for: r15177, r15417), each a mutant copy of a product module run through its scene. The fast row keeps every green scene and every control that is not a mutant copy.
import './scratch.mjs';
process.env.DELIVERY_WAKE_LINE_REDS = '1';
await import('./test-delivery-wake-line.mjs');
