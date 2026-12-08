'use strict';
/**
 * ROW B-e351 (主开发 r10134, lane bl-scratch — a hotfix): EVERY LIVE SOCKET THE HUB's PROCESS ACCEPTS OR DIALS HOLDS ITS ERROR FROM ITS
 * CREATION. The page's socket held none (src/ws-handler.js's connection handler: pong, message, close): the socket library closes a
 * socket on a receiver fault — a message over its bound, a frame that breaks the protocol, text that is not valid UTF-8 — AND emits an
 * error on it; with nobody listening the runtime throws it, and server.js's handler for an uncaught throw ends the hub (every person's
 * sessions; the vault locked at the restart). One oversized paste, one frame damaged by a proxy, was enough.
 *
 * `holdSocket(ws, what)` — the accept's (or the dial's) FIRST listener: a fault ends THAT socket (the library has closed it already
 * for a receiver fault; any other is ended here) and is logged ONCE with its code — never the hub, and never twice: a site whose own
 * listener already says the fault (`saysItself`) is spoken for by it, and this one speaks only where no other listener stands yet
 * (a refusal sent before the site's own listener was added). The socket library's payload bound is NOT changed here (its default is
 * the owner's). scripts/test-live-socket-census.mjs: every accept and every dial is judged, and the page socket's leg runs.
 */
function holdSocket(ws, what, { saysItself = false, log = console } = {}) {
  if (!ws || typeof ws.on !== 'function') return ws;
  let said = false;
  ws.on('error', (e) => {
    const others = typeof ws.listenerCount === 'function' ? ws.listenerCount('error') - 1 : 0;
    if (!said && !(saysItself && others > 0)) {
      said = true;
      try { log.warn(`[live-socket] ${what}: ${(e && (e.code || e.message)) || e} — this socket ended; the hub goes on`); } catch { }
    }
    // a receiver fault: the library has begun its close already (its close frame — 1009, 1007 — is on its way): left to it. Any other
    // fault of a socket still connecting or open ends it here
    try { if (typeof ws.readyState === 'number' ? ws.readyState < 2 : true) { if (typeof ws.terminate === 'function') ws.terminate(); else if (typeof ws.destroy === 'function') ws.destroy(); } } catch { }
  });
  return ws;
}

module.exports = { holdSocket };
