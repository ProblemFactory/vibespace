'use strict';
// A SUITE STOPPED FROM OUTSIDE SAYS SO ITSELF (主开发 r16425 unit two / r16435 (4), lane bl-jobs, 2026-12-23).
// The tier runner told a stop from a red by how the child DIED: by SIGTERM, SIGINT or SIGHUP that this runner did not send. A suite
// that arms a listener of its own on those signals (372 of the tree's suites: they end their hubs, then leave) does not die of the
// signal — it leaves with an exit code of its choosing, 1 as often as not — and read as a plain red: a red of a suite nobody judged.
// Its exit code cannot tell (about 160 leave with 1, the code of a counted red), so the suite's own process says it: ONE line on its stderr,
// at the moment it leaves INSIDE the delivery of one of the three signals (371 of the 372 leave there).
//
// Loaded by the same preload as the reader of outgoing connections (scripts/egress-sampler.cjs), a duty and a file of its own.
//   · IT ADDS NO LISTENER. Node hands a signal over as `process.emit(<name>, <name>, <number>)` (its own source: the signal's wrap is
//     `process.emit` bound to the name twice, the number comes last) — taken when a signal's listener is ADDED, so the wrapper stands
//     before the suite's first line. That one method is wrapped, and calls the method it wraps with what it was given. No listener of
//     the suite's ⇒ no delivery ⇒ the suite dies of the signal, as ever. A suite with listeners: the same ones, in the same order, and
//     the exit code they choose. A suite's own `process.emit('SIGTERM')` carries no number: no delivery.
//   · THE LINE CARRIES A WORD THE RUNNER GAVE THIS ONE START, in the variable NAME, as «<word>.<the runner's pid>». It is taken only by a process whose
//     PARENT is that runner, and it leaves the environment before the suite's first line runs: a child of the suite is never handed it.
//     The runner takes the line only from this child's stderr, with this start's word, beside an exit that is not nought.
//   · WHAT IT DOES NOT SAY, each reads as it did before: a suite that leaves LATER than the delivery (its handler hands the signal on to
//     a child and waits for it, or sets a flag); a stop of the whole GROUP while the suite sits in synchronous code — its children die
//     first, it counts their deaths as its reds and leaves before the queued signal is handed over; a full stderr (the line is lost);
//     a SIGKILL after the line (a crash is a fact about the code); a handler that leaves with 0 (green). And a signal the suite sent
//     ITSELF inside a scene, and left inside its delivery, reads as a stop — as a death by it always did.
const fs = require('fs');

const NAME = 'VIBESPACE_SUITE_STOP_WORD';   // scripts/ci.mjs SUITE_STOP_ENV (test-ci-gate-watchdog §13 holds the spellings equal)
const MARK = '[ci-stopped]';                // scripts/ci.mjs SUITE_STOP_MARK
const SIGNALS = ['SIGTERM', 'SIGINT', 'SIGHUP'];   // scripts/ci.mjs OUTSIDE_SIGNALS

/** Takes the word out of the environment and, when it is this process's own, wraps `process.emit`. → true when armed. */
function arm() {
  const given = String(process.env[NAME] || '');
  delete process.env[NAME];
  const m = /^([0-9a-f]{24})\.(\d+)$/.exec(given);
  if (!m || Number(m[2]) !== process.ppid) return false;
  const word = m[1], own = Object.prototype.hasOwnProperty.call(process, 'emit') ? process.emit : null;
  let by = '', said = false;
  const emit = function emit(name, ...args) {
    if (name === 'exit' && by && !said) { said = true; try { fs.writeSync(2, `\n${MARK} ${word} ${by}\n`); } catch { /* the line is lost: the exit reads as it did before */ } }
    const base = own || Object.getPrototypeOf(process).emit;
    if (by || !SIGNALS.includes(name) || typeof args[args.length - 1] !== 'number') return Reflect.apply(base, this, [name, ...args]);
    by = name;
    try { return Reflect.apply(base, this, [name, ...args]); } finally { by = ''; }
  };
  Object.defineProperty(process, 'emit', { value: emit, writable: true, configurable: true, enumerable: false });
  return true;
}
module.exports = { arm, NAME, MARK, SIGNALS };
