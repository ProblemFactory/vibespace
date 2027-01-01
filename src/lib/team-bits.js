// SMALL THINGS THAT SEVERAL PARTS OF A TEAM'S WINDOW DRAW ALIKE (row B-5418; the owner's words of 2026-12-31): a line with a name and a value, a box that opens at the right end of a line, and what was done with the press that takes it back.
import { escHtml, showToast, uiScale } from './utils.js';
import { t } from './i18n.js';
import { UI_ICONS } from './icons.js';

/** the words of a press for who cannot see it: of one whose own words, or the box that it opens, say it already (on a phone the words at the pointer lay over the box that had just opened) */
export const named = (words) => ` aria-label="${escHtml(words)}"`;
export const tip = (words) => ` data-tip="${escHtml(words)}" aria-label="${escHtml(words)}"`;

/** A LINE: its name at the left, its value at the right end */
export const row = (name, value) => `<li class="tl-v"><span>${escHtml(name)}</span><span class="tl-vv">${value}</span></li>`;
/** …whose press tells more of it, with the arrow of every way on. `on`: it stands open below */
export const onward = (act, name, html, on = null) => row(name, `<button type="button" class="tl-val tl-on" data-act="${act}"${on === null ? '' : ` aria-expanded="${on}"`}>${html}${on ? UI_ICONS.chevronDown : UI_ICONS.chevronRight}</button>`);
export const table = (rows) => (rows.length ? `<ul class="tl-vs">${rows.join('')}</ul>` : '');
/** THE WHOLE LINE IS ITS PRESS: what was pressed in it, `sel`, or the one press at its end where the hand fell on its words or between them (three of three readers pressed the words, and nothing came) → the button | null */
export const pressOn = (e, sel) => { const b = e.target.closest(sel), line = e.target.closest('.tl-v'); return (b && (!line || line.contains(b)) ? b : line && line.querySelector(':scope > .tl-vv > .tl-val')) || b; };

/** a menu or a small box that a press at the right end of a line opened ends where the press does: it lies over its own window, and never over what stands beside that */
export function endAt(btn, pop) { const r = btn.getBoundingClientRect(), z = uiScale(); if (!pop || !pop.isConnected) return pop; const own = btn.closest('.team-w'), least = own ? own.getBoundingClientRect().left + 8 : 8; pop.style.left = `${Math.max(Math.min(least, innerWidth - 8 - pop.getBoundingClientRect().width), r.right - pop.getBoundingClientRect().width) / z}px`; return pop; }

/** how long a press can be taken back */
export const UNDO_MS = 12000;
/** WHAT WAS DONE, AND THE PRESS THAT TAKES IT BACK, one at a time: what was done last is what can be taken back. It stands in the bar of the team's window, beside its title, where nothing else is: at the foot of the page, where every note of the product comes, it lay over the lines and the open box that one wanted next (two of three readers). On a phone, which draws no such bar, under the head of the page. Where no one window of a team is before the person it is such a note */
let lastSaid = null;
export function sayUndo(words, run) {
  lastSaid?.remove?.(); const all = [...document.querySelectorAll('.team-w > .team-w-top')].filter((e) => e.getClientRects().length), head = all.length === 1 ? all[0] : all.find((e) => e.closest('.window-active')) || null; if (!head) { lastSaid = showToast(words, { duration: UNDO_MS, action: { label: t('Undo'), run } }) || null; return; }
  const el = document.createElement('div'); el.className = 'team-w-did'; el.setAttribute('role', 'status'); el.innerHTML = `<span${tip(words)}>${escHtml(words)}</span><button type="button" class="agent-btn" data-undo>${escHtml(t('Undo'))}</button><button type="button" class="tw-x" data-shut${tip(t('Close'))}>${UI_ICONS.close}</button>`; let timer = 0; const go = () => { clearTimeout(timer); el.remove(); }, waits = () => { clearTimeout(timer); timer = setTimeout(go, UNDO_MS); };
  el.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; go(); if (b.dataset.undo !== undefined) run(); }); for (const k of ['pointerdown', 'mousedown', 'dblclick']) el.addEventListener(k, (e) => e.stopPropagation()); el.addEventListener('pointerenter', () => clearTimeout(timer)); el.addEventListener('pointerleave', waits);   // (a press on it moves no window)
  const bar = head.closest('.window')?.querySelector(':scope > .window-titlebar'), at = bar && bar.clientWidth >= 440 ? bar.querySelector(':scope > .window-controls') : null; if (at) at.before(el); else head.append(el); waits(); lastSaid = { remove: go };
}
