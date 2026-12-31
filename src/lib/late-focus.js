// THE LATE-FOCUS DOOR (B-c87d, the coordinator's law, 2026-11-20): THE KEYBOARD STAYS WHERE THE PERSON LAST PUT IT.
// A window that finishes opening — re-attaching, restoring, an upload or a lease answered — takes the keys only if the person has
// done nothing ELSEWHERE since that open began: no press, no key of theirs outside the opening window. A late focus that lost that
// race is DROPPED, never queued: the window is drawn, and the person's next press into it gives it the keys.
//
// ONE door for every focus that lands after an await (the session answers, the composer's picture add, the terminal's paste roads,
// the desktop app's take-over, the link door's other-desktop go-to, a replay's focus): each calls `lateFocus(view, { win, since })`
// with the window it opens and the moment its open began (`openClock()` read when the person's act started it — the act that STARTED
// an open lies before that moment, so a person who opens a window and does nothing else gets its keys, as before). A boot restore or
// a replay (nobody on this page started it) passes `since: PAGE_START`: it takes the keys only while the person has not acted on the
// page since it loaded. The decision is PURE (keyboard-yield.js lateFocusTakes); the person's acts are the page's own stamps (utils.js
// lastPersonAct — the two capture listeners: this door adds none for them; bornByItself's, below, answer another question, whose a window is); an open app dialog keeps the keys first (lateFocusVerdict).
//
// THE DEFAULT IS SAFE (r671 + r673): an open whose start nobody HANDED it never takes the keys out of a field the person is in (a
// typing field, an editable region, a terminal's input, an embedded frame — outside the opening window), whatever the clock says. A
// start is ONE fact, { at, by }: by 'act' — the open is made inside the act a person is doing right now (the page's current event, a
// person's input kind, trusted: its own instant is the start), by 'road' — a road read the start at the person's press and carried
// it across its wait, or by null — nobody handed one (read where the open is made, or a bare number: the safe default). A handed start
// keeps the clock rule exactly: a press or a key elsewhere after it drops the late focus. THE RESIDUE, in plain words: a road that
// waits on something a person's LATER press settles (a confirm) continues inside that press and takes it as its start — right for a
// confirm (so «Resume anyway» comes out right), wrong only for a road whose wait an unrelated press settles; none is known. Where
// the page's current event is not to be had (a browser that does not expose window.event), the open falls to the safe default.
// Gate: scripts/test-late-focus.mjs (the verdict's table, the census of every focus after an await, a red control per site kind) and
// the heavy test-late-focus-chrome (a window opened, another window clicked while it opens, typed: where the text went).
import { lateFocusVerdict, lateFocusTakes, actOpenStart, fieldHoldsKeys } from './keyboard-yield.js';
import { DIALOG_ROOTS } from './form-yield.js';
import { lastPersonAct, pageClock } from './utils.js';
import { refusedByName } from '../device-acts.js'; // row B-0577: a machine's «no» to a look nobody pressed, by its name

/** the start of everything this page did: a replay's or a boot restore's `since` */
export const PAGE_START = 0;
/** the moment an open begins, on the page's clock (read it where the person's act starts the open, BEFORE any await) */
export const openClock = () => pageClock();
/** B-c87d (r364 MUST 1): «NOBODY ON THIS PAGE STARTED IT» is a FACT of the page, never read off an id an open reuses (a pressed resume
 *  carries its row's id; a preset the person loads carries `machine`): the layout's boot restore while it runs (`_bootRestoring` — the
 *  splash covers the page; never `_booting`, whose 5 s autosave tail follows the splash, when the person's own presses open windows), a record from another
 *  device being applied (`_applying`), or an open nobody pressed (`quiet` — an unattended resume, a page following it, an agent's
 *  open). Such an open starts at PAGE_START; every other one starts NOW, so the person's act that started it counts as inside it. */
export const unattendedOpen = (app, quiet = false) => !!quiet || !!app?.layoutManager?._bootRestoring || !!app?.layoutManager?._applying;

/** WHO ASKS (row B-0577; round 752's law: THE WORD IS THE WINDOW'S, NOT THE ASK'S). A window NOBODY OPENED — a layout, a desktop or the
 *  Stage laid it again (`app._byRecord`, session-lifecycle replayOpenSpec) with no press doing it, or an unattended open — asks the hub
 *  BY ITSELF, so what it makes a machine do is the hub's own act there and that machine's list judges it. Every other window is its
 *  person's, in ALL it asks: its clock, a socket that came back, a show. window.js createWindow notes it for every window, once; an
 *  asker reads asksByItself. A window nobody opened BECOMES the person's (becomesPersons, the one place) at the first act in it (a
 *  press, a key, the wheel, an assistive tool's click: pressedIn) and at a press that SHOWS it: its tab, its desktop, its place in the task bar,
 *  its row (window.js: a hidden window shown inside a press, a reveal the person named) */
export function bornByItself(app, win, quiet = false) {
  if (!win || !(unattendedOpen(app, quiet) || ((app?._byRecord === true || app?._byAgent === true) && !pressedNow(app)))) return false;
  win._byItself = true;
  const heard = win._byItselfHeard = new AbortController();
  const own = (e) => { if (e.isTrusted !== false && pressedIn(win, e.target)) becomesPersons(win, e); };
  const at = { capture: true, passive: true, signal: heard.signal }, page = win.element?.ownerDocument;
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'click']) page?.addEventListener?.(ev, own, at);   // heard at the page: in a tab group the window stands in another one's frame, and a tab keeps its press to itself
  win._listenerCtl?.signal?.addEventListener?.('abort', () => heard.abort(), { once: true });   // closed with nobody's act in it: nothing listens on
  return true;
}
/** AN AGENT's ACT OPENS A WINDOW (主开发 r18848), quiet or not: Settings lets such windows come to the front, a phone shows them at once, and still nobody opened them. → what `open` gives */
export function byAgent(app, open, ...given) { const was = app._byAgent; app._byAgent = true; try { return open(...given); } finally { app._byAgent = was; } }
/** is `target` IN the window as a person sees it: its own content, or the frame it stands in now. A tab group's frame is its first member's element, whichever tab is
 *  on show: a tab there is the window's it names, the rest of the frame the tab's on show, never a member's that stands behind it */
const pressedIn = (win, target) => {
  if (win.content?.contains?.(target)) return true;
  const frame = win.content?.closest?.('.window') || win.element, group = win._tabChain;
  if (!frame?.contains?.(target)) return false;
  if (!group) return true;
  const tab = target.closest?.('.tab-item');
  if (tab) return tab.dataset?.winId === String(win.id);
  return !target.closest?.('.window-content') && group.tabs?.[group.active] === win.id;
};
/** IS A PERSON PRESSING NOW? The page's current event is a person's own act; or a road runs what a press asked for after its wait
 *  (carryPress); or a restore a press asked for lays its windows, past its reads (`app._replayPressed`, layout.js) */
export const pressedNow = (app = null) => carried > 0 || !!actOpenStart(currentEvent(), pageClock()) || app?._replayPressed === true;
let carried = 0;
/** A PRESS CARRIED ACROSS A WAIT: read at the press → run(fn), which runs `fn` (its synchronous part) inside that press; read with
 *  nobody pressing (`run.pressed` false), `fn` runs as it would have */
export function carryPress(app = null) {
  const pressed = pressedNow(app);
  const run = (fn) => { if (!pressed) return fn(); carried++; try { return fn(); } finally { carried--; } };
  run.pressed = pressed;
  return run;
}
/** THE ONE PLACE A WINDOW BECOMES ITS PERSON'S: the word goes at once, and what it asked by itself and a machine did not let VibeSpace look at
 *  (owesAsk) is asked again, once each, as the person, when the act is OVER (`act`: the event) — a press on the ✕ that closes the window at
 *  once has closed it, and one that asks for itself, or picks something else, has done so */
export function becomesPersons(win, act = currentEvent()) {
  if (!win || win._byItself !== true) return false;
  win._byItself = false;
  win._byItselfHeard?.abort(); win._byItselfHeard = null;
  const owed = win._asksOwed ? [...win._asksOwed.values()] : [], out = win._asksOut;
  win._asksOwed = win._asksOut = null;
  if (owed.length || out) whenOver(act, () => { if (!win._listenerCtl?.signal?.aborted) out?.abort(); for (const again of owed) askAgain(win, again); });
  return true;
}
/** …and what it is asking by itself AT THAT MOMENT is cut short, for a machine that asks its person first may wait a minute with its answer: the
 *  `signal` such an ask goes out with. Cut, it has no answer, and owesAsk puts it again at once, as the person. (A socket's frame has no such end.) */
export const untilActed = (win) => (win?._byItself === true ? (win._asksOut || (win._asksOut = new AbortController())).signal : undefined);
/** the act is over with its click, all that heard it included; a press that ends in none (a drag, a scroll by touch) after a second */
const PRESS_OVER_MS = 1000;
function whenOver(act, run) {
  if (!/^(?:pointerdown|mousedown|touchstart)$/.test(String(act?.type || '')) || typeof window === 'undefined' || typeof window.addEventListener !== 'function') { setTimeout(run, 0); return; }
  const heard = new AbortController();
  const over = () => { heard.abort(); clearTimeout(late); setTimeout(run, 0); };
  const late = setTimeout(over, PRESS_OVER_MS);
  window.addEventListener('click', over, { capture: true, signal: heard.signal });
}
/** …of a window that is still there */
const askAgain = (win, again) => { if (win._listenerCtl?.signal?.aborted) return; try { const r = again(); r?.catch?.(() => {}); } catch (e) { console.warn('[late-focus] an ask put again as the person failed:', e); } };
/** …at a press alone: for a caller that sees a window come on screen, whoever brought it */
export const shownByPress = (app, win) => (pressedNow(app) ? becomesPersons(win) : false);
/** A LOOK REFUSED BY ITSELF IS «NOT LOOKED AT», AND NO ANSWER: `answer` = what came back to an ask that went `byItself`. → true when that
 *  machine's list said no to it, by name: the asker draws its true words (reader-words.js notLookedWords) and keeps what it shows; `again` is asked
 *  as the person when the window becomes theirs (`what`: one owed ask of a kind, the newest) — at once where it became so meanwhile, and
 *  then an ask that brought no answer (cut short by that act: untilActed) is one too: nothing to say, the person's is on its way */
export function owesAsk(win, { byItself = false, answer = null, what = 'look', again = null } = {}) {
  const cut = win?._byItself === false && (answer == null || answer.name === 'AbortError');
  if (byItself !== true || !(cut || refusedByName(answer))) return false;
  owe(win, what, again);
  return true;
}
/** …the same for an ask that went by itself and whose answer says so otherwise (a history's cause), or cannot be read by its asker (one shared
 *  by several windows). Never for a person's own ask: put again at once, it would be put for ever */
export function owe(win, what, again) {
  if (!win || typeof again !== 'function') return;
  if (win._byItself === true) (win._asksOwed || (win._asksOwed = new Map())).set(what, again);
  else setTimeout(() => askAgain(win, again), 0);   // past the asker's own end: one that reads in a loop is done with this read
}
/** does this window ask by itself now? With no window: does the page (a record or the boot is being laid)? */
export const asksByItself = (win, app = null) => (win ? win._byItself === true : !!app && unattendedOpen(app));
/** …and the word of a SOCKET frame (utils.js askInit writes an HTTP request's): what a frame spreads — nothing where a person asked */
export const itselfWord = (itself) => (itself === true ? { byItself: true } : {});

/** the page's current event — the one the browser dispatches right now (window.event: none across an await or a timer; none at all in
 *  a browser that does not expose it — such an open falls to the safe default) */
const currentEvent = () => { try { return typeof window !== 'undefined' ? window.event : undefined; } catch { return undefined; } };
/** a start as the ONE fact { at, by } (by 'act' | 'road' | null); a bare number is a start nobody vouches for (by null) */
export const asStart = (s) => (s && typeof s === 'object' && Number.isFinite(s.at) ? { at: s.at, by: s.by === 'act' || s.by === 'road' ? s.by : null } : Number.isFinite(s) ? { at: s, by: null } : null);
/** B-c87d r673: a start read NOW — the person's act being dispatched (its instant, by 'act'), else the clock with nobody's hand on it */
export function startNow() { return actOpenStart(currentEvent(), pageClock()) || { at: openClock(), by: null }; }
/** B-c87d r673 — THE START A MAKER (the create, the attach) OPENS AT: nobody on this page started it ⇒ the page's start, unhanded;
 *  made inside a person's act now ⇒ that act's instant (a confirm's press continues its road — the residue above); else the start a
 *  road handed (`given`, carried from the person's press: by 'road'), else a desktop switch's replay span's; else the clock, unhanded */
export function openStart(app, { quiet = false, given = null } = {}) {
  if (unattendedOpen(app, quiet)) return { at: PAGE_START, by: null };
  const act = actOpenStart(currentEvent(), pageClock());
  if (act) return act;
  const g = asStart(given) || asStart(app?._replayStart);
  if (g) return { at: g.at, by: g.by ? 'road' : null };
  return { at: openClock(), by: null };
}
/** HOW LONG A PERSON HAS WAITED since the press that opened this window (row B-512b) → ms, or null: nobody pressed for it (what the page restored by itself) */
export const waitedSince = (start) => { const s = asStart(start); return s && s.by ? openClock() - s.at : null; };

/** is `target` inside the opening window `win` itself — its own content or its frame's chrome, never another tab's content in the
 *  same frame (a tab group's host element holds every member's content) */
export function insideWindow(win, target) {
  if (!win || !target || typeof target !== 'object') return false;
  // its OWN taskbar item is inside it (raising the window while it opens is no act elsewhere — r364); a group's item names its tabs
  const item = typeof target.closest === 'function' ? target.closest('[data-win-id]') : null;
  if (item && item._win === win) return true;   // r1793: the phone list's row names its window by INSTANCE (a row its tap took off the page, its stamp from before a re-key)
  if (item && win.id != null && item.dataset && (item.dataset.winId === String(win.id) || String(item.dataset.groupTabs || '').split(',').includes(String(win.id)))) return true;
  const el = win.element || null, content = win.content || null;
  if (content && typeof content.contains === 'function' && content.contains(target)) return true;
  if (!el || typeof el.contains !== 'function' || !el.contains(target)) return false;
  const other = typeof el.querySelectorAll === 'function' ? [...el.querySelectorAll('.window-content')].some((c) => c !== content && c.contains(target)) : false;
  return !other;
}

/** did the act `a` ({ target, part } — lastPersonAct) land inside `win`? Where it landed, or — when the open REMOVED it before the door
 *  was asked (the window's own «Connecting…» body the person clicked, r558) — the window part it landed in: that window's content, or
 *  its frame */
export function actInside(win, a) {
  if (!win || !a) return false;
  if (insideWindow(win, a.target)) return true;
  return !!a.part && (a.part === win.content || (!!win.element && a.part === win.element));   // another tab's content is another part
}

/** the door's question alone — may a late focus of `win` (opened at `since`) take the keys now? — for a view that asks before it
 *  focuses itself (xpra-view's `mayFocus` on connect): the same verdict, the same stamps, the same dialog rule */
/** a field a person TYPES into (its keys are theirs): a text box, a text area, an editable region (a terminal's input is a text area),
 *  or an embedded frame */
export function isTypingField(el) {
  if (!el || typeof el !== 'object') return false;
  const tag = String(el.tagName || '').toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'IFRAME' || el.isContentEditable === true) return true;
  return tag === 'INPUT' && !/^(button|checkbox|radio|range|file|submit|reset|image|color|hidden)$/i.test(String(el.type || 'text'));
}

/** is `el` VISIBLE now (r945: a window of another virtual desktop is hidden by visibility, its box kept): the browser's own
 *  checkVisibility (display, visibility, content-visibility), else the computed visibility; true where neither is to be had */
const seenNow = (el) => {
  try {
    if (typeof el.checkVisibility === 'function') return el.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
    if (typeof getComputedStyle === 'function') return getComputedStyle(el).visibility !== 'hidden';
  } catch { }
  return true;
};

/** THE WINDOW A PERSON IS TYPING IN (主开发 r19159, r19332): the caret stands in a field of it that is on show, and what the person did last on this page, a minute ago at most, was done in it → { win, field }, or null.
 *  THE PERSON'S OWN HAND: where another window is in front, that act must be later than the moment it came there (`_frontAt`, window.js focusWindow). One that an Enter in this very field opened stays in front till the next key.
 *  An embedded page keeps its keys to itself, and nothing the person does in it is stamped here: there the caret tells, while this browser window has the keys at all and no other window is in front.
 *  Where the caret stands in no field, no layout is asked.
 *  WHO SITS IN ANOTHER'S WINDOW (a chat in its team's: ./tab-group.js _seatOf) is the one typed in, not the window around it: named by that one, the page showed that one's own tab behind every record, and the chat
 *  was gone from under the person's hand. A press on the list beside it is an act in the same window */
const TYPING_MS = 60e3;
export function typedWindow(wm) {
  const field = document.activeElement; if (!isTypingField(field) || !fieldHoldsKeys({ typing: true, connected: field.isConnected !== false, drawn: typeof field.getClientRects === 'function' ? field.getClientRects().length > 0 : true, visible: seenNow(field) })) return null;
  const around = [...wm.windows.values()].filter((w) => insideWindow(w, field)), win = around.find((w) => !around.some((x) => x !== w && w.content?.contains?.(x.content))); if (!win) return null;
  const frameOf = (w) => (w._tabChain && wm.windows.get(w._tabChain.tabs[0])) || w, front = wm.windows.get(wm.activeWindowId), other = !!front && frameOf(front) !== frameOf(win), a = lastPersonAct(), acted = () => actInside(win, a) || (!!frameOf(win)._seat && actInside(frameOf(win), a));
  const here = String(field.tagName).toUpperCase() === 'IFRAME' ? !other && (typeof document.hasFocus !== 'function' || document.hasFocus()) : (!!a && pageClock() - a.at <= TYPING_MS && acted() && (!other || a.at > (wm._frontAt || 0)));
  return here ? { win, field } : null;
}
/** …and the caret is back in that field, where what the page laid took it away and nothing else has it since */
export function caretBack(field) { const at = document.activeElement; if (field.isConnected !== false && (!at || at === document.body)) field.focus({ preventScroll: true }); }

/** A HEIGHT THAT IS ONLY LENT (主开发 r19159 / r19284). What comes from elsewhere is put behind the window a person types in, on this page alone. Its own height is what every save says of it, or the last save would be
 *  the stack of the other page and of the next reload; the person's own act on it (the front, a drag: window.js gives it a new height) ends the loan by itself; a window that is hidden (its desktop left, the Stage, moved
 *  to another desktop: window.js setWindowHidden) stands at its own again when it is shown */
export const ownHeight = (el) => { const z = parseInt(el.style.zIndex) || 0; return el._lent && el._lent.as === z ? el._lent.z : z; };
export const lendHeight = (el, as) => { el._lent = { z: ownHeight(el), as }; el.style.zIndex = as; };
export const heightBack = (el) => { if (el && el._lent) { el.style.zIndex = ownHeight(el); el._lent = null; } };

export function mayTakeKeys({ win = null, since = PAGE_START } = {}) {
  try { if (lateFocusVerdict(document.querySelectorAll(DIALOG_ROOTS), document.activeElement, win && win.content) !== 'take') return false; } catch { return false; }
  if (win?._front && !win._front()) return false;   // row B-b8f0: a window that a record laid (a visit of a desktop, the page's start, another device) and that stands behind another one takes no keys as its content comes
  // a press INTO an embedded page (the browser window, a plugin's panel, a viewer) is never stamped by the page's listeners: the keys
  // stand in that frame — if it lies outside the opening window, the late focus drops (r364)
  const ae = document.activeElement;
  if (ae && String(ae.tagName || '').toUpperCase() === 'IFRAME' && !insideWindow(win, ae)) return false;
  const s = asStart(since) || { at: PAGE_START, by: null }, a = lastPersonAct();
  // the field the person is in, outside the opening window — only one still in the page and drawn (r871: a hidden or gone field is no field)
  const field = !!ae && fieldHoldsKeys({ typing: isTypingField(ae), connected: ae.isConnected !== false, drawn: typeof ae.getClientRects === 'function' ? ae.getClientRects().length > 0 : true, visible: seenNow(ae), inside: insideWindow(win, ae) });
  return lateFocusTakes({ since: s.at, handed: !!s.by, field, act: a ? { at: a.at, inside: actInside(win, a) } : null }) === 'take';
}

/** THE DOOR. `view` = what takes the keys (a ChatView, a TerminalSession, a box — anything with focus()); `win` = the opening window
 *  (a winInfo, or { content: <element> } for a part of one: a form that focuses its own part hands its dialog root); `since` = when its open began — the ONE fact { at, by } a maker passes
 *  (openStart / startNow), or a bare number nobody vouches for (the safe default). → true when it took the keys. */
export function lateFocus(view, { win = null, since = PAGE_START } = {}) {
  if (!view || typeof view.focus !== 'function' || !mayTakeKeys({ win, since })) return false;
  view.focus();
  return true;
}
