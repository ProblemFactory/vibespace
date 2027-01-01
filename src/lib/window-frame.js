// A WINDOW IS BORN IN ITS PLACE (B-b8f0, lane bl-storage — the owner: the first time a desktop is visited the geometry of all its
// windows is lost for some seconds and comes right only when they have loaded). The page holds the record all the time; the place went in
// behind the making, by a clock (500 ms after an opener ran, a second after the restore's two reads). Two things end that:
//   THE PLACE GOES IN WITH THE MAKING: whoever lays a row of a record (layout.js layRow, the one door) says where that id stands, and the
//     maker (window.js createWindow) asks for it before anything of the window is drawn → layIn. Such a window takes no front: the door
//     that lays it says which one is in front, once.
//   A FRAME: a row whose content cannot be made in the same turn (a session waits for the hub's two lists, a file for its look at the
//     disk) stands at once as a real window — its id, title, icon and place, its tab group — with nothing in it but a word. The maker
//     asked for that id later FILLS it (fillFrame): the same window, no box, no height, no focus touched, so whatever the person did to
//     it meanwhile stands. Its row is its capture (`_placeholderOf`, as a stopped conversation's tile): the record loses nothing.
// Imports only words, icons, the lent height (late-focus.js) and the frame for the way back (window-min-size.js); the window manager is handed in. Suites: scripts/test-window-born-in-place.mjs (this
// module and the doors over a page of its own) and scripts/test-window-born-chrome.mjs (twenty windows of all kinds, every picture).
import { t } from './i18n.js';
import { track } from './telemetry-client.js';
import { windowTypeIcon } from './window-types.js';
import { ownHeight, lendHeight } from './late-focus.js';
import { frameFrom } from './window-min-size.js';

/** is `win` a frame that nothing has filled yet? */
export const isFrame = (win) => !!(win && win._frame);

/** THE PLACE OF ONE ROW, off this page's arrangement of it (desktop-record.js arrangementFor: a phone's subset is the minimize alone) and
 *  the desktop it stands on. Legacy spellings (z, min, snap, snapBounds) read as the canonical ones. PURE */
export function placeOfRow(a, desk = null) {
  const p = { desk: desk || null };
  if (!a) return p;
  if (a.gridBounds) p.gridBounds = { ...a.gridBounds };
  const z = Number(a.zIndex ?? a.z) || 0; if (z > 0) p.zIndex = z;
  if (a.isSnapped ?? a.snap) { p.isSnapped = true; p.preSnapBounds = a.preSnapBounds ?? a.snapBounds; }
  if (a.isMaximized) { p.isMaximized = true; if (a.preMaxBounds) p.preMaxBounds = a.preMaxBounds; }   // (with the frame it goes back to, where the record tells it)
  if (a.isMinimized ?? a.min) p.isMinimized = true;
  return p;
}
/** …and where `win` stands on this page now: for a window made anew in the place of another (its box, its height, its state). A height it was only lent (late-focus.js: it lies lower here for the person's typing alone) goes along as a loan, never as its own */
export function placeOfWindow(win) {
  if (!win) return null;
  const drawn = parseInt(win.element?.style?.zIndex) || 0, own = win.element?.style ? ownHeight(win.element) : 0;
  return { ...placeOfRow({ gridBounds: win.gridBounds, zIndex: own, isSnapped: !!win._isSnapped, preSnapBounds: win._preSnapBounds, isMaximized: !!win.isMaximized, preMaxBounds: win.prevBounds, isMinimized: !!win.isMinimized }, win._desktopId || null), ...(own !== drawn ? { lent: drawn } : {}) };
}

/** «MAXIMIZED» AS A RECORD SAYS IT (`a`: a row's arrangement, or a place), put on `win`. The frame from before belongs to whoever maximized it and comes along (`preMaxBounds`); one un-maximized there stands in
 *  the box it has there; a record of before names no frame: the page keeps its own, or none, as ever */
export function maxAsTold(wm, win, a) {
  const max = !!a.isMaximized, ws = () => wm._workspaceBox?.() || null;   // (the workspace is measured for a window that needs it alone: a record comes in with every window of a desktop)
  if (!max && win.isMaximized && a.gridBounds) win.prevBounds = frameFrom(a.gridBounds, ws());
  if (max !== !!win.isMaximized) wm.toggleMaximize(win.id);
  if (max && win.isMaximized && a.preMaxBounds) win.prevBounds = frameFrom(a.preMaxBounds, ws());
}
/** …and «snapped», with the frame from before it (an older record: bare px, kept as they are) */
export function snapAsTold(wm, win, a) {
  win._isSnapped = !!(a.snap ?? a.isSnapped);
  const was = a.snapBounds || a.preSnapBounds; if (was) win._preSnapBounds = frameFrom(was, wm._workspaceBox?.() || null);
}

const boxOf = (el) => ['left', 'top', 'width', 'height'].map((k) => el.style[k]);
/** PUT `win` WHERE `place` SAYS, in one turn: the desktop, the box, the height, the snap's memory, maximized, minimized. Once a place: the maker
 *  does it as the window is made, so what the opener measures is right; the door that laid the row calls it again behind the opener, for a
 *  maker that did not ask, and for an opener that gave its new window a size of its own (put back, nothing told: no picture was drawn) */
export function layIn(wm, win, place) {
  if (!win || !place) return win;
  const el = win.element;
  if (place.laid === win) {
    if (place.box && !win.fixedSize && place.box.some((v, i) => el.style[['left', 'top', 'width', 'height'][i]] !== v)) ['left', 'top', 'width', 'height'].forEach((k, i) => { el.style[k] = place.box[i]; });
    return win;
  }
  place.laid = win;
  if (place.desk && !win._desktopId) win._desktopId = place.desk;
  if (place.gridBounds) { win.gridBounds = { ...place.gridBounds }; wm._applyGridBounds(win); }
  else if (place.rowBox && !win.gridBounds) win.gridBounds = { ...place.rowBox };   // a phone draws no box, and the window keeps its row's: on a page that grows wide it stands there, and no save takes the phone's screen for it
  if (place.zIndex) { el.style.zIndex = place.zIndex; if (place.zIndex >= wm.zIndex) wm.zIndex = place.zIndex + 1; if (place.lent != null) lendHeight(el, place.lent); }
  if (place.isSnapped) snapAsTold(wm, win, place);
  if (place.isMaximized) maxAsTold(wm, win, place);
  if (place.isMinimized && !win.isMinimized) wm.minimize(win.id);
  if (place.gridBounds && el?.style) place.box = boxOf(el);
  return win;
}

/** what stands in a frame: `kind` 'opens' (its content is on its way) | 'none' (it cannot be had here; `why`: the opener's own word; `no`: the person said no to it) with a press that asks for it once more (`again`) */
export function sayInFrame(win, kind, { session = false, why = '', no = false, again = null } = {}) {
  const box = win && win.content;
  if (!box) return;
  if (win._frame) win._frame.none = kind === 'none';
  const line = document.createElement('div');
  line.className = 'empty-hint window-frame-says';
  if (line.dataset) line.dataset.frame = kind;
  line.textContent = kind === 'opens' ? (session ? t('Opening session…') : t('Loading…'))
    : no ? t('This file was not opened.') : t('What this window showed could not be loaded here.') + (why ? ' ' + why : '');
  box.textContent = '';
  box.appendChild(line);
  if (kind !== 'none' || !again) return;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'agent-btn window-frame-again'; btn.textContent = no ? t('Open') : t('Try again');
  btn.onclick = () => again();
  box.appendChild(btn);
}

/** `fn` WITH THE CONTENT OF A WINDOW THAT STANDS BEHIND ANOTHER TAB LAID OUT, as large as the pane on show in its frame, for that run alone: no picture is drawn between. What measures itself as it is made (a
 *  terminal: its cells, its columns, what its program is told) measures the size it will have when its tab is pressed; hidden it has none, its history was written into 80 columns and its program heard no size.
 *  A window that is laid out, or whose frame is not either, runs as it is */
export function asOnShow(win, fn) {
  const c = win?.content, pane = c?.classList?.contains('tab-hidden') ? [...(c.parentElement?.children || [])].find((x) => x !== c && x.classList.contains('window-content') && x.offsetWidth > 0 && x.offsetHeight > 0) : null;
  if (!pane) return fn();
  const was = c.style.cssText, box = { display: 'flex', position: 'absolute', visibility: 'hidden', left: '0', top: '0', 'box-sizing': 'border-box', width: pane.offsetWidth + 'px', height: pane.offsetHeight + 'px' };
  for (const [k, v] of Object.entries(box)) c.style.setProperty(k, v, 'important');
  try { return fn(); } finally { c.style.cssText = was; }
}

/** A STANDING FRAME TAKES ITS CONTENT: window.js createWindow, asked for the id of a frame. What the opener says of the window (its kind,
 *  title, recipe, chips) goes in; its box, height, desktop, state and group are the person's and the record's, and it takes no front.
 *  `byItself` is not asked again: whose window it is was settled at its birth, or by the person who acted in it since */
export function fillFrame(wm, win, { title, type, openSpec, titleMeta } = {}) {
  win._frame = null; win._placeholderOf = null; win.onClose = null; win.onCloseRequest = null; win.closeForGood = null;   // (its row's questions are not its content's)
  win.content.textContent = '';
  if (type) win.type = type;
  if (windowTypeIcon(win.type) !== win._typeIcon) { win._typeIcon = windowTypeIcon(win.type); if (win.iconSpan) win.iconSpan.innerHTML = windowTypeIcon(win.type); }   // (another kind, or a plugin's that came behind its frame)
  if (openSpec) win._openSpec = openSpec;
  if (titleMeta) win.titleMeta = { ...titleMeta };   // (a stopped conversation's tile says none: the frame has its row's)
  if (title != null) wm.setTitle(win.id, title);
  wm._applyTitleMeta?.(win);
  if (win._tabChain) wm._renderTabBar?.(win._tabChain); // a tab's icon and chips are drawn off its window
  track('event', 'window-open:' + win.type);
  wm.syncHiddenViews?.();
  wm._app?.stage?.onWindowFilled?.(win);   // (whose it is was settled at its birth: one of a desktop that is filled while the Stage is on show is not the Stage's)
  wm._notify?.();
  return win;
}
