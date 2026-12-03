#!/usr/bin/env node
// THE FORM's HEAVY TWIN (B-5ab4 unit 2's form follow, lane bl-vault, 主开发 r8529 / r8539): scripts/test-attachments-auto.mjs with
// ATTACHMENTS_AUTO_FORM=1 — all its legs, and its section «⑥ THE FORM» (the real readers, the pace's idle time and turn, the floor
// before the pace, the card's push riding the pass, the keep pass on the real pager), which ALONE took 12.7 s of the suite's 21.8 s.
import './scratch.mjs';
process.env.ATTACHMENTS_AUTO_FORM = '1';
await import('./test-attachments-auto.mjs');
