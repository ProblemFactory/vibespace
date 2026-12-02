'use strict';
// THE CHILD's BOUND (row B-079b K5's runners, part R1; lane bl-jobs; 主开发 r7313 S8). The one child seam (./runner.mjs) starts
// EVERY helm and kubectl call through this file: `node child-bound.cjs <timeout ms> <grace ms> <program> [argument …]`.
//   · It starts the program with an ARGUMENT ARRAY (no shell) on this process's own standard input, output and error, and holds
//     its handle. At the timeout it ends the program with SIGTERM through that handle; a program that ignores that first end is
//     ended hard (SIGKILL) after the grace, through the same handle. (The seam's spawnSync alone sends ONE signal and then waits
//     for an exit that never comes.)
//   · The terminal's own interrupt reaches the program directly (one foreground group); this bound outlives it to report it.
//   · Its report — { code, signal, timedOut, hard, error } — is ONE line of JSON on descriptor 3, never mixed with the program's
//     output (the program is given no descriptor 3).
const { spawn } = require('child_process');
const fs = require('fs');

const [t, g, program, ...args] = process.argv.slice(2);
const report = (o) => { try { fs.writeSync(3, JSON.stringify(o) + '\n'); } catch { /* no reader: the seam says «no report» */ } };
const timeoutMs = Number(t), graceMs = Number(g);
if (!(timeoutMs > 0) || !(graceMs > 0) || typeof program !== 'string' || !program) { report({ error: 'the bound takes <timeout ms> <grace ms> <program>' }); process.exit(2); }
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { /* the group's own signal reaches the program; the bound waits to report it */ });
let timedOut = false, hard = false, hardTimer = null;
const child = spawn(program, args, { stdio: ['inherit', 'inherit', 'inherit', 'ignore'], shell: false, windowsHide: true });
const timer = setTimeout(() => {
  timedOut = true; child.kill('SIGTERM');
  hardTimer = setTimeout(() => { hard = true; child.kill('SIGKILL'); }, graceMs);
}, timeoutMs);
child.on('error', (e) => { clearTimeout(timer); clearTimeout(hardTimer); report({ code: null, signal: null, timedOut: false, hard: false, error: String(e.code || e.message).slice(0, 80) }); process.exit(127); });
child.on('exit', (code, signal) => { clearTimeout(timer); clearTimeout(hardTimer); report({ code, signal, timedOut, hard }); process.exit(code === null ? 1 : code); });
