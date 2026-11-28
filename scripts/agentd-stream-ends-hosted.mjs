#!/usr/bin/env node
// THE STREAM MODULES' ENDS ON A HOSTED macOS / Windows MACHINE (row B-27e8, lane bl-loop-a; .github/workflows/agentd-stream-ends.yml,
// workflow_dispatch). The legs of scripts/test-agentd-stream-ends.mjs (scripts/lib/stream-ends-legs.mjs) run where a paired
// machine's agent runs, WITHOUT the reds' copies: a copy is made by scripts/mutant-copy.mjs, which takes scripts/scratch.mjs, whose
// re-home takes a POSIX home only (a Windows one is refused as it loads) — and a red is judged on a held stand-in that no OS
// touches (or a gone helper's), so the fast tier runs all eleven. NOT a test-*.mjs on purpose: every suite takes scratch.mjs first (§113); this is the
// workflow's entry, run by it alone. Its folder is the runner's own temp (removed at the end).
// Run: node scripts/agentd-stream-ends-hosted.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { runStreamEnds } from './lib/stream-ends-legs.mjs';

const { ok, report } = checker();
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stream-ends-hosted-'));
process.on('exit', () => { try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* the runner's own temp */ } });
await runStreamEnds({ ok, root, reds: null });
report();
