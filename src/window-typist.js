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
 * THE CURE: the characters off ASCII are bound BEFORE xdotool starts, each to its own empty key. xdotool then finds them on the map and
 * presses plain keys; nothing is bound or blanked between two presses. A text with more such characters than empty keys goes in
 * BATCHES: a key moves to another character only GAP_MS after its last use (src/lib/xpra-client.js keeps the same 150 ms for the
 * text a person composes in the viewer).
 *
 * THE KEYS ARE BORROWED, NEVER KEPT. ONE helper process per display (src/window-typist-helper.py: python3 + libX11) owns them:
 * at most SPARE_KEYCODES.length, only keys that are EMPTY at that moment (never a key of the person's keyboard, nor one a
 * viewer bound). They are not left bound: a display's VNC server binds a person's composed characters to the same empty keys.
 * The helper gives them back HOLD_MS after a text, HOLD_SECRET_MS after a vault value that borrows a key (the keys an agent's text
 * before it still has go with them then, sooner than their own hold), so a slow window still reads them, and on every other end:
 * a cancel, a failure; its own stop signals (at once); the hub's death (its stdin closes); a hub that says nothing for GUARD_MS
 * after they were last bound. When the helper itself is killed, a second one sweeps (once the text that is being typed on those
 * keys is over): what is borrowed is written on the root window of the display's screen 0, and every new helper reads that
 * first. Where nobody can sweep (the hub hangs or ends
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

/** On one display (display + cookie file + interpreter →): its helper, the sweep running there, and the end of its line of texts. */
const HELPERS = new Map(), SWEEPS = new Map(), LINES = new Map();
/** A keyboard map is its X server's, so «:5» and «:5.0» are one display here (every caller of today takes its env from one keeper). */
const keyOf = (xenv, python) => [String((xenv && xenv.DISPLAY) || '').replace(/(:\d+)\.\d+$/, '$1'), (xenv && xenv.XAUTHORITY) || '', python].join('\u0001');

/** Why it did not start, for an agent's answer: the code alone (the error's own words can name a path of this machine). */
const spawnCode = (e) => (e && typeof e.code === 'string' && e.code) || 'did not start';

/** Start one helper. It never holds this process open, and it is ended by its own handle alone. */
function start({ xenv, python, key }) {
  const h = { gone: false, bye: false, up: false, used: false, typing: false, owed: false, why: null, settle: null, child: null, tell: null, sweepOwed: null };
  /** Killed with keys borrowed: another one gives them back, but not while a text is typed on them: what is left of it would be
   *  lost, and the release pass after a cancel finds a held key by its character. Then the text's own end asks for it. */
  h.sweepOwed = () => { if (h.owed && !h.typing) { h.owed = false; sweep({ xenv, python }); } };
  const end = (why) => {
    if (h.gone) return;
    h.gone = true; h.why = why; h.owed = h.up && h.used && !h.bye;
    if (HELPERS.get(key) === h) HELPERS.delete(key);
    h.sweepOwed();
    if (h.settle) h.settle({ ok: false, gone: true, why });
  };
  try { h.child = spawn(python, [HELPER_PATH, OPTIONS], { env: xenv, stdio: ['pipe', 'pipe', 'ignore'] }); }
  catch (e) { end(`${python}: ${spawnCode(e)}`); return h; }
  if (!h.child.stdin || !h.child.stdout) { h.child.on('error', () => { /* no pipe could be made */ }); end(`${python} could not be started`); return h; }
  let out = '';
  h.child.on('error', (e) => end(`${python}: ${spawnCode(e)}`));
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
 * same for the following batch; `end()` answers `{ok, moved}`. ONE QUESTION AT A TIME: the next one is asked when the last one answered.
 * `{ok: false, why, end}` = nothing is bound (no python3, no libX11, no empty key, or a fresh helper that died: what it had bound is
 * given back BEFORE this answers, or the caller's own typing would read keys that are about to be blanked): the caller types
 * by the road it had. `end()` is owed after BOTH, on every path (after a cancel's release pass too).
 * `{ok: false, cancelled: true}` / `{ok: false, late: true}` = `signal` fired, or `within` ms went by, while it waited: nothing
 * was bound, nothing is owed.
 * `bare: true` = NOTHING CAN BE BOUND THERE, WHATEVER THE TEXT (the helper never came up, or the display has no empty key): a fact of
 * the machine, the same for every text, so it may be told of a vault value too (r16355 (3)). A helper that failed over a text is
 * not `bare`: a value with nothing to bind would have gone well there.
 * ONE TEXT AT A TIME ON A DISPLAY, in the order asked. The line is the display's, not the helper's: when a helper dies, the text
 * that was typed on its keys ends first, and the next one in the line gets a helper of its own.
 */
async function open({ text, xenv, python = 'python3', secret = false, signal = null, within = null } = {}) {
  const key = keyOf(xenv, python);
  let hit = null; const stop = new Promise((r) => { hit = r; }), cancel = () => hit('cancelled');
  if (signal) { if (signal.aborted) cancel(); else signal.addEventListener('abort', cancel, { once: true }); }
  const timer = within === null ? null : setTimeout(() => hit('late'), Math.max(0, within));
  /** wait for `p`, or for what ends this text's waiting, whichever is first → null, or 'cancelled' | 'late' */
  const waited = (p) => Promise.race([stop, Promise.resolve(p).then(() => (signal && signal.aborted ? 'cancelled' : null))]);
  let free = null; const over = new Promise((r) => { free = r; });
  const before = LINES.get(key), tail = Promise.resolve(before).then(() => over);
  LINES.set(key, tail); tail.then(() => { if (LINES.get(key) === tail) LINES.delete(key); });
  const no = (w) => { free(); return { ok: false, [w]: true, why: w }; };   // its place goes on to the next text, once the one before it is over
  try {
    let w = await waited(before);
    if (w) return no(w);
    for (let i = 0; ; i++) {
      w = await waited(SWEEPS.get(key));
      if (w) return no(w);
      let h = HELPERS.get(key); const old = !!h;
      if (!h) { h = start({ xenv, python, key }); if (!h.gone) HELPERS.set(key, h); }
      h.used = true;
      const r = await ask(h, { text: String(text ?? ''), secret: !!secret });
      if (r.ok) {
        h.typing = true;
        let ended = null;
        return { ok: true, bare: r.room === 0, upto: r.upto, next: () => ask(h, { next: true }), end: () => (ended = ended || ask(h, { end: true }).then((v) => { h.typing = false; h.sweepOwed(); free(); return v; })) };
      }
      if (r.gone && (h.bye || old) && i < 2) continue;   // it had just given its keys back and ended, or was killed in its hold: ask a fresh one
      w = await waited(SWEEPS.get(key));
      if (w) return no(w);
      return { ok: false, bare: !h.up || r.room === 0, why: r.why || 'the keyboard helper did not answer', end: async () => { free(); } };
    }
  } catch (e) { free(); throw e; } finally { clearTimeout(timer); if (signal) signal.removeEventListener('abort', cancel); }
}

module.exports = { open, HELPER_PATH, SPARE_KEYCODES, GAP_MS, HOLD_MS, HOLD_SECRET_MS, GUARD_MS, ASK_MS };
