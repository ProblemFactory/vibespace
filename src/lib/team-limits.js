// WHAT A PERSON ALLOWS A TEAM, AS A FORM (row B-5418; 主开发 r18278 / r18279, lane bl-design): how many members, how far one goes by itself, and for each agent program its models, its effort and its accounts.
// One editor for both places it stands in: under a new team (./new-session-team.js) and on a team's own page (./team-window.js). It holds a copy, `form` (./team-model.js formOf), and says each change;
// who keeps it is the caller's. The two lists of models each keep their entries while the other is in force.
import { escHtml } from './utils.js';
import { t, tc } from './i18n.js';
import { UI_ICONS } from './icons.js';
import { uiName } from './team-words.js';
import { agentRow } from '../team-record.js';
import { MOST, mostFrom, modelChoices, modelName, sumOf } from './team-model.js';

const HERE_MS = 2400;
const names = (l) => l.join(t(', '));
/** a number of members that cannot be one */
export const mostWords = () => t('At most how many members: a whole number from {least} to {most}', MOST);
/** THE ACCOUNT THAT THE SETTINGS GIVE IS NONE A TEAM MAY USE BY ITSELF: it bills by use, or nobody can say (src/team-opening.js accountFits). `kind`: 'subscription' | 'billed' | 'beside', by what stands beside every account | null, not known | 'none': they give none, and no sign-in of the program's own is seen | undefined: this page has not heard yet */
const shut = (row, kind) => !!row && row.on && row.accounts === 'default' && kind !== undefined && kind !== 'subscription' && kind !== 'unread';
/** the one line a closed fold says of them */
export function limitsLine(form, agents, modelsOf, accountOf = () => undefined) {
  const s = sumOf(form, agents), unpaid = agents.filter((a) => shut(form.agents[a], accountOf(a)));
  return [t('at most {n} members', { n: s.most }), ...(s.alone === 'ask' ? [t('every step asks you first')] : []), s.off.length ? t('without {agents}', { agents: names(s.off.map(uiName)) }) : t('every agent may be used'), ...(unpaid.length ? [t('no account allowed yet for {agents}', { agents: names(unpaid.map(uiName)) })] : []),
    ...(s.models.length ? s.models.map((m) => { const list = names(m.list.map((x) => modelName(modelsOf(m.agent), x))); return m.by === 'not' ? t('{agent} without {models}', { agent: uiName(m.agent), models: list }) : m.list.length ? t('{agent} only {models}', { agent: uiName(m.agent), models: list }) : t('{agent}: no model chosen yet', { agent: uiName(m.agent) }); }) : [t('any model')])].join(' · ');
}

/** ONE PROGRAM'S ROW IN THE WORDS OF ITS CONTROLS, for the book of who changed what (./team-book.js): what of it is another than in `other`, all of it where the two are the same or the other one is off. Null: as it is where nobody set anything */
export function rowWords(row, other, rows = []) {
  const r = row || agentRow(), o = other || agentRow(), says = (x) => [`${t('Model')}: ${x.by === 'not' && !x.not.length ? t('All may be used') : `${x.by === 'not' ? t('All but these') : tc('models', 'Only these')} (${names((x[x.by] || []).map((m) => modelName(rows, m))) || '—'})`}`, `${t('Effort')}: ${x.effort === 'high' ? t('Up to high') : x.effort === 'medium' ? t('Up to medium') : t('No bound')}`, `${t('Account')}: ${x.accounts === 'subscription' ? t('Subscriptions alone') : x.accounts === 'billed' ? t('Also the ones billed by use') : t('The one your settings give')}`];
  if (!r.on) return t('not for this team'); const its = says(r), was = o.on ? says(o) : [], one = its.filter((w, i) => w !== was[i]); return (one.length ? one : its).join(' · ');
}

const option = (value, words, on) => `<option value="${escHtml(value)}"${on ? ' selected' : ''}>${escHtml(words)}</option>`;
/**
 * @param {object} o
 * @param {object} o.form        as formOf made it; it is changed in place
 * @param {string[]} o.agents    the programs to show, in order
 * @param {(agent: string) => object[]} o.modelsOf   that program's own menu ([{ id, label }])
 * @param {(agent: string) => string|null|undefined} o.accountOf   what kind the account is that the settings give it (`shut`)
 * @param {() => object|null} [o.pays]   this team has a right to spend by use of its own, with an amount and an end (./team-pay-box.js): { stands: it is given, open(btn): its box }. Then it is given there and not chosen here, where neither was asked for; what was chosen here before there was such a right stays to be seen, and can be taken away
 * @param {() => boolean} [o.layered]   the team says its mode, its models and its effort itself, above this form (./team-values.js): how far a member goes without asking is not asked for twice, for what stood there was read as a second rule that contradicts the first (three of three readers). What was set here before stands till it is taken away
 * @param {() => void} o.changed  after each change that can be kept
 * @returns {{ el: HTMLElement, most: () => string, draw: () => void, set: (form: object) => void, notes: () => void }} `most`: the number of members as it stands in its box, for one that cannot be kept
 */
export function limitsEditor({ form, agents, modelsOf, accountOf = () => undefined, layered = () => false, pays = () => null, changed = () => { } }) {
  const el = document.createElement('div'); el.className = 'team-lim'; let f = form, most = String(f.most); const opened = new Set();   // `opened`: the programs whose models, effort and account are on show: what is seldom set stands one press deeper
  const rowOf = (a) => {
    const r = f.agents[a], list = r[r.by], rows = modelsOf(a), more = modelChoices(rows, list), who = escHtml(uiName(a));
    const head = `<label class="team-lim-on"><input type="checkbox" data-on="${escHtml(a)}"${r.on ? ' checked' : ''}><b>${who}</b>${r.on ? '' : `<span class="ns-lab-hint">${escHtml(t('not for this team'))}</span>`}</label>`; if (!r.on) return head;
    const plain = r.by === 'not' && !list.length;
    const on = opened.has(a), fold = `<button type="button" class="tl-fold" data-more="${escHtml(a)}" aria-expanded="${on}">${escHtml(t('Models, effort, account'))}${on ? UI_ICONS.chevronDown : UI_ICONS.chevronRight}</button>`;
    const by = [['not', t('All but these')], ['only', tc('models', 'Only these')]].map(([v, words]) => `<button type="button" class="${r.by === v ? 'on' : ''}" data-by="${escHtml(a)}" data-v="${v}" aria-pressed="${r.by === v}">${escHtml(words)}</button>`).join('');
    const chips = list.map((m) => { const n = modelName(rows, m); return `<button type="button" class="team-lim-chip" data-out="${escHtml(a)}" data-m="${escHtml(m)}" aria-label="${escHtml(t('Take out {name}', { name: n }))}" title="${escHtml(t('Take out'))}">${escHtml(n)}<span aria-hidden="true">✕</span></button>`; }).join('');
    const add = more.length ? `<select class="team-lim-add" data-add="${escHtml(a)}" aria-label="${escHtml(r.by === 'not' ? t('Leave out a model of {agent}', { agent: uiName(a) }) : t('Allow a model of {agent}', { agent: uiName(a) }))}">${option('', r.by === 'not' ? t('+ Leave one out') : t('+ Add one'), true)}${more.map((m) => option(m.value, m.label)).join('')}</select>` : '';
    const note = r.by === 'not' ? (list.length ? t('Models that come later may be used by themselves.') : t('None is left out: all may be used.')) : list.length ? t('Models that come later are not added by themselves.') : t('None is chosen yet. Choose at least one, or the lead cannot open a member of {agent}.', { agent: uiName(a) });
    return `${head}${fold}<div class="team-lim-kv"${on ? '' : ' hidden'}><span>${escHtml(t('Model'))}</span><div>${plain ? `<span class="team-lim-all">${escHtml(t('All may be used'))}</span>` : `<span class="ns-seg" role="group" aria-label="${escHtml(t('Which models of {agent}', { agent: uiName(a) }))}">${by}</span>`}<div class="team-lim-chips">${chips}${add}</div>${plain ? '' : `<div class="ns-lab-hint${r.by === 'only' && !list.length ? ' team-lim-none' : ''}">${escHtml(note)}</div>`}</div>
      <span>${escHtml(t('Effort'))}</span><select data-effort="${escHtml(a)}" aria-label="${escHtml(t('Effort'))} · ${who}">${option('', t('No bound'), !r.effort)}${option('high', t('Up to high'), r.effort === 'high')}${option('medium', t('Up to medium'), r.effort === 'medium')}</select>
      <span>${escHtml(t('Account'))}</span><select data-accounts="${escHtml(a)}" aria-label="${escHtml(t('Account'))} · ${who}">${option('default', t('The one your settings give'), r.accounts === 'default')}${option('subscription', t('Subscriptions alone'), r.accounts === 'subscription')}${pays() && r.accounts !== 'billed' ? '' : option('billed', t('Also the ones billed by use'), r.accounts === 'billed')}</select></div><div class="team-lim-note" data-note="${escHtml(a)}" hidden><span class="ns-lab-hint team-lim-none"></span> <button type="button" class="agent-btn" data-bill="${escHtml(a)}">${escHtml(t('Allow accounts billed by use'))}</button></div>`;
  };
  /** …what stands beside it as soon as it is so, with the choice that opens it: the lead can open nobody of that program */
  const noteOf = (a) => { const kind = accountOf(a), agent = uiName(a); return !shut(f.agents[a], kind) || (pays() || {}).stands ? '' : kind === 'none' ? t('Your settings give no account for {agent}, and how its program is signed in by itself cannot be seen here, so the lead cannot open a member of {agent} yet. Set one of your accounts as the default in Manage agents.', { agent }) : kind === 'beside' ? t('A key or a cloud in your own settings of {agent}, or where VibeSpace runs, pays for {agent} by use whatever account is picked, so the lead cannot open a member of {agent} yet.', { agent }) : kind ? t('The account your settings give {agent} bills by use, so the lead cannot open a member of {agent} yet.', { agent }) : t('Whether the account your settings give {agent} bills by use is not known, so the lead cannot open a member of {agent} yet.', { agent }); };
  const notes = () => { for (const n of el.querySelectorAll('[data-note]')) { const words = noteOf(n.dataset.note), says = n.firstElementChild; if (says.textContent !== words) says.textContent = words; n.hidden = !words; n.lastElementChild.hidden = accountOf(n.dataset.note) === 'none'; } };   // (no account is set: to allow paid ones opens nothing)
  const box = (a) => [...el.querySelectorAll('[data-agent]')].find((x) => x.dataset.agent === a);
  /** one program's part drawn anew; the hand stays on what it held, or on that part's first control where that is gone */
  const redraw = (a, find) => { const b = box(a); if (!b) return; b.innerHTML = rowOf(a); notes(); (find ? b.querySelector(find) || b.querySelector('input, select, button') : null)?.focus(); };
  function draw() {
    el.innerHTML = `<div class="team-lim-two"><label class="ns-row"><span>${escHtml(t('At most how many members'))}</span><input type="number" min="${MOST.least}" max="${MOST.most}" step="1" inputmode="numeric" data-most value="${escHtml(most)}"></label>
      ${layered() && f.alone === 'lead' ? '' : `<label class="ns-row"><span>${escHtml(t('How far a member may go without asking you'))}</span><select data-alone>${option('lead', t('At most as far as the lead'), f.alone === 'lead')}${option('ask', t('Every step asks me first'), f.alone === 'ask')}</select></label>`}</div>
      <div class="ns-row"><span>${escHtml(t('Which agents it may use'))}</span></div>${agents.filter((a) => f.agents[a]).map((a) => `<div class="team-lim-agent" data-agent="${escHtml(a)}">${rowOf(a)}</div>`).join('')}`; notes();
  }
  el.addEventListener('input', (e) => { if (e.target.matches('[data-most]')) most = e.target.value; });
  el.addEventListener('change', (e) => {
    const x = e.target, d = x.dataset;
    if (x.matches('[data-most]')) { most = x.value; const n = mostFrom(most); x.setAttribute('aria-invalid', String(n === null)); if (n !== null) f.most = n; } else if (x.matches('[data-alone]')) f.alone = x.value;
    else if (d.on) { f.agents[d.on].on = x.checked; redraw(d.on, 'input'); } else if (d.effort) f.agents[d.effort].effort = x.value || null; else if (d.accounts) { f.agents[d.accounts].accounts = x.value; notes(); }
    else if (d.add) { if (!x.value) return; const r = f.agents[d.add]; r[r.by] = [...r[r.by], x.value]; redraw(d.add, '[data-add]'); } else return;
    changed();
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.more) { if (opened.has(d.more)) opened.delete(d.more); else opened.add(d.more); e.preventDefault(); return void redraw(d.more, '[data-more]'); }
    if (d.bill && pays()) { e.preventDefault(); return void pays().open(b); }
    if (d.bill) { f.agents[d.bill].accounts = 'billed'; redraw(d.bill, '[data-accounts]'); } else if (d.by) { const r = f.agents[d.by]; if (r.by === d.v) return; r.by = d.v; redraw(d.by, `[data-by][data-v="${d.v}"]`); } else if (d.out) { const r = f.agents[d.out]; r[r.by] = r[r.by].filter((m) => m !== d.m); redraw(d.out, '[data-add]'); } else return;
    e.preventDefault(); changed();
  });
  draw();
  /** where one of the choices stands now, and nothing else → its element | null */
  const at = (row) => (row === 'most' || row === 'alone' ? el.querySelector(`[data-${row}]`)?.closest('.ns-row') : box(row)) || null;
  /** THE ONE CHOICE THAT A LINK NAMED (`most`, `alone`, a program), marked for a moment → its element, or null; who asked brings it into view */
  function mark(row) { if (f.agents[row] && !opened.has(row)) { opened.add(row); redraw(row); } const b = at(row); if (!b) return null; b.classList.remove('team-lim-here'); void b.offsetWidth; b.classList.add('team-lim-here'); setTimeout(() => b.classList.remove('team-lim-here'), HERE_MS); return b; }
  /** is a number being written there: nothing is drawn over it, and what changed meanwhile comes as the hand leaves the box */
  const typing = () => { const b = el.querySelector('[data-most]'); return !!b && document.activeElement === b && b.value !== String(f.most); };
  return { el, draw, typing, notes, mark, at, most: () => most, set(next) { f = next; most = String(f.most); draw(); } };
}
