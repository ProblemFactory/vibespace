'use strict';
/**
 * attach-read.js — THE ATTACH'S OFF-LOOP READ (lane resume-all-paced L3 cure, 主开发 2026-11-16 23:16Z, P1 + P2).
 *
 * B-80cb: the claude reader has its door too (SessionMessages.rawAsync — the worker's warm of its tail, then its merge), so every
 * caller of readOffLoop warms claude as it warms codex: a re-attach of a conversation whose history is loaded no longer parses its
 * tail on the loop (an append since the warm is folded in on the loop, up to 4 MB, as before; the transcript pool down: the old road).
 * P1 — A RE-ATTACH IS AN ATTACH. A reader that can read its records off the loop (codex: CodexSessionMessages.rawAsync — the parse
 * in the transcript worker, the merges in slices) does so at EVERY door that reads it: the first attach, every re-attach (a page
 * reload, a reconnect, a second device — the history already loaded, the reader a fresh one), the read-only view, the transcript
 * service. Before this, only the first attach did: every later attach asked a fresh reader for its chat status, which parsed the
 * whole rollout synchronously on the main loop — the frame master's storm table names, one conversation after another.
 *
 * P2 — WHILE AN ATTACH WAITS, THE WINDOW IS TOLD. The read waits its turn in the hub's one-read-at-a-time line
 * (codex-session-store.js oneReadAtATime) — minutes behind a storm of big reads. The page's re-attach ladder turns a living window
 * read-only after ~2.5 min without an ack (chat-view.js), so the wait is acked every ACK_MS like the history rebuild's wait
 * (`queued: true` — it has not started converting yet). The caller passes its own `ack`.
 *
 * `wanted` (主开发 02:22Z, the restack's follow-up): asked when the read's turn comes in the line — false (the socket closed while it
 * waited) drops the read before it starts. Such a read is its caller's alone: it is never the reader's shared memo (a later caller
 * of the same reader starts its own read — codex-session-store.js rawAsync).
 * → true when the reader went the off-loop road (read, or dropped as unwanted), false when the reader has no door (since B-80cb
 * claude's has one: SessionMessages.rawAsync; a serve-backed reader — opencode — loads through its own prepare)
 *
 * r6050 (lane hub-loop-stalls, 主开发 r6052) — A PERSON's ATTACH READS NOTHING OF THE DATA FOLDER ON THE LOOP. The reader's SIDE FILE
 * (data/session-buffers/<id>.json, the wrapper's sidecar: its status, its goal, its streaming flag) was read SYNCHRONOUSLY at the
 * attach's first chat status, its goal recovery or its streaming flag (wrapperMeta(): a readFileSync on the loop — microseconds on a
 * local disk; on the owner's network drive a hold, one conversation after another after every reconnect). This door now reads it OFF
 * THE LOOP FIRST, for every reader that has the twin (loadWrapperMeta — claude's, codex's and acp's, acp having no rawAsync), BOUNDED:
 * a read that fails or does not come within SIDE_FILE_MS is said as a missing side file is (the reader's own memo marked unread-as-missing), never a hold
 * and never a thrown attach; the late read, when it lands, is the reader's for its next ask. The records' read follows as before.
 */
const ATTACH_ACK_MS = 10000;   // the rebuild's re-ack cadence (ws-handler.js, 2.369.16): one clock for every wait of an attach
const SIDE_FILE_MS = 5000;     // r6050: the side file's off-loop read — past this the attach answers as with a missing side file

/** r6050: the reader's side file read off the loop, bounded → 'read' | 'late' (said, and marked missing) | null (no twin) */
async function readSideFile(sm, { boundMs = SIDE_FILE_MS, label: readKey = '' } = {}) {   // readKey (B-ae8c): the caller's tag of the read — an id, or «history-ask <id>» / «view <id>»
  if (!sm || typeof sm.loadWrapperMeta !== 'function') return null;
  let t = null;
  const got = await Promise.race([
    Promise.resolve().then(() => sm.loadWrapperMeta()).then(() => 'read', () => 'read'),
    new Promise((r) => { t = setTimeout(() => r('late'), Math.max(0, boundMs)); }),
  ]);
  if (t) clearTimeout(t);
  if (got === 'late') {
    // the readers' own memo (claude's, codex's and acp's alike: `_wrapperMeta`, undefined = unread) answers «no side file» from now —
    // never a synchronous read on the loop in its place; the late read, when it lands, replaces it. Marked HERE: the readers are
    // device-bundle inputs, this door is not
    try { if (sm._wrapperMeta === undefined) sm._wrapperMeta = null; } catch { }
    console.warn(`[attach] ${readKey}: its side file did not come within ${boundMs} ms — answered as a missing one (the read lands later)`);
  }
  return got;
}

async function readOffLoop(sm, { ack = null, ackMs = ATTACH_ACK_MS, bulk = false, label: readKey = '', wanted = null, sideFileMs = SIDE_FILE_MS, today = false, short = false, anew = false } = {}) {   // `short`, `anew`: a first load that may begin nearer its end, and the whole one behind it where it may not (rawAsync) · `today`: asked for a status alone, of a conversation whose history is loaded (src/session-store.js rawAsync: its kept facts, never its tail again)
  const hasRecords = !!sm && typeof sm.rawAsync === 'function', hasSide = !!sm && typeof sm.loadWrapperMeta === 'function';
  if (!hasRecords && !hasSide) return false;
  const timer = ack ? setInterval(() => { try { ack(); } catch { } }, ackMs) : null;
  try {
    if (hasSide) await readSideFile(sm, { boundMs: sideFileMs, label: readKey });
    if (hasRecords) {
      try { await sm.rawAsync({ bulk, wanted, ...(today ? { today: true } : {}), ...(short ? { short: true } : {}), ...(anew ? { anew: true } : {}) }); }
      catch (e) { console.warn(`[attach] ${readKey}: off-loop history read failed — ${(e && e.message) || e}`); }
    }
  } finally { if (timer) clearInterval(timer); }
  return hasRecords;
}

module.exports = { readOffLoop, readSideFile, ATTACH_ACK_MS, SIDE_FILE_MS };
