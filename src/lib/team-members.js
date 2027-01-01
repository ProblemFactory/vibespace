// WHO IS IN THE TEAM, AND WHAT EACH DOES NOW: the one question this part of the window answers (row B-5418; the owner, 2026-12-31 19:37 PT, over the page before this one: «这个界面我第一眼看是完全不理解的»). What a person cannot name at the first look, without a press and without having learned anything, is not here.
//   THE FORM IS THE ONE OF THE LIST AT THE LEFT, which the person knows: every conversation is a row of its own, with the icon of its program, its name, its state in words, and below it what it is here for. No icon without a name, no number without the word of what it counts. Under one that waits for the person stands what it asks, and a press leads there.
//   A ROW IS ONE PRESS, which opens the panel of that one (./team-panel.js): everything else that is known of it, and all that can be done with it.
//   THE ORDER IS THE TEAM'S and stands still, whatever one of them does. Where there is room a long list stands in columns side by side: a name and its state are never far from each other, and the more room there is the more of the team is seen.
//   THE LINE ABOVE THEM says who is here, the lead apart (the list at the left counts everybody, and «30» there and «29 members» here left four readers to ask which is right), how many work, and who waits for the person, also that nobody does: two of three looked for that and concluded it from what was missing.
import { escHtml } from './utils.js';
import { t, tc } from './i18n.js';
import { num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { plainName } from './team-tasks-model.js';
import { askedHtml, askOf, atIt, convHtml, isOf, membersWords, nowSlot } from './team-cast.js';
import { tip } from './team-bits.js';

const WIDE = 330, GAP = 16, MOST = 4, LONG = 8, FIND = 12;   // as wide a column is at the least, and as many of them; a list is as long as `LONG` before a second column begins; more members than `FIND` have a field that looks for a name

/** ONE OF THEM: its icon, its name, that it leads, its state in words, and the arrow that says that a press opens it; below that what it asks, or the task it is at, or what it is here for. `sel`: its panel is open */
export function rowHtml(c, m, { sel = false } = {}) {
  const is = isOf(m), asks = askOf(c.app, m);
  const task = is === 'work' ? c.hand(m.key).task : null, more = asks ? `<button type="button" class="tw-row-asks" data-act="p-asks" data-key="${escHtml(m.key)}">${askedHtml(asks)}</button>` : task ? `<span class="tw-row-for tw-row-task"><i>${escHtml(atIt(task))}</i>${escHtml(plainName(task))}</span>` : m.for && m.for !== m.name ? `<span class="tw-row-for">${escHtml(m.for)}</span>` : '';
  return `<li class="tw-row${sel ? ' sel' : ''}${is === 'work' ? ' works' : ''}" data-act="p-conv" data-key="${escHtml(m.key)}">${convHtml(m, { lead: m.lead })}${m.away ? `<span class="tw-dim tw-away">${escHtml(t('archived'))}</span>` : ''}${nowSlot(m)}<span class="tw-go1" aria-hidden="true">${UI_ICONS.chevronRight}</span>${more}</li>`;
}
/** how many stand side by side in so much room */
export const columnsIn = (width) => Math.max(1, Math.min(MOST, Math.floor((width + GAP) / (WIDE + GAP))));
/** …so many in each, for a list of `n`: no second column before the first is long */
export const perColumn = (n, cols) => Math.max(1, Math.ceil(n / Math.min(cols, Math.ceil(n / LONG) || 1)));

/** who waits for the person, each by name, and a press leads to what it asks; more than three are their number */
const waitsHtml = (all) => `<span class="tw-waits">${escHtml(all.length > 3 ? t('{n} wait for you', { n: num(all.length) }) : tc('team', '{names} waiting for you', { names: '\u0000' })).replace('\u0000', () => all.map((m) => `<button type="button" data-act="p-asks" data-key="${escHtml(m.key)}">${escHtml(m.name)}</button>`).join(escHtml(t(', '))))}</span>`;
/** THE LIST ALONE, of those whose name has `q` in it; `works`: of those at work */
export function listHtml(c, { cols = 1, sel = null, q = '', works = false } = {}) {
  const l = c.members.filter((m) => (!q || m.name.toLowerCase().includes(q.toLowerCase())) && (!works || isOf(m) === 'work')), n = perColumn(l.length, cols), out = []; for (let i = 0; i < l.length; i += n) out.push(l.slice(i, i + n));
  return `<div class="tw-cols">${out.map((x) => `<ul class="tw-col">${x.map((m) => rowHtml(c, m, { sel: m.key === sel })).join('')}</ul>`).join('') || `<p class="empty-hint">${escHtml(q || works ? t('Nothing found') : t('No members yet'))}</p>`}</div>`;
}
/** HOW MANY WORK IS A PRESS, which leaves those alone in the list, and pressed again all of them (the owner, 2026-12-31: «这里写着5个在忙，打开之后又不知道是哪5个»); while it holds it has the cross that ends it, and before that the sign of a list that is narrowed (without one, two of three who looked took it for a count) */
const worksHtml = (n, on) => `<button type="button" class="tw-works" data-act="works" aria-pressed="${on}"${tip(on ? t('Show everybody again') : t('Show those at work alone'))}>${escHtml(tc('team', '{n} at work', { n: num(n) }))}${on ? UI_ICONS.close : UI_ICONS.filter}</button>`;
/** THE PAGE. `c`: ./team-cast.js castOf; `cols`: so many stand side by side; `sel`: whose panel is open; `q`: what is looked for; `only`: those at work alone · → html */
export function membersHtml(c, { cols = 1, sel = null, q = '', only = false } = {}) {
  const others = c.members.length - (c.lead ? 1 : 0), { works, waits } = c.all, alone = only && works > 0, and = tc('team', ', ');   // (whoever leads counts among those at work, as in the list at the left)
  const says = `${c.lead && others ? escHtml(t('The lead and {members}', { members: membersWords(others) })) : escHtml(membersWords(others))}${works ? `${and}${worksHtml(works, alone)}` : ''}${waits.length ? and + waitsHtml(waits) : others ? and + escHtml(t('nobody waits for you')) : ''}`;
  return `<div class="tw-bar"><span class="tw-says">${says}</span>${others > FIND ? `<label class="tw-find">${UI_ICONS.search}<input type="text" data-find autocomplete="off" spellcheck="false" value="${escHtml(q)}" placeholder="${escHtml(t('Find by name'))}" aria-label="${escHtml(t('Find by name'))}"></label>` : ''}</div>${listHtml(c, { cols, sel, q, works: alone })}${!q && !others && c.lead ? `<p class="empty-hint">${escHtml(t('Say the first word to the lead and it sets to work.'))}</p>` : ''}`;
}
