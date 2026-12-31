/**
 * A BROWSER's FILL NEVER BECOMES A PERSON's ACT (row B-b589, 主开发 r6115 — the owner's own find: a backlog row «Vault Password»
 * that nobody typed; a browser's saved sign-in fill put it in the backlog's add box, and the box commits when focus leaves it).
 *
 * ONE helper for the chrome's text boxes that are NO sign-in:
 *   · `NOT_SIGN_IN_ATTRS` — THE «not a sign-in» marks (no autocomplete, no autocorrect, and the password managers' own ignore marks):
 *     the one list the vault's paste box (src/lib/vault-paste-box.js secretInput) and the code field (src/lib/vault-otp-field.js) use;
 *   · `personInput(box)` — puts those marks on the box and tells WHAT A PERSON PUT THERE from what a fill put there. A change of the
 *     box's value is the person's when an act of theirs in that box came before it in the same turn of the page: typed, pasted,
 *     dropped or composed (a `beforeinput`, `paste`, `drop` or `compositionend` the BROWSER made — `isTrusted`; a script's own event
 *     is no act), the person's own words by the chrome's voice road (`personAct`), and on a number box its step keys, wheel and a
 *     pointer held on its spinner (those make no `beforeinput`). A browser's fill sets the value and fires `input` / `change` with
 *     none of these: that value is the FILL's — it stays in the box, and the box's commit-without-a-key refuses it until the person
 *     acts in the box again;
 *   · `personPut(box)` — true unless the box's value now is the one a fill left (a box never handed to `personInput` answers true:
 *     nothing is judged where nothing was asked). The chrome's own writes (`box.value = …`: a pick pressed, a restored draft, a
 *     door's text) fire no `input`: they change the value and so are no fill's;
 *   · `fillHeld(box)` / `holdFill(box)` — a draft the chrome carries over a re-render carries whether its text was a fill's: read at
 *     the capture, put back on the new box after its text.
 * A box that COMMITS WITHOUT A KEY PRESS (on blur, on change) commits only when `personPut` — src/lib/blur-commit.js blurCommits asks
 * it for every box it wires; a commit by Enter is a key press, a person's act, and stays as it is.
 */
export const NOT_SIGN_IN_ATTRS = Object.freeze([['autocomplete', 'off'], ['autocapitalize', 'off'], ['autocorrect', 'off'], ['data-lpignore', 'true'], ['data-1p-ignore', 'true'], ['data-bwignore', 'true'], ['data-form-type', 'other']]);
/** THE PROSE BOXES' marks (主开发 r6188, a must: the owner writes backlog items and notes on a phone — a prose box that loses the
 *  keyboard's capitals and its correction is a harm met at the first word): the fill's law, the autocomplete word and the four
 *  ignore marks of the sign-in stores — NOT the two words that switch off capitals and correction. The secret and name boxes keep
 *  NOT_SIGN_IN_ATTRS whole (a name, a path, a token, a number is never «corrected»). */
export const PROSE = 'prose';
export const PROSE_ATTRS = Object.freeze(NOT_SIGN_IN_ATTRS.filter(([k]) => k !== 'autocapitalize' && k !== 'autocorrect'));

/** The «not a sign-in» marks on `el` (a text box of the chrome that is no sign-in): the whole list, or `PROSE`'s. → el */
export function notSignIn(el, kind) { for (const [k, v] of (kind === PROSE ? PROSE_ATTRS : NOT_SIGN_IN_ATTRS)) el.setAttribute(k, v); return el; }

const ACTS = ['beforeinput', 'paste', 'drop', 'compositionend'];
const STEP_ACTS = ['keydown', 'wheel'];   // a number box's steps (ArrowUp/Down, the wheel) make no beforeinput
const SPOKEN = Symbol.for('vibespace.voice.spoken');   // src/lib/voice-input.js marks the person's spoken words' own input event
const BOX = new WeakMap();   // box → { acted, held, fill: the value a fill left (or null) }

/** The box tells a person's value from a fill's, and wears the «not a sign-in» marks (`kind` PROSE: the prose list). Idempotent:
 *  the FIRST call names the list (a prose box is wired with PROSE before any helper that wires it plainly). → box */
export function personInput(box, kind) {
  if (!box || BOX.has(box)) return box;
  notSignIn(box, kind);
  const st = { acted: false, held: false, fill: null, turn: 0 };
  BOX.set(box, st);
  const act = (e) => {
    if (e && e.isTrusted === false) return;   // a script's own event is no act of the person
    st.acted = true;
    const turn = ++st.turn;
    setTimeout(() => { if (st.turn === turn) st.acted = false; }, 0);   // the act lasts to the end of its own turn of the page (no clock: a task boundary)
  };
  st.act = act;
  for (const ev of ACTS) box.addEventListener(ev, act, { capture: true });
  if (box.type === 'number') {
    for (const ev of STEP_ACTS) box.addEventListener(ev, act, { capture: true, passive: true });   // (it forbids nothing: the wheel over the box waits for nobody)
    // a press HELD on the box (its spinner repeats its step while held): its steps are the person's until the release — a press
    // witness on the document (capture, once), nothing follows the pointer (test-window-drag's census row)
    box.addEventListener('pointerdown', (e) => {
      if (e && e.isTrusted === false) return;
      st.held = true;
      const stop = typeof AbortController === 'function' ? new AbortController() : null;
      const end = () => { st.held = false; if (stop) stop.abort(); };   // the hold's listeners go with it
      const opt = { capture: true, once: true, ...(stop ? { signal: stop.signal } : {}) };
      if (typeof document === 'undefined') { box.addEventListener('pointerup', end, opt); return; }
      document.addEventListener('pointerup', end, opt);
      document.addEventListener('pointercancel', end, opt);
      // r6191 (b): a release OUTSIDE the page never reaches the document — the window losing the focus ends the hold too
      if (typeof window !== 'undefined') window.addEventListener('blur', end, opt);
    }, { capture: true });
  }
  box.addEventListener('input', (e) => {
    st.fill = st.acted || st.held || (e && e[SPOKEN]) ? null : box.value;
  }, { capture: true });
  return box;
}

/** The chrome is about to put the PERSON's own words in the box (the voice road: execCommand makes no beforeinput). */
export function personAct(box) { const st = box && BOX.get(box); if (st) st.act(null); }

/** Is the box's value now one a person may commit — not the one a fill left? (a box never handed to personInput: true) */
export function personPut(box) { const st = box && BOX.get(box); return !st || st.fill === null || st.fill !== box.value; }

/** A TICK THAT DID NOT HOLD GOES BACK (row B-5418). `done`: what the tick's own act answered: false, the person thought better of it; null, it was not done, and that was said; anything else leaves the tick as it is */
export function tickBack(box, done) { const on = box.checked; return Promise.resolve(done).then((r) => { if (r === false || r === null) box.checked = !on; }); }

/** Was the box's text left by a fill (a draft's capture reads it)? */
export function fillHeld(box) { return !personPut(box); }

/** The box's text (a draft the chrome just put back) is a fill's, as it was when captured. */
export function holdFill(box) { if (!box) return; personInput(box); BOX.get(box).fill = box.value; }   // (it wires the box first: a draft is put back before its field is made)

/** A box that commits ON CHANGE: `box.onchange = personChange(box, (e) => …)` — the commit runs only when `personPut(box)` (a fill's
 *  value stays in the box, uncommitted; the person's next act in it makes its next change theirs). → the handler */
export function personChange(box, fn, kind) { personInput(box, kind); return function onPersonChange(e) { if (!personPut(box)) return undefined; return fn.call(this, e); }; }

/* ── WHAT A PERSON TYPED STANDS while the page draws again (rows of r18451 and B-b4ff) ── */
const GIVEN = new WeakMap();   // box → the words the page last gave it (never what a person typed)
/** The box takes `value` only while it still says what it was last given; from then on `value` is what it was given. */
export function follow(box, value) { const v = String(value ?? ''); if (box.value === given(box) && box.value !== v) box.value = v; GIVEN.set(box, v); }
/** What the box was last given ('' = nothing yet): a box that says something else is the person's. */
export const given = (box) => GIVEN.get(box) ?? '';
/** What the hub took from the box, or what stood in it at a press: these words are as given ones now. */
export function settle(box, words = box.value) { GIVEN.set(box, String(words ?? '')); }
/** `draw` writes the inside of `root` anew: the one box `sel` in it hands on what a person has there, its words, the keys and the caret. `same` false: it asks for something else now, and is empty. → the box that stands now */
export function redrawn(root, sel, draw, same = true) {
  const was = same ? root.querySelector(sel) : null, keys = !!was && document.activeElement === was, at = keys ? [was.selectionStart, was.selectionEnd] : null;
  draw(); const box = root.querySelector(sel); if (!was || !box || box === was) return box;
  box.value = was.value; if (keys) { box.focus({ preventScroll: true }); box.setSelectionRange(...at); }
  return box;
}
/** Lay `want` in `list`, in this order: what is not in it goes, and a row that keeps its place is never taken out and in again (its box would lose the caret). */
export function layRows(list, want) {
  for (const n of [...list.childNodes]) if (!want.includes(n)) n.remove();
  let at = list.firstChild;
  for (const n of want) if (n === at) at = at.nextSibling; else list.insertBefore(n, at);
}
