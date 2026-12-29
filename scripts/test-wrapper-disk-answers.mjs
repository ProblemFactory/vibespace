#!/usr/bin/env node
// WHAT A CHAT WRITES TO THE DISK WHILE IT WRITES AN ANSWER (fast — the part twin of scripts/test-wrapper-disk.mjs, 主开发 r19419, lane bl-ci): the same file with
// WRAPPER_DISK_PART=answers measures each wrapper's answer in pieces, before and now, Claude's (whose pieces are kept nowhere) with its red, and
// Codex's side file. The main file keeps the rule, the file that is poured full, and a chat at rest and at work.
import './scratch.mjs';
process.env.WRAPPER_DISK_PART = 'answers';
await import('./test-wrapper-disk.mjs');
