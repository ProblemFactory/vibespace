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
 *    in — this file requires nothing): what a release would let go first. Read by GET /api/sysinfo (`historiesOff`, beside `serverMemory`
 *    and its histories field); no second census, no budget of its own.
 *  · NEVER SHOWN SINCE THIS HUB STARTED (主开发 r8512 (c)): a loaded history no page has shown since the hub started has no end to count
 *    from (offScreenFor → null) and IS «off» — let go first (a headless open, a conversation an agent or a job opened: no person looks).
 *  · THE CLOCK is the hub's WALL clock (Date.now() at each word, handed in): a forward step of it ages every clock early (a backward
 *    step late) — said, not cured.
 *  · A PAGE THAT IS NOT A PERSON's IS NOT COUNTED (r8512 MUST 1): a headless creator's sink (an agent's or a job's open, a For-you reply
 *    reopening an ended conversation — the sinks carry `_headless`) never shows what it opened (noteCreator).
 *  · A browser tab left in the BACKGROUND still counts as shown (its page said nothing: the safe side — kept, never let go).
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
/** The CREATOR of a conversation shows the window it opened — only a page's socket (r8512 MUST 1): a headless creator's sink (`_headless`:
 *  conversation-ops createHeadless, inbox-reopen's headlessCreator) shows nothing and is never counted (it emits no close either). → the clock */
function noteCreator(session, creator, now) {
  if (!creator || typeof creator !== 'object' || creator._headless === true || typeof creator.send !== 'function') return shownClock(session);
  return noteShown(session, creator, true, now);
}
/** The socket is gone (closed while it showed the conversation, or not): a way out of shown. */
const noteGone = (session, key, now) => noteShown(session, key, false, now);

/** Is it on a page's screen now? */
const shownNow = (session) => !!(session && session._shown && session._shown.by instanceof Set && session._shown.by.size > 0);

/** How long it has been off screen at `now`: 0 while shown; the time since the last showing ENDED; null when no page has shown it
 *  since this hub started (no end to count from — heldVerdict calls such a conversation «off»: let go first, r8512 (c)). */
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

/** A question or a permission waits for the person — THE CHEAP COUNT FIRST (r8512 (a)): a manager no card of which ever asked (its
 *  `_askIds` empty) waits for nothing, with no walk; else its pendingAsks (a walk of every card that asked). */
function askingNow(session) {
  const mm = session && session._normalizer;
  if (!mm) return false;
  if (mm._askIds instanceof Set && mm._askIds.size === 0) return false;
  try { return typeof mm.pendingAsks === 'function' && (mm.pendingAsks() || []).length > 0; } catch { return false; }
}
/** Is it «off» at `now` — heldVerdict's answer, its cheap facts asked first (r8512 (a)): the clock (shown, then shown within the floor),
 *  then the running flag, the asks' walk last (only for a candidate past the floor). */
const offNow = (s, now, floorMs) => {
  if (shownNow(s)) return false;
  const away = offScreenFor(s, now);
  if (away != null && away < floorMs) return false;
  return !(s._isStreaming === true) && !askingNow(s);
};

/** THE OFF-SCREEN PART at `now`: the loaded conversations heldVerdict calls «off», handed to `census` (lane lg-rewind's
 *  historyCensus — their weight, never a second one) — and THE LOADED FIGURE AT THE SAME MOMENT (r8512 MUST 3: their census over every
 *  loaded conversation, beside it — the System window draws both rows from this one moment, never the sampler's minute-old figure beside
 *  a part computed now) → { count, chars, floorMin, loaded, loadedChars, at } (counts only; no name, no id) | null */
function offScreenPart(sessions, now, census, { floorMs = OFF_SCREEN_FLOOR_MS } = {}) {
  if (typeof census !== 'function') return null;
  const loaded = [], off = [];
  for (const s of sessions || []) {
    if (!s || typeof s !== 'object' || !s._historyLoaded) continue;
    loaded.push(s);
    if (offNow(s, now, floorMs)) off.push(s);
  }
  const c = census(off) || {}, all = census(loaded) || {};
  return { count: Number(c.loaded) || 0, chars: Number(c.loadedChars) || 0, floorMin: floorMs / 60000, loaded: Number(all.loaded) || 0, loadedChars: Number(all.loadedChars) || 0, at: Number(now) || 0 };
}

module.exports = { OFF_SCREEN_FLOOR_MS, shownClock, noteShown, noteCreator, noteGone, shownNow, offScreenFor, heldVerdict, factsOf, askingNow, offScreenPart };
