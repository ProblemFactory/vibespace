// MANAGE AGENTS IN NAMES, FIGURES AND ICONS (row B-6631, the fourth sample: «文字过度密集了，能用图标表达的尽量不要用文字»). One card a program: its head, its pools, its accounts. What is no name and no figure is an icon with
// a tooltip, and stands in words at the head of its row's «…» menu (a phone has no pointer). It asks the hub nothing: every figure is one the page has already (account-lines.js).
//
//   AN ACCOUNT STANDS ONCE, ALWAYS, with everything it has, whether it is in no pool, in one or in three. A POOL IS A REFERENCE: one line, its name on its own colour, with how many of its accounts can serve and the one it uses now. Nothing here folds an account away.
//     a press on that one's name → its row, lit up once · a press on the pool's line, or on its name after an account's → its members stay bright, the others go paler, until the next press · an account's row wears the
//     pool's name in the pool's colour, whatever machine is chosen: whose member it is, is a fact of the account
//   A MACHINE IS NO ACCOUNT. The sign-in that a program has by itself on a machine is an account like the others, by its address; where it is one of the list, that one's row says so and counts what runs on it. The
//     computer VibeSpace runs on is one of the machines, by its own name; that it is that one, its tooltip says.
//   WHAT FIVE READERS WHO DID NOT KNOW THE PAGE COULD NOT READ stands otherwise since: an old or estimated figure is «≈64%» and no clock, where nobody read anything the row says so in words, a stored reset is said in words («用一次重置，剩 1 次»), the coin was money beyond a
//     subscription and nothing else, a pool's line names the account it uses and has no sums, a machine's chip only filters.
//   A SIGN THAT HAS TO BE GUESSED AT IS A WORD, OR GONE (the first look, 01-01: HOUSE.md). The star, the three circles behind a name, the plus, the small screen with a figure, the programs' marks at a key, dashed and pale rings: each had its readers who took it for something else. What a group of rows is, and what its
//     figures are, stands once over it.
//   ICONS ARE FOR WHAT ASKS SOMETHING, or is a figure. What only explains (on which machines it runs, that a key is paid by use, where it came from, when it was read) stands at the head of the «…».
//   THE WORDS ARE STILL IN THE ROW (`.acct-words`, not drawn): the chips that the page has always made, with their presses. `flagsOf` says them as icons; a press on an icon is the press on its words. So what a
//   chip means, and what it does, is written in one place, and the poll that patches a chip needs to know nothing of icons.
//   WHAT ELEVEN MORE READERS STUMBLED OVER stands otherwise since: with one machine chosen, what cannot run there (a pool, a third party's key) is not on the page; money paid beyond a subscription is «已付 $37.40» and no coin; a limit whose reset has come is «≈0%» and no dashed ring; a press on
//   their number names the conversations; the id of an account stands at the head of its «…»; the fullest comes first in each group; and a finger that rests on an icon is told its words.
import * as I18N from './i18n.js';
import { copyText, createPopover, escHtml, showContextMenu, uiScale } from './utils.js';
import { UI_ICONS } from './icons.js';
import { createBackendIconHtml, getBackendMeta } from './agent-meta.js';
import { linesOf } from './account-lines-view.js';
import { canServe, limitsRead, memberIdsOf, stands } from './account-lines.js';
import { money, monthFrom, spendNow } from './account-money.js';
import { ago, dayAndTime, durationMark } from './page-time.js';
import { openHtml, turnBlock, turnLine } from './account-folds.js';
import { noteDoorHtml, noteHtml, noteLine } from './account-note.js';
import { whoWhen } from './who-set.js';
const t = (s, p) => I18N.t(s, p), tc = (at, s) => (typeof I18N.tc === 'function' ? I18N.tc(at, s) : t(s));

/** THE ORDER OF NAMES on this page, the same in every browser: those in Latin letters first, then by the page's language (Chinese by its sounds) */
const latin = (s) => /^[\x00-\x7f]/.test(s);
export const byName = (a, b) => { const x = String(a || ''), y = String(b || ''); return latin(y) - latin(x) || x.localeCompare(y, typeof I18N.resolveLang === 'function' ? I18N.resolveLang() : undefined, { numeric: true, sensitivity: 'base' }); };

/** the card of a program, empty, at its place in the page */
export function programCard(body, key) {
  const card = document.createElement('section'); card.className = 'prog-card'; card.dataset.program = key;
  body.appendChild(card); return card;
}
export const programMark = (key) => createBackendIconHtml(key, { className: 'prog-mark', title: getBackendMeta(key).label });

/** an icon that is an act → its button. `n`: a small figure beside it · `say`: the word that always stands beside it · `word`: said beside it where there is no pointer to ask (the popover on a phone) · `tone`: 'warn' | 'bad' | 'new' */
export function iconButton({ icon, tip, n = '', say = '', word = '', cls = '', tone = '', pops = '', act = null }) {
  const b = document.createElement('button'); b.type = 'button'; b.className = ['acct-icon', cls, tone && 'is-' + tone].filter(Boolean).join(' ');
  b.innerHTML = icon + (n === '' ? '' : `<b>${escHtml(String(n))}</b>`) + (say ? `<span class="acct-icon-say">${escHtml(say)}</span>` : '') + (word ? `<span class="acct-icon-word">${escHtml(word)}</span>` : ''); b.title = tip; b.setAttribute('aria-label', tip); if (pops) b.setAttribute('aria-haspopup', pops); if (act) b.onclick = (e) => { e.stopPropagation(); act(b); };
  return b;
}

// ── the rows ──
/** a name whose last word is short keeps that word where the name is cut («Chat… 主号», «Chat… 二号»): it is what tells one of a series from the next */
const nameHtml = (name) => { const m = /^(\S.{2,}\s)(\S{1,4})$/u.exec(name || ''); return m ? `<span>${escHtml(m[1])}</span><b>${escHtml(m[2])}</b>` : escHtml(name); };
/** ONE ROW, whatever it is: a narrow place for the arrow of a folded line, and for the pen of a note (what the row is, its group says: a crown, a key and three circles stood here, and were guessed at) · name, and under it the person's own note (`note`: null where it can carry none) · conversations and pools, behind the name at every width (`more`: what a folded line leaves out first) · flags · rings, of a key what it was billed · star and «…». `after`: what belongs to the name; `words`: what is said by icons, `asks`: a question to the person with its answers */
export function rowHtml({ id, cls = '', data = '', kind = '', name, tip = '', note = null, after = '', more = '', convs = '', words = '', asks = '', cell = '', cellAttrs = '', star = '', menu = '' }) {
  return `<div class="acct-key-row${cls ? ' ' + cls : ''}${noteLine(note) ? ' is-noted' : ''}" data-id="${escHtml(id)}"${data}>
      <span class="acct-kind" title="${escHtml(kind)}"></span>${openHtml(name)}
      <span class="acct-key-main"><span class="acct-key-name" title="${escHtml(tip || name)}">${nameHtml(name)}</span>${after}<span class="acct-more">${convs}${more}${note === null ? '' : noteDoorHtml()}</span>${noteHtml(note)}</span><span class="acct-flags"></span>
      <span class="acct-usage-cell"${cellAttrs}>${cell}</span><span class="acct-paid" role="img"></span>
      <span class="acct-key-actions">${star}${menu}</span>${asks}<span class="acct-words" hidden>${words}</span></div>`;
}
/** the figures beside a ring that has none: nothing, for the empty dashed ring says it */
const NO_FIG = '<span class="acct-donut-fig"></span>';
/** how many conversations run on it: a press names them (brought up to date by drawProgramFacts) */
export const convsHtml = (id) => `<button type="button" class="acct-convs" data-convs="${escHtml(id)}" hidden></button>`;
/** where there are no figures: nobody has read them, or they are in doubt. In words: two dashed rings had to be guessed at */
export const noRings = (tip, word = t('usage not read yet')) => `<span class="acct-usage"><span class="acct-unread" title="${escHtml(tip)}">${escHtml(word)}</span></span>`;

/** the colours that tell the pools of one card apart: the theme's own, none that says how full a limit is; the reddish one last. By the pools' order in the list, so a star or a name changes none */
const HUES = ['var(--blue)', 'var(--magenta)', 'color-mix(in srgb, var(--green) 45%, var(--blue))', 'color-mix(in srgb, var(--magenta) 40%, var(--blue))', 'var(--text-secondary)', 'color-mix(in srgb, var(--yellow) 42%, var(--magenta))'];
export const poolHues = (pools) => new Map(pools.map((p, i) => [p.id, i < HUES.length ? HUES[i] : `color-mix(in srgb, ${HUES[i % 5]} ${Math.max(35, 75 - 12 * Math.floor(i / 5))}%, var(--text))`]));
/** the pools of an account, after its name: a press lights that pool up, as one on the pool's line does. By its name, in its colour: its sign alone was read as a heart. Which account a pool is on stands in the pool's own line */
export const poolMarksHtml = (a, pools, all, hues) => { const its = pools.filter((p) => memberIdsOf(p, all).includes(a.id)); return its.length ? `<span class="acct-in">${its.map((p) => { const now = p.current === a.id, w = now ? t('in the pool “{pool}”: its new conversations start here', { pool: p.name }) : t('in the pool “{pool}”', { pool: p.name }); return `<button type="button" class="acct-in-pool${now ? ' is-now' : ''}" data-of="${escHtml(p.id)}" style="--hue:${hues.get(p.id)}" title="${escHtml(w)}" aria-label="${escHtml(w)}"><span>${escHtml(p.name)}</span></button>`; }).join('')}</span>` : ''; };
/** what stands after a pool's name, and in its rings' place: filled by drawProgramFacts */
export const poolCanHtml = () => '<span class="acct-pool-can"></span>', poolUsesSlot = () => '<span class="acct-pool-uses"></span>';

/** the rows of one program in their places: its pools, then ALL its accounts. `rows` = [{ a, html }] in the list's order, `own` = the machines' own sign-ins that are no account of the list */
export function rosterHtml(rows, { own = [] } = {}) {
  const isPool = (r) => !!(r.a.pooled || r.a.type === 'pooled'), group = (xs, cls, over = '') => (xs.length ? `<div class="acct-group ${cls}">${over}${xs.map((r) => r.html).join('')}</div>` : ''), key = (r) => (r.a.own ? !!r.a.key : r.a.type !== 'subscription');
  const its = [...rows.filter((r) => !isPool(r)), ...own].sort((x, y) => byName(x.a.name, y.a.name));
  return group(rows.filter(isPool), 'is-pools', overHtml(t('Account pools'))) + group(its.filter((r) => !key(r)), 'is-subs', colsHtml()) + group(its.filter(key), 'is-keys', paysHtml());
}
/** WHAT A GROUP OF ROWS IS, once over it: the sign of each (three circles, a crown, a key) was guessed at, or read as a heart */
const overHtml = (words, more = '', cls = '') => `<div class="acct-over${cls}"><b>${escHtml(words)}</b>${more}</div>`;
/** …over the subscriptions what their figures are as well: how much is used, and how long until it starts over. Over the small rings of the folded lines, which have no room for a word in them, which is which (public/style.css shows the one or the other, and of the three those that the card has) */
const colsHtml = () => overHtml(t('Subscriptions'), `<span class="acct-over-figs">${escHtml(t('used · until it starts over'))}</span><span class="acct-cols" aria-hidden="true"><i>${escHtml(tc('limits', 'used'))}</i><i data-c="5h">5h</i><i data-c="7d">7d</i><i data-c="cap">${escHtml(t('Model'))}</i></span>`, ' is-cols');
export const paysHtml = () => overHtml(t('Paid by use'), `<span class="acct-over-figs is-paid">${escHtml(t('spent'))}</span>`);

// ── a pool and its members ──
/** which rows of the list are the pool's: the others go paler, and can still be read. A second press lets go */
export function lightPool(list, id, members) {
  const on = list.dataset.lit === id ? '' : id; if (on) list.dataset.lit = on; else delete list.dataset.lit;
  for (const r of list.querySelectorAll('.acct-key-row')) { const its = r.dataset.id === on || members.includes(r.dataset.id); r.classList.toggle('is-pale', !!on && !its); r.classList.toggle('is-lit', !!on && its); if (r.dataset.pooled) r.setAttribute('aria-pressed', String(r.dataset.id === on)); }
  return on;
}
/** what scrolls around an element of the page */
const viewOf = (el) => { let v = el.parentElement; while (v && !(v.scrollHeight > v.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(v).overflowY))) v = v.parentElement; return v; };
/** …and its first member comes into view, under the pool's own line where there is room for both */
function showLit(list, id) {
  const pool = list.querySelector(`.acct-key-row[data-id="${CSS.escape(id)}"]`), first = [...list.querySelectorAll('.acct-key-row.is-lit')].find((r) => r !== pool); if (!pool || !first) return;
  const view = viewOf(list); if (!view) return;
  const v = view.getBoundingClientRect(), head = (list.closest('.prog-card')?.querySelector('.prog-head')?.getBoundingClientRect().height || 0) + 4, r = first.getBoundingClientRect(); if (r.top >= v.top + head && r.bottom <= v.bottom) return;
  const up = pool.getBoundingClientRect().top - v.top - head; view.scrollBy({ top: (r.bottom - up <= v.bottom ? up : r.top - v.top - head) / uiScale(), behavior: 'smooth' });
}
/** «here it is»: lit up once */
/** is the page that `el` is drawn for still there? The block of the programs is drawn off the page and put there when it is ready (`__page`: manage-agents.js) */
export const drawnFor = (el) => { const sec = el.closest?.('.agents-machine-sec'); return ((sec && sec.__page) || el).isConnected; };
const light = (el) => { el.classList.remove('acct-row-found'); void el.offsetWidth; el.classList.add('acct-row-found'); };
export function landOn(row) { if (!row) return; row.scrollIntoView({ block: 'nearest' }); light(row); }
/** a press on a pool's line (not on one of its buttons), on its icon after a name, or on one of its marks → true: it was one */
export function poolPress(e, { members = () => [], keep = () => { } } = {}) {
  const list = e.target.closest?.('.acct-list'), mark = e.target.closest?.('.pool-now[data-go]'), of = e.target.closest?.('.acct-in-pool'), row = e.target.closest?.('.acct-pool-row'); if (!list || !(row || of)) return false;
  if (mark) { landOn(list.querySelector(`.acct-key-row[data-id="${CSS.escape(mark.dataset.go || '')}"]`)); return true; }
  if (!of && e.target.closest('button:not(.acct-open), a, [role="button"]:not(.acct-pool-row)')) return false;
  const id = of ? of.dataset.of : row.dataset.id, open = of ? null : turnLine(row); if (open !== null && (list.dataset.lit === id) === open) return true;   // (where lines fold it opens, and its members are lit up as long as it stands open)
  const on = lightPool(list, id, members(id)); keep(on); if (on && !of) showLit(list, on); return true;
}

const set = (el, html) => { if (el && el.__html !== html) { el.__html = html; el.innerHTML = html; } }, say = (el, words) => { if (el && el.textContent !== words) el.textContent = words; }, tip = (el, words) => { if (el && el.title !== words) { el.title = words; if (el.getAttribute('role') === 'img') el.setAttribute('aria-label', words); } };
/** THE ACCOUNT THAT A POOL USES NOW, in words: a press goes to its row, where that is on this page. (A small square for each member stood here, and a ring before it: how many can serve is said beside the pool's name, and which are whose at their own names) */
const nowHtml = (l, here) => { const w = [l.name, t('new conversations start here')].join(' · '), c = `class="pool-now" title="${escHtml(w)}"`, inside = escHtml(t('in use: {name}', { name: l.name })); return here ? `<button type="button" ${c} data-go="${escHtml(l.id)}">${inside}</button>` : `<span ${c}>${inside}</span>`; };

// ── the icons of a row ──
/** HOW WIDE WORDS STAND, at the most, at `px` a letter's height: a full-width sign is as wide as it is high, and a thin letter takes about half of another's (by one width for all «sign-in: 13h left» was taken for a third wider than it is, and its icon would stand where the words have room).
 *  Never less than they are, in a wide face either: what is taken for narrower than it is stands in a place that cuts its last letter */
export const wordsWide = (s, px) => [...String(s ?? '')].reduce((w, c) => w + (c > '\u2e7f' ? 1 : /[ijlftrI:;,.·|'’!()\[\] -]/.test(c) ? 0.38 : /[mwMW@%]/.test(c) ? 1 : /[A-Z]/.test(c) ? 0.72 : 0.64) * px, 0);
/** a sign: an icon, a word, or both. `small`: the icon that stands for a word where a line is at its narrowest */
const flagHtml = ({ f, icon = '', small = '', n = '', w, tone = '' }) => `<button type="button" class="acct-flag${tone ? ' is-' + tone : ''}${icon ? '' : ' is-word'}${small ? ' has-small' : ''}" data-f="${f}" title="${escHtml(w)}" aria-label="${escHtml(w)}">${icon || small}${n === '' ? '' : `<b>${escHtml(String(n))}</b>`}</button>`;
/** WHEN A USED-UP LIMIT STARTS OVER, for a folded line, beside its rings: five readers of five asked that first of a red ring. The time of the ring itself, so that the clock that moves it moves this too: of the limits that stop the whole account the last to come back. With what it is the time of, or
 *  not at all: «22h» alone was read as the life of a sign-in. Of one that goes on, paid by use, the line says that and no time. Where one model alone is used up the account goes on, and the line says which: «Fable used up» (its time is at the ring, one press deeper) */
const backHtml = (row) => {
  if (row.dataset.out === '1' || row.matches('.is-away')) return ''; const cols = (c) => [...row.querySelectorAll(`.acct-usage-cell .acct-donut-col.${c}`)], eta = (c) => c.querySelector('.acct-donut-eta[data-at]'), at = (c) => Number(eta(c).dataset.at);
  const piece = (c, cls, html) => `<span class="acct-back${cls}" title="${escHtml((c.querySelector('.acct-donut-fig') || {}).title || '')}">${html}</span>`, out = cols('is-out').filter((c) => eta(c) && eta(c).textContent).sort((x, y) => at(y) - at(x))[0];
  if (out) { const [a, z] = t('{left} to reset', { left: '\u0001' }).split('\u0001'); return piece(out, ' is-bad', escHtml(a) + eta(out).outerHTML + escHtml(z)); }
  const one = cols('is-out').length ? null : cols('is-spent').at(-1); let g = one; while (g && !g.matches('.acct-ring-group')) g = g.nextElementSibling;
  const what = g ? g.textContent : one ? (one.querySelector('.acct-donut-name') || {}).textContent : ''; return what ? piece(one, ' is-bad', escHtml(t('{what} used up', { what }))) : '';
};
/** how many can serve, of how many: with its word, for «13/17» alone was read as thirteen that are used now. In one piece, so that a narrow head drops it whole */
const usable = (ok, n) => t('{ok}/{n} usable', { ok, n }).replace(/ /g, '\u00a0');
const signLeft = (left) => t('sign-in: {left} left', { left });
const clean = (s) => String(s || '').replace(/\s+/g, ' ').replace(/^[\s·・]+|[\s·・]+$/g, '');
/** what the row's words say, as icons, those that ask something of the person first → [{ f, icon (none: `n` is a word), n: the figure beside it, w: its tooltip, h: what the head of the «…» says of it, tone, quiet: said there alone }] */
function flagsOf(row, now, month = null) {
  const f = row.__facts || {}, a = f.a || {}, box = row.querySelector('.acct-words'), out = []; if (!box) return out;
  const red = (el) => /--red/.test(el.getAttribute('style') || '') || el.classList.contains('acct-login-refused'), both = (el) => [clean(el.textContent), el.title].filter(Boolean).join(' · '), q = (s) => box.querySelector(s), ls = a.loginState || {}, snap = f.snap && f.snap(), u = snap && snap.u;
  // a question that waits for the person's word (it stands under the line, whole: a press lights it up)
  const asks = row.querySelector('.acct-asks'); if (asks) { const said = clean(asks.title); out.push({ f: 'asks', icon: UI_ICONS.ask, w: said, h: said, tone: 'warn' }); }
  // the sign-in first: over or refused, ends soon, a token. One icon, the door, for all of them: a press signs in
  for (const c of box.querySelectorAll('.acct-login-chip:not(.acct-login-quiet)')) {
    const ends = ['expiring', 'oat-only'].includes(ls.state) && ls.msLeft > 0 && !red(c), over = ['expired', 'logged-out'].includes(ls.state) && !a.leaving && !a.signInRefused, left = ends ? durationMark(ls.msLeft, { hoursFrom: 90, daysFrom: 2160 }) : '';
    if (ends && ls.state === 'expiring') { const h = t('the sign-in ends in {left} ({when})', { left, when: dayAndTime(now + ls.msLeft, { now }) }); out.push({ f: 'signin', small: UI_ICONS.signIn, n: signLeft(left), w: t('{what}: sign in again', { what: h }), h, tone: 'warn' }); }   // (in words: «13h» beside the door was read as thirteen hours to wait, and as the time a limit comes back)
    else if (over) { const h = [t('login has ended'), ls.refreshExpiresAt > 0 && ls.refreshExpiresAt < now ? dayAndTime(ls.refreshExpiresAt, { now }) : ''].filter(Boolean).join(' · '); out.push({ f: 'signin', icon: UI_ICONS.signIn, n: t('Sign in'), w: t('{what}: sign in again', { what: h }), h, tone: 'bad' }); }   // (the one row that serves nobody until the person acts: its door says what it is, where a line has the room)
    else out.push({ f: 'signin', ...(left ? { small: UI_ICONS.signIn, n: signLeft(left) } : { icon: UI_ICONS.signIn }), w: both(c), h: clean(c.textContent), tone: red(c) ? 'bad' : 'warn' });
  }
  if (f.signIn && !out.some((x) => x.f === 'signin')) out.push({ f: 'signin', icon: UI_ICONS.signIn, w: t('{what}: sign in', { what: f.signIn }), h: f.signIn, tone: 'warn' });
  for (const c of box.querySelectorAll('.acct-serve-chip, .acct-serve-chip-off')) out.push({ f: 'serve', icon: UI_ICONS.alert, w: both(c), h: clean(c.textContent), tone: 'bad' });
  const oat = q('[data-oat]'); if (oat) out.push({ f: 'token', ...(a.oatDaysLeft > 0 && a.oatDaysLeft <= 30 ? { small: UI_ICONS.signIn, n: t('token: {left} left', { left: durationMark(a.oatDaysLeft * 86400e3) }) } : { icon: UI_ICONS.signIn }), w: a.oatDaysLeft > 0 && a.oatDaysLeft <= 30 ? t('its long-lived token ends in {n} days: a new one', { n: a.oatDaysLeft }) : both(oat), h: clean(oat.textContent), tone: red(oat) ? 'bad' : 'warn' });
  // money: only where it is billed NOW; that it may be, once it is used up, and that a key always is, are words
  const coin = q('.credits-chip'), spend = spendNow(u, now, month), spent = spend ? `${money(spend.used)}${spend.limit ? ' / ' + money(spend.limit) : ''}` : '';
  if (coin && coin.dataset.credits !== 'allowed') { const w = t('billed per use now'), h = spend ? t('{what} this month', { what: [w, spent].join(' · ') }) : w; out.push({ f: 'coin', n: t('paying'), w, h, tone: 'warn' }); }   // (in a word: of the coin nobody could tell whether it is spent or left. How much stands in the «…»: no dollar stands at a subscription, r19869)
  else if (coin) out.push({ f: 'coin', quiet: true, h: t('goes on paid by use once it is used up') });
  const lent = q('.acct-fb-line'), lentN = (a.fallbackStatus || []).reduce((n, x) => n + (Number(x && x.running) || 0), 0); if (lent) { const w = clean([...lent.childNodes].filter((x) => x.nodeName !== 'BUTTON').map((x) => x.textContent).join(' ')); out.push({ f: 'lent', icon: UI_ICONS.plug, n: lentN || '', w: [w, q('.pool-fb-back') ? clean(q('.pool-fb-back').textContent) : ''].filter(Boolean).join(' · '), h: w, tone: 'warn' }); }
  const reset = q('.acct-reset-use'); if (reset) { const h = clean(q('.acct-reset-chip').textContent), n = Number((h.match(/\d+/) || [])[0]) || 1; out.push({ f: 'reset', n: t('Reset early, {n} left', { n }), w: reset.disabled ? h : [n === 1 ? t('1 stored reset: a used-up limit starts over at once. A press asks first') : t('{n} stored resets: a used-up limit starts over at once. A press asks first', { n }), h.split(' · ')[1]].filter(Boolean).join(' · '), h }); }   // (as what a press does: «Reset» was read as a state, and as one that starts at once. How many are stored: the tip, and the head of the «…»)
  // …what stands in the way of a figure, and what a try did
  for (const c of box.querySelectorAll('.acct-key-foreign, .acct-refresh-err, .acct-warn')) { const does = c.matches('.acct-mark-try-trying') ? 'run' : c.matches('.acct-mark-try-served') ? 'done' : '', w = clean([...c.childNodes].filter((x) => x.nodeName !== 'BUTTON').map((x) => x.textContent).join(' ')).replace(/^⚠\s*/, ''); out.push({ f: 'alert', icon: does ? UI_ICONS[does === 'run' ? 'refresh' : 'check'] : UI_ICONS.alert, w, h: w, tone: does || (c.classList.contains('acct-refresh-told') && !c.classList.contains('usage-warn') ? '' : 'warn'), from: c }); }   // (a try that runs turns, one that was served is ticked: two readers of two took the standing «!» for a press that had done nothing)
  if (row.__soon) out.push({ f: 'soon', quiet: true, h: row.__soon });   // (manage-agents.js markSoonRows)
  // one limit much older than the others, or a read that failed: its figure on the row is «≈64%», the words are at the head of the «…»
  const old = row.querySelector('.acct-usage'); if (old && old.dataset.old && row.dataset.out !== '1') out.push({ f: 'old', quiet: true, h: old.dataset.old, tone: old.dataset.oldTone === 'warn' ? 'warn' : '' });
  return out;
}
/** A MENU NEVER LIES OVER THE BUTTON THAT OPENED IT, where there is room beside it: near the lower edge it was moved up, and stood with «put it into a pool» right under the pointer that had just pressed. `r`: the button's place */
export function besideButton(pop, r) {
  const q = pop.getBoundingClientRect(); if (!(q.top < r.bottom && q.bottom > r.top && q.left < r.right && q.right > r.left)) return pop;
  const x = r.right + 6 + q.width <= innerWidth - 4 ? r.right + 6 : r.left - 6 - q.width; if (x >= 4) pop.style.left = x / uiScale() + 'px';
  return pop;
}
/** the way from a conversation's name to its chat */
const talkOpen = (app, s) => () => { const x = ((app.sidebar || {})._allSessions || []).find((y) => y && y.webuiId === s.id) || {}; app._agentsYield?.(); app.attachSession(s.id, s.name || '', s.cwd, { mode: s.mode || 'chat', backend: s.backend || 'claude', backendSessionId: s.backendSessionId || x.backendSessionId || x.sessionId }); };
/** the conversations of a row, one a line; a name leads to its chat */
function convsMenu(app, el, its) {
  const r = el.getBoundingClientRect();
  besideButton(showContextMenu(r.left, r.bottom + 4, its.map((s) => ({ label: s.name || t('Conversation'), title: [s.hostName, s.cwd].filter(Boolean).join(' · '), action: talkOpen(app, s) })), 'context-menu', { extraClass: 'row-more-menu row-convs-menu' }), r);
}
/** a press on an icon is the press on the words it stands for; one that is no act, or that has several answers, says its words in a small menu (a phone has no tooltip) → true: it was one */
export function flagPress(e) {
  const talks = e.target.closest?.('.acct-convs'); if (talks) { talks.__open?.(); return true; }
  const b = e.target.closest?.('.acct-flag'), row = b && b.closest('.acct-key-row'), box = row && row.querySelector('.acct-words'); if (!box) return false;
  const f = row.__facts || {}, its = (row.__flags || []).filter((x) => !x.quiet)[[...row.querySelectorAll('.acct-flag')].indexOf(b)] || {}, go = (s) => { const el = box.querySelector(s); if (el) el.click(); return !!el; }, r = b.getBoundingClientRect();
  if (b.dataset.f === 'asks') { landOn(row.querySelector('.acct-asks')); return true; }
  if (b.dataset.f === 'signin' && (go('.acct-login-chip:not(.acct-login-quiet)') || (f.signInNow && (f.signInNow(), true)))) return true;
  if (b.dataset.f === 'token' && f.tokenNow) { f.tokenNow(); return true; }
  if (b.dataset.f === 'serve' && go('.acct-serve-chip, .acct-serve-chip-off')) return true;
  if (b.dataset.f === 'reset' && !box.querySelector('.acct-reset-use').disabled && go('.acct-reset-use')) return true;
  const answers = b.dataset.f === 'lent' ? [...box.querySelectorAll('.pool-fb-back')] : its.from ? [...its.from.querySelectorAll('button')] : [];
  besideButton(showContextMenu(r.left, r.bottom + 4, [{ caption: its.h || its.w || b.title }, ...answers.map((x) => ({ label: clean(x.textContent), title: x.title, action: () => x.click() }))], 'context-menu', { extraClass: 'row-more-menu row-head-menu' }), r);
  return true;
}

/** the conversations that run on it, by their names, each a press to its chat (a folded line has no room for their number); of many the first five */
const talksHtml = (row) => { const its = row.__talks || [], some = its.length > 6 ? its.slice(0, 5) : its; return its.length ? `<span class="row-head-talks">${UI_ICONS.robot}${some.map((x, i) => `<button type="button" class="row-head-talk" data-talk="${i}">${escHtml(x.name)}</button>`).join('')}${some.length < its.length ? `<button type="button" class="row-head-talk" data-talk="all">+${its.length - some.length}</button>` : ''}</span>` : ''; };
/** WHAT LEFT THE ROW, IN WORDS: the head of its «…» menu, a few short lines (address and plan · its pools and where it runs · its conversations · when each limit is back · how old that is, and what asks something · money) → html */
export function rowHeadHtml(row, now = Date.now()) {
  const chosenBy = (r) => { const b = r.querySelector('.acct-def[data-who]'); return b ? t('Default chosen by: {who}', { who: whoWhen(JSON.parse(b.dataset.who)) }) : ''; };   // (the word on the line says that it is the default: who made it that is asked now and then)
  const f = row.__facts || {}, snap = f.snap && f.snap(), u = snap && snap.u, line = (xs) => xs.filter(Boolean).join(' · '), esc = (s) => escHtml(s);
  const ls = u ? limitsRead(snap.home ? snap.raw : u, snap.est || null, now, { home: !!snap.home, pair: f.pair }) : [], by = new Map();
  for (const l of ls) { const m = (l.group ? l.group.replace(/\s+models$/i, '').replace(/\s+and\s+/i, ' / ') + ' ' : '') + (l.kind === '5h' ? '5h' : l.kind === '7d' ? '7d' : l.name || ''), w = l.over ? t('reset · unconfirmed') : l.resetAt ? dayAndTime(l.resetAt, { now }) : ''; if (w) by.set(w, [...(by.get(w) || []), m]); }
  const resets = [...by].map(([w, ms]) => `${ms.join(' / ')} ${w}`), at = u && Number(u.fetchedAt), all = row.__flags || [], hot = all.filter((x) => x.h && (x.tone === 'warn' || x.tone === 'bad')), soft = all.filter((x) => x.h && !hot.includes(x));
  const pools = [...row.querySelectorAll('.acct-in-pool')].map((x) => `<span class="row-head-pool" style="${escHtml(x.getAttribute('style'))}">${x.innerHTML}</span>`), where = f.where, id = f.a && !f.a.own ? String(f.a.id || '') : '';
  return [esc(line(f.head || [])), [...pools, where ? `<span class="row-head-pool" title="${esc(where.words)}">${UI_ICONS.monitor}${esc(where.names || where.name)}</span>` : ''].filter(Boolean).join(''), esc(line((f.also || []).map((x) => (typeof x === 'function' ? x() : x)))), esc(chosenBy(row)),
    talksHtml(row), resets.length ? esc(t('resets {when}', { when: resets.join(' · ') })) : '', at ? esc(t('read {when}', { when: ago(at, { now }) })) : row.querySelector('.acct-rings') && !hot.length ? esc(t('not read yet')) : '',
    ...hot.map((x) => `<span class="is-hot">${esc(x.h)}</span>`), ...soft.map((x) => esc(x.h)), row.__money ? esc(row.__money) : '', id ? `<button type="button" class="row-head-id" data-copy="${esc(id)}" title="${esc(t('Copy its ID'))}" aria-label="${esc(`${t('Copy its ID')}: ${id}`)}"><small>ID</small>${esc(id)}${UI_ICONS.copy}</button>` : '']
    .filter(Boolean).map((x) => `<span class="row-head-line">${x}</span>`).join('');
}

/** the live conversations that run on a row's account: its pool stands on it, or it was picked, or it is what the machine they run on is signed in as. `at`: that machine alone (null: all) */
function runsOn(row, live, at) {
  const el = row.querySelector('.acct-convs'), program = row.closest('.prog-card')?.dataset.program || row.__program; if (!el) return [];
  const id = el.dataset.convs, m = row.dataset.machine, on = m !== undefined ? [m] : (row.__facts && row.__facts.ownOn) || [], own = (s) => !s.accountId && (s.backend || 'claude') === program && on.includes(s.host || '');
  return live.filter((s) => s && (at === null || (s.host || '') === at) && (own(s) || (m === undefined && ((s.auth && s.auth.poolTargetId) || s.accountId) === id)));
}
/** how full an account is, for its place in the list: the fullest of the limits that hold the whole of it (of several groups of models, the one with most room); -1: nobody has read it */
function fullOf(row, now) {
  const f = row.__facts || {}, snap = f.snap && f.snap(), u = snap && snap.u; if (!u || !f.pair) return -1;
  const ls = limitsRead(snap.home ? snap.raw : u, snap.est || null, now, { home: !!snap.home, pair: f.pair }), top = (xs) => Math.max(-1, ...xs.map(stands));
  return snap.home ? Math.min(...[...new Set(ls.map((l) => l.group))].map((g) => top(ls.filter((l) => l.group === g))).concat(ls.length ? [] : [-1])) : top(ls.filter((l) => !l.part));
}
/** WHERE THE PRESS ON «13/17» LEADS, one line after the other: first those that the figure leaves out, as many as it says (two readers of two asked it for these, and were led to others), then what needs the person besides → true: there is one */
const needs = (row) => !!row.querySelector('.acct-asks') || (row.__flags || []).some((x) => !x.quiet && (x.tone === 'bad' || ['signin', 'serve', 'token', 'coin', 'lent'].includes(x.f) || (x.f === 'alert' && x.tone === 'warn')));
export const needRows = (page) => { const all = [...page.querySelectorAll('.prog-card .acct-key-row')], out = all.filter((r) => r.__out); return Object.assign([...out, ...all.filter((r) => !r.__out && needs(r))], { out: out.length }); };
/** …and THE STRIP STAYS IN VIEW while it goes on, over the heads: its figure is the next press, and at the fourth line of four it had gone out of sight (two readers of two). It is let go where it stands by itself, at the top of the page: so nothing jumps */
function holdStrip(page) {
  const strip = () => page.querySelector('.acct-strip'), view = strip() && viewOf(strip()); if (!view || page.classList.contains('is-walk')) return;
  let left = false; const tall = new ResizeObserver(() => page.style.setProperty('--figs-h', Math.floor((strip()?.getBoundingClientRect().height || 0) / uiScale()) + 'px'));   // (rounded down: no line of a row looks out between the two)
  const see = () => { const el = strip(), px = (x, k) => parseFloat(getComputedStyle(x)[k]) || 0, held = !!el && el.getBoundingClientRect().top - view.getBoundingClientRect().top <= (px(view, 'paddingTop') + px(el, 'top') + view.clientTop) * uiScale() + 1; if (held) left = true; if (page.isConnected && el && (held || !left)) return; view.removeEventListener('scroll', see); tall.disconnect(); page.classList.remove('is-walk'); page.style.removeProperty('--figs-h'); };
  page.classList.add('is-walk'); tall.observe(page); view.addEventListener('scroll', see, { passive: true });
}
export function nextNeed(page) {
  const its = needRows(page), of = (r) => [r.closest('.prog-card')?.dataset.program, r.dataset.machine, r.dataset.id].join('|'); if (!its.length) return false;
  const row = its[(its.findIndex((r) => of(r) === page.__need) + 1) % its.length]; page.__need = of(row); holdStrip(page);   // (by its name: the page may be drawn anew between two presses)
  if (row.closest('.is-shut')) turnBlock(row.closest('.prog-card'));   // (one in a block that is folded away: it comes out)
  row.scrollIntoView({ block: 'center', behavior: 'smooth' }); light(row); return true;
}
/** what a press inside a menu's head does (the id is copied; a conversation of `row` opens) */
export function wireHead(pop, row = null) {
  pop?.addEventListener?.('click', (e) => { const talk = e.target.closest?.('[data-talk]'), k = talk && talk.dataset.talk; if (talk && row) { e.stopPropagation(); const at = talk.getBoundingClientRect(), its = row.__talks || []; pop.remove(); if (k === 'all') row.querySelector('.acct-convs')?.__open?.({ getBoundingClientRect: () => at }); else its[Number(k)]?.open(); return; } const b = e.target.closest?.('[data-copy]'); if (!b) return; e.stopPropagation(); copyText(b.dataset.copy); b.classList.add('is-copied'); const icon = b.querySelector('svg'); if (icon) icon.outerHTML = UI_ICONS.check; });
  return pop;
}
/** A FINGER HAS NO POINTER TO REST: held on an icon, a ring, a figure or a name, it is told the words that a mouse gets (utils.js makes a long press a `contextmenu`) */
export function wordsOnHold(body, { touch = () => false, signal } = {}) {
  body.addEventListener('contextmenu', (e) => {
    if (!touch()) return; const el = e.target.closest?.('[title]'), w = el && body.contains(el) && !el.matches('.acct-note') ? el.title : ''; if (!w) return;
    e.preventDefault(); e.stopPropagation(); showContextMenu(e.clientX, e.clientY + 8, [{ captionHtml: w.split(/ · |\n/).map((x) => `<span class="row-head-line">${escHtml(x)}</span>`).join('') }], 'context-menu', { extraClass: 'row-more-menu row-head-menu' });
  }, { signal });
}
/** THE ORDER OF THE ACCOUNTS (four readers of five looked for what needs them first): what wants the person (signed out, a sign-in that ends, money beyond the plan), by name; then what is in use now, then the others, the fullest first (five readers of five compared a dozen rows by eye for the one nearest to its end). No gap between the three: without a word it was taken for a fault (three readers of three).
 *  IT IS SET WHEN THE PAGE OPENS and does not move under the hand: `kept` holds the place each row was given ({ at: when the page was opened, live: the list of conversations was here, places }), a new row gets its own when it comes. In the first
 *  seconds of the product's own start that list is not here yet: so long the places are asked again, until the first press on one of them (`touched`): the row that was just answered went down the list from under the finger */
export function settleRows(list, kept, { live = [], at = null, program = '', home = true, now = Date.now() } = {}) {
  const box = list.querySelector('.acct-group.is-subs'); if (!box) return;
  const early = !kept.touched && now - kept.at < 15e3, again = !kept.live && early; if (live.length) kept.live = true;
  const place = (row) => {
    row.__program = program; const asks = flagsOf(row, now).filter((x) => !x.quiet), has = (...fs) => asks.some((x) => fs.includes(x.f));
    if (asks.some((x) => x.f === 'signin' && x.tone === 'bad') || has('serve')) return 0;
    if (has('signin', 'token') || row.querySelector('.acct-asks')) return 1;
    if (has('coin')) return 2;
    return runsOn(row, live, at).length || (home && row.querySelector('.acct-in-pool.is-now')) ? 3 : 4;
  };
  const rows = [...box.children].filter((x) => x.matches('.acct-key-row')).map((row) => { const k = `${row.dataset.id}|${row.dataset.machine ?? ''}`, had = kept.places.get(k); if (again || !had || (had.full < 0 && early)) kept.places.set(k, { n: again || !had ? place(row) : had.n, full: fullOf(row, now) }); return { row, name: row.querySelector('.acct-key-name').textContent, ...kept.places.get(k) }; });
  const by = [...rows].sort((x, y) => x.n - y.n || (x.n > 2 ? y.full - x.full : 0) || byName(x.name, y.name)); if (by.some((x, i) => x !== rows[i])) box.append(...by.map((x) => x.row));
}

/** HOW FAR THE NAME OF A PROGRAM REACHES in the first line of its head, with the arrow where that stands beside it: what the presses at the line's end have is the rest (public/style.css --taken). As it is drawn; where nothing is drawn yet by its letters */
function takenByName(head) {
  const b = head && head.querySelector('.prog-id > b'); if (!b || !head.style || !head.getBoundingClientRect) return;
  const at = head.getBoundingClientRect(), name = b.getBoundingClientRect(), fold = head.querySelector('.prog-fold'), f = fold && fold.getBoundingClientRect(), beside = f && f.width && f.top < name.bottom ? f.right : 0;
  const w = `${Math.ceil(at.width && name.width ? (Math.max(name.right, beside) - at.left) / uiScale() : 18 + wordsWide(b.textContent, 12))}px`; if (head.style.getPropertyValue('--taken') !== w) head.style.setProperty('--taken', w);
}

/** how much the words of a thing take: as they are drawn, cut or not; where nothing is drawn yet by their letters */
const wordsTake = (e) => (!e ? 0 : Math.ceil((e.getClientRects && e.getClientRects().length && e.scrollWidth) || wordsWide(e.textContent, parseFloat(getComputedStyle(e).fontSize) || 11)));
/** WHAT «Refresh usage» HAS in the second line of a folded head: how much stands before it there (the arrow, how many can serve, the icons that say what the program wants) and how much its words take. They stand there whole, or its icon does (--before, --asks) */
function askRoom(head) {
  const say = head && head.style && head.querySelector('.agents-refresh-all > .acct-icon-say'); if (!say) return; const px = wordsTake, wants = [...head.querySelectorAll('.prog-many > em')];
  for (const [v, n] of [['--before', 26 + px(head.querySelector('.prog-can')) + (wants.some((e) => e.classList.contains('is-new')) ? 0 : 18 * wants.length)], ['--asks', px(say)]]) if (head.style.getPropertyValue(v) !== `${n}px`) head.style.setProperty(v, `${n}px`);
}

/** what the cards say beside their rings, from what the page has read: at each poll, patched in place */
export function drawProgramFacts(app, { unread, held, now = Date.now(), root = document } = {}) {
  const list = app._accounts || {}, blind = list.held || (list.answered !== true && !(list.accounts || []).length), lines = blind ? [] : linesOf(app, now, unread, held), by = new Map(lines.map((l) => [l.id, l])), live = ((app.sidebar || {})._webuiSessions) || [];
  for (const card of root.querySelectorAll('.prog-card')) {
    const at = card.closest('.agents-machine-sec')?.__machine ?? null;   // the machine that is chosen: its conversations alone
    card.querySelector('.acct-list')?.__settle?.(); takenByName(card.querySelector('.prog-head'));
    for (const row of card.querySelectorAll('.acct-key-row')) {
      const l = row.dataset.pooled ? null : by.get(row.dataset.machine ? `${row.dataset.machine}:${card.dataset.program}` : row.dataset.id); row.__out = !!l && l.backend === card.dataset.program && !canServe(l); row.classList.toggle('is-off', row.__out);
      row.__flags = flagsOf(row, now, monthFrom((app._acctMoney || {}).st)); const signs = row.__flags.filter((x) => !x.quiet), box = row.querySelector('.acct-flags'); set(box, (signs.length ? `<span class="acct-signs">${signs.map(flagHtml).join('')}</span>` : '') + (signs.some((x) => x.f === 'coin') ? '' : backHtml(row))); for (const [v, low, its] of [['--signs', false, signs], ['--signs-low', true, signs], ['--signs-less', true, signs.filter((x) => x.f !== 'coin')]]) box.style.setProperty(v, `${its.reduce((n, x) => n + (x.icon || (low && x.small) ? 20 : x.f === 'reset' ? 0 : 6 + Math.ceil(wordsWide(x.n, 11))), 0)}px`); box.style.setProperty('--who', `${Math.min(68, Math.ceil(wordsWide(row.querySelector('.acct-key-name').textContent, 12)))}px`); row.classList.toggle('is-plain', !row.querySelector('.acct-rings, .pool-mark'));   // (--signs: what they take at the least, for the folded line; the stored reset gives way there. --signs-low: with the icon in the place of its words, where one has both. --signs-less: that, without «paying extra». --who: what the name takes, its first 68 px)
      const its = runsOn(row, live, at);
      const w = its.length ? t('Conversations: {names}', { names: its.map((s) => s.name).filter(Boolean).join(' · ') }) : ''; row.__talks = its.map((s) => ({ name: s.name || t('Conversation'), open: talkOpen(app, s) }));
      for (const el of row.querySelectorAll('.acct-convs')) { set(el, its.length ? `${UI_ICONS.robot}<b>${its.length}</b>` : ''); tip(el, w); el.setAttribute('aria-label', w); el.setAttribute('aria-haspopup', 'menu'); el.hidden = !its.length; el.__open = (at = el) => convsMenu(app, at, its); }   // (the sign of an agent, as in the rail. A speech bubble over a line of the person's own words was read as the number of the notes: three readers of three)
    }
    const its = [...card.querySelectorAll('.acct-key-row:not([data-pooled])')].map((r) => by.get(r.dataset.machine ? `${r.dataset.machine}:${card.dataset.program}` : r.dataset.id)).filter((l) => l && l.backend === card.dataset.program), can = card.querySelector('.prog-can'), n = its.length, ok = its.filter(canServe).length;
    say(can, n ? usable(ok, n) : ''); tip(can, n ? t('{ok} of {n} subscriptions can serve now', { ok, n }) : ''); askRoom(card.querySelector('.prog-head'));
    for (const row of card.querySelectorAll('.acct-pool-row')) {
      const p = (list.accounts || []).find((a) => a.id === row.dataset.id); if (!p) continue;
      const here = [...row.closest('.acct-list').querySelectorAll('.acct-key-row:not([data-pooled])')].map((r) => r.dataset.id), its = memberIdsOf(p, list.accounts).map((id) => by.get(id)).filter(Boolean), ok = its.filter(canServe).length;
      const can = row.querySelector('.acct-pool-can'); say(can, usable(ok, its.length)); tip(can, its.length ? [t('{ok} of its {n} accounts can serve now', { ok, n: its.length }), its.some((l) => l.state === 'unread') ? t('{n} not read yet', { n: its.filter((l) => l.state === 'unread').length }) : ''].filter(Boolean).join(' · ') : t('no member'));
      if (can && can.style) { const w = `${Math.min(76, wordsTake(row.querySelector('.acct-key-name'))) + wordsTake(can) + wordsTake(row.querySelector('.acct-def.on'))}px`; if (can.style.getPropertyValue('--need') !== w) can.style.setProperty('--need', w); }   // (on a folded line the count goes whole where the name, «Default» and the «…» leave it no room: public/style.css)
      const on = its.find((l) => l.id === p.current); set(row.querySelector('.acct-pool-uses'), on ? nowHtml(on, here.includes(on.id)) : '');
      row.classList.toggle('is-plain', !its.length);
    }
  }
}

// ── the way to a program ──
/** a program's card comes to the top of the view, under the line of the machine that is chosen; its head is lit up once (the last cards of the page cannot come that far) */
function goToCard(card) {
  const view = card && viewOf(card); if (!card) return;
  if (view) view.scrollBy({ top: (card.getBoundingClientRect().top - view.getBoundingClientRect().top) / uiScale() - ['--mach-h', '--figs-h'].reduce((n, k) => n + (parseFloat(getComputedStyle(card).getPropertyValue(k)) || 0), 0), behavior: 'smooth' });
  light(card.querySelector('.prog-head'));
}
/** THE WAY TO EACH PROGRAM THAT STANDS ON THE PAGE, in its «…», where the page is longer than what is in view: in the narrow list the second one stands some fifteen lines below the first. (Their marks stood in the row of the tabs: two of three
 *  took them for switches, or for what runs) → [{ label, action }] */
export const programItems = (page) => { const cards = [...page.querySelectorAll('.prog-card')]; return cards.length < 2 || !viewOf(cards[0]) ? [] : [...cards.map((card) => ({ label: t('Go to {program}', { program: card.querySelector('.prog-id > b').textContent }), action: () => goToCard(card) })), { separator: true }]; };

// ── the machines ──
export const dotHtml = (m) => `<i class="mach-dot${m.up === true ? ' is-up' : m.up === false ? ' is-off' : ''}"></i>`;
const HOME = () => `<span class="mach-home" role="img" title="${escHtml(t('VibeSpace runs here'))}" aria-label="${escHtml(t('VibeSpace runs here'))}">${UI_ICONS.home}</span>`;
/** the line of machines over the cards: all of them, then each by its name. A CHIP ONLY FILTERS: that a program there is older than one that is known stands at the program's name, and in the chip's tooltip. `list` = [{ id, name, home, up, tip, old: [words: such a
 *  program] }] · `chosen` = the id, or null for all · `more(m, button)`: the «…» of the one that is chosen, what there is to do with that machine itself. Where the line would take more than two rows, one button says which is chosen and opens them.
 *  `signal`: of the drawing that holds this line. What watches its width ends with that drawing: a page that is hidden is told of no width any more, so nothing here can wait for one to let go */
export function machineLine({ list, chosen, pick, more, add = null, signal = null }) {
  const watch = (f) => { if (typeof ResizeObserver !== 'function' || signal?.aborted) return; const see = new ResizeObserver(f); see.observe(bar); signal?.addEventListener('abort', () => see.disconnect(), { once: true }); };
  const bar = document.createElement('div'); bar.className = 'mach-line'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', t('Machines'));
  const inside = (m) => (m ? `${dotHtml(m)}<span>${escHtml(m.name)}</span>` : `<span>${escHtml(t('All'))}</span>`), words = (m) => (m ? [m.name, m.tip, ...(m.old || []), m.home ? t('VibeSpace runs here') : ''].filter(Boolean).join(' · ') : t('All machines together'));
  const press = (m, then = () => { }) => { const b = document.createElement('button'), on = chosen === (m ? m.id : null); b.type = 'button'; b.className = 'mach-pick' + (on ? ' is-on' : ''); b.dataset.m = m ? m.id : 'all'; b.innerHTML = inside(m); b.title = words(m); b.setAttribute('aria-pressed', String(on)); b.onclick = () => { then(); pick(on || !m ? null : m.id); }; return b; };
  bar.append(press(null));
  const dots = (m) => iconButton({ icon: UI_ICONS.more, tip: t('{name}: more actions', { name: m.name }), cls: 'mach-more', pops: 'menu', act: (b) => more(m, b) }), now = list.find((m) => m.id === chosen) || null;
  const plus = () => iconButton({ icon: UI_ICONS.plus, say: t('Machine'), tip: t('Add a machine…'), cls: 'mach-add', pops: 'menu', act: add });
  for (const m of list) {   // (the plus goes with the last of them, never alone on a line)
    const at = press(m), its = [at, ...(m === now && more ? [dots(m)] : []), ...(add && m === list[list.length - 1] ? [plus()] : [])]; if (its.length === 1) { bar.append(at); continue; }
    const box = document.createElement('span'); box.className = 'mach-unit' + (m === now ? ' mach-on' : ''); box.append(...its); bar.append(box);
  }
  if (list.length > 2) {
    const one = document.createElement('button'), box = document.createElement('span'); one.type = 'button'; one.className = 'mach-pick mach-fold is-on'; one.innerHTML = `${inside(now)}${now ? '' : `<small>${list.length}</small>`}${UI_ICONS.chevronDown}`; one.title = words(now); one.setAttribute('aria-haspopup', 'dialog');
    one.onclick = () => { const pop = createPopover(one, 'prog-pop mach-pop'); if (pop._closedByAnchor) return; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', t('Machines')); pop.append(press(null, () => pop.remove()), ...[...list].sort((x, y) => (x.up === false) - (y.up === false)).map((m) => press(m, () => pop.remove()))); keysInto(pop, one); };
    box.className = 'mach-one'; box.append(one); if (now && more) box.append(dots(now)); if (add) box.append(plus()); bar.append(box);
    let wide = -1; const fold = () => { const w = bar.clientWidth; if (!w || w === wide) return; wide = w; bar.classList.remove('is-folded'); const rows = new Set([...bar.children].filter((x) => x !== box).map((x) => Math.round(x.getBoundingClientRect().top))); bar.classList.toggle('is-folded', rows.size > 2); };
    watch(fold);
  }
  // one chosen: the line stays at the top while its rows go by, so that it is always said whose they are; a program's head stops under it (--mach-h, on the page's body)
  bar.classList.toggle('is-one', !!now);
  watch(() => bar.parentElement?.style.setProperty('--mach-h', (now ? bar.offsetHeight : 0) + 'px'));
  return bar;
}

/** ONE PROGRAM ON EACH MACHINE THAT HAS IT, small and alike, in the program's head: `its` = [{ m, ver, newer, away, signIn, hook }], each a press to `open`; then one quiet press for the machines that lack it (`lack`: their names). Where they do not
 *  fit, one chip counts them (the same press) */
export function machineChips(its, { open, lack = [], label = '', busy = '' }) {
  const box = document.createElement('span'); box.className = 'prog-chips'; box.dataset.n = its.length;
  const words = (x) => [x.m.name, x.away || x.ver || (x.say ? '' : t('version not read')), x.say || '', x.newer ? t('a newer version is known: {v}', { v: x.newer }) : '', x.signIn ? t('not logged in') : '', x.hook || ''].filter(Boolean).join(' · '), up = (x) => `<em class="is-new">${UI_ICONS.update}</em>`;
  for (const x of its) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'prog-chip'; b.dataset.m = x.m.id; b.style.flexShrink = Math.max(0, String(x.m.name).length - 5); b.title = words(x); b.setAttribute('aria-label', words(x)); b.setAttribute('aria-haspopup', 'dialog');
    b.innerHTML = `${x.away ? dotHtml({ up: false }) : ''}<span>${escHtml(x.m.name)}</span>${x.ver || !x.away ? `<small>${escHtml(x.ver || '?')}</small>` : ''}${x.newer ? up(x) : ''}${x.signIn ? `<em>${UI_ICONS.signIn}</em>` : ''}${x.hook ? `<em>${UI_ICONS.layers}</em>` : ''}`; b.onclick = () => open(b); box.append(b);
  }
  const turns = busy ? `<em class="is-run" title="${escHtml(busy)}">${UI_ICONS.refresh}</em>` : '';
  if (lack.length) box.append(iconButton({ icon: UI_ICONS.download, say: lack.length === 1 ? t('not on {names}', { names: lack[0] }) : t('{n} without it', { n: lack.length }), tip: t('Install {program} on another machine: {names}', { program: label, names: lack.join(' / ') }), cls: 'prog-lack', act: open }));
  const vers = [...new Set(its.map((x) => x.ver || '?'))], one = document.createElement('button'), old = its.filter((x) => x.newer), all = [...its.map(words), ...(busy ? [busy] : []), ...(lack.length ? [t('not on {names}', { names: lack.join(' / ') })] : [])];
  one.type = 'button'; one.className = 'prog-many'; one.title = all.join('\n'); one.setAttribute('aria-label', all.join(', ')); one.setAttribute('aria-haspopup', 'dialog');
  one.innerHTML = (vers.length === 1 && !lack.length ? `<small>${escHtml(vers[0])}</small>` : `<b>${escHtml(its.length === 1 ? t('1 machine') : t('{n} machines', { n: its.length }))}</b>`) + (old.length ? up(old[0]).replace('</em>', `<span>${escHtml(its.length === 1 ? t('update') : t('{n} to update', { n: old.length }))}</span><span class="is-whole">${escHtml(its.length === 1 ? t('Update available') : old.length === 1 ? t('1 machine to update') : t('{n} machines to update', { n: old.length }))}</span></em>`) : '') + (its.some((x) => x.signIn) ? `<em>${UI_ICONS.signIn}</em>` : '') + (its.some((x) => x.hook) ? `<em>${UI_ICONS.layers}</em>` : '') + turns; one.onclick = () => open(one);
  box.append(one); return box;
}
/** …and the small popover a press on one opens: a row a machine, its version, and what there is to do. `its` = [{ m, ver, absent, away, where, acts: [element | null] }] */
export function openMachines(anchor, { key, label }) {
  const pop = createPopover(anchor, 'prog-pop'); if (pop._closedByAnchor) return pop;
  pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', label); pop.dataset.program = key;
  return pop;
}
/** OPENED BY A KEY, IT HAS THE KEYS: it lies at the end of the document, 127 presses of Tab behind its button. Its first act has the focus then; Tab behind the last and Shift+Tab before the first go back to the button and close it, and so does Esc. A press of
 *  the pointer moves no focus */
let byKey = false; if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('keydown', () => { byKey = true; }, true); window.addEventListener('pointerdown', () => { byKey = false; }, true); }
export function keysInto(pop, anchor) {
  if (!byKey) return pop; const its = () => [...pop.querySelectorAll('button, a[href], input, select')].filter((x) => !x.disabled), key = pop.dataset.program;
  const back = () => (anchor && anchor.isConnected ? anchor : key && document.querySelector(`.prog-card[data-program="${CSS.escape(key)}"] .prog-head :is(.prog-many, .prog-chip)`))?.focus({ preventScroll: true });   // (drawn anew meanwhile: the button that stands there now)
  // (a popover is drawn unseen first, till its place is known, and what is not seen takes no focus: asked again at the next frames, while the person has not gone on)
  const into = (n) => { const f = document.activeElement; if (!pop.isConnected || (n && f && f !== anchor && f !== document.body)) return; (its()[0] || pop).focus({ preventScroll: true }); if (!pop.contains(document.activeElement) && n < 10) requestAnimationFrame(() => into(n + 1)); };
  pop.tabIndex = -1; into(0);
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { back(); return; }   // (the page's own Esc closes it)
    if (e.key !== 'Tab') return; const all = its(), f = document.activeElement; if (all.length && f !== (e.shiftKey ? all[0] : all.at(-1)) && f !== pop) return;
    e.preventDefault(); e.stopPropagation(); pop.remove(); back();
  });
  return pop;
}
/** its rows, and the same rows anew WHILE IT STANDS OPEN: an act of one of them is answered where it was pressed (three readers of three closed the list and opened it again to believe a repair) */
export function fillMachines(pop, its) {
  const f = document.activeElement, row = f && pop.contains(f) ? f.closest('.prog-pop-row') : null, at = row && { m: row.dataset.m, i: [...row.querySelectorAll('button')].indexOf(f) };
  pop.replaceChildren();
  for (const x of its) {
    const r = document.createElement('div'); r.className = 'prog-pop-row' + (x.absent ? ' is-absent' : '') + (x.away ? ' is-away' : ''); r.dataset.m = x.m.id;
    r.innerHTML = `${dotHtml(x.m)}<span class="prog-pop-name" title="${escHtml(x.m.name)}">${escHtml(x.m.name)}${x.m.home ? HOME() : ''}</span><small${x.where ? ` title="${escHtml(x.where)}"` : ''}>${escHtml(x.away || x.say || (x.absent ? '–' : x.ver || '?'))}</small>`;
    const acts = document.createElement('span'); acts.className = 'prog-pop-acts'; acts.append(...x.acts.filter(Boolean)); r.append(acts); pop.append(r);
  }
  if (at) pop.querySelector(`.prog-pop-row[data-m="${CSS.escape(at.m)}"]`)?.querySelectorAll('button')[at.i]?.focus({ preventScroll: true });
  return pop;
}
