'use strict';
// B-360d (A) (主开发 r1358) — THE MEMORY CENSUS'S TICK ENFORCES EVERY CEILING IT STATES. The two caches whose idle floor was
// enforced only at their NEXT put (the transcript tails, the estimator's anchor lines — the census said «128 MB · OVER» for a
// set held over its floor as long as nothing new arrived) are trimmed here too, once a minute: a cache drop — nothing read,
// nothing asked, a walk of two small maps. THE HELD CONVERSATIONS are named here, once a tick, and handed to the tails' cache:
// a conversation SHOWN on a page (C3, 主开发 r8894 / memo 2: the shown clock, src/shown-clock.js — a window attached but off screen
// no longer holds it; a page that never said it is shown counts as shown) or a turn running (session._isStreaming) keeps its tail
// whatever its last read; a history window still open is held by session-store itself (noteJsonlView at its view-only
// attach, dropJsonlView at the page's `view-close`, dropJsonlViews at its socket's close — r1374).
// C3: the tick also STARTS the release of loaded histories over their budget (src/server/history-release.js) — never awaited here;
// and the trim of long conversations' oldest cards (src/server/history-trim.js, behind history.trimWindow; while that is off, its rehearsal), the same way: where the
// list of one begins since (its floor) is told to the kept reading here, beside the ids whose facts stand.
// Called by src/server/memory-sampler.js's `enforce` hook (server.js hands it in, beside the census's owners).
const ss = require('../session-store.js');
const TF = require('./turn-facts.js');   // PURE: does a turn run there, or may one (not known is not at rest)
const { shownNow } = require('../shown-clock.js');
const historyRelease = require('./history-release.js');
const historyTrim = require('./history-trim.js');

/** the conversation ids held by the live sessions: a turn running, or — C3 ON — SHOWN on a page (the shown clock) / — C3 OFF, and a
 *  terminal-mode conversation in both states (it is never noted shown: r8975 (3)) — a client attached (the base's rule, whole) */
function heldOf(activeSessions, { on = historyRelease.isOn() } = {}) {
  const out = new Set();
  try {
    for (const s of activeSessions.values()) {
      if (!s) continue;
      const attached = !!(s.clients && typeof s.clients.size === 'number' && s.clients.size > 0);
      if (!(TF.mayRun(s) || (on && s.mode === 'chat' ? shownNow(s) : attached))) continue;
      for (const id of [s.claudeSessionId, s.backendSessionId]) if (id) out.add(String(id));   // r1374: under the cache's own key whichever id it is
    }
  } catch { /* a map being changed: the next tick */ }
  return out;
}

/** B-54e3 unit 7 (主开发 r15241): the conversation ids whose history a live session holds LOADED — the ones whose facts stand in place of
 *  their transcript tails (src/session-store.js `_facts`: the tick drops every other's) */
function loadedOf(activeSessions) {
  const out = new Set();
  try { for (const s of activeSessions.values()) if (s && s._historyLoaded === true) for (const id of [s.claudeSessionId, s.backendSessionId]) if (id) out.add(String(id)); } catch { return null; /* a map being changed: nothing dropped this tick */ }
  return out;
}

/** …and where the list of one of them begins once its oldest cards left (主开发 r17826; src/server/history-floor.js), or where only its newest part was read (r18345; src/server/short-load.js) → { byte, ino, dev }, or null: neither, or another live session of the conversation holds it
 *  from its load's beginning on. Of several floors the one furthest up: each one's status is read from the same facts */
function floorOf(activeSessions, id) {
  let out = null;
  for (const s of activeSessions.values()) {
    if (!s || s._historyLoaded !== true || (String(s.claudeSessionId) !== id && String(s.backendSessionId) !== id)) continue;
    const at = s._historyFloor || (s._residentStart && s._residentStart.short === true) ? s._residentStart : null;
    if (!at) return null;
    if (!out || at.byte < out.byte) out = at;
  }
  return out && { byte: out.byte, ino: out.ino, dev: out.dev };
}

let wiredFor = null;
/** ONE TICK: wire the held set once (the live sessions' map is the hub's, for its whole run), then the two idle trims.
 *  → { tails: {evicted, freedBytes, ms, entries, handoffsExpired}, lines: … | null } (B-80cb r2195: the handed tails past their time go here) */
function tick({ activeSessions = null, usageEstimator = null, now = Date.now() } = {}) {
  if (activeSessions && wiredFor !== activeSessions) { wiredFor = activeSessions; ss.setJsonlHeld(() => heldOf(activeSessions)); ss.setFactsStanding(() => loadedOf(activeSessions)); ss.setFactsFloor((id) => floorOf(activeSessions, id)); }
  const tails = ss.jsonlCacheTrim(now);
  let lines = null;
  try { lines = usageEstimator && typeof usageEstimator.lineCacheTrim === 'function' ? usageEstimator.lineCacheTrim(now) : null; } catch { lines = null; }
  try { historyRelease.tick(); } catch { }   // C3: a pass of its own (single-flight, its own turns); what it did is its stats, not this tick's
  try { historyTrim.tick(); } catch { }   // …and the trim's, or with its switch off its rehearsal's
  return { tails, lines };
}

module.exports = { tick, heldOf, loadedOf, floorOf };
