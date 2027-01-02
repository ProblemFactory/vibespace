import { track } from './telemetry-client.js';
import { bootJson } from './boot-splash.js';
import { handOff } from './layout-handoff.js'; // B-46fc part 2: a closed socket's queued saves at the leave (PURE + the driver)
import { cssVarDefault, showToast, showConfirmDialog, storeHeldWords, stripCwdHostLabel } from './utils.js';
import { heldBodyOf, noteStoreHeld, onStoreLift, setScratch } from './store-held.js'; // B-225b: the desktops HELD — the scratch surface, the stale base, the lift
import { t } from './i18n.js';
import { isTransientWindowType, windowTypeCapture, windowTypeRestore } from './window-types.js';
import { listOpenActions, getOpenAction, windowWords } from './window-types.js';   // B-b7c3 (a): a recipe no kind on this page replays any more is SAID (its own line: the one above is an anchor suites read whole)
import { legacyIdFor, onlyRead } from './agent-meta.js';
import { wordlessTitleOf } from '../record-clear.js'; // PURE: the title a layout RECORD keeps for a window drawn from a record's words (lane-redact verify r7)
import { chainSyncKey, ratioDiffers, heldRatio, releaseRatio, withoutMembers, restoreVerdict, displayedPanes } from './chain-layout.js'; // agent browser P7 (§4.6): the sync key carries the layout; the ratio applies in place (unless a local divider drag holds it — v2 verify r1 ①)
import { writerClass, deferKey, deferKeysOf, releaseNext, noteApplied, recordStamp, behindStamp, noteStamp } from './layout-model.js'; // B-4767: the deferred records — one slot per desktop AND writer class, released in arrival order (PURE)
import { becomesPersons, typedWindow, caretBack, lendHeight, ownHeight } from './late-focus.js'; // 主开发 r18941: a window that a person's own press makes is never handed back; r19159: the one a person types in stays in front
import { conversationOf, hostOf, sessionOf, liveSessionOf, isSession, doorSessionOf } from './desktop-record.js'; // PURE (lane layout-stopped-window): the conversation a session entry names — a placeholder's door
import { noteStoppedRows, stoppedWhyFor, stoppedReasonFor, stoppedByPoolFor } from './stopped-why.js'; // lane dead-socket-keeps-chat-meta: a kept stopped session says why — the tile, the resume-all offer
import { resumePaced, unknownRowOf, openedAs } from './resume-pacer.js'; // lane resume-all-paced (L1): a bulk resume never floods the hub — one create in flight; row B-8374: what an open says of its conversation
import { placeOfRow, placeOfWindow, layIn, maxAsTold, snapAsTold, sayInFrame, isFrame } from './window-frame.js'; // row B-b8f0: a window is born in its place; a row whose content is on its way stands as a frame
import { frameHeld, wayBack } from './window-min-size.js'; // the frame for the way back, as a record holds it
import { sessionGivenName } from '../session-name.js'; // THE name ladder's given rungs, for a window laid again (nameRead)
import { restoredHidden } from './view-visibility.js'; // STAGE B (r7043): a saved window held off-screen at its restore says `shown: false` on its first attach (PURE)
import { applyForViewport, arrangementFor, letItGo } from './desktop-record.js'; // THE LAYER LAW's read half (design q-039 P0, §6b item 10): every read site of a record takes this page's subsets of it here (PURE)

// The MEMBERS of a chain (host first) — NOT a sync key (chainSyncKey is): two
// records with the same members differ only in layout and are applied in place.
const membersOf = (c) => ((c && Array.isArray(c.tabs)) ? c.tabs : []).map(String).join(',');
// THE HELD CLOSE (inc-mukeyzpt-lpou): how long a LOCAL close outranks a remote record that still lists the window
// when no save carrying the close has left this client yet — §6b's dirty expiry, the held ratio's RATIO_HOLD_MS.
const CLOSE_HOLD_MS = 60000;
// THE UNSAVED ACT's hold (verify r4 ①): a move / drag / resize witness (`_movedAt` / `_boundsAt`) holds against a record only this
// long after the act (§6b guard 2's expiry: an idle page holds nothing over the server) — the close hold's and the divider's bound
const ACT_HOLD_MS = 60000;
// THE ACK (verify r5 ⑤): a save CARRIES an act only once the server says it READ it (`layout-sync-ack {desktopId, sentAt}`),
// never at the send — a socket that looks open but the server never reads (a restart under it, a wifi drop the browser
// sees late) used to count the save as sent, the reconnect's re-read reversed the act and nothing re-sent it. A server that
// answers no ack at all (an older one) is given this long after the send on an OPEN socket, then today's rule applies
// (stamped at the send) — a skewed pair never hangs; once ONE ack has been seen from this server the fallback is off for good
const ACK_WAIT_MS = 2000;
// THE CLOCK WATCH (verify r5 ①): every hold above is a wall-clock age, and a machine that SLEEPS wakes with the wall clock 20
// minutes ahead while the page ran for none of it — every held witness expired at once, guard 2 dropped the save that was
// pending at the lid-close, the reconnect's re-read reversed the act, nothing said. A tick every CLOCK_TICK_MS; one that
// arrives CLOCK_JUMP_MS late (past its interval) is a sleep: what was held when the page stopped running is re-armed by the
// gap. A minute the page RAN through still expires (an idle page holds nothing over the server).
const CLOCK_TICK_MS = 5000;
const CLOCK_JUMP_MS = 20000;

// Window types that legitimately carry no openSpec (never persisted/synced):
// chat/terminal restore by session identity + get their openSpec async after
// 'created'; the stage placeholder is a stage-only pseudo-window. Each such
// kind declares `persist:false` in the window-type registry (Plugin Ph1) and
// is read here through isTransientWindowType() — the former
// TRANSIENT_WINDOW_TYPES set, now owned by the modules that own the kinds.


// Boot-time scan of NON-ACTIVE desktops' SAVED window states for dead session
// windows (2.331.0, real report "只会批量resume当前desktop里的窗口"): the
// resume-all collector only sees restoreState, and at boot restoreState runs
// for the ACTIVE desktop only — every other desktop's windows are LAZY
// (_savedStates) and replay on first visit, so their interrupted sessions
// never reached the offer. PURE (data in, list out) so the matrix is
// testable: reads restoreState's own aliveness ladder (desktop-record
// liveSessionOf — r9: backendSessionId beats serverSessionId; remote windows
// can never stoppedMatch against LOCAL discovery and are collected from their
// openSpec identity instead).
// A saved window's SESSION NAME (B-ddc0). Its TITLE is `${name} — ${cwd}` (viewSession and the
// attach paths), and every restore branch read that title back as the NAME — a remote window
// always (a stopped remote session never stoppedMatches LOCAL discovery) — so each reload grew the
// name by one " — <cwd>", and a resume carried it into the server's meta (the boot log's
// "Reconnected: agentic-search — AIDev: /path — /path ×8", 2026-08-13). The name is openSpec.name;
// a record without one (an old layout) falls back to the title. Either way a trailing " — <cwd>"
// is the title's suffix, never part of a name — stripping every one also heals an already-grown name.
export function savedWindowName(ws) {
  const cwd = String(ws?.cwd || ws?.openSpec?.cwd || '');
  const spec = ws?.openSpec?.name;
  let name = String(typeof spec === 'string' && spec.trim() ? spec : (ws?.title || ''));
  const tail = cwd ? ' — ' + cwd : '';
  while (tail && name.length > tail.length && name.endsWith(tail)) name = name.slice(0, -tail.length);
  return name;
}

/** A PLACEHOLDER's capture (lane layout-stopped-window): the record entry it stands for — identity, openSpec, title, paths
 *  as the record holds them — with this page's arrangement and tab chain (`winState`, captureWin's own) in place of the
 *  entry's. The record never learns the window was a placeholder here. */
/** The name the person READ on a window: its title without the " — <cwd>" tail — a placeholder's words (savedWindowName prefers
 *  the openSpec's name, which is the conversation's FIRST message; a custom name lives in the title). */
export function titleNameOf(ws) { return titleAlone(ws) || savedWindowName(ws); }
/** …the title's name alone. Its tail is the folder as the list shows it: a folder on another machine has that machine's name before it, in the title or in the entry */
function titleAlone(ws) {
  const cwd = String(stripCwdHostLabel(String(ws?.cwd || ws?.openSpec?.cwd || '')) || '');
  let n = String(ws?.title || '');
  while (cwd && n.length > cwd.length && n.endsWith(cwd)) {
    const at = n.lastIndexOf(' — ', n.length - cwd.length), label = at < 1 ? null : n.slice(at + 3, n.length - cwd.length);
    if (label === null || !(label === '' || /^[^—/]{1,80}: ?$/.test(label))) break;
    n = n.slice(0, at);
  }
  return n.trim();
}
/** THE NAME A WINDOW OF A CONVERSATION HAS WHERE IT IS LAID AGAIN (the owner, 2026-12-29: at the first visit of a desktop its windows stood under other names for some seconds, their first messages). The one
 *  the hub's own row of it was given (`hub`; the ladder: src/session-name.js), else the one its record's title has, which is what the person read. '' = neither: the caller goes on to the hub's list, and to the
 *  recipe last, for one saved before this kept a first message. The person's own rename is the caller's, and comes before */
export function nameRead(ws, hub = null) {
  const given = sessionGivenName(hub ? { ...hub, webuiName: hub.webuiName || (hub.id != null ? hub.name : '') } : null, ''), title = given || (!(ws?.cwd || ws?.openSpec?.cwd) && / — (?:[^—/]{1,80}: ?)?[/~]/.test(String(ws?.title || ''))) ? '' : titleAlone(ws);   // (a title with a folder in it that nothing here names is no name)
  return given || (title === t('History') || title === t('Session') ? '' : title);   // (the words of a window that had no name)
}
/** WHY a placeholder has no press (lane layout-stopped-window r3 — every refusal names why and a next step): 'host' = its machine
 *  is not paired with this hub (the hub's machine list is read and the entry's host is not in it; an unread list claims
 *  nothing), 'gone' = the record names a session of this hub that is gone and no conversation, 'nameless' = it was saved
 *  without its conversation; null = it names one (its press resumes it). */
export function placeholderWhy(entry, hosts) {
  if (conversationOf(entry)) return null;
  const host = hostOf(entry);
  if (host && Array.isArray(hosts) && !hosts.some((h) => h && h.id === host)) return 'host';
  return sessionOf(entry) ? 'gone' : 'nameless';
}
const PLACEHOLDER_PAGE_KEYS = ['winId', 'isMinimized', 'isMaximized', 'preMaxBounds', 'gridBounds', 'zIndex', 'isSnapped', 'preSnapBounds', 'tabChain', 'isTabGuest'];
export function placeholderCapture(entry, winState) {
  const src = JSON.parse(JSON.stringify(entry || {})), page = winState || {}, out = {};
  for (const k of Object.keys(src)) { // the entry's own order (a record diff shows only what moved)
    if (k === 'id' || k === 'z' || k === 'min' || k === 'snap' || k === 'snapBounds') continue; // legacy spellings: the page's canonical ones below
    if (PLACEHOLDER_PAGE_KEYS.includes(k)) { if (k in page) out[k] = page[k]; continue; }
    out[k] = src[k];
  }
  for (const k of PLACEHOLDER_PAGE_KEYS) if (k in page && !(k in out)) out[k] = page[k];
  return out;
}

export function scanStoppedInDesktopStates(data, activeId, live, all, getCustomName) {
  const out = [];
  for (const meta of data?.desktopMeta || []) {
    if (!meta?.id || meta.id === activeId) continue;
    for (const ws of data.desktops?.[meta.id]?.autoSave?.windows || []) {
      if (ws.type !== 'terminal' && ws.type !== 'chat') continue;
      const backend = ws.backend || ws.openSpec?.backend || 'claude';
      const bsid0 = ws.backendSessionId || ws.claudeSessionId || ws.openSpec?.backendSessionId;
      const backendSessionId = bsid0 && bsid0 !== ws.serverSessionId ? bsid0 : null;
      if (!backendSessionId) continue;
      if (liveSessionOf(ws, live)) continue; // the restore's own ladder (desktop-record — r9: one resolution, never a mirror of it)
      const customName = getCustomName?.(backendSessionId);
      // land the resumed window back on ITS desktop at its saved spot
      // …taking the place of its old record entry there (never opened by this page: nothing else removes it —
      // userW inc-mun7qjmw-iksh)
      const winBounds = { gridBounds: ws.gridBounds || null, desktopId: meta.id, winId: ws.winId || ws.id || null };
      const stoppedMatch = all.find((s) => (s.backendSessionId || s.sessionId) === backendSessionId && (s.backend || 'claude') === backend);
      if (onlyRead(stoppedMatch)) continue;   // (its own file is not here: there is nothing to resume, and its window shows what VibeSpace has)
      if (stoppedMatch) {
        out.push({ sessionId: stoppedMatch.sessionId, cwd: stoppedMatch.cwd,
          name: customName || stoppedMatch.name || savedWindowName(ws) || 'Session',
          opts: { backend, backendSessionId, hostId: hostOf(ws) || undefined, winBounds } });
      } else if (hostOf(ws)) {
        out.push({ sessionId: backendSessionId, cwd: ws.cwd || '',
          name: customName || savedWindowName(ws) || 'Session',
          opts: { backend, backendSessionId, hostId: hostOf(ws), winBounds } });
      }
    }
  }
  return out;
}

/** The reconnect's re-read of /api/layouts, when it fails (5xx, a cut socket): retried this many times, this far apart
 *  (× the attempt) — a failed read leaves the page on the stale base the read exists to end (verify r2 ⑥). */
const RESYNC_RETRIES = 3;
const RESYNC_RETRY_MS = 1500;

// B-b7c3 (b): a named preset's words for the windows it could not give back — one part per kind with its count, each true at one and
// at many (主开发 r9056 (1)), null when none
export function presetNotBackWords(n = {}) {
  const parts = [];
  if (n.stopped) parts.push(n.stopped === 1 ? t('1 stopped conversation — resume it from the sidebar') : t('{n} stopped conversations — resume each from the sidebar', { n: n.stopped }));
  if (n.elsewhere) parts.push(n.elsewhere === 1 ? t('1 conversation runs in another terminal — open it from the sidebar when it has ended there') : t('{n} conversations run in another terminal — open each from the sidebar when it has ended there', { n: n.elsewhere }));
  if (n.away) parts.push(n.away === 1 ? t('1 conversation on another machine that is away or no longer runs it') : t('{n} conversations on another machine that is away or no longer runs them', { n: n.away }));
  if (n.gone) parts.push(n.gone === 1 ? t('1 conversation that no longer exists') : t('{n} conversations that no longer exist', { n: n.gone }));
  if (n.unopened) parts.push(n.unopened === 1 ? t('1 window this page can no longer open') : t('{n} windows this page can no longer open', { n: n.unopened }));
  return parts.length ? t('Not given back by this preset: {parts}', { parts: parts.join(' · ') }) : null;
}

class LayoutManager {
  constructor(app) {
    this.app = app;
    this._autoSaveTimer = null;
    this._savedPresets = {};
    this._currentName = null;

    // ── Multi-client sync stability ──
    // _lastRemoteSeq: drop stale/out-of-order broadcasts (server stamps seq).
    // _userDirty: true only after a REAL local input since the last remote
    //   apply — broadcasts are gated on it, so the local timers that fire
    //   while/after applying remote state (captureGridBounds chains, onResize)
    //   can never echo a slightly-different state back (the ping-pong where an
    //   op on one client got undone and replayed).
    // _pointerDown: while the user is mid-drag/resize, inbound remote state is
    //   deferred (the latest PER DESKTOP) and applied on pointerup — remote state
    //   can no longer yank a window out from under an in-progress drag.
    // _pendingRemote: desktopId ('' = the legacy single record) → the latest record PER WRITER CLASS (B-4767: a phone's
    //   record waits under 'phone:' + id beside the desktop record it used to REPLACE — layout-model.js deferKey)
    //   deferred under a gate (the pointer down, or `_restoring` — the apply's 1 s
    //   cooldown and the boot's 5 s). NEVER dropped (lane desktop-move verify r1,
    //   D4): a record dropped here left this client's base of that desktop stale,
    //   and its next save then dropped the window another client had just moved
    //   there — one slot for every desktop lost the HR record of a burst HR, Fin,
    //   Fin, and a record under `_restoring` was dropped outright.
    this._lastRemoteSeq = 0;
    this._userDirty = false;
    this._pendingRemote = new Map();
    // _appliedSeq: desktopId → the newest seq APPLIED for it — a deferred record not newer is dropped at release, never
    //   applied backwards (layout-model.js releaseNext; cleared with `_lastRemoteSeq` on every reconnect)
    this._appliedSeq = new Map();
    // A RECORD NEVER GOES BACKWARDS (lane layout-stale-record-sync): desktopId → the newest server stamp this page APPLIED; a
    // record older than it is never applied (the seq restarts with the socket and the server — the stamp does not)
    this._appliedStamps = new Map();
    this._drainTimer = null;
    this._pointerDown = false;
    // _applying: the SYNCHRONOUS span of a remote apply (and the cached sweep's closes) — a close made inside it is
    //   the record's; one made in the 1 s cooldown after it (`_restoring`) is the USER's (verify r3 ③: noteClosed and
    //   the dirty desks refused every close under `_restoring`, and scheduleAutoSave dropped every user act under it —
    //   a drop, a close, a drag in the second after another client's record landed waited for the next act; a reload
    //   in between undid it). _booting: the boot restore (its 5 s). _bootRestoring: the restore's OWN span (B-c87d — the splash covers the page).
    this._applying = false;
    this._booting = false; this._bootRestoring = false;
    this._lastSentJson = null;
    // THE ACK's ledger (verify r5 ⑤): the saves answered by nothing yet ({sentAt, desks, pending, refused, at: when it left on
    // an open socket}); `_carried` desktop → the sentAt of the last save the server READ for it (actHeld's release);
    // `_serverAcks` once this server has acked anything (the no-ack fallback is then never taken)
    this._unacked = []; this._carried = new Map(); this._serverAcks = false; this._ackTimer = null;
    this._clockLast = Date.now(); this._clockTimer = setInterval(() => this._clockTick(), CLOCK_TICK_MS); this._clockTimer.unref?.(); // THE CLOCK WATCH (verify r5 ①)
    document.addEventListener('pointerdown', () => { this._userDirty = true; this._lastUserInputAt = Date.now(); this._pointerDown = true; }, { capture: true, passive: true });
    document.addEventListener('keydown', () => { this._userDirty = true; this._lastUserInputAt = Date.now(); }, { capture: true, passive: true });
    const flushPending = () => this._flushPending();
    document.addEventListener('pointerup', flushPending, { capture: true, passive: true });
    document.addEventListener('pointercancel', flushPending, { capture: true, passive: true });
    // A PAGE THAT LEAVES TAKES ITS LAST CHANGE WITH IT (B-46fc): a reload, a closed tab, a phone's app switch — the save the
    // debounce still holds goes at once (_flushOnLeave)
    if (typeof window !== 'undefined') window.addEventListener?.('pagehide', () => this._flushOnLeave('pagehide'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this._flushOnLeave('hidden'); });
    // B-46fc part 2: then what a CLOSED socket still queues leaves by its own road (registered after the flush: it runs after it)
    if (typeof window !== 'undefined') window.addEventListener?.('pagehide', () => this._handOffQueued('pagehide'));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this._handOffQueued('hidden'); });
    // Server restart resets its seq counter — reset ours on every reconnect; and a RECONNECT re-reads the layout
    // (§6b guard 9, lane desktop-move verify r1 D2): what other clients wrote during the outage never arrives
    // by broadcast. 250 ms after the open — the sends queued during the outage have left first.
    this._connects = 0;
    // a socket that DIED answers nothing more: the saves it carried are owed by nobody (their acts stay held — `_carried` is
    // untouched — and the re-send after the re-read carries them again); one queued while down (`at` null) has not left
    app.ws.onStateChange((connected) => { if (!connected) { this._lastSentJson = null; this._unacked = this._unacked.filter((s) => s.at == null); } if (connected) { this._clockTick(); this._lastRemoteSeq = 0; for (const s of this._unacked) if (s.at == null) s.at = Date.now(); if (this._connects++ > 0) setTimeout(() => this._resyncFromServer(), 250); } }); // a save queued while down LEAVES now (ws.js flushes right after the handlers): its no-ack clock starts here (verify r5 ⑤)
    app.ws.onStateChange((connected) => { if (connected) this._appliedSeq.clear(); }); // the server's seq restarts with the socket (guard 1)
    // B-225b (R4): the desktops are read again — a scratch surface loads them (the page's own boot load); an open page re-reads
    // through the existing guards (its stale base released, an act younger than a minute rides, an older one counted and said)
    this._scratch = null;
    this._offLayoutsLift = onStoreLift('layouts.json', () => this._onLayoutsLift());

    // THE BASE (lane layout-stale-record-sync): this page's own write stored — its stamp is the base of the next one
    app.ws.onGlobal((msg) => { if (msg.type === 'layout-sync-ack' && msg.updatedAt) this.app.desktopManager?.noteStamp?.(msg.desktopId, msg.updatedAt); });
    // Listen for state sync from other clients
    app.ws.onGlobal((msg) => {
      if (msg.type === 'layout-sync-ack') { this._onLayoutAnswer(msg.desktopId, msg.sentAt, { refused: false }); return; } // the server READ a save (verify r5 ⑤)
      if (msg.type === 'layout-sync-refused') { this._onLayoutAnswer(msg.desktopId, msg.sentAt, { refused: true }); return; } // …or refused one: that desktop's acts stay held (the desktop manager reconciles + re-sends)
      if (msg.type === 'layout-held') { this._onLayoutHeld(msg); return; } // …or refused BY NAME: the desktops are held (B-225b)
      if (msg.type !== 'layout-sync') return;
      if (this._scratch) return; // B-225b: a scratch surface applies no record — its desktops come with its own boot load
      if (msg.seq) {
        if (msg.seq <= this._lastRemoteSeq) return; // stale echo — never re-apply older state
        this._lastRemoteSeq = msg.seq;
      }
      this.app.desktopManager?.noteHeard?.(msg.state); // …and its windows are no births of this page's, whenever it is laid (_unsentBirth)
      msg.receivedAt = Date.now(); // a record knows nothing this page did after this instant (the held move, verify r2)
      // under a gate: DEFERRED per desktop, applied once the gate opens — never dropped (§6b guard 3); and while records
      // still wait (the drain after a pointerup), a new one joins them: applied after them, never before an older one
      // (B-4767: a phone record applied live there made the desktop record still waiting older than the newest applied)
      if (this._restoring || this._pointerDown || this._pendingRemote.size) { this._deferRemote(msg); return; }
      this._handleRemoteSync(msg);
    });
  }

  /** The pointer came up: the records deferred under it are applied after the drop's own snap/capture timers
   *  (250 ms) have settled. */
  _flushPending() {
    this._pointerDown = false;
    if (this._pendingRemote.size) this._drainDeferred(300);
  }

  /** A record that landed under a gate waits under its DESKTOP's key PER WRITER CLASS (the latest per desktop and class
   *  wins; a burst for several desktops keeps one each; a phone record never replaces the desktop record before it —
   *  B-4767). Under the apply / boot gate the drain polls until the gate opens; under the pointer, the pointerup
   *  drains; a drain already armed is kept (a record joining the pointerup's 300 ms never shortens it). */
  _deferRemote(msg) {
    this._pendingRemote.set(deferKey(msg), msg);
    if (!this._pointerDown && !this._drainTimer) this._drainDeferred(200);
  }

  /** Apply the deferred records ONE per tick, lowest seq first, each only when neither gate is up (an apply of
   *  the desktop on show raises `_restoring` for 1 s — the next record waits for it): a desktop record and the
   *  phone record after it both apply, in arrival order, each under its own law; one not newer than what was
   *  applied for its desktop meanwhile is dropped (layout-model.js releaseNext). */
  _drainDeferred(delayMs) {
    if (this._drainTimer) clearTimeout(this._drainTimer);
    this._drainTimer = setTimeout(() => {
      this._drainTimer = null;
      if (!this._pendingRemote.size || this._pointerDown) return; // the pointerup drains
      if (this._restoring) { this._drainDeferred(200); return; }
      const { next, drop } = releaseNext(this._pendingRemote, this._appliedSeq);
      for (const k of drop) this._pendingRemote.delete(k);
      if (next) { this._pendingRemote.delete(next[0]); this._handleRemoteSync(next[1]); }
      if (this._pendingRemote.size) this._drainDeferred(200);
    }, delayMs);
  }

  /** A RECONNECT RE-READS THE LAYOUT (lane desktop-move verify r1, D2 — §6b guard 9): layout records are a
   *  broadcast-only mirror, and every other such mirror (settings, user state, tasks, statuses) is re-fetched on
   *  reconnect (app.js). Without this a client's held records stayed at what it last saw before the outage, and
   *  its next save wrote that base over whatever arrived meanwhile — one window another client had opened was
   *  wiped (two are the belt's). Each desktop's record is taken exactly as a broadcast would be (the gates defer
   *  it): the desktop on show is applied — positions, creates, a remote move, and a close ONLY of a window the
   *  wire base listed (one the wire never listed is this client's own unsent change and stays) — the others
   *  cached; the meta follows. */
  async _resyncFromServer(attempt = 0) {
    if (this._scratch) return; // B-225b: a scratch surface re-reads nothing — its lift is its own boot load (_onLayoutsLift)
    if (attempt === 0) { this._clockTick(); if (this._resyncing) return; this._resyncing = true; } // ONE read in flight (verify r3 ④: a held save re-asks it); a wake is noticed first (verify r5 ①)
    const startedAt = Date.now(); // the read covers every broadcast that landed BEFORE it was asked (verify r2 ⑤)
    let data = null;
    try {
      const res = await fetch('/api/layouts');
      if (res.ok === false) {
        // B-225b (R4, R7): the desktops HELD — refused by name. The page goes on its STALE BASE in SILENCE (no toast — the ONE
        // strip says the hold once it is past its silent rungs): its saves are held, the lift's word re-reads (_onLayoutsLift)
        let b = null;
        try { b = await res.json(); } catch { b = null; }
        const h = heldBodyOf(b);
        if (h) {
          this._resyncing = false; this._resyncStale = true;
          noteStoreHeld(h);
          try { window.__vsOp?.('layout-resync-held', { rung: h.rung || null }); } catch { }
          return;
        }
        throw new Error('HTTP ' + res.status);
      }
      data = await res.json();
      if (!data || typeof data !== 'object') throw new Error('not a layout document');
    } catch (err) {
      // a failed read leaves the page on the stale base the read exists to end — its next save would write that base
      // over what arrived during the outage (one window is below the belt): retry, bounded; then say so (verify r2 ⑥)
      if (attempt < RESYNC_RETRIES) { setTimeout(() => this._resyncFromServer(attempt + 1), RESYNC_RETRY_MS * (attempt + 1)); return; }
      console.warn('[layout-sync] the reconnect re-read of /api/layouts failed; this page keeps its last records', err);
      try { window.__vsOp?.('layout-resync-failed', { attempts: attempt + 1 }); } catch { }
      // THE STALE BASE (verify r3 ④): until a read succeeds this page's records are older than the server's — a save
      // from them would write that base over what arrived during the outage (the D2 class; below the belt after a
      // restart). Saves are HELD (_doAutoSave re-asks the read); the user is told once per episode.
      this._resyncing = false;
      this._resyncStale = true;
      if (!this._staleTold) { this._staleTold = true; showToast(t('The layout could not be re-read after reconnecting — window changes on this page are held until it can be'), { type: 'warn', duration: 10000 }); }
      return;
    }
    this._resyncing = false;
    const wasStale = this._resyncStale;
    this._resyncStale = false; this._staleTold = false;
    const expired = wasStale ? this._expiredHeldActs() : 0; // counted BEFORE the applies prune the expired witnesses (verify r4 ④)
    const dm = this.app.desktopManager;
    const active = dm?.activeDesktopId;
    const meta = Array.isArray(data.desktopMeta) && data.desktopMeta.length ? data.desktopMeta : undefined;
    // THE RE-READ'S HORIZON (verify r3 ②): the answer knows nothing this page did after it was ASKED, and nothing whose
    // save has not left on an open socket — a drop made while the read was in flight, or while disconnected with its
    // save queued, is held over the answer and re-sent (stamped at the answer, the read reversed the move and the
    // apply's dirty clear swallowed its save — r2 ① one layer up)
    const receivedAt = Math.min(startedAt, this._movesSentAt ?? 0);
    // A record still DEFERRED for the same desktop (verify r2 ⑤): one received before the read was asked is older
    // than the read — dropped, never applied after it (it used to drain a stale record over the fresh one); one
    // received while the read was in flight may be newer than what the read saw — it stays and supersedes the
    // read's record for that desktop (a per-desktop record is whole). A PHONE record still deferred (B-4767) is not
    // whole: one received before the read was asked is in the read — dropped; one received after stays and applies
    // after the read's record (lower seq first: the read's has none).
    const take = (msg) => {
      const key = msg.desktopId || '';
      const phoneKey = deferKeysOf(key)[1], phonePend = this._pendingRemote.get(phoneKey);
      if (phonePend && (phonePend.receivedAt || 0) < startedAt) this._pendingRemote.delete(phoneKey);
      const pend = this._pendingRemote.get(key);
      if (pend && (pend.receivedAt || 0) >= startedAt) return;
      if (this._restoring || this._pointerDown) this._deferRemote(msg); // replaces the older deferred record
      else { this._pendingRemote.delete(key); this._handleRemoteSync(msg); }
    };
    let n = 0;
    const desktops = dm && data.desktops && typeof data.desktops === 'object' ? data.desktops : {};
    // the desktop on show LAST: a window that left it for another desktop during the outage is then found in that
    // desktop's freshly cached record and MOVED there (adoptRemoteMove), not closed
    const order = Object.entries(desktops).sort(([a], [b]) => (a === active) - (b === active));
    for (const [id, d] of order) {
      if (id === '__stage__' || !d?.autoSave || !Array.isArray(d.autoSave.windows)) continue;
      dm?.noteHeard?.(d.autoSave);
      take({ type: 'layout-sync', desktopId: id, state: d.autoSave, resync: true, receivedAt, desktopMeta: id === active ? meta : undefined, ...(Array.isArray(d.dupsLeft) ? { dupsLeft: d.dupsLeft } : {}) }); n++; // r3 F: the hub's dedup trace
    }
    if (!dm && Array.isArray(data.autoSave?.windows)) { take({ type: 'layout-sync', state: data.autoSave, resync: true, receivedAt }); n++; }
    try { window.__vsOp?.('layout-resync', { desktops: n }); } catch { }
    if (wasStale && this._userDirty) this.scheduleAutoSave(); // the save held on the stale base goes out on the fresh one (verify r3 ④)
    // THE STALE RELEASE (verify r4 ④): an act held past ACT_HOLD_MS / CLOSE_HOLD_MS is not kept — the fresh records are not
    // held off by an expired witness and no save carries it (§6b guard 2's expiry) — the page followed the server above;
    // the stale toast promised "held until it can be", so the ones that were not are counted and SAID, once
    if (expired) showToast(t('The layout was re-read — window changes made on this page more than a minute ago were not kept ({n})', { n: expired }), { type: 'warn', duration: 10000 });
  }

  /** THE STALE RELEASE's count (verify r4 ④): the acts this page held on its stale base that are past their hold — a
   *  move / drag / resize / group witness no save the server read has carried, or the birth of a window it never heard of, older than ACT_HOLD_MS, a held close older
   *  than CLOSE_HOLD_MS. Asked before the re-read's records apply. What it counts it RETIRES (verify r5 ④): an expired
   *  witness holds nothing, but left on the window it was counted — and toasted — again at the NEXT stale release. */
  _expiredHeldActs() {
    const now = Date.now();
    let n = 0;
    for (const [, w] of this.app.wm.windows) {
      const t = Math.max(w._movedAt || 0, w._boundsAt || 0, w._chainAt || 0), born = this._birthOf(w), untold = born > 0 && now - born > ACT_HOLD_MS;
      if (untold) w._bornAt = 0; // a window opened here that the hub never heard of: the next record of another page takes it
      if (!(t > this._carriedAt(w._desktopId) && now - t > ACT_HOLD_MS)) { if (untold) n++; continue; }
      n++; w._movedAt = 0; w._boundsAt = 0; w._chainAt = 0; // counted once: said, then gone
    }
    for (const [id, h] of this._heldCloses || []) if (now - h.at > CLOSE_HOLD_MS) { n++; this._heldCloses.delete(id); }
    return n;
  }

  _handleRemoteSync(msg) {
    noteApplied(this._appliedSeq, msg); // the newest record applied for its desktop: an older one still deferred never lands after it (B-4767)
    this._clockTick(); // a record after a sleep: the held acts are re-armed BEFORE it is judged against them (verify r5 ①)
    const dm = this.app.desktopManager;
    // A RECORD NEVER GOES BACKWARDS (lane layout-stale-record-sync, §6b guard 11): one older than the newest this page applied
    // for its desktop (a deferred broadcast from before a sleep, after the wake's re-read) is not applied; a newer one is the
    // base of this page's next write of that desktop
    if (behindStamp(this._appliedStamps, msg)) { try { window.__vsOp?.('layout-sync-behind', { desk: msg.desktopId || '', at: recordStamp(msg) }); } catch { } return; }
    noteStamp(this._appliedStamps, msg.desktopId, recordStamp(msg)); dm?.noteStamp?.(msg.desktopId, recordStamp(msg));
    // Bar heights are GLOBAL chrome riding PER-DESKTOP states — apply them
    // BEFORE the desktop gate (2.252.2, adversarial-review catch): a client
    // viewing another desktop used to only CACHE the broadcast, so its bars
    // kept the old size; its next desktop switch then captured that stale
    // size and broadcast it back, erasing the first client's resize (and its
    // localStorage) fleet-wide — a residual snap-back route after 2.252.1.
    // The bars are CHROME (the layer law): a desktop-class record's, on a desktop page — a phone's bars are its own.
    const bars = msg.state ? applyForViewport(this._viewport(), msg.state, { source: 'remote', writer: writerClass(msg) }).chrome : null;
    if (bars) {
      if (bars.taskbarHeight) this._applyTaskbarHeight(bars.taskbarHeight);
      this._applyToolbarState(bars);
    }
    const receivedAt = msg.receivedAt ?? Date.now(); // THE HELD MOVE (verify r2): a record cannot know a move this page made after it arrived (a re-read's horizon may be 0: a page that never saved — verify r3 ②)
    if (dm && msg.desktopId) {
      // Desktop-aware: only apply if it's for our active desktop
      if (msg.desktopId !== dm.activeDesktopId) {
        // Cache state for non-active desktop — through the desktop manager: a window this client still holds
        // (hidden) that the record's sender REMOVED is closed here now, never shown again by the next switch
        // (inc-mukeyzpt-lpou, the parked second client)
        dm.cacheRemoteState(msg.desktopId, msg.state, { receivedAt, dupsLeft: msg.dupsLeft });
        dm._renderSwitcher(); // update window counts
        return;
      }
    }
    // THE SECOND BELT (§6b guard 10): a record a PHONE wrote is membership + content on a desktop — never its z, boxes,
    // maximize / minimize / snap or sidebar (an old phone bundle still captures them off its own full-screen box); an
    // unstamped record (an old sender) is a desktop's, as before. LIVE only: the stamp names the WRITER, it never means
    // "ignore this record's arrangement" — a phone's record carries the held desktop arrangement verbatim (belt 1), so a
    // RE-READ (the reconnect / outage resync, like the boot) takes it whole: it is the truth on disk and the page's own
    // newer acts are kept by the held-act witnesses (phone-arrangement-verify F1: the re-read dropped another desktop's
    // drag and this page's next save wrote its stale boxes over it, on disk and on that desktop). The layer law's table
    // says it (desktop-record.js applyForViewport): a desktop takes a live phone record's MEMBERSHIP only.
    this._applyRemoteState(msg.state, { closeOnlyWired: !!msg.resync, receivedAt, writer: writerClass(msg), dupsLeft: msg.dupsLeft }); // THE ONE writer predicate — the deferred slot's too (layout-model.js)
    if (dm && msg.desktopId) {
      dm.noteWire(msg.desktopId, msg.state); // the record this desktop was last seen as on the wire
      // …and the held record of the desktop on show follows it (the view's base: the next save merges the page's
      // windows onto it; a window a held close removed never comes back through it; a window the apply kept is read back
      // in its place and its group — r4 J, desktop-manager keptRecord)
      dm.cacheShownState?.(msg.desktopId, msg.state);
    }
    if (msg.desktopMeta && dm) dm.updateFromMeta(msg.desktopMeta);
  }

  // Apply remote state: diff against local windows, update only what changed
  _applyRemoteState(state, { closeOnlyWired = false, receivedAt = Date.now(), writer = null, dupsLeft = null } = {}) {
    if (!state) return;
    // THE LAYER LAW's read half (§6b item 10): this page's subsets of the record — a phone takes the membership and a
    // desktop's minimize (guard 5), never its sidebar, bars, grid or boxes (inc-mv8l2frb-xkqm); a desktop takes no live
    // phone record's arrangement or chrome (guard 10)
    const layers = applyForViewport(this._viewport(), state, { source: 'remote', writer });
    // …and THE RECORD THIS PAGE HELD for the desktop on show (the apply runs before it takes the new one — cacheShownState): a live
    // phone record gives a desktop no box, so a row it names that this page has not drawn yet is built at the row's OWN box from here
    // (lane phone-resume-keeps-layout r4 — the r3 acceptance's tile twin: a switch whose session read was still out built the phone's
    // resumed row at this desktop's default box and its next save wrote it over the row's); a phone's own record arranges nothing
    const heldRec = this.app.isMobile ? null : this.app.desktopManager?._savedStates?.get?.(this.app.desktopManager.activeDesktopId);
    const held = heldRec ? applyForViewport(this._viewport(), heldRec, { source: 'boot' }) : null;
    this._restoring = true;
    this._applying = true;
    let heldKept = false; // a local divider drag kept over the record (v2 verify r1 ①) — re-sent once below
    let heldClosed = false; // a window THIS client closed, still listed by the record (inc-mukeyzpt-lpou) — the close is re-sent once below
    let heldMoved = false; // a window THIS page moved AFTER the record arrived (verify r2) — kept where the user put it, the move re-sent once below
    let keptShown = false; // a window THIS page shows that the record let go as a duplicate (r3 F, the hub's trace) — kept, listed again below
    let standing = new Set(); // a window THIS page shows that stands under its own id for a row it cannot build (B-1d87) — never closed by this record
    const keptIds = []; // …which (r4 J: kept in its place and its group)
    const heldIds = (state.windows || []).map((rw) => rw.winId || rw.id).filter((id) => this._closeHeld(id));
    // THE HELD CHAIN ACT (stage-blank verify r5): a tab this user tore off / merged / moved in its strip here that no record
    // has AGREED with yet — the record's chains and that window's entry are older than the act (_heldChainIds)
    const heldChain = new Set(this._heldChainIds(state));
    const chainHeld = (tabs) => Array.isArray(tabs) && tabs.some((id) => heldChain.has(String(id)));
    let typed = null;
    try {
      typed = this._typed();   // …read before anything of the record is laid
      // Grid (a desktop's arrangement)
      const grid = layers.arrangement && layers.arrangement.grid;
      if (grid) {
        const cur = this.app.wm.grid;
        if (!cur || cur.rows !== grid.rows || cur.cols !== grid.cols) {
          this.app.wm.setGrid(grid.rows, grid.cols);
        }
      }
      // Sidebar (chrome)
      const chrome = layers.chrome;
      if (chrome && chrome.sidebarOpen !== undefined && chrome.sidebarOpen !== this.app.sidebar.isOpen) {
        this.app.sidebar.toggle(chrome.sidebarOpen);
      }
      // Taskbar height
      if (chrome && chrome.taskbarHeight) {
        this._applyTaskbarHeight(chrome.taskbarHeight);
      }
      if (chrome) this._applyToolbarState(chrome);
      // Windows: update existing, create missing, close removed
      if (state.windows) {
        const remoteIds = new Set();
        // THE PAGE'S WINDOW STANDS, AND THE RECORD KEEPS ONE ROW (B-1d87 — desktop-manager takeRowsShown): a row this page cannot build
        // ONLY because a window of its own shows that conversation, unlisted, takes that window — re-keyed (its view, composer and draft
        // stand; the rows below place it like any window the record lists); under a held act the window stands in the row's place
        const shownBy = this.app.desktopManager?.takeRowsShown?.(this.app.desktopManager?.activeDesktopId, state, {
          held: (w) => this.heldActOf(w, receivedAt, state), rowHeld: (id) => heldIds.includes(id) });
        standing = new Set((shownBy?.stands || []).map(([w]) => String(w)));
        // A COPY THIS PAGE CANNOT BUILD IS A GHOST FROM THE MOMENT THE RECORD NAMES IT (r5 O): a row whose conversation this page
        // already shows in another window is never built here (its open would raise that other window) — nor waited for
        const ghostRows = new Set(this.app.desktopManager?.copiesOf?.(this.app.desktopManager?.activeDesktopId, state) || []);
        for (const rw of layers.membership.windows) { // the entries' workspace fields — their arrangement is `a`
          const winId = rw.winId || rw.id;
          remoteIds.add(winId);
          const win = this.app.wm.windows.get(winId);
          const a = arrangementFor(layers, rw) || (!win && held ? arrangementFor(held, rw) : null); // this page's arrangement of the entry (null: none — a live phone record on a desktop; a row not drawn yet takes the held record's, r4)
          if (!win && ghostRows.has(String(winId))) continue; // a copy this page cannot build (r5 O — desktop-manager copiesOf): never built here
          if (win && win._endedFork) continue; // 主开发 r13556 / r13564: a row for an ENDED FORK's window was written before its end (a record in flight, an older page's) — nothing of it applies: never rebuilt as the conversation its row names (the dead view's re-key), the window kept as it is
          // a window whose chain act is held: the record's entry for it (its box = its OLD frame's) is older than the act —
          // skipped whole, the act re-sent below (stage-blank verify r5)
          if (win && heldChain.has(String(winId))) { heldClosed = true; continue; }

          if (!win) {
            // THE HELD CLOSE (inc-mukeyzpt-lpou): this client closed it and no save carrying that close has left
            // yet — the record is OLDER than the close; it never re-creates the window (the close goes out below)
            if (heldIds.includes(winId)) { heldClosed = true; continue; }
            // Window doesn't exist locally — create it
            this._createRemoteWindow(rw, { arrangement: a });
            continue;
          }
          // A PLACEHOLDER (lane layout-stopped-window) stands for the record's entry: a NEW recipe for it (an openSpec it lacked, or
          // another session — the resumed window's create answered on its page) is built in place; the SAME recipe is why this page
          // shows a placeholder (a dead attach, no transcript here) — it keeps it, holding the newest entry
          if (win._placeholderOf) {
            const was = win._placeholderOf.openSpec, now = rw.openSpec;
            if (now && (!was || was.action !== now.action || (was.serverId || null) !== (now.serverId || null) || (was.backendSessionId || null) !== (now.backendSessionId || null))) {
              // …in ITS place on this page (lane phone-resume-keeps-layout r3 — a phone's resume re-opens the row and its record names the
              // live session with no box for a desktop: the live window took this desktop's DEFAULT box and the next save wrote it over
              // the row's): the record's box for this page (`a`), else the tile's own
              const at = this._placeAgain(win, a);
              this._dropPlaceholder(win); this._createRemoteWindow(rw, { arrangement: a, ...at });
              continue;
            }
            win._placeholderOf = { ...win._placeholderOf, ...JSON.parse(JSON.stringify(rw)) };
          } else if (this._deadFor(win, rw.openSpec)) {
            // EVERY OPEN PAGE FOLLOWS A ROW'S RE-KEY (lane phone-resume-keeps-layout r2, N2 — the r1 acceptance: a resume re-opens its row
            // under the row's id, and a page that already showed the row as a DEAD view kept it and wrote the dead recipe back over the
            // live one): rebuilt in place from the record — the apply's own close, as the row's re-opening (nothing owed, no evidence)
            // …in ITS place on this page: the record's box for this page (`a`), else — a phone's record carries none for a desktop —
            // the dead view's own (the row's, on this page); an attach builds its window at once: placed now, never first at a default box
            const at = this._placeAgain(win, a);
            this.app.desktopManager?.reopenRow?.(win.id); this.app.wm.closeWindow(win.id); this._createRemoteWindow(rw, { arrangement: a, ...at });
            continue;
          }
          // THE HELD MOVE (verify r2): this page moved the window AFTER the record arrived (a drop on a preview at
          // the very pointerup the record waited for) — the record cannot know it; nothing of its entry applies,
          // and the move goes out once more below. (r1's move-in below re-adopted the window onto the desktop the
          // user had just dragged it off, and the apply's dirty clear swallowed the move's own save.)
          if (this.actHeld(win._movedAt, receivedAt, win)) { heldMoved = true; continue; }
          // A REMOTE MOVE IN (lane desktop-move verify r1, D4): the record of the desktop on show lists a window
          // this client holds on ANOTHER desktop — another client moved it here. It is moved here, not left
          // where it was: the source desktop's record (sent right after the target's) would otherwise CLOSE it
          // below, and that close became evidence that lost the window on the server.
          this.app.desktopManager?.adoptRemoteMove?.(win, win._desktopId, { to: this.app.desktopManager.activeDesktopId, rec: { ...rw, ...a } });
          // THE HELD GEOMETRY (verify r2 ⑩; the held move's twin for a drag / a resize on the desktop on show): the
          // user's own drag or resize ended AFTER this record arrived (`_boundsAt`, stamped by window.js at the
          // pointerup) — the record's box, maximize and minimize are older than it; skipped, and re-sent below
          // (guard 3 applied the deferred record at the pointerup and snapped the window back where the other
          // client last saw it, and the apply's dirty clear swallowed the drag's own save)
          const heldGeom = this.actHeld(win._boundsAt, receivedAt, win);
          if (heldGeom) heldMoved = true;
          // 主开发 r13606 S3: a window in a live group that holds an ENDED FORK's window is this page's own arrangement until the person moves it
          const inEndedGroup = !!win._tabChain && Array.isArray(win._tabChain.tabs) && win._tabChain.tabs.some((m) => !!this.app.wm.windows.get(m)?._endedFork);

          // Update gridBounds. Epsilon must exceed the px-rounding drift:
          // _captureGridBounds derives fractions from INTEGER offsetLeft/Width,
          // so apply→recapture can differ by up to ~0.5px/viewport (0.0004 at
          // 1280w) — the old 0.0001 epsilon saw that as a "change" and clients
          // with different viewport sizes re-broadcast forever (ping-pong).
          // 0.002 ≈ 2-4px: below any real move, above all rounding noise.
          if (a && a.gridBounds && !heldGeom && !inEndedGroup) { // a phone's record moves no box on a desktop, a phone takes none (guard 10)
            const EPS = 0.002;
            const changed = !win.gridBounds
              || Math.abs(win.gridBounds.left - a.gridBounds.left) > EPS
              || Math.abs(win.gridBounds.top - a.gridBounds.top) > EPS
              || Math.abs(win.gridBounds.width - a.gridBounds.width) > EPS
              || Math.abs(win.gridBounds.height - a.gridBounds.height) > EPS;
            if (changed) {
              win.gridBounds = a.gridBounds;
              this.app.wm._applyGridBounds(win); // once, with its view told (B-b8f0: a second lay 150 ms behind took back what the person had moved meanwhile)
            }
          }
          // z-index: only apply if remote z is higher (local focus wins)
          const z = a ? (a.z || a.zIndex || 0) : 0;
          const localZ = parseInt(win.element.style.zIndex) || 0;
          if (z > localZ) {
            win.element.style.zIndex = z;
            if (z >= this.app.wm.zIndex) this.app.wm.zIndex = z + 1;
          }
          if (a && !heldGeom && !inEndedGroup) {
            // maximize (a desktop's — a phone's subset carries the minimize alone, guard 5)
            if ('isMaximized' in a) maxAsTold(this.app.wm, win, a);
            // minimize/restore
            const isMin = a.min ?? a.isMinimized ?? false;
            // the phone's window ON SHOW is its own (guard 10): a record minimizing it does not take it off this screen
            if (isMin && !win.isMinimized && !(this.app.isMobile && win.element.classList.contains('window-active'))) this.app.wm.minimize(win.id);
            if (!isMin && win.isMinimized) this.app.wm.restore(win.id);
            // snap state (a desktop's)
            if ('isSnapped' in a) snapAsTold(this.app.wm, win, a);
          }
          // file explorer navigation sync (host first — path is host-relative)
          const rwHost = rw.explorerHost || '';
          win._explorer?.follow(rwHost, rw.explorerPath || '');
        }
        // Close windows that exist locally but not remotely
        // Only close windows belonging to the active desktop (other desktops' windows are hidden)
        const activeDesk = this.app.desktopManager?.activeDesktopId;
        for (const [id] of this.app.wm.windows) {
          if (!remoteIds.has(id)) {
            const win = this.app.wm.windows.get(id);
            if (activeDesk && win?._desktopId && win._desktopId !== activeDesk) continue;
            if (standing.has(String(id))) continue; // B-1d87: it stands for a row of this record under its own id — never closed by it
            // Windows without an openSpec can't have been replayed remotely —
            // e.g. a createSession window still waiting for its 'created' reply.
            // Closing it here would KILL the just-created session.
            if (!win?._openSpec && !win?._placeholderOf) continue; // …a placeholder is the record's entry: it leaves with it
            if (win?._endedFork) continue; // 主开发 r13553 F1: an ENDED FORK's window is in no record (the capture leaves it out) — another page's record never closes it here; the page that saw the end keeps it until the person closes it
            // THE HELD MOVE (verify r2): this page moved the window HERE after the record arrived — it stays
            if (this.actHeld(win._movedAt, receivedAt, win)) { heldMoved = true; continue; }
            // A WINDOW BORN AFTER THE RECORD ARRIVED (2.369.199 integration): a record deferred under a gate — the boot's 5 s
            // `_restoring` since lane desktop-move — drained over the windows this page opened meanwhile and closed them (a phone's
            // first Channels window vanished 12 ms after it opened). The record cannot know a window younger than itself.
            if (win._bornAt > receivedAt) { if (this._unsentBirth(win)) heldMoved = true; continue; }
            // …NOR ONE THE HUB HAS NOT HEARD OF YET (主开发 r18848): opened here, and the other page's record landed before this page's own save was read. A birth is held as a move is:
            // the window went at once and in silence, with the save that would have told of it
            if (this._unsentBirth(win)) { heldMoved = true; continue; }
            // A REMOTE MOVE OUT (lane desktop-move verify r1, D4): another desktop's held record — the target's,
            // which arrives first — lists it: it moved there. Moved, never closed (a close here made 'closed'
            // evidence and the next save of the target dropped it on the server).
            if (this.app.desktopManager?.adoptRemoteMove?.(win, activeDesk)) continue;
            // a reconnect's re-read closes only what the WIRE listed: a window the wire never listed for this
            // desktop is this client's own change, not sent yet (its save left the queue an instant ago)
            if (closeOnlyWired && !this.app.desktopManager?.wireListed?.(activeDesk, id)) continue;
            // WHO IS LOOKING IS A FACT ABOUT THE PAGE (r3 F, inc-mw1ogdno-5jny): a window this page SHOWS that another page's dedup
            // wrote away (the hub's trace names it) is never closed by the record — kept, and the next save lists it again
            if (this.app.desktopManager?.keepsShown?.(win, activeDesk, dupsLeft)) { keptShown = true; keptIds.push(String(id)); continue; }
            this.app.wm.closeWindow(id);
          }
        }
        // A KEPT WINDOW KEEPS ITS PLACE (r4 J): the record is read as it was before the dedup — the kept window back in its row and
        // in its group (desktop-manager keptRecord, the hidden road's own reading) — so the chain sync below breaks nothing of it
        if (keptIds.length) state = this.app.desktopManager?.keptRecord?.(activeDesk, state, keptIds) || state;
        // A PAGE'S VIEW OF A DESKTOP IS THE RECORD (r4 I): a row this page carries and does not build (a kept copy) is a member of
        // the record's groups in what it writes, never one it shows — the record's groups read without it
        const ghosts = this.app.desktopManager?.ghostsOf?.(activeDesk, state) || [];
        if (ghosts.length) state = { ...state, windows: state.windows.map((rw) => (rw && rw.tabChain && Array.isArray(rw.tabChain.tabs) && rw.tabChain.tabs.some((m) => ghosts.includes(String(m))) ? { ...rw, tabChain: withoutMembers(rw.tabChain, ghosts) || undefined } : rw)) };

        // Sync tab chains from remote state. THE KEY CARRIES THE LAYOUT
        // (agent browser P7, §4.6's named trap): `tabs.join(',')` alone read a
        // remote tabs→split flip of the same tabs as "unchanged" — a silent
        // state fork. chainSyncKey = members + strip order + layout + the side
        // cut + pair (split tabs v2); the RATIO is applied in place on a
        // structural match (a rebuild for a divider drag would re-parent two
        // live views). A key that differs while the MEMBERS (and the host) are
        // the same — a reorder, a cross-side move, a per-side switch, a swap, a
        // split / unsplit — is applied IN PLACE too (applyChainRecord: no
        // re-parenting, `active` stays this client's); only a membership or
        // host change rebuilds the chain.
        const remoteChains = new Map(); // key -> { tabs, active, layout, split, order }
        const remoteByMembers = new Map(); // tabs.join(',') -> key
        for (const rw of state.windows) {
          if (!rw.tabChain || rw.isTabGuest) continue;
          // a held close leaves the record's chain exactly as it left the local one (PURE removeTab, the same
          // arithmetic — same key): never a rebuild around a member that is gone, which flattened the split
          const tc = heldIds.length ? withoutMembers(rw.tabChain, heldIds) : rw.tabChain;
          if (!tc) continue;
          const key = chainSyncKey(tc);
          remoteChains.set(key, tc);
          remoteByMembers.set(membersOf(tc), key);
        }
        // Break local chains not in remote
        // A LOCAL divider drag this record could not have known (it was held
        // for that drag's pointerup — §6b guard 3) keeps its ratio on BOTH
        // in-place paths and re-arms one save below (v2 verify r1 ①).
        const localChainKeys = new Set();
        const endedGroups = new Set();   // 主开发 r13606 S3: the members of a live group that holds an ended fork's window
        for (const [, w] of this.app.wm.windows) {
          if (w._tabChain && w._tabChain.tabs[0] === w.id) {
            // a chain on ANOTHER desktop (hidden there) is not this record's to judge (verify r2: every save of
            // the desktop on show by another client BROKE every tab group this page held on its other desktops —
            // the group gone on the page, then on the server with this page's next save of that desktop)
            if (activeDesk && w._desktopId && w._desktopId !== activeDesk) continue;
            // 主开发 r13606 S3: A GROUP THAT HOLDS AN ENDED FORK's WINDOW is written without it (captureWin) — read AS WRITTEN against the
            // record, and NOTHING of a record changes it here (no break, no rebuild, no reorder, no ratio): it moves only under the person's hand
            const endedIn = w._tabChain.tabs.filter((m) => !!this.app.wm.windows.get(m)?._endedFork).map(String);
            if (endedIn.length) { const asWritten = withoutMembers(w._tabChain, endedIn); if (asWritten) localChainKeys.add(chainSyncKey(asWritten)); for (const m of w._tabChain.tabs) endedGroups.add(String(m)); continue; }
            const key = chainSyncKey(w._tabChain);
            localChainKeys.add(key);
            // THE HELD CHAIN (verify r5 ②): a group this page changed — a merge, a side-by-side, an unsplit, a swap, a reorder, a
            // tear-off — after the record landed, or whose change no save the server read has carried (tab-group witnessChain →
            // `_chainAt` on every member), is kept exactly as it is and re-sent once: the record cannot know it (it used to break
            // the group a merge had just made, or put the older layout back over the user's split, and the act's save was swallowed)
            if (this.actHeld(w._chainAt, receivedAt, w)) { heldKept = true; continue; }
            const rc = remoteChains.get(key);
            if (rc && ratioDiffers(rc, w._tabChain)) {
              if (heldRatio(w._tabChain, Date.now()) !== null) heldKept = true;
              else this.app.wm.setSplitRatio(w._tabChain, rc.split.ratio, { notify: false });
            }
            const sameMembers = !remoteChains.has(key) && remoteByMembers.get(membersOf(w._tabChain));
            if (sameMembers && !localChainKeys.has(sameMembers)) {
              // the user's own reorder / split / unsplit here, no record has agreed with yet: kept, re-sent (verify r5)
              if (chainHeld(w._tabChain.tabs)) { heldClosed = true; localChainKeys.add(sameMembers); continue; }
              const kept = this.app.wm.applyChainRecord(w._tabChain, remoteChains.get(sameMembers));
              if (kept) heldKept = true;
              localChainKeys.add(sameMembers);
              continue;
            }
            if (!remoteChains.has(key)) {
              // the user's own merge here, no record has agreed with yet: the group stays, re-sent (verify r5)
              if (chainHeld(w._tabChain.tabs)) { heldClosed = true; continue; }
              // Break this chain — and put every member back where the RECORD places it (verify r4 of inc-munl8jkl-gaih,
              // found under the mixed-version leg): the windows loop above applied the record's box, then the detach copied
              // the HOST's box onto each leaving guest (tab-group _detachFromChain: a tear-off drops the tab beside its frame),
              // so a tab torn off on ANOTHER device landed ON its old host here, and this page's next save wrote it back there
              // for every client — the other user's tear-off undone
              const members = [...w._tabChain.tabs];
              while (w._tabChain && w._tabChain.tabs.length > 1) {
                const lastId = w._tabChain.tabs[w._tabChain.tabs.length - 1];
                this.app.wm._detachFromChain(w._tabChain, lastId);
              }
              if (w._tabChain) this.app.wm._ungroupLast(w._tabChain);
              for (const id of members) {
                const ra = arrangementFor(layers, { winId: id }), win = this.app.wm.windows.get(id); // the record's box for this page (the broken chain's members go back to the record's boxes, verify r4)
                if (ra && ra.gridBounds && win && !win._onStage) { win.gridBounds = { ...ra.gridBounds }; this.app.wm._applyGridBounds(win); }
              }
            }
          }
        }
        // Create remote chains not present locally. A member whose window is
        // still being REPLAYED (an async openSpec — FileViewer.open awaits
        // /api/file/info before it creates its window) keeps the chain PENDING
        // until it appears (split tabs v2, F2's race): restoring without it left
        // a free viewer here, and this client's next user-caused save (no
        // chain) broke the other client's chain.
        // a newer record of THIS desktop supersedes its pending chains; another desktop's keep waiting (lane split-restore-hidden)
        this._pendingChains = (this._pendingChains || []).filter((e) => e.desk && activeDesk && e.desk !== activeDesk);
        for (const [key, tc] of remoteChains) {
          if (localChainKeys.has(key)) continue;
          // a group this user tore a tab out of here (or took apart), no record has agreed with yet: never re-formed by a
          // record that predates the tear — deferred under the very drag, or captured before the tear's save reached its
          // sender (stage-blank verify r5: the torn tab snapped back onto its old host at the drop, fleet-wide)
          if (chainHeld(tc.tabs)) { heldClosed = true; continue; }
          // …nor is a record's group rebuilt around a member this page just moved out of (or into) a group (verify r5 ②: a
          // tear-off was undone by the older record's chain re-created around the window that left)
          if ((tc.tabs || []).some((id) => { const m = this.app.wm.windows.get(String(id)); return m && this.actHeld(m._chainAt, receivedAt, m); })) { heldKept = true; continue; }
          if ((tc.tabs || []).some((id) => endedGroups.has(String(id)))) continue;   // 主开发 r13606 S3: no record's group is formed around a member of a group that holds an ended fork
          this._queueChain(key, tc, { desk: activeDesk || null });
        }
      }
    } catch (err) {
      // An exception mid-diff aborts the rest of the state application and
      // leaves clients silently diverged — surface it for debugging
      console.error('[layout-sync] _applyRemoteState failed:', err);
    }
    try { if (typed) this._typedStays(typed); } catch (err) { console.error('[layout-sync] _typedStays failed:', err); }   // (whatever is thrown there, the apply is over)
    // Everything we just changed came from the remote — nothing local is worth
    // re-broadcasting until the user actually touches something. This is the
    // anti-echo gate: delayed capture/notify timers spawned by the apply fire
    // after the 1s cooldown, but _doAutoSave drops them while !_userDirty.
    this._applying = false;
    this._userDirty = false;
    setTimeout(() => { this._restoring = false; }, 1000);
    // …except a local divider drag the apply KEPT (the record could not know it): it is this user's act, not the
    // record's, and its own save was just dropped by the clear above — send it once, after the gate opens
    // (same delay, scheduled later ⇒ runs later).
    if (heldKept) setTimeout(() => this._resendHeldRatio(), 1000);
    if (heldClosed) setTimeout(() => this._resendHeldClose(), 1000); // …and a close the record could not know, the same way
    // …and a desktop this page OWES the server (a move's target / source no save the server read has carried — the dirty
    // desks): the clear above dropped its save, and a record that never names the moved window (a peer closed it meanwhile)
    // re-arms nothing through the loops — the owed desk is the witness (verify r5 ⑥: the move sat on the page until the
    // user's next act, and a reload in between lost it)
    const owed = this.app.desktopManager?._dirtyDesks;
    if (owed && [...owed].some((d) => !this._unacked.some((s) => s.desks.includes(d)))) heldMoved = true;
    if (heldMoved) setTimeout(() => this._resendHeldMove(), 1000); // …and a move the record could not know (verify r2)
    if (keptShown) setTimeout(() => this.resendKeptShown(), 1000); // …and a shown window a dedup wrote away (r3 F: the hub learns it)
    if (standing.size && !keptShown) setTimeout(() => this.resendKeptShown(), 1000); // …and a window standing in a row's place (B-1d87: the other page takes its id)
    // (an owed RECIPE is not re-armed here — r4 N1: it is no act of the person's; it rides the next save of its desktop, once — noteOwnRecipe)
  }

  /** A RECIPE THIS PAGE OWES THE HUB (lane phone-resume-keeps-layout r3 — the loop's §14c: a resume this page sent was answered, its
   *  window — the row, under the row's id — names its LIVE session now; a record another page wrote, applied between the person's press
   *  and that answer, had cleared the dirty bit, the re-broadcast was dropped and the row kept its DEAD recipe on the hub and on every
   *  other page). CARRIED ONCE (r4 N1 — the r3 acceptance: the r3 recipe was cleared only by a save of its OWN desktop, re-armed after
   *  EVERY remote record with a FABRICATED input time — a window answered on a desktop not on show stayed owed for ever and an idle page
   *  echoed every record, the 60 s dirty expiry dead): the window marks ITS desktop for the next save (takeDirty), once; that save goes
   *  out as the recipe's own — never the person's input (no dirty bit, no input time), only the owed desktops — and the first save
   *  that carries the desktop settles it. A remote record re-arms nothing; an idle page writes nothing after one. */
  noteOwnRecipe(winId) {
    if (winId == null) return;
    const id = String(winId), w = this.app.wm.windows.get(id);
    this._recipeTries?.delete(id); // a NEW recipe (a resume re-opens its row under the same id) has its own two tries — per recipe, never per row for the page's life (r5)
    (this._owedRecipes || (this._owedRecipes = new Set())).add(id);
    this.app.desktopManager?.markDirty?.(w?._desktopId); // its desktop goes with the next save (the one on show always does)
    this.scheduleAutoSave();
  }
  /** 主开发 r13556 / r13564 (lane lg-providers, record 4332's follow): AN ENDED FORK's WINDOW NAMES NO CONVERSATION. Its open spec stops naming
   *  the conversation it was made from (null: every loop keyed by an open spec passes it by); its row leaves every held record by the
   *  close's own road (desktop-manager purgeEndedFork: the close's evidence 'closed', every held chain read without it) while the window
   *  stays open here; and that save goes out though nobody typed — the owed-recipe road (no dirty bit, no input time). */
  dropEndedFork(win) {
    if (!win || !win._endedFork || !win.id) return;
    win._openSpec = null;
    this.app.desktopManager?.purgeEndedFork?.(win.id);
    this.noteOwnRecipe(win.id);
  }
  /** the desktops of the recipes still owed (a window gone owes nothing) */
  _owedDesks() {
    const out = new Set();
    if (!this._owedRecipes?.size) return out;
    for (const id of [...this._owedRecipes]) { const w = this.app.wm.windows.get(id); if (!w) this._owedRecipes.delete(id); else out.add(w._desktopId || this.app.desktopManager?.activeDesktopId || ''); }
    return out;
  }
  /** the owed recipes a save of `desks` carried (a window gone owes nothing) → [[id, desk]] carried */
  _recipesCarried(desks) {
    const out = [];
    if (!this._owedRecipes?.size || !desks?.length) return out;
    for (const id of [...this._owedRecipes]) { const w = this.app.wm.windows.get(id), d = w ? (w._desktopId || this.app.desktopManager?.activeDesktopId || '') : null; if (!w || desks.includes(d)) { this._owedRecipes.delete(id); if (w) out.push([id, d]); } }
    return out;
  }
  /** A save that carried a recipe was REFUSED for its desktop: nothing carried it — owed again, for the save after the reconcile
   *  (at most twice per window: a desktop the hub keeps refusing is the breaker's, never a loop). */
  _recipesRefused(s, desk) {
    const back = (s?.recipes || []).filter(([id, d]) => d === desk && this.app.wm.windows.has(id) && ((this._recipeTries ||= new Map()).get(id) || 0) < 2);
    if (!back.length) return;
    for (const [id] of back) { this._recipeTries.set(id, (this._recipeTries.get(id) || 0) + 1); this._owedRecipes ||= new Set(); this._owedRecipes.add(id); this.app.desktopManager?.markDirty?.(desk); }
    this.scheduleAutoSave();
  }

  /** WHO IS LOOKING IS A FACT ABOUT THE PAGE (r3 F): a record dropped a window this page shows as another page's duplicate and
   *  the page kept it (desktop-manager keepsShown) — its desktop's next record lists it again: sent once, through the ordinary
   *  autosave, after the apply's gate (the hub learns it; its trace forgets the id). */
  resendKeptShown(tries = 0) {
    if (this._restoring) { if (tries < 25) setTimeout(() => this.resendKeptShown(tries + 1), 200); return; }
    this._userDirty = true;
    this._lastUserInputAt = Math.max(this._lastUserInputAt || 0, Date.now());
    this.scheduleAutoSave();
  }

  /** THE CLOCK WATCH (verify r5 ①): called by the 5 s tick and at every wake path (a save, a record, the reconnect, the
   *  re-read). A call that comes CLOCK_JUMP_MS later than the tick's interval since the last call is a SLEEP (the page ran
   *  for none of it; `document.hidden` = a background tab's throttled timer, not a sleep — nothing is re-armed there, nothing
   *  can be held in a tab nobody drives). */
  _clockTick() {
    const now = Date.now(), before = this._clockLast; this._clockLast = now;
    const gap = now - before - CLOCK_TICK_MS;
    if (!(gap > CLOCK_JUMP_MS) || (typeof document !== 'undefined' && document.hidden)) return;
    this._rearmAfterSuspend(gap, before);
  }

  /** What was HELD when the page stopped running at `before` — a move / drag / resize witness no save the server read has
   *  carried, a held close, a held divider ratio, the dirty bit's input time while a save is pending, the owed answers'
   *  no-ack clocks — is moved forward by `gap`: the hold measures how long the page RAN past the act. A witness already
   *  past its hold at `before`, or one a save carried, is left alone (a run minute expires as ever). */
  _rearmAfterSuspend(gap, before) {
    const fresh = (t, hold = ACT_HOLD_MS) => t > 0 && before - t <= hold;
    let n = 0;
    for (const [, w] of this.app.wm.windows) {
      const carried = this._carriedAt(w._desktopId);
      if (fresh(w._movedAt) && w._movedAt > carried) { w._movedAt += gap; n++; }
      if (fresh(w._boundsAt) && w._boundsAt > carried) { w._boundsAt += gap; n++; }
      if (fresh(w._chainAt) && w._chainAt > carried) { w._chainAt += gap; n++; }
      if (this._birthOf(w) && fresh(w._bornAt)) { w._bornAt += gap; n++; }
      const ch = w._tabChain;
      if (ch && ch.tabs[0] === w.id && ch._ratioHeld && fresh(ch._ratioHeld.at)) { ch._ratioHeld.at += gap; n++; }
    }
    for (const [, h] of this._heldCloses || []) if (fresh(h.at, CLOSE_HOLD_MS)) { h.at += gap; n++; }
    if ((this._userDirty || this._deferT || this._autoSaveTimer) && fresh(this._lastUserInputAt)) { this._lastUserInputAt += gap; n++; }
    for (const s of this._unacked) if (s.at != null) s.at += gap;
    try { window.__vsOp?.('layout-clock-jump', { gap, rearmed: n }); } catch { }
  }

  /** THE UNSENT BIRTH (主开发 r18848): since when `win` stands here while the hub has not heard of it: no save it READ carried it (a save that left is none), no record that came from it ever
   *  named it (desktop-manager heard). 0 else, and never for a window nobody here opened (a record's, an agent's: `_byItself`) or one that no record can name yet (no recipe) */
  _birthOf(win) {
    const t = (win && (win._openSpec || (isFrame(win) && win._placeholderOf?.openSpec)) && win._byItself !== true && win._bornAt) || 0;
    return t > this._carriedAt(win?._desktopId) && !this.app.desktopManager?.heard?.(win.id) ? t : 0;
  }
  /** The recipe of a new conversation's window first stands (session-lifecycle, «created»): it is there since the press, and no record could name it till now. Its birth is dated from here, or the
   *  save that had to leave it out would count as having carried it */
  bornAnew(win) { if (win && !this.app.desktopManager?.heard?.(win.id)) win._bornAt = Date.now(); }
  /** …held like every act of a person, no longer than one (ACT_HOLD_MS) */
  _unsentBirth(win) { const t = this._birthOf(win); return t && Date.now() - t <= ACT_HOLD_MS ? t : 0; }

  /** THE ONE HELD-ACT PREDICATE for a window a record would take over (B-1d87's follow, r1377 (2) — the apply's re-key and the refusal
   *  road's, which had two copies; the refusal road missed the held tab act): a tab act no record of `state` agreed with yet
   *  (_heldChainIds), or a move, a resize or a chain act held over a record received at `receivedAt` (actHeld) */
  heldActOf(win, receivedAt, state) {
    if (!win) return false;
    if (state && this._heldChainIds(state).includes(String(win.id))) return true;
    return [win._movedAt, win._boundsAt, win._chainAt].some((t) => this.actHeld(t, receivedAt, win));
  }

  /** THE UNSAVED ACT (verify r4 ①): is a local act stamped at `t` (a move's `_movedAt`, a drag's / resize's / snap's
   *  `_boundsAt`) held over a record received at `receivedAt`? Yes when the record landed BEFORE the act — it cannot
   *  know it (the held move / geometry of r2) — and yes while NO SAVE HAS CARRIED THE ACT (`_movesSentAt`, stamped by
   *  every save that leaves on an open socket): a record received after the act but before its save left was
   *  captured by a page that could not know it either. It used to revert a drop or a drag made up to 500 ms before
   *  it landed (the autosave's debounce) and swallow the act's save, and under the apply's cooldown the deferred
   *  save (r3 ③) then wrote the peer's box back as the user's; a peer saving every 400 ms undid every act here.
   *  Bounded by ACT_HOLD_MS like every held witness (§6b guard 2: an idle page holds nothing over the server; the
   *  act's real time is never fabricated). */
  actHeld(t, receivedAt, win = null) {
    if (!(t > 0) || Date.now() - t > ACT_HOLD_MS) return false;
    return t >= receivedAt || t > (win ? this._carriedAt(win._desktopId) : (this._movesSentAt || 0));
  }

  // ── THE ACK (verify r5 ⑤): a save carries its acts only once the server READ it ──
  /** The sentAt of the last save the server read for `desk` (`''` = the legacy single record). */
  _carriedAt(desk) { return this._carried.get(desk || '') || 0; }

  /** A save LEFT (or queued, `at` null until the open): `desks` = the desktop records it sent, one answer owed each. */
  noteLayoutSent(desks, sentAt) {
    const recipes = this._recipesCarried(desks);
    if (!desks?.length) return;
    this._unacked.push({ sentAt, desks: [...desks], pending: desks.length, refused: new Set(), at: this.app.ws?.connected !== false ? Date.now() : null });
    this._armAckWatch();
    if (recipes.length) this._unacked[this._unacked.length - 1].recipes = recipes; // the recipes it carries — owed again if its desktop is refused (r4 N1)
  }

  /** The server answered a record of `desk` sent at `sentAt` (an ack, or a refusal — the refused desktop's acts stay held:
   *  nothing carried them; the desktop manager reconciles and re-sends). An answer without `sentAt` (an older server's
   *  refusal, a switch's broadcast) is the oldest owed answer for that desktop. */
  /** B-225b: a layout door refused BY NAME — the desktops are HELD (nothing applied, relayed or written). The hub answers, so the
   *  no-ack fallback (which settles a save as READ) never fires for it; the save's acts stay held and its desktop is owed again
   *  (a refused record releases nothing); the page is on its STALE BASE until the lift's re-read; a person's change of the
   *  desktops themselves (create / rename / delete / reorder) is said AT THE PRESS, inside the silent rungs too (round wyzvr7567's
   *  cure 1 — a press is no background read; the next press is refused before it is applied: the hold is known now). */
  _onLayoutHeld(msg) {
    this._serverAcks = true;
    if (msg.op === 'layout-sync') {
      this._onLayoutAnswer(msg.desktopId, msg.sentAt, { refused: true });
      if (msg.desktopId) this.app.desktopManager?.markDirty?.(msg.desktopId);
      this._lastSentJson = null; // the record the hub did NOT read is no «identical to the last one sent» no-op: it goes again after the lift
    }
    if (!this._scratch) this._resyncStale = true;
    noteStoreHeld(msg.held);
    if (msg.op && msg.op !== 'layout-sync' && msg.held) showToast(storeHeldWords(msg.held), { type: 'error' });
  }

  /** B-225b R4 — THE SCRATCH SURFACE: this page opened while the desktops are HELD (layouts.json unread at the hub's start). It
   *  has no desktop the hub knows: ONE local desktop no write names, autosave never armed (nothing here is saved), the strip says
   *  so. Its lift is the page's own boot load: at once when nothing is open here, else the person's press (the strip). */
  _enterScratch(held) {
    this._scratch = held && typeof held === 'object' ? held : { file: 'layouts.json', kind: 'unreadable' };
    this.app.desktopManager?.enterScratch?.();
    setScratch('held');
    noteStoreHeld(this._scratch, { force: true });
    try { window.__vsOp?.('layout-scratch', { kind: this._scratch.kind || null }); } catch { }
  }
  _onLayoutsLift() {
    if (!this._scratch) { this._resyncFromServer(); return; }
    if (!this.app.wm?.windows?.size) { location.reload(); return; } // nothing opened here: the boot load at once
    setScratch('lifted');
  }

  _onLayoutAnswer(desk, sentAt, { refused = false } = {}) {
    if (!refused) this._serverAcks = true;
    const key = desk || '';
    // B-46fc follow: A LATE REPLY NEVER SETTLES ANOTHER SAVE — a handed-off save's answer (heard 'route') whose own entry is no longer held
    // settles nothing; the socket's own answers keep their fallback (the first unanswered save of that desktop), as before
    const own = this.app.ws?._heardHow === 'route';
    const s = (sentAt && this._unacked.find((x) => x.sentAt === sentAt && x.desks.includes(key))) || (own ? null : this._unacked.find((x) => x.desks.includes(key) && !x.refused.has(key) && x.pending > 0));
    if (!s) return;
    if (refused) s.refused.add(key);
    if (refused) this.app.desktopManager?.noteRead?.(key, s.sentAt, { refused: true });
    if (refused) this._recipesRefused(s, key); // a recipe that save carried is owed again (r4 N1)
    s.pending--;
    if (s.pending <= 0) this._settleSave(s);
  }

  /** Every record of the save is answered (or the no-ack fallback fired): the desktops it sent and the server READ are
   *  carried as of `sentAt` — their held moves / geometry, closes and divider ratios older than it are released. */
  _settleSave(s) {
    const i = this._unacked.indexOf(s); if (i >= 0) this._unacked.splice(i, 1);
    for (const d of s.desks) if (!s.refused.has(d)) this._markCarried(d, s.sentAt);
    if (s.desks.some((d) => !s.refused.has(d))) this._movesSentAt = Math.max(this._movesSentAt || 0, s.at ?? s.sentAt); // the re-read's horizon: when the server READ it — a save queued while down left at the open, not when it was composed
  }

  _markCarried(desk, sentAt) {
    const key = desk || '';
    if (!(sentAt > this._carriedAt(key))) return;
    this._carried.set(key, sentAt);
    this._movesSentAt = Math.max(this._movesSentAt || 0, sentAt); // the re-read's horizon: the newest save the server read
    this.app.desktopManager?.noteCarried?.(key); // a dirty desk the server read is owed no more
    this.app.desktopManager?.noteRead?.(key, sentAt); // …and what that save listed is known to the hub
    this._releaseHeldCloses(key || null, sentAt);
    for (const [, w] of this.app.wm.windows) if (w._tabChain && w._tabChain.tabs[0] === w.id && (w._desktopId || '') === key && (w._tabChain._ratioHeld?.at ?? Infinity) <= sentAt) releaseRatio(w._tabChain);
  }

  /** The owed answers are swept while any is owed: a save older than the hold is forgotten (its acts expired with it); a
   *  save an older server will never answer is settled ACK_WAIT_MS after it left on an open socket (today's rule). */
  _armAckWatch() {
    if (this._ackTimer || !this._unacked.length) return;
    this._ackTimer = setTimeout(() => { this._ackTimer = null; this._sweepUnacked(); this._armAckWatch(); }, 500);
    this._ackTimer.unref?.();
  }

  _sweepUnacked() {
    const now = Date.now();
    for (const s of [...this._unacked]) {
      if (now - s.sentAt > ACT_HOLD_MS) { const i = this._unacked.indexOf(s); if (i >= 0) this._unacked.splice(i, 1); continue; }
      if (!this._serverAcks && s.at != null && now - s.at > ACK_WAIT_MS) { try { window.__vsOp?.('layout-ack-fallback', { sentAt: s.sentAt, desks: s.desks.length }); } catch { } this._settleSave(s); }
    }
  }

  /** THE HELD MOVE (verify r2; the held close's twin). A remote apply skipped a window this page MOVED after the
   *  record arrived (`win._movedAt`, stamped by moveWindowToDesktop; the record's `receivedAt`, stamped when it
   *  landed — a drop on a preview happens at the very pointerup the deferred record waited for). The move is this
   *  user's act, and the apply's dirty clear dropped its own save: send it once, as the user's own act (dirty at
   *  the move's REAL time — §6b guard 2's expiry keeps its meaning), through the ordinary autosave — the target's
   *  held record is dirty, the source is the desktop on show. A move a save already carried (`_movesSentAt`) is
   *  not re-sent. */
  _resendHeldMove(tries = 0) {
    if (this._restoring) { if (tries < 25) setTimeout(() => this._resendHeldMove(tries + 1), 200); return; }
    let at = 0;
    for (const [, w] of this.app.wm.windows) { const t = Math.max(w._movedAt || 0, w._boundsAt || 0); if (t > this._carriedAt(w._desktopId) && Date.now() - t <= ACT_HOLD_MS) at = Math.max(at, t); } // a move, a drag or a resize no save the server READ has carried (an expired one holds nothing — verify r4 ①; the ack, verify r5 ⑤)
    for (const [, w] of this.app.wm.windows) at = Math.max(at, this._unsentBirth(w)); // …or a window opened here that the hub has not heard of
    if (!at) return; // a later save already carried it
    this._userDirty = true;
    this._lastUserInputAt = Math.max(this._lastUserInputAt || 0, at);
    this.scheduleAutoSave();
  }

  /** THE HELD CLOSE (inc-mukeyzpt-lpou; the held ratio's twin). A LOCAL close is a local change like a drag: until a
   *  save carrying it has left this client, a remote record that still lists the window was captured before the
   *  close reached anybody — it must not re-create it (and the apply's user-dirty clear must not drop the close).
   *  Recorded by the ONE retirement (wm._retireWindow) for a close made while this user is active (an idle
   *  client's programmatic close would never be sent — §6b's expiry — so it is not held); never for a close an
   *  apply or the boot restore made (`_restoring`). Released by the save that carries it (_releaseHeldCloses),
   *  expired after CLOSE_HOLD_MS, and void once a window with that id exists again (an explicit re-open). */
  noteClosed(id, desktopId) {
    if (!id || this._applying || this._booting) return; // a close the apply (or the boot) itself made — one made in the cooldown after an apply is the user's (verify r3 ③)
    const now = Date.now();
    if (!this._lastUserInputAt || now - this._lastUserInputAt > CLOSE_HOLD_MS) return;
    (this._heldCloses ||= new Map()).set(String(id), { at: now, desk: desktopId || null });
  }

  /** The hub KEPT window `id` against this page's close of it (desktop-manager _takeKeptRow — an `unplaced` refusal): the close is void. */
  forgetClose(id) { this._heldCloses?.delete(String(id)); }

  /** Is `id` a held close right now (fresh, not re-opened)? */
  _closeHeld(id) {
    const h = this._heldCloses && this._heldCloses.get(String(id));
    if (!h) return false;
    if (Date.now() - h.at > CLOSE_HOLD_MS || this.app.wm.windows.has(String(id))) { this._heldCloses.delete(String(id)); return false; }
    return true;
  }

  /** A save of `desktopId`'s state left this client (or was identical to the last one sent): it carries every
   *  close made on that desktop — release them (a missing desktop id = every held close). */
  _releaseHeldCloses(desktopId, upTo = Infinity) {
    if (!this._heldCloses) return;
    for (const [id, h] of this._heldCloses) if ((!desktopId || !h.desk || h.desk === desktopId) && h.at <= upTo) this._heldCloses.delete(id);
  }

  /** THE HELD CHAIN ACT (stage-blank verify r5 of inc-munl8jkl-gaih; the held close's twin for a tab TORN OFF, MERGED or
   *  MOVED IN ITS STRIP by this user). A record that still named the old group — deferred under the very drag (§6b
   *  guard 3), or captured by a page that had not received the tear's save yet — re-formed the group at the drop: the
   *  torn tab back on its old host, the drop point lost, and this page's next save carried the re-formed group to
   *  every client (measured in Chrome on two pages). The box's witness (`_boundsAt`, lane desktop-move) is the
   *  drag's, never the strip's. Recorded by the strip's USER doors (tab-group.js _noteChainAct: the tear-off, the
   *  merge drops, moveTabInChain / bindSplit / unbindSplit / swapSplit / undoSplit) for an act made while this user is
   *  active and not under an apply or the boot; released by AGREEMENT — the first record whose chain for the window
   *  (members, strip order, layout, sides: the PURE chainSyncKey, the key the in-place path judges by) matches this
   *  page's (one that carries the act, or a later one) — NEVER by the save: a record deferred
   *  under the drag is applied after the save left (measured: the tear's save at 675 ms, the deferred record applied
   *  at 1742 ms; a hold released at the save would have let it through). Expired after CLOSE_HOLD_MS (§6b guard 2: an
   *  idle page holds nothing over the server); void once the window is gone. While held, the record's entry for the
   *  window and every chain naming it are skipped and the act is re-sent once (the close's re-send; the no-op guard
   *  ends any echo between two pages each holding its own act). */
  noteChainAct(ids, desktopId) {
    if (!Array.isArray(ids) || !ids.length || (this._applying ?? this._restoring) || this._booting) return; // never a record's own mutation (an apply, the boot restore; lane desktop-move's `_applying` once merged)
    const now = Date.now();
    if (!this._lastUserInputAt || now - this._lastUserInputAt > CLOSE_HOLD_MS) return;
    for (const id of ids) if (id) (this._heldChainActs ||= new Map()).set(String(id), { at: now, desk: desktopId || null });
  }

  /** THE DROP of a torn-out tab (tab-group's drop handler, verify r5 ⑤): the detach armed the save while the window still
   *  carried its old host's box, and the drop's own capture runs 250 ms after the release — a release just BEFORE the
   *  debounce fired let the save out in that gap (measured: the tear's save at 689 ms, the release at ~540 ms, the capture
   *  at ~790 ms). _doAutoSave waits 400 ms past the last drop. */
  noteDrop() { this._dropAt = Date.now(); }

  /** The record's chain for `id` (the host row's tabChain); null = it stands alone there. */
  _recordChainOf(state, id) {
    for (const rw of (state && state.windows) || []) if (rw.tabChain && !rw.isTabGuest && Array.isArray(rw.tabChain.tabs) && rw.tabChain.tabs.map(String).includes(String(id))) return rw.tabChain;
    return null;
  }

  /** The ids whose chain act is held AGAINST `state`: fresh, the window alive, and the record DISAGREES with this page's
   *  chain for it (PURE chainSyncKey over both: members, order, layout, sides; alone = ''). An agreeing record releases
   *  the act (it carries it, or a later one does). */
  _heldChainIds(state) {
    const out = [];
    const keyOf = (c) => (c && Array.isArray(c.tabs) ? chainSyncKey(c) : '');
    for (const [id, h] of this._heldChainActs || []) {
      const w = this.app.wm.windows.get(id);
      if (Date.now() - h.at > CLOSE_HOLD_MS || !w) { this._heldChainActs.delete(id); continue; }
      if (keyOf(w._tabChain) === keyOf(this._recordChainOf(state, id))) { this._heldChainActs.delete(id); continue; }
      out.push(id);
    }
    return out;
  }

  /** A remote apply REFUSED to re-create a held close (or to undo a held chain act — verify r5, the same re-send) —
   *  send it ONCE, as the user's own act (the _resendHeldRatio shape): the dirty bit re-set with the act's REAL time,
   *  §6b's 60 s expiry keeping its meaning, through the ordinary autosave (the no-op guard included). */
  _resendHeldClose(tries = 0) {
    if (this._restoring) { if (tries < 25) setTimeout(() => this._resendHeldClose(tries + 1), 200); return; }
    let at = 0;
    for (const [id] of this._heldCloses || []) if (this._closeHeld(id)) at = Math.max(at, this._heldCloses.get(id).at);
    for (const [id, h] of this._heldChainActs || []) if (Date.now() - h.at <= CLOSE_HOLD_MS && this.app.wm.windows.has(id)) at = Math.max(at, h.at); // a held chain act rides the same re-send (verify r5)
    if (!at) return; // a later save (or the expiry) already carried it
    this._userDirty = true;
    this._lastUserInputAt = Math.max(this._lastUserInputAt || 0, at);
    this.scheduleAutoSave();
  }

  /** v2 verify r1 ① (+ the held chain, verify r5 ②): a remote apply KEPT a local divider drag (PURE heldRatio) or a group change — send it ONCE, as the user's own
   *  act: the dirty bit is re-set with the drag's REAL release time (so §6b's 60 s expiry keeps its meaning — a
   *  stamp past it holds nothing) and the ordinary autosave sends it (the no-op guard included). The other client
   *  applies it in place (ratioDiffers) and its own apply clears its dirty bit — one send, no echo. */
  _resendHeldRatio(tries = 0) {
    if (this._restoring) { if (tries < 25) setTimeout(() => this._resendHeldRatio(tries + 1), 200); return; }
    const now = Date.now();
    let at = 0;
    for (const [, w] of this.app.wm.windows) {
      const ch = w._tabChain;
      if (ch && ch.tabs[0] === w.id && heldRatio(ch, now) !== null) at = Math.max(at, ch._ratioHeld.at);
      if (w._chainAt > this._carriedAt(w._desktopId) && now - w._chainAt <= ACT_HOLD_MS) at = Math.max(at, w._chainAt); // a group change no save the server read has carried (verify r5 ②)
    }
    if (!at) return; // a later save (or the expiry) already took it
    this._userDirty = true;
    this._lastUserInputAt = Math.max(this._lastUserInputAt || 0, at);
    this.scheduleAutoSave();
  }

  /** Rebuild ONE chain record (remote, persisted, or a desktop's first visit) now, or keep it PENDING until its LAST
   *  member exists — for the whole life of the page (lane split-restore-hidden, userW inc-muundq37-cjay: a split on a
   *  desktop the page had not built since the reload came back as two plain windows, and the next save wrote them flat
   *  to every client). A pending chain reconciles when a window APPEARS (WindowManager.createWindow → onWindowCreated),
   *  never on a timer, and is rebuilt WHOLE (chain-layout restoreVerdict: the split and its ratio as recorded — never
   *  degraded to tabs because a member came late). It ends only when rebuilt, superseded (a newer record of its desktop;
   *  a user's own group act on a member since), or shrunk by the record itself (dropUnbuiltMembers). Meanwhile the
   *  members' capture carries the record's chain (pendingChainOf): no save writes a half-restored chain. Never notifies
   *  (the apply's user-dirty gate stays the only way a save leaves this client). */
  _queueChain(key, tc, { desk = null } = {}) {
    const entry = { key, tc, desk, gone: [], at: Date.now() };
    if (this._reconcileChain(entry)) return;
    this._pendingChains = [...(this._pendingChains || []).filter((e) => e.key !== key), entry];
  }

  /** true = done (restored, superseded or nothing left to group); false = still waiting for a member. */
  _reconcileChain(entry) {
    const wm = this.app.wm;
    for (const [, w] of wm.windows) if (w._tabChain && w._tabChain.tabs[0] === w.id && chainSyncKey(w._tabChain) === entry.key) return true; // already here
    // a member the USER grouped another way since this chain was queued (tab-group's chain witness): the act wins
    if (entry.tc.tabs.some((id) => { const w = wm.windows.get(String(id)); return w && w._tabChain && (w._chainAt || 0) > entry.at; })) return true;
    // A PAGE'S VIEW OF A DESKTOP IS THE RECORD (r4 I): a member this page carries and does not build (a kept copy — desktop-manager
    // ghostsOf) is never waited for: the group forms around the members it builds, and the ghost rides it in what the page writes
    const dm = this.app.desktopManager, ghosts = (dm?.ghostsOf?.(entry.desk || dm.activeDesktopId) || []).filter((id) => entry.tc.tabs.includes(id));
    const v = restoreVerdict(entry.tc, (id) => wm.windows.has(id), ghosts.length ? [...entry.gone, ...ghosts] : entry.gone);
    if (v.act !== 'restore') return v.act === 'drop';
    // THE PERSON'S FRONT TAB BELONGS TO THE DESKTOP (r6 Q): the member a person put in front meanwhile (showWhenFormed) is the group's
    // tab in front — read off the desktop, never off this entry (a relay of the desktop re-queues its entries without it)
    const fd = entry.desk || dm?.activeDesktopId || null, front = this._fronts?.get(fd);
    // …A PHONE KEEPS THE TAB IT SHOWS (§6b guard 10): a window of another device that joins its group comes behind it
    const own = this.app.isMobile && fd === (dm?.activeDesktopId || null) ? String(wm.activeWindowId ?? '') : '', seat = wm.windows.get(String(v.chain.tabs[0]))?._seat, tab = [front, own, seat?.keeps?.()].find((x) => x && v.chain.tabs.includes(x));   // (…and a team's window whom this page showed in it)
    const tc = tab ? { ...v.chain, active: v.chain.tabs.indexOf(tab) } : v.chain;
    // a member still grouped locally (a chain the record does not name) leaves it first — never two chains claiming one window
    for (const id of tc.tabs) { const w = wm.windows.get(id); if (w && w._tabChain) wm._detachFromChain(w._tabChain, id); }
    wm.restoreTabChain(tc.tabs, tc.active, { layout: tc.layout, split: tc.split, order: tc.order });
    if (front && tc.tabs.includes(front)) this._fronts.delete(fd); // consumed: the group that names it formed with it in front
    return true;
  }

  /** A window APPEARED (WindowManager.createWindow, a restore's re-key): every pending chain naming it reconciles —
   *  after the opener's own synchronous setup (a microtask, not a timer). */
  onWindowCreated(win) {
    if (!win || !(this._pendingChains || []).some((e) => e.tc.tabs.includes(win.id))) return;
    queueMicrotask(() => this._settlePendingChains());
  }

  _settlePendingChains() { this._pendingChains = (this._pendingChains || []).filter((e) => !this._reconcileChain(e)); }

  /** A PERSON REVEALED `id` while a group naming it is still forming (a member still opening — r5 O: the reveal never waits for a
   *  group): that group forms with `id` the tab in front. true = a group was waiting. THE PERSON'S FRONT TAB BELONGS TO THE DESKTOP
   *  (r6 Q — the r5 acceptance: the mark lived on the pending entry, and a relay of the desktop on show from another page — a keep
   *  re-send, a box move, a theme change — dropped every entry and queued fresh ones without it: the group formed with the record's
   *  tab in front, the conversation just opened a hidden tab, nothing said): the mark is `desk` → `id` (`_fronts`), outside every
   *  entry — it survives any relay / re-queue / re-reconcile of that desktop, is consumed when a group naming `id` forms here
   *  (_reconcileChain), and is dropped by the person's next act elsewhere (dropFront). */
  showWhenFormed(id, desk = null) {
    const sid = String(id), d = desk || this.app.desktopManager?.activeDesktopId || null;
    const hit = (this._pendingChains || []).some((e) => e.tc.tabs.includes(sid));
    if (hit) (this._fronts || (this._fronts = new Map())).set(d, sid);
    return hit;
  }

  /** The person acted (a key or pointer press, an open, a switch — desktop-manager _noteAct): a front mark stays only while the act
   *  is inside its own window (typing in the conversation just opened); an act anywhere else, or one naming no place, drops it. */
  dropFront(target = null) {
    if (!this._fronts || !this._fronts.size) return;
    for (const [d, id] of [...this._fronts]) { const el = target && this.app.wm.windows.get(id)?.element; if (!(el && typeof el.contains === 'function' && el.contains(target))) this._fronts.delete(d); }
  }

  /** The record's chain a pending (not yet whole) chain holds for window `id` — what its capture writes, never a flat member. */
  pendingChainOf(id) {
    const e = (this._pendingChains || []).find((x) => x.tc.tabs.includes(id));
    return e ? e.tc : null;
  }

  /** The page could not build these windows (desktop-manager drops them from their record — evidence 'unbuilt'): a
   *  pending chain naming one is rebuilt without it, as the record now reads. */
  dropUnbuiltMembers(ids) {
    let hit = false;
    for (const e of this._pendingChains || []) for (const id of ids || []) if (e.tc.tabs.includes(String(id)) && !e.gone.includes(String(id))) { e.gone.push(String(id)); hit = true; }
    if (hit) this._settlePendingChains();
  }

  /** A DESKTOP IS NEVER UNWRITABLE FROM A PAGE (r4 I): the hub refused this page's groups of `ids` on `desk` — rows that disagree
   *  about a group ('chain-disagrees'). The page takes the hub's: its own groups of them are taken apart the way the remote apply
   *  breaks a group (the caller puts a window the record holds alone back in its box), any chain still waiting for one is let go, and the record's
   *  groups of them are queued as a remote record's are (_queueChain: a carried copy rides, a late member is waited for). Their
   *  held chain acts are spent — refused, and said once by the caller (desktop-manager onSyncRefused). `keep` (r5 P): the windows of
   *  a group act the person made after the refused write left — never taken, and no hub group naming one of them is queued (the act
   *  wins); a stale group object of a taken window that names one of them lets it go first (a page state only an injection makes). */
  takeChains(desk, rec, ids, { keep = null } = {}) {
    const kept = new Set([...(keep || [])].map(String));
    const wm = this.app.wm, want = new Set((ids || []).map(String).filter((id) => !kept.has(id))), rows = ((rec && rec.windows) || []).filter((w) => w && want.has(String(w.winId || w.id)) && !(w.tabChain && Array.isArray(w.tabChain.tabs) && w.tabChain.tabs.some((m) => kept.has(String(m)))));
    const hosts = new Set();
    for (const id of want) {
      const w = wm.windows.get(id); if (!w) continue; w._chainAt = 0;
      const c = w._tabChain; if (!c) continue;
      const off = c.tabs.filter((m) => kept.has(String(m)) && wm.windows.get(String(m))?._tabChain !== c); // they hold a group of their own
      if (off.length) { c.tabs = c.tabs.filter((m) => !off.includes(m)); if (!(c.active < c.tabs.length)) c.active = 0; }
      if (c.tabs.length && !c.tabs.some((m) => kept.has(String(m)))) hosts.add(c.tabs[0]);
    }
    for (const h of hosts) {
      const w = wm.windows.get(h);
      while (w && w._tabChain && w._tabChain.tabs.length > 1) wm._detachFromChain(w._tabChain, w._tabChain.tabs[w._tabChain.tabs.length - 1]);
      if (w && w._tabChain) wm._ungroupLast?.(w._tabChain);
    }
    this._pendingChains = (this._pendingChains || []).filter((e) => !e.tc.tabs.some((m) => want.has(String(m))));
    const seen = new Set();
    for (const r of rows) { if (!r.tabChain || r.isTabGuest || !Array.isArray(r.tabChain.tabs)) continue; const k = chainSyncKey(r.tabChain); if (!seen.has(k)) { seen.add(k); this._queueChain(chainSyncKey(r.tabChain), r.tabChain, { desk }); } }
    if (desk !== this.app.desktopManager?.activeDesktopId) for (const id of want) { const w = wm.windows.get(id); if (w && w._desktopId === desk && !w._hiddenByDesktop) this.app.desktopManager?._hideWin?.(w); }
  }

  /** A RECORD's chains (a boot restore, a desktop's first visit) — each queued; the one door for both. `naming` (a desktop's
   *  replay): only the chains naming a window that replay builds — never a group whose members all stand here already. */
  queueRecordChains(desk, state, { naming = null } = {}) {
    const seen = new Set();
    const builds = naming ? new Set(naming.map(String)) : null;
    for (const ws of (state && state.windows) || []) {
      if (!ws.tabChain || ws.isTabGuest || !Array.isArray(ws.tabChain.tabs)) continue; // only from the host's perspective
      if (builds && !ws.tabChain.tabs.some((id) => builds.has(String(id)))) continue;
      const key = chainSyncKey(ws.tabChain);
      if (seen.has(key)) continue;
      seen.add(key);
      this._queueChain(key, ws.tabChain, { desk });
    }
  }

  // ── A WINDOW IS BORN IN ITS PLACE (row B-b8f0, the owner's wish; window-frame.js) ──
  /** Where the row being laid now stands: what the maker (window.js createWindow) asks for the id it is given. null = nobody laid one */
  placeOf(id) { return this._places?.get(String(id)) || null; }

  /** nameRead for an opener that is handed a recipe alone (session-lifecycle.js, its two replays): the row laid under that id now, or the one its frame stands for, and the hub's row of the session or the conversation the recipe names */
  nameReadFor(id, spec, serverId = null) {
    const w = this.app.wm.windows.get(String(id)), ws = this._places?.get(String(id))?.row || (isFrame(w) ? w._placeholderOf : null), all = this.app.sidebar?._allSessions || [], cid = spec.backendSessionId || spec.sessionId, backend = spec.backend || 'claude';
    const hub = (serverId && all.find((s) => s && s.webuiId === serverId)) || (cid && all.find((s) => s && !s.early?.fork && (s.backend || 'claude') === backend && (s.backendSessionId || s.sessionId) === cid)) || null;
    return nameRead(ws, hub);
  }
  /** THE ONE DOOR A ROW OF A RECORD COMES IN BY (the page's start, a desktop's first visit, a refused record's second try, a window that
   *  another device opened, one made again in place): `open()` runs its opener, and the window it makes is born where `a` (this page's
   *  arrangement of the row; or a ready `place`) has it — same turn, no clock. An opener that makes nothing in this turn (a file asks
   *  the hub first; a conversation waits for the two lists: `open` null) leaves a FRAME there, filled when it comes. No frame for a row
   *  whose window stands elsewhere on this page (a singleton's, a conversation's copy): that one was raised, and the row is settled as before.
   *  Takes no front. → the window or its frame, or null */
  layRow(ws, { a = null, place = null, desk = this.app.desktopManager?.activeDesktopId || null, open = null, last = true } = {}) {
    const wm = this.app.wm, id = String(ws.winId || ws.id), p = { ...(place || placeOfRow(a, desk)), desk, rowBox: ws.gridBounds || null, row: ws }, places = this._places ||= new Map(), before = new Set(wm.windows.keys()), front = wm.activeWindowId;
    const was = this._gone?.get(id), still = was?.out && was.spec === JSON.stringify(ws.openSpec) ? was.out : null; this._gone?.delete(id);   // its frame was closed and the row is laid again while that opener is still out: it is not run twice, what it makes comes in here
    const r = still ? { got: null, why: null, out: still } : this._opened(ws, id, open, () => places.set(id, p), () => places.delete(id));
    let win = wm.windows.get(id) || this._bornElsewise(id, before, null, front);
    if (win) return layIn(wm, win, p);
    if (open && !r.out && !r.why && this._standsElsewhere(ws, r.got)) return null;
    win = this._layFrame(ws, p);
    if (win && (open || still)) this._waits(ws, win, r, last);
    return win;
  }
  /** …and the content of a frame that waited: `open()` runs with the frame standing, and the maker fills it. One that the person closed meanwhile, or that another door filled (a resume in its row), is left alone */
  fillRow(ws, open) {
    const wm = this.app.wm, id = String(ws.winId || ws.id), f = wm.windows.get(id); if (!isFrame(f)) return null;
    const front = wm.activeWindowId, before = new Set(wm.windows.keys()), r = this._opened(ws, id, open), made = wm.windows.get(id) === f && isFrame(f) ? this._bornElsewise(id, before, f, front) : null; if (made) return made;   // (a frame that was filled has its window)
    if (wm.windows.get(id) === f && isFrame(f)) this._waits(ws, f, r);
    return wm.windows.get(id) || null;
  }
  /** one opener's run → { got: its answer, out: its promise (it answers later), why: its error's word } */
  _opened(ws, id, open, set = null, end = null) {
    let got = null, why = null;
    try { set?.(); got = open ? open() : null; } catch (e) { why = String((e && e.message) || e || '') || '?'; console.warn(`[layout] the opener of a ${ws.type} window threw:`, e); } finally { end?.(); }
    return { got, why, out: got && typeof got.then === 'function' ? got : null };
  }
  /** a frame whose opener is out, or gave nothing: out ⇒ told when it ends; nothing ⇒ said in it, or it leaves (its row is shown elsewhere here) */
  _waits(ws, win, { got, why, out }, last = true) {
    const id = String(win.id), f = win._frame; if (!f) return;
    const ends = (got2, why2) => { f.out = null; if (this._gone?.get(id) === f) this._gone.delete(id); if (win._frame !== f || this.app.wm.windows.get(win.id) !== win) return; if (!why2 && this._standsElsewhere(ws, got2, !!out)) { const desk = win._desktopId; this._leaveFrame(win); this.app.desktopManager?._noteAttempts?.(desk, [id]); } else if (last || out) sayInFrame(win, 'none', { why: why2 || '', no: !!out && got2 === false, again: () => this.askAgain(win) }); };
    if (!out) return ends(got, why);
    f.out = out; out.then((v) => ends(v, null), (e) => ends(null, String((e && e.message) || e || '') || '?'));
  }
  _layFrame(ws, p) {
    const app = this.app, id = String(ws.winId || ws.id), places = this._places ||= new Map(), by = app._byRecord; app._byRecord = true;   // nobody opened it (late-focus.js bornByItself)
    let win = null;
    const talk = isSession(ws), q = { ...p, laid: null, frame: JSON.parse(JSON.stringify(ws)) };
    try { places.set(id, q); app._hideWelcome?.(); win = app.wm.createWindow({ title: String(ws.title ?? '') || (talk ? titleNameOf(ws) || t('Session') : windowWords({ type: ws.type })), type: ws.type, syncId: id, ...(talk && app._buildTitleMeta ? { titleMeta: app._buildTitleMeta(ws.openSpec || ws) } : {}) }); }
    finally { places.delete(id); app._byRecord = by; }
    if (!win) return null;
    if (!win._frame) { win._frame = { out: null }; win._placeholderOf = JSON.parse(JSON.stringify(ws)); }   // (a maker that does not ask)
    layIn(app.wm, win, q);
    if (talk) this._closeQuestions(win);
    win.onClose = () => { const f = win._frame; if (f?.out) (this._gone ||= new Map()).set(String(win.id), Object.assign(f, { spec: JSON.stringify(win._placeholderOf?.openSpec) })); };   // closed while its opener is out: that one finds nobody who waits (frameGone)
    sayInFrame(win, 'opens', { session: talk });
    return win;
  }
  /** Is `id` a frame that was closed (by the person, by a record) while its opener is still out? */
  frameGone(id) { return !!this._gone?.has(String(id)); }
  /** …the window that opener makes after all goes at once, as nobody's act: no evidence, no held close */
  closeUnwanted(win) { if (this.app.wm.windows.get(win.id) === win) this._leaveFrame(win); }
  _leaveFrame(win) { const was = this._applying; this._applying = true; try { this.app.desktopManager?.reopenRow?.(win.id); this.app.wm.closeWindow(win.id); this.app.wm.stepBack?.(); } finally { this._applying = was; } }
  /** An opener that gave its window an id of its own: the window takes the row's, and the frame's place where one stood; the front it took as it was made goes back to `front`, or to nobody (_frontOfLaid says who has it) */
  _bornElsewise(id, before, frame = null, front = null) {
    const wm = this.app.wm, made = [...wm.windows.values()].find((w) => w !== frame && !before.has(w.id) && w.type !== 'form'); if (!made) return null;
    const p = frame ? placeOfWindow(frame) : null; if (frame) this._leaveFrame(frame);
    const old = made.id; wm.windows.delete(old); made.id = id; wm.windows.set(id, made); if (wm.activeWindowId === old) wm.activeWindowId = id;
    const s = this.app.sessions?.get?.(old); if (s) { this.app.sessions.delete(old); this.app.sessions.set(id, s); }
    this.onWindowCreated(made); wm.followIdChange?.(old, id);   // r1793 / r1958: every open list and the phone's notes follow it (THE one rule: window.js)
    if (wm.activeWindowId === id && front !== id) { made.element.classList.remove('window-active', 'highlight-subtle', 'highlight-strong'); wm.activeWindowId = null; const was = wm.windows.get(front); if (was && was !== made && !was._hiddenByDesktop) wm.focusWindow(front); }
    if (p) { if (p.desk) { made._desktopId = p.desk; if (p.desk !== this.app.desktopManager?.activeDesktopId) this.app.desktopManager?._hideWin?.(made); } layIn(wm, made, p); }
    return made;
  }
  /** Did an opener that made nothing find the row's window standing under another id, and raise that one? It says so by that window; a conversation's opener always means it (it makes a window or a tile
   *  else); one that says nothing (Settings) is known by the same recipe on a window here — an opener of this page that answered in its own turn: a kind that is not here raised nothing, and one that asked first
   *  (a large file, «no») has nothing to say of a second window of the same file */
  _standsElsewhere(ws, got, asked = false) {
    const wm = this.app.wm, same = !asked && getOpenAction(ws.openSpec?.action) ? JSON.stringify(ws.openSpec) : null;
    if (isSession(ws) || (got && typeof got === 'object' && got.id != null && wm.windows.get(got.id) === got)) return true;
    return !!same && [...wm.windows.values()].some((w) => w._openSpec && String(w.id) !== String(ws.winId || ws.id) && JSON.stringify(w._openSpec) === same);
  }
  /** THE FRAME OF A ROW THAT COULD NOT BE HAD IS ASKED FOR ONCE MORE, by a person: its own press, and an open of its conversation (revealFrame). The row's opener runs again, into the frame */
  askAgain(win) {
    if (!isFrame(win) || win._frame.out) return;
    const row = win._placeholderOf, talk = isSession(row), dm = this.app.desktopManager;
    becomesPersons(win); sayInFrame(win, 'opens', { session: talk });
    // a conversation by the page's start's own door: attached, read-only or its tile, off the lists the page has now (the stopped ones of this machine: another one's is named by its row)
    const facts = talk ? this._talkFacts(dm?._shownCensus?.().live || [], (this.app.sidebar?._allSessions || []).filter((s) => s && !s.host)) : {};
    this.fillRow(row, () => this._byKind(row, facts));
  }
  /** what a conversation kind's restore row reads (window-layout-rows.js conversationRestore, B-cfe6 slice 2): the page's facts over two lists of sessions */
  _talkFacts(activeSessions, allSessions, { collectStopped = () => { }, shownOf = null } = {}) {
    return { activeSessions, allSessions, liveSessionOf, letItGo, hostOf, savedWindowName, nameRead, collectStopped, placeholder: (w) => this.placeholderFor(w), ...(shownOf ? { shownOf } : {}) };
  }
  /** what a row that is no conversation is opened by: the kind's own restore row (B-cfe6), else its recipe */
  _byKind(ws, ctx = {}) { return windowTypeRestore(ws.type)?.(this.app, ws, ctx) || (ws.openSpec?.action ? this.app.replayOpenSpec(ws.openSpec, ws.winId || undefined) : null); }
  /** A PERSON OPENS A CONVERSATION WHOSE FRAME STANDS (session-lifecycle attachSession): the frame is that window. It comes to the front, and its content is asked for now: the hub's list names it already, whatever the page's
   *  start still waits for; one that could not be had is asked for once more. true = it did */
  revealFrame(serverId) {
    const live = this.app.desktopManager?._shownCensus?.().live || [];
    for (const w of this.app.wm.windows.values()) if (isFrame(w) && isSession(w._placeholderOf) && doorSessionOf(w._placeholderOf, live) === String(serverId)) {
      this.askAgain(w);
      this.app.desktopManager?.keepInFront?.(w.id); this.app.wm.revealWindow(w.id); return true;
    }
    return false;
  }
  /** A PERSON SAID YES to what the opener of row `id` asked («Large file, continue?», file-viewer.js): the frame is that person's now and comes to the front, its content into it. → false: it was closed while
   *  the question stood, and the yes opens a window of its own */
  personWants(id) {
    const w = this.app.wm.windows.get(String(id)); if (!isFrame(w)) return !this.frameGone(id);
    becomesPersons(w);
    if (!w._hiddenByDesktop && !w._hiddenByStage) this.app.wm.focusWindow(w.id);
    return true;
  }
  /** A KIND OF WINDOW CAME TO THIS PAGE (plugin-client.js, a plugin's module behind the visit): the frames of rows that nobody could open till now take their content, a turn behind its registering */
  kindCame(action) {
    setTimeout(() => { for (const w of [...this.app.wm.windows.values()]) { const row = isFrame(w) && !w._frame.out ? w._placeholderOf : null; if (row?.openSpec?.action === action) this.fillRow(row, () => this.app.replayOpenSpec(row.openSpec, w.id)); } }, 0);
  }
  /** WHICH ONE IS IN FRONT behind a lay, once: a desktop page keeps the one on show, else takes the highest (desktop-manager _refocusShown); a phone shows the one this tab showed there, else the highest */
  _frontOfLaid(desk) {
    const wm = this.app.wm, at = wm.windows.get(wm.activeWindowId), seen = (w) => { const win = (w?._tabChain && wm.windows.get(w._tabChain.tabs[0])) || w; return !!win && !win._hiddenByDesktop && !win._hiddenByStage && !win.isMinimized; };   // (a tab is on show as its frame is)
    if (!this.app.isMobile) this.app.desktopManager?._refocusShown?.();
    else if (!seen(at)) { const want = wm.windows.get(this.app._mobileNav?.notedShown?.(desk) || ''); if (seen(want)) wm.focusWindow(want.id); else wm._focusMostRecent?.(); }
    wm.syncHiddenViews?.();   // (what was laid behind another one, or minimized, is told so)
  }

  /** `win` made again in ITS place on this page (a tile that can be opened now, a dead view whose row names a live session): the record's arrangement for this page (`a`) over the window's own, and the
   *  front only where it had it (lane phone-resume-keeps-layout r3: a phone's record names no box for a desktop, and the live window took this desktop's default one) */
  _placeAgain(win, a) {
    const box = this.app.isMobile ? null : (a && a.gridBounds) || win.gridBounds;
    const place = { ...placeOfWindow(win), gridBounds: box ? { ...box } : null, ...(a ? { isMinimized: !!(a.isMinimized ?? a.min), ...('isMaximized' in a ? { isMaximized: !!a.isMaximized, ...(a.preMaxBounds ? { preMaxBounds: a.preMaxBounds } : {}) } : {}) } : {}) };
    return { place, front: this.app.wm.activeWindowId === win.id };
  }

  // A window of a remote record that this page has not (`arrangement` = this page's arrangement of the entry, applyForViewport's subset
  // via arrangementFor; null = none). `place`: made again in the place of one that stood here; `front`: does it take the front (null = as an arriving one does)
  _createRemoteWindow(rw, { arrangement = null, place = null, front = null } = {}) {
    const winId = String(rw.winId || rw.id), app = this.app, wm = app.wm;
    const spec = rw.openSpec || this._liveSpecOf(rw); // lane layout-stopped-window: an entry named by its conversation alone (a resume whose create had not answered on its page) attaches the live session
    if (!spec && !isSession(rw)) return null; // no spec = can't recreate — a SESSION entry is shown as a placeholder (lane layout-stopped-window), placed by this page's arrangement of it
    const shown = wm.windows.get(wm.activeWindowId) || null;   // the WINDOW in front, held (its id read when it acts — r2355)
    const win = this.layRow(rw, { a: arrangement, place, open: () => (spec ? app.replayOpenSpec(spec, winId) : this.placeholderFor(rw)) });
    // WHAT ARRIVES TAKES THE FRONT ON A WIDE PAGE; a phone keeps ITS window on show (§6b guard 10; 主开发 r18848), whatever an opener raised
    if (win && !win.isMinimized && (front ?? (!app.isMobile || !shown))) wm.focusWindow(winId);
    else if (app.isMobile && shown && wm.windows.get(shown.id) === shown && wm.activeWindowId !== shown.id) wm.focusWindow(shown.id);
    return win;
  }

  /** THE WINDOW A PERSON IS TYPING IN STAYS IN FRONT OF WHAT COMES FROM ELSEWHERE (主开发 r19159, r19315, r19332). On a wide page a window that another device opens takes the front, and one that a person raises there is
   *  raised here: right where nobody types, but it came to lie over the very box. `_typed`, read before: that window and its field; nothing else is remembered, for whatever stood before is not true any more behind a
   *  record. A phone shows one window and has its own road (_createRemoteWindow). `_typedStays`, behind the record or the slow opener, reads what stands THEN: that window is the active one, its frame first and then its
   *  tab (focusWindow of a guest would move the other half of a side-by-side group along with it, and to a host whose pane went out of show it gives no pane); its frame gets the height back that the record left it;
   *  and every other frame on show that stands as high or higher is lent the height right below it. Whoever wants another window over the box presses that one, and the loan ends.
   *  TOLD TO NOBODY: a record only raises, and two people who type would raise their windows on each other's page for ever. So the front costs no height, and what lies lower here is saved at its own (`lendHeight`) */
  _typed() { return this.app.isMobile ? null : typedWindow(this.app.wm); }
  _typedStays({ win, field }) {
    const wm = this.app.wm, hostOf = (w) => (w._tabChain && wm.windows.get(w._tabChain.tabs[0])) || w, onShow = (winInfo) => !winInfo.isMinimized && !winInfo._hiddenByDesktop && !winInfo._hiddenByStage, zOf = (winInfo) => parseInt(winInfo.element.style.zIndex) || 0;
    const frame = hostOf(win), z = zOf(frame), chain = win._tabChain; if (wm.windows.get(win.id) !== win || !onShow(frame)) return;
    if (wm.activeWindowId !== win.id) wm.focusWindow(frame.id);
    if (chain && (wm.activeWindowId !== win.id || !displayedPanes(chain).includes(win.id))) wm.switchTab(chain, chain.tabs.indexOf(win.id), { follow: false });
    if (zOf(frame) > z) frame.element.style.zIndex = z;
    for (const w of wm.windows.values()) if (hostOf(w) === w && w !== frame && onShow(w) && zOf(w) >= z) lendHeight(w.element, z - 1);
    caretBack(field);
  }

  /** UNBUILT IS NOT DROPPED (lane layout-stopped-window, the owner 2026-10-30 «我的个人桌面丢了很多窗口»): a SESSION window this
   *  page cannot build — its conversation stopped with no transcript here, or the entry names none — is a PLACEHOLDER tile
   *  under the entry's own id: the window's name and «会话已停止 — 点击恢复» (a press resumes the conversation in its place)
   *  or «会话不可用» (r3: with why, and three doors — the rollback dialog on the point that names it, the session list, remove).
   *  Its capture IS the entry (placeholderCapture), so the record keeps it, identity and all; only the person's close removes
   *  it (a nameless one's asks first); a newer record that can build it replaces it (_applyRemoteState). Returns the window. */
  placeholderFor(entry) {
    const id = String((entry && (entry.winId || entry.id)) || '');
    const stands = this.app.wm.windows.get(id);
    if (!id || (entry.type !== 'chat' && entry.type !== 'terminal') || (stands && !isFrame(stands))) return null;   // (a frame takes the tile in: the maker fills it)
    const win = this.app.wm.createWindow({ title: String(entry.title || '') || titleNameOf(entry) || t('Session'), type: entry.type, syncId: id });
    if (!win) return null;
    win._placeholderOf = JSON.parse(JSON.stringify(entry));
    this._paintPlaceholder(win);
    try { track('event', 'window-placeholder:' + (conversationOf(entry) ? 'stopped' : 'unavailable')); } catch {}
    return win;
  }

  /** what the close of a conversation's row that stands here without its view asks: its tile, and its frame in the seconds before (row B-b8f0) */
  _closeQuestions(win) {
    win.onCloseRequest = (o) => this._closeAsks(win, o); // the ✕ of one that names no conversation asks first (r3)
    // a GROUP's one question names what its close deletes for good (r4: tab-group.js requestCloseGroup) — then it is not asked again
    win.closeForGood = () => (conversationOf(win._placeholderOf) ? null : (titleNameOf(win._placeholderOf) || t('Session')));
  }
  _paintPlaceholder(win) {
    const entry = win._placeholderOf || {};
    const cid = conversationOf(entry);
    const box = win.content;
    if (!box) return;
    box.textContent = '';
    const line = (cls, text) => { const d = document.createElement('div'); d.className = cls; d.textContent = text; return d; };
    // a STOPPED tile is one press (its conversation resumes in place); an UNAVAILABLE one is a group of doors (r3) — a button
    // never holds buttons
    const tile = document.createElement(cid ? 'button' : 'div');
    tile.className = 'session-placeholder' + (cid ? ' can-resume' : ' is-unavailable');
    tile.dataset.placeholder = cid ? 'stopped' : 'unavailable';
    const name = titleNameOf(entry) || t('Session');
    tile.append(line('session-placeholder-name', name));
    // a REMOTE conversation's tile names its machine (r2) ON ITS OWN LINE (r3: appended to the one-line name, the ellipsis of a
    // normal-length title hid it), and its press resumes there
    const host = hostOf(entry);
    if (host) { tile.dataset.host = host; tile.append(line('session-placeholder-host', t('on {host}', { host: this.app._hostLabel?.(host) || host }))); }
    // the folder the record holds, on both kinds (r3); a record that holds none says so in its reason
    const cwd = String(entry.cwd || entry.openSpec?.cwd || '');
    if (cwd) tile.append(line('session-placeholder-where', cwd));
    const stopWhy = cid ? stoppedWhyFor(entry.backend || entry.openSpec?.backend, cid, this.app.sidebar?._allSessions) : ''; // a kept stopped session's reason
    if (stopWhy) tile.append(line('session-placeholder-why', stopWhy));
    tile.append(line('session-placeholder-say', cid ? t('Session stopped — click to resume') : t('Session unavailable')));
    this._closeQuestions(win);
    if (cid) { tile.onclick = () => this._resumePlaceholder(win); box.appendChild(tile); return; }
    // NO PRESS, THEREFORE DOORS (r3 — these are the windows the owner lost): why, in one line, and the three ways forward
    const why = placeholderWhy(entry, this.app.sidebar?._hostsData?.hosts || null);
    tile.setAttribute('role', 'group'); tile.setAttribute('aria-label', name);
    tile.append(line('session-placeholder-why', why === 'host' ? t('Its machine “{host}” is not paired with this hub.', { host: this.app._hostLabel?.(host) || host })
      : why === 'gone' ? t('The record of its conversation is gone from this hub.')
        : cwd ? t('This window was saved without its conversation, so it cannot be reopened from here.')
          : t('This window was saved without its conversation or its folder, so it cannot be reopened from here.')));
    const door = (key, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'agent-btn session-placeholder-door'; b.dataset.door = key; b.textContent = text; b.onclick = (e) => { e?.stopPropagation?.(); fn(); }; return b; };
    const doors = document.createElement('div'); doors.className = 'session-placeholder-doors';
    doors.append(
      // an older rollback point may still name its conversation: the dialog opens ON the newest one that does (the server reads them)
      door('rollback', t('Restore a previous layout…'), () => this.app._showLayoutHistory?.({ desktopId: win._desktopId || this.app.desktopManager?.activeDesktopId || null, entry: win._placeholderOf, name })),
      // the session list on ALL, searched by the window's name (r4: its conversation may be running — never narrowed to
      // Stopped) — the conversation is opened there by hand; one match is marked
      door('sessions', t('Open the session list'), () => this.app.sidebar?.showSessionsNamed?.(name)),
      door('remove', t('Remove'), () => this._askRemovePlaceholder(win)));
    tile.append(doors);
    box.appendChild(tile);
  }

  /** A user close of a placeholder (requestClose's `onCloseRequest`): a tile that names no conversation asks first — its entry
   *  leaves the record for good (r3: never a silent permanent delete); a stopped tile's conversation stays in the list, it closes.
   *  `asked` = the person already answered a question that named it (a group close's — r4: one question, all or nothing). */
  _closeAsks(win, { asked = false } = {}) {
    if (!win || win._removeConfirmed || asked || conversationOf(win._placeholderOf)) return true;
    this._askRemovePlaceholder(win);
    return false;
  }
  async _askRemovePlaceholder(win) {
    const id = win.id, name = titleNameOf(win._placeholderOf) || t('Session');
    const yes = await this.confirmRemovePlaceholder({ name });
    if (!yes || this.app.wm.windows.get(id) !== win) return false;
    win._removeConfirmed = true;
    this.app.wm.requestClose(id); // the person's close (the record drops it as 'closed'; every client closes it)
    return true;
  }
  confirmRemovePlaceholder({ name }) {
    return showConfirmDialog({ title: t('Remove this window?'), message: t('“{name}” is deleted from this desktop’s layout for good. Only an older rollback point (Restore a previous layout…) still holds it.', { name }), confirmText: t('Remove'), danger: true });
  }

  /** The placeholder's press: the conversation resumes IN ITS PLACE (its box, its desktop) — the tile is the row, re-opened AS ITSELF
   *  (lane phone-resume-keeps-layout r2, N4: closed here first, the row went as 'closed' and a new id was minted — on a phone with no box,
   *  refused, then lost): resumeSession closes it as its re-opening (`fromWin`), the resumed window takes its id. */
  _resumePlaceholder(win) {
    const e = win && win._placeholderOf;
    const cid = conversationOf(e);
    if (!cid || !this.app.wm.windows.has(win.id)) return;
    const backend = e.backend || e.openSpec?.backend || 'claude';
    this.app.resumeSession?.(cid, e.cwd || e.openSpec?.cwd || '', titleNameOf(e) || 'Session', { backend, backendSessionId: cid, hostId: hostOf(e) || undefined, fromWin: win.id });
  }

  /** Is `win` a DEAD view (a read-only chat, an exited terminal) for which the record names ANOTHER session to attach (r2 N2)? A live
   *  view is never rebuilt by a record (it is the newer fact), nor a view whose record names a session the hub lists as stopped. */
  _deadFor(win, now) {
    if (!win || !now || now.action !== 'attachSession' || !now.serverId || (win.type !== 'chat' && win.type !== 'terminal')) return false;
    if (win._endedFork) return false;   // 主开发 r13606: an ENDED FORK's window (no open spec) is never a dead view a record re-keys — on the desktop on show or one not on show (desktop-manager cacheRemoteState)
    const was = win._openSpec || {};
    if (was.action === 'attachSession' && was.serverId === now.serverId) return false;
    if ((was.backendSessionId || null) && now.backendSessionId && was.backendSessionId !== now.backendSessionId) return false; // another conversation: not this row's re-key
    const v = this.app.sessions?.get(win.id);
    if (!v || !(v._readOnly || win.exited)) return false;
    return !(this.app.sidebar?._allSessions || []).some((x) => x.webuiId === now.serverId && x.status === 'stopped');
  }

  /** A placeholder leaves IN PLACE for the window a newer record can build under the same id — closed INSIDE the apply (the
   *  apply's own close: no held close, nothing owed — guard 1), the record that names it rebuilt at once by the caller. */
  _dropPlaceholder(win) {
    this.app.wm.closeWindow(win.id);
  }

  /** The attach recipe for a spec-less SESSION entry whose conversation runs now (the sidebar's live row names it) — the
   *  window a resume on another page opened, recorded by its conversation before its create answered; null when none runs. */
  _liveSpecOf(rw) {
    const cid = conversationOf(rw);
    if (!cid || rw.openSpec) return null;
    const backend = rw.backend || 'claude', host = hostOf(rw);
    const live = (this.app.sidebar?._allSessions || []).find((s) => s && s.webuiId && !s.early?.fork && (s.backend || 'claude') === backend && (s.backendSessionId || s.sessionId) === cid && (!host || (s.host || null) === host));
    if (!live) return null;
    // the row's host is the recipe's (r2 — never dropped); a remote row's cwd is a DISPLAY key («host: /path»), never a recipe's
    return { action: 'attachSession', serverId: live.webuiId, backend, backendSessionId: cid, hostId: live.host || null, sessionKey: `${backend}:${cid}`, name: titleNameOf(rw), cwd: rw.cwd || (live.host ? '' : live.cwd || ''), mode: rw.type === 'terminal' ? 'terminal' : 'chat' };
  }

  // Capture current workspace state (complete)
  // Only captures windows belonging to the active desktop (if desktops are enabled)
  captureState() {
    return { windows: this.captureWindows(this.app.desktopManager?.activeDesktopId), ...this.captureChrome() };
  }

  /** The page's captures of the windows it has BUILT on `desktopId` (the active desktop also owns an untagged
   *  window, as captureState always did). What a desktop record is merged with — never the record itself: a desktop
   *  the page has not built holds windows this list cannot know (userW inc-mun7qjmw-iksh, src/lib/desktop-record.js). */
  captureWindows(desktopId) {
    const activeDesk = this.app.desktopManager?.activeDesktopId;
    const windows = [];
    for (const [id, win] of this.app.wm.windows) {
      if (desktopId) {
        if (win._desktopId ? win._desktopId !== desktopId : desktopId !== activeDesk) continue;
      } else if (activeDesk && win._desktopId && win._desktopId !== activeDesk) continue; // Skip windows on other desktops
      const winState = this.captureWin(win, id);
      if (winState) windows.push(winState);
    }
    return windows;
  }

  /** ONE window's capture (null for the stage placeholder). */
  captureWin(win, id = win?.id) {
    { // (a bare block: the body kept at the indentation it had inside captureState's loop)
      if (!win) return null;
      // The stage placeholder is a stage-only pseudo-window — it must never
      // enter a desktop record (a pre-guard drag once retagged one onto a
      // normal desktop and autosave captured it).
      if (win.type === 'stage-placeholder' || win._isStagePlaceholder) return null;
      if (win.type === 'form') return null; // lane dialog-yield: a FORM is this client's own, like a popover — no layout, sync, desktop or preset record
      if (win._endedFork) return null; // 主开发 r13471: an ENDED FORK's window is never saved — a reload, another device and the boot restore never bring its slot back as the source
      const el = win.element;
      const termSession = this.app.sessions.get(id);
      // Ensure gridBounds is up to date
      if (!win.gridBounds) this.app.wm._captureGridBounds(win);
      // THE ONE CLIENT CAPTURE keeps no record's words (lane-redact verify r7): every copy this page keeps of its own layout
      // — the autosave it last sent, a named preset, the record of a desktop it switched away from, the stage's — is made
      // here, and a window titled by a record's words (the Job input window names its job) is recorded under its generic
      // title, as the server's choke point keeps it; the live window re-titles itself from the store when it replays
      const winState = {
        winId: id,
        title: wordlessTitleOf(win._openSpec, win.title), type: win.type,
        isMinimized: win.isMinimized, isMaximized: win.isMaximized,
        gridBounds: win.gridBounds,
        zIndex: ownHeight(el),   // one that lies lower here for the person's typing alone is saved at its own height (r19284)
      };
      if (win._isSnapped) { winState.isSnapped = true; winState.preSnapBounds = frameHeld(win._preSnapBounds); }
      const back = win.isMaximized ? wayBack(win.prevBounds) : null; if (back) winState.preMaxBounds = back;   // the frame it goes back to, for a page loaded anew and for the other pages (r20144)
      // openSpec: serializable recipe to recreate this window on another client
      if (win._openSpec) winState.openSpec = win._openSpec;
      // Architectural safeguard: a NON-transient window persisted without an
      // openSpec can't sync or restore cross-client (it silently vanishes on
      // the other clients / after refresh — the exact class of bug that hit
      // desktop/usage/browser). Breadcrumb it once per type so a future window
      // type added without an openSpec surfaces in Diagnostics instead of
      // failing quietly. chat/terminal are exempt: they restore by session
      // identity (backendSessionId) and get their openSpec asynchronously
      // after the 'created' reply. stage-placeholder is exempt by design.
      else if (!win._placeholderOf && !isTransientWindowType(win.type)) {
        this._noSpecWarned ||= new Set();
        if (!this._noSpecWarned.has(win.type)) {
          this._noSpecWarned.add(win.type);
          try { track('event', 'window-no-openspec:' + win.type); } catch {}
        }
      }
      // A kind's own saved fields (an explorer's folder + host, a viewer's or editor's file, a web view's URL; a chat's or a terminal's
      // session identity — slice 2, r6504) are ITS registration's capture row (B-cfe6: window-types windowTypeCapture), never a
      // literal type branch here; the context is the page's facts a conversation kind is saved by
      Object.assign(winState, windowTypeCapture(win, { session: termSession, sessions: this.app.sidebar?._allSessions || [], legacyIdFor }) || {});
      // Tab chain persistence (+ §4.6's layout / split — a missing layout reads
      // as 'tabs', so old records need no migration; a PHONE carries the split
      // it cannot display and never writes its own flattening back)
      if (win._tabChain) {
        const c = win._tabChain;
        winState.tabChain = { tabs: [...c.tabs], active: c.active, layout: c.layout === 'split' ? 'split' : 'tabs', order: [...(c.order || c.tabs)] };
        if (c.layout === 'split' && c.split) winState.tabChain.split = { pair: [...c.split.pair], ratio: c.split.ratio, dir: 'row', left: [...(c.split.left || [])], right: [...(c.split.right || [])] }; // split tabs v2: the strip order + the SIDES (a missing field reads as the pre-v2 default — repaired by rule)
        winState.isTabGuest = c.tabs[0] !== id;
        // 主开发 r13556 / r13564: an ENDED FORK's window is in no record, so no chain written names it (a restore waits for every member it names)
        const endedTabs = c.tabs.filter((m) => String(m) !== String(id) && !!this.app.wm.windows.get(m)?._endedFork);
        if (endedTabs.length) { const left = withoutMembers(winState.tabChain, endedTabs.map(String)); if (left) { winState.tabChain = left; winState.isTabGuest = String(left.tabs[0]) !== String(id); } else { delete winState.tabChain; delete winState.isTabGuest; } }
      } else {
        const pc = this.pendingChainOf(id); // a member of a chain still waiting for its last member: the RECORD's chain, never flat
        if (pc) { winState.tabChain = JSON.parse(JSON.stringify(pc)); winState.isTabGuest = pc.tabs[0] !== id; }
      }
      if (win._placeholderOf) return placeholderCapture(win._placeholderOf, winState); // lane layout-stopped-window: the record's entry, as it is
      return winState;
    }
  }

  /** The non-window fields of a capture: the active desktop's grid + the global chrome every record carries. */
  captureChrome() {
    const grid = this.app.wm.grid;
    const theme = this.app.themeManager.current;
    const globalFontSize = this.app._fontSize;
    const globalFontFamily = this.app._fontFamily;
    const sidebarOpen = this.app.sidebar.isOpen;
    const taskbarHeight = document.getElementById('taskbar')?.offsetHeight || null;
    const tbScaleRaw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--toolbar-scale'));
    const toolbarScale = (tbScaleRaw && Math.abs(tbScaleRaw - 1) > 0.02) ? tbScaleRaw : null;
    // Companion LEGACY field: pre-2.254.0 bundles read only toolbarHeight —
    // emitting the equivalent px keeps a mixed-version fleet stable (the old
    // client applies+re-echoes 48, which migrates back to 1.2 — round-trip;
    // without it old clients re-echo their fixed 40 forever)
    const toolbarHeight = Math.round(40 * (toolbarScale || 1));
    return { grid, theme, globalFontSize, globalFontFamily, sidebarOpen, taskbarHeight, toolbarScale, toolbarHeight };
  }

  // Restore workspace from state (used for autosave restore on startup)
  /** `front` false: the caller lays more rows of this desktop behind it, and says who is in front once every group stands (desktop-manager.js _replayMissing) */
  async restoreState(state, { front = true } = {}) {
    const replayAt = this.app._openStartNow?.();   // B-c87d r558: the open's start is the act that asked for this replay (a desktop switch), read before the reads below
    const pressed = this.app._carryPress?.().pressed === true;   // row B-0577: …and so is whether a person's press asked for it: the windows it lays are then theirs
    if (!state || !state.windows) return;

    // Resume-all offer (2.250.0): collect the stopped sessions restored as
    // read-only windows so we can offer ONE bulk-resume popup after boot
    // instead of making a user with dozens of sessions click Resume N times.
    // Only meaningful during the initial boot restore — `_bootStoppedSessions`
    // is armed by loadAutoSave and null afterwards, so desktop-switch replays
    // don't collect.
    const collectStopped = (sessionId, cwd, name, opts) => {
      if (!this._bootStoppedSessions) return;
      const key = (opts?.backend || 'claude') + ':' + (opts?.backendSessionId || sessionId) + ':' + (opts?.hostId || '');
      if (this._bootStoppedSessions.some((d) => d.key === key)) return;
      this._bootStoppedSessions.push({ key, sessionId, cwd, name, opts });
    };

    // THE LAYER LAW's read half (§6b item 10): the record on disk taken whole — its preference, arrangement and chrome
    // only where this viewport class applies them (a phone: the membership and a desktop's minimize; its sidebar stays
    // as this page has it, closed at boot)
    const layers = applyForViewport(this._viewport(), state, { source: 'boot' });
    const { arrangement, chrome, preference } = layers;
    // Restore theme
    if (preference && preference.theme) {
      this.app.themeManager.apply(preference.theme);
    }

    // Restore grid
    if (arrangement && arrangement.grid) {
      this.app.wm.setGrid(arrangement.grid.rows, arrangement.grid.cols);
    }

    // Restore taskbar height
    if (chrome && chrome.taskbarHeight) {
      this._applyTaskbarHeight(chrome.taskbarHeight);
    }
    if (chrome) this._applyToolbarState(chrome); // incl. explicit-null reset — a stale localStorage must not resurrect an erased scale at boot

    // Restore sidebar
    if (chrome && chrome.sidebarOpen !== undefined) {
      this.app.sidebar.toggle(chrome.sidebarOpen);
    }

    // THE PLACES FIRST, THE CONTENTS BEHIND THEM (row B-b8f0). Every row stands in this turn: one whose opener makes its window at once
    // is made now, in its place; a conversation waits for the two lists below in a FRAME, and so does a file for its look at the disk. The
    // tab groups form at once, for every member stands. What comes later goes into its frame and moves nothing
    const wm = this.app.wm, app = this.app, dm = app.desktopManager, desk = dm?.activeDesktopId || null, id = (ws) => String(ws.winId || ws.id || '');
    const behind = (ws) => {   // its view is told its size once it stands; a terminal is drawn again after its attach (SIGWINCH via size toggle)
      setTimeout(() => { const w = wm.windows.get(id(ws)); if (w && w.onResize) w.onResize(); }, 200);
      setTimeout(() => { const term = app.sessions.get(id(ws)); if (term?.forceRedraw) term.forceRedraw(); }, 2000);
    };
    /** a batch of rows laid: what it lays is a record laid again (row B-0577), its opens start at the replay's act (B-c87d r558), one bookkeeping pass for all (window.js _notify) */
    const batch = (rows, lay) => {
      const byRecord = app._byRecord; app._byRecord = true; app._replayPressed = pressed; wm._restoring = true; app._replayStart = replayAt && typeof replayAt === 'object' ? replayAt : null;
      try { for (const ws of rows) lay(ws); }
      finally { wm._restoring = false; app._replayStart = null; app._replayPressed = false; app._byRecord = byRecord; wm._notify(); wm._scheduleOverlapUpdate?.(); }
    };
    const later = [];
    const rows = state.windows.filter(Boolean).map((ws) => (id(ws) ? ws : { ...ws, winId: 'win-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6) }));   // (a record older than the ids)
    batch(rows.filter((ws) => !wm.windows.has(id(ws))), (ws) => {   // A WINDOW IS NEVER BUILT TWICE FOR ONE ENTRY (lane layout-stopped-window r2): what stands, stands
      const a = arrangementFor(layers, ws), waits = isSession(ws) || (ws.openSpec?.action && !getOpenAction(ws.openSpec.action));   // (a plugin's kind may be there once the lists are read)
      if (!waits && !ws.openSpec?.action && !windowTypeRestore(ws.type)) return; // nothing to build it from (settled by its attempt, as before)
      const win = this.layRow(ws, { a, desk, last: false, open: waits ? null : () => this._byKind(ws) });
      if (isFrame(win) && !win._frame.out) later.push(ws); else behind(ws);
    });
    this.queueRecordChains(desk, state);
    if (front) this._frontOfLaid(desk);
    this.restoreChainsQueued = Promise.resolve();   // STAGE B (r7043): the chain step as a FACT — a view the restore held off-screen judges itself displayed only behind it (chat-view.js); it is behind us now
    if (!later.length) return;

    // Wait for active sessions list from server
    let activeSessions = [];
    let allSessions = [];
    try {
      const data = await this._bootJson('/api/active');
      activeSessions = data.sessions || [];
    } catch {}
    // Also fetch all sessions (including stopped) for view-only fallback
    try {
      const data = await this._bootJson('/api/sessions'), list = data && (data.sessions || data);
      allSessions = Array.isArray(list) ? list : [];   // (the hub's «no» is no list: a stopped conversation is its tile then)
      noteStoppedRows(allSessions); // the read-only windows built below say why before the sidebar has its list
    } catch {}

    // B-cfe6 slice 2 (r6504): the page's facts a conversation kind's restore row reads (window-layout-rows.js conversationRestore)
    const hidden = (ws) => !!wm.windows.get(id(ws))?._hiddenByDesktop;   // the person went on to another desktop meanwhile
    const restoreCtx = this._talkFacts(activeSessions, allSessions, { collectStopped,
      shownOf: (w) => !hidden(w) && !restoredHidden(w, { arrangement: arrangementFor(layers, w), windows: (state && state.windows) || [] }) });   // STAGE B: a window this restore holds off-screen gets no transcript byte until it is shown (the chat row reads it)
    batch(later, (ws) => { if (this.fillRow(ws, () => this._byKind(ws, restoreCtx))) behind(ws); });
    // Session Properties looks its conversation up in the page's own list, which may come behind these reads: asked for once more with the next one
    if (later.some((ws) => ws.openSpec?.action === 'openSessionProps' && isFrame(wm.windows.get(id(ws))))) { const end = app.sidebar?.hearList?.(() => { end?.(); this.kindCame('openSessionProps'); }); }
  }

  // Auto-save (debounced, triggered on every window change)
  // Won't fire until initial restore is complete
  scheduleAutoSave() {
    if (this._scratch) return; // B-225b: a scratch surface never arms its autosave (nothing it shows is the hub's)
    this._clockTick(); // a save after a sleep: its act's time is re-armed before guard 2 reads it (verify r5 ①)
    // Dynamic desktop: while staged, the ONLY thing to persist is the stage's
    // own grid config (through the stage store — desktop autosave stays
    // suppressed). Intercept BEFORE the restore gates: they exist to protect
    // desktop records, and letting them drop this call silently lost the grid
    // (smoke-caught: _restoring was still true when the user set a grid).
    if (this.app.stage?.isActive) { this.app.stage.onStageLayoutChanged(); return; }
    // Under a gate (the apply's 1 s cooldown, the boot's 5 s, a switch's 1 s) a save the USER caused is DEFERRED past it,
    // never dropped (verify r3 ③); the apply's own churn (inside `_applying`, or with no input since the apply cleared
    // the dirty bit) still schedules nothing — guard 1 (anti-echo) holds
    if (this._restoring || this.app.desktopManager?._restoring) { this._deferSave(); return; }
    if (this._autoSaveTimer) clearTimeout(this._autoSaveTimer);
    this._saveAskedAt = Date.now(); // a save is DUE until one leaves (_flushOnLeave)
    this._autoSaveTimer = setTimeout(() => this._doAutoSave(), 500);
  }

  /** A PAGE THAT LEAVES TAKES ITS LAST CHANGE WITH IT (B-46fc — measured on the demo 2026-10-26: a door tap, then a phone reload
   *  soon after ⇒ the reloaded page showed another conversation): a save the person caused waits in the 500 ms debounce, and a page
   *  that leaves never runs that timer. At pagehide or when the page turns hidden, a save that is DUE goes now through _doAutoSave
   *  and every guard of it (a pointer still down re-arms it, the dirty expiry, the stale base, the breaker).
   *  NO SAVE IN THE MIDDLE OF A RESTORE (the cure of the batch-4 verdict): while a gate is up — the boot's 5 s, a desktop switch's
   *  1 s, a remote apply's cooldown — nothing leaves from here, hidden or leaving: the held save waits for the gate as it always
   *  did. The price, said: a page that leaves INSIDE such a gate loses the act its deferral held (the first cut sent it with the
   *  gates lowered; its own reader and the verdict's showed a mid-restore record could drop or misplace what the restore had not
   *  built, and an add-only frame half-carried a move). A deferral re-arms the dirty bit only for a PERSON's act it holds
   *  (`_deferUserAt`, the 1.1 s kind) — an owed-recipe deferral sends only its recipes (_doAutoSave's own road). A socket that is not
   *  open queues the frame (ws.js) and the page takes it away: said, not solved here. → whether a save left. */
  /** B-46fc part 2 — A SAVE NEVER STAYS IN A CLOSED SOCKET'S QUEUE AT THE LEAVE: the layout-sync frames the socket queued (it is not open)
   *  go to the hub by a request that outlives the page (fetch keepalive → POST /api/layout-sync — the same «apply a layout save» as the
   *  socket's). THE LAW (its round wgk4tnn0w): a frame leaves the queue for good only when the hub took it; a failed hand-off is owed again,
   *  and the hub's answers are heard as the socket's (src/lib/layout-handoff.js — PURE plan + the driver). → how many left. */
  _handOffQueued(why) {
    const runs = handOff(this.app.ws, {
      post: (text) => fetch('/api/layout-sync', { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: text }),
      inFlight: this._handOffInFlight || (this._handOffInFlight = new Set()),
      warn: (m) => console.warn('[layout] ' + m),
    });
    if (runs.length) { try { window.__vsOp?.('layout-handed-off', { why, n: runs.length }); } catch { } }
    return runs.length;
  }

  _flushOnLeave(why) {
    if (this._restoreArmed()) return false; // a restore armed this page's reload: nothing leaves at its leave (_restoreArmed)
    if (this._scratch) return false; // B-225b: a scratch surface takes nothing with it
    const timerDue = !!this._autoSaveTimer && this._saveAskedAt > (this._savedAt || 0), deferred = !!this._deferT; // asked AFTER the last save left (one asked in that same ms counts as left — a save sets _savedAt right after its own ask's debounce)
    if ((!timerDue && !deferred) || this.app.stage?.isActive) return false; // nothing due: the last asked save has left
    const dm = this.app.desktopManager;
    if (this._restoring || dm?._restoring) return false; // no save in the middle of a restore (above)
    // the person's act a deferral holds and an apply cleared the dirty bit of: re-armed — never for the owed-recipe kind
    const act = this._userDirty || (deferred && this._deferUserT === this._deferT && this._deferUserAt != null && !(this._savedAt > this._deferUserAt));
    clearTimeout(this._autoSaveTimer); this._autoSaveTimer = null;
    if (deferred) { clearTimeout(this._deferT); this._deferT = null; }
    this._deferUserAt = null; this._deferUserT = null;
    if (act && !this._userDirty) this._userDirty = true;
    const before = this._savedAt;
    this._doAutoSave();
    const sent = this._savedAt !== before;
    if (sent) { try { window.__vsOp?.('layout-save-on-leave', { why }); } catch { } }
    return sent;
  }

  /** A user-caused save under a gate waits for the gate (verify r3 ③): re-asked once it is expected open. An apply
   *  meanwhile clears the dirty bit — the deferred act is still this user's and unsaved (unless a save left since,
   *  `_savedAt`): the bit is re-armed at the act's REAL time (§6b guard 2's expiry keeps its meaning), the held
   *  move's / close's / ratio's rule. */
  _deferSave() {
    if (!this._userDirty && !this._applying && !this._deferT && this._owedDesks().size) { this._deferT = setTimeout(() => { this._deferT = null; this.scheduleAutoSave(); }, 200); return; } // an owed recipe (r4 N1) waits for the gate too — asked again every 200 ms until it opens; no dirty bit, no input time
    if (!this._userDirty || this._applying || this._deferT) return;
    const at = this._lastUserInputAt || Date.now();
    this._deferUserAt = at; // this kind holds a PERSON's act (B-46fc cure: a page leaving re-arms the dirty bit for it alone)
    this._deferT = setTimeout(() => {
      this._deferT = null; this._deferUserAt = null; this._deferUserT = null; // the stamp ends with its own timer (B-46fc cure 3)
      if (!this._userDirty && !(this._savedAt > at)) { this._userDirty = true; this._lastUserInputAt = Math.max(this._lastUserInputAt || 0, at); }
      this.scheduleAutoSave();
    }, 1100);
    this._deferUserT = this._deferT; // the stamp speaks only while THIS timer is the one pending (a later owed-recipe deferral is not it)
  }

  /** THE VIEWPORT CLASS this page writes as (§6b guard 10) — app.isMobile, the one predicate: a `phone` never writes
   *  arrangement (desktop-record.js captureForViewport) and stamps every layout-sync it sends `viewport: 'phone'`. */
  _viewport() {
    return this.app.isMobile ? 'phone' : 'desktop';
  }

  async _doAutoSave() {
    if (this._scratch) return; // B-225b: a scratch surface saves nothing
    this._clockTick(); // the timer that was pending at the lid-close fires at the wake: the act it carries is re-armed first (verify r5 ①)
    // Dynamic desktop: while the STAGE view is active the desktop-layout
    // autosave/broadcast is suppressed — the stage persists through its own
    // SyncStore, and capturing here would write stage-visible windows into a
    // normal desktop's record (cross-client chaos). Stage-level layout state
    // (its grid config) persists through the stage's own store instead.
    if (this.app.stage?.isActive) { this.app.stage.onStageLayoutChanged(); return; }
    if (this._restoring || this.app.desktopManager?._restoring) { this._deferSave(); return; } // a gate raised since the schedule: deferred, never dropped (verify r3 ③)
    if (!this._userDirty && this._owedDesks().size) { this._saveOwedRecipes(); return; } // a RECIPE this page owes the hub goes as its OWN save (r4 N1 — noteOwnRecipe)
    // Anti-echo: only broadcast state the USER caused. After applying a remote
    // state, our own follow-up timers (captureGridBounds, onResize chains)
    // schedule autosaves with a state that differs only by rounding — sending
    // those bounced every operation between clients several times.
    if (!this._userDirty) return;
    // A SAVE WHILE THE POINTER IS DOWN IS A SNAPSHOT OF AN UNFINISHED ACT (stage-blank verify r5): a tab torn off and held
    // for longer than the debounce went out standing on its old HOST's box (the detach copies the host's box onto the
    // torn window; the drop's own capture comes 250 ms after the release) — every other page showed it on its old host
    // for a moment, and a page that saved in that moment handed the box back as an agreeing record (measured). Wait for
    // the release, then once more for the drop's own capture; the dirty bit and its time stay the act's (§6b guard 2).
    if (this._pointerDown) { this._saveWaitsForDrop = true; this._autoSaveTimer = setTimeout(() => this._doAutoSave(), 300); return; }
    if (this._saveWaitsForDrop || (this._dropAt && Date.now() - this._dropAt < 400)) { this._saveWaitsForDrop = false; this._autoSaveTimer = setTimeout(() => this._doAutoSave(), 400); return; } // …and a drop released BEFORE the debounce fired, whose capture is still 250 ms away (noteDrop)
    // Dirty EXPIRES: a client whose last real input was minutes ago must not
    // broadcast — an idle tab (phone left open, a stray automation client)
    // with a stuck dirty bit would echo STALE positions after every remote
    // apply, reverting other clients' fresh drags and replaying old layouts
    // (real incident: leftover test tabs fought the user's two clients).
    if (!this._lastUserInputAt || Date.now() - this._lastUserInputAt > 60000) { this._userDirty = false; if (this._owedDesks().size) this._saveOwedRecipes(); return; } // (a recipe owed goes as its own — r4 N1)
    // THE STALE BASE (verify r3 ④): the reconnect's re-read failed for good — this page's records are older than the
    // server's; nothing is saved from them (the dirty desks stay dirty). The read is asked again; a success releases it.
    if (this._resyncStale) { if (!this._resyncing) this._resyncFromServer(); return; }
    const dm = this.app.desktopManager;
    // The desktops this page CHANGED but does not show (a move's target and source) go first: their HELD record —
    // the server's record plus this page's change — never a list derived from the page, which for a desktop not
    // opened since the page loaded holds none of its windows (userW inc-mun7qjmw-iksh: HR 3 → 1)
    // every record of this save carries `sentAt`; the server's ack of each names it back, and only then are the acts it
    // carries released (verify r5 ⑤: a save that left on a socket the server never read used to count as sent — the
    // reconnect's re-read reversed the act and nothing re-sent it). A refused record releases nothing.
    const sentAt = Date.now(), sentDesks = [];
    dm?.normalizeDups?.(); // ONE CONVERSATION, ONE WINDOW ENTRY (userW inc-mw1ogdno-5jny): a held copy of a session this page shows leaves, as 'dup'
    for (const d of this._owedDesks()) dm?.markDirty?.(d); // an owed recipe's desktop not on show (the person switched since its answer) goes too (r4 N1)
    for (const d of dm?.takeDirty?.() || []) {
      const st = dm.recordFor(d);
      if (dm.holdsBack?.(d, st)) continue; // THE BREAKER (inc-mw1ogdno-5jny): the very record the server refused is never re-sent
      this.app.ws.send({ type: 'layout-sync', state: st, desktopId: d, evidence: dm.evidence(), sentAt, viewport: this._viewport(), base: dm.stampOf?.(d) });
      sentDesks.push(d);
      dm.noteSent(d, st, sentAt);
    }
    this._savedAt = Date.now(); // a deferred save's witness (verify r3 ③): an act older than this left with this save
    const desktopId = dm?.activeDesktopId;
    // THE RECORD, never the bare DOM capture (userW inc-mun7qjmw-iksh): the desktop's held record merged with the
    // windows the page built there — a window still being built stays; only one the page could not build leaves
    const state = dm?.recordFor && desktopId ? dm.recordFor(desktopId) : this.captureState();
    // No-op guard: focus clicks and timers frequently schedule saves with an
    // unchanged state — skip the send (and the server disk write + rebroadcast
    // + every other client's full diff pass) when nothing actually changed.
    const json = JSON.stringify({ state, desktopId });
    if (desktopId && dm?.holdsBack?.(desktopId, state)) { this.noteLayoutSent(sentDesks, sentAt); return; } // THE BREAKER: held until the person's act or a reload changes it
    // identical to the last record sent AND that send was READ (nothing owed for this desktop): a no-op — the state is carried
    // as of now (an act that changed nothing — a drag back to its place — is not held for a minute). While the last send is
    // still owed it is NOT a no-op: the held act's re-send after a reconnect IS that very text, and the server never read it
    // (verify r5 ⑤ on the real page: the drag on the desktop on show was kept but never reached the server)
    if (json === this._lastSentJson && !this._unacked.some((s) => s.desks.includes(desktopId || ''))) {
      this._markCarried(desktopId || '', sentAt);
      this._recipesCarried([desktopId || '']); // carried as of now
      this.noteLayoutSent(sentDesks, sentAt);
      return;
    }
    this._lastSentJson = json;
    // Full state to server for disk persistence (+ the evidence the server's shrink belt reads)
    this.app.ws.send({ type: 'layout-sync', state, desktopId, evidence: dm?.evidence?.() || [], sentAt, viewport: this._viewport(), base: desktopId ? dm?.stampOf?.(desktopId) : undefined });
    sentDesks.push(desktopId || '');
    this.noteLayoutSent(sentDesks, sentAt);
    if (desktopId) { if (dm?.noteSent) dm.noteSent(desktopId, state, sentAt); else dm?.noteWire?.(desktopId, state); }
  }

  /** THE OWED RECIPE'S OWN SAVE (lane phone-resume-keeps-layout r4 N1): the person caused nothing since — only the desktops of the
   *  recipes this page owes go (their held records, the desktop on show's too when it owes one), each once; never the person's dirty
   *  bit, never an input time (§6b guard 2 keeps its meaning), never a desktop that owes nothing (no echo). The breaker holds what the
   *  server refused; an identical record the server READ is carried as of now. */
  _saveOwedRecipes() {
    if (this._scratch) return; // B-225b: a scratch surface owes the hub nothing
    if (this._resyncStale) { if (!this._resyncing) this._resyncFromServer(); return; } // THE STALE BASE: nothing goes from it (verify r3 ④)
    const dm = this.app.desktopManager, owes = this._owedDesks(), at = Date.now(), desks = [];
    if (!dm) return; // a page with no desktops (the legacy single record): the person's next save carries it
    const active = dm.activeDesktopId || '';
    for (const d of owes) {
      if (!d || d === '__stage__') continue;
      const st = dm.recordFor?.(d);
      if (!st || dm.holdsBack?.(d, st)) continue; // THE BREAKER: the very record the server refused is never re-sent
      const json = JSON.stringify({ state: st, desktopId: d });
      if (d === active && json === this._lastSentJson && !this._unacked.some((s) => s.desks.includes(d))) { this._markCarried(d, at); this._recipesCarried([d]); continue; } // the record the server READ already: carried
      this.app.ws.send({ type: 'layout-sync', state: st, desktopId: d, evidence: dm.evidence?.() || [], sentAt: at, viewport: this._viewport(), base: dm.stampOf?.(d) });
      desks.push(d);
      if (dm.noteSent) dm.noteSent(d, st, at); else dm.noteWire?.(d, st);
    }
    this.noteLayoutSent(desks, at);
  }

  /** The ids of the closes this page holds (made here, not carried by a save yet) — a record read off the wire
   *  never brings them back (inc-mukeyzpt-lpou; the desktop manager's held records drop them too). */
  heldCloseIds() {
    return [...(this._heldCloses || new Map()).keys()].filter((id) => this._closeHeld(id));
  }

  /** A record the server REFUSED was reconciled (desktop-manager onSyncRefused): send the corrected one through the
   *  ordinary autosave — the dirty bit re-armed, never the input time (§6b guard 2's 60 s expiry keeps its meaning:
   *  an idle page sends nothing). */
  /** A RESTORE ARMED THIS PAGE'S RELOAD (found reading the 2.369.410 train's hosted red of test-layout-placeholder-ui ④ — 主开发's
   *  law): the restored point is the truth; this page's captures of the moment before it (a stale save's refusal, the adopted
   *  record + this page's captures) are no change a person made after it, and NOTHING of them leaves. ONE predicate, asked at the
   *  TWO roads such a save could leave by: the leave's flush, and the re-arm of a refused save — the old document lives on until
   *  the reload commits, so a re-armed save could still leave through the debounce after the reload was asked. The flag is set on
   *  exactly two roads (setup-flows: its own restore landed · app.js: another device's broadcast, each just before its reload);
   *  an instance field, it dies with the page. */
  _restoreArmed() { return this._restoreReload === true; }
  rearmSave() {
    if (this._restoreArmed()) return; // a restore armed this page's reload: a refused save is not re-armed (_restoreArmed)
    if (!this._lastUserInputAt || Date.now() - this._lastUserInputAt > 60000) return;
    this._userDirty = true;
    this._lastSentJson = null;
    this.scheduleAutoSave();
  }

  // Load auto-saved state on startup
  /** A first-paint request (B-0ece): at boot it rides the splash's retry ladder (boot-splash.js) — never an
   *  unbounded wait; afterwards (a desktop switch's restoreState) the plain fetch. */
  _bootJson(url) {
    return this._booting ? bootJson(url) : fetch(url).then((r) => r.json());
  }

  async loadAutoSave() {
    this._restoring = true;
    this._booting = true; this._bootRestoring = true;   // B-c87d: the restore's own opens are nobody's on this page (the splash takes every press)
    this._bootStoppedSessions = []; // arm the resume-all collector (see restoreState)
    try {
      const data = await this._bootJson('/api/layouts');
      this._savedPresets = data.saved || {};
      this._currentName = data.current || null;

      // Bar-scale boot heal BEFORE the delegate: restoreState only runs when
      // the active desktop has windows, so an explicit-null reset in the
      // persisted state must be honored HERE too — else a stale localStorage
      // (applied by _setupToolbarResize moments ago) resurrects an erased
      // scale and the first autosave re-broadcasts it fleet-wide.
      const bootState = data.desktopMeta?.length ? data.desktops?.[data.desktopMeta[0].id]?.autoSave : data.autoSave;
      const bootBars = applyForViewport(this._viewport(), bootState || data.autoSave, { source: 'boot' }).chrome; // the bars are chrome: a phone keeps its own
      if (bootBars) this._applyToolbarState(bootBars);
      // Desktop-aware restore: delegate to DesktopManager
      if (this.app.desktopManager) {
        await this.app.desktopManager.loadFromServer(data);
        this.app._mobileNav?.restoreShown?.(); // the phone's window on show is this tab's own (§6b guard 10)
        // Fold NON-ACTIVE desktops' lazy saved states into the resume-all
        // collector. THE 2.331.0 WIRING: that commit shipped the pure
        // scanStoppedInDesktopStates + its unit test but this call site was
        // never staged — the fix sat dead for 24 releases and the same
        // report came back (userW, inc-msy27q2e). The scan mirrors
        // restoreState's aliveness logic; restoreState covers the active
        // desktop, this covers everything else.
        try {
          if (this._bootStoppedSessions) {
            const [act, all] = await Promise.all([
              this._bootJson('/api/active').catch(() => ({})),
              this._bootJson('/api/sessions').catch(() => ({})),
            ]);
            const activeId = this.app.desktopManager.activeDesktopId;
            const found = scanStoppedInDesktopStates(data, activeId, act.sessions || [],
              all.sessions || all || [], (bsid) => this.app.sidebar?.getCustomName?.(bsid));
            for (const d of found) {
              const key = (d.opts?.backend || 'claude') + ':' + (d.opts?.backendSessionId || d.sessionId) + ':' + (d.opts?.hostId || '');
              if (!this._bootStoppedSessions.some((x) => x.key === key)) this._bootStoppedSessions.push({ key, ...d });
            }
          }
        } catch { }
      } else {
        // Fallback: original single-desktop restore
        const toRestore = data.autoSave;
        if (toRestore && toRestore.windows && toRestore.windows.length > 0) {
          await this.restoreState(toRestore);
        }
      }
    } catch (e) { if (e && e.code === 'store_unread') this._enterScratch(e.held); } // B-225b: the desktops HELD — a scratch surface, never «Desktop 1» made of nothing
    // Offer a bulk resume for the sessions that came back stopped, then disarm
    // the collector so later desktop-switch replays don't re-prompt.
    const stopped = this._bootStoppedSessions || [];
    this._bootStoppedSessions = null; this._bootRestoring = false;   // B-c87d: the restore ended — the splash goes now; an open from here is the person's (the 5 s below is the autosave's)
    if (stopped.length >= 2) setTimeout(() => this._offerResumeAll(stopped), 1200);
    // Allow autosave after restore is complete (with extra delay for windows to attach)
    setTimeout(() => { this._restoring = false; this._booting = false; }, 5000);
  }

  // Bulk-resume the sessions that restored stopped (2.250.0). resumeSession
  // already replaces the matching read-only window; the resumes go ONE AT A TIME,
  // each when the previous one's create has ended (resume-pacer.js — never a clock).
  async _offerResumeAll(stopped) {
    // lane end-obeys-verdict (主开发's must 4): the offer is for what a RESTART interrupted — a conversation a person or an agent
    // ENDED on purpose is never in it, and the «process ended while the server was down» count reads the REASON, never any sentence
    const reasonOf = (d) => stoppedReasonFor(d.opts?.backend, d.opts?.backendSessionId || d.sessionId, this.app.sidebar?._allSessions);
    stopped = stopped.filter((d) => reasonOf(d) !== 'ended' && reasonOf(d) !== 'may-run');   // B-0bd4 U2 (r7574 (b) (2)): a may-run mark is never offered either
    stopped = stopped.filter((d) => reasonOf(d) !== 'exited-by-itself');   // B-882d's wider gap (主开发 r9147): an end BY ITSELF is no restart's interruption — never in this offer (its row says how it ended; a person resumes it there)
    if (stopped.length < 2) return;   // nothing left, or one window: no offer — armed on the count AFTER the filter (the caller's ≥ 2 rule)
    // WHY (lane dead-socket-keeps-chat-meta): the ones a boot kept stopped because their process ended while it was down
    const pooled = (d) => stoppedByPoolFor(d.opts?.backend, d.opts?.backendSessionId || d.sessionId, this.app.sidebar?._allSessions);   // B-87fd r5961: the pool's restart, the server up
    const ended = stopped.filter((d) => reasonOf(d) === 'dead-socket-at-boot' && !pooled(d)).length, byPool = stopped.filter(pooled).length;
    // B-864f: while the vault is LOCKED (every restart) a conversation whose folder is on a machine or a storage mount cannot
    // start yet — the offer says so and unlocks FIRST; the resumes begin at the unlock or when the unlock dialog closes, whichever first (unlocked, or 「稍后」:
    // then such a conversation waits in its window and resumes once the vault is unlocked)
    const { vaultFacts, unlockThen, refreshVaultFacts } = await import('./vault-unlock.js');
    if (!vaultFacts()) await refreshVaultFacts();   // a slow hub's page may not have read them yet (fetchJson never throws)
    const locked = vaultFacts()?.state === 'locked';
    const ok = await this.askResumeAll({
      title: t('Resume interrupted sessions?'),
      message: t('{n} sessions were interrupted (the server or a machine restarted) and reopened as read-only history. Resume all of them now?', { n: stopped.length }) // plain words: showConfirmDialog prints its message as TEXT (the tags showed, literally)
        + (ended ? ' ' + t('{n} of them stopped because their process ended while the server was down.', { n: ended }) : '')
        + (byPool ? ' ' + t('{n} of them were restarted by their pool to move them to another account, and their resume did not start.', { n: byPool }) : '')
        + (locked ? ' ' + t('The vault is locked: a conversation whose folder is on a machine or a storage mount waits for it, so unlock first.') : ''),
      confirmText: locked ? t('Unlock and resume all {n}', { n: stopped.length }) : t('Resume all {n}', { n: stopped.length }),
    }).catch(() => false);
    if (!ok) { this._keepOffer(stopped); return; } // dismissed: a door stays while they stay stopped (B-6352)
    this._keepOffer(null);
    try {
      if (locked && vaultFacts()?.state === 'locked') return await new Promise((done) => unlockThen(() => done(this._resumeAll(stopped)), { ended: () => done(null) }));   // B-864f: unlock FIRST — on the dialog's close OR the unlock, whichever first (a removed dialog runs no closers); a RESET meanwhile is no unlock: `ended` gives the door back (cure 4)
      if (locked && vaultFacts()?.state !== 'unlocked') return null;   // cure 4 (its read): a reset that landed while the question was open — no unlock happened: nothing resumed, the finally gives the door back
      return await this._resumeAll(stopped);
    } finally { this._keepOffer(stopped); } // a Stop, a refusal, a throw: the ones still stopped keep their door
  }

  /** The offer's question (showConfirmDialog — a method, so a suite answers it the way confirmRemovePlaceholder is answered). */
  async askResumeAll(q) {
    const { showConfirmDialog } = await import('./utils.js');
    return showConfirmDialog({ title: q.title, message: q.message, confirmText: q.confirmText }); // ONE options object (test-approval-census §1b — the blank «Confirm / OK» dialog)
  }

  /** THE OFFER HAS A WAY BACK (B-6352 — userW 2026-11-16 closed the boot offer by mistake after a restart, and only a reload brought
   *  it back): the list the offer named is kept, and the Resume bar of each of ITS windows still stopped carries «Resume all N»
   *  (a window of another conversation shows no door: its press would resume others) — N = the offer's conversations the
   *  sidebar lists as stopped whose window still stands (a desktop's held record or a window this page built: one the person
   *  closed, or a conversation deleted, no longer counts), re-counted whenever the sidebar's list changes (paintOfferDoors). The
   *  press asks the same question over those and resumes them the same way (paced, resume-pacer.js); under two left the door
   *  hides (a window's own Resume is the one door). The group button of the sidebar is NOT this: it resumes every stopped session
   *  of a group, old ones too. */
  _keepOffer(list) {
    this._resumeOffer = list && list.length ? list : null;
    this.paintOfferDoors();
  }
  _offerLeft() {
    if (!this._resumeOffer) return [];
    const key = (backend, id) => (backend || 'claude') + ':' + id, stopped = new Set(), standing = new Set();
    for (const r of this.app.sidebar?._allSessions || []) if (r && r.status === 'stopped') stopped.add(key(r.backend, r.backendSessionId || r.sessionId)); // one linear pass per repaint
    for (const [, st] of this.app.desktopManager?._savedStates || []) for (const w of (st && st.windows) || []) { const c = conversationOf(w); if (c) standing.add(key(w.backend || w.openSpec?.backend, c)); }
    for (const [, w] of this.app.wm?.windows || []) { const s = (w && w._openSpec) || {}; if (s.backendSessionId) standing.add(key(s.backend, s.backendSessionId)); }
    return this._resumeOffer.filter((d) => { const k = key(d.opts?.backend, d.opts?.backendSessionId || d.sessionId); return stopped.has(k) && standing.has(k); });
  }
  /** A stopped window's Resume bar (chat-view _showResumeBar, with its conversation `conv` = {backend, id}) takes the door; it shows
   *  while two or more of the offer's conversations are left AND this window's is one of them. */
  offerDoor(bar, conv = null) {
    if (!bar || typeof document === 'undefined') return null;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chat-resume-btn chat-resume-all-btn';
    b._conv = conv && conv.id ? (conv.backend || 'claude') + ':' + conv.id : null;
    b.onclick = () => this.reopenResumeOffer();
    bar.appendChild(b);
    (this._offerDoors || (this._offerDoors = new Set())).add(b);
    this._paintDoor(b, this._offerLeft()); // ITS OWN paint only — its bar is inserted by chat-view right after; another bar's birth judges nobody
    return b;
  }
  /** One door: shown when two or more of the offer's conversations are left and its window's is one of them. */
  _paintDoor(b, left) {
    const n = left.length, show = n >= 2 && !!b._conv && left.some((d) => (d.opts?.backend || 'claude') + ':' + (d.opts?.backendSessionId || d.sessionId) === b._conv);
    b.hidden = !show;
    b.textContent = show ? t('Resume all {n}', { n }) : '';
  }
  /** Every door repainted; `judge` (the sidebar's merges only — never an offer kept, a press, a door's birth): a door whose bar left
   *  the page (the window closed or resumed), or never stood on it at two such merges in a row, is dropped (B-6352 cure 2: any
   *  paint used to judge, so a bar detached across an offer's repaints lost its door). */
  paintOfferDoors({ judge = false } = {}) {
    if (!this._offerDoors || !this._offerDoors.size) return;
    const left = this._offerLeft();
    for (const b of this._offerDoors) {
      if (b.isConnected) { b._shown = true; b._seenOff = false; }
      else if (judge) { if (b._shown || b._seenOff) { this._offerDoors.delete(b); continue; } b._seenOff = true; }
      this._paintDoor(b, left);
    }
  }
  /** The door's press: the same question over the offer's conversations still stopped (one question at a time). */
  async reopenResumeOffer() {
    const left = this._offerLeft();
    if (left.length < 2 || this._offerAsking) { this.paintOfferDoors(); return null; }
    this._offerAsking = true;
    try { return await this._offerResumeAll(left); } finally { this._offerAsking = false; }
  }

  /** The resume-all's resumes, PACED (lane resume-all-paced, L1 — the field incident of 2026-11-16: a fixed 400 ms clock fired 68
   *  creates in five minutes whatever the hub answered, and held its loop 10–139 s): src/lib/resume-pacer.js — ONE create in
   *  flight, the next when the previous one's create has ENDED; «Resuming i of n…» with Stop; a refusal or a failure of one said,
   *  the rest go on. → the number re-opened in their own rows (said once). */
  async _resumeAll(stopped) {
    // A RESUME RE-OPENS ITS ROW (lane phone-resume-keeps-layout, LAW 1): each conversation in its own row — its window id, box, z
    // and group, on its own desktop, whatever this viewport can show; `stay`: a bulk resume switches nothing
    // B-f64b cure: a row still being checked (it may run in another terminal) is never in a bulk resume — said, resumed by its own press
    const rows = this.app.sidebar?._allSessions || [];
    const go = (stopped || []).filter((d) => !unknownRowOf(rows, d.opts?.backend, d.opts?.backendSessionId || d.sessionId));
    if (go.length < (stopped || []).length) showToast(t('{n} not resumed: still checking whether they run in another terminal — resume each one by itself', { n: (stopped || []).length - go.length }), { type: 'info', duration: 6000 });
    const r = await resumePaced(this.app, go, { extra: { stay: true, bulk: true } });   // `bulk`: each one's history read waits behind a person's own window (L3)
    const kept = r.rows;
    // NOTHING SILENT (LAW 3): the conversations re-opened in their own rows are said once
    if (kept) showToast(kept === 1 ? t('Resumed 1 conversation where it was') : t('Resumed {n} conversations where they were', { n: kept }), { type: 'info', duration: 5000 });
    return kept;
  }

  // Save a named preset
  async savePreset(name) {
    // the desktop on show through THE ONE CAPTURE (desktop-manager.js captureBuilt): a preset saved on a phone carries the
    // held arrangement, never the phone's own z / full-screen boxes (phone-arrangement-verify F4); captureState = no manager
    const dm = this.app.desktopManager;
    const state = dm?.presetState ? dm.presetState() : this.captureState();
    try {
      const saved = await fetch(`/api/layouts/${encodeURIComponent(name)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
      if (saved && saved.status === 503) { let b = null; try { b = await saved.json(); } catch { } const h = heldBodyOf(b); if (h) { noteStoreHeld(h); showToast(storeHeldWords(h), { type: 'error' }); return; } } // B-225b: refused by name — never «saved» on this page
      await fetch('/api/layouts-active', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      this._savedPresets[name] = state;
      this._currentName = name;
    } catch {}
  }

  // Load a named preset — rearranges workspace without killing sessions
  async loadPreset(name) {
    const presetAt = this.app._openStartNow?.();   // B-c87d r558: the open's start is the person's load of the preset, read before the reads below
    const preset = this._savedPresets[name];
    if (!preset) return;

    // Get current active sessions (dtach-managed)
    let activeSessions = [];
    try {
      const res = await fetch('/api/active');
      const data = await res.json();
      activeSessions = data.sessions || [];
    } catch {}

    // Get all sessions (including stopped for resume)
    let allSessions = [];
    try {
      const res = await fetch('/api/sessions');
      const data = await res.json();
      allSessions = data.sessions || [];
    } catch {}

    // Track which current window IDs are matched to a preset window
    const matchedWinIds = new Set();

    // THE LAYER LAW's read half (§6b item 10): a preset is membership + arrangement — never a sidebar, the bars, a theme or
    // fonts (the moment it was saved is not the person's chrome now); on a phone the membership and the minimize only
    const layers = applyForViewport(this._viewport(), preset, { source: 'preset' });

    // Helper: apply position to a window from preset state
    const applyPosition = (winInfo, winState) => {
      if (!winInfo) return;
      const a = arrangementFor(layers, winState);
      if (a && a.gridBounds && !(a.isMaximized && winInfo.isMaximized)) {   // (one that stands maximized as the preset has it keeps the whole workspace: no box is drawn over it)
        winInfo.gridBounds = a.gridBounds;
        this.app.wm._applyGridBounds(winInfo);
      }
      // maximized and snapped as the preset has them, each with its way back (a tab's frame is its group's): it drew a maximized one's box alone, and the next press on «maximize» took that for the frame to go back to
      if (a && 'isMaximized' in a && !(winInfo._tabChain && winInfo._tabChain.tabs[0] !== winInfo.id)) { maxAsTold(this.app.wm, winInfo, a); snapAsTold(this.app.wm, winInfo, a); }
      if (a && a.zIndex) {
        winInfo.element.style.zIndex = a.zIndex;
        if (a.zIndex >= this.app.wm.zIndex) this.app.wm.zIndex = a.zIndex + 1;
      }
      this.app.wm.witnessGeometry?.(winInfo.id); // a named preset is the user's act on every window it places (verify r5 ③) — the ONE witness stamp in this file
      // Restore from minimized if preset says it should be visible
      if (a && !a.isMinimized && winInfo.isMinimized) {
        this.app.wm.restore(winInfo.id);
      } else if (a && a.isMinimized && !winInfo.isMinimized) {
        this.app.wm.minimize(winInfo.id);
      }
      setTimeout(() => { if (winInfo.onResize) winInfo.onResize(); }, 200);
      setTimeout(() => {
        const term = this.app.sessions.get(winInfo.id);
        if (term?.forceRedraw) term.forceRedraw();
      }, 2000);
    };

    // Restore grid — a desktop's arrangement (a phone's subset holds no grid: it never sets one)
    const arrangement = layers.arrangement;
    if (arrangement && arrangement.grid) {
      this.app.wm.setGrid(arrangement.grid.rows, arrangement.grid.cols);
    } else if (arrangement && 'grid' in arrangement) {
      this.app.wm.setGrid(null);
    }

    // THE OPEN CONVERSATION WINDOWS, a terminal's AND a chat's, by conversation id and by server id (B-b7c3 (c): these maps held
    // terminals only — an open chat the preset names was never matched, its attach found it standing and answered null, and the
    // minimize below took it). Each window is known by THE ONE CAPTURE's identity, the fields that wrote the preset's own row
    // (window-types windowTypeCapture: the conversation id from the sidebar's list, else its recipe's, else its resume's; the server id)
    const openTermByBackendSessionId = new Map(); // backend:sessionId -> { winId, win, term }
    const openTermByServerId = new Map(); // serverSessionId -> { winId, win, term }
    for (const [winId, win] of this.app.wm.windows) {
      const term = this.app.sessions.get(winId);
      const who = windowTypeCapture(win, { session: term, sessions: this.app.sidebar?._allSessions || [], legacyIdFor }) || {};
      if (who.backendSessionId) openTermByBackendSessionId.set(`${who.backend || 'claude'}:${who.backendSessionId}`, { winId, win, term });
      if (who.serverSessionId) openTermByServerId.set(who.serverSessionId, { winId, win, term });
    }

    // Build a map of currently open non-terminal windows for matching
    const openNonTermWindows = new Map(); // type:key -> { winId, win }
    for (const [winId, win] of this.app.wm.windows) {
      if (win.type === 'files' && win._explorerPath) {
        openNonTermWindows.set(`files:${win._explorerHost || ''}:${win._explorerPath}`, { winId, win });
      } else if (win.type === 'browser' && win._browserUrl) {
        openNonTermWindows.set(`browser:${win._browserUrl}`, { winId, win });
      } else if ((win.type === 'editor' || win.type === 'viewer' || win.type === 'hex-viewer') && win._filePath) {
        openNonTermWindows.set(`${win.type}:${win._filePath}`, { winId, win });
      }
    }

    // B-b7c3 (c): an attach that finds the conversation's window STANDING raises it and answers null (session-lifecycle
    // _focusExistingSession; _focusPendingAttach for one still attaching) — that window is the preset's: placed where the preset has
    // it, never left to the minimize below
    const placeStanding = (serverId, ws) => {
      for (const [winId, s] of this.app.sessions) {
        const win = s && s.sessionId === serverId && !matchedWinIds.has(winId) ? this.app.wm.windows.get(winId) : null;
        if (win) { matchedWinIds.add(winId); applyPosition(win, ws); return true; }
      }
      for (const [winId, win] of this.app.wm.windows) {
        if (!matchedWinIds.has(winId) && win._openSpec && win._openSpec.serverId === serverId) { matchedWinIds.add(winId); applyPosition(win, ws); return true; }
      }
      return false;
    };
    // B-b7c3 (b): what the preset could not give back, by kind — SAID at its end (presetNotBackWords), never dropped with no word
    const notBack = { stopped: 0, elsewhere: 0, away: 0, gone: 0, unopened: 0 };
    // a conversation this machine lists as running OUTSIDE VibeSpace (in another terminal, a tmux, another device's run — any state
    // but «stopped» that /api/active does not hold): never «stopped» — a person told to resume it would run it twice (r9056 (2))
    const listedOf = (backend, bsid) => (bsid ? allSessions.find((s) => (s.backend || 'claude') === backend && (s.backendSessionId || s.sessionId) === bsid) || null : null);

    // Track which backend session IDs have already been processed (prevent duplicates)
    const processedBackendSessionIds = new Set();
    let stillChecking = 0;   // B-f64b cure 2: the rows a person's preset left because they are still being checked — SAID at its end

    // Process each preset window
    for (const ws of preset.windows) {
      if (ws.type === 'terminal') {
        const backend = ws.backend || ws.openSpec?.backend || 'claude';
        const backendSessionId = ws.backendSessionId || ws.claudeSessionId || ws.openSpec?.backendSessionId;
        // Skip if we already processed this session (prevents duplicate resume)
        if (backendSessionId && processedBackendSessionIds.has(`${backend}:${backendSessionId}`)) continue;
        if (backendSessionId) processedBackendSessionIds.add(`${backend}:${backendSessionId}`);

        // Try to find an already-open window matching this terminal
        let existing = null;
        if (backendSessionId) {
          existing = openTermByBackendSessionId.get(`${backend}:${backendSessionId}`);
        }
        if (!existing && ws.serverSessionId) {
          existing = openTermByServerId.get(ws.serverSessionId);
        }

        if (existing) {
          // Already open — just reposition
          matchedWinIds.add(existing.winId);
          applyPosition(existing.win, ws);
          this.app.wm.focusWindow(existing.winId);
        } else {
          // Not open — check if session exists as active (attach) or stopped (resume). The live session: THE ONE resolution the
          // restore reads (desktop-record liveSessionOf — r10: a preset row's conversation id, else its serverSessionId, else a
          // NAMELESS row's recipe; this branch kept a second, two-rung copy of that ladder)
          const activeMatch = liveSessionOf(ws, activeSessions);

          if (activeMatch) {
            // Active but no window — attach (use custom name if available)
            const customName = this.app.sidebar?.getCustomName(activeMatch.early?.fork ? activeMatch : backendSessionId);
            const winInfo = this.app.attachSession(activeMatch.id, customName || activeMatch.name, activeMatch.cwd, { ...openedAs(activeMatch), backend: activeMatch.backend || backend, mode: activeMatch.mode || ws.type, machine: true, openAt: presetAt });
            if (winInfo) {
              matchedWinIds.add(winInfo.id);
              applyPosition(winInfo, ws);
              // Restore split-pane editor if saved
              if (ws.editorState && winInfo) {
                setTimeout(() => {
                  this.app.wm.focusWindow(winInfo.id);
                  this.app._openExternalEditor(ws.editorState.filePath, ws.editorState.signalPath);
                }, 500);
              }
            } else placeStanding(activeMatch.id, ws);   // B-b7c3 (c)
          } else if (backendSessionId) {
            // Check stopped sessions for resume
            const anyStopped = allSessions.find(s => (s.backend || 'claude') === backend && (s.backendSessionId || s.sessionId) === backendSessionId && s.status === 'stopped');
            const stoppedMatch = anyStopped && anyStopped.liveness !== 'unknown' ? anyStopped : null; // B-f64b cure: a row still being checked is never resumed by a preset —
            if (anyStopped && !stoppedMatch) stillChecking++;                                         // counted, and said at the preset's end with its door
            if (stoppedMatch) {
              const customName = this.app.sidebar?.getCustomName(backendSessionId);
              const before = new Set(this.app.wm.windows.values());   // (the windows: one resumed in the place of its tile has the row's id again)
              this.app.resumeSession(stoppedMatch.sessionId, stoppedMatch.cwd, customName || stoppedMatch.name, {
                backend, openAt: presetAt,
                backendSessionId,
                hostId: hostOf(ws) || undefined, // remote sessions resume ON their host
              });
              const made = [...this.app.wm.windows.values()].find((w) => !before.has(w) && w.type !== 'form' && !matchedWinIds.has(w.id));   // its window stands as the create is asked: placed in this turn (B-b8f0; a clock looked for it 1.5 s later)
              if (made) { matchedWinIds.add(made.id); applyPosition(made, ws); }
            }
            // B-b7c3 (b): one this machine lists but not as stopped — it runs outside VibeSpace (r9056 (2)); one it does not list — on
            // another machine (its host named), else one nothing names any more — said at the end
            if (!anyStopped) notBack[listedOf(backend, backendSessionId) ? 'elsewhere' : hostOf(ws) ? 'away' : 'gone']++;
          } else notBack.gone++;   // B-b7c3 (b): not running, and nothing names its conversation
        }
      } else if (ws.type === 'chat') {
        const backend = ws.backend || ws.openSpec?.backend || 'claude';
        const backendSessionId = ws.backendSessionId || ws.claudeSessionId || ws.openSpec?.backendSessionId;
        if (backendSessionId && processedBackendSessionIds.has(`${backend}:${backendSessionId}`)) continue;
        if (backendSessionId) processedBackendSessionIds.add(`${backend}:${backendSessionId}`);

        let existing = null;
        if (backendSessionId) existing = openTermByBackendSessionId.get(`${backend}:${backendSessionId}`);
        if (!existing && ws.serverSessionId) existing = openTermByServerId.get(ws.serverSessionId);

        if (existing) {
          matchedWinIds.add(existing.winId);
          applyPosition(existing.win, ws);
          this.app.wm.focusWindow(existing.winId);
        } else {
          const activeMatch = liveSessionOf(ws, activeSessions); // the restore's ladder (see the terminal branch — r10)
          if (activeMatch) {
            const customName = this.app.sidebar?.getCustomName(activeMatch.early?.fork ? activeMatch : backendSessionId);
            const winInfo = this.app.attachSession(activeMatch.id, customName || activeMatch.name, activeMatch.cwd, { ...openedAs(activeMatch), mode: 'chat', backend: activeMatch.backend || backend, machine: true, openAt: presetAt });
            if (winInfo) { matchedWinIds.add(winInfo.id); applyPosition(winInfo, ws); }
            else placeStanding(activeMatch.id, ws);   // B-b7c3 (c)
          } else {   // B-b7c3 (b): a chat the preset never resumes — stopped here, running outside VibeSpace, away, or named by nothing
            const listed = listedOf(backend, backendSessionId);
            notBack[listed ? (listed.status === 'stopped' ? 'stopped' : 'elsewhere') : backendSessionId && hostOf(ws) ? 'away' : 'gone']++;
          }
        }
      } else if (ws.type === 'files') {
        const key = `files:${ws.explorerHost || ''}:${ws.explorerPath || ''}`;
        const existing = ws.explorerPath ? openNonTermWindows.get(key) : null;
        if (existing) {
          matchedWinIds.add(existing.winId);
          applyPosition(existing.win, ws);
        } else {
          const winInfo = this.app.openFileExplorer(ws.explorerPath, { host: ws.explorerHost });
          if (winInfo) {
            matchedWinIds.add(winInfo.id);
            applyPosition(winInfo, ws);
          }
        }
      } else if (ws.type === 'editor' && ws.filePath) {
        const key = `editor:${ws.filePath}`;
        const existing = openNonTermWindows.get(key);
        if (existing) {
          matchedWinIds.add(existing.winId);
          applyPosition(existing.win, ws);
        } else {
          const edWin = this.app.openEditor(ws.filePath, ws.fileName || ws.filePath.split('/').pop(), { host: ws.openSpec?.host, view: ws.openSpec?.action === 'openFile' }); // lane file-preview-mount: a view-door window restores as one
          if (edWin) {
            matchedWinIds.add(edWin.id);
            applyPosition(edWin, ws);
          }
        }
      } else if ((ws.type === 'viewer' || ws.type === 'hex-viewer') && ws.filePath) {
        const key = `${ws.type}:${ws.filePath}`;
        const existing = openNonTermWindows.get(key);
        if (existing) {
          matchedWinIds.add(existing.winId);
          applyPosition(existing.win, ws);
        } else {
          // a file asks the hub first: its frame stands where the preset has it, and the file goes into it (B-b8f0; a clock looked for the window before)
          const id = 'win-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
          const win = this.layRow({ ...ws, winId: id }, { a: arrangementFor(layers, ws), open: () => this.app.openFile(ws.filePath, ws.fileName || ws.filePath.split('/').pop(), { hex: ws.type === 'hex-viewer', host: ws.openSpec?.host, syncId: id }) });
          if (win) { matchedWinIds.add(win.id); applyPosition(win, ws); }
        }
      } else if (ws.type === 'browser' && ws.browserUrl) {
        const key = `browser:${ws.browserUrl}`;
        const existing = openNonTermWindows.get(key);
        if (existing) {
          matchedWinIds.add(existing.winId);
          applyPosition(existing.win, ws);
        } else {
          const winInfo = this.app.openBrowser(ws.browserUrl, { proxy: ws.openSpec?.proxy });
          if (winInfo) {
            matchedWinIds.add(winInfo.id);
            applyPosition(winInfo, ws);
          }
        }
      } else if (ws.openSpec?.action) {
        // B-b7c3 (a): A KIND THE PRESET LOAD DOES NOT NAME (Settings, Usage, a desktop app, a task, a plugin's…) is given back by its
        // saved openSpec, as the restore after a restart gives it back (restoreState's generic replay): the window itself when it is
        // open now (by its id, else by the same recipe) — never a second; else the replay's window, placed. A recipe no kind on this
        // page replays any more is said at the end (b)
        const same = JSON.stringify(ws.openSpec);
        const open = (ws.winId && !matchedWinIds.has(String(ws.winId)) && this.app.wm.windows.get(String(ws.winId)))
          || [...this.app.wm.windows.values()].find((w) => !matchedWinIds.has(w.id) && w._openSpec && JSON.stringify(w._openSpec) === same);
        if (open) { matchedWinIds.add(open.id); applyPosition(open, ws); }
        else if (!listOpenActions().includes(ws.openSpec.action)) notBack.unopened++;
        else {
          const before = new Set(this.app.wm.windows.keys());
          let got = null, threw = false;
          try { got = this.app.replayOpenSpec(ws.openSpec, undefined, { pressed: true }); } catch { threw = true; }   // row B-0577: the preset's press, one that opens many
          const place = (w) => { if (w && w.id && this.app.wm.windows.get(w.id) === w && !matchedWinIds.has(w.id)) { matchedWinIds.add(w.id); applyPosition(w, ws); return true; } return false; };
          if (got && typeof got.then === 'function') got.then(place, () => {});   // an opener that answers later: placed when it shows
          else if (!place(got) && !place([...this.app.wm.windows.values()].find((w) => !before.has(w.id))) && threw) notBack.unopened++;
        }
      } else if (!isTransientWindowType(ws.type)) notBack.unopened++;   // B-b7c3 (b): a window saved with nothing to reopen it by
    }

    // Minimize windows not in the preset
    for (const [id, win] of this.app.wm.windows) {
      if (!matchedWinIds.has(id) && !win.isMinimized) {
        this.app.wm.witnessGeometry?.(id); // the preset's act too (verify r5 ③)
        this.app.wm.minimize(id);
      }
    }

    this.app._personsWindows?.(matchedWinIds);   // row B-0577: …and the windows it found and placed are its person's too

    // B-b7c3 (b): WHAT THE PRESET COULD NOT GIVE BACK IS SAID, by count and kind, in its own toast — nothing leaves with no word
    const notBackSaid = presetNotBackWords(notBack);
    if (notBackSaid) showToast(notBackSaid, { type: 'info', duration: 15000 });
    // B-f64b cure 2 (主开发 12:17Z): the person who loaded the preset is TOLD how many rows it left because they are still being
    // checked — the boot's sentence, with the door to try again (the same preset, once the check has answered)
    if (stillChecking) showToast(t('{n} not resumed: still checking whether they run in another terminal — resume each one by itself', { n: stillChecking }), { type: 'info', duration: 15000, actions: [{ label: t('Try again'), run: () => { this.loadPreset(name); } }] });

    // Update active preset name
    const act = await fetch('/api/layouts-active', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    // B-225b (cure 1): the desktops HELD — the choice of the preset is not stored: said at the press, this page names no preset it did not store
    if (act && act.status === 503) { let b = null; try { b = await act.json(); } catch { } const h = heldBodyOf(b); if (h) { noteStoreHeld(h); showToast(storeHeldWords(h), { type: 'error' }); return; } }
    this._currentName = name;
  }

  // Delete a named preset. B-225b (round wyzvr7567's cure 1): refused by a hold — said AT THE PRESS (inside the silent rungs too) and
  // the preset stays in the list: the hub kept it → true when deleted
  async deletePreset(name) {
    try {
      const res = await fetch(`/api/layouts/${encodeURIComponent(name)}`, { method: 'DELETE' });
      if (res && res.status === 503) { let b = null; try { b = await res.json(); } catch { } const h = heldBodyOf(b); if (h) { noteStoreHeld(h); showToast(storeHeldWords(h), { type: 'error' }); return false; } }
      delete this._savedPresets[name];
      if (this._currentName === name) this._currentName = null;
      return true;
    } catch { return false; }
  }

  // Refresh saved presets list from server
  async refresh() {
    try {
      const res = await fetch('/api/layouts');
      if (res.ok === false) return; // B-225b: a held answer is no list — this page keeps the one it shows
      const data = await res.json();
      this._savedPresets = data.saved || {};
      this._currentName = data.current || null;
    } catch {}
  }

  // Toolbar height rides layout-sync like the taskbar's; a value at the CSS
  // default means RESET (clear the override) rather than pinning the default.
  // ONE decoder for a state's toolbar fields (2.254.0 review-hardened) —
  // every intake (sync, remote apply, restore, boot) must use THIS, never
  // inline branches:
  //  · toolbarScale number → apply
  //  · legacy toolbarHeight → migrate via h/40, BUT a value in the reset
  //    dead-zone (≈40) is NO INFORMATION, never a reset — an old-bundle
  //    client echoes its fixed 40 on every autosave (2.240.3 stale tabs are
  //    a real recurring class) and treating that as a reset erased the whole
  //    fleet's scale + localStorage (adversarial-review catch)
  //  · explicit toolbarScale:null (key present) → the sender RESET; propagate
  _applyToolbarState(state) {
    if (!state) return;
    if ('toolbarScale' in state) {
      // NEW-format state: decode by the new key EXCLUSIVELY — the companion
      // legacy toolbarHeight (emitted for old readers) must never shadow an
      // explicit-null reset (branch-ordering bug caught by the boot smoke:
      // null + companion 40 decoded as "legacy no-info" and the reset died)
      if (state.toolbarScale != null) this._applyToolbarScale(state.toolbarScale);
      else this._applyToolbarScale(1); // explicit null = the sender RESET
    } else if (state.toolbarHeight) {
      // LEGACY-only state (old bundle): migrate via h/40; the reset dead-zone
      // (≈40, the old fixed default) is NO information — an old client echoes
      // it on every autosave and must not erase the fleet's scale
      const sc = Number(state.toolbarHeight) / 40;
      if (Number.isFinite(sc) && Math.abs(sc - 1) >= 0.03) this._applyToolbarScale(sc);
    }
  }

  // 2.254.0: the toolbar resize is a CONTENT SCALE (--toolbar-scale zoom), not
  // a fixed height. Accepts a scale, OR migrates a legacy fixed-height value
  // (from a pre-2.254.0 client / persisted state) via scale ≈ height/40.
  _applyToolbarScale(s) {
    const root = document.documentElement;
    s = Number(s);
    if (!Number.isFinite(s)) return;
    if (s > 4) s = s / 40; // a legacy fixed-height value (px) → scale
    s = Math.max(0.7, Math.min(1.25, s)); // clamp to the drag range
    // default is a constant 1 (no theme/CSS override of --toolbar-scale), so a
    // plain constant is the correct reset reference — no cssVarDefault needed
    if (Math.abs(s - 1) < 0.03) {
      if (!root.style.getPropertyValue('--toolbar-scale')) return; // already default — no churn
      root.style.removeProperty('--toolbar-scale'); localStorage.removeItem('toolbarScale');
    } else {
      const v = s.toFixed(3);
      if (root.style.getPropertyValue('--toolbar-scale') === v) return; // unchanged — skip reflow + write
      root.style.setProperty('--toolbar-scale', v); localStorage.setItem('toolbarScale', v);
    }
    this.app.wm._reflowWindows?.();
  }

  _applyTaskbarHeight(h) {
    const taskbar = document.getElementById('taskbar');
    if (!taskbar) return;
    // A height at the CSS default means "no override" — apply it as a RESET
    // (clear inline height + adaptive vars) instead of pinning the default as
    // an inline override, which permanently inflated item sizing (the
    // JS-derived vars ≠ the CSS defaults even at the same height).
    const def = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--taskbar-height')) || 44;
    if (Math.abs(h - def) < 2) {
      if (taskbar.style.height) {
        taskbar.style.height = '';
        localStorage.removeItem('taskbarHeight');
        this.app.desktopManager?._clearTaskbarSizeVars?.();
      }
      return;
    }
    if (Math.abs(taskbar.offsetHeight - h) < 2) return;
    taskbar.style.height = h + 'px';
    localStorage.setItem('taskbarHeight', h);
    this.app.desktopManager?._adaptTaskbarSize(h);
  }
}

export { LayoutManager };
