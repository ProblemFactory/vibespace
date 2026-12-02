'use strict';
/**
 * shown-clock.js — C2 OF STAGE C (主开发 r7043 / r7047 / r7067 «C2 stands»; re-formed r7676 on lane lg-rewind's weight): THE HUB
 * LEARNS WHAT IS ON SCREEN — INERT (a person sees two rows in the System window; nothing is released: that is C3). PURE: no
 * require, no clock (every time is handed in), no I/O. THE WEIGHT IS NOT HERE: a loaded history's weight is lane lg-rewind's
 * src/history-weight.js (the characters each manager was fed, `fedChars`, and its historyCensus); this file only says which
 * conversations are on screen and which would be let go first.
 *
 *  · THE SHOWN CLOCK (memo 2's must, the skeptic's): per conversation, the page sockets that SHOW it now and the time the last showing
 *    ENDED. The first value is the attach's OWN WORD (`shown: false` beside the caps word = hidden; anything else = shown — never a
 *    default of «not shown» for a page that said nothing); then the page's `view-shown` frames. The end is stamped on EVERY way out of
 *    shown: a `view-shown false` (hidden, or its window closed), the socket closing while showing, an attach of that socket replacing a
 *    shown one with a hidden one. So a window shown for two hours and hidden one minute ago is one minute off screen, never two hours.
 *  · THE OFF-SCREEN PART (offScreenPart): the conversations heldVerdict calls «off», weighed by lane lg-rewind's historyCensus (handed
 *    in — this file requires nothing): what a release would let go first. Read by GET /api/sysinfo beside the census's own histories
 *    field (src/server/off-screen.js); no second census, no budget of its own.
 */

const OFF_SCREEN_FLOOR_MS = 10 * 60 * 1000;       // the policy's floor (memo 2 decision 4): ten minutes from the END of the last showing

/** The shown clock of a conversation (made on first use, kept on the session): { by: Set of the keys showing it, endAt, startAt }. */
function shownClock(session) {
  if (!session || typeof session !== 'object') return null;
  if (!session._shown || !(session._shown.by instanceof Set)) session._shown = { by: new Set(), endAt: 0, startAt: 0 };
  return session._shown;
}

/** A page socket's word (`key` — the socket) on a conversation: shown or not, at `now`. Stamps the END when the last showing ends, the
 *  START when the first begins. → the clock */
function noteShown(session, key, shown, now) {
  const c = shownClock(session);
  if (!c || key == null) return c;
  const was = c.by.size > 0;
  if (shown) c.by.add(key); else c.by.delete(key);
  const is = c.by.size > 0;
  if (was && !is) c.endAt = Number(now) || 0;
  if (!was && is) c.startAt = Number(now) || 0;
  return c;
}
/** The socket is gone (closed while it showed the conversation, or not): a way out of shown. */
const noteGone = (session, key, now) => noteShown(session, key, false, now);

/** Is it on a page's screen now? */
const shownNow = (session) => !!(session && session._shown && session._shown.by instanceof Set && session._shown.by.size > 0);

/** How long it has been off screen at `now`: 0 while shown; the time since the last showing ENDED; null when no page has shown it
 *  since this hub started (unknown — never «off screen for ever»). */
function offScreenFor(session, now) {
  if (shownNow(session)) return 0;
  const end = session && session._shown ? Number(session._shown.endAt) || 0 : 0;
  return end > 0 ? Math.max(0, (Number(now) || 0) - end) : null;
}

/** Why a loaded history is held, at `now` (the policy's order — memo 2's C3, kept by memo 3): 'shown' (on a page's screen), 'running'
 *  (a turn runs), 'asking' (a question or a permission waits for the person), 'recent' (shown within the floor), or 'off' (none of
 *  those: what a release would let go first). `facts` = { running, asking } read by the caller off the session. */
function heldVerdict(session, now, { running = false, asking = false, floorMs = OFF_SCREEN_FLOOR_MS } = {}) {
  if (shownNow(session)) return 'shown';
  if (running) return 'running';
  if (asking) return 'asking';
  const off = offScreenFor(session, now);
  if (off != null && off < floorMs) return 'recent';
  return 'off';
}

/** What holds a conversation besides the screen, read off the session: a turn running, a question or a permission waiting for the
 *  person (its manager's pendingAsks). */
function factsOf(session) {
  const mm = session && session._normalizer;
  let asking = false;
  try { asking = !!(mm && typeof mm.pendingAsks === 'function' && (mm.pendingAsks() || []).length > 0); } catch { }
  return { running: !!session && session._isStreaming === true, asking };
}

/** THE OFF-SCREEN PART at `now`: the loaded conversations heldVerdict calls «off», handed to `census` (lane lg-rewind's
 *  historyCensus — their weight, never a second one) → { conversations, chars, floorMin } (counts only; no name, no id) | null */
function offScreenPart(sessions, now, census) {
  if (typeof census !== 'function') return null;
  const off = [];
  for (const s of sessions || []) if (s && typeof s === 'object' && s._historyLoaded && heldVerdict(s, now, factsOf(s)) === 'off') off.push(s);
  const c = census(off) || {};
  return { conversations: Number(c.loaded) || 0, chars: Number(c.loadedChars) || 0, floorMin: OFF_SCREEN_FLOOR_MS / 60000 };
}

module.exports = { OFF_SCREEN_FLOOR_MS, shownClock, noteShown, noteGone, shownNow, offScreenFor, heldVerdict, factsOf, offScreenPart };
