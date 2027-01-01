// WHAT THE ACCOUNTS HAVE LEFT THAT A TEAM RUNS ON (row B-5418; ../team-use.js has the rule; the owner, 2026-12-31 19:31 PT), out of what this page knows already: each conversation that runs here names its account, and the page reads what every account used (./usage-meter.js). Nothing here asks a maker for anything.
//   AT THE HEAD OF THE WINDOW stands each subscription by itself, the scarcest first, by how much of its own week is used, and before them in words that these are accounts and that it is their week; one that is used up has no bar, but the day on which it can be used again. Where the head has no room for the names, and where there are more than a few, it says in words how many are used up and how many can still be used: of «2 are used up» alone three who looked once asked how many there are, and whether the work stands still.
//   A PRESS opens one box: each account a line, with its bar and when its week begins anew. Of a pool every account in it stands there, for its work goes to any of them. An account billed by use is named, and what it cost is not said: nobody has told this page.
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
import { bar } from './team-spent.js';

const FEW = 4;   // so many accounts stand at the head by name

/** one limit of a line as ../team-use.js has it, by what it stands at now; one that is over the pool's own bar is used up */
const limit = (x) => (x ? { used: x.spent ? 100 : stands(x), resets: x.resetAt || null, about: x.est !== null || x.over } : { used: null, resets: null });
/** THE ACCOUNTS THAT THE TEAM RUNS ON NOW, as ../team-use.js has one: those of the members that run on this machine, and of a pool all that are in it. A conversation that names no account runs on its program's own sign-in.
 *  How each stands is the one reading of an account that every surface of the page has (./account-lines.js). A program whose limits are of one group of models each (Google) has no one week: there it is the limit that bounds it */
export function accountsNow(app, c) {
  const all = ((app._accounts || {}).accounts) || [], live = new Map((app.sidebar._webuiSessions || []).map((w) => [w.id, w])), byId = new Map(all.map((a) => [a.id, a])), ids = new Set();
  for (const m of c.members) { const w = m.s && m.s.webuiId && live.get(m.s.webuiId); if (!w || w.host) continue; const a = byId.get(w.accountId); if (a && a.type === 'pooled') for (const id of memberIdsOf(a, all)) ids.add(id); else if (a) ids.add(a.id); else if (!w.accountId && (w.auth || {}).source === 'subscription') ids.add(ownIdOf(app, w.backend || 'claude')); }
  const lines = new Map(linesOf(app, Date.now()).map((l) => [l.id, l]));
  return [...ids].flatMap((id) => {
    const l = lines.get(id), a = byId.get(id); if (!l) return a && a.type !== 'pooled' ? [{ id, name: a.name || id, billed: true }] : []; const of = (kind) => l.all.find((x) => x.kind === kind && !x.part), five = of('5h'), week = l.state === 'full' ? { ...l.limit, spent: true } : of('7d') || (five ? null : l.room);
    return [{ id, name: a ? a.name || id : `${getBackendMeta(l.backend).label} · ${l.name}`, ...limit(week), five: five && l.state !== 'full' ? limit(five) : null, ...(l.state === 'signin' ? { out: true } : {}) }];
  });
}

/** how many of its members run on another machine: with which account is that machine's to say, so none of theirs stands here, and the box says so */
export const farNow = (app, c) => { const live = new Map((app.sidebar._webuiSessions || []).map((w) => [w.id, w])); return c ? c.members.filter((m) => ((m.s && m.s.webuiId && live.get(m.s.webuiId)) || {}).host).length : 0; };

/** its per cent as every surface prints it: «≈» before one that is reckoned */
const pctOf = (a) => pctWords(weekWords(a.binds.used), a.binds.about);
/** how one stands, in a word or its figure */
const figure = (a) => (a.stands === 'out' ? tc('team', 'signed out') : a.stands === 'full' ? tc('team', 'used up') : a.stands === 'unread' ? tc('team', 'not read') : pctOf(a));
const whenAnew = (a) => (a.binds && a.binds.resets > Date.now() ? t('anew {date}', { date: dayAndTime(a.binds.resets) }) : '');
/** …at the head, where a full bar beside «used up» said the same twice: the day on which it can be used again */
const atHead = (a) => (a.stands === 'full' && a.binds.resets > Date.now() ? t('used up, back {date}', { date: comesOn(a.binds.resets) }) : figure(a));

/** THE HEAD: html, '' where the team runs on no subscription of which this page has read anything */
export function accountsHtml(list) {
  const { weeks, able } = accountsOf(list); if (!weeks.some((a) => a.stands !== 'unread')) return '';
  const whole = weeks.map((a) => `${a.name}: ${figure(a)}${whenAnew(a) ? ` · ${whenAnew(a)}` : ''}`).join('\n'), gone = weeks.length - able, few = weeks.length <= FEW;
  return `<button type="button" class="tw-accounts${few ? '' : ' many'}" data-act="room"${named(`${tc('team', 'Use this week')}\n${whole}`)}><span class="tw-acc-word">${escHtml(tc('team', 'Use this week'))}</span>${few ? weeks.map((a) => `<span class="tw-acc" data-is="${a.stands}"><b>${escHtml(a.name)}</b>${['full', 'out', 'unread'].includes(a.stands) ? '' : bar(a.binds.used, a.stands)}<i>${escHtml(atHead(a))}</i></span>`).join('') : ''}<span class="tw-acc-few">${escHtml(!gone ? t('{n} accounts, all can be used', { n: num(weeks.length) }) : !able ? t('No account can be used now') : t('Accounts: {n} used up, {m} can be used', { n: num(gone), m: num(able) }))}</span>${UI_ICONS.chevronDown}</button>`;
}
/** …where it runs on none that this page has read, and its hub counts what was used: the press that says that */
export const spentPress = () => `<button type="button" class="tw-accounts" data-act="room"><span>${escHtml(tc('team', 'What it used'))}</span>${UI_ICONS.chevronDown}</button>`;
/** THE BOX that a press on it opens. `list()`: the accounts as they stand now; `far()`: how many run elsewhere; it says them anew as long as it is open. `used(el, { deep, placed, shut })`: who used it, below them (./team-spent.js usedPart); a layer below the first stands there alone */
export function roomBox(btn, list, far = () => 0, used = null) {
  const pop = createPopover(btn, 'tw-pick tw-room'); if (pop._closedByAnchor) return null; const top = document.createElement('div'), low = document.createElement('div'); pop.append(top, low);
  const line = (a) => `<li class="tw-acc-l" data-is="${a.stands}"><span class="tw-acc-n">${escHtml(a.name)}</span>${bar(a.binds ? a.binds.used : 0, a.stands)}<span class="tw-acc-f">${escHtml(a.stands === 'serves' || a.stands === 'short' ? tc('team', '{n} used', { n: pctOf(a) }) : figure(a))}</span>${whenAnew(a) ? `<span class="tw-dim">${escHtml(whenAnew(a))}</span>` : ''}</li>`;
  const draw = () => { const { weeks, billed } = accountsOf(list()), there = far(), html = `${weeks.length ? `<h4>${escHtml(tc('team', 'Subscriptions, this week'))}</h4><ul class="tw-accs">${weeks.map(line).join('')}</ul>` : ''}${billed.length ? `<h4>${escHtml(tc('team', 'Paid by use, in real money'))}</h4><ul class="tw-accs">${billed.map((a) => `<li class="tw-acc-l paid"><span class="tw-acc-n">${escHtml(a.name)}</span></li>`).join('')}</ul>` : ''}${there ? `<p class="tw-note">${escHtml(there === 1 ? t('1 member runs on another machine: its account is not shown here.') : t('{n} members run on other machines: their accounts are not shown here.', { n: num(there) }))}</p>` : ''}`; if (top._html !== html) { top._html = html; top.innerHTML = html; } };
  draw(); const at = () => { if (btn.isConnected) endAt(btn, pop); }; at(); if (used) used(low, { deep: (is) => { top.hidden = is; }, placed: at, shut: () => pop.remove() }); return { draw: () => { if (pop.isConnected) draw(); } };
}
