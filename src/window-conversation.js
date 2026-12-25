'use strict';
/** WHICH CONVERSATION DOES THIS WINDOW RUN NOW (row B-8c35, 主开发 r17056, r17151): THE ONE READER.
 *
 *  A window goes by the conversation it HOLDS: the id its card, its records and its resume are kept under. A chat's program can leave that one while the window keeps it:
 *  a /clear, or a plan accepted with a fresh start, begins a new conversation in the same process, under an id of its own, and the hub keeps the old id on purpose (an id
 *  that changes in the middle of a stream is no fork: src/server/stdout/claude-stream-json.js). So the pool's restart, which ends such a window to resume it, and whoever
 *  looks for the window of the newer conversation ask here first. (The window's own Restart, and the one start again after an unexpected exit, take the held id as they did.)
 *
 *  In this order:
 *   'said' — what its program said last: every line of a chat names the conversation it belongs to, and a clear's own line the one that begins (`_cliSaidId`; in memory)
 *   'lock' — nothing said since this hub started: the program's own lock file, as one look read it (src/claude-lock-capture.js lookAtLocks), matched by the program's NUMBER AND START;
 *            another id than the held one counts only where the file says that its program changed it (`sessionSince`): an older program states the id it began with, not the one it resumed. Without that word
 *            nothing is known until the program's next line
 *   'kept' — neither: what the window's record kept of it (`_wentOn`, row B-560b), written the moment it was heard. It stands before a lock that names the held one: an older program's says the id it began with
 *            after a clear too; the program's next line decides
 *   'held' — none of them: the id the window holds
 *  CHATS ALONE. A terminal has the held id here: a Claude terminal of this computer is given its next conversation to hold (row B-0848), and of any other one a /clear is
 *  not seen; so has a harness whose program names no conversation. Of a chat on a paired machine only that record is known between this hub's start and its program's next line: its lock is over there.
 *
 *  It loads nothing: the session list's walk asks it, and that walk's file is one of the device agent's own. */

const id = (x) => (typeof x === 'string' && x ? x : null);
const heldBy = (s) => (s && (id(s.claudeSessionId) || id(s.backendSessionId))) || null;

/** → { id, by: 'said' | 'lock' | 'kept' | 'held' }; id null: nobody knows one yet */
function runsNow(s) {
  if (!s) return { id: null, by: 'held' };
  if (id(s._cliSaidId)) return { id: s._cliSaidId, by: 'said' };
  const lock = id(s._lockSaidId), kept = s._wentOn && id(s._wentOn.id);
  if (lock && !(kept && lock === heldBy(s))) return { id: lock, by: 'lock' };
  return kept ? { id: kept, by: 'kept' } : { id: heldBy(s), by: 'held' };
}

/** The conversation its program went on in, where that is another one than the window holds; else null. A fork that waits for its first message shows its source's id and is not asked
 *  here (src/claude-lock-capture.js liveForkPending) */
function wentOnIn(s) { const held = heldBy(s), now = runsNow(s).id; return held && now && now !== held && !s._forkRequested ? now : null; }

module.exports = { runsNow, wentOnIn };
