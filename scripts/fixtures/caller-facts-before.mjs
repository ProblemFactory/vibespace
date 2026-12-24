// caller-facts-before.mjs — THE READERS EACH DOOR HAD BEFORE src/caller-facts.js (row B-f7b2, lane bl-design): each as it stood at the release before, word for word but for what it
// closed over, which is handed in here. scripts/test-caller-facts.mjs holds the doors of today against them: nothing may change for a conversation that has a name of its own.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), GM = require('../../src/grant-model.js'), R = require('../../src/window-reach.js');
const { goneOn, windowNames, windowKeys, windowScope } = require('../../src/window-standing.js'), { addressableId, liveForkPending, waitingForkOf } = require('../../src/claude-lock-capture.js'), str = (v) => (v === undefined || v === null ? '' : String(v));

/** server.js sessionStatusKey: the name a conversation has in the group store */
const statusKey = (session, id) => { const bsid = session?.backendSessionId || session?.claudeSessionId; return bsid ? `${session.backend || 'claude'}:${bsid}` : `webui:${id}`; };

/** src/server/connection-door.js factsOf */
export function connection(s, id, { groupsOf = null, lineageOf = null } = {}) {
  const keys = addressableId(s) ? R.callerKeys(s, id) : windowNames(s, id, { browser: false });
  let groupIds = [], inheritedGroupIds = [], groupsUnreadable = false;
  if (typeof groupsOf === 'function') {
    try { const gs = groupsOf(s, id) || []; groupIds = gs.map((g) => String(g && typeof g === 'object' ? g.id : g)); if (gs.unread) groupsUnreadable = true; } catch { groupsUnreadable = true; }
  }
  if ((!groupsUnreadable || groupIds.length) && typeof lineageOf === 'function') { try { inheritedGroupIds = (lineageOf(groupIds) || []).map(String); } catch { groupsUnreadable = true; } }
  return { conversationKeys: keys.map(GM.keyFromSessionKey).filter(Boolean), groupIds, inheritedGroupIds, groupsUnreadable, forkPending: !!liveForkPending(s), forkOf: waitingForkOf(s) };
}
/** src/exit-proxy.js ctxFor */
export function exit(session, sessionId, { groups = true, groupsOf = null, lineageOf = null, log = () => { } } = {}) {
  const s = session || {};
  const keys = addressableId(s) ? R.callerKeys(s, sessionId) : windowNames(s, sessionId, { browser: false });
  let groupIds = [], unreadable = false, unread = false;
  if (groups && typeof groupsOf === 'function') {
    try { const gs = groupsOf(s, sessionId) || []; groupIds = gs.map((g) => String(g && typeof g === 'object' ? g.id : g)); if (gs.unread) { unreadable = true; unread = true; } else if (GM.stillReading(groupIds)) unread = true; }
    catch (e) { unreadable = true; if (!(e && e.code === 'TASK_GROUPS_UNREAD') || e.firstOfHold) log(`group membership unreadable for ${sessionId}: ${e.message}`); }
  }
  let inheritedGroupIds = [];
  if ((!unreadable || groupIds.length) && typeof lineageOf === 'function') {
    try { inheritedGroupIds = (lineageOf(groupIds) || []).map(String); }
    catch (e) { unreadable = true; log(`group lineage unreadable for ${sessionId}: ${e.message}`); }
  }
  const conversationKeys = keys.map(GM.keyFromSessionKey).filter(Boolean);
  return { sessionKeys: keys, conversationKeys, groupIds, inheritedGroupIds, ...(unreadable ? { unreadable: true } : {}), ...(unread ? { unread: true } : {}), ...(liveForkPending(s) ? { forkPending: true, forkOf: waitingForkOf(s) } : {}), ...(s._nobody ? { nobody: true } : {}) };
}
/** src/routes/browser.js sessionFacts, and what the login's fill made of it */
export function browser(s, id, { groupsOf = null, lineageOf = null, log = () => { } } = {}) {
  let taskIds = [], groupsUnreadable = false;
  try { const raw = groupsOf?.(s, id) || []; if (raw.unread) groupsUnreadable = true; taskIds = raw.map((t) => (typeof t === 'string' ? t : t && t.id)).filter(Boolean); } catch (e) { taskIds = []; groupsUnreadable = true; if (!(e && e.code === 'TASK_GROUPS_UNREAD') || e.firstOfHold) log(`[browser] ${id}: the Task Group list could not be read — ${e && e.message}`); }
  const cid = addressableId(s);
  const conversationKeys = [...new Set([...(cid ? [String(cid)] : []), ...windowNames(s, id)])];
  let inheritedTaskIds = [];
  if ((!groupsUnreadable || taskIds.length) && typeof lineageOf === 'function') { try { inheritedTaskIds = (lineageOf(taskIds) || []).map(String); } catch { groupsUnreadable = true; } }
  return { browserKey: s._browserKey || null, taskIds, inheritedTaskIds, groupsUnreadable, conversationKeys, forkOf: waitingForkOf(s) };
}
/** src/server/window-targets-engine.js ctxOf */
export function window(s, id, { groupsOf = null, lineageOf = null, log = () => { } } = {}) {
  let groupIds = [], unreadable = false;
  if (typeof groupsOf === 'function') { try { const gs = groupsOf(s, id) || []; groupIds = gs.map((g) => String(g && typeof g === 'object' ? g.id : g)); if (gs.unread) unreadable = true; } catch (e) { unreadable = true; if (!(e && e.code === 'TASK_GROUPS_UNREAD') || e.firstOfHold) log(`[window] group membership unreadable for ${id}: ${e.message}`); } }
  let inheritedGroupIds = [];
  if ((!unreadable || groupIds.length) && typeof lineageOf === 'function') { try { inheritedGroupIds = (lineageOf(groupIds) || []).map(String); } catch (e) { unreadable = true; log(`[window] group lineage unreadable — ${e && e.message}`); } }
  const sessionKeys = addressableId(s) ? R.callerKeys(s, id) : windowNames(s, id, { browser: false });
  return { sessionKeys, conversationKeys: sessionKeys.map(R.sessionKeyNow).filter(Boolean), groupIds, inheritedGroupIds, ...(unreadable ? { unreadable: true } : {}), ...(s._nobody ? { nobody: true } : {}) };
}
/** src/server/mounts-plugins-wiring.js conversationKeysIn, of a live session */
export const byBrowserKey = (s, id) => { const cid = addressableId(s); return { keys: [...(cid ? [String(cid)] : []), ...windowNames(s, id, { browser: false })], live: true, ...(goneOn(s) ? { gone: true } : {}) }; };
/** src/server/may-use.js factsOf: the names (its groups come in a shape of its own and are asked there still). `live` = { s, id }, else the kept row */
export function mayUse(live, row, key, browserKeyOf = () => '') {
  if (live && live.s._nobody) return {};   // (refused by its name before any fact is read)
  const s = live ? live.s : row, backend = str(s.backend) || str(key.split(':')[0]) || 'claude';
  const cid = live ? str(addressableId(s)) : str(row.backendSessionId || row.sessionId || key.slice(key.indexOf(':') + 1));
  const bk = live ? str(s._browserKey) : (() => { try { return str(browserKeyOf(cid)); } catch { return ''; } })();
  const named = live ? windowNames(s, live.id) : bk ? [bk] : [];
  const conversationKeys = [...new Set([...(cid ? [cid] : []), ...named])];
  const sessionKeys = [...new Set([...(cid ? [`${backend}:${cid}`] : []), ...named.filter((k) => k.startsWith('webui:'))])];
  return { cid, browserKey: named.includes(bk) ? bk : '', forkOf: live ? waitingForkOf(s) : null, conversationKeys, sessionKeys };
}
/** src/routes/vault.js runCallerOf: whose run it is */
export function vaultCaller(s, k) {
  const cid = s.backendSessionId || s.claudeSessionId || null;
  return { conversationId: cid, sessionKey: cid ? `${s.backend || 'claude'}:${cid}` : null, name: s.name || s.webuiName || null, scope: windowScope(s, String(s._webuiId || k)), conv: addressableId(s) };
}
/** src/server/mounts-plugins-wiring.js vaultUseFacts of that caller */
export function vaultFacts(s, id, tasks) {
  let groupIds = [], inheritedGroupIds = [], groupsUnreadable = false;
  if (tasks) { try { const ids = tasks.memberIds({ sessionKey: statusKey(s, id) }); const gg = tasks.grantGroupsOf(ids); groupIds = gg.ids; inheritedGroupIds = gg.inherited; if (ids.unread) groupsUnreadable = true; } catch { groupsUnreadable = true; } }
  return { conversationKeys: windowKeys(s, s._webuiId || id), groupIds, inheritedGroupIds, groupsUnreadable, turnBy: null };
}
/** src/server/mounts-plugins-wiring.js sessionCallerOf: whoever uses an automation key or a two-step code */
export function keyCaller(s, id, tasks) {
  const g = (() => { if (!tasks) return { ids: [], unreadable: true }; try { const ids = tasks.memberIds({ sessionKey: statusKey(s, id) }); const gg = tasks.grantGroupsOf(ids); return { ids: gg.ids, inherited: gg.inherited, unreadable: !!ids.unread }; } catch { return { ids: [], unreadable: true }; } })();
  const cid = s.backendSessionId || s.claudeSessionId || null;
  return { conversationId: cid, sessionKey: cid ? `${s.backend || 'claude'}:${cid}` : null, name: s.name || s.webuiName || null, live: !s.isTmuxView, groups: g.ids, inherited: g.inherited || [], groupsUnreadable: g.unreadable, scope: windowScope(s, String(s._webuiId || id)), conv: addressableId(s) };
}
/** src/routes/sign-in-notice.js callerOf and keysOfConversation; src/server/mounts-plugins-wiring.js keyNow */
export function signIn(s, id) {
  const cid = s.backendSessionId || s.claudeSessionId || null, wid = s._webuiId || id, at = `webui:${windowScope(s, wid)}`;
  return { conversationKey: s._nobody ? at : GM.conversationKeyOf(s, wid), conversationKeys: s._nobody ? [at] : windowKeys(s, wid), ...(s._nobody ? { nobody: true } : {}), sessionKey: cid ? `${s.backend || 'claude'}:${cid}` : null, name: s.name || s.webuiName || null };
}
export const signInKeys = (s, id, c) => { const keys = windowKeys(s, s._webuiId || id); return keys.includes(c) ? keys : [c]; };
export const signInNow = (s, id, k) => (windowKeys(s, s._webuiId || id).includes(k) ? GM.conversationKeyOf(s, s._webuiId || id) : null);
/** src/agent-routes.js channelPrincipal: whoever asks at a channel's door */
export function channel(s, id, tasks) {
  const cid = s.claudeSessionId || s.backendSessionId || null, myGroups = [...tasks.memberIds({ sessionKey: statusKey(s, id) })];
  let inheritedGroups = [];
  try { inheritedGroups = tasks.grantGroupsOf(myGroups).inherited; } catch { inheritedGroups = null; }
  return { kind: 'agent', id: cid || `webui:${id}`, name: s.name || null, groups: myGroups, inheritedGroups, sessionKey: statusKey(s, id) };
}
/** src/server/conversation-ops.js windowOf: the source of a target an automation's key would reach */
export const target = (s) => { const of = waitingForkOf(s); return of ? { forkOf: of } : {}; };
