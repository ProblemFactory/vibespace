'use strict';
/**
 * WHICH CODEX THREAD A CONVERSATION'S PROGRAM BEGAN, where nothing says so itself: by its folder and the time of its start. Asked at a create
 * (src/ws-create.js) and again when the hub comes back (src/server/boot-restore.js), which is why it stands by itself: it was taken out of
 * src/ws-handler.js, and for this one question the whole page handler was loaded.
 */
const { listCodexThreads } = require('./codex-session-store');
const { spawnOf } = require('./harnesses');

function normalizeComparablePath(pathLib, value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try { return pathLib.resolve(raw); } catch { return raw; }
}

function pickCodexThreadCandidate({ activeSessions, webuiSessionId, cwd, createdAt, baselineThreadIds, pathLib }) {
  const targetCwd = normalizeComparablePath(pathLib, cwd);
  if (!targetCwd) return null;

  const reservedThreadIds = new Set();
  for (const [otherId, otherSession] of activeSessions || []) {
    if (otherId === webuiSessionId) continue;
    if (typeof spawnOf(otherSession.backend || 'claude').threadBaseline !== 'function') continue; // only a CLI that mints its id after the spawn reserves one (spawn.threadBaseline)
    const reservedId = otherSession.backendSessionId || otherSession.claudeSessionId || otherSession._captureReservedThreadId || null;
    if (reservedId) reservedThreadIds.add(reservedId);
  }

  // B-7e2d F4 (主开发 r11503): ONE THREAD, ONE CONVERSATION — a thread another waiting conversation's OWN process holds is never a candidate
  let ownedElsewhere = new Set();
  try { ownedElsewhere = require('./codex-session-store').ownedThreadIds(activeSessions, webuiSessionId); } catch { }
  const candidates = listCodexThreads({ activeSessions })
    .map((entry) => {
      const threadId = entry.backendSessionId || entry.sessionId || null;
      if (!threadId || reservedThreadIds.has(threadId) || ownedElsewhere.has(threadId)) return null;
      if (baselineThreadIds instanceof Set && baselineThreadIds.has(threadId)) return null;

      const entryCwd = normalizeComparablePath(pathLib, entry.cwd);
      if (!entryCwd || entryCwd !== targetCwd) return null;

      const startedAt = Number(entry.startedAt) || 0;
      return {
        entry,
        startedAt,
        ageDelta: Math.abs((startedAt || createdAt || Date.now()) - (createdAt || Date.now())),
        recent: startedAt >= ((createdAt || 0) - 5 * 60 * 1000),
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.recent !== b.recent) return a.recent ? -1 : 1;
      if (a.ageDelta !== b.ageDelta) return a.ageDelta - b.ageDelta;
      return b.startedAt - a.startedAt;
    });

  return candidates[0]?.entry || null;
}

module.exports = { pickCodexThreadCandidate, normalizeComparablePath };
