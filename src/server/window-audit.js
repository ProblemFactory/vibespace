'use strict';
// B-574d U1 (主开发 r6673): THE WINDOWS' AUDIT (data/window-audit.jsonl) — one line an agent's verb on a person's window (the window
// targets engine) and one a hand-over's step (the desktop hand-over engine), the SAME file — through ONE appender of the store writer
// (src/device-audit.js journal, B-48a4's form), never an append on the hub's loop:
//   - a line is QUEUED, in order, before its verb is answered (append is synchronous; the writer's own thread appends the queue, synced);
//   - the hub's ordinary stop writes what is queued (the writer's exit flush asks the journal's produce);
//   - WHAT A HARD KILL CAN LOSE: the lines queued since the last landed append — the writer's pace for the file (at least 0.5 s, the store
//     pace's floor) — and at most QUEUE_MAX (4 MB) of lines while the storage does not answer (then the oldest unwritten go, said once).
//     The release appended each line on the loop before the verb answered (appendFileSync, unsynced): a process kill lost none it had
//     appended; a power loss could lose them all;
//   - a failed append keeps its lines for the writer's retry and is said (the writer's own law); it never fails a verb.
//   - (主开发 r6754 (2)) ONE APPEND CARRIES THE WHOLE BACKLOG: no ring, so no batch bound (bound Infinity: the journal's batch is
//     every queued line) — after a stuck storage comes back, the retry is a single append of up to QUEUE_MAX (4 MB).
//   - A LINE CAN BE WRITTEN TWICE: if the writer's thread dies after a batch LANDED and before its reply reached the hub (the store
//     writer's thread-loss road), the journal keeps those lines and the retry appends them again. The lines carry no id, so a
//     reader cannot tell the copy from the first (the device and exit audits share this edge). SAID, not cured here: no line
//     is lost and no verb fails.
// NO RING (bound Infinity): the release keeps the file whole, so retention does not change here. Mode as the release's (none named).
const path = require('path');
const { journal } = require('../device-audit.js');

const AUDIT_FILE = 'window-audit.jsonl';

/** The one appender of `<dataDir>/window-audit.jsonl` → { append(text), whenWritten(), pending(), lost(), file } (one a file: both
 *  engines get the same). `writer` (a suite's own store writer) defaults to the hub's. */
function windowAudit({ dataDir, writer = null, log = () => { } } = {}) {
  if (!dataDir) return null;
  const file = path.join(dataDir, AUDIT_FILE);
  const W = () => writer || require('../store-writer.js').storeWriter();
  /** the hand-off to the store writer, under its timed-sync row's literal name (test-architecture §72) */
  function askWindowAudit(o) { return W().dirty(file, { name: 'window-audit.write', ...o }); }
  return journal({ file, bound: Infinity, mode: null, ask: askWindowAudit, durable: () => W().durable(file), log });
}

module.exports = { windowAudit, AUDIT_FILE };
