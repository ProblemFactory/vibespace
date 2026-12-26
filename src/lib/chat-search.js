import { t } from './i18n.js';
import { toLayoutPx, zoomOf } from './utils.js';   // THE ZOOM UNITS' ONE DOOR (主开发 r5808): a rect length → an element's layout px
import { clockOf } from './page-time.js';   // row B-422c: the page's own clock (its language, its zone)
import { retryAtOf } from './history-reask.js';
import { readerAskWords, readerKindOf } from './reader-words.js';   // row B-422c (r3077): the refusal in the words of the cause it has   // row B-422c: the hub's next try counted on this page's clock
import { metric } from './telemetry-client.js';
import { enterSubmits } from './chat-enter-keys.js';
import { placeId } from '../history-seam.js';   // PURE: a card's name with its own file line
import { agentUpdateDoor, isAgentOld } from './agent-update-door.js';   // B-bd27: «Update its agent…» where a machine's agent is too old to search
import { searchFailedWords, cardNames, heldRoad, askIdsOf } from './history-causes.js';   // E1 (主开发 r7081 (b)): a cause is a code word with its own sentence

// ── E5 unit 1, commit 2 (lane bl-chat-c; 主开发 r9257 / r9267, the ten lines §2 / §8): THE PAGE's ONE SEARCH — every conversation through
// the route's page ask (/api/session-history-gap `search=<q>&page=1[&before=<line>]`, src/transcript-service.js searchPage), newest
// first, paging back while the person keeps the search open; the release's file-mode / index-mode split (the probe's flag chose a
// tail-only list search or the oldest-500 stream) is retired. What the hub could not search is SAID where the results are (never
// «No results» for a part not read); a paired machine's conversation says it was searched the old way and what that leaves out. A
// newer search supersedes the older (this page's token; the op's own supersede at the hub). A preview is never drawn here: the bar
// shows counts and words only, through textContent.
export const PAGE_HITS_MAX = 5000;   // the results one search keeps on the page: past them the older part is said not searched
// MUST 1 (主开发 r9484): a page answering `more` with no number to go on from (the hub's search lane still building its line index when
// the ask's time ran out) is ASKED AGAIN from the first page — at most this many asks in a row; past them the part not searched stays
// said and Enter searches again
export const AGAIN_MAX = 6;
/** r9484 (b): ONE TOKEN A SEARCH BAR (made once, sent as `&asker=`): the hub keeps one ask an asker and a file, so two windows or devices
 *  of one person searching one conversation never end each other's search. Random hex — no secret, no person's data */
let askersMade = 0;   // (a page with no crypto: the clock and a count — two bars never share one)
export function askerToken() {
  const b = new Uint8Array(8);
  try { globalThis.crypto.getRandomValues(b); } catch { return (Date.now().toString(16) + (++askersMade).toString(16).padStart(5, '0')).padStart(16, '0').slice(-16); }
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}
/** A HIT THAT COULD NOT BE SHOWN ON ITS OWN CARD, in one sentence (主开发 r9484 MUST 2 and (d)) — the cause when it is known: `place` (the
 *  hit names no line to go to), `read` (the jump read failed), `empty` (the jump read drew nothing: this window cannot open that part),
 *  `other-card` (the jump landed, but no drawn card's id equals the hit's: the nearest match is shown); else no cause named */
export function landMissWords(why) {
  if (why === 'other-card') return t('The message of this result was not found where the jump landed, so the nearest match is shown');
  if (why === 'place') return t('This result could not be shown: its place in the conversation is not known');
  if (why === 'read') return t('This result could not be shown: the conversation history could not be read');
  if (why === 'empty') return t('This result could not be shown: this window cannot open that part of the conversation');
  return t('This result could not be shown');
}
/** a card id's record part — `<prefix>:<recordKey>[.n]` without its prefix (a live card's prefix is the hub session's, a jump read's
 *  «gap»): one record's card compares equal whichever page drew it */
export function cardKeyOf(id) { const s = String(id == null ? '' : id), i = s.indexOf(':'); return i < 0 ? '' : s.slice(i + 1); }
/** THE LANDING's COMPARE (主开发 r9267 (9) — by id, never by time): the drawn card (a window card's `data-msg-id`, a jump read's
 *  `data-card-id`) whose id equals `id` by its record part, or null. 主开发 r11411 R3: by BOTH NAMES of a typed message, as the page draws
 *  it (src/lib/history-causes.js cardNames) — a card drawn under the hash id the conversation holds, wearing its record's uuid (a window
 *  card's message, a drawn older card's `_gapUuid`), is the card of a hit that names its record's id. With the `hit` itself: the card of its own
 *  place too, drawn under the name with its line (placeId), and never another place's that wears its name (elsewhere, below) */
export function cardElOf(list, id, hit = null) {
  const want = cardKeyOf(id);
  if (!want || !list || typeof list.querySelectorAll !== 'function') return null;
  const els = [...list.querySelectorAll('[data-msg-id], [data-card-id]')].filter((el) => !elsewhere(el, hit)), here = hit && Number.isFinite(hit.line) ? cardKeyOf(placeId(id, hit.line)) : want;
  // 主开发 r11614 T2: the card that HOLDS the id first, then one that wears it — two folded sends wear one record's uuid, and a hit naming
  // one of them by its own id lands on that card, never on its neighbour of the same record
  for (const el of els) { const d = el.dataset || {}, k = cardKeyOf(d.msgId || d.cardId); if (k === want || k === here) return el; }
  for (const el of els) {
    const d = el.dataset || {};
    const uuid = (el._rawMsg && el._rawMsg.uuid) || el._gapUuid || null;
    if (cardNames({ id: d.msgId || d.cardId, uuid }).some((n) => cardKeyOf(n) === want)) return el;
  }
  return null;
}
/** 主开发 r16180, TWO PLACES OF THE FILE ARE TWO CARDS (a program started again writes a stretch of its conversation once more, ids and all): is the drawn
 *  card `el` another place's than this `hit`'s? A hit the hub's list does not hold says its own card's line: a card of another line is not it, nor is a
 *  window's card (it says no line) where the hit stands above the line the window's list begins at (`from`, said to a view of a conversation; a
 *  live one's hits come named by the hub). A hit the list holds is no card read from above that line, nor one of another line where the hit's is its card's
 *  own (`lineOwn`). The old way's hits name a match's line: by id alone */
export function elsewhere(el, hit) {
  if (!hit || hit.oldWay || hit.hubOnly) return false;
  const l = lineIn(el, hit), known = Number.isFinite(l), from = Number.isFinite(hit.from) ? hit.from : -Infinity;
  if (Number.isFinite(hit.index)) return known && el.dataset.msgId == null && (hit.lineOwn === true ? l !== hit.line : l < from);   // the window's own card is known by the hit's place in the list
  return Number.isFinite(hit.line) && (known ? l !== hit.line : hit.line < from);
}
/** the line, in the hit's own file, a drawn card was read from: NaN where it says none, or was read from another file (a history that moved) */
function lineIn(el, hit) { return el.dataset && el.dataset.line && !(el._lineFile && hit.file && el._lineFile !== hit.file) ? Number(el.dataset.line) : NaN; }
/** THE CARD OF THE HIT's OWN PLACE, drawn already or by a jump: by its id, else the ONE card of its message at its own line, whatever that page calls it. A search
 *  names a hit by its own record; a page gives the parts of a message begun above it its line (`@L<line>`, src/history-seam.js exitId; 主开发 r16099),
 *  and one that holds both places numbers the second itself (`X` at line 10, `X.1` at line 110; 主开发 r16180). Two cards of one record: which is not
 *  known, so none */
const messageOf = (id) => cardKeyOf(id).replace(/@L\d+/, '').replace(/\.\d+$/, '');
function cardsAt(list, hit) {
  const own = !hit.oldWay && !hit.hubOnly && Number.isFinite(hit.line) && (!Number.isFinite(hit.index) || hit.lineOwn === true);   // else its line is not its card's own
  return own ? [...list.querySelectorAll('[data-card-id]')].filter((el) => lineIn(el, hit) === hit.line && messageOf(el.dataset.cardId) === messageOf(hit.id)) : [];
}
export function placeCardOf(list, hit) {
  const own = cardElOf(list, hit.id, hit); if (own) return own;
  const at = cardsAt(list, hit); return at.length === 1 ? at[0] : null;
}
/** …AND WHERE A JUMP LANDED: a card by the name alone too, only where no card of the hit's line stands there */
export function hitCardOf(list, hit) { return placeCardOf(list, hit) || (cardsAt(list, hit).length ? null : cardElOf(list, hit.id)); }
/** why a span was not searched, in a person's words (the hub's code words: src/transcript-search.js, src/adapters/codex.js,
 *  src/transcript-service.js; a cap of this page's own) */
export function notSearchedWhyWords(why) {
  if (why === 'line-bound' || why === 'held-bound' || why === 'ask-bound') return t('too long to read');
  if (why === 'context-far') return t('its context is too far to read');
  if (why === 'changed') return t('the file changed while it was searched');
  if (why === 'old-way-cap') return t('past the first 500 found');
  if (why === 'page-cap') return t('past the {n} results this window keeps', { n: PAGE_HITS_MAX });
  if (why === 'hub-cards') return t('notices and peer messages of this hub');
  return t('could not be read just now');   // busy, deadline, no-worker, failed, not-here, no-reader: the search lane's own refusals
}
/** «Not searched: lines a–b (why); …» — the spans the hub named (three, then how many more), or '' */
export function notSearchedWords(list) {
  const all = Array.isArray(list) ? list.filter((x) => x && typeof x === 'object') : [];
  // row B-54e3 (主开发 r11145 (b)): a span with no place and a count (`more`) is lines the hub names by their count only (a paired
  // machine's scan past its list) — counted into «and N more», never drawn as a span of its own
  const counted = (x) => !Number.isFinite(x.from) && Number.isSafeInteger(x.more) && x.more > 0;
  const spans = all.filter((x) => !counted(x)), extra = all.reduce((n, x) => n + (counted(x) ? x.more : 0), 0);
  if (!spans.length && !extra) return '';
  const one = (x) => (Number.isFinite(x.from) ? t('lines {from}–{to} ({why})', { from: x.from + 1, to: Number.isFinite(x.to) ? x.to : '…', why: notSearchedWhyWords(x.why) }) : notSearchedWhyWords(x.why));
  const parts = spans.slice(0, 3).map(one);
  const rest = Math.max(0, spans.length - 3) + extra;
  if (rest) parts.push(t('and {n} more', { n: rest }));
  return t('Not searched: {what}', { what: parts.join('; ') });
}
/** a conversation searched TODAY's way (a paired machine's, ruling (1); one with no file here) — what that way leaves out */
export function oldWayWords(road) {
  return road === 'file' ? t('searched the old way: quoted words, results past the first 500 and notices of this hub are left out') : t('searched the old way: only the messages this hub has loaded');
}
/** 主开发 r10702 (c): the search was started again in the present file — what it had found were lines of the file before it moved;
 *  and, moved AGAIN while that search ran, it stops (a refusal its own: `file-moved`) and says so — never «No results» */
const MOVED_WORDS = () => t('This conversation\'s saved history moved (forked or replaced) — searched again in it as it is now');
const failedWords = (failed) => (failed === 'drawn-anew' ? t('This conversation was read again, so what this search had found is out of date — press Enter to search it again') : failed === 'file-moved' ? t('This conversation\'s saved history moved again while it was searched — press Enter to search it as it is now') : searchFailedWords(failed));
/** THE STATUS LINE of one search (PURE): the count says what it covered, and a part not read is said beside it — never «No results»
 *  alone for a part not read. `q` = the page's OWN copy of the words (never the hub's: the answer carries none) */
export function searchStatusWords({ n = 0, idx = 0, q = '', going = false, notSearched = [], oldRoad = null, failed = null, stalled = false, miss = null, searched = true, moved = false } = {}) {
  const old = oldRoad ? oldWayWords(oldRoad) : '', ns = notSearchedWords(notSearched);
  const end = [stalled ? t('Press Enter to search again') : '', miss ? landMissWords(miss) : '', moved && failed !== 'file-moved' ? MOVED_WORDS() : ''];   // r9484: past AGAIN_MAX (Enter searches again); a hit not shown on its own card; r10702 (c): searched again in the present file
  if (going) return [idx ? t('{idx}/{n} for «{q}» — searching older…', { idx, n, q }) : t('{n} found for «{q}» — searching older…', { n, q }), old, ns, ...end].filter(Boolean).join(' · ');
  if (!n && failed) return [failedWords(failed), old, ns, ...end].filter(Boolean).join(' · ');
  if (!n && !searched) return [t('No line of the file searched yet'), old, ns, ...end].filter(Boolean).join(' · ');   // r9687 (c): not one line walked (every answer «ask again»): never «No results in what was searched»
  if (!n) return [ns ? t('No results in what was searched') : t('No results'), old, ns, ...end].filter(Boolean).join(' · ');
  return [`${idx}/${n}`, old, ns, failed ? failedWords(failed) : '', ...end].filter(Boolean).join(' · ');
}

/**
 * ChatSearch — extracted search functionality for ChatView.
 * Handles search bar DOM, server-side search, highlight layer, and navigation.
 */
class ChatSearch {
  /**
   * @param {HTMLElement} messageList - the .chat-message-list element to search within
   * @param {Object} callbacks
   * @param {() => {claudeId: string, cwd: string}} callbacks.getSessionIds
   * @param {() => string} callbacks.getSessionId - returns the webui session ID
   * @param {(idx: number) => Promise<void>} callbacks.jumpToIndex
   * @param {() => {windowStart: number, windowEnd: number}} callbacks.getWindowBounds
   * @param {(hit: {line: number, id?: string, ts?: number}) => Promise<Element|null>} callbacks.jumpToFileMatch - E5: a hit past what the hub holds, by line
   * @param {() => string|null} callbacks.jumpMissOf - r9484 MUST 2: why the last jump drew no card ('read' | 'empty'), when the view knows
   */
  constructor(messageList, { getSessionIds, getSessionId, jumpToIndex, getWindowBounds, jumpToFileMatch, jumpMissOf, onNav, onReveal, fileMark, listMark, byAgent, historyAtOpen, askCardLines, actedSince, beginJumpLoad, listSid, listMoved }) {
    this._actedSince = actedSince || null;       // 主开发 r11739 M1 / r11745: did the PERSON act on the view after a moment (chat-view _navigatedSince)
    this._beginJumpLoad = beginJumpLoad || null; // M2: the jump's own load row, its existing words → its end
    this._historyAtOpen = historyAtOpen || null;   // E7 step four unit C: is this view's road by line open (its attach's historyAt)
    this._askCardLines = askCardLines || null;     // …and the hub's at-need placing, asked on a press (chat-view _askCardLines)
    this._messageList = messageList;
    this._getSessionIds = getSessionIds;
    this._getSessionId = getSessionId;
    this._jumpToIndex = jumpToIndex;
    this._getWindowBounds = getWindowBounds;
    this._jumpToFileMatch = jumpToFileMatch || null;
    this._jumpMissOf = jumpMissOf || null;
    this._byAgent = byAgent || null;     // B-1309 step A: was the window drawn by its machine's agent, past a copy of another file
    this._listMark = listMark || null;   // E8 unit 11 (主开发 r16307): a View History's mark of its own list, or null: its hits are placed in that list. B-1309 step A3: or that of the paired machine's copy it was drawn from
    this._listSid = listSid || null; this._listMoved = listMoved || null;   // …the id that list is kept under; what is done where the hub cannot have it again
    this._fileMark = fileMark || null;   // 主开发 r10702 (c): the view's road's mark of the file its lines belong to (law 1), or null
    // A reveal SCROLLS the list from outside its own event listeners — the
    // owner needs to know a reader positioned the view (desktop-resume re-tail).
    this._onNav = onNav || null;
    this._onReveal = onReveal || null;   // the card a reveal lands on — ChatView keeps it in the accessibility tree (its reader's band)
    this._pages = null;   // E5: one search's paging — { going, notSearched, oldRoad, failed }

    // Search state
    this._searchQuery = '';
    this._highlightQuery = '';
    this._highlightRanges = [];
    this._serverSearchResults = [];
    this._searchResultIdx = -1;
    this._searchTimer = null;

    // Build search bar DOM
    this._bar = document.createElement('div');
    this._bar.className = 'chat-search-bar hidden';

    this._input = document.createElement('input');
    this._input.className = 'chat-search-input';
    this._input.placeholder = t('Search messages...');
    this._input.type = 'text';

    this._searchStatus = document.createElement('span');
    this._searchStatus.className = 'chat-search-status';

    const prevBtn = document.createElement('button');
    prevBtn.className = 'chat-search-nav';
    prevBtn.textContent = '\u25B2';
    prevBtn.title = t('Previous');
    prevBtn.onclick = () => this._searchNav(-1);

    const nextBtn = document.createElement('button');
    nextBtn.className = 'chat-search-nav';
    nextBtn.textContent = '\u25BC';
    nextBtn.title = t('Next');
    nextBtn.onclick = () => this._searchNav(1);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'chat-search-close';
    closeBtn.textContent = '\u2715';
    closeBtn.onclick = () => { this._bar.classList.add('hidden'); this._input.value = ''; this._clearSearch(); };

    this._bar.append(this._input, this._searchStatus, prevBtn, nextBtn, closeBtn);

    this._input.addEventListener('input', () => this._doSearch(this._input.value));
    this._input.addEventListener('keydown', (e) => {
      if (enterSubmits(e)) { e.preventDefault(); this._enterPressed(e.shiftKey ? -1 : 1); }
      if (e.key === 'Escape') { closeBtn.click(); }
    });
  }

  /** The search bar DOM element for ChatView to insert */
  get element() { return this._bar; }

  /** Whether there is an active highlight query */
  get hasHighlight() { return !!this._highlightQuery; }

  /** Show the search bar and focus the input */
  open() {
    this._bar.classList.remove('hidden');
    this._input.focus();
    this._input.select();
  }

  /** GLOBAL SEARCH's landing (lane global-search): open the bar on `query` and land on the match whose card id is
   *  `<session>:<mid>` — the same server search + _jumpToSearchResult path a typed query takes (no new scroll path). */
  async seek(query, { mid } = {}) {
    this._bar.classList.remove('hidden');
    this._input.value = query;
    // E5 (主开发 r9267 (9)): every hit of the page ask carries its card's id — the hit whose RECORD PART equals `mid` (or `mid` without
    // its `.n`) is landed on, on whichever page it comes; hit 0 lands like any other (E1: the release jumped only `i > 0`). A hit that
    // never comes: the newest one, as a typed search lands
    const base = mid ? String(mid).replace(/\.\d+$/, '') : '';
    const want = !mid ? null : (m) => { const k = cardKeyOf(m && m.id).replace(/@L\d+/, ''); return !!k && (k === mid || k === base || k.replace(/\.\d+$/, '') === base || k.endsWith(':' + mid)) || !!(m && m.nameInFile) && want({ id: m.nameInFile }); };   // `nameInFile`: a Codex message's other name (src/transcript-service.js joinResident)
    await this._executeSearch(query, { want });
    return (this._serverSearchResults || []).length;
  }

  // ── Search dispatch ──

  _doSearch(query) {
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => this._executeSearch(query), 250);
  }

  async _executeSearch(query, { want = null } = {}) {
    this._clearSearch();
    const q = query.trim().toLowerCase();
    if (!q) { this._searchStatus.textContent = ''; return; }

    // Request token: a slow earlier search resolving after a newer one must
    // not overwrite the newer results / jump the view to stale matches
    const token = (this._searchToken = (this._searchToken || 0) + 1);
    const stale = () => this._searchToken !== token;

    this._searchStatus.textContent = t('Searching...');
    this._searchQuery = q;
    this._searchWords = query.trim();   // E5: the page's OWN copy of the words, said in its status (the hub's answer carries none)
    this._highlightQuery = q;
    this.applyHighlightLayer(); // highlight current view immediately

    // Server-side search — find backend session ID for this webui session
    let { backend, backendSessionId, cwd, claudeId, host } = this._getSessionIds();
    // Fallback: check active sessions API directly
    if (!backendSessionId) {
      try {
        const r = await fetch('/api/active');
        const d = await r.json();
        const sessions = d.sessions || d;
        const sessionId = this._getSessionId();
        const s = Array.isArray(sessions) ? sessions.find(s => s.id === sessionId) : null;
        if (s) {
          backend = s.backend || 'claude';
          backendSessionId = s.backendSessionId || s.claudeSessionId;
          claudeId = s.claudeSessionId || null;
          cwd = s.cwd || '';
          host = s.host || null;
        }
      } catch {}
    }

    if (stale()) return;
    this._searching = false;
    if (!backendSessionId) { this._searchStatus.textContent = t('No results'); return; }
    await this._pageSearch({ backend, backendSessionId, cwd, host, q, stale, want });
  }

  /** E5 (above): THE PAGE ASKS of one search — the newest page first, then each older one from the last page's `before` while `more`
   *  and the person keeps the bar open; the hits kept once by their card (a card spanning an ask's edge comes again), every span not
   *  searched gathered, a paired machine's old way noted. The FIRST hit lands as soon as it comes (a seek's: the hit it wants) */
  async _pageSearch({ backend, backendSessionId, cwd, host, q, stale, want = null }) {
    const _t0 = performance.now();
    this._searchAbort?.abort();
    const ac = (this._searchAbort = new AbortController());
    // &host= is MANDATORY for a remote session (2.272.1): without it the server searched the LOCAL projects dir; `sid` names this
    // window's own conversation (the hub joins the cards it holds: their place in its list, its own notices and peer cards)
    const base = new URLSearchParams({ backend: backend || 'claude', backendSessionId, cwd: cwd || '' });
    if (host) base.set('host', host);
    if (typeof this._byAgent === 'function' && this._byAgent()) base.set('by', 'agent');
    const sid = typeof this._getSessionId === 'function' ? this._getSessionId() : null;
    if (sid) base.set('sid', String(sid));
    const own = typeof this._listMark === 'function' ? this._listMark() : null; if (own) { base.set('rs', own); const at = typeof this._listSid === 'function' ? this._listSid() : null; if (at) base.set('sid', at); }
    base.set('search', q);
    base.set('page', '1');
    base.set('asker', this._asker || (this._asker = askerToken()));   // r9484 (b): this bar's own token, made once
    const S = (this._pages = { going: true, notSearched: [], oldRoad: null, failed: null });
    Object.assign(S, { pending: [], again: 0, stalled: false, walked: false });   // r9484 MUST 1: the spans of a page asked again (said meanwhile), its asks in a row, stopped past AGAIN_MAX
    // 主开发 r10702 (c) — LAW 1 AT THE SEARCH BAR: every page ask carries the ROAD's mark of the file its lines are lines of (the view's own
    // mark, the one its jumps carry); the hub refuses a moved file by name (an adopted fork, a replaced file) and names the present one
    Object.assign(S, { file: (typeof this._fileMark === 'function' && this._fileMark()) || null, moved: false });
    const seen = new Set();
    let before = null, landed = false;
    const land = (i) => { landed = true; this._searchResultIdx = i; this._jumpToSearchResult(i); };
    this._searching = true;
    try {
      for (;;) {
        let data = null, failed = null;
        try {
          const res = await fetch(`/api/session-history-gap?${base.toString()}${before != null ? `&before=${before}` : ''}${S.file ? `&file=${encodeURIComponent(S.file)}` : ''}`, { signal: ac.signal });
          let body = null;
          try { body = await res.json(); } catch { body = null; }
          if (res.ok) data = body;
          else {   // E1: a refusal is said, never «No results» — the transcript reader's in its own words, where it names its cause (B-574d: a machine that cannot unpack the record; the storage, a busy reader) and nothing is found yet
            failed = (body && typeof body.code === 'string' && body.code) || 'unknown';
            if (before == null && !this._serverSearchResults.length && readerKindOf(body)) data = { ...body, notLoaded: failed };
          }
        } catch (e) {
          if (e?.name === 'AbortError') return;
          failed = 'unknown';   // E1: a read that broke is not «No results»
        }
        if (stale()) return;   // a newer search superseded this one (the hub dropped its ask too)
        if (this._bar?.classList?.contains('hidden')) return;   // the person closed the search: no older page is asked
        // B-1309 step A3: another file landed over the copy this view was drawn from — the view is drawn again, and what was found is of the old one
        if (data && data.refused === 'resident-moved') { this._serverSearchResults = []; this._searchResultIdx = -1; S.failed = 'file-moved'; this._listMoved?.(own); break; }
        // r10702 (c): THE FILE MOVED UNDER THE SEARCH — what it found are lines of a file it no longer is: dropped, and the search starts
        // again in the PRESENT file (the refusal's mark), ONCE, said beside the count; moved again meanwhile: the search stops, said
        if (data && data.refused === 'file-moved') {
          this._serverSearchResults = []; seen.clear(); before = null; landed = false; this._searchResultIdx = -1;
          if (S.moved || typeof data.file !== 'string' || !data.file) { S.failed = 'file-moved'; break; }
          Object.assign(S, { moved: true, file: data.file, notSearched: [], oldRoad: null, pending: [], again: 0, stalled: false, walked: false });
          this._updateSearchStatus();
          continue;
        }
        // row B-422c: a history the transcript reader refused cannot be searched — said, never «No results»
        if (data && data.notLoaded) {   // r1243 item 1: in the words of the door that refused
          const when = clockOf(retryAtOf(data, Date.now()) || Date.now(), { seconds: true });   // the hub's next try on this page's clock (its delay)
          S.going = false; S.failed = failed || data.notLoaded;   // …by a refusal, or by a page that says it: Enter asks again
          this._searchStatus.textContent = readerAskWords(data, when);   // the storage's, a gone reader's (r1461 (1): no «moment»), a busy or restarting reader's, else no cause named
          if (isAgentOld(readerKindOf(data))) this._searchStatus.append(' ', agentUpdateDoor(host || null, { cls: 'chat-history-trynow agent-update-door' }));   // …that machine's old agent: the way to its update
          return;
        }
        if (!failed && data && data.superseded) failed = 'superseded';   // another search of this conversation (another window) took its place at the hub
        if (failed) { S.failed = failed; break; }
        if (own && data && data.listMoved && typeof this._listMoved === 'function') this._listMoved(own);   // its hits here have no place in this window: it is drawn anew, and the next search has them
        // 主开发 r10742 (2): THE SEARCH IS OF ONE FILE FROM ITS FIRST PAGE ON — a view that holds no mark takes the mark of the file its first
        // page was answered from (the answer names it) and sends it with every later page
        if (!S.file && data && typeof data.file === 'string' && data.file) S.file = data.file;
        for (const h of Array.isArray(data && data.hits) ? data.hits : []) {
          const name = h && h.id ? cardKeyOf(h.id) || String(h.id) : null, k = name && !data.oldWay && !Number.isFinite(h.index) && Number.isFinite(h.line) ? `${name}@${h.line}` : name;   // 主开发 r16180: one name at two lines of the file is two places, both found
          if (!h || (k && seen.has(k))) {   // a card whose words span an ask's edge comes again: the first is kept, with the name its record in the file has
            const kept = h && h.nameInFile ? this._serverSearchResults.find((x) => cardKeyOf(x.id) === name) : null; if (kept && !kept.nameInFile) kept.nameInFile = h.nameInFile;
            continue;
          }
          if (k) seen.add(k);
          const of = { ...(S.file ? { file: S.file } : {}), ...(Number.isFinite(data.windowFrom) ? { from: data.windowFrom } : {}), ...(data.oldWay ? { oldWay: true } : {}) };   // 主开发 r10742 (1): each hit names the file its line belongs to — its jump carries that mark
          this._serverSearchResults.push(Object.keys(of).length ? { ...h, ...of } : h);
        }
        // MUST 1 (主开发 r9484): `more` with no number to go on from = ASK THE FIRST PAGE AGAIN (the hub's search lane keeps the line index it
        // built). Its spans are said MEANWHILE, never kept once a page walks; at most AGAIN_MAX asks in a row, then they stay said and Enter
        // searches again — «No results» only when the last page answered `more` false and nothing was left not searched
        const again = !!(data && data.more) && !Number.isFinite(data && data.before);
        // r9687 (b): AN OLDER PAGE THAT WALKED NOTHING gives back its own `before` (no step walked before its time ran out): it is asked
        // again from that line and SHARES AGAIN_MAX with the first ask — at the bound it stops, the lines below it said not searched, and
        // Enter searches again (never an older page asked with no bound while the bar is open)
        const still = !again && before != null && !!(data && data.more) && data.before === before;
        const spans = Array.isArray(data && data.notSearched) ? data.notSearched : [];
        if (again) S.pending = spans.length ? spans.slice() : [{ from: 0, to: null, why: 'deadline' }];   // a hub that named no span: the whole file, not searched yet
        else if (still) S.pending = spans.length ? spans.slice() : [{ from: 0, to: before, why: 'deadline' }];   // r9687 (b): the lines below the last page walked, not searched yet
        else { S.pending = []; S.again = 0; S.walked = true; for (const x of spans) S.notSearched.push(x); }   // r9687 (c): a page that walked
        if (data && data.oldWay) S.oldRoad = data.oldRoad === 'file' ? 'file' : 'list';
        const more = !!(data && data.more) && Number.isFinite(data.before);
        if (again || still) { if (S.again < AGAIN_MAX) S.again++; else { for (const x of S.pending) S.notSearched.push(x); S.pending = []; S.stalled = true; S.going = false; } }
        else if (!more) S.going = false;
        else if (this._serverSearchResults.length >= PAGE_HITS_MAX) { S.notSearched.push({ from: 0, to: data.before, why: 'page-cap' }); S.going = false; }
        if (!landed) { const i = want ? this._serverSearchResults.findIndex(want) : this._serverSearchResults.length ? 0 : -1; if (i >= 0) land(i); }
        this._updateSearchStatus();
        if (!S.going) break;
        before = again ? null : data.before;   // the next page: the lines below the last one walked (asked again: the first page)
      }
    } finally {
      if (!stale()) { this._searching = false; S.going = false; }
    }
    if (stale()) return;
    metric('chat-search-ms', performance.now() - _t0);
    if (!landed && this._serverSearchResults.length) land(0);   // a seek's hit that never came: the newest, as a typed search lands
    this._updateSearchStatus();
  }

  _updateSearchStatus() {
    const n = this._serverSearchResults.length;
    const idx = this._searchResultIdx >= 0 ? this._searchResultIdx + 1 : 0;
    const S = this._pages || {};
    // E5: «N found for «words» — searching older…» while older pages are asked; then what it covered, what it could not read, the old way
    const ns = Array.isArray(S.pending) && S.pending.length ? (S.notSearched || []).concat(S.pending) : S.notSearched;   // r9484 MUST 1: a page asked again says its spans meanwhile
    this._searchStatus.textContent = searchStatusWords({ n, idx, q: this._searchWords || this._searchQuery || '', going: !!(this._searching && S.going), notSearched: ns, oldRoad: S.oldRoad, failed: S.failed, stalled: !!S.stalled && !S.going, miss: this._landMiss || null, searched: S.walked !== false, moved: !!S.moved });
    if (!(this._searching && S.going) && isAgentOld(S.failed)) this._searchStatus.append(' ', agentUpdateDoor(this._getSessionIds()?.host || null, { cls: 'chat-history-trynow agent-update-door' }));   // the words above name that machine's old agent: the way to its update
  }

  /** Expand collapsed content inside an element so highlights can paint */
  _expandEl(el) {
    if (!el) return;
    el.style.contentVisibility = 'visible';
    for (const d of el.querySelectorAll('details:not([open])')) d.open = true;
  }

  /** Highlight + scroll to the first match inside `el` (fallback: center el) */
  _revealInEl(el) {
    this.applyHighlightLayer();
    if (el && this._highlightRanges?.length > 0) {
      const matchIdx = this._highlightRanges.findIndex(r => el.contains(r.startContainer));
      if (matchIdx >= 0) {
        this._setCurrentHighlight(matchIdx);
        this._scrollToRange(this._highlightRanges[matchIdx]);
        return;
      }
    }
    if (el) { this._onReveal?.(el); el.scrollIntoView({ block: 'center' }); }
  }

  /**
   * Full-file jumps land in the right WINDOW but the anchor element may be a
   * message or two off the actual match (server's bounded-index normalization
   * drifts a few positions from the paginated one). So instead of searching
   * only inside the anchor, pick the highlight range physically NEAREST the
   * anchor and scroll to it — the real match is loaded and highlighted, just
   * not necessarily in `el`.
   */
  _revealNearest(el) {
    this.applyHighlightLayer();
    const ranges = this._highlightRanges;
    if (!ranges || !ranges.length) { if (el) { this._onReveal?.(el); el.scrollIntoView({ block: 'center' }); } return; }
    // Prefer a match INSIDE the anchor message — that's where the server located
    // the hit (a visible copy of the query in a neighbouring message must not
    // win). Fall back to the physically nearest MEASURABLE one (ranges inside
    // collapsed cards report useless rects).
    let best = el ? ranges.findIndex(r => el.contains(r.startContainer)) : -1;
    if (best < 0) {
      const listRect = this._messageList.getBoundingClientRect();
      let anchorY = listRect.top + listRect.height / 2;
      if (el) { const r = el.getBoundingClientRect(); anchorY = r.top + r.height / 2; }
      let bestD = Infinity;
      for (let i = 0; i < ranges.length; i++) {
        const rr = ranges[i].getBoundingClientRect();
        if (!rr.width && !rr.height) continue; // hidden (collapsed card) — unmeasurable
        const d = Math.abs((rr.top + rr.height / 2) - anchorY);
        if (d < bestD) { bestD = d; best = i; }
      }
      if (best < 0) best = 0;
    }
    this._setCurrentHighlight(best);
    this._scrollToRange(this._highlightRanges[best]);
  }

  /**
   * Bring a highlight range fully into view and flash it. Hard-won details:
   * (1) most tool cards are COLLAPSED <details> — the match's ancestor chain
   *     must be expanded first or nothing is visible;
   * (2) expanding a card fires its deferred re-highlight, which REPLACES the
   *     card's DOM and detaches our Range — every settle step re-acquires a
   *     live range (same message element) when that happens;
   * (3) a match can be scrolled off INSIDE a card both vertically (max-height)
   *     and horizontally (nowrap long lines) — nested containers scroll on
   *     both axes;
   * (4) content-visibility keeps recomputing heights ~1s after a slab loads —
   *     centering re-runs on rAF + timers.
   */
  _scrollToRange(range, { replay = false } = {}) {
    if (!range) return;
    // a REPLAY (chat-view-seek's c-v restore re-runs the last reveal) is the view's own, never the reader's: it writes no
    // reader stamp and stamps no navigation (lane needs-card-tail r5 — it dropped a ↓ or a send pressed in its window)
    if (!replay) { this._lastRevealAt = Date.now(); this._onNav?.(); }
    { const n = range.startContainer; const c = n && (n.nodeType === 1 ? n : n.parentElement)?.closest?.('.chat-msg'); if (c) this._onReveal?.(c); }   // the card the reveal lands on stays in the reader's band
    this._lastRevealRun = () => this._scrollToRange(range, { replay: true }); // replayed after c-v restore
    const list = this._messageList;
    let node = range.startContainer;
    node = node.nodeType === 1 ? node : node.parentElement;
    const msgEl = node?.closest?.('.chat-msg') || null;
    let cur = range;
    this._expandRangeAncestors(cur);
    // Re-acquire a live range after the card interior was re-rendered (deferred
    // rehighlight on expand). The message element itself is stable.
    const reacquire = () => {
      if (cur.startContainer.isConnected) return true;
      this.applyHighlightLayer();
      const ranges = this._highlightRanges || [];
      const idx = msgEl ? ranges.findIndex(r => msgEl.contains(r.startContainer)) : -1;
      if (idx < 0) return false;
      cur = ranges[idx];
      this._setCurrentHighlight(idx);
      this._expandRangeAncestors(cur);
      return true;
    };
    const settle = () => {
      if (!reacquire()) return;
      this._scrollNestedIntoView(cur);
      const lr = list.getBoundingClientRect();
      const rc = cur.getBoundingClientRect();
      if (rc.width || rc.height) list.scrollTop += toLayoutPx(list, rc.top - lr.top - lr.height / 2);   // THE ZOOM UNITS (主开发 r5703/r5808): a rect difference reaches scrollTop through the door
    };
    let n = 0;
    const step = () => { settle(); if (++n < 12) requestAnimationFrame(step); };
    step();
    for (const d of [180, 400, 750]) setTimeout(settle, d);
    this._flashRange(() => cur);
  }

  /** Open every collapsed <details> above the range and force the message
   *  renderable — without this a match inside a collapsed tool card stays
   *  invisible no matter how much we scroll. */
  _expandRangeAncestors(range) {
    let el = range.startContainer;
    el = el.nodeType === 1 ? el : el.parentElement;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.tagName === 'DETAILS' && !n.open) n.open = true;
      if (n.classList?.contains('chat-msg')) n.style.contentVisibility = 'visible';
    }
  }

  /** Scroll every nested overflow:auto/scroll ancestor so `range` is visible
   *  within it — BOTH axes: vertically (max-height cards) and horizontally
   *  (nowrap code lines extend far past the card's right edge). The outer
   *  message list is handled separately. */
  _scrollNestedIntoView(range) {
    const probe = range.getBoundingClientRect();
    if (!probe.width && !probe.height) return; // still hidden — nothing to measure
    let el = range.startContainer;
    el = el.nodeType === 1 ? el : el.parentElement;
    for (; el && el !== this._messageList && el !== document.body; el = el.parentElement) {
      const cs = getComputedStyle(el);
      const canV = el.scrollHeight > el.clientHeight + 4 && (cs.overflowY === 'auto' || cs.overflowY === 'scroll');
      const canH = el.scrollWidth > el.clientWidth + 4 && (cs.overflowX === 'auto' || cs.overflowX === 'scroll');
      if (!canV && !canH) continue;
      // THE ZOOM UNITS (主开发 r5808): every length in RECT px — the box's client size too, × its zoom — then one pass through the
      // door; at zoom 1 each is the release's number exactly (× 1, and the door gives the length itself)
      const er = el.getBoundingClientRect(), z = zoomOf(el);
      if (canV) {
        const rc = range.getBoundingClientRect();
        el.scrollTop += toLayoutPx(el, (rc.top - er.top) - (el.clientHeight * z - rc.height) / 2, z);
      }
      if (canH) {
        const rc = range.getBoundingClientRect();
        // only when actually outside the horizontal viewport (don't jiggle wrapped text)
        if (rc.left < er.left + 4 || rc.right > er.left + el.clientWidth * z - 4) {
          el.scrollLeft += toLayoutPx(el, (rc.left - er.left) - (el.clientWidth * z - rc.width) / 2, z);
        }
      }
    }
  }

  /** Pulse an overlay on the current match so the eye lands on it immediately,
   *  even when it's buried in a long card. Takes a GETTER because the range can
   *  be re-acquired mid-flight (card re-render); tracks it for ~1.2s so it
   *  stays glued while the view settles. Hidden while the match is clipped by
   *  the list OR by any inner scroll container. */
  _flashRange(getRange) {
    if (this._flashEl) { this._flashEl.remove(); this._flashEl = null; }
    const flash = document.createElement('div');
    flash.className = 'chat-search-flash';
    // Parent inside the chat window (absolute coords relative to the positioned
    // ancestor) — a body-level fixed overlay would draw OVER other windows
    // stacked on top of this one.
    const host = this._messageList.offsetParent || document.body;
    host.appendChild(flash);
    this._flashEl = flash;
    const list = this._messageList;
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const tick = () => {
      if (flash !== this._flashEl) return;               // superseded by a newer flash
      const range = typeof getRange === 'function' ? getRange() : getRange;
      let visible = false, rc = null;
      if (range && range.startContainer.isConnected) {
        rc = range.getBoundingClientRect();
        const lr = list.getBoundingClientRect();
        visible = (rc.width || rc.height) && rc.bottom > lr.top && rc.top < lr.bottom;
        if (visible) {
          // also hidden if clipped inside a nested scroll container
          let el = range.startContainer;
          el = el.nodeType === 1 ? el : el.parentElement;
          for (; el && el !== list && el !== document.body; el = el.parentElement) {
            const cs = getComputedStyle(el);
            if (cs.overflowY === 'auto' || cs.overflowY === 'scroll' || cs.overflowX === 'auto' || cs.overflowX === 'scroll') {
              const er = el.getBoundingClientRect();
              if (rc.bottom < er.top || rc.top > er.bottom || rc.right < er.left || rc.left > er.right) { visible = false; break; }
            }
          }
        }
      }
      flash.style.display = visible ? 'block' : 'none';
      if (visible) {
        // THE ZOOM UNITS (主开发 r5808): the overlay's style px are its own layout px — each rect length through the door (at a UI
        // scale not 100 % the overlay was drawn off its hit, by the scale less one times its distance from the host's corner)
        const hr = host.getBoundingClientRect(), z = zoomOf(flash);
        flash.style.left = (toLayoutPx(flash, rc.left - hr.left, z) + host.scrollLeft - 5) + 'px';
        flash.style.top = (toLayoutPx(flash, rc.top - hr.top, z) + host.scrollTop - 3) + 'px';
        flash.style.width = (toLayoutPx(flash, rc.width, z) + 10) + 'px';
        flash.style.height = (toLayoutPx(flash, rc.height, z) + 6) + 'px';
      }
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
      if (elapsed < 1200) requestAnimationFrame(tick);
      else { flash.remove(); if (this._flashEl === flash) this._flashEl = null; }
    };
    tick();
  }

  async _jumpToSearchResult(idx) {
    const results = this._serverSearchResults;
    if (!results || idx < 0 || idx >= results.length) return;
    // A SEARCH'S JUMP IS THE PERSON'S ACT, STAMPED AS IT STARTS (lane needs-card-tail r7), on both roads, here: a hit whose
    // words are not rendered text has no range to reveal (_revealNearest / _revealInEl's fallback writes no reveal), and the
    // full-file road stamped nothing at all — an older ↓, send or needs card landing whose page answered after it pulled the
    // reader off the hit. The reveal still writes its own _lastRevealAt (chat-view-seek's c-v restore reads its arm by it)
    this._onNav?.('search');
    this._landMiss = null;   // r9484: an earlier hit's «could not be shown» goes with the next landing
    // r9687 (a): A LANDING IS JUDGED BY ITS PRESS, never by its search alone — each landing takes its own token; a jump that comes back
    // after a newer press has landed writes nothing (no «could not be shown» beside a hit that IS shown, no reveal of the older hit)
    const press = (this._landPress = (this._landPress || 0) + 1);
    // r9914 (ii): A STALE PRESS MOVES NOTHING — THE NEWER LANDING IS MADE AGAIN (the lane's choice). A jump still out when a newer press
    // lands can move the view as it comes back (a teleport replaces the view with its slab; _jumpToIndex moves the window), and the jump
    // is never told its press: jumpToFileMatch(match) and _seekTeleport(line) keep their signatures, the first lines three suites anchor.
    // So the presses whose jump is out are kept here, and a landing that comes back stale makes the NEWEST landing again when that press
    // is no longer out — the view a stale jump swapped is put back by the newer landing; a newest press still out lands after, by itself
    const out = this._landsOut || (this._landsOut = new Set());
    const again = () => (press !== this._landPress && !out.has(this._landPress) ? this._jumpToSearchResult(this._searchResultIdx) : null);

    // E5 (主开发 r9267 (9)): THE LANDING. A hit names its card's id: the card already DRAWN whose id equals it (its record part — never
    // a time neighbour) is revealed at once. Else a hit the hub's own list holds (`index`: the window's own index space) pages that index
    // in; a hit past what the hub holds lands BY LINE — E4's jump read round its line (whole=1), then the card whose id equals the hit's
    // (chat-view-seek jumpToFileMatch). Until lane bl-chat-a's E7 step one (paging by id) is taken, a landing is by line and an id compare.
    let hit = results[idx];
    if (results !== this._serverSearchResults) {   // the press itself let a newer list in (chat-picture.js), and the hit's place counts the old one: by its line in the file, as any hit past the list. A line of another file is none: the bar says that it is out of date
      if (this._pages?.otherFile) return;
      hit = { ...hit }; delete hit.index; delete hit.lineOwn;
    }
    const drawn = hit.id ? placeCardOf(this._messageList, hit) : null;
    if (drawn) { this._expandEl(drawn); this._revealInEl(drawn); return; }

    // E7 STEP FOUR UNIT C (主开发 r11659 / r11663): A HELD HIT BY ITS OWN LINE — with this view's road by line open, a hit the hub holds
    // whose line is its card's own (`lineOwn`) takes the at road's read by that line (below); one with no own line asks the hub's at-need
    // placing ONCE, on this press, with the other held hits of this list that have none (≤ 16, the pressed first): answered, the at road —
    // the answer teaches the whole list; else the index road below, exact for a held card. A hit the hub does not hold, or the road closed:
    // the release's two roads, the chooser (history-causes heldRoad, PURE) not asked
    const atOpen = !!(this._historyAtOpen && this._historyAtOpen());
    let road = !Number.isFinite(hit.index) ? 'line' : !atOpen ? 'index' : heldRoad({ held: true, lineOwn: hit.lineOwn === true, line: hit.line, open: atOpen });
    // 主开发 r11739 M1 as restated in r11745: AFTER ANY WAIT OF A LANDING (the door's, the at read's) ONLY A NEWER ACT OF THE PERSON ENDS
    // IT — the way back to the newest, a minimap press, a wheel since this press: the landing moves nothing and takes no fallback. A held
    // read the view refused as stale with NO act of the person (the view redrew or forgot under it) is a read that did not land: the index
    // road follows, as for a read that failed, was refused for the file, came back empty or drew no card by its id (a press never ends in
    // silence). r11889: the person's act is the view's holds' own question (a drag of the scroll bar counts, F3), and the bar's close or a
    // new query is one too (F2); the index road's OWN wait below reads no act, as at the release (F4: named, not built).
    // M2: from the press to the landing the page shows THE JUMP's OWN LOAD ROW (its
    // existing words, chat-view _beginHistoryLoad), gone at every end of the wait — landed, the index road, a newer act
    const pressAt = Date.now();   // this press's moment: its own stamp (_onNav('search') above) is not newer than it
    // r11889 F2: closing the bar, or a new query, is an act of the person too — the results this press came from are no longer the bar's
    const actedSince = () => results !== this._serverSearchResults || !!(this._actedSince && this._actedSince(pressAt));
    const endLoad = (road === 'ask' || road === 'at') && this._beginJumpLoad ? this._beginJumpLoad() : null;
    try {
      if (road === 'ask') {
        const others = results.filter((h, j) => j !== idx && h && Number.isFinite(h.index) && h.lineOwn !== true).map((h) => h.id);
        let got = null;
        out.add(press);   // r9914 (ii): this press's ask is out until it comes back
        try { got = this._askCardLines ? await this._askCardLines(askIdsOf(hit.id, others)) : null; } finally { out.delete(press); }
        if (press !== this._landPress) return;   // r9687 (a): a newer press has landed while the ask was out
        if (actedSince()) return;   // r11739 M1: the person went elsewhere while the door was asked — that act stands
        for (const h of results) { const l = got && h && h.id ? got[h.id] : null; if (l && Number.isInteger(l.line)) { h.line = l.line; h.lineOwn = true; if (typeof l.id === 'string' && l.id) h.id = l.id; } }
        road = heldRoad({ held: true, lineOwn: hit.lineOwn === true, line: hit.line, open: true, asked: true });
      }

      // 主开发 r11663: A HELD HIT BY ITS OWN LINE — the at road's older page ending past that line (it reaches into the resident, its cards
      // named by the ids the conversation holds), then the card BY ID; the read failed, or the card not found by id in what it drew (the
      // file moved, a re-key between the ask and the draw): THE INDEX ROAD below, exact for a held card — never a neighbour said as the hit
      if (road === 'at') {
        out.add(press);   // r9914 (ii): this press's jump is out until it comes back
        let atEl = null; const asked = { ...hit, held: true, since: pressAt };
        try { atEl = this._jumpToFileMatch ? await this._jumpToFileMatch(asked) : null; } finally { out.delete(press); }
        hit.line = asked.line;   // row B-54e3: its record's own place, where the jump came to another line than the one asked for
        await again();
        if (press !== this._landPress) return;   // r9687 (a): a newer press has landed while this jump was out
        const own = atEl && hit.id ? placeCardOf(this._messageList, hit) : null;
        if (own) { this._expandEl(own); this._revealInEl(own); return; }
        if (actedSince()) return;   // r11745: the person acted since the press — that act stands, no fallback (a stale refusal alone takes the index road)
        road = 'index';
      }
    } finally { if (endLoad) endLoad(); }

    // Past the window the hub holds: hits carry {line, ts, id} instead of a
    // window index — delegate the seek/scroll to ChatView, then reveal inside
    // the hit's own card, else the nearest highlight (a hit with no id).
    if (road === 'line') {
      // MUST 2 (主开发 r9484): A HIT THAT CANNOT BE SHOWN IS SAID — one sentence in the bar, its cause when known (landMissWords) — and
      // NOTHING is revealed in its place: never a neighbour shown as the hit (a hit with no line to go to; a jump that drew no card)
      if (!this._jumpToFileMatch || !Number.isFinite(hit.line)) { this._sayLandMiss('place'); return; }
      out.add(press);   // r9914 (ii): this press's jump is out until it comes back
      let el;
      try { el = await this._jumpToFileMatch(hit); } finally { out.delete(press); }
      await again();   // r9914 (ii): back stale, the newest press no longer out — the newest landing made again
      if (press !== this._landPress) return;   // r9687 (a): a newer press has landed while this jump was out — its words stand
      if (!el) { if (results === this._serverSearchResults) this._sayLandMiss((typeof this._jumpMissOf === 'function' && this._jumpMissOf()) || 'none'); return; }   // its search still the bar's
      // Expand the anchor and its neighbours so a match in an adjacent
      // (collapsed) tool card can still be highlighted + scrolled to.
      this._expandEl(el);
      if (el) {
        let sib = el.previousElementSibling, n = 0;
        while (sib && n < 3) { this._expandEl(sib); sib = sib.previousElementSibling; n++; }
        sib = el.nextElementSibling; n = 0;
        while (sib && n < 3) { this._expandEl(sib); sib = sib.nextElementSibling; n++; }
      }
      const own = hit.id ? hitCardOf(this._messageList, hit) : null;   // the jump read drew the hit's own card: its words inside it
      if (own) { this._expandEl(own); this._revealInEl(own); return; }
      if (hit.id && results === this._serverSearchResults) this._sayLandMiss('other-card');   // r9484 (d): the jump landed, no drawn card's id equals the hit's — the nearest match shown, and SAID
      this._revealNearest(el);
      return;
    }

    const msgIndex = hit.index;
    const { windowStart, windowEnd } = this._getWindowBounds();

    // Jump window if target is outside (E5: or the view shows a jump read's page, not the window: no window card is drawn)
    if (msgIndex < windowStart || msgIndex >= windowEnd || !this._messageList.querySelectorAll('.chat-msg:not(.chat-gap-msg)').length) {
      out.add(press);   // r9914 (ii): this press's jump is out until it comes back
      let below = false;   // the hub's list let go of its card since it was found (E8 cut (ii))
      try { await this._jumpToIndex(msgIndex, { older: () => { below = true; return null; }, again: () => (results === this._serverSearchResults ? this._jumpToSearchResult(idx) : this._jumpToIndex(msgIndex)) }); } finally { out.delete(press); }
      await again();   // r9914 (ii): back stale, the newest press no longer out — the newest landing made again
      if (press !== this._landPress) return;   // r9914 (i): the index road judged by its press too — a window jump back after a newer press reveals nothing
      if (below) { delete hit.index; delete hit.lineOwn; return this._jumpToSearchResult(idx); }   // its place holds it no longer: by its line in the file, which every hit names, as any hit past the list
    }

    // Expand collapsed content in target, then refresh highlight layer.
    // Gap-loaded messages (.chat-gap-msg) are IN the DOM but NOT in the
    // window index space — including them here shifted relIdx onto the wrong
    // element whenever the user had loaded part of the elided middle.
    const { windowStart: newStart } = this._getWindowBounds();
    const relIdx = msgIndex - newStart;
    const allMsgs = this._messageList.querySelectorAll('.chat-msg:not(.chat-gap-msg)');
    const targetEl = (hit.id ? placeCardOf(this._messageList, hit) : null) || ((relIdx >= 0 && relIdx < allMsgs.length) ? allMsgs[relIdx] : null);   // E5: the card whose id equals the hit's, first
    this._expandEl(targetEl);
    this._revealInEl(targetEl);
  }

  // ── Highlight Layer: non-destructive search highlighting ──

  /** Apply highlight layer to current DOM content based on _highlightQuery */
  applyHighlightLayer() {
    if (!CSS.highlights) return; // fallback: no highlight API
    CSS.highlights.delete('chat-search');
    CSS.highlights.delete('chat-search-current');
    if (!this._highlightQuery) return;

    const q = this._highlightQuery;
    const ranges = [];
    const walker = document.createTreeWalker(this._messageList, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement?.closest('.chat-conn-notice')) continue; // a status row is not a message (lane connection-notice-once)
      const text = node.textContent.toLowerCase();
      let idx = 0;
      while ((idx = text.indexOf(q, idx)) !== -1) {
        const range = new Range();
        range.setStart(node, idx);
        range.setEnd(node, idx + q.length);
        ranges.push(range);
        idx += q.length;
      }
    }
    if (ranges.length > 0) {
      CSS.highlights.set('chat-search', new Highlight(...ranges));
    }
    this._highlightRanges = ranges;
    // Re-assert the "current" highlight. applyHighlightLayer is re-run by
    // scroll-driven paths (_extendBottom, _reportVisibleTsRange, jumpToIndex)
    // AFTER a jump set the current match — without this the current highlight
    // silently vanishes whenever a jump happens to land near a load boundary.
    if (this._currentAnchor) {
      const { node, offset } = this._currentAnchor;
      const match = ranges.find(r => r.startContainer === node && r.startOffset === offset);
      if (match) CSS.highlights.set('chat-search-current', new Highlight(match));
    }
  }

  /** Highlight a specific range as "current" (for search navigation) */
  _setCurrentHighlight(rangeIdx) {
    if (!CSS.highlights || !this._highlightRanges) return;
    CSS.highlights.delete('chat-search-current');
    if (rangeIdx >= 0 && rangeIdx < this._highlightRanges.length) {
      const range = this._highlightRanges[rangeIdx];
      CSS.highlights.set('chat-search-current', new Highlight(range));
      // Anchor to the underlying DOM node+offset so applyHighlightLayer can
      // recover the current highlight after it rebuilds the range list.
      this._currentAnchor = { node: range.startContainer, offset: range.startOffset };
    }
  }

  _clearHighlightLayer() {
    this._highlightQuery = '';
    this._highlightRanges = [];
    this._currentAnchor = null;
    if (CSS.highlights) {
      CSS.highlights.delete('chat-search');
      CSS.highlights.delete('chat-search-current');
    }
  }

  /** ENTER IN THE BOX (主开发 r9484 (a)): the failure's words say «press Enter to try again», and they are true — while the search is in
   *  its failed state, or stopped past AGAIN_MAX with a part not searched yet, Enter SEARCHES AGAIN (the box's words, a new ask); else it
   *  steps to the next hit (Shift: the previous one) */
  _enterPressed(dir) {
    const S = this._pages;
    if (S && !S.going && !this._searching && (S.failed || S.stalled)) { this._executeSearch(String(this._input.value || '')); return; }
    this._searchNav(dir);
  }

  /** a hit that could not be shown on its own card (r9484 MUST 2 / (d)): its sentence in the bar beside the count, until the next landing */
  _sayLandMiss(why) {
    this._landMiss = why || 'none';
    this._updateSearchStatus();
  }

  /** B-1309 step A3: the view is drawn from another file's list, or its own was made anew (主开发 r17530 (14)) — the places of what
   *  was found count the one that is gone, and in another file (`otherFile`) its lines do too. It is dropped, with a page still on its way, and said; Enter searches again */
  placesGone(otherFile = false) {
    if (!this._searchQuery) return;
    this._searchAbort?.abort(); this._searchToken = (this._searchToken || 0) + 1;
    Object.assign(this, { _searching: false, _serverSearchResults: [], _searchResultIdx: -1, _landMiss: null, _pages: { going: false, notSearched: [], failed: 'drawn-anew', otherFile: otherFile || !!this._pages?.otherFile } });   // …and it stays another file's till a new search: a View History's slab says it once more, plainly
    this._updateSearchStatus();
  }

  _searchNav(dir) {
    const results = this._serverSearchResults;
    if (!results || !results.length) return;
    this._searchResultIdx = (this._searchResultIdx + dir + results.length) % results.length;
    this._landMiss = null;
    this._updateSearchStatus();
    this._jumpToSearchResult(this._searchResultIdx);
  }

  _clearSearch() {
    // Cancel a pending debounced search too — else pressing Escape within 250ms
    // of typing runs the search with the bar hidden, jumping the view and leaving
    // highlights that re-paint on every scroll with no UI to clear them.
    if (this._searchTimer) { clearTimeout(this._searchTimer); this._searchTimer = null; }
    this._searchAbort?.abort();          // stop any page ask in flight (E5: the hub drops it at the next one's)
    this._searching = false;
    if (this._flashEl) { this._flashEl.remove(); this._flashEl = null; }
    this._clearHighlightLayer();
    this._serverSearchResults = [];
    this._searchResultIdx = -1;
    this._searchQuery = '';
    this._searchWords = '';
    this._pages = null;
    this._landMiss = null;
    if (this._searchStatus) this._searchStatus.textContent = '';
  }

  /** Clean up timers */
  dispose() {
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._searchAbort?.abort();
    if (this._flashEl) { this._flashEl.remove(); this._flashEl = null; }
    this._clearHighlightLayer();
  }
}

export { ChatSearch };
