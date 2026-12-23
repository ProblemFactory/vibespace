// A FORK LANDS IN ITS SOURCE'S TASK GROUPS — PURE (imports nothing, DOM-free).
//
// 2026-09-25, owner: "fork的会话不会自动分配到和fork之前的会话相同的group里".
// `_doForkSession` called createSession with no `taskId`, so the branch of a
// conversation that sat in a Task Group (岗位) was spawned into NO group: no
// server-side `_initialGroupId` (so `groupsForSession` — the task context the
// agent reads over its VIBESPACE_SESSION_TOKEN — named no group until a bind
// landed), and no explicit tag once its id appeared —
// the fork showed up untagged and the owner re-bound it by hand. A membership
// that came only from an auto-include FOLDER already carried over (same cwd);
// every EXPLICIT tag was lost.
//
// Two decisions live here so the three fork entry points (the card's Fork…,
// the chat's fork-at-message, the terminal-mode fork) share ONE spelling:
//
// ① forkGroupPlan(sourceGroups) — which groups the fork is spawned into.
//    `sourceGroups` are the sidebar store's Task Group rows the SOURCE is
//    explicitly tagged with (`_getSessionTasks`, the raw store — never the
//    DOM). The first live group rides the spawn as `taskId` (ws-create's
//    `_initialGroupId` + the session-meta `taskId`, so the task context is
//    right from the first turn; no spawn ENV carries it — VIBESPACE_TASK_ID
//    has had no producer since the Task refactor P2);
//    the rest are `joinIds`, sent with the same create (row B-16eb): THE HUB
//    owes the fork's membership of every one of them (`_birthBind`, in the
//    session's record) and adds it once the fork has its own id. Until
//    row B-16eb this page kept them in a list of its own and wrote them later:
//    a page closed before the fork's first message lost them.
//    Archived groups are skipped (a fork is a NEW conversation; an archived
//    group is closed, and the server's groupsForSession ignores it anyway).
//    Duplicates and ids outside the server's `T-…` shape are dropped (the
//    server refuses such a `taskId` silently — ws-create's validation).
//
// ② pendingBindVerdict(entry, live) — when something this page keeps for a
//    conversation by its id may be written (the New Session form's ticks,
//    new-session-form.js; Task Groups are the hub's since row B-16eb).
//    Until the harness announces a new conversation's id the live row has none,
//    and a fork's row carries its SOURCE's (`notId`: the id an entry must not
//    take). An entry whose session was LISTED and then left the live list (it
//    died before its own id appeared) is dropped at once — `seen`.

export const TASK_ID_RE = /^T-[\w-]{1,60}$/;

/** @param {Array<object|string>} sourceGroups  Task Group rows (or bare ids)
 *  the fork's SOURCE is explicitly tagged with, in store order.
 *  @returns {{taskId: string|null, joinIds: string[]}} */
export function forkGroupPlan(sourceGroups) {
  const ids = [];
  for (const g of Array.isArray(sourceGroups) ? sourceGroups : []) {
    if (!g) continue;
    if (typeof g === 'object' && g.archived) continue;
    const id = typeof g === 'string' ? g : g.id;
    if (typeof id !== 'string' || !TASK_ID_RE.test(id) || ids.includes(id)) continue;
    ids.push(id);
  }
  return { taskId: ids[0] || null, joinIds: ids.slice(1) };
}

/** @param {{notId?: string|null, seen?: boolean}} entry
 *  @param {object|undefined} live  the active-sessions row for the entry's webuiId
 *  @returns {{wait: true, why: string} | {wait: false, drop: true, why: 'gone'} | {wait: false, sessionKey: string}} */
export function pendingBindVerdict(entry, live) {
  if (!live) return entry?.seen ? { wait: false, drop: true, why: 'gone' } : { wait: true, why: 'not-listed' };
  const bsid = live.backendSessionId || live.claudeSessionId || '';
  if (!bsid) return { wait: true, why: 'no-id' };
  if (entry?.notId && bsid === entry.notId) return { wait: true, why: 'fork-source-id' };
  return { wait: false, sessionKey: `${live.backend || 'claude'}:${bsid}` };
}
