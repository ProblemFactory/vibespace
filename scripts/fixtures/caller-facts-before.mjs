// caller-facts-before.mjs — THE READERS EACH DOOR HAD BEFORE src/caller-facts.js (row B-f7b2, lane bl-design): each as it stood at the release before, word for word but for what it
// closed over, which is handed in here. scripts/test-caller-facts.mjs holds the doors of today against them: nothing may change for a conversation that has a name of its own.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), GM = require('../../src/grant-model.js'), R = require('../../src/window-reach.js');
const { goneOn, windowNames } = require('../../src/window-standing.js'), { addressableId, liveForkPending, waitingForkOf } = require('../../src/claude-lock-capture.js'), str = (v) => (v === undefined || v === null ? '' : String(v));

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
/** src/server/conversation-ops.js windowOf: the source of a target an automation's key would reach */
export const target = (s) => { const of = waitingForkOf(s); return of ? { forkOf: of } : {}; };
