#!/usr/bin/env node
// WHY A CONVERSATION STOPPED, AND WHAT CONTINUES IT (fast — the part twin of scripts/test-auto-resume.mjs, 主开发 r18795, lane bl-ci): the same
// file with AUTO_RESUME_PART=stops runs its second part alone — the stop fact through the real engine, the bulk flip and the bulk resume, a
// workflow run the limit cut short, the model's cap, the store-read law, the continue's press word and the late restart — then its copies'
// census. The main file keeps the wait itself (the gate, the fire, the ends, the edge) and stops before these. Every line stands in the one file.
import './scratch.mjs';
process.env.AUTO_RESUME_PART = 'stops';
await import('./test-auto-resume.mjs');
