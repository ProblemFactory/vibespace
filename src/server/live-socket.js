'use strict';
/**
 * ROW B-e351 (主开发 r10134, lane bl-scratch — a hotfix): EVERY LIVE SOCKET THE HUB's PROCESS ACCEPTS OR DIALS HOLDS ITS ERROR FROM ITS
 * CREATION. The page's socket held none (src/ws-handler.js's connection handler: pong, message, close): the socket library closes a
 * socket on a receiver fault — a message over its bound, a frame that breaks the protocol, text that is not valid UTF-8 — AND emits an
 * error on it; with nobody listening the runtime throws it, and server.js's handler for an uncaught throw ends the hub (every person's
 * sessions; the vault locked at the restart). One oversized paste, one frame damaged by a proxy, was enough.
 *
 * `holdSocket(ws, what)` — the accept's (or the dial's) FIRST listener: a fault ends THAT socket and is logged ONCE with its code — never
 * the hub, and never twice: a site whose own listener already says the fault (`saysItself`) is spoken for by it, and this one speaks only
 * where no other listener stands yet (a refusal sent before the site's own listener was added). The socket library sets a socket CLOSING
 * before every error it emits (its receiver's fault, its own close, an aborted handshake: ws 8.20.0) — its close frame is on its way and
 * left to it; an emitter of another kind (a raw socket, a stand-in) still connecting or open is ended here.
 * `holdRawSocket(socket, what)` (主开发 r10190, MUST one) — a RAW upgrade socket handed to a library that does not hold it at once: the
 * embedded browser's proxy (unblocker 2.3.1, lib/websockets.js) adds its client socket's listener only once the upstream answered its
 * upgrade, and the runtime took its own away at the upgrade; held here before the hand-off (harmless where the library adds its own).
 * THE JOURNAL's BOUND (r10190 (b)): beside once a socket, one KIND of socket says at most SAY_PER_MIN faults a minute; the rest are counted
 * and said as a count (at the minute's end, or with the kind's next said fault). The payload bound's default is NOT changed here (the
 * owner's). scripts/test-live-socket-census.mjs: every accept, dial and raw hand-off is judged, and the legs run.
 */
const SAY_PER_MIN = 6, MINUTE_MS = 60000;
// r10237 (3): the kinds are a CLOSED list (the map never grows with a name made at run time); any other is «another socket»
const KINDS = Object.freeze(['a page\'s socket', 'a device\'s dial-in', 'a desktop stream', 'a browser live view', 'the embedded browser\'s proxy']);
const kinds = new Map();   // kind → { start, said, held, timer } — at most KINDS.length + 1 entries

/** one fault of `kind` counted in its kind's minute → what goes behind its line ('' or the count the minute before left unsaid); null:
 *  past the bound, counted and said as a count at the minute's end */
function admitted(kind0, log, now) {
  const kind = KINDS.includes(kind0) ? kind0 : 'another socket';
  const t = now();
  let k = kinds.get(kind), before = '';
  if (!k || t - k.start >= MINUTE_MS) {
    before = k && k.held ? ` — and ${k.held} more of this kind in the minute before, unsaid` : '';
    if (k && k.timer) clearTimeout(k.timer);
    k = { start: t, said: 0, held: 0, timer: null };
    kinds.set(kind, k);
  }
  if (k.said < SAY_PER_MIN) { k.said++; return before; }
  k.held++;
  if (!k.timer) {
    const k0 = k;
    k0.timer = setTimeout(() => { if (kinds.get(kind) === k0 && k0.held) { try { log.warn(`[live-socket] ${kind}: ${k0.held} more faults of this kind in the last minute, unsaid (at most ${SAY_PER_MIN} a minute are said)`); } catch { } k0.held = 0; } k0.timer = null; }, Math.max(0, MINUTE_MS - (t - k0.start)));
    if (typeof k0.timer.unref === 'function') k0.timer.unref();
  }
  return null;
}

/** say one fault of `kind`, within the kind's bound (its line handed whole to the journal here, so the census of the journal's names
 *  reads every line its callers form: B-ae8c) */
function sayBounded(kind0, line, { log = console, now = Date.now } = {}) {
  const behind = admitted(kind0, log, now);
  if (behind === null) return false;
  line += behind;
  try { log.warn(line); } catch { }
  return true;
}

function holdSocket(ws, what, { saysItself = false, log = console, kind = String(what).replace(/\s*\(.*\)$/, ''), now = Date.now } = {}) {
  if (!ws || typeof ws.on !== 'function') return ws;
  let said = false;
  ws.on('error', (e) => {
    const others = typeof ws.listenerCount === 'function' ? ws.listenerCount('error') - 1 : 0;
    if (!said && !(saysItself && others > 0)) {
      said = true;
      sayBounded(kind, `[live-socket] ${what}: ${(e && (e.code || e.name)) || 'error'} — this socket ended; the hub goes on`, { log, now });
    }
    try { if (typeof ws.readyState === 'number' ? ws.readyState < 2 : true) { if (typeof ws.terminate === 'function') ws.terminate(); else if (typeof ws.destroy === 'function') ws.destroy(); } } catch { }
  });
  return ws;
}

/** a raw upgrade socket held before its hand-off: its fault ends it, said once (within its kind's bound) */
function holdRawSocket(socket, what, { log = console, kind = String(what).replace(/\s*\(.*\)$/, ''), now = Date.now } = {}) {
  if (!socket || typeof socket.on !== 'function') return socket;
  let said = false;
  socket.on('error', (e) => {
    if (!said) { said = true; sayBounded(kind, `[live-socket] ${what}: ${(e && (e.code || e.name)) || 'error'} — this socket ended; the hub goes on`, { log, now }); }
    try { socket.destroy(); } catch { }
  });
  return socket;
}

module.exports = { holdSocket, holdRawSocket, sayBounded, SAY_PER_MIN, KINDS };
