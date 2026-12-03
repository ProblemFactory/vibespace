#!/usr/bin/env node
// THE UNSCOPED-REFUSAL LAW's SCENES (heavy — slow for the fast tier, 主开发 r8572, B-7e49's form): scripts/test-fable-cap-pool-storm.mjs
// with FABLE_STORM_UNSCOPED=1 — its §2c (主开发 r8276 (2) / r8298 (C) / r8302 / r8321: twelve scenes over the real engine, each with its red copy)
// runs beside the file's other legs.
import './scratch.mjs';
process.env.FABLE_STORM_UNSCOPED = '1';
await import('./test-fable-cap-pool-storm.mjs');
