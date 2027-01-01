// WHO SET THIS, AND WHEN (row B-6631): one small sign beside a value that somebody could have set (a person, an agent, a key for automation, VibeSpace itself, or a question mark where nobody knows), and no sentence. A press opens a small box:
// what it is about, who, when. The facts are the hub's (src/set-by.js `told`), beside the value they speak of; a value that nobody ever set wears no sign. Used by Manage agents: a pool's members and their order, the agents that may
// use a key, a computer that stays free of VibeSpace's tools. Of a default the line keeps its one word: who chose it, and when, is a line at the head of its «…» (whoData, program-cards.js rowHeadHtml).
//   whoSetHtml(said, about) → the sign · whoPress(e) → a click that was meant for one: true · wireWhoSet(root): for a place with no list of its own to hear the press
import { t } from './i18n.js';
import { escHtml, createPopover } from './utils.js';
import { ago, stampAt } from './page-time.js';

const svg = (d) => `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SIGNS = Object.freeze({
  person: svg('<circle cx="8" cy="5.2" r="2.7"/><path d="M2.8 13.8c.5-3 2.5-4.5 5.2-4.5s4.7 1.5 5.2 4.5"/>'),
  agent: svg('<rect x="3" y="5" width="10" height="8" rx="2"/><path d="M8 2.2V5M1.2 8v2.5M14.8 8v2.5"/><circle cx="6" cy="9" r=".8" fill="currentColor" stroke="none"/><circle cx="10" cy="9" r=".8" fill="currentColor" stroke="none"/>'),
  key: svg('<circle cx="5" cy="9.5" r="2.6"/><path d="M7.2 8.4 13.6 3.4M11.3 5.2l1.7 1.9"/>'),
  hub: svg('<path d="M8 1.8 13.4 5v6L8 14.2 2.6 11V5z"/><path d="M5.6 6.2 8 10.4l2.4-4.2"/>'),
  unknown: svg('<circle cx="8" cy="8" r="6.2"/><path d="M6.2 6.3c.2-1 .9-1.6 1.9-1.6 1.1 0 1.8.7 1.8 1.6 0 1.3-1.8 1.4-1.8 2.7M8 11.3v.1"/>'),
});
/** what VibeSpace did by itself, by the rule's name (src/set-by.js RULES) */
const RULE_WORDS = {
  'first-signin': () => t('the first sign-in here became the default'), 'account-gone': () => t('the account it named was removed'), 'pool-empty': () => t('nobody was left in the pool it named'),
  'key-gone': () => t('the key it named was removed, or may not be used for this any more'), folded: () => t('two rows of one account became one'), import: () => t('it came with an imported file'),
};
/** who, in words */
export function whoWords(said) {
  if (!said || said.kind === 'unknown') return said && said.at ? t('Not known who') : t('Not known: it was so before VibeSpace wrote this down');
  if (said.kind === 'person') return said.name ? t('You · {device}', { device: said.name }) : t('You');
  if (said.kind === 'agent') return said.name ? t('The agent “{name}”', { name: said.name }) : t('An agent');
  if (said.kind === 'key') return t('An automation key');
  return t('VibeSpace: {why}', { why: (RULE_WORDS[said.rule] || (() => t('by itself')))() });
}
const signIcon = (said) => SIGNS[(said && said.kind) || 'unknown'] || SIGNS.unknown;

/** who, and how long ago, in one piece of a line */
export const whoWhen = (said) => [whoWords(said), said && said.at ? ago(said.at) : ''].filter(Boolean).join(' · ');
/** …and the fact itself, kept on the button that shows the value; nothing where nobody knows */
export const whoData = (said) => (said && said.kind && said.kind !== 'unknown' ? ` data-who="${escHtml(JSON.stringify(said))}"` : '');

/** `said`: what the hub tells of it, null where it does not know · `about`: the value it stands beside, in words (the head of the box) */
export function whoSetHtml(said, about) {
  const w = [about, whoWhen(said)].filter(Boolean).join(' · ');
  return `<button type="button" class="acct-icon who-set" data-who="${escHtml(JSON.stringify(said || null))}" data-about="${escHtml(about)}" title="${escHtml(w)}" aria-label="${escHtml(w)}" aria-haspopup="dialog">${signIcon(said)}</button>`;
}
function openWho(btn) {
  let said = null; try { said = JSON.parse(btn.dataset.who || 'null'); } catch { }
  const pop = createPopover(btn, 'prog-pop who-pop'); if (pop._closedByAnchor) return pop;
  pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', btn.dataset.about || t('Who set this'));
  pop.innerHTML = `<div class="who-pop-about">${escHtml(btn.dataset.about || '')}</div><div class="who-pop-who">${signIcon(said)}<span>${escHtml(whoWords(said))}</span></div>${said && said.at ? `<div class="who-pop-when">${escHtml(stampAt(said.at))} · ${escHtml(ago(said.at))}</div>` : ''}`;
  return pop;
}
/** a click on a list: was it meant for such a sign? (the row under it does nothing then) */
export function whoPress(e) { const b = e.target && e.target.closest ? e.target.closest('button.who-set') : null; if (!b) return false; openWho(b); return true; }
export function wireWhoSet(root) { for (const b of root.querySelectorAll('button.who-set')) b.onclick = (e) => { e.stopPropagation(); e.preventDefault(); openWho(b); }; }
