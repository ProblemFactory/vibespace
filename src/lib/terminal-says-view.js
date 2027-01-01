// WHAT A PAGE SHOWS OF A TERMINAL'S OWN WORD (row B-1c52, unit 2): works, waits for the person, stands idle, or not known.
//
// The word and the rule are the hub's side (src/terminal-says.js, PURE; a live row carries `says`: { is, kind }, src/server/terminal-says.js). Here: the words a person
// reads, the one question «what does this row show», which the card's chip, the board's order and filter and the phone's bar all ask, and the small mark in a terminal
// window's own title bar and on its tab: that one is the program's word alone, whatever its agent declared. Nothing here acts on the word.
import { t } from './i18n.js';
import { shownOf } from '../terminal-says.js';
import { wordOf } from './conv-now.js';   // the one word of every place (row B-5418)

const COLOR = { working: 'var(--green)', waiting: 'var(--yellow, #e5c07b)', idle: 'var(--text-dim)' };

const liveRow = (s) => !!s && (s.status === 'live' || s.status === 'tmux');
/** What row `s` of the list shows → { state, kind, derived } or null (src/terminal-says.js shownOf). `status` = its board record, `blinks` = its window here blinks for the person */
export function shownStateOf(s, { status = null, blinks = false } = {}) {
  return shownOf({ live: liveRow(s), terminal: !!s && (s.webuiMode === 'terminal' || s.status === 'tmux'), says: (s && s.says) || null, declared: (status && status.state) || null, blinks: !!blinks });
}

/** THE NAME A ROW THAT NEEDS THE PERSON IS TOLD BY on this page (app getWaitingSessionKeys marks, the cards, the board and the folders ask): its conversation's; its live session's
 *  while it has none of its own (a fork before its first word, a window whose program runs one that is not its own): two of those are never one */
export function waitKeyOf(s) {
  const own = s.backendSessionId || s.claudeSessionId;
  return (s.early || !own) && s.webuiId ? `webui:${s.webuiId}` : `${s.backend || 'claude'}:${own || ''}`;
}
/** does a live row need the person by its program's own word? A menu that they opened themselves raises nothing, nor does a wait for what is not known */
export const saysNeeds = (s) => !!(s && s.says && s.says.is === 'waiting' && s.says.kind && s.says.kind !== 'dialog');

/** the second half of the mark's hover: what is seen of it. null = the sentences of before stand */
export function activityOf(shown) {
  if (!shown || !shown.derived) return null;
  if (shown.state === 'waits') return shown.kind === 'permission' ? t('its terminal asks for a permission') : shown.kind === 'dialog' ? t('a menu stands open in its terminal') : shown.kind ? t('its terminal needs an answer') : t('VibeSpace does not know for what');
  if (shown.state === 'idle') return t('its turn is over');
  if (shown.state === 'running') return t('VibeSpace cannot tell whether it works or waits');
  return null;
}

/** a terminal's own word → { word, color, more }: the word its row has on the list (./conv-now.js), `more` = for what it waits, or null. A menu that the person opened there, and a wait of which nothing is known, wait for nobody: `word` is what is seen of it */
export function sayingOf(says) {
  const waits = says.is === 'waiting', more = waits ? activityOf({ state: 'waits', kind: says.kind, derived: true }) : null, theirs = !waits || saysNeeds({ says });
  return { word: !theirs ? more : wordOf(waits ? 'you' : says.is === 'idle' ? 'rests' : 'on'), color: (theirs && COLOR[says.is]) || 'var(--text-dim)', more: theirs ? more : null };
}

/** One word of a terminal in its window's title bar, or its dot on a tab (style.css .win-says) */
export function saysMark(says) {
  const el = document.createElement('span'), { word, color, more } = sayingOf(says);
  el.className = 'win-says'; el.dataset.says = says.is; el.style.setProperty('--says-color', color);
  const dot = document.createElement('i'), text = document.createElement('span'); text.className = 'win-says-word'; text.textContent = word;
  el.append(dot, text);
  el.title = more ? `${word}: ${more}` : word; el.setAttribute('aria-label', el.title); el.setAttribute('role', 'img');
  return el;
}

/** THE CARDS' CHIPS, BROUGHT TO THE LIVE LIST IN PLACE: a terminal goes on and rests with every turn, and the list is never drawn anew for that
 *  (a wait's begin and end are: they move its card). `rows` = the merged rows, `paint(card, row)` draws one card's chip again. A folder that is out of sight draws its
 *  cards later, from the rows it was given (`_lazyItems`, sidebar-render _observeFolder): those take the word along */
export function patchSays(listEl, rows, paint) {
  if (!listEl || typeof listEl.querySelectorAll !== 'function') return;
  const by = new Map(); for (const s of rows || []) if (s && s.webuiId && s.webuiMode === 'terminal') by.set(s.webuiId, s);
  if (!by.size) return;
  for (const box of listEl.querySelectorAll('.folder-sessions')) for (const r of box._lazyItems || []) { const s = r && r.webuiId ? by.get(r.webuiId) : null; if (s && s !== r) r.says = s.says; }
  for (const card of listEl.querySelectorAll('.session-item-card')) {
    const s = card._webuiId ? by.get(card._webuiId) : null; if (!s) continue;
    const says = s.says ? `${s.says.is}:${s.says.kind || ''}` : ''; if (card._says === undefined || card._says === says) continue;
    paint(card, s);
  }
}
