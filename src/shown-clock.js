'use strict';
/**
 * shown-clock.js — C2 OF STAGE C (主开发 r7043 / r7047 / r7067 «C2 stands»; re-formed r7676 on lane lg-rewind's weight): THE HUB
 * LEARNS WHAT IS ON SCREEN (a person sees two rows in the System window) — AND, since C3 (主开发 r8894, at the end of this file), WHICH
 * LOADED HISTORIES A HUB OVER ITS BUDGET LETS GO (the act: src/server/history-release.js, its one caller). PURE: it requires
 * the judge of a turn alone (server/turn-facts.js, PURE too), no clock (every time is handed in), no I/O. THE WEIGHT IS NOT HERE: a loaded history's weight is lane lg-rewind's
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

const { mayRun } = require('./server/turn-facts.js');   // does a turn run there, or may one (not known is not at rest)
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
  return { running: mayRun(session), asking };
}

/** A question or a permission waits for the person — THE CHEAP COUNT FIRST (r8512 (a)): a manager no card of which ever asked (its
 *  `_askIds` empty) waits for nothing, with no walk; else its pendingAsks (a walk of every card that asked). */
/** B-54e3 (主开发 r14394 M2 / M3): THE CONVERSATION's PROCESS LIVES — a row not being ended (a person's end under way or not proven gone)
 *  whose process handle stands or is being attached again (the re-attach ladder, its dtach socket alive). An exit SEEN removes the row
 *  from the live list (src/server/session-stdout.js), so a row here with neither is one whose process is not known to run. PURE. */
function processLives(session) {
  const s = session;
  return !!(s && typeof s === 'object' && !s._ending && !s._endState && (s.pty || s._ladder));
}
function askingNow(session) {
  const mm = session && session._normalizer;
  if (!mm) return false;
  // B-54e3 (主开发 r14378 / r14394 M3): codex's questions waiting — its manager's own list (an approval, an elicitation), never pendingAsks;
  // an entry leaves that list only by its resolution record, so it counts only while the conversation's process lives
  if (mm.pendingApprovals instanceof Map && mm.pendingApprovals.size > 0 && processLives(session)) return true;
  if (mm._askIds instanceof Set && mm._askIds.size === 0) return false;
  try { return typeof mm.pendingAsks === 'function' && (mm.pendingAsks() || []).length > 0; } catch { return false; }
}
/** Is it «off» at `now` — heldVerdict's answer, its cheap facts asked first (r8512 (a)): the clock (shown, then shown within the floor),
 *  then the running flag, the asks' walk last (only for a candidate past the floor). */
const offNow = (s, now, floorMs) => {
  if (shownNow(s)) return false;
  const away = offScreenFor(s, now);
  if (away != null && away < floorMs) return false;
  return !mayRun(s) && !askingNow(s);
};

/** THE OFF-SCREEN PART at `now`: the loaded conversations heldVerdict calls «off», handed to `census` (lane lg-rewind's
 *  historyCensus — their weight, never a second one) — and THE LOADED FIGURE AT THE SAME MOMENT (r8512 MUST 3: their census over every
 *  loaded conversation, beside it — the System window draws both rows from this one moment, never the sampler's minute-old figure beside
 *  a part computed now) → { count, chars, floorMin, loaded, loadedChars, at } (counts only; no name, no id) | null */
function offScreenPart(sessions, now, census, { floorMs = OFF_SCREEN_FLOOR_MS } = {}) {
  if (typeof census !== 'function') return null;
  const loaded = [], off = [], sessions_ = [];
  for (const s of sessions || []) {
    if (s && typeof s === 'object') sessions_.push(s);
    if (!s || typeof s !== 'object' || !s._historyLoaded) continue;
    loaded.push(s);
    if (offNow(s, now, floorMs)) off.push(s);
  }
  // r9049 (4): the conversations that HOLD a history (a weight above 0) — a terminal or a manager fed nothing is not one
  const holding = sessions_.filter((s) => (Number((census([s]) || {}).chars) || 0) > 0);
  const c = census(off) || {}, all = census(loaded) || {}, res = census(holding) || {};
  // r8979 (a): THE RESIDENT figure (whole and ring-drawn together) the pass judges, the loaded beside it — one moment
  return { count: Number(c.loaded) || 0, chars: Number(c.loadedChars) || 0, floorMin: floorMs / 60000, loaded: Number(all.loaded) || 0, loadedChars: Number(all.loadedChars) || 0, resident: Number(res.conversations) || 0, residentChars: Number(res.chars) || 0, at: Number(now) || 0 };
}


// ── C3 OF STAGE C (主开发 r8894 GO, on memo 3 §4 «policy kept, the act behind one seam» and memo 2's C3): A HUB OVER ITS BUDGET LETS GO OF
// LOADED HISTORIES — WHICH ONES, AND IN WHAT ORDER (PURE; the act is src/server/history-release.js, its one caller). A history let go
// goes back to the state a window not on screen has after a start (stage B): drawn from its output ring, not loaded; nothing on disk
// changes; its next showing loads it whole («Loading its saved history…», the newest message; a scroll place in old history is lost).

/** THE PAGE's CAPS WORD (beside op-seq and history-on-show): this page hears the frame «history-let-go» and re-attaches. A conversation
 *  with a page attached that did not say it is never let go (an older page would keep cards of a dead epoch, then load it all back). */
const LET_GO_CAP = 'history-let-go';
/** THE BUDGET's DEFAULT, in characters fed (the weight lane lg-rewind's src/history-weight.js counts): its proposed 256 Mi, ON by the
 *  owner's ruling of 2026-12-01 as 主开发 r8894 reads it (no whole history resident). About 0.3 GB of heap (E0: 1.2 to 1.4 bytes a
 *  character fed). */
const HISTORY_BUDGET_DEFAULT = 256 * 1048576;
const OFF_WORDS = new Set(['0', 'off', 'false', 'disabled', 'no']);
/** THE RING MARGIN (主开发 r8979: one ring): a history drawn from its output ring takes every live record after it and is never trimmed
 *  with the ring — once it has grown more than one ring (src/chat-ring.js RING_MAX, 750 000 characters) past the weight stamped at its
 *  draw (`_ringChars` — its ONE writer is src/normalizers.js rebuildHistory, 主开发 r9049 (3): stamped at EVERY draw from the ring,
 *  its not_shown exit, and cleared at a whole load, so a stale one never counts), it is a candidate again: drawn from its ring again,
 *  between turns only. A chat conversation whose manager was never drawn since the hub started (boot-restore made it empty, the
 *  live feed fills it — no page attached) counts its growth from 0 */
const RING_MARGIN = 750000;

/** The budget from its seam's text (VIBESPACE_HISTORY_BUDGET, read once at load — the load line's form): absent or empty ⇒ the default;
 *  «0» / off / false / disabled / no ⇒ 0 = OFF (today: nothing is let go — the rollback); a whole number of characters ⇒ it; a number
 *  with a unit (Ki, Mi, Gi: 512Mi) ⇒ it; anything else ⇒ the default, and budgetWords says so. → a number ≥ 0 */
function budgetOf(text) {
  const s = text == null ? '' : String(text).trim();
  if (!s) return HISTORY_BUDGET_DEFAULT;
  if (OFF_WORDS.has(s.toLowerCase())) return 0;
  const m = /^(\d+)\s*(Ki|Mi|Gi)?$/i.exec(s);
  if (!m) return HISTORY_BUDGET_DEFAULT;
  const unit = { ki: 1024, mi: 1048576, gi: 1073741824 }[String(m[2] || '').toLowerCase()] || 1;
  const n = Number(m[1]) * unit;
  return Number.isSafeInteger(n) ? n : HISTORY_BUDGET_DEFAULT;
}
/** The words for a seam value that was NOT read as written (never silent: the hub's journal says it once at load) → string | null */
function budgetWords(text) {
  const s = text == null ? '' : String(text).trim();
  if (!s || OFF_WORDS.has(s.toLowerCase()) || /^(\d+)\s*(Ki|Mi|Gi)?$/i.test(s)) return null;
  return `VIBESPACE_HISTORY_BUDGET=${JSON.stringify(s.slice(0, 40))} is not a number of characters (or 0 / off): the default ${HISTORY_BUDGET_DEFAULT} stands`;
}
/** The floor from its seam (VIBESPACE_HISTORY_FLOOR_MS, a suite's: the heavy leg cannot wait ten minutes) → ms ≥ 1000, else the policy's 10 min */
const floorOf = (text) => { const n = Number(String(text == null ? '' : text).trim()); return Number.isInteger(n) && n >= 1000 ? n : OFF_SCREEN_FLOOR_MS; };

/** Since when a conversation has been on no page: the END of its last showing; never shown since the hub started ⇒ since its history
 *  LOADED (`_loadedAt`, stamped at the load) — so «for the whole floor» (主开发 r8894 (4)) holds for a history no page ever showed too;
 *  shown now ⇒ null. → ms | null (null: no moment known ⇒ never let go) */
function offSince(session) {
  if (!session || shownNow(session)) return null;
  const end = session._shown ? Number(session._shown.endAt) || 0 : 0;
  if (end > 0) return end;
  const at = Number(session._loadedAt) || Number(session._ringAt) || Number(session._unseenAt) || 0;   // never shown: since it loaded, its ring draw, or (never drawn either) the release's first pass that saw it (noteUnseen)
  return at > 0 ? at : null;
}

/** B-54e3 unit 1 (主开发 r13917, lane hub-loop-stalls): THE NEVER-DRAWN CLOCK. A chat conversation no page has shown and nothing has drawn
 *  since the hub started — boot-restore made its manager empty and the live feed fills it with no page attached (r9049's third door:
 *  `residentKind` counts its growth from 0) — had no moment to be off screen from: `offSince` answered null, `letGoBar` 'recent' for
 *  ever, and it was NEVER let go. The release's pass calls this for every conversation it sees: such a conversation's moment is the
 *  FIRST pass that sees it (`_unseenAt`; never the ring stamp, whose one writer stays the rebuild, r9049 (3)); `offSince` reads it
 *  last, after a showing's end, a load and a ring draw, so the floor counts from there. → true when it stamped now */
function noteUnseen(session, now) {
  const s = session;
  if (!s || typeof s !== 'object' || s.mode !== 'chat' || !s._normalizer) return false;   // the third door's own facts
  if (s._historyLoaded === true || s._historyNotLoaded != null) return false;   // loaded whole, drawn from its ring, or a reader's cause: their own moments
  if (shownNow(s) || (s._shown && Number(s._shown.endAt) > 0)) return false;   // a showing (now, or its end) is the moment
  if (Number(s._loadedAt) > 0 || Number(s._ringAt) > 0 || Number(s._unseenAt) > 0) return false;   // one stamp, the first
  const at = Number(now) || 0;
  if (!(at > 0)) return false;
  s._unseenAt = at;
  return true;
}

/** WHY a loaded history may NOT be let go at `now` — or null when it may (memo 2's C3 candidate, 主开发 r8894 (4)). The facts in the
 *  order of their cost: not loaded; its harness reads no output ring (`ringOk` — the caller's word off the harness's store: since B-54e3
 *  (主开发 r14378, r14465) every chat store reads its ring; opencode and the ACP stores declare that a live conversation's older cards
 *  are only here — «cards-only-here», never let go); a rebuild in flight; on a page's screen now; off screen for less than the WHOLE floor; a turn
 *  running (the flag a person's send sets in the same turn it is read); a question or a permission waiting (codex's own list too); a QUEUED message — only for a harness whose store does NOT declare
 *  that its ring carries the owed queue record (`ringKeepsQueue`, the caller's word off the store: claude's does, src/chat-ring.js), and
 *  only while the conversation's process lives (B-54e3, 主开发 r14394 M2; a goal's status is no hold, M1: a stored word nothing moves
 *  off «active» at a Stop or an exit, and the goal bar reads the session's own fields); a PAGE attached that did
 *  not say LET_GO_CAP (its attach or its create — the creating page's entry keeps its create's caps; a headless sink is no page). → 'none' | 'not-loaded' | 'harness' | 'rebuild' | 'shown' | 'recent' | 'running' | 'asking' | 'queued' | 'old-page' | 'cards-only-here' | null */
/** the cause of a history nobody looked at on its machine (src/transcript-service.js NOT_LOOKED; the suite holds the two equal) */
const NOT_LOOKED = 'not-looked';
/** Is it RESIDENT past what C3 may keep — a history LOADED whole, or one drawn from its ring that has GROWN more than `margin` past
 *  the weight stamped at its draw (`weight` handed in: lane lg-rewind's count of that conversation) → 'loaded' | 'grown' | null */
function residentKind(session, weight, margin = RING_MARGIN) {
  const s = session;
  if (!s || typeof s !== 'object') return null;
  if (s._historyLoaded === true) return 'loaded';
  if (s._historyNotLoaded != null && s._historyNotLoadedInfo?.readerCause === NOT_LOOKED) return 'loaded';   // row B-0577: not loaded, and yet the copy kept here is drawn WHOLE; no clock asks for it again, so nothing else would end its stay
  // drawn from its ring (not_shown) — or NEVER drawn since the hub started (主开发 r9049: the same growth, from 0): a chat conversation
  // no page attached, whose manager boot-restore made empty and the live feed fills
  const drawn = s._historyNotLoaded === 'not_shown' || (s._historyNotLoaded == null && s.mode === 'chat' && !!s._normalizer);
  if (drawn && (Number(weight) || 0) - (Number(s._ringChars) || 0) > margin) return 'grown';
  return null;
}
function letGoBar(session, now, { floorMs = OFF_SCREEN_FLOOR_MS, ringOk = false, readable = true, weight = 0, margin = RING_MARGIN, ringKeepsQueue = false, cardsOnlyHere = false } = {}) {
  const s = session;
  if (!s || typeof s !== 'object') return 'none';
  if (!residentKind(s, weight, margin)) return s._historyNotLoaded === 'not_shown' ? 'ring-within' : 'not-loaded';
  // B-54e3 (主开发 r14465 (c), r14483): its store says the older cards of a conversation in the live map exist ONLY in the hub's memory
  // (an ACP journal is a ring; nothing reads them back while it lives) — never let go, said by its own word, asked BEFORE the bare harness
  // word (such a store declares no ring reader); the residence words above still win (a conversation holding nothing past its ring)
  if (cardsOnlyHere) return 'cards-only-here';
  if (!ringOk) return 'harness';
  if (!readable) return 'unreadable';   // r8975 (4): its history cannot be read back now (a paired machine away and no copy here)
  if (s._rebuildPromise) return 'rebuild';
  // r8975 (1): AN ATTACH IN ITS WAITS IS A PAGE THAT SHOWS IT — its entry is down (pending) before its awaits, its showing noted after
  if (s.clients && typeof s.clients.values === 'function') for (const c of s.clients.values()) if (c && c.pending === true) return 'attaching';
  if (shownNow(s)) return 'shown';
  const since = offSince(s);
  if (since == null || (Number(now) || 0) - since < floorMs) return 'recent';
  if (mayRun(s) || s._turnState === 'running') return 'running';
  if (askingNow(s)) return 'asking';
  // B-54e3 (主开发 r14394 M2): a QUEUED message — where the ring does not carry the owed queue record through its cut (a rebuild from it
  // could lose the rows of a queue that still holds a message), and only while the process lives (the exit hands the queue back)
  if (!ringKeepsQueue && processLives(s)) { const mm = s._normalizer, q = mm && typeof mm.queueState === 'function' ? mm.queueState() : null; if (Array.isArray(q) && q.length > 0) return 'queued'; }
  if (s.clients && typeof s.clients.entries === 'function') for (const [k, c] of s.clients.entries()) if (!(k && k._headless === true) && !(c && Array.isArray(c.caps) && c.caps.includes(LET_GO_CAP))) return 'old-page';   // a headless creator's sink (an agent's or a job's open) is no page: it hears no frame and holds nothing
  return null;
}

/** THE PASS's PLAN at `now` over the live sessions (an iterable): the histories a hub over `budget` MAY let go, LEAST RECENTLY SHOWN
 *  FIRST (the oldest «off since», then the heavier), and why the pass stops. `weightOf(s)` = its weight (lane lg-rewind's historyCensus
 *  of that one conversation — never a second count); `ringOk(s)` = its harness reads its output ring. The caller lets go ONE AT A TIME,
 *  reads each again right before its act (letGoBar) and recounts the total after it.
 *  THE LAW (主开发 r9049 (1), replacing the held-over stop C3 was taken with): while the RESIDENT total is over the budget the pass lets
 *  go of EVERYTHING it may let go, until the total is within the budget or nothing is left. What may not be let go (shown, running,
 *  asking, attaching, recent, an older page, unreadable, a harness that reads no ring) and what stands at its floor already (drawn from
 *  its ring, within one ring) never stops it from letting go of the rest — on a hub of hundreds of ring-drawn conversations the old
 *  stop let go of none. A window let go loads again when shown, off the loop; the ten-minute floor bounds the churn.
 *  → { order: [session…], loadedChars, heldChars, budget, stop } — `loadedChars` the resident total, `heldChars` what may not be let
 *  go now (the System row and the over line say it); stop: 'off' (budget 0: nothing, today's hub) · 'under' (the resident total is
 *  within the budget) · null (go: `order` is the list — EMPTY when nothing may be let go: the pass ends over and says so) */
function releaseOrder(sessions, now, { budget = HISTORY_BUDGET_DEFAULT, floorMs = OFF_SCREEN_FLOOR_MS, weightOf = () => 0, ringOk = () => false, readable = () => true, margin = RING_MARGIN, ringKeepsQueue = () => false, cardsOnlyHere = () => false } = {}) {
  const cands = [];
  let loadedChars = 0, heldChars = 0;   // r8979 (a): RESIDENT characters — every conversation's weight, loaded whole or drawn from its ring
  for (const s of sessions || []) {
    if (!s || typeof s !== 'object') continue;
    const w = Number(weightOf(s)) || 0;
    loadedChars += w;
    if (letGoBar(s, now, { floorMs, ringOk: !!ringOk(s), readable: readable(s) !== false, weight: w, margin, ringKeepsQueue: !!ringKeepsQueue(s), cardsOnlyHere: !!cardsOnlyHere(s) }) === null) cands.push({ s, w, since: offSince(s), kind: residentKind(s, w, margin) });
    else heldChars += w;
  }
  const out = (stop, order = []) => ({ order, loadedChars, heldChars, budget, stop });
  if (!(budget > 0)) return out('off');
  if (loadedChars <= budget) return out('under');
  cands.sort((a, b) => (a.since - b.since) || (b.w - a.w));
  return out(null, cands.map((c) => c.s));
}

module.exports = { OFF_SCREEN_FLOOR_MS, shownClock, noteShown, noteCreator, noteGone, shownNow, offScreenFor, heldVerdict, factsOf, askingNow, offScreenPart,
  LET_GO_CAP, HISTORY_BUDGET_DEFAULT, RING_MARGIN, budgetOf, budgetWords, floorOf, offSince, noteUnseen, residentKind, letGoBar, releaseOrder, processLives };
