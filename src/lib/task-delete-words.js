// row B-96a4 (主开发 r15843 / r15860, lane bl-fleet) — WHAT THE DELETE OF A TASK GROUP SAYS: the confirm's sentences (what the group was allowed
// goes with it; the places that leave it out let its sessions in again) and a refused delete's. Words over t() only; the counts are the
// hub's own, asked at the press (GET /api/tasks/:id/rights), and a hub that cannot tell is said without a count.
import { t } from './i18n.js';
import { GROUP_KINDS } from '../may-use-model.js';

/** the kinds under the names their own windows carry */
const KIND_WORD = { channels: () => t('Channels'), browser: () => t('Browser'), vault: () => t('Vault'), keys: () => t('Automation keys'), connections: () => t('Connections'), exits: () => t('Machines'), windows: () => t('Shared windows') };

/** the confirm's sentences, one line each: today's, then only what applies. `rights` = the hub's answer, or null (not reached) */
export function deleteLines(title, rights) {
  const lines = [t('Delete "{title}"? Sessions will not be deleted.', { title })];
  if (!rights || rights.unknown || !rights.kinds) return [...lines, t('What this group was allowed goes with it.')];
  const list = GROUP_KINDS.filter((k) => rights.kinds[k] > 0).map((k) => `${KIND_WORD[k]()} ${rights.kinds[k]}`).join(' · '), n = Number(rights.leftOut) || 0;
  if (list) lines.push(t('What this group was allowed goes with it: {list}. A new group starts with nothing, also under the same name.', { list }));
  if (n > 0) lines.push(n === 1 ? t('One place leaves this group out. Its sessions may be let in there again.') : t('{n} places leave this group out. Its sessions may be let in there again.', { n }));
  return lines;
}

/** a delete the hub refused because it could not take back what the group was allowed → its sentence, null for any other refusal */
export function deleteRefusedText(d) {
  if (!d || (d.code !== 'TASK_RIGHTS_KEPT' && d.code !== 'TASK_RIGHTS_PART')) return null;
  const why = String(d.why || d.code);
  return d.code === 'TASK_RIGHTS_PART' ? t('This Task Group was not deleted. It has lost what it was allowed, except its two-step codes. Delete it again to finish. ({why})', { why })
    : t('This Task Group was not deleted and nothing has changed: VibeSpace could not take back what it was allowed. Try again in a few minutes. ({why})', { why });
}
