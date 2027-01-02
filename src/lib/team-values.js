// WHAT HOLDS FOR EVERYBODY IN A TEAM, AND FOR WHOEVER STANDS UNDER A LABEL, VALUE BY VALUE (row B-5418; the owner's words of 2026-12-30: «本质上就是在权限有关的列表/描述旁标记一个icon代表是agent配置的还是人工配置的»). No sentence explains a right: a name, beside it who set it (./team-why.js giverHtml),
// and at the end of the line the value that holds. A press on the value changes it, a press on who set it says since when, from what, and by which right.
//   WHAT A LAYER SETS IS HOW FAR ONE MAY GO IN IT (../team-tree.js, ../team-values.js, which the hub reads too): the smallest holds, but for the person's own word. So an effort says «at most», of the models the first one is what a new one gets, and how much may be used a day, or how many are at work at once, is shared by all in it.
//   WHERE NOBODY EVER SET IT the line says what holds then, in the same place, and «by default» in the place of who: of five lines with a giver and one with none three people asked who decided that one. A label shows what was set at it, and behind one press what comes to it from above.
//   HOW MUCH MAY BE USED A DAY is a share of what ALL the accounts of the team hold in a week, and the value says so wherever it stands: of «5% of a week» three of three readers asked of which account. What comes of it stands at the field: whoever reaches it stops, and goes on the next day.
//   A MODE HAS THE NAME IT HAS EVERYWHERE (./permission-mode-labels.js), and so have an effort (./strip-faces.js) and a model (./team-model.js).
// THE HUB: POST /api/teams/:id/value { label | nothing: the whole team, k, v: null = its own word there is taken back }. A press counts at once, and can be taken back for some seconds: taken back is changed again, one more line in the book of decisions.
import { enterSubmits } from './chat-enter-keys.js';
import { createPopover, escHtml, fetchJson, pressSays, showToast } from './utils.js';
import { t, tc } from './i18n.js';
import { num } from './page-time.js';
import { UI_ICONS } from './icons.js';
import { effortFace } from './strip-faces.js';
import { permissionModeWords } from './permission-mode-labels.js';
import { modelChoices, modelName } from './team-model.js';
import { endAt, onward, sayUndo } from './team-bits.js';
import { teamNo, uiName } from './team-words.js';
import { tagHtml } from './team-cast.js';
import { calledBy, giverHtml, whyBox } from './team-why.js';
import { EFFORTS, MODES, NOLIMIT, TOP } from '../team-tree.js';
import { treeOf } from '../team-labels.js';
import { atLayer, MODES_OF } from '../team-values.js';
import { sameConversation } from '../task-membership.js';
import { familyOfModel } from '../model-family.js';

/** what stands open among the settings of a team, and what is seldom set */
export const RULES = ['mode', 'models', 'effort', 'money', 'many'], RARE = ['told', 'below'];
export const VALUE_NAME = { mode: () => tc('team', 'Permission mode'), models: () => tc('team', 'Models'), effort: () => t('Effort'), money: () => tc('team', 'Daily usage limit'), many: () => tc('team', 'Max active members'), told: () => tc('team', 'Automatic context'), below: () => tc('team', 'New sub-labels') };
/** of what all in a layer share: that it is all of them together */
const ALL_IN = { money: () => t('daily limit for all members together'), many: () => t('maximum number of members active at the same time') };

/** the layers as the hub has them, out of the team's record on this page's own list; worked out once a drawing (`c`: ./team-cast.js castOf) */
export const treeIn = (c) => (c.tree ||= treeOf(c.led, c.members.map((m) => m.key), sameConversation));
/** WHAT HOLDS AT A LAYER (`l`: a label, null: the team) → { v, by: who set it, 'you' for the person, at, here: it was set at this very layer, from: the label above that says so | null: the team } | null: nobody ever set it, here or above */
export function valueAt(c, k, l = null) { const x = atLayer(treeIn(c), l ? l.id : null, k); return x ? { v: x.v, by: x.word.by || 'you', at: x.word.at || 0, here: x.word.at0 === (l ? l.id : TOP), from: x.word.at0 === TOP ? null : c.of(x.word.at0) } : null; }
/** …the word that was said at this very layer by the person, for that is the one which this page changes → the value | undefined */
const ownAt = (c, k, l) => { const T = treeIn(c), at = l ? T.labels.find((x) => x.id === l.id) : T, w = at && ((at.set || {})[k] || []).find((x) => x.place === 'you'); return w ? w.v : undefined; };

/** the word of whoever leads there, at this very layer. The person's stands over it, and it holds again once the person takes their own back (主开发 r20054) → { v, by, at } | null */
const ledAt = (c, k, l = null) => { const T = treeIn(c), at = l ? T.labels.find((x) => x.id === l.id) : T, w = (((at && at.set) || {})[k] || []).filter((x) => x.place !== 'you').pop(); return w ? { v: w.v, by: w.by || null, at: w.at || 0 } : null; };
/** …where the person's does stand over it */
export const coveredAt = (c, k, l = null) => { const x = valueAt(c, k, l); return x && x.here && x.by === 'you' ? ledAt(c, k, l) : null; };

export const modelsOf = (c, agent) => (c.app.getSessionOptions(agent) || {}).models || [], agentsOf = (c) => c.app._nsAgents?.() || [], rowsOf = (c) => agentsOf(c).flatMap((a) => modelsOf(c, a));
/** a value in words. Of an effort that a layer sets it is said that it is the most */
export function valueWords(c, k, v) {
  if (k === 'mode') return permissionModeWords(MODES_OF, v, t) || String(v); if (k === 'effort') return v === EFFORTS[EFFORTS.length - 1] ? tc('team', 'no effort limit') : t('up to {value}', { value: effortFace(v, tc) });
  if (k === 'models') return v.length ? v.map((m) => modelName(rowsOf(c), m)).join(' · ') : tc('team', 'none'); if (k === 'money') return v === NOLIMIT ? tc('team', 'no limit') : t('{n}% of the weekly quota of all accounts', { n: num(v) }); if (k === 'many') return v === NOLIMIT ? tc('team', 'no limit') : num(v);
  if (k === 'told') return v === 'all' ? t('all of the team’s context') : v === 'off' ? tc('team', 'none') : t('{n} items', { n: num(Array.isArray(v) ? v.length : (v || {}).only || 0) }); return v ? tc('team', 'allowed') : tc('team', 'disallowed');
}
/** …and what holds where nobody set anything: of the first three the bounds that each program has for this team (./team-limits.js) */
export const bareWords = (c, k) => { const lim = c.limits || {}, rows = Object.values(lim.agents || {}); return k === 'mode' ? (lim.alone === 'ask' ? t('Ask before every step') : tc('team', 'Same as the lead')) : k === 'models' ? (rows.some((r) => r.on !== false && (r.by === 'only' || (r.not || []).length)) ? tc('team', 'set per program below') : tc('team', 'all models')) : k === 'effort' ? (rows.some((r) => r.on !== false && r.effort) ? tc('team', 'set per program below') : tc('team', 'no effort limit')) : valueWords(c, k, k === 'told' ? 'all' : k === 'below' ? true : NOLIMIT); };

/** one model under the names it has: its family, where it has one */
const core = (m) => familyOfModel(m) || m;
const line = (k, by, value, dim = false) => `<li class="tl-v${dim ? ' down' : ''}" data-k="${k}"><span>${escHtml(VALUE_NAME[k]())}</span>${by}<span class="tl-vv">${value}</span></li>`;
const press = (k, lid, words) => `<button type="button" class="tl-val" data-act="p-val" data-k="${k}" data-lid="${escHtml(lid)}">${escHtml(words)}${UI_ICONS.chevronDown}</button>`, dim = (words) => `<span class="tw-by1">${escHtml(words)}</span>`;
function valueRow(c, l, k) {
  const x = valueAt(c, k, l), lid = l ? l.id : ''; return line(k, !x ? dim(tc('team', 'by default')) : x.here ? giverHtml(c, x, { k, lid }) : dim(x.from ? tc('team', 'from the label') : tc('team', 'from the team')), press(k, lid, x ? valueWords(c, k, x.v) : bareWords(c, k)), !!l && !(x && x.here));
}
/** THE LINES, for a list of them. Of the team all of `keys`; of a label what was set at it, and behind one press (`whole`) the others */
export function valuesHtml(c, l, keys, { whole = false } = {}) {
  if (!l) return keys.map((k) => valueRow(c, null, k)).join(''); const here = keys.filter((k) => (valueAt(c, k, l) || {}).here), rest = keys.filter((k) => !here.includes(k));
  return here.map((k) => valueRow(c, l, k)).join('') + (rest.length ? onward('p-vals', here.length ? tc('team', 'Other settings') : tc('team', 'Settings'), escHtml(l.up ? tc('team', 'same as the parent label') : tc('team', 'same as the whole team')), whole) + (whole ? rest.map((k) => valueRow(c, l, k)).join('') : '') : '');
}

/** what may be chosen of one that has a list: all there is, the widest last */
const LISTS = { mode: MODES, effort: EFFORTS, told: ['all', 'off'], below: [true, false], money: [NOLIMIT], many: [NOLIMIT] };
/**
 * THE CHOICES OF THE SMALL BOX → [{ v, words, hint, on }]. The first (`v` null) is what holds without a word of the person's here: what whoever leads there set, where there is such a word; else of a label what comes to it from above, and of the whole team, which has nothing above it, what holds by itself, and then no other one says the same again
 * («nothing of its own: no limit» above «no limit» left three of three who looked once to ask what the difference is). Of the widest mode it is said what that costs
 */
export function choicesOf(c, k, l = null) {
  const had = ownAt(c, k, l), x = valueAt(c, k, l), same = (v) => had !== undefined && JSON.stringify(v) === JSON.stringify(had), up = l && l.up ? c.of(l.up) : null, y = l ? valueAt(c, k, up) : null, w = ledAt(c, k, l), alone = !l && !w;
  const words = w ? t('Use the value set by {name}', { name: calledBy(c, w.by) }) : l ? (up ? t('Same as “{name}”', { name: up.name }) : t('Same as the whole team')) : bareWords(c, k);
  const others = (LISTS[k] || []).map((v) => ({ v, words: valueWords(c, k, v), hint: k === 'mode' && v === MODES[MODES.length - 1] ? t('Dangerous operations are allowed too') : '', on: same(v) })).filter((r) => !alone || r.words !== words);
  return [{ v: null, words, hint: w ? valueWords(c, k, w.v) : l ? (y ? valueWords(c, k, y.v) : bareWords(c, k)) : tc('team', 'by default'), on: had === undefined || (alone && valueWords(c, k, had) === words) }, ...others];
}
/**
 * THE SMALL BOX OF A VALUE: whom it reaches, what it would be without a word of its own, which is the way back to that, and the choices. `l`: a label, null: the whole team; `then()`: it is another now.
 * A number has a field for another one, and in it stands the number only where it is the person's own: with the one that whoever leads set in there too, two of three who looked once could not say which of the two counts. Of the models several are ticked, and one press takes them all.
 */
export function valueBox(btn, c, l, k, then = () => { }) {
  const pop = createPopover(btn, 'tw-pick tl-box tl-value'); if (pop._closedByAnchor) return; const had = ownAt(c, k, l), x = valueAt(c, k, l), now = x ? x.v : undefined, list = k === 'models' && Array.isArray(now) ? now : [], same = (v) => had !== undefined && JSON.stringify(v) === JSON.stringify(had); let busy = false;
  const send = (v) => fetchJson(`/api/teams/${encodeURIComponent(c.id)}/value`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(l ? { label: l.id } : {}), k, v }) });
  const under = l ? l.all : c.members.filter((m) => !m.lead), of = under.filter((m) => m.runs && !m.away).length, scope = `<div class="tl-scope">${l ? tagHtml(l, { act: '' }) : `<b>${escHtml(t('the whole team'))}</b>`}<span>${escHtml(ALL_IN[k] ? ALL_IN[k]() : k === 'below' ? VALUE_NAME.below() : !of ? tc('team', 'members created or resumed later') : of === 1 ? t('the current member, and members created or resumed later') : t('the {n} current members, and members created or resumed later', { n: num(of) }))}</span></div>`;
  const one = (v, words, on, hint = '') => `<button type="button" class="tl-pk1" data-v="${escHtml(JSON.stringify(v))}" aria-pressed="${on}"><span class="tl-o"><span>${escHtml(words)}</span>${hint ? `<i>${escHtml(hint)}</i>` : ''}</span>${on ? UI_ICONS.check : ''}</button>`;
  const rows = choicesOf(c, k, l), back = rows[0];
  const field = k === 'money' ? `<label class="tl-num"><span>${escHtml(tc('team', 'Custom'))}</span><input type="number" min="0" max="100" step="0.5" inputmode="decimal" aria-label="${escHtml(VALUE_NAME[k]())}" value="${typeof had === 'number' ? had : ''}"><span>${escHtml(t('% of the weekly quota of all accounts'))}</span>${typeof had === 'number' ? UI_ICONS.check : ''}</label>` : k === 'many' ? `<label class="tl-num"><span>${escHtml(tc('team', 'Custom'))}</span><input type="number" min="1" step="1" inputmode="numeric" aria-label="${escHtml(VALUE_NAME[k]())}" value="${typeof had === 'number' ? had : ''}">${typeof had === 'number' ? UI_ICONS.check : ''}</label>` : '', go = (words) => `<div class="tw-go"><button type="button" class="agent-btn primary" data-go>${escHtml(words)}</button></div>`;
  const ticks = k !== 'models' ? '' : agentsOf(c).filter((a) => ((c.limits || {}).agents || {})[a]?.on !== false && modelChoices(modelsOf(c, a)).length).map((a, _, all) => `${all.length > 1 ? `<b class="tl-prog">${escHtml(uiName(a))}</b>` : ''}${modelChoices(modelsOf(c, a)).map((m) => `<label class="tl-tickrow" title="${escHtml(m.value)}"><input type="checkbox" data-m="${escHtml(m.value)}"${list.some((v) => core(v) === core(m.value)) ? ' checked' : ''}><span>${escHtml(m.label)}</span></label>`).join('')}`).join('');
  pop.innerHTML = `${scope}<div class="tl-tags">${rows.map((y) => one(y.v, y.words, y.on, y.hint)).join('')}</div>${field}${k === 'money' ? `<p class="tw-note">${escHtml(t('At the limit, no new work starts. Running work is finished, and the rest continues the next day.'))}</p>` : k === 'many' ? `<p class="tw-note">${escHtml(t('At the limit, members that start automatically wait in line. Anything you send or start yourself begins immediately.'))}</p>` : ''}${ticks ? `<div class="tl-ticks">${ticks}</div><p class="tw-note">${escHtml(t('The first selected model is used for new members'))}</p>` : ''}${field || ticks ? go(t('Save')) : ''}`; endAt(btn, pop);
  const does = async (v) => { if (busy) return; busy = true; const r = await send(v); busy = false; if (!r || !r.ok) return void showToast(teamNo(r), { type: 'error' }); pop.remove(); then(); sayUndo(`${l ? `${l.name} · ` : ''}${VALUE_NAME[k]()}: ${v === null ? (back.words === bareWords(c, k) ? back.words : back.hint) : valueWords(c, k, v)}`, async () => { const r2 = await send(had === undefined ? null : had); if (!r2 || !r2.ok) showToast(teamNo(r2), { type: 'error' }); then(); }); };
  const input = pop.querySelector('.tl-num input'), goBtn = pop.querySelector('[data-go]'), boxes = [...pop.querySelectorAll('[data-m]')], picked = list.map((v) => (boxes.find((b) => core(b.dataset.m) === core(v)) || { dataset: {} }).dataset.m).filter(Boolean);   // (in the order they were ticked, for the first one is what a new one gets)
  const value = () => { if (ticks) return picked.length ? picked : null; const n = Number(input.value); return input.value.trim() && n > 0 && (k !== 'money' || n <= 100) ? (k === 'many' ? Math.round(n) : n) : null; }, why = goBtn && pressSays(goBtn, () => (value() !== null ? '' : ticks ? t('Select at least one model') : t('Enter a number')));
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b && e.detail <= 1) { const v = JSON.parse(b.dataset.v); return void (v === null ? (had !== undefined ? does(null) : pop.remove()) : same(v) ? pop.remove() : does(v)); } if (e.target.closest('[data-go]')) { const v = value(); if (v !== null) does(v); } });
  pop.addEventListener('change', (e) => { const m = e.target.dataset.m; if (!m) return; if (e.target.checked) picked.push(m); else picked.splice(picked.indexOf(m), 1); why?.refresh(); }); input?.addEventListener('input', () => why?.refresh()); input?.addEventListener('keydown', (e) => { if (enterSubmits(e)) { e.preventDefault(); const v = value(); if (v !== null) does(v); } });
}

/** a press in one of these lines: on the value (`p-val`), or on who set it (`p-why`) → was it one of both. Who set it is asked of somebody who stands there, for the hub tells it of a conversation */
export function ruleAct(name, btn, c, then) {
  if (name !== 'p-val' && name !== 'p-why') return false; const l = btn.dataset.lid ? c.of(btn.dataset.lid) : null, k = btn.dataset.k; if (btn.dataset.lid && !l) return true; if (name === 'p-val') { valueBox(btn, c, l, k, then); return true; }
  const x = valueAt(c, k, l), one = l ? l.here[0] : c.lead || c.members[0]; const o = coveredAt(c, k, l); if (x) whyBox(btn, c, x, { covered: o ? t('{name} set {value}. Your setting takes precedence.', { name: calledBy(c, o.by, true), value: valueWords(c, k, o.v) }) : '', title: VALUE_NAME[k](), said: (v) => valueWords(c, k, v), asks: { key: (one && one.key) || '', thing: `team:${k}` } }); return true;
}
