'use strict';
/**
 * A CHILD's STDIN HOLDS ITS ERROR (主开发 r10041 line 8, r12140) — the device agent (src/agentd/agentd.js) and its attach bridge
 * (src/agentd/attach-cli.js) hand bytes to a child's stdin; a child that ends (or closes its end) without reading them breaks the
 * pipe, and Node says so as an 'error' on that stream. Unheard, that error ended the WHOLE process — the agent and every link it
 * serves — since neither holds a handler for an uncaught error. NEVER A BLANKET SILENCE:
 *   - the pipe's own codes (the child ended or closed its end: EPIPE, ECONNRESET, EOF) say nothing — the child's own exit stays
 *     the call's reply;
 *   - ANY OTHER error on that stream is the tree's own fault until read: ONE line in the process's own log, by its CODE and the
 *     ROAD it came by (never the command, never a path, never the error's message), said again for the same road and code only
 *     after AGAIN_MS.
 * PURE given its log and its clock (the suite drives both).
 */
const PIPE_CODES = Object.freeze(['EPIPE', 'ECONNRESET', 'EOF']);
const AGAIN_MS = 10 * 60 * 1000;
const CODE_SHAPE = /^[A-Z][A-Z0-9_]{0,39}$/;   // a system or Node error code; anything else is said as «no code»

function createStdinHold({ log, now = Date.now, againMs = AGAIN_MS } = {}) {
  if (typeof log !== 'function') throw new Error('stdin-held: log is required');
  const said = new Map();   // `${road}\0${code}` → when it was said
  /** what an error on a child's stdin is: 'pipe' (said nothing), 'said' (one line), 'held' (said within the window) */
  const heard = (road, e) => {
    const code = e && typeof e.code === 'string' && CODE_SHAPE.test(e.code) ? e.code : 'no code';
    if (PIPE_CODES.includes(code)) return 'pipe';
    const k = `${road}\0${code}`, t = now(), last = said.get(k);
    if (last != null && t - last < againMs) return 'held';
    said.set(k, t);
    try { log(`a child's stdin failed on the ${road} road (${code}) — the child's own exit answers its call`); } catch { /* a log that throws says nothing more */ }
    return 'said';
  };
  /** the listener, attached BEFORE the first write or end; the child returned for a chain */
  const hold = (child, road) => { if (child && child.stdin) child.stdin.on('error', (e) => { heard(road, e); }); return child; };
  return { hold, heard };
}

module.exports = { createStdinHold, PIPE_CODES, AGAIN_MS };
