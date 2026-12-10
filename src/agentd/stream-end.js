'use strict';
// r10878 (2): THE HUB's END OF ONE RUN-STREAM — the one program it started, nothing that program started — and the exit every
// stream says at its close (src/agentd/agentd.js: the op `run-stream-end` and startStreamChild's close). Kept apart from the
// agent's body so its laws are read where they stand: scripts/test-run-stream-end.mjs reads the wiring through a REAL agent and
// each law's red through a copy of this file.

/** SIGTERM first; a program still there this long after is ended (SIGKILL). A read-only program (a zip, a cat) ends at once. */
const END_GRACE_MS = 2000;

/**
 * THE EXIT A STREAM SAYS when its child closes. A program ENDED BY A SIGNAL (the hub's end, the kernel's out-of-memory killer, a
 * person's kill) is NEVER a clean exit 0: node gives code null and the signal. The exit is then the shell's 128 + the signal's
 * number and its error names the signal (every hub reads an error as unfinished, so a cut archive is never saved as whole);
 * `signal` is added. → { code, error, signal }
 */
function exitOf(code, signal, signals = require('os').constants.signals) {
  if (code == null && signal) return { code: 128 + (Number(signals[signal]) || 0), error: `the program was ended by ${signal}`, signal };
  return { code: code == null ? 0 : code, error: undefined, signal: null };
}

/**
 * END THE STREAM OF ONE CHANNEL the hub started on this link, through the HANDLE the agent holds (`chans`: the agent's
 * streamChans, chan → { child, sink }), never a pid looked up: a reused pid is never signalled. From the end on, its output is
 * DRAINED here (the hub takes no more of it, and a paused pipe would hold the close back); SIGTERM, then SIGKILL past `graceMs`.
 * A channel with no stream here (never started on this link, or already ended — the map is one a link: at the link's loss every
 * stream goes to its log and the map is emptied) or one already ending is answered by name and ends nothing. → { ended, why }
 * THE LAW AS WIDE AS IT HOLDS: it ends THE ONE PROGRAM THE HUB STARTED — NOTHING THAT PROGRAM STARTED (the child shares the
 * agent's process group, so no group signal is possible). A shell's own children run on and hold the pipe: no close, no
 * stream-exit until they end by themselves. A caller that hands an end starts its worker AS the handle's process (the program's
 * own argv, or a shell whose last act is `exec`).
 */
function endStream(chans, chan, { graceMs = END_GRACE_MS } = {}) {
  const rec = chans && chans.get(chan);
  if (!rec || !rec.child) return { ended: false, why: 'no-stream' };
  if (rec.ending) return { ended: false, why: 'already-ending' };
  rec.ending = true;
  rec.sink = () => { };
  const { child } = rec;
  try { child.stdout.resume(); } catch { }
  try { child.kill('SIGTERM'); } catch { }
  const hard = setTimeout(() => { try { child.kill('SIGKILL'); } catch { } }, graceMs);
  if (hard.unref) hard.unref();
  child.once('close', () => clearTimeout(hard));
  return { ended: true, why: null };
}

module.exports = { END_GRACE_MS, exitOf, endStream };
