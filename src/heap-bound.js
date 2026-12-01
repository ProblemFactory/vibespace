'use strict';
// INCIDENT H1 (lane bl-jobs; 主开发 r6929 / r6931 — the owner's word «改»): THE HEAP BOUND FOLLOWS THE MACHINE. A hub on the runtime's
// fixed default (4 144 MB on a 128 GB machine) died of its heap sixteen times in nineteen minutes. PURE (a row of test-architecture's
// PURE set): the decisions only — the reads of the control group's limit, the one re-execution and the flag's clearing for the
// Workers live in src/node-runtime.js. A bound alone moves the cliff, it does not remove it (the tree's storm measurement: peak
// resident memory rises with the limit while the live heap stays equal), and a pod's limit is shared with every conversation —
// so the bound is a share with a ceiling, never the whole limit. THE BOUND IS MARGIN, NOT A CURE: the cure is the load line and
// the units after it. THE OFF ROAD (an operator's own flag wins): start with NODE_OPTIONS=--max-old-space-size=0 (or
// `node --max-old-space-size=0 server.js`) — 0 is V8's «unset», so the runtime keeps its own bound and this boot leaves it.

/** A QUARTER of the memory the hub may use: the hub shares it with every conversation's CLI process, the page's processes and the
 *  page cache — three quarters stay theirs. */
const SHARE = 0.25;
/** 8 GB AT MOST (主开发 r6976, from the incident memo's reasons): on a pod, a hub past the POD's memory limit ends every conversation
 *  of that person (the pod's cgroup kills the whole group), where a hub at its OWN bound only restarts; and resident memory rises
 *  with the bound (the tree's storm measurement). The incident's need (3.1–3.6 GB at the day's peak) sits under it with margin. */
const CEILING_MB = 8192;
/** THE FLOOR is the runtime's own limit this process started with (v8's heap_size_limit): never lower than what the runtime gives
 *  today, so a small pod changes nothing. It is an input, not a constant: each runtime decides its own default. */
const HEAP_FLAG_RE = /(?:^|\s)--max[-_](?:old[-_]space[-_]size(?:[-_]percentage)?|heap[-_]size)(?:=|\s|$)/;   // the runtime's own spellings: the old space (either separator), its percentage form, the engine's whole-heap size

/** an operator's own heap flag: in the process's arguments or in NODE_OPTIONS — either spelling */
function operatorFlag({ execArgv = [], nodeOptions = '' } = {}) {
  return (execArgv || []).some((a) => HEAP_FLAG_RE.test(' ' + String(a))) || HEAP_FLAG_RE.test(' ' + String(nodeOptions || ''));
}
/** THE JOBS' RULE, ONE RULE (主开发 r6948 (4); src/jobs.js _instanceLimit and _refreshLimit read through these two): the hub's own
 *  cgroup and every ancestor up to the root, from /proc/self/cgroup's text (cgroup v2's «0::» line; none → the root) → [[cgroup,
 *  its folder under /sys/fs/cgroup]] */
function cgroupDirsOf(procText) {
  const rel = (String(procText == null ? '' : procText).split('\n').find((l) => l.startsWith('0::')) || '0::/').slice(3) || '/';
  const dirs = [];
  for (let p = rel; ; p = p.lastIndexOf('/') > 0 ? p.slice(0, p.lastIndexOf('/')) : '/') {
    dirs.push([p, p === '/' || p === '.' ? '/sys/fs/cgroup' : '/sys/fs/cgroup' + (p.startsWith('/') ? '' : '/') + p]);
    if (p === '/' || p === '.') break;
  }
  return dirs;
}
/** …and the tightest numeric memory.max among [[cgroup, text]] in MB («max» and an unread file are no limit) → { mb, cg } */
function tightestLimitOf(rows = []) {
  let mb = null, cg = null;
  for (const [c, text] of rows || []) {
    const v = String(text == null ? '' : text).trim();
    if (/^\d+$/.test(v)) { const m = Math.floor(Number(v) / 1048576); if (mb === null || m < mb) { mb = m; cg = c; } }
  }
  return { mb, cg };
}
/** THE BOUND → { mb, floorMb, source, flag, line }. `limitBytes` the control group's limit (null: every file read says «max»);
 *  `limitRead` false when NO control group memory file could be read at any level (cgroup v1, a hybrid layout, no memory
 *  controller): then nothing is guessed — the runtime's own bound (主开发 r7030 (a), V2). `totalBytes` the machine's; a limit above
 *  it (an overcommitted pod) counts as the machine's. `runtimeMb` the runtime's own limit (the floor). A bound equal to the floor
 *  gives NO flag: nothing to re-execute for. */
function heapBoundOf({ limitBytes = null, limitRead = true, totalBytes = 0, runtimeMb = 0, execArgv = [], nodeOptions = '' } = {}) {
  const floor = Math.max(0, Math.round(Number(runtimeMb) || 0));
  if (operatorFlag({ execArgv, nodeOptions })) return { mb: null, floorMb: floor, source: 'operator', flag: null, line: '[runtime] heap bound: the operator\'s own flag, left as it stands' };
  if (!limitRead) return { mb: floor, floorMb: floor, source: 'unread', flag: null, line: `[runtime] heap bound ${floor} MB — the runtime's own: no control group's memory file could be read (cgroup v1, a hybrid layout or no memory controller), so no share is guessed` };
  const total = Math.max(0, Number(totalBytes) || 0);
  const hasLimit = limitBytes !== null && limitBytes !== undefined && Number.isFinite(Number(limitBytes)) && Number(limitBytes) >= 0;
  const byLimit = hasLimit && !(total > 0 && total < Number(limitBytes));   // a limit above the machine's memory is the machine's
  const mem = byLimit ? Number(limitBytes) : total, memMb = Math.floor(mem / 1048576);
  const share = Math.floor(memMb * SHARE), mb = Math.max(floor, Math.min(CEILING_MB, share));
  const whose = byLimit ? `the control group's ${memMb} MB` : hasLimit ? `the machine's ${memMb} MB (below the control group's ${Math.floor(Number(limitBytes) / 1048576)} MB)` : `the machine's ${memMb} MB`;
  if (mb <= floor) return { mb: floor, floorMb: floor, source: 'runtime', flag: null, line: `[runtime] heap bound ${floor} MB — the runtime's own (a quarter of ${whose} is not more)` };
  return { mb, floorMb: floor, source: byLimit ? 'control group' : 'machine', flag: `--max-old-space-size=${mb}`, line: `[runtime] heap bound ${mb} MB — ${share > CEILING_MB ? `the ceiling (a quarter of ${whose} is more)` : `a quarter of ${whose}`}` };
}

module.exports = { SHARE, CEILING_MB, HEAP_FLAG_RE, operatorFlag, cgroupDirsOf, tightestLimitOf, heapBoundOf };
