'use strict';
/**
 * TASK GROUP MEMBERSHIP RULES (lane open-task-binds, the owner 2026-10-23 05:4x: «你最近建立的车道都不在 VibeSpace 车道
 * 这个组里») — PURE, imports nothing; the server (src/task-groups.js, src/server/conversation-ops.js) and the bundle
 * (src/lib/sidebar-tasks.js, src/lib/app.js) share it, so the owner's panel and the agent's `groupsForSession` read ONE rule.
 *
 *   folderOf(raw)              an auto-include folder record {path, recursive} | null. A legacy bare string is recursive. A
 *                              GLOB TAIL is the recursive switch written as text, never a folder name: `/x/**` (what the
 *                              agent context prints for a recursive folder, and what an agent then wrote back into the
 *                              store) ⇒ {path: '/x', recursive: true}. Trailing slashes go; '/' alone is no folder (as before).
 *   insideFolder(cwd, folder)  THE folder rule: a folder INCLUDES ITSELF (cwd === path); a recursive one also every path under
 *                              it — on a whole segment (`/x-old` is not inside `/x`). Every Task Group folder match calls it
 *                              (scripts/test-task-groups.mjs's census refuses a hand-rolled `startsWith(<folder>.path + '/')`).
 *   birthBindVerdict(s, {forkPending})  a conversation opened INTO a group (`_birthBind`, set by ws-create from the create's `taskId`):
 *                              {none} · {wait, why} until it has its OWN id (a fork's row carries its source's until adopted:
 *                              `forkPending` is the CALLER's answer, src/claude-lock-capture.js liveForkPending — a Codex fork keeps
 *                              the raw `_forkRequested` for life, 主开发 r15201; not handed, the raw flag is read and waits)
 *                              · {bind, groupId, groupIds} — the birth group is a MEMBERSHIP, written through the one bind
 *                              writer; `groupIds` = every group the create named (`taskIds`, the order picked; int346).
 *   birthBindOwed(s)           主开发 r15104 (a): the mark a RUNNING session with no id of its own still owes its start's groups
 *                              (`_initialGroupIds`), or null: the one it carries; else a new one — after its machine opened a new
 *                              program and its thread was let go (the first mark was spent on that thread), and after a hub restart
 *                              (the mark is in no record). `follows` = the thread let go last: only a group that still holds THAT
 *                              one takes the new (a person who took it out is not overruled) — conversation-ops settleBirthGroups.
 *   onOtherMachine(host)       B-df5f: a conversation's host / hostId names ANOTHER machine than the hub (none, '', false and
 *                              'local' are the hub) — task-groups _realHere and the /api/sessions row builder (routes/sessions).
 *   membershipCwds({cwd, realCwd, hostRealCwd, host})  B-df5f: the PAGE's cwds of a conversation (sidebar-tasks _sessionFolderMatch): its
 *                              cwd, and the hub-stamped realCwd only for the hub's own.
 *   memberFolders(rows, res)   B-06de: the folder rows FOR MEMBERSHIP, machine-scoped — a Task Group's 'discover' rows with
 *                              their resolution → [{path, recursive, host}]: a hub row (host null) and another machine's
 *                              `host::/path` row (host = that machine, the path as it is there). The server's walk + member
 *                              index and the page's board read the same list.
 *   folderOnHost(f, host)      B-06de: a folder row belongs to the machine a conversation runs on — a hub row only to the
 *                              hub's conversations, `R::/x` only to machine R's (`host`: the conversation's host / hostId).
 *   membersWithout(list, keys, {exact})  THE unbind rule (lane task-group-fanout): a group's members (sessions[]) without
 *                              `keys` → { keep, gone }. A key `<backend>:<id>` matches itself; a BARE id (an older archive
 *                              list's spelling) matches any member with that id unless `exact`. The store's ONE unbind
 *                              writer and the archived-members migration's file road ask it.
 */

const GLOB_TAIL = /(?:\/\*{1,2})+\/*$/;

function folderOf(raw) {
  let p;
  let recursive = true;
  if (typeof raw === 'string') p = raw;
  else if (raw && typeof raw === 'object' && typeof raw.path === 'string') { p = raw.path; recursive = raw.recursive !== false; }
  else return null;
  p = p.trim();
  if (GLOB_TAIL.test(p)) { p = p.replace(GLOB_TAIL, ''); recursive = true; }
  p = p.replace(/\/+$/, '');
  return p ? { path: p, recursive: !!recursive } : null;
}

function insideFolder(cwd, folder) {
  const f = folderOf(folder);
  if (!f || typeof cwd !== 'string') return false;
  const c = cwd.length > 1 ? cwd.replace(/\/+$/, '') : cwd;
  if (!c) return false;
  if (c === f.path) return true;
  return f.recursive && c.startsWith(f.path + '/');
}

/** B-df5f — is `host` (a conversation's host / hostId) ANOTHER machine than the hub? None and 'local' are the hub. ONE
 *  predicate for the server (task-groups _realHere), the /api/sessions row builder and the page (membershipCwds). */
function onOtherMachine(host) { return !(host == null || host === '' || host === false || host === 'local'); }

/** B-df5f — THE PAGE'S cwds of a conversation for the folder rule: its own cwd, and the row's `realCwd` (the HUB's realpath,
 *  stamped by /api/sessions) ONLY for a conversation of the hub. A row the page merged with another machine's live session
 *  (sidebar _merge: the hub's discovery row of a shared home + `host`) keeps no hub real path — as the server's
 *  groupsForSession gives such a conversation none. B-16d7: ANOTHER machine's conversation is matched by the real path THAT
 *  machine resolved (`hostRealCwd`, the discovery fact R — src/discovery-facts.js), its own field: the page's `realCwd` is only
 *  ever the hub's stamp. → the distinct non-empty strings. */
function membershipCwds({ cwd = null, realCwd = null, hostRealCwd = null, host = null } = {}) {
  const out = [];
  for (const c of [cwd, onOtherMachine(host) ? hostRealCwd : realCwd]) if (typeof c === 'string' && c && !out.includes(c)) out.push(c);
  return out;
}

function birthBindVerdict(s, { forkPending = !!(s && s._forkRequested) } = {}) {
  const want = s && s._birthBind;
  if (!want || typeof want.groupId !== 'string' || !want.groupId) return { none: true };
  if (forkPending) return { wait: true, why: 'fork-source-id' };
  if (!(s.backendSessionId || s.claudeSessionId)) return { wait: true, why: 'no-id-yet' };
  // int346: a create that named SEVERAL groups (new-session-form's `taskIds`) binds each, in the order picked
  const groupIds = [want.groupId];
  for (const g of Array.isArray(want.groupIds) ? want.groupIds : []) if (typeof g === 'string' && g && !groupIds.includes(g)) groupIds.push(g);
  return { bind: true, groupId: want.groupId, groupIds };
}

function birthBindOwed(s) {
  if (!s) return null;
  if (s._birthBind) return s._birthBind;
  const groupIds = [];
  for (const g of [...(Array.isArray(s._initialGroupIds) ? s._initialGroupIds : []), s._initialGroupId]) if (typeof g === 'string' && g && !groupIds.includes(g)) groupIds.push(g);
  if (!groupIds.length) return null;
  const gone = Array.isArray(s._letGoThreads) ? s._letGoThreads[s._letGoThreads.length - 1] : null;
  const mark = { groupId: groupIds[0], groupIds, by: null, ...(gone ? { follows: `${s.backend || 'claude'}:${gone}` } : {}) };
  return birthBindVerdict({ _birthBind: mark, _forkRequested: s._forkRequested, backendSessionId: s.backendSessionId, claudeSessionId: s.claudeSessionId }).wait ? mark : null;
}

function membersWithout(list, keys, { exact = false } = {}) {
  const full = new Set(), bare = new Set();
  for (const k of Array.isArray(keys) ? keys : []) { const v = String(k == null ? '' : k); if (!v) continue; full.add(v); if (!exact && !v.includes(':')) bare.add(v); }
  const keep = [], gone = [];
  for (const k of Array.isArray(list) ? list : []) {
    const v = String(k);
    if (full.has(v) || (bare.size && bare.has(v.slice(v.indexOf(':') + 1)))) gone.push(k); else keep.push(k);
  }
  return { keep, gone };
}

const HOST_ROW = /^([^:/\s]+)::(\/.*)$/;   // host::/path — a folder on another machine (task-context's HOST_RE: one spelling)
/** B-06de — THE FOLDER ROWS FOR MEMBERSHIP, machine-scoped (the row's own words: «Task Group folder rows match conversations of
 *  their own machine only»): every 'discover' row of `rows` with its resolution `res[i]` (task-context resolveRows) that names a
 *  folder → {path, recursive: true, host} — host null for the hub's own row; for `host::/path` (resolved `kind: 'remote'`) that
 *  machine's id and the path as written there. A file never; a folder once per machine. */
function memberFolders(rows, res) {
  const out = [];
  (Array.isArray(rows) ? rows : []).forEach((r, i) => {
    const x = Array.isArray(res) ? res[i] : null;
    if (!r || r.ref || !Array.isArray(r.tags) || !r.tags.includes('discover') || !x || typeof x.abs !== 'string' || !x.abs || x.kind === 'file') return;
    const hm = HOST_ROW.exec(x.abs);
    if (x.kind === 'remote' && !hm) return;
    const host = hm ? String(x.host || hm[1]) : null, p = hm ? (hm[2].replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/') : x.abs;   // the path as written there, its doubled / trailing slashes folded
    if (!out.some((o) => o.path === p && o.host === host)) out.push({ path: p, recursive: true, host });
  });
  return out;
}
/** B-06de — does folder row `f` belong to the machine a conversation runs on (`host`: its host / hostId — none / 'local' is the
 *  hub)? A row with no host is the hub's: only the hub's conversations; `R::/x` only machine R's. */
function folderOnHost(f, host) {
  const h = f && f.host != null && f.host !== '' ? String(f.host) : null;
  return h === null ? !onOtherMachine(host) : onOtherMachine(host) && String(host) === h;
}

/** B-06de — is `p` a machine's WHOLE disk (`/`, `/.`, `h1::/`, `h1::/./`)? Such a folder row gathers nothing (folderOf trims «/» to
 *  nothing), and gathering every conversation of a machine would put all of them under the group's grants: never a discover row.
 *  Linear — each repeat takes ONE slash (a `(\/+…)+` shape backtracked exponentially on a long run of slashes). */
const ROOT_ROW = /^(?:[^:/\s]+::)?(?:\/\.?)+$/;
function isRootRow(p) { return ROOT_ROW.test(String(p == null ? '' : p).trim()); }

module.exports = { folderOf, insideFolder, onOtherMachine, membershipCwds, birthBindVerdict, birthBindOwed, membersWithout, memberFolders, folderOnHost, isRootRow };
