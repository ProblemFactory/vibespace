// WHAT THE ACCOUNTS HAVE LEFT THAT A TEAM RUNS ON (row B-5418; ../team-use.js has the rule; the owner, 2026-12-31 19:31 PT), out of what this page knows already: each conversation that runs here names its account, and the page reads what every account used (./usage-meter.js). Nothing here asks a maker for anything.
//   AT THE HEAD OF THE WINDOW stands each subscription by itself, the scarcest first, by how much of its own week is used, and before them in words that these are accounts and that it is their week; one that is used up has no bar, but the day on which it can be used again. Where the head has no room for the names, and where there are more than a few, it says in words how many are used up and how many can still be used: of «2 are used up» alone three who looked once asked how many there are, and whether the work stands still.
//   A PRESS opens one box: under each program its accounts (the person, 2027-01-02, over a list of fourteen: «这个是不是应该标记一下是什么账号？»), each a line, with its bar and when its week begins anew. Of a pool every account in it stands there, for its work goes to any of them. REAL MONEY has a line of its own, the one amount of the team however many accounts it goes over: what was paid, of how much, until when, with the press that gives more; where the hub counts none of it the account is named and no figure stands there.
//   NO FIGURE IS SHOWN THAT NOBODY READ: an account without a reading says so. What each stands at is the page's one reading of an account (./account-lines.js), so the same account has the same figure here and on Manage agents.
import { createPopover, escHtml } from './utils.js';
import { t, tc } from './i18n.js';
import { comesOn, dayAndTime, num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { getBackendMeta } from './agent-meta.js';
import { memberIdsOf, pctWords, stands } from './account-lines.js';
import { linesOf, ownIdOf } from './account-lines-view.js';
import { accountsOf, weekWords } from '../team-use.js';
import { endAt, named } from './team-bits.js';
import { iconHtml } from './team-cast.js';
import { bar } from './team-spent.js';
import { moneyOf, sum, tillWords, unread } from './team-pay-box.js';

const FEW = 4;   // so many accounts stand at the head by name

/** one limit of a line as ../team-use.js has it, by what it stands at now; one that is over the pool's own bar is used up */
const limit = (x) => (x ? { used: x.spent ? 100 : stands(x), resets: x.resetAt || null, about: x.est !== null || x.over } : { used: null, resets: null });
/** THE ACCOUNTS THAT THE TEAM RUNS ON NOW, as ../team-use.js has one: those of the members that run on this machine, and of a pool all that are in it. A conversation that names no account runs on its program's own sign-in.
 *  How each stands is the one reading of an account that every surface of the page has (./account-lines.js). A program whose limits are of one group of models each (Google) has no one week: there it is the limit that bounds it */
export function accountsNow(app, c, told = null) {
  const all = ((app._accounts || {}).accounts) || [], live = new Map((app.sidebar._webuiSessions || []).map((w) => [w.id, w])), byId = new Map(all.map((a) => [a.id, a])), ids = new Set();
  for (const m of c.members) { const w = m.s && m.s.webuiId && live.get(m.s.webuiId); if (!w || w.host) continue; const a = byId.get(w.accountId); if (a && a.type === 'pooled') for (const id of memberIdsOf(a, all)) ids.add(id); else if (a) ids.add(a.id); else if (!w.accountId && (w.auth || {}).source === 'subscription') ids.add(ownIdOf(app, w.backend || 'claude')); }
  const lines = new Map(linesOf(app, Date.now()).map((l) => [l.id, l])), paid = moneyOf(c, told), more = (id) => { const x = (told || []).find((a) => a.id === id); return x ? { mine: x.mine, lasts: x.lasts } : {}; };   // (`told`: the hub's own list, null: it says none. What it knows of the money stands in the place of the bare names)
  return [...[...ids].flatMap((id) => {
    const l = lines.get(id), a = byId.get(id); if (!l) return !paid.length && a && a.type !== 'pooled' ? [{ id, name: a.name || id, agent: a.backend || null, billed: true }] : []; const of = (kind) => l.all.find((x) => x.kind === kind && !x.part), five = of('5h'), week = l.state === 'full' ? { ...l.limit, spent: true } : of('7d') || (five ? null : l.room);
    return [{ id, name: a ? a.name || id : `${getBackendMeta(l.backend).label} · ${l.name}`, agent: l.backend, ...limit(week), five: five && l.state !== 'full' ? limit(five) : null, ...(l.state === 'signin' ? { out: true } : {}), ...more(id) }];
  }), ...paid];
}

/** how many of its members run on another machine: with which account is that machine's to say, so none of theirs stands here, and the box says so */
export const farNow = (app, c) => { const live = new Map((app.sidebar._webuiSessions || []).map((w) => [w.id, w])); return c ? c.members.filter((m) => ((m.s && m.s.webuiId && live.get(m.s.webuiId)) || {}).host).length : 0; };

/** its per cent as every surface prints it: «≈» before one that is reckoned */
const pctOf = (a) => pctWords(weekWords(a.binds.used), a.binds.about);
/** how one stands, in a word or its figure */
const figure = (a) => (a.stands === 'out' ? tc('team', 'signed out') : a.stands === 'full' ? tc('team', 'used up') : a.stands === 'unread' ? tc('team', 'not available yet') : pctOf(a));
const whenAnew = (a) => (a.binds && a.binds.resets > Date.now() ? t('resets {date}', { date: dayAndTime(a.binds.resets) }) : '');
/** …at the head, where a full bar beside «used up» said the same twice: the day on which it can be used again */
const atHead = (a) => (a.stands === 'full' && a.binds.resets > Date.now() ? t('used up, resets {date}', { date: comesOn(a.binds.resets) }) : figure(a));

/** does it last until its week begins anew, as it goes now (`lasts`, the hub's: 'anew' it does, a moment: until then, null: nobody can say) */
const pace = (a) => (!['serves', 'short'].includes(a.stands) ? '' : a.lasts === 'anew' ? t('at this rate it lasts until then') : a.lasts > Date.now() ? t('at this rate used up {date}', { date: comesOn(a.lasts) }) : ''), mine = (a) => (a.mine > 0 ? t('{n}% of it by this team', { n: weekWords(a.mine) }) : a.mine === 0 ? t('not used by this team') : '');
/** REAL MONEY: what was paid, and of how much; of what was allowed and nobody counted yet that, and no sum; '' where there is none and none was allowed */
const paidOf = (a) => (typeof a.paid !== 'number' ? (typeof a.most === 'number' ? `${sum(a.most)} · ${unread(a)}` : a.most === 'none' ? unread(a) : '') : typeof a.most === 'number' ? t('{sum} of {most} used', { sum: sum(a.paid), most: sum(a.most) }) : a.paid > 0 || a.most === 'none' ? t('{sum} used', { sum: sum(a.paid) }) : ''), isOver = (a) => typeof a.most === 'number' && typeof a.paid === 'number' && a.paid >= a.most;

/** THE HEAD: html, '' where the team runs on no subscription of which this page has read anything, and no real money was paid or allowed. The money is never in the sum of the subscriptions */
export function accountsHtml(list) {
  const { weeks, able, billed } = accountsOf(list), money = billed.map(paidOf).filter(Boolean); if (!weeks.some((a) => a.stands !== 'unread') && !money.length) return '';
  // ui-words: how the line is drawn (used up), not a word on it
  const real = money.length ? `<span class="tw-acc paid"${billed.some(isOver) ? ' data-is="full"' : ''}><b>${escHtml(tc('team', 'Pay per use'))}</b><i>${escHtml(money.join(' · '))}</i></span>` : '', whole = weeks.map((a) => `${a.name}: ${figure(a)}${whenAnew(a) ? ` · ${whenAnew(a)}` : ''}`).join('\n'), gone = weeks.length - able, few = weeks.length <= FEW;
  return `<button type="button" class="tw-accounts${few ? '' : ' many'}" data-act="room"${named([weeks.length ? `${tc('team', 'Account usage this week')}\n${whole}` : '', money.length ? `${tc('team', 'Pay per use')}: ${money.join(' · ')}` : ''].filter(Boolean).join('\n'))}>${weeks.length ? `<span class="tw-acc-word">${escHtml(tc('team', 'Account usage this week'))}</span>` : ''}${few ? weeks.map((a) => `<span class="tw-acc" data-is="${a.stands}"><b>${escHtml(a.name)}</b>${['full', 'out', 'unread'].includes(a.stands) ? '' : bar(a.binds.used, a.stands)}<i>${escHtml(atHead(a))}</i></span>`).join('') : ''}${weeks.length ? `<span class="tw-acc-few">${escHtml(!gone ? t('{n} accounts, all available', { n: num(weeks.length) }) : !able ? t('No account available') : t('Accounts: {n} used up, {m} available', { n: num(gone), m: num(able) }))}</span>` : ''}${real}${UI_ICONS.chevronDown}</button>`;
}
/** …where it runs on none that this page has read, and its hub counts what was used: the press that says that */
export const spentPress = () => `<button type="button" class="tw-accounts" data-act="room"><span>${escHtml(tc('team', 'Usage'))}</span>${UI_ICONS.chevronDown}</button>`;
/** over which account real money went. The list that says so is made behind the sum, so what was paid already is never said to have been paid over nothing */
export const paidOver = (a) => [a.name, a.more > 0 ? t('and {n} more', { n: num(a.more) }) : ''].filter(Boolean).join(' ') || (a.paid > 0 ? tc('team', 'account not read yet') : tc('team', 'no account in use yet'));
/** the subscriptions by the program they belong to, in the order of `agents`, each program's own as they stood → [[program, its accounts]]; one of which nobody can say that stands last, under no head */
export const byProgram = (weeks, agents = []) => { const at = (x) => { const i = agents.indexOf(x); return !x ? Infinity : i < 0 ? agents.length : i; }; return [...new Set(weeks.map((a) => a.agent || null))].sort((a, b) => at(a) - at(b)).map((g) => [g, weeks.filter((a) => (a.agent || null) === g)]); };
/** THE BOX that a press on it opens. `list()`: the accounts as they stand now; `far()`: how many run elsewhere; it says them anew as long as it is open. `used(el, { deep, placed, shut })`: who used it, below them (./team-spent.js usedPart); a layer below the first stands there alone. `gives(btn)`: the box that allows real money to the whole team, null: this hub knows of no such right */
export function roomBox(btn, list, far = () => 0, used = null, gives = null, agents = []) {
  const pop = createPopover(btn, 'tw-pick tw-room'); if (pop._closedByAnchor) return null; const top = document.createElement('div'), low = document.createElement('div'); pop.append(top, low);
  const line = (a) => `<li class="tw-acc-l" data-is="${a.stands}"><span class="tw-acc-n">${escHtml(a.name)}</span>${bar(a.binds ? a.binds.used : 0, a.stands)}<span class="tw-acc-f">${escHtml(a.stands === 'serves' || a.stands === 'short' ? tc('team', '{n} used', { n: pctOf(a) }) : figure(a))}</span>${[whenAnew(a), pace(a), mine(a)].some(Boolean) ? `<span class="tw-dim">${escHtml([whenAnew(a), pace(a), mine(a)].filter(Boolean).join(' · '))}</span>` : ''}</li>`;
  /** one line of real money: the accounts by name, what was paid of how much and until when, and the press that allows more */
  // ui-words: how the line is drawn (used up), not a word on it
  const real = (a) => `<li class="tw-acc-l paid"${isOver(a) ? ' data-is="full"' : ''}><span class="tw-acc-n">${escHtml(paidOver(a))}</span><span class="tw-acc-pay">${[paidOf(a), a.most === 'none' ? tc('team', 'no limit') : '', a.till !== undefined && a.till !== null ? tillWords(a.till) : ''].filter(Boolean).map((x) => `<span>${escHtml(x)}</span>`).join(' · ')}</span>${gives ? `<button type="button" class="tl-val" data-gives>${escHtml(a.most === undefined || a.most === null ? tc('team', 'Allow…') : tc('team', 'Change…'))}${UI_ICONS.chevronDown}</button>` : ''}</li>`;
  const draw = () => { const { weeks, billed } = accountsOf(list()), there = far(), html = `${weeks.length ? `<h4>${escHtml(tc('team', 'Subscriptions, this week'))}</h4>${byProgram(weeks, agents).map(([g, l]) => `${g ? `<div class="tw-acc-of">${iconHtml({ backend: g })}<b>${escHtml(getBackendMeta(g).label)}</b></div>` : ''}<ul class="tw-accs">${l.map(line).join('')}</ul>`).join('')}` : ''}${billed.length || gives ? `<h4>${escHtml(tc('team', 'Pay per use'))}</h4><ul class="tw-accs">${(billed.length ? billed : [{ name: tc('team', 'not allowed') }]).map(real).join('')}</ul>` : ''}${there ? `<p class="tw-note">${escHtml(there === 1 ? t('1 member runs on another machine. Its account is not shown here.') : t('{n} members run on other machines. Their accounts are not shown here.', { n: num(there) }))}</p>` : ''}`; if (top._html !== html) { top._html = html; top.innerHTML = html; } };
  top.addEventListener('click', (e) => { if (!e.target.closest('[data-gives]') || !gives) return; e.stopPropagation(); pop.remove(); gives(btn); });
  draw(); const at = () => { if (btn.isConnected) endAt(btn, pop); }; at(); if (used) used(low, { deep: (is) => { top.hidden = is; }, placed: at, shut: () => pop.remove() }); return { draw: () => { if (pop.isConnected) draw(); } };
}
