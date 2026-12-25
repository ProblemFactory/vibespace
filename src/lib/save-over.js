// A FORM SAVED OVER THE LIST IT READ (rows B-acf4, B-708a) — what the forms that save «who may» or «what may» whole share on the page. The law is PURE src/list-stamp.js: the form sends the
// stamp of what it read; where that was changed elsewhere meanwhile the hub refuses (`list_changed`), nothing is written, the form reads again, shows what stands and keeps what the person
// changed in it, with what stands beside it. Each form does its own reading and drawing; here are its words and its one Save at a time.
import { t } from './i18n.js';
import { showToast } from './utils.js';
import { lateFocus, startNow } from './late-focus.js';   // B-c87d: a focus after an await
import { personDialogOf } from './form-yield.js';

const el = (cls, text = null) => { const e = document.createElement('div'); e.className = cls; if (text != null) e.textContent = text; return e; };
/** …of a Save that wrote nothing, where no form is left to look at */
export const NOT_SAVED = () => t('This was changed somewhere else while this window was open, so nothing was saved.');
const CHANGED_WORDS = () => t('This was changed somewhere else while this window was open, so nothing was saved. The form now shows the current values. What you changed here is kept, with the current value next to it. Check it, then press Save again.');
/** the line under a field's heading: what stands now, where the person's pick is another (主开发 r16986) */
export const nowLine = (words) => el('vw-ak-hint vw-ak-nowline', t('Now: {value}', { value: words }));
/** whom a stored row names, in words, for that line: `read` = its picker keys (principal-picker-model rowToPick), `nameOf(key)` = a name as the form draws it; a group marked so is said with it */
export const whoNow = (read, nameOf) => { const who = read.selected.map((k) => ((read.only || []).includes(k) ? `${nameOf(k)} (${t('this group only')})` : nameOf(k))).join(', ') || t('Nobody'); return read.except.length ? t('{who} — except {except}', { who, except: read.except.map(nameOf).join(', ') }) : who; };
/** the rows a picker is drawn from again: the roster, whom the stored row names beyond it (`extra`), and whoever `picks` still names that only the picker before this one knew */
export function rowsAgain(roster, extra, before, picks) {
  const out = [...roster, ...extra.filter((x) => !roster.some((r) => String(r.key) === String(x.key)))], have = new Set(out.map((r) => String(r.key))), want = new Set([...picks.selected, ...picks.except].map(String));
  return [...out, ...(before ? before.knownRows() : []).filter((r) => want.has(String(r.key)) && !have.has(String(r.key)))];
}
/** ONE SAVE AT A TIME: pressed again while it is on its way (its answer, and the reading after a refusal), it is the same Save: two would carry one stamp, and the second be told that somebody changed the list. `act`
 *  is handed the press it began with (B-c87d). `reads()` = the parts of the form the Save reads: while it is on its way they take no press and no key, else a tick changed after they were read
 *  went with the form, under «Saved» (row B-708a) */
export const oneSave = (act, reads = () => []) => { let on = null; return () => { if (on) return on; const parts = reads(); for (const n of parts) n.inert = true; return (on = act(startNow()).finally(() => { on = null; for (const n of parts) n.inert = false; })); }; };
/** The Save button's press. The second click of a double one is none: the form may have been drawn anew between the two, and nobody has read it yet */
export const onePress = (act) => (e) => { if (!(e && e.detail > 1)) act(); };
/** the sentence at the form's head (hidden until a Save was refused) → { node, left(), say(since) }. `left`: the person closed the form before the refusal came (`live`: the shell's own word): said that nothing
 *  was saved, and nothing is drawn. Said after a Save out of «You have unsaved changes», that sheet goes: it lies over the form that is to be read. The sentence takes the focus: an Enter still held, or
 *  pressed twice, does not press Save again over what nobody has read. Through the late-focus door (`since`: the press of that Save): somebody who works elsewhere by then keeps the keyboard */
export function changedLine(body, live) {
  const node = el('vw-ak-changed'); node.setAttribute('role', 'alert'); node.tabIndex = -1; node.hidden = true;
  return { node, left() { if (live()) return false; showToast(NOT_SAVED(), { type: 'error' }); return true; }, say(since) { node.textContent = CHANGED_WORDS(); node.hidden = false; body.scrollTop = 0; showToast(node.textContent, { type: 'error' }); body.parentNode?.querySelector('.dialog-unsaved-keep')?.click(); const root = personDialogOf(body); lateFocus(node, { win: { content: root, element: root?.closest('.window') }, since }); } };
}
