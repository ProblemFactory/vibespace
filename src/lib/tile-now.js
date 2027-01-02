// WHAT A WINDOW'S CONVERSATION DOES NOW, IN WORDS ON ITS TILE IN THE TASK BAR (before the folder, on the tile's second line) and at the end of its row in a tab group's list (row B-5418; the states and their words: ./conv-now.js).
// The bar answers one question: which of my windows still work, and which one waits. So whatever step somebody is at, it says «Working»: the step is at the pointer, under the window's whole name, for a word that changes every second is no help from afar.
// Every conversation says its state, one at rest too, in the folder's own pale colour: of a tile that said nothing nobody could tell whether it rests or is cut off. A terminal of which nobody can say more says nothing.
// The word takes no press and no pointer of its own (style.css): it comes and goes, and a press whose element left the page between its down and its up is no click.
// A tile of several windows says what matters most among them and how many it is true of («Working: 1 window»), for the one word would be read as said of all; its list says which. Nothing here asks the hub anything more: the list listens for as long as the page is open (sidebar-team.js _nowHeard), and the tiles are brought to what it knows, in place, once in a picture.
import { t, tc } from './i18n.js';
import { nameOfConv } from '../session-name.js';
import { busy, convNow, nowWords, wordOf } from './conv-now.js';

const LOUD = ['you', 'busy', 'lead', 'queue', 'away', 'rests', 'stopped'], kindOf = (n) => (busy(n.does) ? 'busy' : n.does), rankOf = (n) => LOUD.indexOf(kindOf(n));
/** of the states of one tile's conversations the one it says, and of how many → { n, many }, `n` null where none has a word */
export function loudestNow(list) { let n = null, at = LOUD.length, many = 0; for (const x of list) { const r = x ? rankOf(x) : -1; if (r < 0 || r > at) continue; if (r < at) { n = x; at = r; many = 0; } many++; } return { n, many }; }

/** WHY THE TILE OF A TEAM'S WINDOW BLINKS: who of it waits, and for what, a line each (./tab-group.js whoWaits). In its own question's words, else that an answer is due, or that its turn is over. `rowOf(app, win)`: as below */
export function waitLines(app, win, rowOf) {
  const l = app.wm.whoWaits?.(win) || [], line = (w) => { const s = rowOf(app, w), asks = !!(w._asks || w._waitWhy?.has('ask')); return t('{name}: {why}', { name: nameOfConv(app.sidebar, s) || w.title, why: (asks && s && app.sessionAsks?.line?.(s)) || (asks ? tc('task', 'waiting for your answer') : t('finished')) }); };
  return [...l.slice(0, 3).map(line), ...(l.length > 3 ? [t('+{n} more', { n: l.length - 3 })] : [])];
}
/** …read anew as the pointer comes, for who waits changes while the tile blinks on. Only the words: nothing opens at a hover */
export function sayWhy(app, el, rowOf) { el._why = (win) => waitLines(app, win, rowOf); el.addEventListener('pointerenter', () => { const win = app.wm.windows.get(el.dataset.winId); if (win) el.title = tileHover(el, win); }); }
/** what the pointer reads on a tile: the whole name of its window, and under it why it blinks (`el._why`: waitLines, asked anew each time) or what its conversation does; on a row of a list, where the name stands, that alone */
export const tileHover = (el, win) => { const why = el._why && win ? el._why(win) : []; return [el.classList.contains('taskbar-item') && win ? win.title : '', ...(why.length ? why : [el._nowWords])].filter(Boolean).join('\n'); };
/** …and what a screen reader calls the tile of several windows: its name, the word on it, how many they are (`_label`: taskbar.js paintTaskbarText) */
export const tileLabel = (el) => { if (el._label) el.setAttribute('aria-label', [el._label[0], el._says, el._label[1]].filter(Boolean).join(' \u2014 ')); };
/** the word on `el` (a tile, a row of a group's list). `rowOf(app, win)`: the conversation of a window (taskbar.js sessionForWin) */
export function paintTileNow(app, el, rowOf) {
  const side = app.sidebar; if (!side || typeof side._nowOf !== 'function') return; const ids = el.dataset.groupTabs ? el.dataset.groupTabs.split(',') : [el.dataset.winId];
  const { n, many } = loudestNow(ids.map((id) => { const s = rowOf(app, app.wm.windows.get(id)); return s ? side._nowOf(s) : null; })), words = n ? nowWords(n) : '';
  if ((el._nowWords || '') !== words) { el._nowWords = words; if (!el.dataset.groupTabs) el.title = tileHover(el, app.wm.windows.get(el.dataset.winId)); }
  const line = el.querySelector(':scope > .taskbar-text > .taskbar-subtitle'); let word = el.querySelector(':scope > .tile-now, :scope > .taskbar-text > .tile-now'); if (!n) { word?.remove(); if (el._says) { el._says = ''; tileLabel(el); } return; }
  if (!word) { word = document.createElement('span'); word.className = 'tile-now'; if (line) line.before(word); else el.append(word); } const does = kindOf(n), is = wordOf(does === 'busy' ? 'works' : does, n), text = ids.length > 1 ? tc('does', many === 1 ? '{word}: 1 window' : '{word}: {n} windows', { word: is, n: many }) : is; if (word.dataset.does !== does || word.textContent !== text) { word.dataset.does = does; word.textContent = el._says = text; tileLabel(el); }
}

/** …and as it moves: every tile and every row of an open list, once in the next picture (a page that nobody sees draws none) */
export function tilesHearNow(app, rowOf) {
  if (app._tilesHear || typeof app.sidebar?.hearList !== 'function' || typeof app.ws?.onGlobal !== 'function') return; app._tilesHear = true; let due = false;
  const look = () => { if (due) return; due = true; requestAnimationFrame(() => { due = false; for (const el of document.querySelectorAll('#taskbar-items .taskbar-item[data-win-id], .taskbar-group-chooser .overlap-switcher-item[data-win-id]')) paintTileNow(app, el, rowOf); }); };
  convNow(app).on(look, new AbortController().signal); app.sidebar.hearList(look); app._tilesSoon = look; look();   // (`_tilesSoon`: a window that learnt after its tile was drawn whose conversation it shows, taskbar.js updateTaskbar)
}
