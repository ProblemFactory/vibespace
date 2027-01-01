// WHO USED WHAT OF A TEAM, IN TWO MEASURES THAT NEVER MIX (row B-5418; the owner, 2026-12-31 19:31 PT): a share of what the team used on its subscriptions, and beside it, only where there is any, the real dollars of an account billed by use. It stands in the box at the window's head (./team-room.js) under the accounts, and a line in the panel of a member and of a label opens that box at its place.
//   BY LABEL, BY MEMBER, BY TASK, and a press on a line goes one layer down, where it says of which account how much of ITS week that was. Each figure, and the bar before it, says of what it is a part: a full bar beside «6 %» was only the longest of them. What belongs to no label or to no task stands last, for it is the rest of a sum.
//   WHAT HAS NO KNOWN PRICE IS SAID (`unpriced`: so many requests, in neither measure): a member that ran on such a model alone has a share of nothing, and was not idle.
//   NO FIGURE IS MADE UP: an account of whose week nobody learned the size has its name and no per cent, and so has every one over more days than a week has. While the hub still counts, the box says so, with the press that asks again.
// THE HUB: GET /api/teams/:id/spent?by=label|one|task&days=1|7|30&path=[{ kind, id }] (src/server/team-used.js) → { share, paid, accounts: [{ id, name, points }], rows: [{ kind, id, name, key?, left?, share, paid, n, unpriced? }], more?, turns: [{ task, name, account, points, paid, unpriced? }], unpriced?, booked }. It is asked only as somebody looks, and an answer is kept for some minutes, for it walks the ledger.
import { escHtml, fetchJson } from './utils.js';
import { t, tc } from './i18n.js';
import { clockOf, num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { money } from './account-money.js';
import { partWords, weekWords } from '../team-use.js';
import { convHtml, tagHtml } from './team-cast.js';
import { onward } from './team-bits.js';
import { plainName } from './team-tasks-model.js';
import { teamNo } from './team-words.js';

const KEEP_MS = 3 * 60e3, LATE_MS = 15 * 60e3, MOST = 12, DAYS = [1, 7, 30];   // an answer serves so long · the count is said to be older from here on · so many lines at once
const daysWord = (n) => (n === 1 ? t('Today') : n === 7 ? t('Last 7 days') : t('Last 30 days'));
export const bar = (pct, is = '') => `<span class="tw-bar1" data-is="${is}" aria-hidden="true"><i style="width:${Math.max(pct > 0 ? 3 : 0, Math.min(100, pct))}%"></i></span>`;

/** THE WAY TO A PLACE, as the hub is asked for it: of labels one below the other the last alone, for that one holds what stands under it, and a way has three steps at most (src/team-used.js pathFrom; «审查», 2027-01-01: three labels deep nobody could be looked at any more) */
export const wayTo = (path) => path.filter((x, i) => !(x.kind === 'label' && path[i + 1] && path[i + 1].kind === 'label')).map(({ kind, id }) => ({ kind, id }));
/** WHAT THE HUB SAID OF ONE TEAM, kept, its no as well, so that a page that is drawn again asks nothing: `ask({ by, days, path, again })` → its answer (`again`: the person asks once more behind a no) · `seen(path)`: the same about one place, for its panel → the answer, however old | null: there is none yet, and `drawn()` is called as it comes · `looks(path)`: that panel was opened, so what is too old is asked for again */
export function spentOf(teamId, { drawn = () => { }, now = () => Date.now(), ask: of = fetchJson } = {}) {
  const kept = new Map(), one = ({ by = 'label', days = 7, path = [], again = false, old = false } = {}) => {
    const q = `days=${days}&${path.length ? `path=${encodeURIComponent(JSON.stringify(wayTo(path)))}` : `by=${by}`}`, had = kept.get(q); if (had && (old || now() - had.at < KEEP_MS) && !(again && had.r && !had.r.ok)) return had;   // (within one place it is cut one way alone)
    const x = { at: now(), r: null }; kept.set(q, x); x.comes = of(`/api/teams/${encodeURIComponent(teamId)}/spent?${q}`).catch(() => null).then((r) => { x.r = r || { ok: false }; return x.r; }); return x;
  };
  return { ask: (what) => one(what).comes, looks: (path) => { one({ path }); }, seen(path) { const x = one({ path, old: true }); if (!x.r && !x.told) { x.told = true; x.comes.then(drawn); } return x.r && x.r.ok ? x.r : null; } };
}
/** real dollars, as they are paid: what is there and rounds to nothing says so. By which account it went is said («paid by use», as everywhere on this page): «paid» alone was taken for the share in dollars, and «besides» left three of three to ask, besides what */
const paid = (v) => t('{sum} paid by use', { sum: v < 0.005 ? `<${money(0.01)}` : money(v) });
/** so many requests that are in neither measure, at a line of them */
const odd = (n) => (!(n > 0) ? '' : n === 1 ? tc('team', '1 not counted') : tc('team', '{n} not counted', { n: num(n) }));
/** its part of what the team used on subscriptions. WITH DOLLARS BESIDE IT, IT SAYS SO: «60% of the team» over «$16 paid by use» was read by three of three as 60% of the money */
const shareWords = (x, paid = x.paid > 0) => (paid ? t('{n}% of the team’s subscription use', { n: partWords(x.share) }) : t('{n}% of the team', { n: partWords(x.share) }));
/** …as the line of a panel: its share of what the team used, and apart from it what was paid. `r`: null: it is not known yet, or the hub cannot say */
export const usedRow = (r) => onward('p-used', tc('team', 'What it used'), !r ? '' : `${r.share > 0 ? `<span>${escHtml(shareWords(r))}</span>` : ''}${r.paid > 0 ? `<span>${escHtml(paid(r.paid))}</span>` : ''}${!(r.share > 0 || r.paid > 0 || r.unpriced > 0) ? `<span class="tw-dim">${escHtml(t('{days}: no usage', { days: daysWord(r.days) }))}</span>` : `${r.share > 0 || r.paid > 0 ? '' : `<span class="tw-dim">${escHtml(odd(r.unpriced))}</span>`}<span class="tw-dim">${escHtml(daysWord(r.days))}</span>`}`);

/** …at a line of the box: whoever was paid for alone, or ran on what has no known price, has no «0%», which would read as if it had done nothing */
export const shareOf = (x, paid) => (x.share > 0 || !(x.paid > 0 || x.unpriced > 0) ? shareWords(x, paid) : '');
/** the lines in their order, and what belongs to no label or to no task behind all of them; `rest`: how many are not among them */
export const inRow = (rows, most = MOST) => { const last = (x) => x.kind === 'none' || (x.kind === 'task' && !x.id), l = rows.filter((x) => !last(x)), r = rows.filter(last); return { rows: [...l.slice(0, most - r.length), ...r], rest: Math.max(0, l.length - (most - r.length)) }; };
const CUT = [['label', () => tc('team', 'By label')], ['one', () => tc('team', 'By member')], ['task', () => tc('team', 'By task')]];

/**
 * THE PART OF THE BOX, drawn into `el`. `cast()`: who is in the team now; `spent`: spentOf; `path`: where it opens, [{ kind, id, name }]; `deep(is)`: one stands in a layer below the first, so what is above this part makes room; `placed()`: it was drawn, and may be of another height; `go(act, el)`: a press on the name of whoever it is about
 */
export function usedPart(el, { cast, spent, path = [], deep = () => { }, placed = () => { }, go = null }) {
  let by = cast().labels.length ? 'label' : 'one', days = 7, at = [...path], r = null, turn = 0;
  /** whose line it is, drawn as it stands everywhere; one that is no more in the team is said to be */
  const nameOf = (c, x, act = '') => { const key = x.key || x.id, m = ['one', 'lead'].includes(x.kind) ? c.who(key) : null; return x.kind === 'label' ? tagHtml(c.of(x.id) || { id: '', name: x.name || t('a label that is gone') }, { act: c.of(x.id) ? act : '' }) : x.kind === 'none' ? `<span class="tw-others">${escHtml(tc('team', 'Without a label'))}</span>` : x.kind === 'task' ? `<span class="tw-nm">${escHtml(x.id ? plainName(x) : tc('team', 'no task'))}</span>` : `${convHtml(m || { key, name: x.name || t('a conversation that is gone') }, { act: m ? act : '', lead: x.kind === 'lead' })}${m && !m.away ? '' : `<span class="tw-dim">${escHtml(m ? t('archived') : tc('team', 'no more in the team'))}</span>`}`; };
  const pays = (v) => (v > 0 ? `<span class="tw-used-p">${escHtml(paid(v))}</span>` : '');
  /** one line: its name, its part as a bar and in words, and what was paid for it */
  const line = (c, x) => `<li><button type="button" data-row="${r.rows.indexOf(x)}"><span class="tw-used-n">${nameOf(c, x)}</span>${bar(x.share * 100)}<span class="tw-used-f">${escHtml(shareOf(x, r.rows.some((y) => y.paid > 0)))}</span>${pays(x.paid)}${x.unpriced > 0 ? `<span class="tw-used-p tw-dim">${escHtml(odd(x.unpriced))}</span>` : ''}</button></li>`;
  const list = (c) => { if (r.turns.length) return `<ul class="tw-turns">${r.turns.slice(0, MOST).map((x) => `<li><span>${escHtml(x.task ? plainName({ id: x.task, name: x.name }) : tc('team', 'no task'))}</span><i>${escHtml(x.paid > 0 ? paid(x.paid) : x.points > 0 ? t('{n}% of a week of {account}', { account: x.account, n: weekWords(x.points) }) : [x.account, odd(x.unpriced)].filter(Boolean).join(' · '))}</i></li>`).join('')}</ul>`; if (!r.rows.length) return `<p class="empty-hint">${escHtml(t('Nothing was used in these days'))}</p>`; const x = inRow(r.rows), more = x.rest + (r.more || 0); return `<ul class="tw-used">${x.rows.map((y) => line(c, y)).join('')}</ul>${more ? `<p class="tw-note">${escHtml(more === 1 ? t('…and 1 more that used less') : t('…and {n} more that used less', { n: num(more) }))}</p>` : ''}`; };
  /** of which accounts, each by itself: how much of its own week that was. IN A LAYER BELOW THE FIRST TWO KINDS OF PER CENT STAND ONE BELOW THE OTHER, so each part has over it what its figures are parts of: without that three of three added up the weeks and missed the share */
  const head1 = (w) => `<h5>${escHtml(w)}</h5>`, parts = () => (r.turns.length || (r.rows[0] || {}).kind === 'task' ? tc('team', 'On which task') : tc('team', 'Who used it'));
  const accounts = () => (r.accounts.length ? `${head1(r.accounts.some((a) => a.points > 0) ? tc('team', 'Of a week of each account') : tc('team', 'On which accounts'))}<ul class="tw-accs">${r.accounts.map((a) => `<li class="tw-acc-l"><span class="tw-acc-n">${escHtml(a.name)}</span>${a.points > 0 ? `${bar(a.points)}<span class="tw-acc-f">${escHtml(`${weekWords(a.points)}%`)}</span>` : ''}</li>`).join('')}</ul>` : '');
  function draw() {
    const c = cast(); if (!c || !el.isConnected) return; const here = at[at.length - 1], m = here && here.kind !== 'label' ? 'p-conv' : 'p-label';
    const first = here ? `<button type="button" class="tw-x" data-up aria-label="${escHtml(t('Back'))}">${UI_ICONS.chevronLeft}</button>${nameOf(c, here, go ? m : '')}` : `<h4>${escHtml(tc('team', 'Who used it'))}</h4>`;
    const sum = here && r && r.ok ? `<p class="tw-room-sum">${escHtml([r.share > 0 || !(r.paid > 0) ? t('{n}% of what the team used', { n: partWords(r.share) }) : '', r.paid > 0 ? paid(r.paid) : ''].filter(Boolean).join(' · '))}</p>${accounts()}` : '';
    const cut = here ? '' : `<div class="ns-seg tw-cut" role="group">${CUT.filter(([k]) => k !== 'label' || c.labels.length).map(([k, w]) => `<button type="button" data-by="${k}" class="${by === k ? 'on' : ''}" aria-pressed="${by === k}">${escHtml(w())}</button>`).join('')}</div><p class="tw-note tw-used-of">${escHtml(t('What was used on the subscriptions, each as a part of the whole team’s'))}</p>`;
    const none = r && r.ok && r.unpriced > 0 ? `<p class="tw-note">${escHtml(r.unpriced === 1 ? t('The 1 that is not counted went to a model whose price nobody knows.') : t('The {n} that are not counted went to models whose price nobody knows.', { n: num(r.unpriced) }))}</p>` : '';
    const late = r && r.ok && r.booked && Date.now() - r.booked > LATE_MS ? `<p class="tw-note">${escHtml(t('Counted up to {time}', { time: clockOf(r.booked) }))}</p>` : '';
    el.innerHTML = `<div class="tw-room-h">${first}<select data-days aria-label="${escHtml(t('Which days'))}">${DAYS.map((n) => `<option value="${n}"${n === days ? ' selected' : ''}>${escHtml(daysWord(n))}</option>`).join('')}</select></div>${cut}${sum}${r === null ? `<p class="empty-hint" role="status">${escHtml(t('Loading…'))}</p>` : !r.ok ? `<p class="empty-hint" role="status">${escHtml(r.code === 'not_ready' ? t('What was used is still being counted.') : teamNo(r))} <button type="button" class="agent-btn" data-again>${escHtml(t('Try again'))}</button></p>` : `${here && (r.turns.length || r.rows.length) ? head1(parts()) : ''}${list(c)}`}${none}${late}`; placed();
  }
  const read = async (again = false) => { const mine = ++turn; r = null; deep(at.length > 0); draw(); const a = await spent.ask({ by, days, path: at, again }); if (mine !== turn || !el.isConnected) return; r = a; draw(); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return undefined; if (b.dataset.by) { by = b.dataset.by; return read(); } if (b.dataset.up !== undefined) { at.pop(); return read(); } if (b.dataset.again !== undefined) return read(true);
    if (b.dataset.row !== undefined) { const x = r.rows[Number(b.dataset.row)]; at = [...at, { kind: x.kind, id: x.id, key: x.key, name: x.name }]; return read(); } if (b.dataset.act && go) { e.stopPropagation(); return go(b.dataset.act, b); } return undefined;
  });
  el.addEventListener('change', (e) => { if (e.target.matches('[data-days]')) { days = Number(e.target.value); read(); } });
  return { read, draw: () => { if (r) draw(); } };
}
