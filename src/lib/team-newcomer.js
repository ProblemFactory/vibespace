// ONE MEMBER MORE, FROM THE TEAM'S OWN PAGE (row B-5418; the owner's words of 2026-12-31: «你能把他们变成组员吗？»): a new conversation with its first task, or one that is there already and comes in with its memory. Under the label it was pressed at, or under none.
//   A NEW ONE IS SAID WHAT IT IS TO DO, and that is all that is asked: which program, in which folder and how far it may go is the hub's to know (src/server/team-acts.js openByYou: as whoever leads there, within what the team and the label let one have), and the box says so before the press.
//   ONE THAT IS THERE is chosen among those that are in no team, for one conversation is in one team alone. It goes on with its work; put in by mistake it is taken out again with the next press.
// THE HUB: POST /api/teams/:id/open { label, text } → { key, name, task | taskNot, taskWaits?, untold? } · POST …/takein { member, label } → { key, name, labelNot? }. What was typed stays in the box while the hub refuses.
import { enterSubmits } from './chat-enter-keys.js';
import { copyText, escHtml, pressSays, showToast } from './utils.js';
import { t, tc } from './i18n.js';
import { UI_ICONS } from './icons.js';
import { endAt } from './team-bits.js';
import { givesOut } from './team-labels-model.js';
import { uiName } from './team-words.js';
import { convHtml, tagHtml } from './team-cast.js';
import { box, done, focus, send, tags } from './team-label-boxes.js';
import { sameConversation } from '../task-membership.js';

const MOST = 12;   // so many of those that could come in are on show; the others by their name
/** who could come in: in no team, not archived, and with an id of its own (one that never had a turn has none) */
export const freeOnes = (sb) => { const taken = (sb._tasks || []).filter((g) => g.led && !g.archived).flatMap((g) => g.sessions || []); return (sb._allSessions || []).map((s) => ({ s, key: sb._memberKey(s) })).filter((x) => x.s && !sb.isArchived(x.s) && !String(x.key).startsWith('webui:') && !taken.some((k) => sameConversation(k, x.key))); };

/** IN WHOSE PROGRAM AND FOLDER IT STARTS: of whoever is in charge of the label that is chosen now, else of whoever leads the team (src/server/team-acts.js openByYou `near`) */
export const startsAs = (c, to) => { const l = to ? c.of(to) : null; return (l && l.lead && c.who(l.lead)) || c.lead || null; };
/** WHAT CAME OF IT, in words → { words, warn?, lost?: what was typed is written down nowhere }. One that has no id yet when the hub answers has not got its task: that lies under Tasks, and whoever gives out there was told («审查», 2027-01-01: «has its first task» was said of it, and it sat idle) */
export function openedWords(c, r, to) {
  if (r.taskNot) return { words: t('The new member is open, but its first task could not be written down. Write to it yourself: what you typed is still here.'), warn: true, lost: true };
  if (r.taskWaits) { const m = r.untold ? null : givesOut(c, to ? c.of(to) : null);   // (`untold`: whoever gives out there did not hear of it)
    return { words: m ? t('The new member is open. Its first task is not with it yet: it lies under Tasks, and {name} gives it out.', { name: m.lead ? t('the lead') : m.name }) : t('The new member is open. Its first task is not with it yet: it lies under Tasks, and you give it out there.'), warn: !m }; }
  return r.untold ? { words: t('The new member is open, but its first task did not reach it. Write to it yourself.'), warn: true } : { words: t('The new member is open and has its first task') };
}
/** what was typed for one more in each team, until it is open: a press beside the box shuts it, also while the hub is at it, and a refusal would find nothing to go back to */
const typed = new Map();
/** in which teams one is being opened now, and what draws the box that is open there: with what was typed still in it, a second press would open a second one of the same («审查», 2027-01-01) */
const opening = new Set(), shown = new Map();
/** `l`: a label, null: none yet; `then(r)`: one more is there, and `r.key` is who */
export function askMember(btn, c, l, then) {
  const pop = box(btn, 'tl-newcomer', ''); if (!pop) return; const sb = c.app.sidebar, nameOf = (x) => sb.getCustomName?.(x.s) || x.s.webuiName || x.s.name || '', here = (to) => (to ? c.of(to) : null); let to = l ? l.id : null, have = false, busy = false, q = '', text = typed.get(c.id) || '';
  const where = () => (c.labels.length ? `<p class="tw-note">${escHtml(tc('team', 'Under which label'))}</p>${tags(c, { is: to, top: tc('team', 'no label') })}` : ''), rows = () => freeOnes(sb).filter((x) => nameOf(x).toLowerCase().includes(q.toLowerCase())).slice(0, MOST).map((x) => `<li><button type="button" data-member="${escHtml(x.key)}">${convHtml({ key: x.key, name: nameOf(x), backend: x.s.backend }, { act: '' })}</button></li>`).join('') || `<li class="empty-hint">${escHtml(q ? t('Nothing found') : t('Every conversation of yours is in a team already'))}</li>`;
  function draw() {
    const lead = startsAs(c, to);
    pop.innerHTML = have ? `<div class="tl-scope"><b>${escHtml(t('Put in one that is there'))}</b></div><label class="tw-find">${UI_ICONS.search}<input type="text" autocomplete="off" spellcheck="false" placeholder="${escHtml(t('Find by name'))}" aria-label="${escHtml(t('Find by name'))}"></label><ul class="tl-free">${rows()}</ul>${where()}<p class="tw-note">${escHtml(t('It follows the rules of this team then: whether it asks before it acts, and its model, may change. Taken out again, what changed stays so.'))}</p><button type="button" class="tl-fold" data-have="">${escHtml(t('Open a new one instead'))}</button>`
      : `<div class="tl-scope"><b>${escHtml(tc('team', 'New member'))}</b></div><textarea rows="3" placeholder="${escHtml(t('What it is to do'))}" aria-label="${escHtml(t('What it is to do'))}"></textarea><p class="tw-note">${escHtml(lead ? t('It starts in {agent}, in the folder of {name}, and may go as far as its team lets it.', { agent: uiName(lead.backend), name: lead.name }) : t('It starts in the folder of its team, and may go as far as its team lets it.'))}</p>${where()}<div class="tw-go"><button type="button" class="tl-fold" data-have="1">${escHtml(t('Put in one that is there'))}</button><button type="button" class="agent-btn primary" data-go>${escHtml(tc('team', 'Open it'))}</button></div>`;
    const ta = pop.querySelector('textarea'), find = pop.querySelector('.tw-find input'), go = pop.querySelector('[data-go]'); if (ta) { ta.value = text; const why = pressSays(go, () => (ta.value.trim() ? '' : t('Say what it is to do first'))); ta.addEventListener('input', () => { text = ta.value; typed.set(c.id, text); why.refresh(); }); ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && enterSubmits(e)) { e.preventDefault(); go.click(); } }); focus(pop, ta); }
    if (go && opening.has(c.id)) go.textContent = tc('team', 'Opening…');
    if (find) { find.addEventListener('input', () => { q = find.value.trim(); pop.querySelector('.tl-free').innerHTML = rows(); }); focus(pop, find); } endAt(btn, pop);
  }
  async function opens() {
    const go = pop.querySelector('[data-go]'); if (busy || opening.has(c.id) || !text.trim()) return; busy = true; opening.add(c.id); go.textContent = tc('team', 'Opening…'); const r = await send(c, '/open', { label: to, text: text.trim() }); busy = false; opening.delete(c.id); const again = () => shown.get(c.id)?.(); if (!r) return again(); const said = openedWords(c, r, to); then(r);
    // (not by its name: it has none yet, and is called after its work as any chat is, some moments later)
    if (!said.lost) { typed.delete(c.id); pop.remove(); again(); return void showToast(said.words, said.warn ? { type: 'warn' } : undefined); }
    if (!pop.isConnected) { again(); return void showToast(said.words, { type: 'warn' }); } pop.querySelector('.tw-note').textContent = said.words; pop.querySelector('.tw-go').innerHTML = `<button type="button" class="agent-btn primary" data-copy>${escHtml(t('Copy'))}</button>`; busy = true;   // (one is open: the same press would open a second)
  }
  async function puts(key) {
    if (busy) return; busy = true; const r = await send(c, '/takein', { member: key, label: to }); busy = false; if (!r) return; pop.remove(); then(r); const s = (sb._allSessions || []).find((x) => sameConversation(sb._memberKey(x), key));
    done(r.labelNot ? t('{name} is in the team, under no label yet', { name: r.name }) : to ? t('{name} is in the team, under “{label}”', { name: r.name, label: here(to).name }) : t('{name} is in the team', { name: r.name }), () => then(null), [async () => { const ok = await sb._taskUnbind(c.id, s || key); if (ok) showToast(t('{name} is out of the team. If its permission mode or its model changed as it came in, that stays so.', { name: r.name })); return ok; }]);
  }
  pop.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.have !== undefined) { have = !!b.dataset.have; q = ''; return draw(); } if (b.dataset.to !== undefined) { to = b.dataset.to || null; return draw(); } if (b.dataset.member) return void puts(b.dataset.member); if (b.dataset.copy !== undefined) { copyText(text); typed.delete(c.id); pop.remove(); return; } if (b.dataset.go !== undefined) opens(); }); shown.set(c.id, () => { if (pop.isConnected && !busy) { text = typed.get(c.id) || ''; draw(); } }); draw();
}
