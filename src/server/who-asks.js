'use strict';
/**
 * WHO ASKS THE PERSON, AS THE HUB KNOWS IT — ORCH (主开发 r19889, row B-5418; the words are PURE ../who-asks.js's, the page has its own reading: src/lib/who-asks-view.js). An item for the person about a step that waits names
 * the conversation in its first line, and there stands whose it is: its team, who opened it. What it is here for begins its detail.
 * Read where the item is made (src/server/main-asks.js, helper-asks.js, terminal-says.js), from the record of its team and the tasks it has claimed. A store that cannot be read says nothing, and no item waits for it.
 */
const { sameConversation } = require('../task-membership.js');
const { withAbout } = require('../who-asks.js');
const { whyOf } = require('../lead-answer.js');
const { lastTurn } = require('../private-room.js');

let deps = null;   // { tasks(), keyOf(session, id), nameOf(key) }
const install = (d) => { deps = d; };
const own = (session) => String((session && (session.name || session.webuiName)) || '').trim();

/** what is known of it → { name, team?, leads?, by?, what?, tasks?, last? } */
function factsOf(session, id) {
  const facts = { name: own(session) };
  try {
    const last = lastTurn(session && session._normalizer && session._normalizer.messages); if (last && last.text) facts.last = last.text;   // (what the person typed there last: a message of another conversation is none of it)
    const tk = deps && deps.tasks(), key = deps && deps.keyOf(session, id); if (!tk || !key || tk.isHeldUnread()) return facts;
    const same = (k) => !!k && sameConversation(k, key), T = tk.teamsWith(key)[0], led = T ? tk.ledOf(T) : null, row = led && led.members.find((m) => same(m.key)), by = row && row.by ? deps.nameOf(row.by) : '';
    return { ...facts, ...(led ? { team: tk.get(T).title || '', leads: same(led.lead) } : {}), ...(by ? { by } : {}), ...(row && row.for ? { what: row.for } : {}), tasks: tk.claimsOf(key).map((c) => c.text) };
  } catch { return facts; }
}
/** why this request of a member came to the person, where its lead had it or might have had it (src/server/team-approvals.js lies) → { key, params, note? } | null */
function cameOf(item, session) {
  try { const rid = item && item.action && item.action.requestId, l = rid == null ? null : require('./team-approvals.js').current().lies(session, rid), w = l && whyOf({ ...l, name: l.lead && deps ? deps.nameOf(l.lead) : '' }); return w ? { ...w, ...(l.note ? { note: l.note } : {}) } : null; } catch { return null; }
}
/** an item about this conversation, with what is known of it. `of`: a helper of it asks, and the item's first line names that one */
const named = (item, session, id, o) => withAbout(item, { ...factsOf(session, id), why: cameOf(item, session) }, o);

module.exports = { install, factsOf, named };
