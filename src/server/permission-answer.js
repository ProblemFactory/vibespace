'use strict';
/**
 * THE ONE WAY A PERMISSION CARD IS ANSWERED ON A LIVE SESSION — ORCH (lane J
 * r2, 2026-09-25). Two callers, one implementation:
 *   · the ws `permission-response` case (the user pressed Allow / Deny);
 *   · the browser takeover's STALE sweep (src/server/browser-handback.js): an
 *     approval the agent queued for a browser page command before (or while)
 *     the user took its browser over is answered with a deny that NAMES
 *     `browser_paused` — the agent re-plans after the handback card instead of
 *     a stale step running on a page nobody planned for (the naive-user
 *     study's S8-36).
 * The answer is the ADAPTER's own frame (`formatPermissionResponse` — the
 * harness decides its shape; `denyMessage` rides where the harness has a
 * channel for it, claude's control_response `message`), written to the
 * session's stdin, appended to the in-memory buffer (a refresh keeps the
 * resolution) and fed to the normalizer through THE live-feed gate. A
 * permission deny opens no turn: it answers a question the CLI already asked
 * inside a turn somebody started (no spend-census row — the census counts turn
 * openers, test-spend-paths §2).
 * WHEN IT IS WRITTEN is the road's (B-54e3, src/server/input-road.js sendAnswer; `road` is server.js's, through helper-asks.install): at
 * once into a bridge that spoke, else once one connects (`held: true`). THE RECORD FOLLOWS THE WRITE: the buffer line and the live feed
 * settle the card, so they come when it went, never at the press of an answer that may not. `told` = {still, sent, gone, lost}, the
 * road's words to whoever answered; `taken` = it was an Allow that had not gone, off by a later Stop or Deny (主开发 r15374). Without a road (a
 * suite's stand-in) the frame is written at once.
 */
const { trimRing } = require('../chat-ring.js');   // B-5a4d: the ring's ONE trim (the held copy + its queue records carried while owed)
const { sendAnswer, unreachable } = require('./input-road.js');

function answerPermission(session, data, { adapterRegistry, feedLive, road = null, sessionId = null, told = {} } = {}) {
  const why = unreachable(session, road);
  if (why) return { ok: false, why };
  const adapter = adapterRegistry && typeof adapterRegistry.get === 'function' ? adapterRegistry.get(session.backend) : null;
  if (!adapter || typeof adapter.formatPermissionResponse !== 'function') return { ok: false, why: `no adapter answers permissions for "${session.backend}"` };
  const payload = adapter.formatPermissionResponse(data || {});
  const sent = () => {
    // Record in buffer so permission state survives refresh/restart
    session.buffer = trimRing(session.buffer + payload + '\n', session);
    try { if (typeof feedLive === 'function') feedLive(session, JSON.parse(payload)); } catch { /* a non-JSON frame is the adapter's business — it was written */ }
    told.sent?.();
  };
  if (road) return sendAnswer(session, payload, road, { ...told, sessionId, id: data && data.requestId, allow: !!(data && data.approved), sent }) ? { ok: true, payload, held: true } : { ok: true, payload };
  session.pty.write(payload + '\n');
  sent();
  return { ok: true, payload };
}

module.exports = { answerPermission };
