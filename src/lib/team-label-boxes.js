// WHAT IS DONE WITH THE LABELS OF A TEAM (row B-5418; the owner's words of 2026-12-29 to 31): one is made, named, put below another, joined to one, taken away, somebody is put in charge of it, and conversations are put under it. Small boxes that open at the press that asked for them, in the panel (./team-panel.js) and over the members.
// IN EVERY CHOICE A LABEL IS DRAWN AS THE TAG THAT IT IS, AND A CONVERSATION WITH THE ICON OF ITS PROGRAM BEFORE ITS NAME (./team-cast.js). ONE PRESS DOES IT, and for some seconds the next one takes it back (./team-bits.js sayUndo): taken back is changed again, one more line in the book of decisions.
// THE HUB (src/routes/teams.js, src/server/team-labels.js), all under /api/teams/:id: POST …/labels { name, for, up } · PATCH …/labels/:label { name, for } | { up } | { lead } | { join } | { back } · DELETE …/labels/:label · POST …/label { members, to } | { members, name }. A box whose press was refused stays as it is, with what was typed in it.
import { enterSubmits } from './chat-enter-keys.js';
import { createPopover, escHtml, fetchJson, isTouchDevice, pressSays, showConfirmDialog, showContextMenu, showToast } from './utils.js';
import { t, tc } from './i18n.js';
import { num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { endAt, sayUndo } from './team-bits.js';
import { teamNo } from './team-words.js';
import { convHtml, membersWords, tagHtml, underWords } from './team-cast.js';
import { givesOut, placesFor } from './team-labels-model.js';

const FIND = 12;
/** what a box asks of the hub → its answer, or null and why not is said */
export const send = async (c, tail, body, method = 'POST') => { const r = await fetchJson(`/api/teams/${encodeURIComponent(c.id)}${tail}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (r && r.ok) return r; showToast(teamNo(r), { type: 'error' }); return null; };
const at = (lid) => `/labels/${encodeURIComponent(lid)}`, change = (c, lid, what) => send(c, at(lid), what, 'PATCH'), under = (c, keys, to) => send(c, '/label', { members: keys, to });
/** it is done, and said with the press that takes it back: `steps`, one after the other, and none behind one that was refused */
export const done = (words, then, steps) => { then(); sayUndo(words, async () => { for (const s of steps) if (!(await s())) break; then(); }); };
const title = (html) => `<div class="tl-scope">${html}</div>`, word = (w) => `<span>${escHtml(w)}</span>`, note = (w) => `<p class="tw-note">${escHtml(w)}</p>`;
/** the labels to choose among, each as the tag that it is, a step in below the one it stands below. `is`: where it is now (null: at the top, or under none), `top`: the word for that; `left(l)`: that one is not offered */
export const tags = (c, { is, top = '', left = () => false }) => { const line = (to, html, here, depth = 0) => `<button type="button" class="tl-pk1" data-to="${escHtml(to)}"${depth ? ` data-in="${Math.min(4, depth)}"` : ''}${here ? ' disabled' : ''}>${html}${here ? UI_ICONS.check : ''}</button>`; return `<div class="tl-tags">${c.labels.filter((l) => !left(l)).map((l) => line(l.id, tagHtml(l, { act: '' }), l.id === is, l.depth)).join('')}${top ? line('', `<span class="tw-dim">${escHtml(top)}</span>`, is === null) : ''}</div>`; };
/** a box, once: a press that opened it shuts it again. `on(to)`: what a choice does; it goes as it is done */
export function box(btn, cls, html, on) {
  const pop = createPopover(btn, `tw-pick tl-box ${cls}`); if (pop._closedByAnchor) return null; pop.innerHTML = html; let busy = false;
  if (on) pop.addEventListener('click', async (e) => { const b = e.target.closest('[data-to]'); if (!b || b.disabled || busy) return; busy = true; if (await on(b.dataset.to)) pop.remove(); busy = false; }); endAt(btn, pop); return pop;
}
export const focus = (pop, el) => { if (!isTouchDevice()) requestAnimationFrame(() => requestAnimationFrame(() => { if (pop.isConnected) { el.focus({ preventScroll: true }); el.select?.(); } })); };

/** ANOTHER LABEL FOR ONE, or none, or a new one. Of one that is in charge of its label it is said first that it is so no more */
export function askMove(btn, c, m, then) {
  const was = m.lid || null, led = m.charge, back = [() => under(c, [m.key], was), ...(led ? [() => change(c, led.id, { lead: m.key })] : [])];
  const goes = async (body, words) => { const r = await send(c, '/label', { members: [m.key], ...body }); if (r) done(words, then, [...back, ...(body.name && r.id && !c.of(r.id) ? [() => send(c, at(r.id), {}, 'DELETE')] : [])]); return r; };
  const pop = box(btn, 'tl-move', `${led ? note(t('This member is in charge of “{label}” and will no longer be after the move.', { label: led.name })) : ''}${tags(c, { is: was, top: tc('team', 'no label') })}<form class="tl-new1"><input type="text" maxlength="60" autocomplete="off" spellcheck="false" placeholder="${escHtml(t('New label'))}" aria-label="${escHtml(t('New label'))}"><button type="submit" class="agent-btn">${escHtml(tc('team', 'Create'))}</button></form>`, (to) => goes({ to: to || null }, to ? t('{name}: moved to “{label}”', { name: m.name, label: c.of(to).name }) : t('{name}: label removed', { name: m.name }))); if (!pop) return;
  const name = pop.querySelector('input'); let busy = false; pop.querySelector('form').addEventListener('submit', async (e) => { e.preventDefault(); const v = name.value.trim(); if (!v) return name.focus(); if (busy) return undefined; busy = true; if (await goes({ name: v }, t('{name}: moved to “{label}”', { name: m.name, label: v }))) pop.remove(); busy = false; return undefined; }); if (!c.labels.length) focus(pop, name);
}

/** WHAT LIES IN ONE THAT ENDS AND NOBODY HAS, and who gives it out from then on: the hub tells that one at once (src/server/team-tasks.js `givesOut`), so «it is yours to give out» stands only where nobody is there for it. `to`: under which it lies then (null: under none), undefined: one that is chosen here */
export function looseWords(c, l, to) {
  const n = c.loose(l.id); if (!n) return ''; if (to === undefined) return n === 1 ? t('1 unassigned task moves too and will be assigned by whoever is in charge there.') : t('{n} unassigned tasks move too and will be assigned by whoever is in charge there.', { n: num(n) });
  const m = givesOut(c, to), name = m && (m.lead ? t('the lead') : m.name); if (!m) return n === 1 ? t('1 task is unassigned. It stays in Tasks, for you to assign.') : t('{n} tasks are unassigned. They stay in Tasks, for you to assign.', { n: num(n) });
  return n === 1 ? t('1 task is unassigned. It stays in Tasks, for {name} to assign.', { name }) : t('{n} tasks are unassigned. They stay in Tasks, for {name} to assign.', { n: num(n), name });
}
/** THOSE WHO ARE TO STAND UNDER A LABEL, ticked among all that do not yet, each with where it stands now. Of one that is in charge of its label it is said that it is so no more */
export function askIn(btn, c, l, then) {
  const all = c.members.filter((m) => !m.lead && !m.away && m.lid !== l.id), ticked = new Set(), row = (m) => `<li><label><input type="checkbox" data-key="${escHtml(m.key)}"${ticked.has(m.key) ? ' checked' : ''}>${convHtml(m, { act: '' })}${m.lid && c.of(m.lid) ? tagHtml(c.of(m.lid), { act: '' }) : ''}</label></li>`, rows = (q) => all.filter((m) => m.name.toLowerCase().includes(q.toLowerCase())).map(row).join('') || `<li class="empty-hint">${escHtml(all.length ? t('Nothing found') : t('All members are already under this label'))}</li>`;
  const pop = box(btn, 'tk-give', `${title(`${word(tc('team', 'Add members to'))}${tagHtml(l, { act: '' })}`)}${all.length > FIND ? `<label class="tw-find">${UI_ICONS.search}<input type="text" autocomplete="off" spellcheck="false" placeholder="${escHtml(t('Search by name'))}" aria-label="${escHtml(t('Search by name'))}"></label>` : ''}<ul>${rows('')}</ul>${all.some((m) => m.lid && c.of(m.lid)) ? note(t('A member can have only one label. Members of another label are moved here.')) : ''}<div data-led></div><div class="tw-go"><button type="button" class="agent-btn primary" data-go></button></div>`); if (!pop) return; let busy = false;
  const ul = pop.querySelector('ul'), find = pop.querySelector('.tw-find input'), go = pop.querySelector('[data-go]'), why = pressSays(go, () => (ticked.size ? '' : all.length ? t('Select at least one member') : t('All members are already under this label'))), says = () => { why.refresh(); pop.querySelector('[data-led]').innerHTML = all.filter((m) => ticked.has(m.key) && m.charge).map((m) => note(t('{name} is in charge of “{label}” and will no longer be after the move.', { name: m.name, label: m.charge.name }))).join(''); go.textContent = ticked.size ? tc('team', 'Add {n}', { n: num(ticked.size) }) : tc('team', 'Add'); }; says();
  find?.addEventListener('input', () => { ul.innerHTML = rows(find.value.trim()); }); ul.addEventListener('change', (e) => { const k = e.target.dataset.key; if (!k) return; if (e.target.checked) ticked.add(k); else ticked.delete(k); says(); });
  go.addEventListener('click', async () => {
    if (busy) return undefined; busy = true; const who = all.filter((m) => ticked.has(m.key)), from = new Map(); for (const m of who) from.set(m.lid || null, [...(from.get(m.lid || null) || []), m.key]); if (!(await under(c, who.map((m) => m.key), l.id))) { busy = false; return undefined; } pop.remove();
    return done(who.length === 1 ? t('{name}: moved to “{label}”', { name: who[0].name, label: l.name }) : t('{n} members moved to “{label}”', { n: num(who.length), label: l.name }), then, [...[...from].map(([lid, keys]) => () => under(c, keys, lid)), ...who.filter((m) => m.charge).map((m) => () => change(c, m.charge.id, { lead: m.key }))]);
  }); if (find) focus(pop, find);
}

/** A NAME FOR A LABEL, and the line about what it is for. `l`: null: a new one, below `up` (null: at the top). `made(r)`: a new one is there */
export function askName(btn, c, l, then, { up = null, made = () => { } } = {}) {
  const pop = box(btn, 'tl-namebox', `${up ? title(`${word(tc('team', 'Parent label'))}${tagHtml(up, { act: '' })}`) : ''}<form><label>${escHtml(t('Name'))}<input type="text" maxlength="60" autocomplete="off" spellcheck="false" value="${escHtml(l ? l.name : '')}"></label><label>${escHtml(t('Description (optional)'))}<textarea rows="2" maxlength="300">${escHtml((l && l.for) || '')}</textarea></label><div class="tw-go"><button type="submit" class="agent-btn primary">${escHtml(l ? t('Save') : tc('team', 'Create'))}</button></div></form>`); if (!pop) return;
  const name = pop.querySelector('input'), about = pop.querySelector('textarea'); let busy = false;
  pop.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault(); const v = name.value.trim(), says = about.value.trim(); if (!v) return name.focus(); if (l && v === l.name && says === (l.for || '')) return pop.remove(); if (busy) return undefined; busy = true;
    const r = await (l ? change(c, l.id, { name: v, for: says }) : send(c, '/labels', { name: v, for: says, up: up ? up.id : null })); busy = false; if (!r) return undefined; pop.remove(); if (!l) made(r);
    return done(l ? t('Label renamed to “{label}”', { label: v }) : t('Label “{label}” created', { label: v }), then, [() => (l ? change(c, l.id, { name: l.name, for: l.for || '' }) : send(c, at(r.id), {}, 'DELETE'))]);
  }); about.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && enterSubmits(e)) { e.preventDefault(); e.target.form.requestSubmit(); } }); focus(pop, name);
}

/** WHO IS IN CHARGE OF A LABEL: one of those who stand under it, or nobody, and then whoever is above sees to it. What it may do from then on stands there before the press */
export function askCharge(btn, c, l, then) {
  const was = l.lead || null, line = (key, html, is, off = false) => `<button type="button" class="tl-pk1" data-to="${escHtml(key)}"${is || off ? ' disabled' : ''}>${html}${is ? UI_ICONS.check : ''}</button>`;
  box(btn, 'tl-charge', `${title(`${word(tc('team', 'In charge of'))}${tagHtml(l, { act: '' })}`)}${note(t('The member in charge can create, manage, stop, and archive members under this label, and checks the work they submit.'))}<div class="tl-tags">${l.here.map((m) => { const other = m.charge && m.charge.id !== l.id ? m.charge : null; return line(m.key, `${convHtml(m, { act: '' })}${other ? `<span class="tw-dim">${escHtml(tc('team', 'in charge of “{label}”', { label: other.name }))}</span>` : ''}`, m.key === was, !!other); }).join('')}${line('', `<span class="tw-dim">${escHtml(tc('team', 'none'))}</span>`, !was)}</div>`,
    async (to) => { const r = await change(c, l.id, { lead: to || null }); if (r) done(to ? t('{name} is now in charge of “{label}”', { name: c.who(to).name, label: l.name }) : t('“{label}” has nobody in charge now', { label: l.name }), then, [() => change(c, l.id, { lead: was })]); return r; });
}

/** WHERE A LABEL STANDS: below another one, or at the top */
export function askUp(btn, c, l, then) {
  const may = new Set(placesFor(c.led, l)), was = l.up || null; box(btn, 'tl-move', `${title(`${tagHtml(l, { act: '' })}${word(tc('team', 'Parent label'))}`)}${tags(c, { is: was, top: tc('team', 'none (top level)'), left: (x) => !may.has(x.id) })}`, async (to) => { const r = await change(c, l.id, { up: to || null }); if (r) done(to ? t('“{label}” moved under “{other}”', { label: l.name, other: c.of(to).name }) : t('“{label}” moved to the top level', { label: l.name }), then, [() => change(c, l.id, { up: was })]); return r; });
}
/** what brings a label back as it was: itself, whoever stood under it, those below it, who was in charge */
const again = (c, l) => [() => change(c, l.id, { back: true }), ...(l.here.length ? [() => under(c, l.here.map((m) => m.key), l.id)] : []), ...l.kids.map((id) => () => change(c, id, { up: l.id })), ...(l.lead ? [() => change(c, l.id, { lead: l.lead })] : [])];
/** ALL OF ONE GOES INTO ANOTHER, and it ends */
export function askJoin(btn, c, l, then) {
  const may = new Set(placesFor(c.led, l)); box(btn, 'tl-move', `${title(`${tagHtml(l, { act: '' })}${word(tc('team', 'Merge into'))}`)}${note(t('Its members are moved to the other label, and this label is deleted.'))}${looseWords(c, l) ? note(looseWords(c, l)) : ''}${tags(c, { is: undefined, left: (x) => !may.has(x.id) })}`, async (to) => { const r = await change(c, l.id, { join: to }); if (r) done(t('“{label}” merged into “{other}”', { label: l.name, other: c.of(to).name }), then, again(c, l)); return r; });
}
/** IT IS TAKEN AWAY: whoever stands under it stays in the team, under the one above, or under none. Asked first where somebody does */
export async function takeAway(c, l, then) {
  const up = l.up ? c.of(l.up) : null, n = l.here.length, loose = looseWords(c, l, up); if ((n || loose) && !(await showConfirmDialog({ title: t('Delete the label “{label}”?', { label: l.name }), message: [...(!n ? [] : [up ? t('{members}: kept in the team and moved to “{other}”.', { members: membersWords(n), other: up.name }) : t('{members}: kept in the team, without a label.', { members: membersWords(n) })]), ...(loose ? [loose] : [])], confirmText: t('Delete'), danger: false }))) return;
  // (each step with what takes it back: where a later one is refused, what was done until then can be taken back as well)
  const keys = l.here.map((m) => m.key), heads = l.lead ? [() => change(c, l.id, { lead: l.lead })] : [], steps = up && (n || l.kids.length) ? [[() => change(c, l.id, { join: up.id }), []]] : [...(n ? [[() => under(c, keys, null), [() => under(c, keys, l.id), ...heads]]] : []), ...l.kids.map((id) => [() => change(c, id, { up: null }), [() => change(c, id, { up: l.id })]]), [() => send(c, at(l.id), {}, 'DELETE'), []]], undo = [];
  for (const [step, back] of steps) { if (!(await step())) return void (undo.length ? done(t('Label “{label}” not deleted, but partly changed', { label: l.name }), then, undo) : then()); undo.push(...back); }
  done(t('Label “{label}” deleted', { label: l.name }), then, again(c, l));
}

/** a line of a menu with what then happens under it */
const act = (label, hint, action) => ({ labelHtml: `<span class="tl-mi"><span>${escHtml(label)}</span>${hint ? `<i>${escHtml(hint)}</i>` : ''}</span>`, action });
/** WHAT IS DONE WITH A LABEL, wherever it is asked for. `made(r)`: a new one is there, below it; `opens()`: a new member under it (./team-newcomer.js), null where the hub opens none */
export const labelMenu = (c, l, p, { btn, then, made, opens = null }) => showContextMenu(p.x, p.y, [
  ...(opens ? [act(t('New member…'), '', opens)] : []), act(t('Add members…'), underWords(l), () => askIn(btn, c, l, then)), act(tc('team', 'Set who is in charge…'), '', () => askCharge(btn, c, l, then)), { separator: true },
  act(t('Rename…'), '', () => askName(btn, c, l, then)), act(t('New sub-label…'), '', () => askName(btn, c, null, then, { up: l, made })), ...(placesFor(c.led, l).length ? [act(t('Move under another label…'), '', () => askUp(btn, c, l, then)), act(t('Merge into another label…'), (l.kids.length ? t('Members and sub-labels are moved, and this label is deleted. You can undo this.') : t('Members are moved, and this label is deleted. You can undo this.')), () => askJoin(btn, c, l, then))] : l.up ? [act(t('Move under another label…'), '', () => askUp(btn, c, l, then))] : []),
  { separator: true }, act(l.here.length || c.loose(l.id) ? t('Delete label…') : t('Delete label'), (l.kids.length ? t('Members and sub-labels are kept. You can undo this.') : t('Members are kept. You can undo this.')), () => takeAway(c, l, then))]);
