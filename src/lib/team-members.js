// WHO IS IN THE TEAM, AND WHAT EACH DOES NOW: the one question this part of the window answers (row B-5418; the owner, 2026-12-31 19:37 PT, over the page before this one: «这个界面我第一眼看是完全不理解的»). What a person cannot name at the first look, without a press and without having learned anything, is not here.
//   THE FORM IS THE ONE OF THE LIST AT THE LEFT, which the person knows: every conversation is a row of its own, with the icon of its program, its name, its state in words, and below it what it is here for. No icon without a name, no number without the word of what it counts. Under one that waits for the person stands what it asks, and a press leads there.
//   A ROW IS ONE PRESS, which opens the panel of that one (./team-panel.js): everything else that is known of it, and all that can be done with it.
//   THE ORDER IS THE TEAM'S and stands still, whatever one of them does. Where there is room a long list stands in columns side by side: a name and its state are never far from each other, and the more room there is the more of the team is seen.
//   LABELS ARE HEADS OVER THEIR PEOPLE, in words («4 members, 1 at work»), folded and open; one that stands below another says behind which, and whoever has none stands under «Without a label». Each head with its people is one block, and where there is room the blocks stand side by side. In which column one stands goes by how many are in it, never by
//   what is folded or who works, and is kept: nothing changes sides under the hand. A team without labels is one list, as ever.
//   THE LINE ABOVE THEM says who is here, the lead apart (the list at the left counts everybody, and «30» there and «29 members» here left four readers to ask which is right), how many work, and who waits for the person, also that nobody does: two of three looked for that and concluded it from what was missing.
import { escHtml } from './utils.js';
import { t, tc } from './i18n.js';
import { num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { plainName } from './team-tasks-model.js';
import { askedHtml, askOf, atIt, convHtml, isOf, membersWords, nowSlot, pathHtml, shortOf, unclear, underSlot } from './team-cast.js';
import { pathOf, placeOf } from './team-labels-model.js';
import { tip } from './team-bits.js';

const WIDE = 330, GAP = 16, MOST = 4, LONG = 8, FIND = 12;   // as wide a column is at the least, and as many of them; a list is as long as `LONG` before a second column begins; more members than `FIND` have a field that looks for a name

/** under which id whoever has no label is folded */
export const OTHERS = 'others';

/** why one stands still over money, in words (./team-cast.js shortOf, unclear) */
const SHORT = { used: () => t('Stopped: the pay-per-use amount is used up'), over: () => t('Stopped: pay per use has expired'), unpriced: () => t('Stopped: the model has no known price'), left: () => t('Stopped: rejoined the team, no amount set yet'), uncounted: () => t('Stopped: its usage can’t be read right now') };
/** ONE OF THEM: its icon, its name, that it leads (or is in charge of the label over it: `charge`), its state in words, and the arrow that says that a press opens it; below that what it asks, or the task it is at, or what it is here for. `sel`: its panel is open */
export function rowHtml(c, m, { sel = false, charge = false } = {}) {
  const is = isOf(m), asks = askOf(c.app, m), short = m.away ? '' : shortOf(c.pays, m) || unclear(c.pays, m);
  const task = is === 'work' ? c.hand(m.key).task : null, more = asks ? `<button type="button" class="tw-row-asks" data-act="p-asks" data-key="${escHtml(m.key)}">${askedHtml(asks)}</button>` : short ? `<span class="tw-row-for tw-used-up">${escHtml(SHORT[short]())}</span>` : task ? `<span class="tw-row-for tw-row-task"><i>${escHtml(atIt(task))}</i>${escHtml(plainName(task))}</span>` : m.for && m.for !== m.name ? `<span class="tw-row-for">${escHtml(m.for)}</span>` : '';
  return `<li class="tw-row${sel ? ' sel' : ''}${is === 'work' ? ' works' : ''}" data-act="p-conv" data-key="${escHtml(m.key)}">${convHtml(m, { lead: charge ? 'label' : m.lead })}${m.away ? `<span class="tw-dim tw-away">${escHtml(t('archived'))}</span>` : ''}${nowSlot(m)}<span class="tw-go1" aria-hidden="true">${UI_ICONS.chevronRight}</span>${more}</li>`;
}
/** how many stand side by side in so much room */
export const columnsIn = (width) => Math.max(1, Math.min(MOST, Math.floor((width + GAP) / (WIDE + GAP))));
/** …so many in each, for a list of `n`: no second column before the first is long */
export const perColumn = (n, cols) => Math.max(1, Math.ceil(n / Math.min(cols, Math.ceil(n / LONG) || 1)));

/** who waits for the person, each by name, and a press leads to what it asks, or to the panel of one that waits for money; more than three are their number */
const waitsHtml = (all) => `<span class="tw-waits">${escHtml(all.length > 3 ? t('{n} wait for you', { n: num(all.length) }) : tc('team', '{names} waiting for you', { names: '\u0000' })).replace('\u0000', () => all.map((m) => `<button type="button" data-act="${isOf(m) === 'you' ? 'p-asks' : 'p-conv'}" data-key="${escHtml(m.key)}">${escHtml(m.name)}</button>`).join(escHtml(t(', '))))}</span>`;
const like = (name, q) => !q || String(name || '').toLowerCase().includes(q.toLowerCase());
const headOf = (id, name, slot, on, n) => `<div class="tw-head"><button type="button" class="tw-turn" data-act="l-turn" data-lid="${escHtml(id)}" aria-expanded="${on}"${n ? '' : ' disabled'} aria-label="${escHtml(on ? t('Collapse') : t('Expand'))}">${UI_ICONS.chevronDown}</button>${name}<button type="button" class="tw-head-n" data-act="l-turn" data-lid="${escHtml(id)}" tabindex="-1"${n ? '' : ' disabled'}>${slot}</button></div>`;
/** THE BLOCKS → [{ id, n: how many are in it, top: the label at the top that it stands below, html }]: whoever leads, each label with its people, whoever has none. Of what is looked for, and of those at work alone, a label that has nobody is left out; one whose own name was looked for stands with all its people */
function blocksOf(c, { shut, sel, q, works }) {
  const out = [], all = (m) => !works || isOf(m) === 'work', put = (id, n, html, top = id) => out.push({ id, n, top, html: `<section class="tw-block${sel === placeOf(id) ? ' sel' : ''}" data-of="${escHtml(id)}">${html}</section>` }), people = (l, charge = () => false) => `<ul>${l.map((m) => rowHtml(c, m, { sel: m.key === sel, charge: charge(m) })).join('')}</ul>`, seeks = !!q || works;
  if (c.lead && like(c.lead.name, q) && all(c.lead)) put('lead', 1, people([c.lead]));
  for (const l of c.labels) { const mine = like(l.name, q), here = l.here.filter((m) => (mine || like(m.name, q)) && all(m)), on = seeks || !shut.has(l.id); if (seeks && !here.length && !(q && mine && !works)) continue; put(l.id, here.length + 1, `${headOf(l.id, `<span class="tw-path">${pathHtml(c, l)}</span>`, underSlot(l.id, l), on, l.here.length)}${on && here.length ? people(here, (m) => !!m.charge && m.charge.id === l.id) : ''}`, pathOf(l, c.of)[0].id); }
  const rest = c.alone.filter((m) => like(m.name, q) && all(m)), on = seeks || !shut.has(OTHERS); if (rest.length) put(OTHERS, rest.length + 1, `${headOf(OTHERS, `<span class="tw-others">${escHtml(tc('team', 'Without a label'))}</span>`, underSlot('', { here: c.alone }), on, rest.length)}${on ? people(rest) : ''}`);
  return out;
}
/** …EACH IN A COLUMN, a label with all that stands below it in one, so that as much of the team as can be is seen at once: the largest first, into the one that is the least high; whoever leads at the top of the first, over the first label; in a column, and from column to column, in their order. `sides`: who stands where, kept by the window as long as as many columns stand there, so nobody changes sides because somebody came or went */
export function columnsOf(blocks, n, sides) {
  const units = []; for (const b of blocks) { const top = b.top ?? b.id, u = units.find((x) => x.id === top); if (u) { u.n += b.n; u.l.push(b); } else units.push({ id: top, n: b.n, l: [b] }); } if (units.length < blocks.length) return columnsOf(units.map(({ id, n: m, l }) => ({ id, n: m, l })), Math.min(n, units.length), sides).map((x) => ({ ...x, l: x.l.flatMap((u) => u.l) }));
  if (sides.n !== n) { sides.clear(); sides.n = n; } const fresh = !sides.size, at = (b) => blocks.indexOf(b), cols = Array.from({ length: n }, () => ({ n: 0, l: [] })), put = (b, x) => { x.n += b.n + 0.5; x.l.push(b); }, first = blocks[0] && blocks[0].id === 'lead' ? 2 : 1;
  for (const b of blocks) if (sides.has(b.id)) put(b, cols[sides.get(b.id)]); else if (fresh && at(b) < first) put(b, cols[0]);
  for (const b of blocks.filter((x) => !cols.some((y) => y.l.includes(x))).sort((a, b) => b.n - a.n || at(a) - at(b))) put(b, cols.reduce((a, x) => (x.n < a.n - 0.01 ? x : a)));
  for (const x of cols) x.l.sort((a, b) => at(a) - at(b)); if (fresh) cols.sort((a, b) => (a.l.length ? at(a.l[0]) : Infinity) - (b.l.length ? at(b.l[0]) : Infinity)); cols.forEach((x, i) => { for (const b of x.l) sides.set(b.id, i); }); return cols.filter((x) => x.l.length);
}
/** THE LIST ALONE, of those whose name has `q` in it; `works`: of those at work; `shut`: the heads that are folded; `sides`: in which column each stands (`columnsOf`) */
export function listHtml(c, { cols = 1, sel = null, q = '', works = false, shut = new Set(), sides = new Map() } = {}) {
  if (c.labels.length) { const b = blocksOf(c, { shut, sel, q, works }), as = Math.min(cols, b.length); return `<div class="tw-cols blocks">${b.length ? columnsOf(b, as, q || works ? new Map() : sides).map((x) => `<div class="tw-col">${x.l.map((y) => y.html).join('')}</div>`).join('') : `<p class="empty-hint">${escHtml(t('Nothing found'))}</p>`}</div>`; }
  const l = c.members.filter((m) => like(m.name, q) && (!works || isOf(m) === 'work')), n = perColumn(l.length, cols), out = []; for (let i = 0; i < l.length; i += n) out.push(l.slice(i, i + n));
  return `<div class="tw-cols">${out.map((x) => `<ul class="tw-col">${x.map((m) => rowHtml(c, m, { sel: m.key === sel })).join('')}</ul>`).join('') || `<p class="empty-hint">${escHtml(q || works ? t('Nothing found') : t('No members yet'))}</p>`}</div>`;
}
/** HOW MANY WORK IS A PRESS, which leaves those alone in the list, and pressed again all of them (the owner, 2026-12-31: «这里写着5个在忙，打开之后又不知道是哪5个»); while it holds it has the cross that ends it, and before that the sign of a list that is narrowed (without one, two of three who looked took it for a count) */
const worksHtml = (n, on) => `<button type="button" class="tw-works" data-act="works" aria-pressed="${on}"${tip(on ? t('Show everybody again') : t('Show those at work alone'))}>${escHtml(tc('team', '{n} at work', { n: num(n) }))}${on ? UI_ICONS.close : UI_ICONS.filter}</button>`;
/** THE PAGE. `c`: ./team-cast.js castOf; `cols`: so many stand side by side; `sel`: whose panel is open, or which label's; `q`: what is looked for; `only`: those at work alone; `shut`, `sides`: `listHtml` · → html */
export function membersHtml(c, { cols = 1, sel = null, q = '', only = false, shut, sides } = {}) {
  const others = c.members.length - (c.lead ? 1 : 0), { works, waits } = c.all, alone = only && works > 0, and = tc('team', ', ');   // (whoever leads counts among those at work, as in the list at the left)
  const says = `${c.lead && others ? escHtml(t('The lead and {members}', { members: membersWords(others) })) : escHtml(membersWords(others))}${works ? `${and}${worksHtml(works, alone)}` : ''}${waits.length ? and + waitsHtml(waits) : others ? and + escHtml(t('nobody waits for you')) : ''}`;
  return `<div class="tw-bar"><span class="tw-says">${says}</span>${others > FIND ? `<label class="tw-find">${UI_ICONS.search}<input type="text" data-find autocomplete="off" spellcheck="false" value="${escHtml(q)}" placeholder="${escHtml(t('Find by name'))}" aria-label="${escHtml(t('Find by name'))}"></label>` : ''}${c.opens || (c.tags && others) ? `<span class="tw-plus">${c.opens ? `<button type="button" class="agent-btn" data-act="m-new">${UI_ICONS.plus}${escHtml(tc('team', 'New member'))}</button>` : ''}${c.tags && others ? `<button type="button" class="agent-btn" data-act="l-new">${UI_ICONS.plus}${escHtml(tc('team', 'New label'))}</button>` : ''}</span>` : ''}</div>${listHtml(c, { cols, sel, q, works: alone, shut, sides })}${!q && !others && c.lead ? `<p class="empty-hint">${escHtml(t('Say the first word to the lead and it sets to work.'))}</p>` : ''}`;
}
