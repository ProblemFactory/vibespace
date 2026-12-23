'use strict';
/**
 * WINDOW TYPIST — a character the keyboard map lacks, typed as a key, is not lost (B-7baf, 主开发 r16071 / r16076).
 * SHARED tier: node builtins only, as src/window-targets.js, its one caller.
 *
 * THE FAULT (read in xdotool 3.20160805.1 and GTK 3.24, shown by scripts/test-window-targets.mjs §3): for each character
 * the display's map does not hold (Chinese, accents, typographic quotes on a US map) `xdotool type` binds ONE spare key,
 * presses it, waits a quarter of its delay (3 ms at our 12) and BLANKS it. A window asks the X server for the map only when it
 * HANDLES the press, so one that comes later reads a blank key (the character is gone) or the next one's (a wrong
 * character), and the typing answers ok.
 *
 * THE CURE: the characters are bound BEFORE xdotool starts, each to its own empty key. xdotool then finds them on the map and
 * presses plain keys; nothing is bound or blanked between two presses. A text with more such characters than empty keys goes in
 * BATCHES: a key moves to another character only GAP_MS after its last use (src/lib/xpra-client.js keeps the same 150 ms for the
 * text a person composes in the viewer).
 *
 * THE KEYS ARE BORROWED, NEVER KEPT. ONE helper process per display (src/window-typist-helper.py: python3 + libX11) owns them:
 * at most SPARE_KEYCODES.length, only keys that are EMPTY at that moment (never a key of the person's keyboard, nor one a
 * viewer bound). They are not left bound: a display's VNC server binds a person's composed characters to the same empty keys.
 * The helper gives them back HOLD_MS after a text (HOLD_SECRET_MS after a vault value), so a slow window still reads them, and
 * on every other end: a cancel, a failure; its own stop signals (at once); the hub's death (its stdin closes); a hub that says
 * nothing for GUARD_MS after they were last bound. When the helper itself is killed, a second one sweeps: what is borrowed is
 * written on the display's root window, and every new helper reads that first. Where nobody can sweep (the hub hangs or ends
 * too, the sweep fails) they stay until the next such typing on that display, a viewer's own keyboard table (it replaces the
 * whole map), or the display's end. All the cases: kb-file-structure «THE KEYS A TYPED TEXT BORROWS».
 *
 * A VAULT VALUE (`secret`): the text goes to the helper on its STDIN: no argument, no environment, no file, no log line. Its
 * characters stand on the map as a SET in code order (a batch at a time) while it is typed and HOLD_SECRET_MS after.
 */
const path = require('path');
const { spawn } = require('child_process');

const HELPER_PATH = path.join(__dirname, 'window-typist-helper.py');
/** The keys that are borrowed first: empty on the stock evdev `us` map and named by a real Chrome with no `code` (the pool of
 *  xpra-proto IME_KEYCODES, measured there; a suite holds the two equal). THE ORDER starts in the MIDDLE: a viewer's composed
 *  text takes them from the low end on the xpra rung, a VNC server from the high end. */
const SPARE_KEYCODES = Object.freeze([168, 178, 183, 184, 154, 217, 149, 219, 120, 222, 230, 248, 8]);
const GAP_MS = 150;
const HOLD_MS = 3000;
const HOLD_SECRET_MS = 1000;
const GUARD_MS = 60000;
const ASK_MS = 5000;
const OPTIONS = JSON.stringify({ pool: SPARE_KEYCODES, gap: GAP_MS, hold: HOLD_MS, holdSecret: HOLD_SECRET_MS, guard: GUARD_MS });

/** The helper of each display this process types into, and the sweep running on one (display + cookie file + interpreter →). */
const HELPERS = new Map(), SWEEPS = new Map();
const keyOf = (xenv, python) => [(xenv && xenv.DISPLAY) || '', (xenv && xenv.XAUTHORITY) || '', python].join('\u0001');

/** Start one helper. It never holds this process open, and it is ended by its own handle alone. */
function start({ xenv, python, key }) {
  const h = { gone: false, bye: false, up: false, used: false, why: null, settle: null, tail: Promise.resolve(), child: null, tell: null };
  const end = (why) => {
    if (h.gone) return;
    h.gone = true; h.why = why;
    if (HELPERS.get(key) === h) HELPERS.delete(key);
    if (h.up && h.used && !h.bye) sweep({ xenv, python });   // killed with keys borrowed: another one gives them back
    if (h.settle) h.settle({ ok: false, gone: true, why });
  };
  try { h.child = spawn(python, [HELPER_PATH, OPTIONS], { env: xenv, stdio: ['pipe', 'pipe', 'ignore'] }); }
  catch (e) { end(`${python} could not be spawned: ${e.message}`); return h; }
  if (!h.child.stdin || !h.child.stdout) { h.child.on('error', () => { /* no pipe could be made */ }); end(`${python} could not be started`); return h; }
  let out = '';
  h.child.on('error', (e) => end(`${python}: ${(e && (e.code || e.message)) || 'did not start'}`));
  h.child.on('close', () => end(h.up ? 'the keyboard helper ended' : 'the keyboard helper did not start'));
  h.child.stdin.on('error', () => { /* it exited first: 'close' answers */ });
  h.tell = (q) => h.child.stdin.write(JSON.stringify(q) + '\n');
  h.child.stdout.on('data', (d) => {
    out += d;
    for (let i = out.indexOf('\n'); i >= 0; i = out.indexOf('\n')) {
      let j = null; try { j = JSON.parse(out.slice(0, i)); } catch { j = null; }
      out = out.slice(i + 1);
      if (j && j.hello) h.up = true;
      else if (j && j.bye) { h.bye = true; if (HELPERS.get(key) === h) HELPERS.delete(key); } else if (j && h.settle) h.settle(j);
    }
  });
  for (const s of [h.child, h.child.stdin, h.child.stdout]) if (s && typeof s.unref === 'function') s.unref();
  return h;
}

/** One question, one answer; a helper that does not answer in ASK_MS is ended (its 'close' answers, and a sweep follows). */
function ask(h, q) {
  return new Promise((resolve) => {
    if (h.gone) { resolve({ ok: false, gone: true, why: h.why }); return; }
    const timer = setTimeout(() => { try { h.child.kill('SIGKILL'); } catch { /* gone */ } }, ASK_MS);
    h.settle = (v) => { clearTimeout(timer); h.settle = null; resolve(v); };
    h.tell(q);
  });
}

/** Give back what a killed helper left bound on that display; the next text there waits for it, ASK_MS at most (a display
 *  that does not answer must not hold every later text). A sweep that fails is not tried again: the next helper reads the
 *  root window too. */
function sweep({ xenv, python }) {
  const key = keyOf(xenv, python), h = start({ xenv, python, key: `sweep\u0001${key}` });
  if (h.gone) return;
  let timer = null;
  const p = new Promise((r) => {
    h.child.on('close', r); h.child.on('error', r);
    timer = setTimeout(() => { try { h.child.kill('SIGKILL'); } catch { /* gone */ } r(); }, ASK_MS);
  }).then(() => { clearTimeout(timer); if (SWEEPS.get(key) === p) SWEEPS.delete(key); });
  SWEEPS.set(key, p);
  h.tell({ sweep: true });
}

/**
 * Open one text on `xenv`'s display: its first batch is BOUND when this answers. → `{ok: true, upto, next, end}`: `upto` = how
 * many characters (code points, from the text's start) may be typed now; `next()`, called once they were typed, answers the
 * same for the following batch; `end()`, owed ALWAYS (after a cancel's release pass too), answers `{ok, moved}`.
 * `{ok: false, why}` = nothing is bound (no python3, no libX11, no empty key, or a helper that died: what it had bound is
 * given back BEFORE this answers, or the caller's own typing would read keys that are about to be blanked): the caller types
 * by the road it had. `{ok: false, cancelled: true}` = `signal` fired while it waited: nothing was bound.
 * One text at a time on a display.
 */
async function open({ text, xenv, python = 'python3', secret = false, signal = null } = {}) {
  const key = keyOf(xenv, python), NO = { ok: false, cancelled: true, why: 'cancelled' };
  const stop = signal ? new Promise((r) => { if (signal.aborted) r(true); else signal.addEventListener('abort', () => r(true), { once: true }); }) : null;
  /** wait for `p` — or for the cancel, whichever is first → true = cancelled */
  const waited = async (p) => (stop ? Promise.race([stop, Promise.resolve(p).then(() => signal.aborted)]) : (await p, false));
  for (let i = 0; ; i++) {
    if (await waited(SWEEPS.get(key))) return NO;
    let h = HELPERS.get(key);
    if (!h) { h = start({ xenv, python, key }); if (!h.gone) HELPERS.set(key, h); }
    const before = h.tail;
    let free = null; h.tail = new Promise((r) => { free = r; });
    if (await waited(before)) { before.then(free); return NO; }   // its place in the line goes on to the next text, once the one before it is over
    h.used = true;
    const r = await ask(h, { text: String(text ?? ''), secret: !!secret });
    if (r.ok) {
      let ended = null;
      return { ok: true, upto: r.upto, next: () => ask(h, { next: true }), end: () => (ended = ended || ask(h, { end: true }).then((v) => { free(); return v; })) };
    }
    free();
    if (r.gone && h.bye && i < 2) continue;   // it had just given its keys back and ended: ask a fresh one
    if (await waited(SWEEPS.get(key))) return NO;
    return { ok: false, why: r.why || 'the keyboard helper did not answer' };
  }
}

module.exports = { open, HELPER_PATH, SPARE_KEYCODES, GAP_MS, HOLD_MS, HOLD_SECRET_MS, GUARD_MS, ASK_MS };
