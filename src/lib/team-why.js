// WHO SET THIS, AND BY WHICH RIGHT (row B-5418; the owner's words of 2026-12-31: «一定要有办法让当事组长和用户快速了解某个组员的每个权限的来源，某条权限最终可以追溯到是谁在什么时间给的»). One sign beside a value, with the word for it, for a sign alone had to be learned: the person's, or the icon of the conversation that did it.
// A PRESS OPENS THE WAY UP: who, when, from what to what; under it by which right that one could, and so on up to the person, a line a step. The steps are the hub's (POST /api/why, src/server/why.js, over the book of decisions), asked of somebody who stands there; where nobody stands under a label the box says what the team's own record has of it.
import { createPopover, escHtml, fetchJson } from './utils.js';
import { t, tc } from './i18n.js';
import { ago, clockOf, dateOf, stampAt } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { endAt, named } from './team-bits.js';
import { convHtml, iconHtml } from './team-cast.js';
import { sameConversation } from '../task-membership.js';

/** whoever set it, in a sentence (`first`: as its first word). OF WHOEVER LEADS IT SAYS THAT, and no name: a team and its lead are often called alike, and two of three who looked once took it for the whole team */
export const calledBy = (c, key, first = false) => (c.lead && sameConversation(c.lead.key, key) ? (first ? t('The lead') : t('the lead')) : (c.who(key) || {}).name || t('Somebody who is not in the team now'));
/** `x`: ./team-values.js valueAt; of what it is, `k`, and at which label, `lid` ('' the whole team) → its press */
export function giverHtml(c, x, { k = '', lid = '' } = {}) {
  const you = x.by === 'you', m = you ? null : c.who(x.by), name = you ? t('You') : (m && m.name) || t('Somebody who is not in the team now');
  return `<button type="button" class="tw-by" data-by="${you ? 'you' : 'agent'}" data-act="p-why" data-k="${escHtml(k)}" data-lid="${escHtml(lid)}"${named(`${t('{who} set it', { who: name })}${x.at ? ` · ${stampAt(x.at)}` : ''}`)}>${escHtml(tc('team', 'set by {who}', { who: '\u0000' })).replace('\u0000', () => `<span>${you ? UI_ICONS.person : iconHtml(m || { key: x.by })}<b>${escHtml(you ? tc('team', 'you') : calledBy(c, x.by))}</b></span>`)}</button>`;
}

/** who did one step of the hub's answer: the person, a conversation with its icon, or what VibeSpace did by itself */
const byHtml = (c, by) => { if (!by) return ''; if (by.kind === 'person') return `<span class="tw-who1">${UI_ICONS.person}<b>${escHtml(t('You'))}</b></span>`; if (by.kind === 'agent') { const m = c.members.find((y) => y.key.endsWith(`:${by.id}`)); return convHtml(m || { key: `claude:${by.id}`, name: by.name || t('Somebody who is not in the team now') }, { act: '' }); } return `<span class="tw-who1"><b>${escHtml(by.kind === 'key' ? t('An automation key') : 'VibeSpace')}</b></span>`; };
const when = (at, day = false) => (at ? `<time>${escHtml([day ? dateOf(at, { words: true }) : '', day ? clockOf(at) : stampAt(at)].filter(Boolean).join(' '))}</time><i>${escHtml(ago(at))}</i>` : '');
/** WHAT STANDS IN THE BOX, from the hub's answer: a line a step, the newest first. `said(v)`: a value in words, null where it is none */
export function stepsHtml(c, r, said) {
  const steps = ((r && r.roads) || [])[0] || [], worth = (v) => (v === null || v === undefined ? null : said(v));   // (as the record has it, and of rows that were picked how many they are: src/trail-team.js)
  return steps.map((s, i) => { const from = worth(s.from), to = worth(s.to), what = i || (!from && !to) ? '' : from && to ? `${from} → ${to}` : to || t('{value}, taken back', { value: from }); return `<li data-deep="${Math.min(3, s.depth || 0)}">${s.by ? `<div>${byHtml(c, s.by)}<span>${escHtml(i ? (s.act === 'lead' ? tc('team', 'made that one the lead') : tc('team', 'gave that right')) : what || tc('team', 'set it'))}</span></div><div class="tw-when">${when(s.at)}</div>${s.why ? `<p>${escHtml(s.why)}</p>` : ''}` : `<div><span>${escHtml(t('From here on nothing is written down'))}</span></div>`}</li>`; }).join('');
}
/** ONE STEP BY WHAT THE TEAM'S OWN RECORD HAS: who (`x.by`), what in words, and when. `day`: the day stands there too where it was today */
export const stepOf = (c, x, words, { day = false } = {}) => `<li data-deep="0"><div>${x.by === 'you' ? `<span class="tw-who1">${UI_ICONS.person}<b>${escHtml(t('You'))}</b></span>` : convHtml(c.who(x.by) || { key: x.by, name: t('Somebody who is not in the team now') }, { act: '' })}<span>${escHtml(words)}</span></div><div class="tw-when">${when(x.at, day)}</div></li>`;
/** `x`: ./team-values.js valueAt; `title`: what the value is called; `said(v)`: it in words; `covered`: whose word the person's covers there, in words; `asks`: { key: somebody who stands there | '', thing } */
export async function whyBox(btn, c, x, { title, said, asks, covered = '' }) {
  const pop = createPopover(btn, 'tw-pick tl-box tl-why'); if (pop._closedByAnchor) return; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', title);
  const first = stepOf(c, x, said(x.v));
  pop.innerHTML = `<div class="tl-scope"><b>${escHtml(title)}</b></div><ol class="tw-steps">${first}</ol>${covered ? `<p class="tw-note">${escHtml(covered)}</p>` : ''}`; endAt(btn, pop); if (!asks.key) return;
  const r = await fetchJson('/api/why', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(asks) }), html = r && r.ok && r.holds !== false && ((((r.roads || [])[0] || [])[0] || {}).by) ? stepsHtml(c, r, said) : ''; if (pop.isConnected && html) { pop.querySelector('.tw-steps').innerHTML = html; endAt(btn, pop); }
}
