// WHICH TASK GROUPS SOMETHING IS IN, CHOSEN (row B-5418; the owner's word of 2026-12-31: a team may be of several, as a conversation may). One chooser for a conversation that is started, a team that is made (./new-session-form.js,
// ./new-session-team.js) and a team that stands (./team-window.js): the groups picked as chips, in the order picked, and a «+» that opens the list of all of them. And what a group has no more once one above it was taken away,
// said where it was done, with the way back (a team's settings, and the page of any Task Group: ./task-detail.js).
import { escHtml } from './utils.js';
import { t, tc } from './i18n.js';
import { VC_PHONE_MEDIA } from '../viewport-class.js';
import { PARENTS_MOST } from '../task-membership.js';
import { archivedNamed, kindsLine } from './task-delete-words.js';
import { toggleGroup } from './new-session-model.js';
import { parentsFor, parentsStand } from './team-model.js';
import { teamNo } from './team-words.js';

const narrow = () => !!(window.matchMedia && window.matchMedia(VC_PHONE_MEDIA).matches);
export const groupName = (g) => String(g.title || g.id);
/** …as a chip and a list call it: one that is archived says so, for it gives nothing */
const calledNow = (g) => (g.archived ? archivedNamed(groupName(g)) : groupName(g));

/** THE CHIPS in `box`, before its «+»: keyed by the group's id and patched in place. The hand that took one away stays in the row: on the ✕ that stands there now, else on the «+» */
export function drawChips(box, groups, sidebar) {
  const add = box.querySelector('[data-tg-add]'), want = new Set(groups.map((g) => g.id)), chips = () => [...box.querySelectorAll('.ns-tg-chip')]; let held = -1;
  chips().forEach((c, i) => { if (want.has(c.dataset.tgChip)) return; if (c.contains(document.activeElement)) held = i; c.remove(); });
  groups.forEach((g, i) => {
    let c = chips().find((x) => x.dataset.tgChip === g.id);
    if (!c) {
      c = document.createElement('span'); c.className = 'ns-tg-chip'; c.dataset.tgChip = g.id;
      c.innerHTML = '<span class="tvg-dot"></span><span class="ns-tg-name"></span><button type="button" class="ns-tg-x">×</button>';
    }
    const color = sidebar?.getTaskColor?.(g) || g.color || '';
    c.querySelector('.tvg-dot').style.setProperty('--g-color', color);
    c.title = calledNow(g) + ' · ' + g.id;
    const name = c.querySelector('.ns-tg-name'); if (name.textContent !== calledNow(g)) name.textContent = calledNow(g);
    const x = c.querySelector('.ns-tg-x'); x.dataset.tgX = g.id; x.title = t('Leave this Task Group'); x.setAttribute('aria-label', t('Remove “{name}”', { name: groupName(g) }));
    if (box.children[i] !== c) box.insertBefore(c, box.children[i] || add);
  });
  const words = groups.length ? '+' : t('+ Pick Task Groups'); if (add.textContent !== words) add.textContent = words;   // (the same words written once more are a change of the page, for whoever listens to one: ./team-bits.js markHere)
  add.setAttribute('aria-label', t('+ Pick Task Groups'));
  if (held >= 0) (chips()[held]?.querySelector('.ns-tg-x') || add).focus();
}

/** THE LIST BEHIND THE «+»: every group of `choices()`, a tick at the picked ones; a press picks / unpicks (`press(id)`). A popover at the «+» on the desktop; on the phone a BOTTOM SHEET (full-width 50 px rows under the
 *  thumb, ✓, Done). `most`: no more than so many, and the others say why. Opened by a key it takes the focus, Escape gives it back. → { redraw() }: the ticks as they are now, where they were changed by another way than a press in it */
export function groupMenu(anchor, sidebar, { picked, choices, press, most = Infinity, byKey = false }) {
  document.querySelectorAll('.ns-tg-menu, .ns-tg-scrim').forEach((m) => m.remove());
  const sheet = narrow(), menu = document.createElement('div');
  menu.className = 'ns-tg-menu' + (sheet ? ' ns-tg-sheet' : ''); menu.setAttribute('role', 'listbox'); menu.setAttribute('aria-multiselectable', 'true'); menu.setAttribute('data-popover', '');
  menu.setAttribute('aria-label', t('Task Groups'));
  const all = sidebar?._allSessions || [];
  const members = (g) => { try { return sidebar?._getTaskSessionKeys?.(g, all)?.size || 0; } catch { return 0; } };
  let scrim = null;
  const off = (e) => { if (!menu.contains(e.target) && e.target !== anchor && e.target !== scrim) close(); };
  const close = () => { menu.remove(); scrim?.remove(); document.removeEventListener('pointerdown', off, true); };
  const draw = () => {
    const now = picked(), full = now.length >= most, on = menu.contains(document.activeElement) ? document.activeElement.dataset.tg : null;
    const items = choices().map((g) => {
      const i = now.indexOf(g.id), shut = full && i < 0;
      const folder = sidebar?._folderLabel ? sidebar._folderLabel((sidebar?._folderPaths?.(g) || [])[0] || '') : ((sidebar?._folderPaths?.(g) || [])[0] || '');   // B-06de: another machine's row by its name
      const small = sheet ? `<small>${escHtml([folder, t('{n} session(s)', { n: members(g) })].filter(Boolean).join(' · '))}</small>` : '';
      return `<button type="button" class="ns-tg-item${i >= 0 ? ' on' : ''}" role="option" aria-selected="${i >= 0}"${shut ? ` aria-disabled="true" title="${escHtml(t('At most {n} Task Groups', { n: most }))}"` : ''} data-tg="${escHtml(g.id)}">${sheet ? '' : `<span class="ns-tg-ord" aria-hidden="true">${i >= 0 ? '✓' : ''}</span>`}<span class="tvg-dot" style="--g-color:${escHtml(sidebar?.getTaskColor?.(g) || g.color || '')}"></span><span class="ns-tg-it"><span>${escHtml(calledNow(g))}</span>${small}</span>${sheet ? `<span class="ns-tg-tick" aria-hidden="true">${i >= 0 ? '✓' : ''}</span>` : ''}</button>`;
    }).join('') || `<div class="ns-pv-via dim">${escHtml(sidebar?._tasksUnread ? t("Task Groups cannot be read right now — For you says why") : t('No Task Groups yet'))}</div>`;   // THE STORE HELD UNREAD: the hold, never «none»
    const html = (sheet ? `<div class="ns-sheet-h"><span><b>${escHtml(t('Task Groups'))}</b> · ${escHtml(t('several allowed'))}</span><button type="button" data-tg-done>${escHtml(tc('sheet', 'Done'))}</button></div>` : '')
      + (full ? `<div class="ns-tg-full" role="note">${escHtml(t('At most {n} Task Groups', { n: most }))}</div>` : '') + items; if (menu._html === html) return; menu._html = html; menu.innerHTML = html;
    if (on) [...menu.querySelectorAll('[data-tg]')].find((b) => b.dataset.tg === on)?.focus();
  };
  draw();
  menu.addEventListener('click', (e) => {
    if (e.target.closest('[data-tg-done]')) { close(); return; }
    const b = e.target.closest('[data-tg]'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    press(b.dataset.tg); draw();
  });
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); anchor.focus(); } });
  if (sheet) {
    scrim = document.createElement('div'); scrim.className = 'ns-tg-scrim';
    scrim.addEventListener('click', close);
    document.body.append(scrim, menu);
  } else {
    document.body.appendChild(menu);
    const r = anchor.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = (r.bottom + 4 + menu.offsetHeight > innerHeight ? Math.max(8, r.top - menu.offsetHeight - 4) : r.bottom + 4) + 'px';
  }
  if (byKey) menu.querySelector('[data-tg]')?.focus();
  setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
  return { redraw() { if (menu.isConnected) draw(); } };
}

/** WHAT THE GROUPS A TEAM IS IN MEAN FOR IT, in one line under the chips. `aside`: teams that were ticked for the conversation this form was, for there is no team in a team */
export function parentsSay(groups, aside = []) {
  const live = groups.filter((g) => !g.archived).length, says = [];
  if (groups.length > PARENTS_MOST) says.push(t('A team belongs to at most {n} Task Groups: take some away.', { n: PARENTS_MOST }));
  else if (!groups.length) says.push(t('None: the team is a Task Group by itself'));
  else if (!live) says.push(t('An archived Task Group gives nothing until it is brought back.'));
  else says.push(live === 1 ? t('The channels, browsers, passwords and so on that this Task Group may use, the team may use too, and it reads its rules and material.') : t('The channels, browsers, passwords and so on that these {n} Task Groups may use, the team may use too, and it reads the rules and material of all of them.', { n: live }));
  if (aside.length) says.push(t('{teams} is not taken along: there is no team in a team.', { teams: groupsNamed(aside) }));
  return says.join(' ');
}

/** several by their names, each in its marks */
export const groupsNamed = (groups) => groups.map((g) => t('“{name}”', { name: calledNow(g) })).join(t(', '));
/** …and behind a word that says what they are: «Task Group: Harbour works» (under «belongs to» alone, whoever saw the page for the first time did not know what it belonged to) */
export const groupsListed = (groups) => t(groups.length === 1 ? 'Task Group: {groups}' : 'Task Groups: {groups}', { groups: groups.map(calledNow).join(t(', ')) });
/** WHAT IT HAS NO MORE, in one line. `gone`: the groups that were taken away, `lost`: the hub's count (src/may-use-model.js reachLost), or null where an older hub does not count */
export function goneWords(gone, lost) {
  const names = groupsNamed(gone), says = [];
  if (lost && lost.unknown) says.push(t('it can no longer use what it was allowed there'));
  else if (lost && Object.keys(lost.kinds || {}).length) says.push(t('it can no longer use what it was allowed there ({list})', { list: kindsLine(lost.kinds) }));
  if (lost && lost.rows > 0) says.push(lost.rows === 1 ? t('it is no longer told of 1 file or folder there') : t('it is no longer told of {n} files and folders there', { n: lost.rows }));
  if (lost && lost.rules > 0) says.push(t('the rules there no longer hold for it'));
  const line = says.length ? t('No longer in {groups}: {what}.', { groups: names, what: says.join(tc('clauses', ', ')) }) : t('No longer in {groups}.', { groups: names });
  return lost && lost.letIn > 0 ? `${line} ${t('Places that leave {groups} out may let it in again: {n}.', { groups: names, n: lost.letIn })}` : line;
}
/** THE LINE OF WHAT WAS TAKEN AWAY, with «Undo». `el` stands where the owner of the line puts it, empty until then. It holds ids and counts and no group's words, and it is there as long as the list is the one that this page left */
export function lostLine({ groupNow, undo }) {
  const el = document.createElement('div'); el.className = 'tg-lost'; el.setAttribute('role', 'status'); el.hidden = true; let at = null;
  el.addEventListener('click', (e) => { if (at && e.target.closest('[data-tg-undo]')) undo(at.was); });
  return { el,
    /** the list was `was` and is `now`, by a press on this page */
    saw(was, now, lost = null) { const gone = was.filter((id) => !now.includes(id)); at = gone.length ? { was: [...was], now: now.join(','), gone, lost } : null; },
    follow(now) {
      const gone = at ? at.gone.map(groupNow).filter(Boolean) : []; if (at && (now.join(',') !== at.now || gone.length < at.gone.length)) at = null;
      const html = at ? `<span>${escHtml(goneWords(gone, at.lost))}</span> <button type="button" class="agent-btn" data-tg-undo>${escHtml(t('Undo'))}</button>` : '';
      if (el._html !== html) { el._html = html; el.innerHTML = html; } el.hidden = !at;
    } };
}

/** A LIST THAT IS WRITTEN AS IT IS PRESSED, one write at a time and each the whole list over the one that stood: what is pressed while one is on its way goes with the next. `stands()`: the list as this page has it; `send(next, was)` → the
 *  answer, or null: refused, and then the list is again as it stands, with whatever was pressed since; `saw(was, now, answer)` behind each that was taken → { now(): what is to be shown, busy(), put(change) } */
export function listWriter({ stands, send, saw, drawn }) {
  let want = null, busy = false; const same = (a, b) => a.join('\n') === b.join('\n'), now = () => want || stands();
  return { now, busy: () => busy, async put(change) {
    want = change(now()); if (busy) return void drawn(); busy = true; drawn();
    try {
      while (want && !same(want, stands())) { const sent = want, was = stands(), r = await send(sent, was); if (!r) break; saw(was, stands(), r); if (want === sent) break; }
    } finally { want = null; busy = false; } drawn();
  } };
}
/** THE GROUPS A TEAM THAT STANDS IS IN, where its settings show them. A list that another page changed meanwhile is refused by name (parents_stale); a refusal is said here, and the chips show again how it stands → { el, follow() } */
export function parentsField({ sidebar, id, drawn }) {
  const el = document.createElement('div'); el.className = 'team-w-parents';
  el.innerHTML = '<div class="ns-tg-box" role="group"><button type="button" class="ns-tg-add" data-tg-add></button></div><p class="ns-tg-reason dim" aria-live="polite"></p><p class="ns-tg-reason tg-no" role="alert" hidden></p>';
  const box = el.firstChild, says = el.children[1], no = el.children[2], byId = (x) => sidebar._taskById(x) || null; let refused = '', menu = null;
  box.setAttribute('aria-label', t('Task Groups (several allowed)'));
  const list = listWriter({ stands: () => parentsStand(byId(id), byId), drawn: () => drawn(),
    async send(next) {
      const r = await sidebar._taskUpdate(id, { parents: next, parentsBase: ((byId(id) || {}).parents || []).join(',') }, { onRefused: (d) => { refused = teamNo(d); return true; } });
      const g = r && r.task && byId(id); if (g) g.parents = Array.isArray(r.task.parents) ? [...r.task.parents] : []; return r;   // (an answer without the list is the empty one)
    },
    saw: (was, now, r) => lost.saw(was, now, r.lost) });
  const put = (change) => { refused = ''; return list.put(change); }, lost = lostLine({ groupNow: byId, undo: (was) => put(() => was) }); el.appendChild(lost.el);
  function follow() {
    const ids = list.now(), groups = ids.map(byId).filter(Boolean), line = parentsSay(groups); drawChips(box, groups, sidebar); if (says.textContent !== line) says.textContent = line;
    if (no.textContent !== refused) no.textContent = refused; no.hidden = !refused; if (!list.busy()) lost.follow(ids); menu?.redraw();
  }
  box.addEventListener('click', (e) => {
    const x = e.target.closest('[data-tg-x]'), add = e.target.closest('[data-tg-add]'); if (x) return void put((l) => l.filter((k) => k !== x.dataset.tgX)); if (!add) return;
    menu = groupMenu(add, sidebar, { picked: list.now, most: PARENTS_MOST, byKey: e.detail === 0, press: (k) => put((l) => toggleGroup(l, k)), choices: () => { const at = list.now(), may = parentsFor(sidebar._taskBoardOrder()); return [...at.map(byId).filter((g) => g && !may.includes(g)), ...may]; } });
  });
  return { el, follow };
}
