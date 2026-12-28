// WHAT ONE OF A TEAM IS TOLD OF THE TEAM'S MATERIAL BY ITSELF, ON THE TEAM'S OWN PAGE (row B-5418; the owner's word on teams, 主开发 r18278, lane bl-design): the form behind «What it is told…».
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
export const toldWords = (told) => (told === 'none' ? t('It is not told the team’s material automatically.') : told === 'some' ? t('Of the team’s Context table it is told automatically only the rows that were picked.') : '');

const NO = {
  list_changed: () => t('This was changed somewhere else meanwhile, so nothing was saved. What you changed here is kept, with what stands now beside it. Look at it, then press Save again.'),
  went_on: () => t('Its window was cleared meanwhile and goes on as another conversation of this team. Nothing was saved: choose it there.'),
  on_lead: () => t('It leads the team by now, and the lead is told everything. Nothing was saved.'),
};

/** THE FORM. `member`: its key; `name`: as the page calls it; `moved()`: something was changed, the page reads the team again */
export async function askTold({ teamId, member, name, moved }) {
  const url = `/api/teams/${encodeURIComponent(teamId)}/told`; let read = null, rows = [], form = null, stamp = null, beside = null, overtaken = false;   // `read`: the form as it was drawn from the hub; `beside`: what stands there where the pick here is another
  const dirty = () => !!form && !same(form, read), press = savePress(inTurn(), saves, dirty), save = () => press(startNow());   // (pressed twice: the second takes what was ticked since behind the first, as in the form of the rights)
  // not the subject: name — how the page calls that member (asked again for the same member it is raised as it stands)
  const { body, close, raised, ready } = createModalShell({ id: 'team-told', key: `${teamId} ${member}`, title: t('What “{name}” is told automatically', { name }), minWidth: 'min(560px, 94vw)', escapeToClose: true, unsaved: { isDirty: dirty, save: () => save() }, kind: 'form' });
  if (raised) return; if (!(await ready)) return; body.classList.add('team-r', 'team-l');

  /** an answer of the hub: which rows there are now, and what stands */
  const take = (a, o) => { ({ rows, stamp, form, beside, read, overtaken } = toldNext({ form, read, overtaken }, a, o)); };
  const standing = () => t('Now: {value}', { value: beside.k === 'all' ? t('Everything') : beside.k === 'off' ? t('Nothing automatically') : rows.filter((r) => beside.ids.includes(r.k)).map((r) => r.path).join(', ') || t('no row of the table') });
  const pick = (k, words, hint) => `<label class="team-l-pick"><input type="radio" name="team-told" value="${k}"${form.k === k ? ' checked' : ''}><span>${escHtml(words)}<span class="ns-lab-hint">${escHtml(hint)}</span></span></label>`;
  const rowHtml = (r) => `<label class="team-r-tick"><input type="checkbox" data-id="${escHtml(r.k)}"${form.ids.includes(r.k) ? ' checked' : ''}><span><span class="team-l-path">${escHtml(r.path)}</span>${r.note ? ` <span class="ns-lab-hint">${escHtml(r.note)}</span>` : ''}${r.from ? ` <span class="ns-lab-hint">${escHtml(t('from “{name}”', { name: r.from.title }))}</span>` : ''}</span></label>`;
  const rowsHtml = () => (form.k !== 'only' ? '' : `${rows.map(rowHtml).join('')}${rows.length && form.ids.length ? '' : `<span class="team-r-none">${escHtml(rows.length ? t('Nothing is ticked, so it is told no row of the table.') : t('The team’s Context table has no rows yet.'))}</span>`}`);
  function draw(since) {
    const held = body.contains(document.activeElement);
    body.innerHTML = `<div class="team-l-picks" role="radiogroup" aria-label="${escHtml(t('What it is told'))}">${pick('all', t('Everything'), t('what the team is about, its Context table and its log, like every member'))}${pick('only', t('Only what is ticked'), t('what the team is about and its log come along; a row that is added later is not told'))}<div class="team-l-rows">${rowsHtml()}</div>${pick('off', t('Nothing automatically'), t('it still gets messages and knows its lead, and it can look for itself'))}</div>${beside ? `<div class="team-r-now">${escHtml(standing())}</div>` : ''}<p class="team-w-hint">${escHtml(t('It holds from its next message on.'))}</p><div class="dialog-buttons"><button type="button" class="agent-btn" data-shut>${escHtml(t('Cancel'))}</button><button type="button" class="btn-create" data-save>${escHtml(t('Save'))}</button></div>`;
    if (held) lateFocus({ focus: () => body.querySelector('[data-save]').focus({ preventScroll: true }) }, { win: { content: body }, since });
  }
  async function saves(since) {
    if (!form) return false; const sent = { k: form.k, ids: [...form.ids] };
    const a = await fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member, choice: toldFrom(sent), base: stamp }) }); if (a && a.ok) { read = sent; stamp = a.stamp; beside = null; overtaken = false; moved(); if (dirty()) draw(since); return true; }   // (what was ticked while it was on its way is not saved yet: the form stays)
    const other = !!a && a.code === 'list_changed'; if (other) { take(a, { no: true }); draw(since); } showToast(other && !overtaken ? t('This was changed somewhere else meanwhile: the form shows now what stands.') : a && Object.hasOwn(NO, a.code) ? NO[a.code]() : teamNo(a), { type: 'error' }); moved(); return false;
  }
  body.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.matches('[data-shut]')) close(); else if (b.matches('[data-save]')) save().then((done) => { if (done && !dirty()) close(); }); });
  body.addEventListener('change', (e) => {
    const x = e.target; if (x.name === 'team-told') { form.k = x.value; body.querySelector('.team-l-rows').innerHTML = rowsHtml(); return; } if (x.dataset.id === undefined) return;
    form.ids = rows.map((r) => r.k).filter((k) => (k === x.dataset.id ? x.checked : form.ids.includes(k))); const none = body.querySelector('.team-l-rows .team-r-none'); if (!!none === !form.ids.length) return; body.querySelector('.team-l-rows').innerHTML = rowsHtml(); body.querySelector(`[data-id="${CSS.escape(x.dataset.id)}"]`)?.focus();
  });
  body.innerHTML = `<div class="empty-hint" role="status">${escHtml(t('Loading…'))}</div>`; const since = startNow(), a = await fetchJson(`${url}?member=${encodeURIComponent(member)}`);
  if (!a || !a.ok) { showToast(teamNo(a), { type: 'error' }); close(); return; } take(a); draw(since);
}
