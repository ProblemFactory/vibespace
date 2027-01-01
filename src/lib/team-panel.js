// THE PANEL OF ONE OF A TEAM (row B-5418; the owner's words of 2026-12-31), at the right of the members in the team's window (./team-window.js), over them as a sheet where there is no room beside.
// IT SAYS IN WORDS WHAT ONE IS AND MAY DO, THE MOST USED FIRST, and begins with what it does now: its state and since when, what it is here for, the press that opens it (what ends it is among the others, a press deeper: side by side with the harmless one it was the one that nobody could judge), then whom it may direct and what was given to it. What hardly anybody asks for stands behind a line that names what it holds.
// OF A LABEL it says who stands under it, who is in charge of it and how many tasks lie in it, and what is done with it is done from here (./team-label-boxes.js). `sel` names it by its place (./team-labels-model.js placeOf), which is no conversation's key.
// EVERY LINE HAS ONE FORM: its name at the left, its value at the right end, with the arrow of every way on where a press tells more.
import { createPopover, escHtml, showContextMenu } from './utils.js';
import { t, tc } from './i18n.js';
import { dateOf, num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { getBackendMeta } from './agent-meta.js';
import { rightRows } from './team-managing.js';
import { toldWords } from './team-telling.js';
import { plainName } from './team-tasks-model.js';
import { endAt, named, onward, picks, pressOn, row, table, tip } from './team-bits.js';
import { askedHtml, askOf, atIt, convHtml, fillNow, isOf, nextSlot, nowSlot, pathHtml, tagHtml, underSlot } from './team-cast.js';
import { lidIn, placeOf } from './team-labels-model.js';
import { RARE, RULES, ruleAct, valuesHtml } from './team-values.js';
import { oneAct, oneRows } from './team-own-values.js';
import { usedRow } from './team-spent.js';
import { bookBox } from './team-book.js';
import { cutShort, onKey, payBox, payFor, payLine, payOf } from './team-pay-box.js';
import { askMember } from './team-newcomer.js';
import { askCharge, askIn, askMove, askUp, labelMenu } from './team-label-boxes.js';
import { rowHtml } from './team-members.js';

const PARTS = ['top', 'now', 'press', 'may', 'people', 'was'];
/** written only where it is another thing than what stands, and the hand stays on what it held */
function put(el, html) {
  if (el._html === html) return; el._html = html; const on = document.activeElement, had = on && el.contains(on) ? { ...on.dataset } : null; el.innerHTML = html;
  if (had && had.act) [...el.querySelectorAll('[data-act]')].find((b) => b.dataset.act === had.act && (b.dataset.key || '') === (had.key || '') && (b.dataset.lid || '') === (had.lid || ''))?.focus({ preventScroll: true });
}
const go1 = (act, words, cls = '', attr = '') => `<button type="button" class="agent-btn${cls}" data-act="${act}"${attr}>${escHtml(words)}</button>`;
/** where a conversation is put on another account: the properties of it, at that part (three of three who read «put it on a subscription» found no way there) */
const payerOf = (app, s) => { const w = app.openSessionProps(s), at = () => w?.content?.querySelector('.session-props-billing')?.scrollIntoView({ block: 'start' }); requestAnimationFrame(() => requestAnimationFrame(at)); };
/** a line of a menu with what then happens under it */
const act = (label, hint, action) => ({ labelHtml: `<span class="tl-mi"><span>${escHtml(label)}</span>${hint ? `<i>${escHtml(hint)}</i>` : ''}</span>`, action });
/** WHAT IS DONE WITH ONE, wherever it is asked for. `does(name)`: ./team-window.js memberDoes; `card()`: what its card offers besides; `asks`: a question comes before it is archived, which the dots say. Of whoever leads what its card does, and no more: who leads is changed in the settings */
function menuFor(m, at, { does, card = null, asks = () => false }) {
  const stopped = isOf(m) === 'stopped' || !m.runs, more = card ? [act(t('More…'), t('Name, star, sound, copy and the like'), card)] : [], ends = stopped ? (m.s && !m.away ? [act(t('Resume'), '', () => does('resume'))] : []) : [act(t('Stop it…'), t('Its work stands still until you resume it'), () => does('stop'))];
  if (m.lead) return showContextMenu(at.x, at.y, [...(stopped ? ends : []), ...more]);
  return showContextMenu(at.x, at.y, [...ends, ...(m.away ? [] : [act(t('Change its rights…'), t('What it may do to the others, and whether it may come to you'), () => does('rights')), act(t('What it is told…'), t('The files and notes it is given to read as it begins'), () => does('told'))]), ...more, { separator: true }, ...(m.s && !m.away ? [act(t('Take it out of the team…'), t('Its conversation goes on by itself'), () => does('out'))] : []), m.away ? act(t('Unarchive'), '', () => does('archive')) : act(asks(m) ? t('Archive…') : t('Archive'), stopped ? t('It is put away with its memory, and can be brought back') : t('It stops and is put away with its memory, and can be brought back'), () => does('archive'))]);
}

/**
 * `cast()`: who is in the team now (./team-cast.js) | null; `does(m, name)`: what is done to one; `asks(m)`: is asked before it is archived; `open(m)`: its window; `card(m, at)`: the menu of its card; `uses`: what each may use (./team-uses.js); `says(m)`: what is to be said of it, drawn; `task(id)`: the page of a task; `its(key)`: all that one has; `changed()`: a label was changed, the page reads the team again; `moved()`: another one is shown, or nobody
 * `to(way)`: to where a line of the book is set (./team-window.js goTo) · `used`: what was used: `seen(path)`, `looks(path)` (./team-spent.js), `open(btn, path)`: its box at that place
 * → { el, sel(): whose it is, or the place of a label | null, open(key), close(), draw(), finer(): the state said anew, used(): what may be used was read, act(name, el), menu(e), drop() }
 */
export function panelOf({ cast, uses, says, task, its, does, asks, open: enter, card, changed, moved, used, to }) {
  const el = document.createElement('aside'); el.className = 'tw-panel'; el.tabIndex = -1; el.hidden = true; for (const k of PARTS) { const p = document.createElement('div'); p.className = `tw-p-${k}`; p.dataset.p = k; el.append(p); }
  const part = (k) => el.querySelector(`[data-p="${k}"]`); let sel = null, rest = false, box = null, soon = null, whole = false;   // `whole`: what comes to a label from above stands open; `soon`: a label that was made a moment ago, which this page's list has not yet; `rest`: what hardly anybody asks for stands open; `box`: what one may use, one thing a line

  /** WHAT IS NOT AS ITS LEAD HAS IT, what it asks its lead, and what that one answered for the person: of a few alone, and nowhere but here (the chart says the same of a card: ./team-window.js saysOf) */
  function notesOf(c, m) {
    const on = m.facts.goneOn && c.who(m.facts.goneOn); return says(m) + ((why) => (why ? `<p class="tw-note tw-cut-short">${escHtml(why)}</p>${!m.away ? `<div class="tw-go tw-cut-ways">${go1('p-pay', tc('team', 'Set amount…'))}${m.s ? go1('p-account', tc('team', 'Change account…')) : ''}</div>` : ''}` : ''))(cutShort(c, m)) + (on ? `<div class="tw-p-on"><span class="tw-dim">${escHtml(tc('team', 'Goes on as'))}</span>${convHtml(on)}</div>` : '');
  }
  /** WHAT WAS GIVEN TO IT BESIDE, with how many things that is (`uses` reads them as the panel opens). «What it may use: nothing yet» left two of three asking how it works at all, and «Given to it besides: nothing» two of two what that would be */
  const usesRow = (m) => { const l = uses.words(m.key); return onward('p-uses', tc('team', 'Browsers, keys and the like given to it'), escHtml(!l ? '' : l.length === 0 ? tc('team', 'nothing given') : l.length === 1 ? l[0] : t('{n} things', { n: l.length }))); };
  /** under which label it stands, and that it is in charge of it; a press puts it under another one */
  const labelRow = (c, m) => { const l = c.of(m.lid), own = c.rules && !m.away && !m.key.startsWith('webui:') ? oneRows(c, m) : []; return !c.tags || m.lead || m.away ? '' : table([picks('p-move', tc('team', 'Label'), l ? `${pathHtml(c, l, { act: '' })}${m.charge && m.charge.id === l.id ? `<span class="tw-dim">${escHtml(tc('team', 'In charge'))}</span>` : ''}` : escHtml(tc('team', 'none'))), ...own]); };
  /** whose a right is: a conversation's, or of whoever is in charge of a label */
  const giverOf = (c) => (k) => (lidIn(k) ? (c.of(lidIn(k)) || {}).name : (c.who(k) || {}).name) || k;
  const tasksRow = (n) => (n ? [onward('p-its', tc('team', 'Its tasks'), escHtml(n === 1 ? t('1 task') : t('{n} tasks', { n: num(n) })))] : []);
  /** where what it used stands in the box (./team-spent.js): a member's, whoever leads, a label's | null: this hub does not count it, or one has no id of its own yet */
  const placeIn = (c) => { const lid = lidIn(sel), m = lid ? null : c.who(sel); return !c.sums ? null : lid ? [{ kind: 'label', id: lid, name: (c.of(lid) || {}).name }] : m && !m.key.startsWith('webui:') ? [{ kind: m.lead ? 'lead' : 'one', id: m.key, key: m.key, name: m.name }] : null; }, used1 = (c) => { const p = placeIn(c); return p ? [usedRow(used.seen(p))] : []; };
  /** the right to spend by use, at whoever leads and at whoever has one of its own: another one gets it there by the card that asks for it, or in the settings by the whole team's */
  /** who changed what there, one alone (./team-book.js); one that has no id of its own yet has nothing in the book */
  const bookRow = (c, key) => (c.book && !key.startsWith('webui:') ? [onward('p-book', t('Change history'), '')] : []), bookOf = (b, c, of, name) => bookBox(b, { teamId: c.id, cast, of, name, go: (act, x) => run(act, x), to });
  const pay1 = (c, m) => (c.pays && !m.away && (m.lead || payOf(c) || payFor(c, m).p || payFor(c, m).out || onKey(m)) ? [payLine(c, m, 'p-pay')] : []);
  const head = (html) => `<div class="tw-p-head"><h3>${html}</h3><button type="button" class="tw-x" data-act="p-shut"${tip(t('Close'))}>${UI_ICONS.close}</button></div>`, dots = () => `<button type="button" class="tw-x tw-dots" data-act="p-more"${named(t('More'))}>${UI_ICONS.more}</button>`;
  /** A LABEL: who stands under it, who is in charge of it, the labels below it, and how many tasks lie in it */
  const labelOf = (c, l) => ({
    top: head(tagHtml(l, { act: '' })), now: `<div class="tw-p-state">${underSlot(l.id, l)}</div>${l.for ? `<p class="tw-p-for">${escHtml(l.for)}</p>` : ''}`, press: `${go1('p-in', t('Put members under it…'), l.here.length ? '' : ' primary')}${dots()}`,
    may: table([...(l.here.length ? [picks('p-charge', tc('team', 'In charge'), l.lead && c.who(l.lead) ? convHtml(c.who(l.lead), { act: '' }) : escHtml(tc('team', 'nobody')))] : []), ...(l.up && c.of(l.up) ? [picks('p-up', tc('team', 'Stands below'), tagHtml(c.of(l.up), { act: '' }))] : []), ...(c.rules ? [valuesHtml(c, l, [...RULES, ...RARE], { whole })] : [])]),
    people: `${l.here.length ? `<ul class="tw-people">${l.here.map((m) => rowHtml(c, m, { charge: !!m.charge && m.charge.id === l.id })).join('')}</ul>` : ''}${l.kids.length ? `<h4>${escHtml(t('Labels below it'))}</h4>${l.kids.map((id) => c.of(id)).map((k) => `<div class="tw-p-kid">${tagHtml(k)}<span class="tw-dim">${underSlot(k.id, k)}</span></div>`).join('')}` : ''}`,
    was: table([...tasksRow(c.lies(l.id)), ...used1(c), ...bookRow(c, l.id)]),
  });
  /** who opened it, and when; one that the person put in has no such line */
  const byRow = (c, m) => { const by = m.by && c.who(m.by); return by ? [row(tc('team', 'Opened by'), `${convHtml(by, { act: '' })}${m.at ? `<span class="tw-dim">${escHtml(dateOf(m.at))}</span>` : ''}`)] : []; };
  function partsOf(c, m) {
    const hand = c.hand(m.key), is = isOf(m), question = askOf(c.app, m), stopped = !m.away && (is === 'stopped' || !m.runs) && m.s;
    return {
      top: head(convHtml(m, { act: '', lead: m.lead })),
      now: `${m.away ? `<span class="tw-dim">${escHtml(t('archived'))}</span>` : ''}<div class="tw-p-state">${nowSlot(m)}${nextSlot(m)}</div>${question ? `<button type="button" class="tw-row-asks" data-act="p-asks" data-key="${escHtml(m.key)}">${askedHtml(question)}</button>` : ''}${hand.task ? `<button type="button" class="tw-p-task" data-act="p-task" data-id="${escHtml(hand.task.id)}"><span><i>${escHtml(atIt(hand.task))}</i>${escHtml(plainName(hand.task))}</span>${UI_ICONS.chevronRight}</button>` : ''}${m.for ? `<p class="tw-p-for">${escHtml(m.for)}</p>` : ''}${notesOf(c, m)}`,
      press: `${m.s ? go1('p-open', tc('team', 'Open the conversation'), stopped ? '' : ' primary') : ''}${dots()}${stopped ? go1('p-resume', t('Resume'), ' primary') : ''}`,   // (what comes as it stops stands behind the others: where the dots had been it was pressed unasked. It is the first thing to do with one that is stopped, so it has the colour then: two of three who looked would have opened the chat and written)
      may: m.lead ? table([usesRow(m), ...pay1(c, m)]) : `${labelRow(c, m)}<div class="tw-may">${rightRows(m.facts, giverOf(c), m.charge ? [[t('Whoever stands under “{label}”', { label: m.charge.name }), tc('team', 'as whoever leads the team')]] : [])}</div>${toldWords(m.facts.told) ? `<p class="tw-note">${escHtml(toldWords(m.facts.told))}</p>` : ''}${table([usesRow(m), ...pay1(c, m)])}`,
      was: `${table([...tasksRow(hand.n), ...used1(c), ...bookRow(c, m.key), onward('p-rest', tc('team', 'Who opened it, its program, its folder'), '', rest)])}${rest ? `<div class="tw-p-in">${table([...byRow(c, m), row(tc('team', 'Agent program'), escHtml(getBackendMeta(m.backend).label)), ...(m.cwd ? [row(tc('team', 'Its folder'), escHtml(m.cwd))] : [])])}</div>` : ''}`,
    };
  }
  function draw() {
    if (!sel) return; const c = cast(); if (!c) return; const lid = lidIn(sel), l = lid && c.of(lid); if (lid) { if (!l) { if (soon !== lid) return close(); el.hidden = true; return undefined; } soon = null; el.hidden = false; el.dataset.key = sel; const html = labelOf(c, l); for (const k of PARTS) put(part(k), html[k] || ''); return finer(); }
    let m = c.who(sel);
    if (!m && sel.startsWith('webui:')) { m = c.members.find((x) => x.s && x.s.webuiId === sel.slice(6)) || null; if (m) { uses.show(sel, false); sel = m.key; uses.show(sel, true); } }   // (it was opened a moment ago and has an id of its own by now: the same one is told of)
    if (!m) return close(); el.dataset.key = sel; const html = partsOf(c, m); for (const k of PARTS) put(part(k), html[k] || ''); finer();
    if (box && box.isConnected) { box.innerHTML = uses.html(m); const b = el.querySelector('[data-act="p-uses"]'); if (b && b !== box._anchor) { box._anchor = b; box._closeExclude?.push(b); } }   // (its line was written anew below it: a press on that shuts the box still)
  }
  const finer = () => { if (sel) fillNow(cast(), el, { brief: false }); };
  function open(key, { hand = true, fresh = false, all = false } = {}) { if (sel !== key) { if (sel && !lidIn(sel)) uses.show(sel, false); rest = false; whole = false; sel = key; soon = fresh ? lidIn(key) : null; if (!lidIn(key)) uses.show(key, true); const c = cast(), p = c && placeIn(c); if (p) used.looks(p); } whole ||= all; el.hidden = false; draw(); el.scrollTop = 0; moved(); if (hand && !el.hidden) el.focus({ preventScroll: true }); }
  function close() { if (!sel) return; if (!lidIn(sel)) uses.show(sel, false); sel = null; soon = null; box?.remove(); el.hidden = true; moved(); }
  /** one thing a line, with the press that takes it away (./team-uses.js) */
  function useBox(b, m) { box = createPopover(b, 'tw-pick tl-uses'); if (box._closedByAnchor) return; box.innerHTML = uses.html(m); box.addEventListener('click', (e) => { const x = e.target.closest('[data-act]'); if (x) uses.act(x.dataset.act, x); }); endAt(b, box); }
  function run(name, b) {
    const c = cast(), key = b.dataset.key || sel, m = c && key && !lidIn(key) && c.who(key); if (name === 'p-shut') return close(); if (!c) return undefined; if (name === 'p-label') return c.of(b.dataset.lid) ? open(placeOf(b.dataset.lid)) : undefined;
    const l = !m && lidIn(sel) ? c.of(lidIn(sel)) : null; if (l && ruleAct(name, b, c, changed)) return undefined; if (l) switch (name) { case 'p-vals': whole = !whole; return draw(); case 'p-in': return askIn(b, c, l, changed); case 'p-charge': return askCharge(b, c, l, changed); case 'p-up': return askUp(b, c, l, changed); case 'p-its': return its(sel); case 'p-used': return used.open(b, placeIn(c)); case 'p-book': return bookOf(b, c, { lid: l.id }, l.name); case 'p-more': { const r = b.getBoundingClientRect(); return ofLabel(c, l, { x: r.left, y: r.bottom + 4 }, b); } default: return undefined; } if (!m) return undefined; if (oneAct(name, b, c, m, changed)) return undefined;
    switch (name) {
      case 'p-conv': return open(m.key); case 'p-asks': return m.s ? c.app.sidebar._toWhatWaits(m.s) : undefined; case 'p-open': return enter(m); case 'p-rest': rest = !rest; return draw(); case 'p-uses': return useBox(b, m); case 'p-move': return askMove(b, c, m, changed);
      case 'p-more': { const r = b.getBoundingClientRect(); return menuOf(m, { x: r.left, y: r.bottom + 4 }); }
      case 'p-resume': return does(m, 'resume'); case 'p-restart': return does(m, 'restart'); case 'p-task': return task(b.dataset.id); case 'p-its': return its(m.key); case 'p-used': return used.open(b, placeIn(c)); case 'p-book': return bookOf(b, c, { key: m.key }, m.name); case 'p-pay': return payBox(b, c, m, { then: changed }); case 'p-account': return payerOf(c.app, m.s); default: return undefined;
    }
  }
  /** a label that was made here or below another one stands open at once: who is to stand under it is the next thing one asks for */
  const made = (r) => { if (r && r.id) open(placeOf(r.id), { fresh: true }); }, ofLabel = (c, l, at, btn) => labelMenu(c, l, at, { btn, then: changed, made, opens: c.opens ? () => askMember(btn || el, c, l, () => changed()) : null });
  const menuOf = (m, at) => menuFor(m, at, { asks, does: (x) => does(m, x), card: m.s ? () => card(m, at) : null });
  /** the right button, or a finger that rests, on a name or its line, or on a label's tag or its head → was it one of these */
  function menu(e) { const c = cast(), g = c && c.tags && e.target.closest('.tw-tag[data-lid], .tw-head [data-lid]'), l = g && c.of(g.dataset.lid); if (l) { e.preventDefault(); e.stopPropagation(); ofLabel(c, l, { x: e.clientX, y: e.clientY }, g); return true; } const n = e.target.closest('.tw-row[data-key], .tw-conv[data-key]'), m = n && c && c.who(n.dataset.key); if (!m) return false; e.preventDefault(); e.stopPropagation(); menuOf(m, { x: e.clientX, y: e.clientY }); return true; }
  el.addEventListener('click', (e) => { const b = pressOn(e, '[data-act^="p-"]'); if (!b || !el.contains(b)) return; e.stopPropagation(); run(b.dataset.act, b); });
  el.addEventListener('contextmenu', menu); el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('[data-popover]')) { e.stopPropagation(); close(); } });
  return { el, sel: () => sel, open, close, draw, finer, used: draw, act: run, menu, made };
}
