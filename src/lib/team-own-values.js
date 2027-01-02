// WHAT ONE OF A TEAM MAY DO BY ITSELF, ON WHICH MODEL, AND HOW HARD IT THINKS (row B-5418), line by line in its panel: what holds for it now, who set it, and the press that changes it. What nobody picked for it follows its label, or the whole team (./team-values.js); what the person picked stands over both, and over what whoever leads picked (../team-tree.js `has`; 主开发 r20054).
// PICKED BY THE PERSON'S OWN HAND IN ITS WINDOW COUNTS AS THE PERSON'S TOO, so one change in passing would hold for ever and nobody knew: beside «set by you» stands the press that gives it back to the lead, whose word holds again at once (主开发 r20059).
// THE HUB: POST /api/teams/:id/value { member, k: 'mode' | 'model' | 'effort', v } (`v` null: the person's own pick is taken back) → { ok, next?: from its next start on; of a mode given back mode, runsIn?: its program did not take it, so it goes on in this one till then, waits?: it has not said yet whether it takes it }.
import { createPopover, escHtml, fetchJson, showToast } from './utils.js';
import { t, tc } from './i18n.js';
import { UI_ICONS } from './icons.js';
import { endAt, sayUndo } from './team-bits.js';
import { getBackendMeta } from './agent-meta.js';
import { convHtml } from './team-cast.js';
import { effortFace, permissionModeFace } from './strip-faces.js';
import { codeOf, modelChoices, modelName } from './team-model.js';
import { permissionModeWords } from './permission-mode-labels.js';
import { EFFORTS, MODES } from '../team-tree.js';
import { hasOf, MODES_OF } from '../team-values.js';
import { calledBy, giverHtml, whyBox } from './team-why.js';
import { teamNo } from './team-words.js';
import { bareWords, modelsOf, treeIn, valueAt, valueWords, VALUE_NAME } from './team-values.js';

export const ONE = ['mode', 'model', 'effort'];
const nameOf = (k) => (k === 'model' ? tc('team', 'Model') : VALUE_NAME[k]()), layerKey = (k) => (k === 'model' ? 'models' : k), layerOf = (c, m) => (m.lid ? c.of(m.lid) : null);
/**
 * what was picked for this one alone → { v, by: 'you' for the person, at, under?: whoever leads had picked that before, raw?, set?, hand? } | null. OF A PERMISSION MODE the hub says which one it is by the person's hand now, by the word of its OWN program (GET /api/teams/:id `modeYours`), and that is what stands here (`raw`): «default» of a Codex conversation works in its folder unasked,
 * and read as Claude's it says «ask every time» («审查», 2027-01-01). `hand`: it was picked in its own window, and the team's record has no line of that: there is none at all, or, of a Claude one alone, whose words are the ones that the page sets by, another one. `set`: what the page had set, in the page's words, of one of another program
 */
const pickOf = (c, m, k) => {
  const o = (((treeIn(c).ones || []).find((x) => x.key === m.key) || {}).own || {})[k], own = o ? { v: o.v, by: o.by || 'you', at: o.at || 0, under: o.under ? { v: o.under.v, by: o.under.by || null } : null } : null, now = k === 'mode' ? (m.facts || {}).modeYours : null, here = !!own && own.by === 'you';
  if (!now || (here && m.backend === MODES_OF && own.v === now)) return own; if (here && m.backend !== MODES_OF) return { ...own, v: now, raw: true, set: own.v };
  return { v: now, by: 'you', at: 0, under: here ? own.under : own ? { v: own.v, by: own.by } : null, raw: true, hand: true };
};
/** a value of one conversation in words: of one it is that very effort, and no «at most»; `raw`: a permission mode by the word of its own program */
export const ownWords = (c, m, k, v, raw = false) => (k === 'mode' && (raw || !MODES.includes(v)) ? permissionModeWords(m.backend, v, t) || String(v) : k === 'model' ? modelName(modelsOf(c, m.backend), v) || String(v) : k === 'effort' ? effortFace(v, tc) : valueWords(c, k, v));
/** …and what comes to it from where it stands, which for a model is the list of those it may run on */
const layerWords = (c, m, k) => { const x = valueAt(c, layerKey(k), layerOf(c, m)); return x ? valueWords(c, layerKey(k), x.v) : bareWords(c, layerKey(k)); };
/** WHAT HOLDS FOR ONE → { words, own: what was picked for it alone, where that is what holds | null, said: the tree's word of it } */
export function oneAt(c, m, k) { const x = hasOf(treeIn(c), m.key, k), own = pickOf(c, m, k), its = !!own && (own.raw || (!!x && x.word.at0 === 'own')); return { words: its ? ownWords(c, m, k, own.raw ? own.v : x.v, own.raw) : layerWords(c, m, k), own: its ? own : null, said: x }; }

/** the code of a model that has no other name, at the pointer */
const codeAt = (c, m, v) => { const x = codeOf(modelsOf(c, m.backend), v); return x ? ` title="${escHtml(x)}"` : ''; };
/** THE LINES, for the table of its panel. A mode that its program did not take stands there, and under it the one in which it still runs: the word that came with the press is gone after some seconds, and one that still plans does nothing */
export const oneRows = (c, m) => ONE.map((k) => {
  const { words, own } = oneAt(c, m, k), l = layerOf(c, m), by = own ? giverHtml(c, { by: own.by, at: own.at }, { k }) + (own.by === 'you' ? `<button type="button" class="tw-back" data-act="p-give" data-k="${k}" data-tip="${escHtml(t('After this: {state}', { state: oneChoices(c, m, k)[0].hint }))}">${escHtml(tc('team', 'Give back to the lead'))}</button>` : '') : `<span class="tw-by1">${escHtml(l ? tc('team', 'from the label') : tc('team', 'from the team'))}</span>`;
  return `<li class="tl-v" data-k="${k}"><span>${escHtml(nameOf(k))}</span>${by}<span class="tl-vv"><button type="button" class="tl-val" data-act="p-own" data-k="${k}"${k === 'model' && own ? codeAt(c, m, own.v) : ''}>${escHtml(words)}${UI_ICONS.chevronDown}</button></span>${k === 'mode' && m.still ? `<span class="tl-still">${escHtml(sinceWhen(c, m, { runsIn: m.still }))} <button type="button" class="tl-again" data-act="p-restart">${escHtml(t('Restart now'))}</button></span>` : ''}</li>`;
});
/** THE CHOICES OF ITS SMALL BOX → [{ v, words, hint, on }]. The first (`v` null) is what holds without the person's own pick: whoever leads picked it, or its label, or the whole team says it. WHERE THE PERSON'S OWN HOLDS IT IS THE SAME PRESS AS BESIDE THE LINE, and called so, with what comes of it: three of three who looked once took «give back to the lead» and «the same as the whole team» for two things, and could not say what it would be */
export function oneChoices(c, m, k) {
  const own = pickOf(c, m, k), mine = own && own.by === 'you', led = !own ? null : mine ? own.under : own, l = layerOf(c, m), all = k === 'mode' ? MODES.map((v) => [v, v === MODES[MODES.length - 1] ? t('Dangerous operations are allowed too') : '']) : k === 'effort' ? EFFORTS.map((v) => [v, '']) : modelChoices(modelsOf(c, m.backend)).map((x) => [x.value, '']);
  const as = led ? t('Use the value set by {name}', { name: calledBy(c, led.by) }) : l ? t('Same as “{name}”', { name: l.name }) : t('Same as the whole team'), then1 = led ? ownWords(c, m, k, led.v) : layerWords(c, m, k);
  return [{ v: null, words: mine ? tc('team', 'Give back to the lead') : as, hint: mine ? `${as} · ${then1}` : then1, on: !mine }, ...all.map(([v, hint]) => ({ v, words: ownWords(c, m, k, v), hint, on: !!mine && (own.set !== undefined ? own.set === v : ownWords(c, m, k, own.v, own.raw) === ownWords(c, m, k, v)) }))];
}

const send = (c, m, k, v) => fetchJson(`/api/teams/${encodeURIComponent(c.id)}/value`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member: m.key, k, v }) });
/** since when it holds, where that is not now: one that its program refused goes on in another mode till it is started again, and «takes effect on the next start» alone left that unsaid. That mode by the short word of its badge: the whole sentence of it made two lines of one */
const modeFace = (m, v) => permissionModeFace(getBackendMeta(m.backend).permissionModeFaces, v, tc, t);
export const sinceWhen = (c, m, r) => (r.runsIn ? t('still running in “{mode}” until the next start', { mode: modeFace(m, r.runsIn) }) : r.waits ? t('waiting for the program to switch') : r.next ? t('takes effect on the next start') : '');
/** it is set, or given back (`v` null), and said, with the press that makes it as it was */
async function sets(c, m, k, v, then) {
  const own = pickOf(c, m, k), mine = !!own && own.by === 'you', was = !mine ? null : own.set !== undefined ? own.set : own.v, lost = k === 'mode' && mine && !!own.hand && (m.backend !== MODES_OF || !MODES.includes(was)), r = await send(c, m, k, v); if (!r || !r.ok) { showToast(v === null && r && r.code === 'mode_not_known' ? t('Not returned: the lead’s permissions can’t be read right now. Try again.') : teamNo(r), { type: 'error' }); return false; } then();
  const back = async () => { const r2 = await send(c, m, k, was); if (!r2 || !r2.ok) showToast(teamNo(r2), { type: 'error' }); then(); }, said = k === 'mode' && r.runsIn && r.mode ? `${m.name} · ${nameOf(k)}: ${t('“{to}” from the next start, “{mode}” until then', { to: modeFace(m, r.mode), mode: modeFace(m, r.runsIn) })}` : `${m.name} · ${nameOf(k)}: ${k === 'mode' && v === null && r.mode ? ownWords(c, m, k, r.mode, true) : v === null ? oneChoices(c, m, k)[0].hint : ownWords(c, m, k, v)}${sinceWhen(c, m, r) ? ` · ${sinceWhen(c, m, r)}` : ''}`;
  if (lost || (k === 'mode' && !m.runs)) showToast(said); else sayUndo(said, back); return true;   // (a mode of another program's own is picked in its window alone, and of one that does not run none is set here: no press could bring it back)
}
function oneBox(btn, c, m, k, then) {
  const pop = createPopover(btn, 'tw-pick tl-box tl-value'); if (pop._closedByAnchor) return; let busy = false;
  pop.innerHTML = `<div class="tl-scope">${convHtml(m, { act: '' })}<span>${escHtml(tc('team', 'this member only'))}</span></div><div class="tl-tags">${oneChoices(c, m, k).map((y) => `<button type="button" class="tl-pk1" data-v="${escHtml(JSON.stringify(y.v))}"${k === 'model' && y.v ? codeAt(c, m, y.v) : ''} aria-pressed="${y.on}"><span class="tl-o"><span>${escHtml(y.words)}</span>${y.hint ? `<i>${escHtml(y.hint)}</i>` : ''}</span>${y.on ? UI_ICONS.check : ''}</button>`).join('')}</div>`; endAt(btn, pop);
  pop.addEventListener('click', async (e) => { const b = e.target.closest('[data-v]'); if (!b || e.detail > 1 || busy) return; if (b.getAttribute('aria-pressed') === 'true') return void pop.remove(); busy = true; if (await sets(c, m, k, JSON.parse(b.dataset.v), then)) pop.remove(); busy = false; });
}
/** a press in one of these lines: on the value (`p-own`), on «give it back» (`p-give`), on who set it (`p-why`) → was it one of them */
export function oneAct(name, btn, c, m, then) {
  const k = btn.dataset.k; if (!['p-own', 'p-give', 'p-why'].includes(name) || !ONE.includes(k)) return false; if (name === 'p-own') oneBox(btn, c, m, k, then); else if (name === 'p-give') sets(c, m, k, null, then);
  else { const { own } = oneAt(c, m, k); if (own) whyBox(btn, c, { v: own.set !== undefined ? own.set : own.v, by: own.by, at: own.at }, { covered: [own.hand ? t('Set in the conversation’s own window.') : '', own.by === 'you' && own.under ? t('{name} set {value}. Your setting takes precedence.', { name: calledBy(c, own.under.by, true), value: ownWords(c, m, k, own.under.v) }) : ''].filter(Boolean).join(' '), title: nameOf(k), said: (v) => ownWords(c, m, k, v && typeof v === 'object' ? v.mode : v, !!own.hand), asks: { key: m.key, thing: own.hand ? 'mode' : `team:${k}` } }); }   // (one picked by hand is no value of the team: asked for that, the hub tells of whoever set it for the label or for all, and that one stood there in the place of the person)
  return true;
}
