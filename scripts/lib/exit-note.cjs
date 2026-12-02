'use strict';
// THE EXIT NOTE (lane nl-mounts — 主开发 r7088 kept it, r7420 (4) / r7426 ruled it; tests only). A suite that ends by its BOUND
// after its legs passed — its main thread in the exit's own wait for a worker thread (a worker blocked in a syscall: a FIFO's
// open, a read off a storage that does not answer) — answers no hang report (no JS runs there), and the ✗ line had «no hang
// report» and a /proc line only. This note says what the process did before the bound held it.
//   · LOADED by the runner's ARMED ARGUMENT LIST only (scripts/hang-report.mjs hangReportArgv: `--require=<the runner's copy of
//     this file in its own fail-log folder>`) — never the environment's options: no child a suite starts with its own argument
//     list (a hub it boots, a CLI) carries it.
//   · ACTS ONLY IN THE PROCESS THE RUNNER STARTED, in its main thread: the runner's pid is in this file's OWN NAME
//     (`.exit-note.<runner pid>.cjs`) and in the note's (`….exit-note.<runner pid>.json`); a process whose parent is not that
//     pid — a fork that inherited the exec arguments — writes nothing, and neither does a worker thread.
//   · WRITES at the suite's own 'exit', synchronously, beside the hang report the runner armed (the --report-directory and the
//     --report-filename in this process's exec arguments): { at, code, held: handles by kind (process.getActiveResourcesInfo),
//     threads: [{ comm, state }] (/proc/self/task) } — nothing of the environment, the arguments or the working folder.
//   · The runner removes the note at every end that was not its bound (ci.mjs runSuiteAsync's finish) and reads it at the bound
//     when no report came (hang-report.mjs readHangReport); an earlier try's note of the same name is removed when this one loads.
const fs = require('fs');
const path = require('path');
(function arm() {
  const own = /\.exit-note\.(\d+)\.cjs$/.exec(__filename);
  if (!own || process.ppid !== Number(own[1])) return;   // not the process the runner started (a fork that inherited the flags)
  let main = true;
  try { main = require('worker_threads').isMainThread; } catch { main = true; }
  if (!main) return;
  let dir = null, name = null;
  for (const a of process.execArgv) {
    if (a.startsWith('--report-directory=')) dir = a.slice('--report-directory='.length);
    else if (a.startsWith('--report-filename=')) name = a.slice('--report-filename='.length);
  }
  if (!dir || !name || !name.endsWith('.hang.json')) return;
  const note = path.join(dir, name.slice(0, -'.hang.json'.length) + '.exit-note.' + own[1] + '.json');
  try { fs.rmSync(note, { force: true }); } catch { /* none */ }
  process.once('exit', (code) => {
    try {
      const held = {};
      const infos = typeof process.getActiveResourcesInfo === 'function' ? process.getActiveResourcesInfo() : [];
      for (const k of infos) held[k] = (held[k] || 0) + 1;
      const threads = [];
      try {
        for (const t of fs.readdirSync('/proc/self/task')) {
          const comm = fs.readFileSync('/proc/self/task/' + t + '/comm', 'utf8').trim();
          const st = fs.readFileSync('/proc/self/task/' + t + '/stat', 'utf8'), close = st.lastIndexOf(')');
          threads.push({ comm, state: st.slice(close + 2, close + 3), ...(t === String(process.pid) ? { main: true } : {}) });
        }
      } catch { /* no /proc here: the handles alone */ }
      fs.writeFileSync(note, JSON.stringify({ at: Date.now(), code, held, threads }));
    } catch { /* a note that cannot be written: the ✗ line says «no hang report» as before */ }
  });
})();
