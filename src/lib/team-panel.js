// THE PANEL OF ONE OF A TEAM (row B-5418; the owner's words of 2026-12-31), at the right of the members in the team's window (./team-window.js), over them as a sheet where there is no room beside.
// IT SAYS IN WORDS WHAT ONE IS AND MAY DO, THE MOST USED FIRST, and begins with what it does now: its state and since when, what it is here for, the press that opens it (what ends it is among the others, a press deeper: side by side with the harmless one it was the one that nobody could judge), then whom it may direct and what was given to it. What hardly anybody asks for stands behind a line that names what it holds.
// EVERY LINE HAS ONE FORM: its name at the left, its value at the right end, with the arrow of every way on where a press tells more.
import { createPopover, escHtml, showContextMenu } from './utils.js';
import { t, tc } from './i18n.js';
import { dateOf, num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { getBackendMeta } from './agent-meta.js';
import { rightRows } from './team-managing.js';
import { toldWords } from './team-telling.js';
import { plainName } from './team-tasks-model.js';
import { endAt, named, onward, pressOn, row, table, tip } from './team-bits.js';
import { askedHtml, askOf, atIt, convHtml, fillNow, isOf, nextSlot, nowSlot } from './team-cast.js';

const PARTS = ['top', 'now', 'press', 'may', 'was'];
/** written only where it is another thing than what stands, and the hand stays on what it held */
function put(el, html) {
  if (el._html === html) return; el._html = html; const on = document.activeElement, had = on && el.contains(on) ? { ...on.dataset } : null; el.innerHTML = html;
  if (had && had.act) [...el.querySelectorAll('[data-act]')].find((b) => b.dataset.act === had.act && (b.dataset.key || '') === (had.key || ''))?.focus({ preventScroll: true });
}
const go1 = (act, words, cls = '', attr = '') => `<button type="button" class="agent-btn${cls}" data-act="${act}"${attr}>${escHtml(words)}</button>`;
/** a line of a menu with what then happens under it */
const act = (label, hint, action) => ({ labelHtml: `<span class="tl-mi"><span>${escHtml(label)}</span>${hint ? `<i>${escHtml(hint)}</i>` : ''}</span>`, action });
/** WHAT IS DONE WITH ONE, wherever it is asked for. `does(name)`: ./team-window.js memberDoes; `card()`: what its card offers besides; `asks`: a question comes before it is archived, which the dots say. Of whoever leads what its card does, and no more: who leads is changed in the settings */
function menuFor(m, at, { does, card = null, asks = () => false }) {
  const stopped = isOf(m) === 'stopped' || !m.runs, more = card ? [act(t('More…'), t('Name, star, sound, copy and the like'), card)] : [], ends = stopped ? (m.s && !m.away ? [act(t('Resume'), '', () => does('resume'))] : []) : [act(t('Stop it…'), t('Its work stands still until you resume it'), () => does('stop'))];
  if (m.lead) return showContextMenu(at.x, at.y, [...(stopped ? ends : []), ...more]);
  return showContextMenu(at.x, at.y, [...ends, ...(m.away ? [] : [act(t('Change its rights…'), t('What it may do to the others, and whether it may come to you'), () => does('rights')), act(t('What it is told…'), t('The files and notes it is given to read as it begins'), () => does('told'))]), ...more, { separator: true }, ...(m.s && !m.away ? [act(t('Take it out of the team…'), t('Its conversation goes on by itself'), () => does('out'))] : []), m.away ? act(t('Unarchive'), '', () => does('archive')) : act(asks(m) ? t('Archive…') : t('Archive'), stopped ? t('It is put away with its memory, and can be brought back') : t('It stops and is put away with its memory, and can be brought back'), () => does('archive'))]);
}

/**
 * `cast()`: who is in the team now (./team-cast.js) | null; `does(m, name)`: what is done to one; `asks(m)`: is asked before it is archived; `open(m)`: its window; `card(m, at)`: the menu of its card; `uses`: what each may use (./team-uses.js); `says(m)`: what is to be said of it, drawn; `task(id)`: the page of a task; `its(key)`: all that one has; `moved()`: another one is shown, or nobody
 * → { el, sel(): whose it is | null, open(key), close(), draw(), finer(): the state said anew, used(): what may be used was read, act(name, el), menu(e), drop() }
 */
export function panelOf({ cast, uses, says, task, its, does, asks, open: enter, card, moved }) {
  const el = document.createElement('aside'); el.className = 'tw-panel'; el.tabIndex = -1; el.hidden = true; for (const k of PARTS) { const p = document.createElement('div'); p.className = `tw-p-${k}`; p.dataset.p = k; el.append(p); }
  const part = (k) => el.querySelector(`[data-p="${k}"]`); let sel = null, rest = false, box = null;   // `rest`: what hardly anybody asks for stands open; `box`: what one may use, one thing a line

  /** WHAT IS NOT AS ITS LEAD HAS IT, what it asks its lead, and what that one answered for the person: of a few alone, and nowhere but here (the chart says the same of a card: ./team-window.js saysOf) */
  function notesOf(c, m) {
    const on = m.facts.goneOn && c.who(m.facts.goneOn); return says(m) + (on ? `<div class="tw-p-on"><span class="tw-dim">${escHtml(tc('team', 'Goes on as'))}</span>${convHtml(on)}</div>` : '');
  }
  /** WHAT WAS GIVEN TO IT BESIDE, with how many things that is (`uses` reads them as the panel opens). «What it may use: nothing yet» left two of three asking how it works at all, and «Given to it besides: nothing» two of two what that would be */
  const usesRow = (m) => { const l = uses.words(m.key); return onward('p-uses', tc('team', 'Browsers, keys and the like given to it'), escHtml(!l ? '' : l.length === 0 ? tc('team', 'nothing given') : l.length === 1 ? l[0] : t('{n} things', { n: l.length }))); };
  /** who opened it, and when; one that the person put in has no such line */
  const byRow = (c, m) => { const by = m.by && c.who(m.by); return by ? [row(tc('team', 'Opened by'), `${convHtml(by, { act: '' })}${m.at ? `<span class="tw-dim">${escHtml(dateOf(m.at))}</span>` : ''}`)] : []; };
  function partsOf(c, m) {
    const hand = c.hand(m.key), is = isOf(m), question = askOf(c.app, m), stopped = !m.away && (is === 'stopped' || !m.runs) && m.s;
    return {
      top: `<div class="tw-p-head"><h3>${convHtml(m, { act: '', lead: m.lead })}</h3><button type="button" class="tw-x" data-act="p-shut"${tip(t('Close'))}>${UI_ICONS.close}</button></div>`,
      now: `${m.away ? `<span class="tw-dim">${escHtml(t('archived'))}</span>` : ''}<div class="tw-p-state">${nowSlot(m)}${nextSlot(m)}</div>${question ? `<button type="button" class="tw-row-asks" data-act="p-asks" data-key="${escHtml(m.key)}">${askedHtml(question)}</button>` : ''}${hand.task ? `<button type="button" class="tw-p-task" data-act="p-task" data-id="${escHtml(hand.task.id)}"><span><i>${escHtml(atIt(hand.task))}</i>${escHtml(plainName(hand.task))}</span>${UI_ICONS.chevronRight}</button>` : ''}${m.for ? `<p class="tw-p-for">${escHtml(m.for)}</p>` : ''}${notesOf(c, m)}`,
      press: `${m.s ? go1('p-open', tc('team', 'Open the conversation'), stopped ? '' : ' primary') : ''}<button type="button" class="tw-x tw-dots" data-act="p-more"${named(t('More'))}>${UI_ICONS.more}</button>${stopped ? go1('p-resume', t('Resume'), ' primary') : ''}`,   // (what comes as it stops stands behind the others: where the dots had been it was pressed unasked. It is the first thing to do with one that is stopped, so it has the colour then: two of three who looked would have opened the chat and written)
      may: m.lead ? table([usesRow(m)]) : `<div class="tw-may">${rightRows(m.facts, (k) => (c.who(k) || {}).name || k)}</div>${toldWords(m.facts.told) ? `<p class="tw-note">${escHtml(toldWords(m.facts.told))}</p>` : ''}${table([usesRow(m)])}`,
      was: `${table([...(hand.n ? [onward('p-its', tc('team', 'Its tasks'), escHtml(hand.n === 1 ? t('1 task') : t('{n} tasks', { n: num(hand.n) })))] : []), onward('p-rest', tc('team', 'Who opened it, its program, its folder'), '', rest)])}${rest ? `<div class="tw-p-in">${table([...byRow(c, m), row(tc('team', 'Agent program'), escHtml(getBackendMeta(m.backend).label)), ...(m.cwd ? [row(tc('team', 'Its folder'), escHtml(m.cwd))] : [])])}</div>` : ''}`,
    };
  }
  function draw() {
    if (!sel) return; const c = cast(); if (!c) return; let m = c.who(sel);
    if (!m && sel.startsWith('webui:')) { m = c.members.find((x) => x.s && x.s.webuiId === sel.slice(6)) || null; if (m) { uses.show(sel, false); sel = m.key; uses.show(sel, true); } }   // (it was opened a moment ago and has an id of its own by now: the same one is told of)
    if (!m) return close(); el.dataset.key = sel; const html = partsOf(c, m); for (const k of PARTS) put(part(k), html[k]); finer();
    if (box && box.isConnected) { box.innerHTML = uses.html(m); const b = el.querySelector('[data-act="p-uses"]'); if (b && b !== box._anchor) { box._anchor = b; box._closeExclude?.push(b); } }   // (its line was written anew below it: a press on that shuts the box still)
  }
  const finer = () => { if (sel) fillNow(cast(), el, { brief: false }); };
  function open(key, { hand = true } = {}) { if (sel !== key) { if (sel) uses.show(sel, false); rest = false; sel = key; uses.show(key, true); } el.hidden = false; draw(); el.scrollTop = 0; moved(); if (hand && !el.hidden) el.focus({ preventScroll: true }); }
  function close() { if (!sel) return; uses.show(sel, false); sel = null; box?.remove(); el.hidden = true; moved(); }
  /** one thing a line, with the press that takes it away (./team-uses.js) */
  function useBox(b, m) { box = createPopover(b, 'tw-pick tl-uses'); if (box._closedByAnchor) return; box.innerHTML = uses.html(m); box.addEventListener('click', (e) => { const x = e.target.closest('[data-act]'); if (x) uses.act(x.dataset.act, x); }); endAt(b, box); }
  function run(name, b) {
    const c = cast(), key = b.dataset.key || sel, m = c && key && c.who(key); if (name === 'p-shut') return close(); if (!m) return undefined;
    switch (name) {
      case 'p-conv': return open(m.key); case 'p-asks': return m.s ? c.app.sidebar._toWhatWaits(m.s) : undefined; case 'p-open': return enter(m); case 'p-rest': rest = !rest; return draw(); case 'p-uses': return useBox(b, m);
      case 'p-more': { const r = b.getBoundingClientRect(); return menuOf(m, { x: r.left, y: r.bottom + 4 }); }
      case 'p-resume': return does(m, 'resume'); case 'p-task': return task(b.dataset.id); case 'p-its': return its(m.key); default: return undefined;
    }
  }
  const menuOf = (m, at) => menuFor(m, at, { asks, does: (x) => does(m, x), card: m.s ? () => card(m, at) : null });
  /** the right button, or a finger that rests, on a name or its line → was it one of these */
  function menu(e) { const c = cast(), n = e.target.closest('.tw-row[data-key], .tw-conv[data-key]'), m = n && c && c.who(n.dataset.key); if (!m) return false; e.preventDefault(); e.stopPropagation(); menuOf(m, { x: e.clientX, y: e.clientY }); return true; }
  el.addEventListener('click', (e) => { const b = pressOn(e, '[data-act^="p-"]'); if (!b || !el.contains(b)) return; e.stopPropagation(); run(b.dataset.act, b); });
  el.addEventListener('contextmenu', menu); el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('[data-popover]')) { e.stopPropagation(); close(); } });
  return { el, sel: () => sel, open, close, draw, finer, used: draw, act: run, menu };
}
