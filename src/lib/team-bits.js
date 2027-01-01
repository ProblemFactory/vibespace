// SMALL THINGS THAT SEVERAL PARTS OF A TEAM'S WINDOW DRAW ALIKE (row B-5418; the owner's words of 2026-12-31): a line with a name and a value, a box that opens at the right end of a line, and what was done with the press that takes it back.
import { escHtml, showToast, uiScale } from './utils.js';
import { t } from './i18n.js';
import { dateOf, pageZone } from './page-time.js';
import { noonOf } from './team-tasks-model.js';
import { sinceWords } from './conv-now.js';
import { UI_ICONS } from './icons.js';

/** the words of a press for who cannot see it: of one whose own words, or the box that it opens, say it already (on a phone the words at the pointer lay over the box that had just opened) */
export const named = (words) => ` aria-label="${escHtml(words)}"`;
export const tip = (words) => ` data-tip="${escHtml(words)}" aria-label="${escHtml(words)}"`;

/** A LINE: its name at the left, its value at the right end */
export const row = (name, value) => `<li class="tl-v"><span>${escHtml(name)}</span><span class="tl-vv">${value}</span></li>`;
/** …whose press tells more of it, with the arrow of every way on. `on`: it stands open below */
export const onward = (act, name, html, on = null) => row(name, `<button type="button" class="tl-val tl-on" data-act="${act}"${on === null ? '' : ` aria-expanded="${on}"`}>${html}${on ? UI_ICONS.chevronDown : UI_ICONS.chevronRight}</button>`);
/** …whose press changes it, with the arrow of a list that opens: with the one of a way on two of three who looked once took «In charge» for the way to that conversation */
export const picks = (act, name, html) => row(name, `<button type="button" class="tl-val tl-on" data-act="${act}" aria-haspopup="dialog">${html}${UI_ICONS.chevronDown}</button>`);
export const table = (rows) => (rows.length ? `<ul class="tl-vs">${rows.join('')}</ul>` : '');
/** THE WHOLE LINE IS ITS PRESS: what was pressed in it, `sel`, or the one press at its end where the hand fell on its words or between them (three of three readers pressed the words, and nothing came) → the button | null */
export const pressOn = (e, sel) => { const b = e.target.closest(sel), line = e.target.closest('.tl-v'); return (b && (!line || line.contains(b)) ? b : line && line.querySelector(':scope > .tl-vv > .tl-val')) || b; };

/** how long, in words, as the states say it («20 min», «3 h 5 min») */
export const whileWords = (ms) => sinceWords(Math.max(0, ms)) || t('less than a minute'), long = (since) => whileWords(Date.now() - since);
/** …of a task, whose hours are what one asks for: from an hour on without the minutes */
export const about = (since) => { const ms = Date.now() - since; return whileWords(ms < 36e5 ? ms : Math.floor(ms / 36e5) * 36e5); };
/** A REASON OR AN ANSWER THAT IS LONG has three lines, and all of it by a press; one that is not stands whole at every width. By how much is written and not by how many lines it takes: beside a list the panel is narrower than over it, and more room showed less (a sign of Chinese or Japanese counts double) */
export const isLong = (s) => { let n = 0; for (const ch of String(s || '')) if ((n += ch > '\u2e7f' ? 2 : 1) > 280) return true; return false; };
/** a day of the page's zone in words: today, yesterday, or its date */
export const dayWord = (day, today) => { const n = Math.round((Date.parse(today) - Date.parse(day)) / 864e5), at = (x) => noonOf(x, pageZone()); return n === 0 ? t('Today') : n === 1 ? t('Yesterday') : dateOf(at(day), { now: at(today) }); };
/** what is cut on the screen says itself whole in a tooltip, and nothing else does */
export function cutTips(root) {
  for (const over of ['mouseover', 'pointerover']) root.addEventListener(over, (e) => {   // (a finger has no pointer that rests: its touch asks for the words, and is told of first)
    const el = e.target.closest && e.target.closest('.tc-nm, .tc-tag, .tk-nm, .tc-val'); if (!el || (el.dataset.tip && !el._cut)) return;
    const cut = [el, ...el.querySelectorAll('span, i')].some((x) => (x.scrollWidth > x.clientWidth + 1 || (x.clientHeight && x.scrollHeight > x.clientHeight + 4)) && getComputedStyle(x).overflowX === 'hidden');   // (one line, or as many as it has)
    if (cut) { el._cut = true; el.dataset.tip = [...el.childNodes].map((x) => x.textContent.trim()).filter(Boolean).join(' '); } else if (el._cut) { el._cut = false; delete el.dataset.tip; }
  }, true);
}

/** Rows are patched one by one: what is unfolded stays, nothing moves under the hand, and the hand stays on the press it held. `node`: an element of its own, put there as it is */
export function patch(box, lines) {
  const had = new Map([...box.children].map((e) => [e._k, e])); let at = box.firstChild; const on = document.activeElement, held = on && on !== box && box.contains(on) ? on : null;
  for (const l of lines) {
    let e = had.get(l.k); had.delete(l.k); if (l.node) { if (e && e !== l.node) e.remove(); e = l.node; e._k = l.k; } else {
      if (!e) { e = document.createElement(l.tag || 'button'); if (!l.tag) e.type = 'button'; e._k = l.k; }
      if (e._html !== l.html) { const mine = held && held !== e && e.contains(held) ? { ...held.dataset } : null; e._html = l.html; e.innerHTML = l.html; if (mine) [...e.querySelectorAll('[data-act]')].find((b) => b.dataset.act === mine.act && b.dataset.key === mine.key && b.dataset.id === mine.id)?.focus({ preventScroll: true }); }
      if (e.className !== l.cls) e.className = l.cls; for (const [k, v] of Object.entries(l.set || {})) if (e.getAttribute(k) !== String(v)) e.setAttribute(k, v);
    }
    if (e === at) at = at.nextSibling; else box.insertBefore(e, at);
  }
  for (const e of had.values()) e.remove();
}

/** a menu or a small box that a press at the right end of a line opened ends where the press does: it lies over its own window, and never over what stands beside that */
export function endAt(btn, pop) { const r = btn.getBoundingClientRect(), z = uiScale(); if (!pop || !pop.isConnected) return pop; const own = btn.closest('.team-w'), least = own ? own.getBoundingClientRect().left + 8 : 8; pop.style.left = `${Math.max(Math.min(least, innerWidth - 8 - pop.getBoundingClientRect().width), r.right - pop.getBoundingClientRect().width) / z}px`; return pop; }

const HERE_MS = 30000; let unmark = null;
/** ONE PLACE OF THE WINDOW, MARKED, to which a press elsewhere led: till the next press that is not in it nor in a box that it opened, or for half a minute, also where its line is drawn anew meanwhile (what it shows may come a moment later). `find()`: that place as it stands now, AND NO MORE THAN THAT: it is asked behind each change of `root`, so one that changed something itself was asked again for ever, and the page stood still («审查», 2027-01-02: a folder marked, and its «Take back» pressed). A place that is gone ends the mark. `was`: what stood there before, said at it as long, for whoever goes there to set it back would have to keep that in mind (two of three who looked once) → it | null */
export function markHere(root, find, was = '') {
  unmark?.(); let e = null; const look = () => { const x = find(); if (!x) return end(); if (x !== e) { if (e) { e.classList.remove('tw-here'); delete e.dataset.was; } e = x; e.classList.add('tw-here'); if (was) e.dataset.was = was; } seen.takeRecords(); return undefined; }, seen = new MutationObserver(look), end = (ev) => { const on = ev && ev.target; if (on && on.closest && ((e && e.contains(on)) || on.closest('[data-popover], .context-menu'))) return; seen.disconnect(); clearTimeout(timer); window.removeEventListener('pointerdown', end, true); if (e) { e.classList.remove('tw-here'); delete e.dataset.was; } unmark = null; }, timer = setTimeout(end, HERE_MS);
  look(); if (!e) return null; seen.observe(root, { childList: true, subtree: true }); window.addEventListener('pointerdown', end, true); unmark = end; return e;
}

/** how long a press can be taken back */
export const UNDO_MS = 12000;
/** WHAT WAS DONE, AND THE PRESS THAT TAKES IT BACK, one at a time: what was done last is what can be taken back. It stands in the bar of the team's window, beside its title, where nothing else is: at the foot of the page, where every note of the product comes, it lay over the lines and the open box that one wanted next (two of three readers). On a phone, which draws no such bar, under the head of the page. Where no one window of a team is before the person it is such a note */
let lastSaid = null;   // (`run` null: nothing brings that one back, and the press that took the one before it back goes as well, or it would be taken for this one's)
export function sayUndo(words, run = null) {
  lastSaid?.remove?.(); const all = [...document.querySelectorAll('.team-w > .team-w-top')].filter((e) => e.getClientRects().length), head = all.length === 1 ? all[0] : all.find((e) => e.closest('.window-active')) || null; if (!head) { lastSaid = showToast(words, { duration: UNDO_MS, ...(run ? { action: { label: t('Undo'), run } } : {}) }) || null; return; }
  const el = document.createElement('div'); el.className = 'team-w-did'; el.setAttribute('role', 'status'); el.innerHTML = `<span${tip(words)}>${escHtml(words)}</span>${run ? `<button type="button" class="agent-btn" data-undo>${escHtml(t('Undo'))}</button>` : ''}<button type="button" class="tw-x" data-shut${tip(t('Close'))}>${UI_ICONS.close}</button>`; let timer = 0; const go = () => { clearTimeout(timer); el.remove(); }, waits = () => { clearTimeout(timer); timer = setTimeout(go, UNDO_MS); };
  el.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; go(); if (b.dataset.undo !== undefined) run(); }); for (const k of ['pointerdown', 'mousedown', 'dblclick']) el.addEventListener(k, (e) => e.stopPropagation()); el.addEventListener('pointerenter', () => clearTimeout(timer)); el.addEventListener('pointerleave', waits);   // (a press on it moves no window)
  const bar = head.closest('.window')?.querySelector(':scope > .window-titlebar'), at = bar && bar.clientWidth >= 440 ? bar.querySelector(':scope > .window-controls') : null; if (at) at.before(el); else head.append(el); waits(); lastSaid = { remove: go };
}
