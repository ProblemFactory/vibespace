// THE LABELS OF A TEAM, WITHOUT THE PAGE (row B-5418; the owner's words of 2026-12-30 and -31: «这到底是session还是tag？»). PURE: no element, no word of a language, no clock.
// THE LABEL IS WHAT LASTS, THE CONVERSATIONS UNDER IT COME AND GO. One conversation is under one label at a time (`lid` on its row of the team's record), or under none: then it stands by itself, and no label is made up for it. Whoever leads the team is under none.
// LABELS STAND IN LAYERS (../team-tree.js, which the hub reads too): `up`: the one above, `lead`: the one of its conversations that is in charge of it. NO LABEL IS THERE BEFORE SOMEBODY MADE IT, and nothing here knows the name of one.
import { TOP, depthOf, inOrder, isIn, kidsOf } from '../team-tree.js';
import { sameConversation } from '../task-membership.js';

/** a label in the place of a conversation's key, as the hub writes the place of its lead (../team-labels.js PLACE) */
export const PLACE = 'label:';
export const placeOf = (lid) => `${PLACE}${lid}`, lidIn = (key) => (String(key || '').startsWith(PLACE) ? key.slice(PLACE.length) : null);
const list = (l) => (Array.isArray(l) ? l : []);
/** …as the tree asks for them. `led`: the team's record in GET /api/tasks */
export const treeIn = (led) => ({ lead: (led && led.lead) || null, labels: list(led && led.labels).map((l) => ({ ...l, up: l.up || null })) });
/** under which label one stands | null. One that was put away holds nobody */
export const lidOf = (led, key) => { const r = list(led && led.members).find((m) => m.lid && sameConversation(m.key, key)); return r && list(led.labels).some((l) => l.id === r.lid && !l.away) ? r.lid : null; };
/** the label that one is in charge of | null */
export const ledBy = (led, key) => list(led && led.labels).find((l) => !l.away && l.lead && sameConversation(l.lead, key)) || null;

/**
 * THE LABELS AS THEY ARE SHOWN → { labels, alone }: each behind the one it stands below, in the order they were made, which stands still: { …l, here: who stands under it, whoever is in charge first, all: those below it too, kids: the ids right below it, depth: 0 at the top }; `alone`: whoever is under none.
 * `members`: [{ key, lead, lid }], in the order of the team
 */
export function labelsOf(led, members) {
  const T = treeIn(led), living = inOrder(T), by = new Map(living.map((l) => [l.id, []])), alone = []; for (const m of members) if (!m.lead) (by.get(m.lid) || alone).push(m);
  const first = (l, a) => !!l.lead && sameConversation(a.key, l.lead), here = (l) => [...by.get(l.id)].sort((a, b) => first(l, b) - first(l, a));
  return { alone, labels: living.map((l) => ({ ...l, here: here(l), all: living.filter((x) => isIn(T, x.id, l.id)).flatMap(here), kids: kidsOf(T, l.id).map((x) => x.id), depth: depthOf(T, l.id) - 1 })) };
}
/** below which one may be put: below none that stands in it, and not where it is */
export const placesFor = (led, l) => { const T = treeIn(led); return inOrder(T).filter((x) => !isIn(T, x.id, l.id)).map((x) => x.id); };
/** those above a label, the highest first, itself last. `of(id)`: a label | null */
export const pathOf = (l, of) => { const out = []; for (let x = l; x && !out.includes(x); x = x.up ? of(x.up) : null) out.unshift(x); return out; };
/** the tasks that lie in a label, or below it. `tasks`: ./team-tasks-model.js standing */
export const tasksIn = (led, lid, tasks) => { const T = treeIn(led); return tasks.filter((x) => x.lid && isIn(T, x.lid, lid)); };
/** WHO GIVES OUT WHAT LIES THERE WITH NOBODY: whoever is in charge nearest above (the label itself first), else whoever leads the team | null. The hub tells that one and nobody else (src/server/team-tasks.js givesOut). `l`: a label | null; `c`: ./team-cast.js castOf */
export const givesOut = (c, l) => (l ? pathOf(l, c.of) : []).reverse().map((x) => x.lead && c.who(x.lead)).find((m) => m && !m.away) || c.lead || null;
export { TOP };
