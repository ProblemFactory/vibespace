'use strict';
/**
 * far-kept.js — PURE (row B-333c): A CONVERSATION THAT A PAIRED MACHINE'S LIST NAMES NO MORE, AND OF WHICH A COPY IS HERE ⇒ kb-file-structure «A COPY THAT RESTS IS PACKED».
 *
 * Claude clears its own file away after thirty days, and its row went with it: the copy that somebody's opening left here could be found by the full search alone. Its last row stays beside that machine's list for as long as the copy does.
 *   · NOT IN THE LIST IS NOT GONE: a list names the newest two hundred, a folder may not have been read, a drive may be away. So nothing is said of such a row. Its press reads (`ownCopy`, as of a conversation whose file is gone here) and never goes on with it unseen: that machine is asked, and the window says what it answered (src/ws-handler.js oldCopyOf) and has the press to go on there where the file stands after all.
 *   · ONLY OF A PROGRAM THAT CLEARS BY ITSELF (`clears`): a Codex conversation that is missing there may have been archived by its person, and is to be seen no more.
 */
const MOST = 1000, KEYS = ['sessionId', 'backendSessionId', 'backend', 'cwd', 'realCwd', 'name', 'cliTitle', 'ownTitle', 'projDir', 'host', 'hostName', 'mtime'];
const idOf = (r) => (r && (r.backendSessionId || r.sessionId)) || '';
/** its row as one that does not run: nothing of a process, nor of the age of the list it stood in */
const rested = (r) => ({ ...Object.fromEntries(KEYS.filter((k) => r[k] !== undefined).map((k) => [k, r[k]])), status: 'remote-stopped' });
/** the rows to hold on to, as a new list comes (`now`): those of the last one, and those held since before it, that it does not name → at most MOST, the newest first */
function held(was, now, { clears = () => false } = {}) {
  const there = new Set((now || []).map(idOf)), out = new Map();
  for (const r of [...((was && was.sessions) || []), ...((was && was.kept) || [])]) { const id = idOf(r); if (id && !there.has(id) && !out.has(id) && !r.agentKind && clears(r.backend || 'claude')) out.set(id, rested(r)); }
  return [...out.values()].sort((a, b) => (Number(b.mtime) || 0) - (Number(a.mtime) || 0)).slice(0, MOST);
}
/** …and of those the ones that are shown beside a list: a copy of it is here (`has`), and the list does not name it */
const shown = (kept, rows, has) => { const there = new Set(rows.map(idOf)); return kept.filter((r) => has.has(idOf(r)) && !there.has(idOf(r))).map((r) => ({ ...r, ownCopy: true })); };

module.exports = { MOST, idOf, held, shown };
