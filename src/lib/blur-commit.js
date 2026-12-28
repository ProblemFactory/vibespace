import { enterSubmits } from './chat-enter-keys.js';
import { personInput, personPut } from './person-input.js';   // B-b589: a browser's fill never becomes a person's act

/**
 * BLUR COMMITS (lane task-group-context, POC v2.1 §2 — "a value that resolves takes effect, one that doesn't keeps its text
 * and says why; never drop silently"): a box saves when it is LEFT, the same as Enter, and the save waits for the press
 * that left it to be RELEASED — a re-render the save causes never eats the click on the next control. The press witness is
 * the document's own pointer state (capture, passive): no element follows the pointer, nothing is dragged.
 */
let pointerDown = false;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => { pointerDown = true; }, { capture: true, passive: true });
  document.addEventListener('pointerup', () => { pointerDown = false; }, { capture: true, passive: true });
  document.addEventListener('pointercancel', () => { pointerDown = false; }, { capture: true, passive: true });
}

/** run `fn` now, or — a press is down — right after its release (the click it causes lands first) */
export function afterPointerUp(fn) {
  if (!pointerDown) { fn(); return; }
  document.addEventListener('pointerup', () => setTimeout(fn, 0), { once: true, capture: true });
}

const inUse = (input) => typeof document !== 'undefined' && document.activeElement === input;
/**
 * `fn` for a box that was LEFT, asked in its `blur` (主开发 r18867 / r18875). A browser says «blur» also where nobody left the box: its page went to the back
 * (another program, another tab of the browser: the box is still the one in use) and the page took it out while it was in use (a draw, a window closed on
 * another device) or out of sight (a window hidden while it is dragged over another one's tabs). So: not while it is the one in use, at the event and again
 * when the press is released; drawn at the event (a person's press on another tab of the frame lets the caret go BEFORE its pane is hidden: ./tab-group.js
 * switchTab); and behind the script that runs now, only if it is still in the page. (Not asked at the release: a person's own press on a tab of the window takes
 * the box out by then, and that is a leaving.)
 */
const drawn = (input) => !(input.getClientRects && !input.getClientRects().length);
export function left(input, fn) {
  if (inUse(input) || !drawn(input)) return;
  queueMicrotask(() => { if (input.isConnected !== false) afterPointerUp(() => { if (!inUse(input)) fn(); }); });
}

/** a free-text box: Enter commits (`commit('enter')`), leaving it commits (`commit('blur')`, after the release); an empty
 *  box does nothing. B-b589: leaving it commits ONLY what a person put there (src/lib/person-input.js — a browser's fill stays in the
 *  box, uncommitted), and the box wears the «not a sign-in» marks */
export function blurCommits(input, commit) {
  personInput(input);
  input.addEventListener('keydown', (e) => { if (enterSubmits(e)) { e.preventDefault(); commit('enter'); } });
  input.addEventListener('blur', () => { if (input.value.trim() && personPut(input)) left(input, () => commit('blur')); });
}
