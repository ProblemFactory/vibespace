// THE SCREEN VIEW OF AN INTERACTIVE CONVERSATION (row B-1c52: the third mode, Chat (interactive)): the program's own screen, drawn from
// the rows its wrapper sends (src/interactive-words.js: a whole screen, then what changed), and the keys that go back.
//   · A ROW IS TEXT: it is set by textContent, never as markup, whatever an agent wrote into it.
//   · THE SIZE IS THE PROGRAM'S, 240 by 400, never this window's: a long row wraps here, and rows that stand empty below each other are
//     folded, so a phone and a desk show the same letters.
//   · A KEY GOES NOW, ON THE SCREEN THE PERSON SEES, OR NOT AT ALL: with no connection, or while the screen is being fetched, nothing is
//     pressed and nothing is kept for later; each key says which screen was drawn, and the wrapper refuses one whose screen is long gone.
//     What did not go in is said, letter for letter: a refused key is never lost in silence. And what is typed on in one go behind it does not go
//     in either: of «12» and Enter never the «2» alone. After a pause of a second the next key goes in.
//   · Nothing here knows a program: which key answers what is read off the screen by whoever looks at it.
// The window that shows it calls show(true / false); while it is hidden the hub sends it nothing.
import { applyChange, KEYS_MAX, WIDTHS } from '../interactive-words.js';
import { revealHidden } from '../hidden-chars.js';
import { EnterGuard, imeOwnsKey } from './chat-enter-keys.js';
import { t } from './i18n.js';
import { keyboardOwned } from './keyboard-owner.js';
import { platformOf } from './modifier-map.js';

// ── PURE ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** where in a row the cell `x` stands → [the letters before it, the sign on it, the letters behind]. Right of the last letter: blanks */
export function splitAt(row, x) {
  const signs = []; let state = 0, len = 0;
  for (const ch of row) { const p = WIDTHS.charProperties(ch.codePointAt(0), state), cells = (p >> 1) & 3, last = signs[signs.length - 1]; state = p; len += ch.length; if (p & 1 && last) { last.cells = cells; last.to = len; } else signs.push({ from: len - ch.length, to: len, cells }); }
  let col = 0; for (const s of signs) { if (x < col + s.cells) return [row.slice(0, s.from), row.slice(s.from, s.to), row.slice(s.to)]; col += s.cells; }
  return [row + ' '.repeat(Math.max(0, x - col)), ' ', ''];
}
const EMPTY_SHOWN = 2;   // of the rows that stand empty below each other so many are drawn: a «/» in the program's box brings two hundred
/** which rows are not drawn → a list of yes and no; the cursor's row is always drawn */
export function foldedRows(rows, cursorY) { let run = 0; return rows.map((r, y) => { if (r.trim() || y === cursorY) { run = 0; return false; } return ++run > EMPTY_SHOWN; }); }

const NAMED = { Enter: '\r', Escape: '\x1b', Tab: '\t', Backspace: '\x7f', Delete: '\x1b[3~', ArrowUp: '\x1b[A', ArrowDown: '\x1b[B', ArrowRight: '\x1b[C', ArrowLeft: '\x1b[D', Home: '\x1b[H', End: '\x1b[F' };
/** the Latin letter of a key: what it types, or where it types another script's (a Cyrillic or Greek layout), the one on the key */
const latin = (e) => { const k = e.key || ''; if (/^[a-z]$/i.test(k)) return k.toLowerCase(); const c = /^Key([A-Z])$/.exec(e.code || ''); return c && k.length === 1 && k > '\x7f' ? c[1].toLowerCase() : ''; };
/** the bytes of a key, or null where the key is the browser's, the app's, the view's own (PageUp, PageDown), or a letter (letters come as
 *  the text box's input, so that an input method can make them). `mac` = a keyboard whose Option makes signs (a German Option+L is «@», an
 *  Italian Option+Ò too): there a chord is only what the key types without it */
export function bytesOf(e, mac = false) {
  if (!e || typeof e.key !== 'string' || imeOwnsKey(e) || e.metaKey || (e.ctrlKey && e.altKey)) return null;
  const k = e.key;
  if (Object.prototype.hasOwnProperty.call(NAMED, k)) {
    if (k === 'Tab') return e.ctrlKey || e.altKey ? null : e.shiftKey ? '\x1b[Z' : '\t';
    if (k === 'Enter') return e.shiftKey || e.altKey ? '\n' : '\r';   // a line feed is the new line in the box that was measured; what a program makes of Esc and Enter in one write was not
    if (k === 'Backspace') return e.altKey ? '\x1b\x7f' : '\x7f';
    const mod = 1 + (e.shiftKey ? 1 : 0) + (e.altKey ? 2 : 0) + (e.ctrlKey ? 4 : 0), last = /^\x1b\[([A-H])$/.exec(NAMED[k]);
    return mod > 1 && last ? `\x1b[1;${mod}${last[1]}` : NAMED[k];
  }
  if (e.ctrlKey) { const l = e.shiftKey ? '' : latin(e); return l ? String.fromCharCode(l.charCodeAt(0) - 96) : null; }   // Ctrl+\ is the app's
  if (!e.altKey || !/^[\x21-\x7e]$/.test(k) || /^Numpad/.test(e.code || '')) return null; if (!mac) return `\x1b${k}`;   // (Alt and digits of the number pad make one sign on Windows)
  const own = /^(?:Key([A-Z])|Digit(\d))$/.exec(e.code || ''); return own && k.toUpperCase() === (own[1] || own[2]) ? `\x1b${k}` : null;
}
/** a pasted text → its bytes: no sign in it can press a key or end the mark. '' = nothing in it; null = several lines, and the program has not
 *  asked for the mark (each line end would be an Enter; the one behind a single line is left out, a tab stands as blanks) */
export function pasteOf(text, marked = true) {
  const s = String(text).replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, ''); if (!s) return '';
  if (marked) return `\x1b[200~${s}\x1b[201~`; const line = s.replace(/\n$/, ''); return line.includes('\n') ? null : line.replace(/\t/g, '    ');
}
const SIGNS = typeof Intl === 'object' && Intl.Segmenter ? new Intl.Segmenter('und', { granularity: 'grapheme' }) : null;
/** where each sign of a text ends, from 0 on: a face with its skin, a flag, a letter with its marks is one sign */
const endsOf = (s) => { const out = [0]; for (const x of SIGNS ? SIGNS.segment(s) : s) out.push(out[out.length - 1] + (x.segment || x).length); return out; };
/** what the text box held, and what it holds now → [how many signs ⌫ takes back (a program takes a whole one each time), the letters behind them] */
export function changed(had, now) { let n = 0; while (n < had.length && had[n] === now[n]) n++; const ends = endsOf(had); let at = ends.length - 1; while (ends[at] > n) at--; return [ends.length - 1 - at, now.slice(ends[at])]; }
const SAID_MAX = 300, SAID_END = 60;   // of a lost text so many letters are said, and so many of its end: the keys pressed behind it stand there
const FACES = { '\r': 'Enter', '\n': 'Shift+Enter', '\x1b': 'Esc', '\t': 'Tab', '\x1b[Z': 'Shift+Tab', '\x7f': '⌫', '\x1b\x7f': 'Alt+⌫', '\x1b[3~': 'Delete', '\x1b[A': '↑', '\x1b[B': '↓', '\x1b[C': '→', '\x1b[D': '←', '\x1b[H': 'Home', '\x1b[F': 'End' };
/** one key's name; '' = these bytes are letters */
function faceOf(b) {
  if (FACES[b]) return FACES[b]; if (/^[\x01-\x1a]$/.test(b)) return `Ctrl+${String.fromCharCode(b.charCodeAt(0) + 64)}`; if (/^\x1b[\x21-\x7e]$/.test(b)) return `Alt+${b[1].toUpperCase()}`;
  const m = /^\x1b\[1;(\d)([A-H])$/.exec(b), mod = m ? m[1] - 1 : 0; return m ? `${mod & 4 ? 'Ctrl+' : ''}${mod & 2 ? 'Alt+' : ''}${mod & 1 ? 'Shift+' : ''}${FACES[`\x1b[${m[2]}`]}` : '';
}
/** keys as a person reads them, a long text cut in its middle */
export function facesOf(list) {
  const out = []; let letters = false;
  for (const b of list.flatMap((x) => { const m = /^(\x7f*)([\s\S]*)$/.exec(x); return [...m[1], ...(m[2] ? [m[2]] : [])]; })) { const face = faceOf(b), s = face || b.replace(/^\x1b\[200~([\s\S]*)\x1b\[201~$/, '$1').replace(/[\x00-\x1f\x7f]+/g, ' '); if (face || !letters) out.push(s); else out[out.length - 1] += s; letters = !face; }
  const s = [...out.map((x) => (x && !x.trim() ? '␣'.repeat(x.length) : x)).join(' ').trim()]; return s.length > SAID_MAX + SAID_END ? `${s.slice(0, SAID_MAX).join('')} … ${s.slice(-SAID_END).join('')}` : s.join('');
}

// ── the keys under the screen: a phone has no Esc, no arrows, and with an empty text box no Backspace ─────────────────────────────
const HOLD_MS = 350, REPEAT_MS = 140;   // a held arrow goes on, as in a terminal's key row
const PAUSE_MS = 1000;                  // behind a key that did not go in nothing goes in until the person has paused for so long
const ANSWER_MS = 3000, GIVEN_UP_MS = 30000;   // a key nobody has answered: so long until that is said · and until the next one may go in all the same
const AGAIN_MS = 3000;                  // a screen that does not come is asked for again
const SLOW_TAP_MS = 450;                // a tap longer than this may be the app's long press, which takes the click away from it
const LONG_TEXT = 12;                   // a lost text of more letters is typed again by eye: it stands till that is sent
const ROW = () => [['1', '1'], ['2', '2'], ['3', '3'], ['y', 'y'], ['n', 'n'], ['Enter', '\r'], ['Esc', '\x1b'], ['Tab', '\t'], ['⌫', NAMED.Backspace, t('Backspace'), true],
  ['←', NAMED.ArrowLeft, t('Arrow left'), true], ['↑', NAMED.ArrowUp, t('Arrow up'), true], ['↓', NAMED.ArrowDown, t('Arrow down'), true], ['→', NAMED.ArrowRight, t('Arrow right'), true]];
/** why nothing was pressed or shown, by the hub's word for it (src/server/interactive-door.js) */
export const WHY = { playing: () => t('VibeSpace is typing right now. Try again in a moment.'), ended: () => t('The program has ended.'), 'not-a-person': () => t('This page may only look: its connection does not carry your sign-in. Reload the page to press keys here.'),
  'too-long': () => t('That is too long: at most {n} letters go in at once.', { n: KEYS_MAX }), 'no-answer': () => t('It is not known whether this went in. Look at the screen before you press again.'), 'no-screen': () => t('This conversation has no screen to show.'), unread: () => t('This conversation is still being read after a restart. Try again in a moment.'),
  'old-screen': () => t('The screen had changed before your key arrived. Look at it before you press again.'), 'no-wrapper': () => t('VibeSpace is connecting to this program again. Try again in a moment.'),
  moving: () => t('It is being moved to another account — this was not sent to it. Send it again once it runs there.') };
const OFF = () => t('Not connected. The screen may be old, and no key is pressed.'), FETCHING = () => t('The screen is being fetched. Press again when it is there.');
const WAITS = { pause: () => t('Nothing goes in until you stop typing for a second.'), answer: () => t('Nothing else goes in until that is known, for half a minute at most.') };
/** a sign that turns the direction of a line, or is not seen, stands as its number: what is read is what runs. The two that join signs stand unseen only
 *  where scripts and faces need them (behind an Arabic or Indian letter, behind a face), never beside a Latin letter */
const JOINS = /[\u0600-\u109f\u1780-\u18af\ufe0f\p{Extended_Pictographic}\p{Emoji_Modifier}]$/u;
export const hidden = (s) => revealHidden(s.replace(/[\u200c\u200d]/g, (c, i) => (JOINS.test(s.slice(Math.max(0, i - 2), i)) && !/^[\x21-\x7e]/.test(s.slice(i + 1)) ? c : revealHidden(c))), { allowJoiners: true });
const LONE = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph', 'NumLock', 'Fn']);

export class InteractiveScreen {
  /** `ws` = the page's socket (send, onGlobal, onStateChange, connected) */
  constructor({ ws, sessionId }) {
    Object.assign(this, { _ws: ws, _sid: sessionId, _name: 'v' + Math.random().toString(36).slice(2, 12), _screen: null, _fresh: false, _drawn: 0, _els: [], _up: 0, _shown: false, _ended: false, _follow: true, _at: 0, _frame: 0, _had: '', _mac: platformOf((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent) === 'mac' });
    Object.assign(this, { _req: 0, _refused: 0, _out: new Map(), _lost: [], _hint: '', _stateNow: '', _saidAt: 0, _brokeAt: -Infinity, _composing: false, _waits: '', _timers: new Set(), _again: null, _guard: new EnterGuard() });
    this._build();
    const state = (up) => { this._fresh = false; if (this._ended) return; if (up) { this._state(''); this._watch(); } else { this._unknown(); this._state(OFF()); } }; ws.onStateChange(state);
    this._offs = [ws.onGlobal((d) => { if (d.sessionId === sessionId) this._hear(d); }), () => ws.offStateChange(state)];
    if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => { if (this._follow) this._place(); }); ro.observe(this._view); this._offs.push(() => ro.disconnect()); }
  }
  _build() {
    const div = (cls, tag = 'div') => Object.assign(document.createElement(tag), { className: cls });
    this.element = div('ixs'); const view = this._view = div('ixs-view'), rows = this._rows = div('ixs-rows'), box = this._box = div('ixs-box', 'textarea');
    view.setAttribute('role', 'group'); view.setAttribute('aria-label', t('The program’s own screen')); view.tabIndex = -1;
    rows.setAttribute('role', 'log'); rows.setAttribute('aria-relevant', 'additions text');
    for (const [k, v] of [['autocapitalize', 'off'], ['autocomplete', 'off'], ['autocorrect', 'off'], ['spellcheck', 'false'], ['rows', '1'], ['aria-label', t('Type here: it goes to the program, Tab too')]]) box.setAttribute(k, v);
    this._word = div('ixs-word'); this._word.hidden = true; this._word.setAttribute('aria-hidden', 'true');   // (whoever makes the word says it)
    this._note = div('ixs-note'); this._note.setAttribute('role', 'status');
    const keys = this._keys = div('ixs-keys'); keys.setAttribute('role', 'group'); keys.setAttribute('aria-label', t('Keys for the program'));
    for (const [label, bytes, title, again] of ROW()) this._button(label, title, () => this._key(bytes), again);
    this._button(t('Paste'), '', () => { this._wordFirst(); this._fromClipboard(); }, false, true);
    view.append(rows, box); this.element.append(view, this._word, this._note, keys);
    view.addEventListener('scroll', () => { const y = view.scrollTop, up = y < this._at; if (Math.abs(y - this._at) < 1) return; this._at = y; this._follow = Math.abs(y - this._home()) <= (up ? 1 : 8); });   // a person's, or the browser's when there is less to scroll: whoever stands where following would put them follows; however slowly they go up from there, they are let go
    view.addEventListener('click', () => { if (!this._marked()) this._box.focus({ preventScroll: true }); });   // a person's own press: the keys come here, whoever had them (a live view of a browser they drive gives them up: keyboard-yield.js)
    view.addEventListener('keydown', (e) => this._onKey(e));
    view.addEventListener('copy', () => { if (!this._mac) this._later(() => this._unmark(), 0); });   // it is copied, the mark goes: the next Ctrl+C is the program's
    view.addEventListener('paste', (e) => { e.preventDefault(); this._paste(e.clipboardData ? e.clipboardData.getData('text/plain') : ''); });
    box.addEventListener('compositionstart', (e) => { this._guard.compositionstart(); this._compose(true, e.data); });
    box.addEventListener('compositionupdate', (e) => this._compose(true, e.data));
    box.addEventListener('compositionend', () => { this._guard.compositionend(); this._wordFirst(); });
    box.addEventListener('blur', () => this._wordFirst());   // some browsers end a word without saying so
    box.addEventListener('input', (e) => { if (!e.isComposing) { this._compose(false); this._typed(); } });
  }
  /** `again` = held down it goes on · `byClick` = the browser wants a click for it (the clipboard), where the tap was short enough to become one */
  _button(label, title, press, again, byClick) {
    const b = Object.assign(document.createElement('button'), { className: 'ixs-key', type: 'button', textContent: label }); if (title) { b.title = title; b.setAttribute('aria-label', title); }
    let held = false, finger = false, touched = -Infinity, downAt = 0, timer = null; const stop = () => { clearTimeout(timer); this._timers.delete(timer); timer = null; }, on = (ms) => { timer = setTimeout(() => { this._timers.delete(timer); held = true; press(); on(REPEAT_MS); }, ms); this._timers.add(timer); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); stop(); held = false; finger = e.pointerType !== 'mouse'; downAt = performance.now(); if (again && !e.button) on(HOLD_MS); });   // the text box keeps the focus, a phone its keyboard
    b.addEventListener('pointerup', (e) => { if (!finger) return; finger = false; if (byClick && performance.now() - downAt < SLOW_TAP_MS) return; touched = performance.now(); if (!held && b.contains(document.elementFromPoint(e.clientX, e.clientY))) press(); });   // a slow tap is a press too: the app's long press takes the click away from it
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, stop); b.addEventListener('pointercancel', () => { finger = false; });
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
    b.addEventListener('click', () => { if (performance.now() - touched < 700) return; if (!held) press(); held = false; }); this._keys.append(b);
  }
  /** the window shows it, or hides it: hidden, the hub sends nothing */
  show(on) { if (this._shown === !!on) return; this._shown = !!on; this._fresh = false; if (on && !this._ended && !this._open()) this._state(OFF()); this._watch(); }
  focus() { if (!keyboardOwned()) this._box.focus({ preventScroll: true }); }
  dispose() { this.show(false); this._gone = true; for (const off of this._offs) off(); for (const x of this._timers) clearTimeout(x); this._timers.clear(); cancelAnimationFrame(this._frame); this.element.remove(); }
  /** its window knows that it is over, and no frame of this screen may ever say so: one that nobody looked at as it ended is asked for no more */
  over() { if (!this._ended) this._end(); }
  /** the letters that are drawn, row by row */
  text() { return this._screen ? this._screen.rows.join('\n') : ''; }

  /** is the socket open this moment? While it is closing it still calls itself connected, and what it is given then goes out over the next one */
  _open() { const s = this._ws.ws; return this._ws.connected && (!s || s.readyState === 1); }
  _later(f, ms) { const x = setTimeout(() => { this._timers.delete(x); f(); }, ms); this._timers.add(x); return x; }
  _never(x) { clearTimeout(x); this._timers.delete(x); }
  /** look, or look away; a whole screen that does not come is asked for again */
  _watch() {
    this._never(this._again); if (this._shown && !this._ended) this._again = this._later(() => { if (this._fresh || !this._open()) return; if (!this._stateNow) this._state(FETCHING()); this._watch(); }, AGAIN_MS);
    if (this._open() && !this._ended && (this._shown || this._watching)) { this._watching = this._shown; this._ws.send({ type: 'interactive-watch', sessionId: this._sid, view: this._name, on: this._shown }); }
  }
  _hear(d) {
    if (d.type === 'interactive-screen') return this._take(d.frame); if (d.view !== this._name) return undefined;   // another view of the same conversation asked
    if (d.type === 'interactive-watch-result' && !d.ok) { if (d.code === 'ended') return this._end(); return this._state((WHY[d.code] || WHY['no-screen'])()); }   // it may only not stand yet: it is asked again
    if (d.type === 'interactive-keys-result' && this._out.has(d.reqId)) {
      const { bytes, late, said } = this._out.get(d.reqId); this._out.delete(d.reqId); this._never(late); if (said) this._known(d.reqId); if (d.ok) { if (d.reqId > this._saidAt) this._heardWell(bytes); return undefined; }
      this._refused = Math.max(this._refused, d.reqId); return this._miss(d.code === 'behind' ? '' : (WHY[d.code] || (() => t('The program did not take it.')))(), bytes, d.code === 'no-answer', d.reqId, d.code === 'behind');
    }
    return undefined;
  }
  _take(f) {
    if (f.type === 'ended') return this._end();
    if (f.type === 'away') { this._fresh = false; this._unknown(); return this._state(WHY['no-wrapper']()); }
    const next = f.type === 'snapshot' ? { rev: f.rev, rows: f.rows, cursor: f.cursor, paste: !!f.paste } : applyChange(this._screen, f);
    if (!next) { if (this._fresh) { this._fresh = false; this._watch(); } return undefined; }   // a frame is missing: a whole screen, asked for once; the hub sends nothing else till then
    if (f.type === 'snapshot') { this._fresh = true; this._up = this._els.length && this._screen ? this._up : 0; this._state(''); } else this._up += f.up || 0;
    this._screen = next; return this._soon();
  }
  _soon() { this._frame ||= requestAnimationFrame(() => { this._frame = 0; this._draw(); }); }
  _end() { this._ended = true; this._unknown(); this.element.classList.add('is-ended'); this._state(WHY.ended()); this._soon(); }

  _draw() {
    const s = this._screen, els = this._els, view = this._view; if (!s) return;
    let hold = null; if (!this._follow) for (const { el, folded } of els) if (!folded && el.offsetTop + el.offsetHeight > view.scrollTop) { hold = { el, by: el.offsetTop - view.scrollTop }; break; }   // who reads above keeps the row under their eyes
    for (const { el } of els.splice(0, this._up)) el.remove(); this._up = 0;   // what went over the top: the rows below keep their place in a mark
    while (els.length > s.rows.length) els.pop().el.remove();
    const cur = this._ended ? -1 : s.cursor.y, folded = foldedRows(s.rows, cur), n = Math.max(s.rows.length, cur + 1);
    for (let y = 0; y < n; y++) {
      const text = s.rows[y] || ''; let r = els[y]; if (!r) { r = { el: document.createElement('div'), as: null, folded: false }; r.el.className = 'ixs-row'; els.push(r); this._rows.append(r.el); }
      const as = y === cur ? `${s.cursor.x}|${text}` : `|${text}`; if (r.as !== as) { r.as = as; if (y === cur) { this._cursorRow(r.el, text, s.cursor.x); r.live = true; r.el.setAttribute('aria-live', 'off'); } else { r.el.textContent = hidden(text); if (r.live) { r.live = false; r.el.removeAttribute('aria-live'); } } }
      if (r.folded !== !!folded[y]) { r.folded = !!folded[y]; r.el.classList.toggle('is-folded', r.folded); }
    }
    this._drawn = s.rev; const mark = this._rows.querySelector('.ixs-cursor'); if (mark) { this._box.style.left = `${mark.offsetLeft}px`; this._box.style.top = `${mark.offsetTop}px`; }   // an input method opens its list where the letters go
    if (this._follow) this._place(); else if (hold && hold.el.isConnected) this._scroll(hold.el.offsetTop - hold.by);
  }
  _cursorRow(el, text, x) { const [a, on, b] = splitAt(text, x), mark = document.createElement('span'); mark.className = 'ixs-cursor'; mark.textContent = hidden(on); el.replaceChildren(hidden(a), mark, hidden(b)); }
  _scroll(y) { this._view.scrollTop = y; this._at = this._view.scrollTop; }
  /** where following stands: the end of the screen; where the cursor stands above it, the cursor */
  _home() { const v = this._view, end = v.scrollHeight - v.clientHeight, mark = this._rows.querySelector('.ixs-cursor'); return mark && mark.offsetTop < end ? Math.max(0, mark.offsetTop - v.clientHeight / 3) : end; }
  _place() { this._scroll(this._home()); }
  _marked() { const s = getSelection(); return !!s && !s.isCollapsed && this._view.contains(s.anchorNode); }
  _unmark() { if (this._marked()) getSelection().removeAllRanges(); }

  // ── what is said below the screen: what the screen is, in the first place; then what became of the keys, till a later one went in ──
  _show() {
    const lost = this._lost.map(({ why, dark, keys }) => { const k = hidden(facesOf(keys.map((x) => x.bytes))); return [why, !k ? '' : dark ? t('Not known: {keys}', { keys: k }) : t('Not pressed: {keys}', { keys: k })].filter(Boolean).join(' '); });
    const text = [this._stateNow, ...lost, this._waits && WAITS[this._waits](), this._hint].filter(Boolean).join(' '); if (this._note.textContent !== text) this._note.textContent = text;
  }
  _state(text) { this._stateNow = text; this._show(); }
  _say(text) { this._hint = text; this._saidAt = this._req; this._show(); }
  /** a key went in: what was lost is said no longer. A lost text, which is typed anew from here letter by letter, stands till that is sent */
  _heardWell(bytes) { const long = /^[\r\x1b]$/.test(bytes) ? [] : this._lost.filter((g) => facesOf(g.keys.map((x) => x.bytes)).length > Math.max(LONG_TEXT, bytes.length)); this._lost = long.map((g) => ({ ...g, why: '', kept: true })); this._hint = this._waits = ''; this._show(); }
  /** these keys did not go in, or nobody knows it (`dark`); `id` = the number they went out under. Those with one reason stand together, the last three
   *  reasons are kept; `behind` = only for the one before; no `why` = for what is said of the screen */
  _miss(why, bytes, dark = false, id = 0, behind = false) {
    let g = this._lost[this._lost.length - 1]; if (!g || g.kept || g.dark !== dark || (!behind && why !== g.why)) { g = { why, dark, keys: [] }; this._lost = [...this._lost.slice(-2), g]; }
    if (bytes) { g.keys.push({ id, bytes }); this._brokeAt = performance.now(); this._hint = ''; } if (behind) this._waits = this._held(); this._saidAt = this._req; this._empty(); this._show(); return false;
  }
  /** does something that did not go in still hold the next key back → 'pause' (the person types on), 'answer' (nobody knows what became of one), '' */
  _held() { const at = performance.now(); return [...this._out.values()].some((o) => o.said && at - o.at < GIVEN_UP_MS) ? 'answer' : at - this._brokeAt < PAUSE_MS ? 'pause' : ''; }
  _behind(bytes) { return this._miss('', bytes, false, 0, true); }
  /** what became of this one is known after all */
  _known(id) { this._waits = ''; for (const g of this._lost) g.keys = g.keys.filter((k) => !k.id || k.id !== id); this._lost = this._lost.filter((g) => g.keys.length || !g.dark); this._show(); }
  /** the connection went while keys were under way */
  _unknown() { for (const [id, { bytes, late, said }] of this._out) { this._never(late); if (!said) this._miss(WHY['no-answer'](), bytes, true, id); } if (this._out.size) this._refused = this._req; this._out.clear(); }

  _onKey(e) {
    if (LONE.has(e.key) || this._ended) return;   // a modifier alone is no key: Shift with a press makes a mark longer. After the end the browser's keys are its own again
    const l = e.ctrlKey && !e.shiftKey && !e.altKey && !this._mac ? latin(e) : ''; if (l === 'v' || (l === 'c' && this._marked())) return;   // the browser's paste and copy; on a Mac those are Cmd's, and Ctrl is the program's
    if (this._mac && e.metaKey && e.key === 'a' && !e.ctrlKey && !e.altKey && !e.shiftKey) { e.preventDefault(); this._view.focus({ preventScroll: true }); getSelection().selectAllChildren(this._rows); return; }   // all of the screen, not the letters the text box keeps
    if (/^Page(Up|Down)$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); this._view.scrollTop += (e.key === 'PageUp' ? -1 : 1) * this._view.clientHeight * 0.9; return; }
    if (e.target !== this._box && !e.ctrlKey && !e.metaKey && !e.altKey) this._box.focus({ preventScroll: true });   // a mark took the focus: the letter still goes in
    const bytes = bytesOf(e, this._mac); if (bytes === null) return;
    e.preventDefault(); e.stopPropagation(); this._empty();
    if (bytes === '\r' && this._guard.enter({ key: 'Enter' }) === 'ime-swallow') { if (this._held()) this._behind(bytes); else this._say(t('Your input method just ended a word. Press Enter again.')); return; }   // the Enter that ended a word answers nothing
    this.press(bytes);
  }
  /** a word is being made in an input method: it is seen, below the screen, till it goes in */
  _compose(on, word) { this._composing = on; this._word.textContent = (on && word) || ''; if (this._word.hidden === on) { this._word.hidden = !on; if (this._follow) this._place(); } }
  /** the word still in the input method goes in now: before a key of the row, never behind it */
  _wordFirst() { if (!this._composing) return; this._compose(false); this._typed(); this._empty(); }
  _key(bytes) { this._wordFirst(); this._empty(); this.press(bytes); }
  _empty() { if (this._composing) return; this._box.value = ''; this._had = ''; }
  /** letters came into the text box. It keeps them till another key is pressed: some keyboards change the letter before afterwards (Korean on a phone,
   *  an accent chosen from a list), and that is told as letters taken back and new ones */
  _typed() {
    const now = this._box.value; if (now === this._had) return; const [n, s] = changed(this._had, now), back = '\x7f'.repeat(n);
    if (/[\x00-\x1f\x7f]/.test(s)) { this._empty(); if (back) this.press(back); if (/^\r?\n$/.test(s)) this.press('\r'); else this._paste(s); return; }   // several lines at once are a paste, whoever brought them: no line of them is an Enter
    if (now.length > 400) this._empty(); else this._had = now; if (back) this.press(back); if (s) this.press(s);   // a write of its own each: nobody has measured what a program makes of both in one
  }
  /** what the window brings (a file dropped on it) goes in as a paste */
  paste(text) { this.focus(); return this._paste(text); }
  /** → did it go in */
  _paste(text) {
    this._empty(); const s = pasteOf(text, !this._screen || this._screen.paste); if (s) return this.press(s);   // (the letters typed before it are not the last ones any more)
    return s === null ? this._miss(t('The program takes one line at a time right now.'), text) : this._miss(t('Only text can be pasted here.'), '');
  }
  async _fromClipboard() {
    let s = null; try { s = await navigator.clipboard.readText(); } catch { }   // refused, or no secure page: the person brings it by hand
    if (this._gone) return; if (s !== null) { this._paste(s); return; } const over = () => { if (this._pad) this._pad.remove(); this._pad = null; }; if (this._pad) { over(); return; }
    const pad = this._pad = Object.assign(document.createElement('textarea'), { className: 'ixs-pad', rows: 2, placeholder: t('Paste here. On a phone, press long and choose Paste.') }), take = (text) => { if (!text || this._paste(text)) over(); else pad.value = text; };   // what the program did not take stays here
    pad.setAttribute('aria-label', pad.placeholder); pad.addEventListener('paste', (e) => { e.preventDefault(); take(e.clipboardData ? e.clipboardData.getData('text/plain') : ''); }); pad.addEventListener('input', (e) => { if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') take(pad.value); });
    pad.addEventListener('keydown', (e) => { if (imeOwnsKey(e)) return; if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); take(pad.value); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); over(); this.focus(); } });
    this.element.insertBefore(pad, this._keys);
  }
  /** these bytes, now or not at all → did they go out */
  press(bytes) {
    this._unmark();   // who types on has done with the mark: the next Ctrl+C is the program's
    if (this._ended) return this._miss('', bytes);
    if (!this._open()) return this._miss('', bytes);
    if (!this._fresh) { if (!this._stateNow) this._state(FETCHING()); return this._miss('', bytes); }
    if (bytes.length > KEYS_MAX) return this._miss(WHY['too-long'](), bytes);
    if (this._held()) return this._behind(bytes);
    const at = performance.now(); this._follow = true; this._place(); const reqId = ++this._req, o = { bytes, at, said: false, late: this._later(() => { o.said = true; this._miss(WHY['no-answer'](), bytes, true, reqId); }, ANSWER_MS) }; this._out.set(reqId, o);
    this._ws.send({ type: 'interactive-keys', sessionId: this._sid, view: this._name, reqId, after: this._refused, seen: this._drawn, bytes }); return true;
  }
}
