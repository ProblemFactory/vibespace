// WHO IS IN A TEAM, AS THIS PAGE HAS IT NOW, AND THE ONE FORM IN WHICH EVERY PART OF ITS WINDOW DRAWS A CONVERSATION (row B-5418; the owner, 2026-12-31 19:37 PT: «这个界面我第一眼看是完全不理解的»).
// A LABEL AND A CONVERSATION ARE NEVER DRAWN ALIKE, IN NO PLACE (the owner, 2026-12-31 19:27 PT: «不知道哪个是对话哪个是标签»).
//   A CONVERSATION (`convHtml`): the icon of its program stands directly before its name, always, and what it does now stands beside it in words, by the one reading of every place (./conv-now.js). Whoever leads has the word for it, the same as in the list at the left.
//   A LABEL (`tagHtml`): a form of its own that no conversation ever has, a tag with its sign, and never a program's icon at it. Who is under it stands beside it in words («4 members, 1 at work»).
//   WHOEVER LEADS THE TEAM AND WHOEVER IS IN CHARGE OF A LABEL have two words, never one: «Lead» at both, side by side, left open who leads whom.
// What one is called and what it does is read from the page's own list, and what the hub alone knows of it (who opened it, its rights) from GET /api/teams/:id.
import { escHtml } from './utils.js';
import { t, tc } from './i18n.js';
import { num } from './page-time.js';
import { createBackendIconHtml, getBackendMeta } from './agent-meta.js';
import { busy, paintNow, waits } from './conv-now.js';
import { sameConversation } from '../task-membership.js';
import { TEAM } from '../team-pay.js';
import { UI_ICONS } from './icons.js';
import { labelsOf, ledBy, lidOf, pathOf } from './team-labels-model.js';

const backendOf = (key) => String(key || '').split(':')[0] || 'claude';

/** what one of them does, in the few kinds that a list of them goes by → 'you' | 'work' | 'stopped' | 'away' | 'rest' */
export const isOf = (m) => (waits(m.now) ? 'you' : busy(m.now.does) ? 'work' : m.now.does === 'stopped' || m.now.does === 'away' ? m.now.does : 'rest');
const names = (l, m) => (l || []).some((k) => sameConversation(k, m.key));
/** BY WHICH RIGHT ONE SPENDS BY USE (`pays`: ./team-pay-box.js): its own, else the whole team's (../team-pay.js coverOf), else none → { p, all: it is the team's, out: it spends nothing by the person's word, `left`: by none, it went out of the team with an amount of its own and came back, and waits for that word, `held`: the whole team's ended, and it is held by that }. What ended holds whom the hub names there (`held` of such a row): its own, and nothing in its place, is a word of the person as well; whoever came after the whole team's had ended is held by nothing */
export function rightOf(pays, m) { const open = (pays || []).filter((p) => !p.ended), of = (p) => p.to !== TEAM && sameConversation(p.to, m.key), own = open.find(of) || null, all = open.find((p) => p.to === TEAM) || null, x = own || !all ? null : (all.except || []).find((e) => sameConversation(e.key, m.key)), p = own || (x ? null : all), ends = p || x ? [] : (pays || []).filter((r) => r.ended && names(r.held, m)); return { p, all: !own && !!p, out: !!x || ends.some((r) => of(r) || (r.except || []).some((e) => sameConversation(e.key, m.key))), left: !!x && !!x.left, held: ends.some((r) => r.to === TEAM) }; }
/** the right under which its turn was stopped, and it did not go on since; also one that ended, for what ended stopped it | null. `unpriced`: who used a model of which nobody knows the price, `uncounted`: of whom nobody could ask for ten minutes what they spend */
export const cutOf = (pays, m) => { const hit = (p) => names(p.cut, m) || names(p.unpriced, m) || names(p.uncounted, m); return (pays || []).find((p) => !p.ended && hit(p)) || (pays || []).find((p) => p.ended && hit(p)) || null; };
/** …and it goes on at a word of the person: that money or its time is over, it used a model without a known price, or it came back to the team (`left`) → 'used' | 'over' | 'unpriced' | 'left' | ''. Whom they let spend nothing waits for none. Such a one waits for the person, and nothing else says so: it is at rest like any other, so its state here is «waits for you» (four of six who looked once at «at rest» beside «it was stopped» asked which of them is so) */
export const shortOf = (pays, m) => { if (!cutOf(pays, m)) return ''; const { p, left } = rightOf(pays, m); return left ? 'left' : !p ? '' : ['used', 'over'].includes(p.is) ? p.is : names(p.unpriced, m) ? 'unpriced' : ''; };
/** …or nobody could read or ask what was spent: that one goes on by itself once it can be, and waits for nobody → 'uncounted' | '' */
export const unclear = (pays, m) => { const { p } = cutOf(pays, m) ? rightOf(pays, m) : {}; return p && (p.is === 'uncounted' || names(p.uncounted, m)) ? 'uncounted' : ''; };
/**
 * THE TEAM NOW → { app, id, lead, members: everybody of it, whoever leads first, the others in the order of the team, which stands still, all: { now, works, waits }, who(key), hand(key) }; a member's `now` is what it does (../conv-now.js).
 * `labels`: ./team-labels-model.js labelsOf, `alone`: whoever is under none, `of(id)`: a label | null, `tags`: this hub knows of labels, so one can be made; `rules`: it knows of values, so the team and a label say how far one may go (./team-values.js); `opens`: the person opens one from the page (./team-newcomer.js); `sums`: it counts who used what (./team-spent.js); `pays`: who may spend by use (./team-pay-box.js), null where it knows of no such right; of a member `still`: the permission mode in which it runs on, for its program did not take the one that it has now (../team-record.js `modeStill`; the hub takes that away once it runs in another), `lid`: its label, `charge`: the one that it is in charge of.
 * `facts`: the team as GET /api/teams/:id gave it; `called(m)`: what one is called here. One look at the lists for one drawing
 */
export function castOf(app, facts, called) {
  const sb = app.sidebar, listed = (key) => (sb._allSessions || []).find((s) => sameConversation(sb._memberKey(s), key)) || null, led = (sb._taskById(facts.id) || {}).led || {}, said = led.members || [];
  const all = facts.members.map((f) => { const s = listed(f.key), r = said.find((x) => sameConversation(x.key, f.key)) || {}; return { key: f.key, s, facts: f, name: called(f), lead: !!f.lead, lid: f.lead ? null : lidOf(led, f.key), charge: f.lead ? null : ledBy(led, f.key), away: !!s && sb.isArchived(s), for: f.for || '', by: f.by || null, at: r.at || 0, still: (f.runs && r.modeStill) || null, backend: (s && s.backend) || backendOf(f.key), cwd: (s && s.cwd) || '', runs: f.runs, now: s ? sb._nowOf(s) : { does: f.runs ? 'on' : 'stopped', at: null } }; });
  const members = [...all.filter((m) => m.lead), ...all.filter((m) => !m.lead)];
  const { labels, alone } = labelsOf(led, members), by = new Map(labels.map((l) => [l.id, l]));
  return { app, id: facts.id, led, limits: facts.limits, tags: (facts.knows || []).includes('labels'), rules: (facts.knows || []).includes('values'), opens: (facts.knows || []).includes('open'), sums: (facts.knows || []).includes('spent'), pays: (facts.knows || []).includes('pay') ? facts.pays || [] : null, book: (facts.knows || []).includes('book'), folders: facts.folders || [], seen: facts.seen || [], lead: members.find((m) => m.lead) || null, members, labels, alone, of: (id) => by.get(id) || null, all: { now: members.length, works: members.filter((m) => isOf(m) === 'work').length, waits: members.filter((m) => isOf(m) === 'you' || (!m.away && shortOf(facts.pays, m))) }, who: (key) => members.find((m) => sameConversation(m.key, key)) || null, hand: () => ({ task: null, n: 0 }), lies: () => 0, loose: () => 0 };   // (`hand`: what one has in hand, `lies`: how many tasks lie in a label, `loose`: and how many right in it that nobody has, which the window lays in, for it reads the tasks)
}

/** so many of a team, in words, and in the ONE word that the list at the left has for them too (three who looked once found «members», «conversations» and «sessions» for the same thirty) */
export const membersWords = (n) => (n === 1 ? tc('team', '{n} member', { n: num(n) }) : tc('team', '{n} members', { n: num(n) }));
/** WHO IS UNDER A LABEL, IN WORDS: «4 members, 1 at work». Who waits for the person is said by name at that one's own line */
export const underWords = (l) => { const n = l.here.length, works = l.here.filter((m) => isOf(m) === 'work').length, below = (l.all || l.here).length - n; return [n ? membersWords(n) : tc('team', 'no members yet'), works ? tc('team', '{n} active', { n: num(works) }) : '', below ? tc('team', '{n} more in its sub-labels', { n: num(below) }) : ''].filter(Boolean).join(tc('team', ', ')); };
/** …in a place of its own, which is written anew as they begin and end (`fillNow`). `lid`: a label's id, '' of whoever is under none */
export const underSlot = (lid, l) => `<span data-under="${escHtml(lid)}">${escHtml(underWords(l))}</span>`;
/** a label's tag, everywhere the same and always the same press. `act` '': no press */
export const tagHtml = (l, { act = 'p-label' } = {}) => {
  // ui-words: the name of an element of the page, not a word on it
  const el = act ? 'button type="button"' : 'span'; return `<${el} class="tw-tag"${act ? ` data-act="${act}"` : ''} data-lid="${escHtml(l.id || '')}">${UI_ICONS.tag}<span>${escHtml(l.name)}</span></${act ? 'button' : 'span'}>`;
};
/** …with those above it, the highest first */
export const pathHtml = (c, l, opts) => pathOf(l, c.of).map((x) => tagHtml(x, opts)).join('<i class="tw-sep" aria-hidden="true">›</i>');
/** the word of whoever leads the team, the same as on its card in the list; `of` 'label': of whoever is in charge of a label */
export const leadBadge = (of = '') => `<span class="${of === 'label' ? 'badge-label-lead' : 'badge-team-lead'} session-card-badge">${escHtml(of === 'label' ? tc('team', 'In charge') : t('Lead'))}</span>`;
/** the icon of its program: it stands directly before a name, and nowhere by itself */
const icons = new Map(); export const iconHtml = (m) => { const k = m.backend || backendOf(m.key); if (!icons.has(k)) icons.set(k, `<span class="tw-ic" role="img" aria-label="${escHtml(getBackendMeta(k).label)}">${(createBackendIconHtml(k) || '').replace(/ (title|aria-label)="[^"]*"/g, '')}</span>`); return icons.get(k); };   // (made once a program: a list asks for it at every drawing)
/** …the same as an element, for the parts of the window that are not written as text (the talk) */
export const iconEl = (key) => { const x = document.createElement('span'); x.innerHTML = iconHtml({ key }); return x.firstElementChild || x; };
/** …AND ITS NAME BEHIND IT. `act` '': no press; `lead`: it is said that it leads the team, or ('label') is in charge of a label */
export const convHtml = (m, { act = 'p-conv', lead = false } = {}) => {
  // ui-words: the name of an element of the page, not a word on it
  const el = act ? 'button type="button"' : 'span'; return `<${el} class="tw-conv"${act ? ` data-act="${act}"` : ''} data-key="${escHtml(m.key || '')}">${iconHtml(m)}<span class="tw-nm">${escHtml(m.name || '')}</span></${act ? 'button' : 'span'}>${lead ? leadBadge(lead) : ''}`;
};
/** WHAT ONE THAT WAITS FOR THE PERSON ASKS, in one line: its question in For you, or that it waits in its conversation, for a yes to a step or for an answer to its program's own question, of which no words are known here (an empty line at the head of the page said nothing: «审查», 2027-01-01) */
export const askOf = (app, m) => (m.s && isOf(m) === 'you' ? app.sessionAsks?.line?.(m.s) || tc('team', 'Needs your approval or answer in its conversation') : '');
/** what one asks the person, as the press that leads there, and the word that says so (of a question alone two of two asked where it is answered) */
export const askedHtml = (question) => `<span>${escHtml(question)}</span><b>${escHtml(tc('team', 'Answer'))}</b>`;
/** the small word before the task that one has in hand: a task by itself read as what it is here for */
export const atIt = (x) => (x.state === 'none' ? tc('team', 'Next') : x.state === 'stopped' ? tc('team', 'Unfinished') : tc('team', 'In progress'));
/** the place of its state in a line that is written as text, and what stands in it now: painted by the one hand that paints it everywhere. `brief`: without how long one works or rests, for what is asked of a list is who works; the panel of one says it. A press on one that waits for the person leads to what it waits for */
export const nowSlot = (m) => `<span class="tw-now" data-now="${escHtml(m.key)}"></span>`;
/** WHAT COMES NEXT OF ITSELF, behind the state in the panel of one (`nextSlot`): «at rest» and «stopped» alone were two words for one thing to most of six who looked once. Of one at work nothing, and of one that has an hour the state says it */
const NEXT = { rests: (c, m) => (m.now.until || cutOf(c.pays, m) ? '' : tc('team', 'send a message to start')), stopped: () => tc('team', 'resume it, or mention it with @ in Talk, to continue'), lead: (c) => (c.lead ? tc('team', 'waiting for {name}', { name: c.lead.name }) : ''), queue: (c, m) => (m.now.until || m.now.limit ? '' : tc('team', 'continues once the hold ends')) };
/** …one that is stopped and has a question open says that it waits for the person, and is stopped all the same */
export const nextWords = (c, m) => { const is = m && !m.away ? (!m.runs && waits(m.now) ? 'stopped' : m.now.does) : ''; return Object.hasOwn(NEXT, is) ? NEXT[is](c, m) : ''; }, nextSlot = (m) => `<span class="tw-next" data-next="${escHtml(m.key)}"></span>`;
export function fillNow(c, root, { brief = true } = {}) { for (const el of root.querySelectorAll('[data-now]')) { const m = c && c.who(el.dataset.now); if (!m) { el.replaceChildren(); el._now = ''; continue; } const n = !m.away && m.now.does === 'rests' && !waits(m.now) && shortOf(c.pays, m) ? { does: 'you', at: m.now.at } : m.now; paintNow(el, n, { brief, press: waits(m.now) && m.s ? () => c.app.sidebar._toWhatWaits(m.s) : null }); } for (const el of root.querySelectorAll('[data-next]')) { const words = nextWords(c, c && c.who(el.dataset.next)); if (el.textContent !== words) el.textContent = words; } for (const el of c ? root.querySelectorAll('[data-under]') : []) { const l = el.dataset.under ? c.of(el.dataset.under) : { here: c.alone }, words = l ? underWords(l) : ''; if (words && el.textContent !== words) el.textContent = words; } }

/** AN ARCHIVE TAKEN BACK BRINGS IT BACK INTO ITS TEAM TOO: as the archive lands the hub takes whoever does not run off the team's list, and nothing puts one on it again as the mark goes («审查», 2027-01-01: pressed for a stopped one, it was out of the archive and gone from its team).
 *  Looked at for a moment, for the hub may take it off only now; and it ends once this page's own list has it again, for a chat that is opened sooner is of no team and stands by itself (./team-talk.js seatFor) */
export async function backAgain(app, teamId, key, { looks = 8, everyMs = 400 } = {}) {
  const sb = app.sidebar, row = () => (sb._allSessions || []).find((s) => sameConversation(sb._memberKey(s), key)) || key, inIt = () => ((sb._taskById(teamId) || {}).sessions || []).some((k) => sameConversation(k, key)); let asked = false;
  if (sb.isArchived(row())) sb.toggleArchive(row());
  for (let n = 0; n < looks; n++) { await new Promise((r) => setTimeout(r, everyMs)); if (inIt()) { if (asked) return; } else if (!asked) { asked = true; n = 0; await sb._taskBind(teamId, row(), { quiet: true }); } }
}
