// relogin-ask.js — A HELD SIGN-IN's QUESTION ON THE PAGE (2.369.468): its lines on the account's row, the same two answers in the row's ⋯ menu, and what each press does, wherever it is pressed (the row,
// the menu, «For you»). The words: src/relogin-words.js. THE RULE (test-ui-fit ⑧, test-signin-again-chrome §7): a question of a row, and its presses, stand on lines of their own under the row, wrapped, whole at every width —
// never inside a line that is cut (.acct-key-line, .acct-key-tail, .acct-extra-soft), where a panel 480 px wide drew the question and neither of its answers.
import { t } from './i18n.js';
import { escHtml, fetchJson, showToast } from './utils.js';
import { ANSWERS, ANSWER_REFUSALS, BACK_REFUSALS, NOTHING_BACK, TAKE_BACK, UNUSED_WORDS, askWords, doneWords } from '../relogin-words.js';

const say = (w) => escHtml(t(w.key, w.params));
/** the question under the row: both sides, the state meanwhile, the two answers. '' when the row asks nothing */
export function reloginAskHtml(a) {
  const q = a && a.reloginAsk;
  if (!q) return '';
  const press = (p) => `<button type="button" class="agent-btn acct-row-press acct-relogin-answer" data-relogin-answer="${p.answer}" data-relogin-ask="${escHtml(a.id)}" data-asked="${escHtml(String(q.at || ''))}" title="${escHtml(t(p.title))}">${escHtml(t(p.label))}</button>`;
  return `<div class="acct-row-ask acct-relogin-ask" role="group"><span class="acct-row-q">${say(askWords(q))}</span> <span class="acct-row-meanwhile">${escHtml(t(UNUSED_WORDS))}</span><span class="acct-row-presses">${ANSWERS.map(press).join('')}</span></div>`;
}
/** …and what was answered, for a day, with the press that takes it back */
export function reloginDoneHtml(a) {
  const d = a && !a.reloginAsk && a.reloginDone;
  if (!d) return '';
  return `<div class="acct-row-ask acct-relogin-done"><span class="acct-row-said">${say(doneWords(d))}</span><span class="acct-row-presses"><button type="button" class="agent-btn acct-row-press acct-relogin-back" data-relogin-back="${escHtml(a.id)}" title="${escHtml(t(TAKE_BACK.title))}">${escHtml(t(TAKE_BACK.label))}</button></span></div>`;
}
const out = new Set();   // the rows with a press under way: one at a time (r2734 (e))
const once = async (id, press) => { if (out.has(id)) return false; out.add(id); try { return await press(); } finally { out.delete(id); } };
const post = (id, door, body) => fetchJson(`/api/accounts/${encodeURIComponent(id)}/${door}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }).catch(() => null);

/** the answer, from wherever it is pressed → whether the question is over. The row says what was done; a toast says it to a page that shows no row */
export const answerRelogin = (id, answer, { name = '', at = null } = {}) => once(id, async () => {   // `at`: the question the press stood on
  const r = await post(id, 'relogin-answer', { answer, ...(at ? { at: Number(at) } : {}) });
  if (r && r.success && r.outcome === 'same') showToast(t('Kept on “{name}”.', { name: r.account?.name || name }));
  else if (r && r.success && r.outcome === 'split') showToast(t('Saved as the new row “{new}”.', { new: r.account?.name || '' }));
  else if (r && r.success) showToast(t('Nothing is waiting on “{name}” any more.', { name }));
  else showToast((r && ANSWER_REFUSALS[r.code] && t(ANSWER_REFUSALS[r.code], { name: r.keptName || name })) || r?.error || t('Could not save the answer'), { type: 'error' });
  return !!(r && r.success);
});
/** the answer taken back: the row asks again, or says why it does not */
export const takeBackRelogin = (id, { name = '' } = {}) => once(id, async () => {
  const r = await post(id, 'relogin-back');
  if (r && r.success && r.outcome === 'ask') return true;   // the question stands on the row again: that is the answer
  const why = r && BACK_REFUSALS[r.code];
  showToast(why ? t(why, { name: r.into?.name || r.keptName || name }) : r && r.success ? t(NOTHING_BACK) : (r?.error || t('Could not save the answer')), { type: 'error', duration: 8000 });
  return false;
});
/** the row's ⋯ menu while it asks: the same two answers first; while it says what was answered: the way back */
export function reloginMenuItems(a, refresh) {
  if (a && a.reloginAsk) return ANSWERS.map((p) => ({ label: t(p.label), title: t(p.title), action: () => answerRelogin(a.id, p.answer, { name: a.name, at: a.reloginAsk.at }).then(() => refresh?.()) }));
  return a && a.reloginDone ? [{ label: t('Take back the last answer'), title: t(TAKE_BACK.title), action: () => takeBackRelogin(a.id, { name: a.name }).then(() => refresh?.()) }] : [];
}
/** a click inside a row: true when it was one of these presses */
export function reloginPress(e, a, refresh) {
  const answer = e.target.closest?.('[data-relogin-answer]'), back = e.target.closest?.('[data-relogin-back]');
  if (answer) { answerRelogin(answer.dataset.reloginAsk || a?.id, answer.dataset.reloginAnswer, { name: a?.name || '', at: answer.dataset.asked }).then(() => refresh?.()); return true; }
  if (back) { takeBackRelogin(back.dataset.reloginBack || a?.id, { name: a?.name || '' }).then(() => refresh?.()); return true; }
  return false;
}
