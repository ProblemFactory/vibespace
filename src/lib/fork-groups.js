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
// One decision lives here so the three fork entry points (the card's Fork…,
// the chat's fork-at-message, the terminal-mode fork) share ONE spelling:
//
// forkGroupPlan(sourceGroups) — which groups the fork is spawned into.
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
//    The lead's place of a ready-made team is skipped too (row B-5418): a fork is
//    a conversation of its own, and only the person says who leads a team.
//    Archived groups are skipped (a fork is a NEW conversation; an archived
//    group is closed, and the server's groupsForSession ignores it anyway).
//    Duplicates and ids outside the server's `T-…` shape are dropped (the
//    server refuses such a `taskId` silently — ws-create's validation).

export const TASK_ID_RE = /^T-[\w-]{1,60}$/;

/** @param {Array<object|string>} sourceGroups  Task Group rows (or bare ids)
 *  the fork's SOURCE is explicitly tagged with, in store order.
 *  @returns {{taskId: string|null, joinIds: string[]}} */
export function forkGroupPlan(sourceGroups) {
  const ids = [];
  for (const g of Array.isArray(sourceGroups) ? sourceGroups : []) {
    if (!g) continue;
    if (typeof g === 'object' && (g.archived || g.team)) continue;
    const id = typeof g === 'string' ? g : g.id;
    if (typeof id !== 'string' || !TASK_ID_RE.test(id) || ids.includes(id)) continue;
    ids.push(id);
  }
  return { taskId: ids[0] || null, joinIds: ids.slice(1) };
}
