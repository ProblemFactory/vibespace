'use strict';
/** WHICH CONVERSATION DOES THIS WINDOW RUN NOW (row B-8c35, 主开发 r17056, r17151): THE ONE READER.
 *
 *  A window goes by the conversation it HOLDS: the id its card, its records and its resume are kept under. A chat's program can leave that one: a /clear, or a plan accepted
 *  with a fresh start, begins a new conversation in the same process, under an id of its own. Since row B-8656 the window holds that one from the clear's own line on
 *  (src/server/window-standing.js «a chat»), so its Restart, the one start again after an unexpected exit and the pool's restart bring that one back. What stays for this
 *  reader: a program that names another conversation without such a line, a line that is late and not judged yet, and a chat that was cleared under an earlier release or
 *  while no hub listened, until the hub's start has taken the step for it. (An id that changes in the middle of a stream is no fork: src/server/stdout/claude-stream-json.js.)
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

/** A CHAT THAT WENT ON (row B-8656) HOLDS THE NEXT ONE, while what its program and its wrapper keep of their own is the program's: what they said before the clear is of the conversation before.
 *  `sinceCleared`: the records of its output ring (`recs`) that belong to the one it holds: those behind the clear's own line, wherever that stands in it. What asks a person something, and its answer,
 *  stays whenever it was said, for the program waits for it; and so does its word of what runs in the background, which it says again only when that changes. (A ring cut above that line holds nothing older.)
 *  A MESSAGE THAT STILL WAITS belongs to the one it will run in, though it was typed before the clear: `owedIn(gone, kept)`, the rule by which that ring keeps what is owed (src/chat-ring.js; handed in, for this file loads nothing), says which of its records those are */
const ASKS = new Set(['control_request', 'control_response', 'control_cancel_request']), runsOn = (r) => r.type === 'system' && r.subtype === 'background_tasks_changed';
function sinceCleared(recs, s, owedIn = null) {
  const last = recs.findLastIndex((r) => !!r && r.type === 'conversation_reset'); if (last < 0) return recs;   // (first of all: who reads a ring with no clear in it asks for no conversation's name)
  const now = heldBy(s) || (s && s._nobody && id(s._nobody.named)) || null; if (!now) return recs;
  const at = recs.findLastIndex((r, i) => i <= last && !!r && r.type === 'conversation_reset' && r.new_conversation_id === now);
  if (at < 0) return recs;
  const gone = recs.slice(0, at), since = recs.slice(at + 1), waits = new Set(owedIn ? owedIn(gone, since) : []);
  return [...gone.filter((r, i) => r && (ASKS.has(r.type) || runsOn(r) || waits.has(i))), ...since];
}
/** `sideSince`: the wrapper's own side file (`w`), without the goal and the list of steps of the conversation the window let go at `letGoAt`. A wrapper that heard the clear has put them down itself (`clearedAt`), and one that began
 *  since never had them; an older one still holds them, and of its goal it says when it was set */
function sideSince(w, letGoAt) {
  const at = Number(letGoAt) || 0; if (!w || !at || Number(w.clearedAt) > 0 || Number(w.startedAt) > at) return w;
  return { ...w, todos: [], ...(Number(w.goalSetAt) > at ? {} : { goal: null, goalStatus: null, goalElapsed: 0, goalTokensUsed: 0 }) };
}

module.exports = { runsNow, wentOnIn, sinceCleared, sideSince };
