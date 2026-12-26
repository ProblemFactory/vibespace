'use strict';
/**
 * WHO IS ASKING (row B-f7b2, lane bl-design, 主开发 r16903 (4)): THE ONE BUILDER of a conversation's facts for the grant model
 * (src/grant-model.js `admits`). Every door that judges a conversation takes them from here, so that one caller is the same caller
 * at every door. Until this file each door read the live session by itself, and a copy of a conversation that shows its source's id
 * was another caller at some of them.
 *
 * THE LAW. A conversation answers to three names: its OWN id, its page's `webui:<id>`, and (where the door goes by it) its browser
 * key. A COPY THAT WAITS (a fork whose own conversation is not known yet) shows the id of the conversation it is made of. That id is
 * nobody's name here: it stands in `forkOf` alone, which the model reads for `except` and never for `to`. So whoever left the source
 * out left the copy out, and what the source was given is not the copy's. As soon as the copy's own conversation is known it is a
 * conversation like any other. WHERE NOBODY CAN TELL IT (`neverTold`: a terminal on a paired machine that cannot say what runs in it) the copy waits for nothing:
 * its page's name is its name for as long as that is so, judged by the same law, and no refusal by it promises a moment that may never come. Is its own conversation known after all, and began in that window,
 * what stands under that name goes on with it (src/server/window-standing.js copyKnownIn). A TERMINAL WHOSE PROGRAM WENT ON with another conversation (row B-0848, src/window-standing.js): the
 * names of its window carry nothing from then on, and while it is nobody it says so (`nobody`): no row reaches it.
 *
 * THE FACTS, the same fields for every door:
 *   conversationKeys   the names above in the model's one spelling (a bare id · `webui:<id>` · a browser key), its own first
 *   sessionKeys        the same two, as an exit's and a window's own lists spell them (`<backend>:<id>` · `webui:<id>`)
 *   forkPending, forkOf   it is a copy that waits, false where it waits for nothing (and for whoever is no copy) · the conversation it is made of, null for no copy
 *   nobody             it is a terminal that is nobody now (there only where it is so)
 *   groupIds, inheritedGroupIds   its Task Groups NOW and the groups above them (an archived one as the store's mark)
 *   groupsUnreadable   they could not be read: never «in no group»
 *   unread             …because the read is still under way, not because it failed (`groupsUnreadable` beside it), or one archived
 *                      group's folder is still being read (without it): whoever HOLDS a thing keeps it and is judged again
 *
 * Reads no store by itself: the door hands its two readers. Nothing is kept between two asks.
 * Gate: scripts/test-caller-facts.mjs (each door's facts for each kind of caller, and the census: who judges, by whose facts).
 */
const GM = require('./grant-model.js');
const { addressableId, liveForkPending, waitingForkOf, neverTold } = require('./claude-lock-capture.js');
const { windowNames } = require('./window-standing.js');   // row B-0848: what carries a window's name

/** Each name once, none dropped for its form: whether a grant row can hold it is the model's to say */
const spelled = (keys) => [...new Set(keys.filter((k) => k !== undefined && k !== null && k !== '').map(String))];
const NO_COPY = Object.freeze({ forkPending: false, forkOf: null });
const copyOf = (s) => (liveForkPending(s) ? { forkPending: !neverTold(s), forkOf: waitingForkOf(s) } : NO_COPY);

/** What a LIVE conversation is called, no Task Group asked. `browserKey: true` = this door's rows go by its browser key too */
function namesOf(session, id, { browserKey = false } = {}) {
  const s = session || {}, own = addressableId(s), of = windowNames(s, id === undefined || id === null ? '' : id, { browser: browserKey }).filter((k) => k !== 'webui:');
  return {
    conversationKeys: spelled([own, ...of]),
    sessionKeys: [...(own ? [`${s.backend || 'claude'}:${own}`] : []), ...of.filter((k) => k.startsWith('webui:'))],
    ...copyOf(s), ...(s._nobody ? { nobody: true } : {}),
  };
}
/** …and one that does NOT run, by the id it is called by now (whoever kept an older one asks src/server/groups-hold.js `ownerNow`
 *  first): no copy waits there, and it has no page */
function namesOfStopped({ id = null, backend = null, browserKey = null } = {}) {
  return { conversationKeys: spelled([id, browserKey]), sessionKeys: id ? [`${backend || 'claude'}:${id}`] : [], ...NO_COPY };
}

/** THE ONE NAME A DOOR KEEPS ITS CALLER UNDER where it writes something down of it (a key's use, a budget, a card): its own id. A copy
 *  goes by its page's name, never by the id it shows, `forkPending` (does it wait) and `forkOf` beside it. One that has no id yet and is no copy has no such name
 *  (null): the door says so by its own word, as it did */
function askerOf(session, id) {
  const { sessionKeys: [first = null], forkPending, forkOf } = namesOf(session, id);
  if (first && !first.startsWith('webui:')) return { conversationId: first.slice(first.indexOf(':') + 1), sessionKey: first };
  return liveForkPending(session) ? { conversationId: first, sessionKey: first, forkPending, forkOf } : { conversationId: null, sessionKey: null };
}

const idsOf = (list) => (Array.isArray(list) ? list : []).map((g) => (g && typeof g === 'object' ? g.id : g)).filter((g) => g !== undefined && g !== null && g !== '').map(String);
/** THE FACTS OF A LIVE CONVERSATION, its Task Groups asked NOW. `groupsOf(session, id)` → its groups (ids or `{id}`; `.unread`: the
 *  read is under way); `lineageOf(ids)` → the groups above. A reader that throws is `groupsUnreadable`; `onThrow('groups' | 'lineage', error)`
 *  is told, for the door's own journal line. No reader handed = the names alone, in no group */
function callerFacts(session, id, { groupsOf = null, lineageOf = null, browserKey = false, onThrow = null } = {}) {
  const s = session || {}, threw = (what, e) => { if (typeof onThrow === 'function') onThrow(what, e); };
  let groupIds = [], inheritedGroupIds = [], groupsUnreadable = false, unread = false;
  if (typeof groupsOf === 'function') {
    try {
      const said = groupsOf(s, id) || []; groupIds = idsOf(said);
      if (said.unread) { groupsUnreadable = true; unread = true; } else if (GM.stillReading(groupIds)) unread = true;   // row B-96a4: only a row that leaves out THAT group, a living one or an archived one, is not judged yet
    } catch (e) { groupIds = []; groupsUnreadable = true; threw('groups', e); }
  }
  // of a list still being read too, what stands above the groups it does hold is known (row B-96a4); where the read failed there is none to ask about. A road that cannot be read is unreadable too, never «no parents»
  if ((!groupsUnreadable || groupIds.length) && typeof lineageOf === 'function') { try { inheritedGroupIds = (lineageOf(groupIds) || []).map(String); } catch (e) { groupsUnreadable = true; threw('lineage', e); } }
  return { ...namesOf(s, id, { browserKey }), groupIds, inheritedGroupIds, groupsUnreadable, unread };
}

module.exports = { namesOf, namesOfStopped, askerOf, callerFacts };
