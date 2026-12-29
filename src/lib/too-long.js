import { overBound } from '../task-context.js'; // PURE: a Task Group's bounds, the store's own
import { t, tc } from './i18n.js';
import { showToast } from './utils.js';

/**
 * WORDS PAST THEIR BOUND (r19123): a Task Group's words were cut to their bound by the hub, and the answer was a plain success. The page counts
 * before it sends: past the bound nothing goes, the text stays in its box, and a line under the box says by how much, from the letter that is
 * too many to the one that is not. The hub refuses the same by name (too_long); an import cuts what its FILE holds and says what (cutWords).
 */

const said = (o) => (o ? t('Too long by {over}: at most {max} characters here. Nothing was sent; what you wrote stays in its box', { over: o.over, max: o.max }) : '');
/** what is said of `text` past the bound of `field` · '' within it */
export const overWords = (field, text) => said(overBound(field, text));
/** …and of the hub's own refusal (its answer: max, chars) */
export const refusedLong = (d) => said({ max: Number(d.max) || 0, over: (Number(d.chars) || 0) - (Number(d.max) || 0) });

/** the line under `box` → { el, say, stops }: `say` looks again (words the chrome put there), `stops()` = true where nothing may be sent, said.
 *  `texts` = what the box sends, where that is not its text as one */
export function boundLine(box, field, texts = () => [box.value]) {
  const el = document.createElement('div');
  el.className = 'task-too-long'; el.setAttribute('role', 'status');
  const say = () => { const words = texts().map((x) => overWords(field, x)).find(Boolean) || ''; if (el.textContent !== words) el.textContent = words; el.hidden = !words; if (words) box.setAttribute('aria-invalid', 'true'); else box.removeAttribute('aria-invalid'); return words; };
  box.addEventListener('input', say); say();
  return { el, say, stops: () => { const words = say(); if (words) showToast(words, { type: 'error' }); return !!words; } };
}

const PLACE = { title: () => t('Name'), objective: () => t('Description / standing instructions'), note: () => tc('tab', 'Activity log'), backlogItem: () => t('Backlog'), detail: () => t('Details'), reason: () => t('Reason') };
for (const f of ['rowNote', 'rowPath', 'keyName', 'keys', 'rows']) PLACE[f] = () => t('Context table');
/** what an import cut (the answer's cutByFile / cutByFileCount) in words · '' for nothing */
export function cutWords(d) {
  const cut = Array.isArray(d && d.cutByFile) ? d.cutByFile : []; if (!cut.length) return '';
  const list = cut.slice(0, 5).map((c) => `${c.group}: ${PLACE[c.field] ? PLACE[c.field]() : c.field}${c.id ? ` ${c.id}` : ''} (${c.chars} → ${c.max})`).join('; ');
  return t('Longer in the file than a Task Group holds, and cut ({n}): {list}', { n: Number(d.cutByFileCount) || cut.length, list: list + (cut.length > 5 ? '…' : '') });
}
