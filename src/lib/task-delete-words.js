// row B-96a4 (主开发 r15843 / r15860, lane bl-fleet) — THE DELETE OF A TASK GROUP, AS THE PAGE ASKS AND SAYS IT: the one question (what the
// group was allowed goes with it; the places that keep its sessions out may let them in again) and a refused delete's words. Words over
// t() only; the counts are the hub's own, asked at the press (GET /api/tasks/:id/rights), and a hub that cannot tell is said without a count.
// And how a grant names a group it can no longer be given to: an archived or a deleted one (goneGroupWords, at the end).
import { t } from './i18n.js';
import { GROUP_KINDS } from '../may-use-model.js';

/** the kinds under the names their own windows carry */
const KIND_WORD = { channels: () => t('Channels'), storage: () => t('Storage'), browser: () => t('Browser'), vault: () => t('Vault'), keys: () => t('Automation keys'), connections: () => t('Connections'), exits: () => t('Machines'), windows: () => t('Shared windows') };

/** what is counted by kind, each under its name */
export const kindsLine = (kinds) => GROUP_KINDS.filter((k) => (kinds || {})[k] > 0).map((k) => `${KIND_WORD[k]()} ${kinds[k]}`).join(' · ');

/** the confirm's sentences, one line each: the one it always was, then only what applies. `team`: what stays of a team, and where (the Usage window goes on with its row, src/task-groups.js _keepsGone). `rights` = the hub's answer (src/may-use-model.js
 *  groupRightsCount), or null (not reached) */
export function deleteLines(title, rights, { team = false } = {}) {
  const lines = [t('Delete "{title}"? Sessions will not be deleted.', { title }), ...(team ? [t('Its name and what it used stay in the Usage window. The name can be taken away there.')] : [])];
  if (!rights || rights.unknown || !rights.kinds) return [...lines, t('What this group was allowed goes with it. A place that leaves the group out may let its sessions in again.')];
  const list = kindsLine(rights.kinds), n = Number(rights.leftOut) || 0;
  if (list) lines.push(t('What this group was allowed goes with it: {list}. A new group starts with nothing, also under the same name.', { list }));
  if (rights.above > 0) lines.push(t('What its parent groups are allowed may no longer reach its sessions.'));
  if (n > 0) lines.push(n === 1 ? t('One place keeps its sessions out because of this group. They may be let in there again.') : t('{n} places keep its sessions out because of this group. They may be let in there again.', { n }));
  if (rights.childGroups > 0) lines.push(t('The same goes for the sessions of its child groups.'));
  return lines;
}

/** THE ONE QUESTION before a delete, and then the delete: `rightsOf(id, signal)` asks the hub at the press and is waited for `boundMs` at
 *  most (a hub that does not answer is said without a count); `sure(lines)` → true for yes; `remove(id)` · `isTeam(task)`: what stays of a team is said of one. One question at a time: a press
 *  while it is open does nothing, a press after its answer asks anew, whatever the delete itself is still waiting for. */
export function deleteAsker({ rightsOf, sure, remove, isTeam = () => false, boundMs = 2000 }) {
  let open = false;
  return async (task) => {
    if (!task || open) return;
    open = true; let yes = false; const stop = new AbortController(), bound = setTimeout(() => stop.abort(), boundMs);
    try { const rights = await rightsOf(task.id, stop.signal); clearTimeout(bound); yes = await sure(deleteLines(task.title, rights, { team: isTeam(task) })) === true; }
    finally { clearTimeout(bound); open = false; }
    if (yes) await remove(task.id);
  };
}

/** a delete the hub refused over what the group was allowed, or its archived log → its sentence, null for any other refusal */
const REFUSED = {
  TASK_RIGHTS_PART: (why) => t('This Task Group was not deleted. It has lost what it was allowed, except its two-step codes. Delete it again to finish. ({why})', { why }),
  TASK_RIGHTS_UNSAVED: (why) => t('This Task Group was not deleted yet. What it was allowed is taken back, but that is not saved yet. Delete it again to finish. ({why})', { why }),
  TASK_RIGHTS_GONE: (why) => t('This Task Group was not deleted: Task Groups cannot be read right now. What the group was allowed has been taken back already. Delete it again once they can be read. ({why})', { why }),
  TASK_ARCHIVE_KEPT: (why) => t('This Task Group was not deleted: its old Activity log could not be removed. What the group was allowed has been taken back already. Delete it again to finish. ({why})', { why }),
  TASK_RIGHTS_KEPT: (why, cause) => (cause === 'store_unreadable'
    ? t('This Task Group was not deleted and nothing has changed: the file that holds what agents may use cannot be read. Repair it, restart VibeSpace, then delete the group. ({why})', { why })
    : t('This Task Group was not deleted and nothing has changed: VibeSpace could not take back what it was allowed. Try again later. ({why})', { why })),
};
export function deleteRefusedText(d) {
  const say = d && Object.hasOwn(REFUSED, String(d.code)) ? REFUSED[d.code] : null;
  return say ? say(String(d.why || d.code), d.cause || null) : null;
}

/** row B-96a4 — A STORED TASK GROUP THE ROSTER DOES NOT OFFER, in the words rowToPick draws it by: an ARCHIVED one by its name, said as
 *  archived (it gives nothing any more and still leaves its sessions out, so its ✕ is how a person lets them in), any other «a deleted Task
 *  Group». `from` = the app (the sidebar's list) or the hub's subjects ({archived: [{subject, name}]}, conversationSubjects). */
export const archivedNamed = (name) => `${name} ${t('(archived)')}`;
export function goneGroupWords(from) {
  const listed = () => (from && Array.isArray(from.archived) ? from.archived.map((g) => ({ id: String(g.subject).replace(/^group:/, ''), title: g.name })) : ((from && from.sidebar && from.sidebar._tasks) || []).filter((g) => g && g.archived));
  return { deletedGroup: t('a deleted Task Group'), archivedGroup: (id) => { const g = listed().find((x) => String(x.id) === String(id)); return g ? archivedNamed(g.title || g.name || g.id) : null; } };
}
/** the hub's subjects as names: the running conversations (`pages`: the copies, by their pages' names), the Task Groups it offers, and the archived ones a grant can still name */
export const subjectsNamed = (subjects) => { const s = subjects || {}; return [...(s.sessions || []), ...(s.pages || []), ...(s.groups || []), ...(s.archived || []).map((g) => ({ ...g, name: archivedNamed(g.name) }))]; };
