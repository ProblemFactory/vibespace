// WHAT ONE OF A TEAM IS TOLD OF THE TEAM'S MATERIAL BY ITSELF, ON THE TEAM'S OWN PAGE (row B-5418; the owner's word on teams, 主开发 r18278, lane bl-design): the form behind «Automatic context…».
// The hub says which rows there are and what was chosen (GET /api/teams/:id/told) and keeps the choice (POST), over the stamp of what was read (src/server/team-tells.js).
//   THREE PICKS: all of it, some rows, nothing by itself. The ticks of the second stay as they are while another is looked at.
//   CHANGED ELSEWHERE MEANWHILE, nothing is saved: what was picked here stays, with what stands now beside it, and the next press of Save saves over that.
import { createModalShell, escHtml, fetchJson, showToast } from './utils.js';
import { lateFocus, startNow } from './late-focus.js';
import { t } from './i18n.js';
import { teamNo } from './team-words.js';
import { inTurn, savePress } from './team-managing.js';
import { keysOf } from '../team-record.js';

const list = (l) => (Array.isArray(l) ? l : []);
/** the form of what stands: { k: 'all' | 'only' | 'off', ids: [the rows that are ticked] }. With no choice of rows every row is ticked, so one starts from what it is told now */
export const formOfTold = (choice, rows) => { const has = rows.map((r) => r.k); return { k: !choice ? 'all' : choice.off ? 'off' : 'only', ids: choice && choice.only ? has.filter((k) => choice.only.includes(k)) : has }; };
/** …and what it asks the hub to keep */
export const toldFrom = (form) => (form.k === 'all' ? null : form.k === 'off' ? { off: true } : { only: form.ids });
const same = (a, b) => JSON.stringify(toldFrom(a)) === JSON.stringify(toldFrom(b));
/** THE FORM ON WHAT STANDS NOW (`now`), `mine` as the person left it and `was` as it was drawn (null: a save of this pick was overtaken already, so it is the person's whatever stood) → { form, beside }: untouched it is what stands; else it stays, less the rows that went (one that moved to another table is ticked there), and `beside` it goes what stands where that is another */
export function toldAgain(mine, was, now, rows) { if (!mine || (was && same(mine, was))) return { form: { ...now }, beside: null }; const on = keysOf({ only: mine.ids }, rows), form = { k: mine.k, ids: rows.map((r) => r.k).filter((k) => on.includes(k)) }; return { form, beside: same(form, now) ? null : now }; }
/**
 * THE FORM BEHIND AN ANSWER OF THE HUB. `s`: { form, read, overtaken } before it; `no`: a Save was refused, for another choice stands now → { rows, stamp, form, beside, read, overtaken }. A form that nobody touched shows what stands, however often that
 * changed; `overtaken`: what the person picked is the person's at the next answer as well, though it be what stood before
 */
export function toldNext(s, a, { no = false } = {}) {
  const rows = list(a.rows), now = formOfTold(a.choice, rows), next = toldAgain(s.form, s.overtaken ? null : s.read, now, rows);
  return { rows, stamp: a.stamp, ...next, read: now, overtaken: no && !same(next.form, now) };
}
/** what is to be said of one beside its line, '' = nothing (`told`: as GET /api/teams/:id says it) */
export const toldWords = (told) => (told === 'none' ? t('No team context is provided automatically.') : told === 'some' ? t('Only the selected items of the team’s context table are provided automatically.') : '');

const NO = {
  list_changed: () => t('Not saved: this was changed elsewhere in the meantime. Your changes are kept, with the current values shown next to them. Check them and save again.'),
  went_on: () => t('Not saved: this window was cleared and now continues as another conversation of this team. Change the setting there.'),
  on_lead: () => t('Not saved: this member is the lead now, and the lead always gets everything.'),
};

/** THE FORM. `member`: its key; `name`: as the page calls it; `moved()`: something was changed, the page reads the team again */
export async function askTold({ teamId, member, name, moved }) {
  const url = `/api/teams/${encodeURIComponent(teamId)}/told`; let read = null, rows = [], form = null, stamp = null, beside = null, overtaken = false;   // `read`: the form as it was drawn from the hub; `beside`: what stands there where the pick here is another
  const dirty = () => !!form && !same(form, read), press = savePress(inTurn(), saves, dirty), save = () => press(startNow());   // (pressed twice: the second takes what was ticked since behind the first, as in the form of the rights)
  // not the subject: name — how the page calls that member (asked again for the same member it is raised as it stands)
  const { body, close, raised, ready } = createModalShell({ id: 'team-told', key: `${teamId} ${member}`, title: t('Automatic context for “{name}”', { name }), minWidth: 'min(560px, 94vw)', escapeToClose: true, unsaved: { isDirty: dirty, save: () => save() }, kind: 'form' });
  if (raised) return; if (!(await ready)) return; body.classList.add('team-r', 'team-l');

  /** an answer of the hub: which rows there are now, and what stands */
  const take = (a, o) => { ({ rows, stamp, form, beside, read, overtaken } = toldNext({ form, read, overtaken }, a, o)); };
  const standing = () => t('Now: {value}', { value: beside.k === 'all' ? t('Everything') : beside.k === 'off' ? t('Not provided automatically') : rows.filter((r) => beside.ids.includes(r.k)).map((r) => r.path).join(', ') || t('no items of the context table') });
  const pick = (k, words, hint) => `<label class="team-l-pick"><input type="radio" name="team-told" value="${k}"${form.k === k ? ' checked' : ''}><span>${escHtml(words)}<span class="ns-lab-hint">${escHtml(hint)}</span></span></label>`;
  const rowHtml = (r) => `<label class="team-r-tick"><input type="checkbox" data-id="${escHtml(r.k)}"${form.ids.includes(r.k) ? ' checked' : ''}><span><span class="team-l-path">${escHtml(r.path)}</span>${r.note ? ` <span class="ns-lab-hint">${escHtml(r.note)}</span>` : ''}${r.from ? ` <span class="ns-lab-hint">${escHtml(t('from “{name}”', { name: r.from.title }))}</span>` : ''}</span></label>`;
  const rowsHtml = () => (form.k !== 'only' ? '' : `${rows.map(rowHtml).join('')}${rows.length && form.ids.length ? '' : `<span class="team-r-none">${escHtml(rows.length ? t('No items selected, so nothing of the context table is provided.') : t('The team’s context table is empty.'))}</span>`}`);
  function draw(since) {
    const held = body.contains(document.activeElement);
    body.innerHTML = `<div class="team-l-picks" role="radiogroup" aria-label="${escHtml(t('Automatic context'))}">${pick('all', t('Everything'), t('team description, context table, and activity log, like every member'))}${pick('only', t('Selected items only'), t('team description and activity log are included; items added later are not'))}<div class="team-l-rows">${rowsHtml()}</div>${pick('off', t('Not provided automatically'), t('still receives messages and knows its lead, and can look things up itself'))}</div>${beside ? `<div class="team-r-now">${escHtml(standing())}</div>` : ''}<p class="team-w-hint">${escHtml(t('Takes effect from the next message.'))}</p><div class="dialog-buttons"><button type="button" class="agent-btn" data-shut>${escHtml(t('Cancel'))}</button><button type="button" class="btn-create" data-save>${escHtml(t('Save'))}</button></div>`;
    if (held) lateFocus({ focus: () => body.querySelector('[data-save]').focus({ preventScroll: true }) }, { win: { content: body }, since });
  }
  async function saves(since) {
    if (!form) return false; const sent = { k: form.k, ids: [...form.ids] };
    const a = await fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member, choice: toldFrom(sent), base: stamp }) }); if (a && a.ok) { read = sent; stamp = a.stamp; beside = null; overtaken = false; moved(); if (dirty()) draw(since); return true; }   // (what was ticked while it was on its way is not saved yet: the form stays)
    const other = !!a && a.code === 'list_changed'; if (other) { take(a, { no: true }); draw(since); } showToast(other && !overtaken ? t('This was changed elsewhere. The form now shows the current values.') : a && Object.hasOwn(NO, a.code) ? NO[a.code]() : teamNo(a), { type: 'error' }); moved(); return false;
  }
  body.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.matches('[data-shut]')) close(); else if (b.matches('[data-save]')) save().then((done) => { if (done && !dirty()) close(); }); });
  body.addEventListener('change', (e) => {
    const x = e.target; if (x.name === 'team-told') { form.k = x.value; body.querySelector('.team-l-rows').innerHTML = rowsHtml(); return; } if (x.dataset.id === undefined) return;
    form.ids = rows.map((r) => r.k).filter((k) => (k === x.dataset.id ? x.checked : form.ids.includes(k))); const none = body.querySelector('.team-l-rows .team-r-none'); if (!!none === !form.ids.length) return; body.querySelector('.team-l-rows').innerHTML = rowsHtml(); body.querySelector(`[data-id="${CSS.escape(x.dataset.id)}"]`)?.focus();
  });
  body.innerHTML = `<div class="empty-hint" role="status">${escHtml(t('Loading…'))}</div>`; const since = startNow(), a = await fetchJson(`${url}?member=${encodeURIComponent(member)}`);
  if (!a || !a.ok) { showToast(teamNo(a), { type: 'error' }); close(); return; } take(a); draw(since);
}
