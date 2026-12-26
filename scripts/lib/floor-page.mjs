// A PAGE OVER A HUB WHOSE LIST BEGINS LATER THAN THE CONVERSATION, for the suites of a floor (test-chat-floor: the way up, the kept places, the rewind's door; test-chat-floor-down: the
// way down). In-process: the REAL methods of the page (src/lib/chat-view.js, chat-view-seek.js, chat-floor.js, chat-needs-card.js) over the stand-in window of ./chat-window-stand.mjs, and
// THE HUB's OWN TWO ROUTES over a conversation whose list was cut by the hub's own step (./floor-hub.mjs). Not a suite: it asserts nothing; a red copy whose anchor is gone throws.
import { anchored } from '../scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mutantCopies } from '../mutant-copy.mjs';
import { El, maker, windowOf } from './chat-window-stand.mjs';
import { J, CWD, HUB, read, through, agent, result, chat, loaded, sigs, cut } from './floor-hub.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const spent = {}, timed = (what, f) => async (...a) => { const t = performance.now(); try { return await f(...a); } finally { spent[what] = (spent[what] || 0) + performance.now() - t; spent[`${what} ×`] = (spent[`${what} ×`] || 0) + 1; } };
export const VIEW_JS = 'src/lib/chat-view.js', SEEK_JS = 'src/lib/chat-view-seek.js', FLOOR_JS = 'src/lib/chat-floor.js', NEEDS_JS = 'src/lib/chat-needs-card.js', SEARCH_JS = 'src/lib/chat-search.js', MAP_JS = 'src/lib/chat-minimap.js';

// ── the page's own surroundings, as far as these roads touch them ──
globalThis.requestAnimationFrame = globalThis.requestAnimationFrame || ((f) => setTimeout(f, 0)); globalThis.cancelAnimationFrame = globalThis.cancelAnimationFrame || clearTimeout;
export const MU = mutantCopies(path.basename(process.argv[1] || '', '.mjs').replace(/^test-/, '') || 'floor-page', REPO), toasts = globalThis.__floorToasts = [];
export const TOAST = 'const showToast = (text) => { globalThis.__floorToasts.push(text); return { remove() { } }; };';
export const copyOf = timed('copies', async (rel, tag, edits) => import(pathToFileURL(MU.write(rel, edits.reduce((s, [from, to]) => anchored(s, from, to, `${tag}: ${rel}`), read(rel)), tag, { esm: true })).href));
/** the page, its toasts kept; with cures taken out of the view, of its roads by line, or of the floor's own module */
export const viewWithout = async (tag, edits = []) => (await copyOf(VIEW_JS, tag, [['copyText, escHtml, showToast, showConfirmDialog,', 'copyText, escHtml, showConfirmDialog,'], ['\nclass ChatView {', `\n${TOAST}\nclass ChatView {`], ...edits])).ChatView;
export const Page = await viewWithout('page');
globalThis.window = globalThis.window || globalThis; globalThis.document = { visibilityState: 'visible', addEventListener() { }, querySelectorAll: () => [], getElementById: () => null, ...maker };   // once the modules are loaded: some of them wire themselves to a page they find
export const seekWithout = async (tag, edits) => { const { installChatSeek } = await copyOf(SEEK_JS, tag, edits); class V extends Page { } installChatSeek(V); return V; };
export const floorWithout = async (tag, edits) => { const { installChatFloor } = await copyOf(FLOOR_JS, tag, edits); class V extends Page { } installChatFloor(V); return V; };
export const needsWithout = async (tag, edits = []) => (await copyOf(NEEDS_JS, tag, [["import { escHtml, showToast } from './utils.js';", `import { escHtml } from './utils.js'; ${TOAST}`], ...edits])).NeedsCards;

// ── the hub: the page's asks go to its two routes; a page by lines answers `lines` of them at a time, and the page of a jump its own 600, or `jump`. `cards`: the older pages are the range's cards; false: the old slab, as over a list loaded before its earlier part had been read ──
export const hub = { asks: [], page: null, out: 0, lines: 25, jump: 0, cards: true, fail: null, before: null, after: null };
globalThis.fetch = async (url) => {
  const u = new URL(url, 'http://hub'), q = Object.fromEntries(u.searchParams), list = u.pathname === '/api/session-messages', road = list ? (q.turnmap ? 'turns' : 'list') : q.info ? 'info' : q.fullturnmap ? 'map' : q.startLine != null ? 'jump' : 'lines';
  if (!list && u.pathname !== '/api/session-history-gap') return { ok: true, status: 200, json: async () => ({}) };   // what the page tells of itself (its telemetry)
  const ask = { road, q: { ...q }, knew: hub.page?.v?._historyFloor?.at || 0 }; hub.asks.push(ask); hub.out++;   // `knew`: the floor its page knew as it asked
  try {
    await hub.before?.(ask);
    if (hub.fail?.(ask)) return { ok: false, status: 503, json: async () => ({ error: 'storage', code: 'storage' }) };
    if (q.count === '2000') q.count = String(hub.lines); else if (road === 'jump' && hub.jump && q.count === '600') q.count = String(hub.jump);
    const { status, ...body } = await through(list ? HUB.list : HUB.gap, q, hub.cards);
    Object.assign(ask, { status, first: body.first, n: (body.messages || []).length, said: body.refused || body.code || null });
    await hub.after?.(ask, body);
    return { ok: status === 200, status, json: async () => body };
  } finally { hub.out--; }
};
export const idle = timed('waits', async () => { for (let n = 0; n < 3;) { await new Promise((r) => setTimeout(r, 1)); n = hub.out ? 0 : n + 1; } });

// ── the conversation: 200 lines, eight cards in ten; line 44 is ONE record drawn as two cards. The hub's list holds it from line 20 on: place p stands at line 20 + 10 p / 8 ──
export const recs = chat(200, { 44: (t) => agent(t, 'msg_both', [{ type: 'text', text: 'both' }, { type: 'tool_use', id: 'toolu_both', name: 'Bash', input: { command: 'count' } }]), 45: (t) => result(t, 'toolu_both') });
export const W = await loaded(recs), WHOLE = sigs(W, W.list());
/** the hub's step, with four cards for the hundred that must stay at the least: that number is its own suite's (test-history-floor), and here the list is short */
export const STEP = MU.load('src/server/history-floor.js', anchored(read('src/server/history-floor.js'), 'const STAY_MIN = 100;', 'const STAY_MIN = 4;', 'the step'), 'step');
/** a list that begins at line `from`, and (`at`) that begins at that line since: the hub's step. `of`: another conversation's records */
export const world = timed('worlds', async (at = null, { from = 20, of = recs, stores = () => { } } = {}) => { const w = await loaded(of, { from, stores }); w.floor = (line) => { const r = cut(w, line, STEP); if (!r.ok) throw new Error(`the hub's step was refused at line ${line}: ${r.refused || J(r)}`); return w.session._historyFloor; }; if (at != null) w.floor(at); return w; });
export const attached = (w, newest = 50) => { const all = w.list(), ms = JSON.parse(J(all.slice(-newest))); return { messages: ms, totalCount: w.mm().total, normEpoch: w.session._normEpoch, historyFloor: w.session._historyFloor ? { ...w.session._historyFloor } : undefined }; };
export const elOf = (m) => { const el = new El('div', 90, 'chat-msg'); el._rawMsg = m; return el; };
/** the program's own summary of a compaction is drawn as a notice, and such an element keeps a stub, not the message (src/lib/chat-renderers.js _renderNotificationMsg) */
const typedEl = (m) => elOf(m.summary ? { role: 'system' } : m);
/** a window over the page's real methods, attached to `w` as the hub attaches one. `map`: the page's map of the file came ('known'), failed ('failed') or was never asked (null); `said`: what the attach says, for a page that saw the list as it was */
export const opened = async (Of, w, { newest = 50, map = 'known', epoch = true, cards = true, sid = w.sid, said: first = null, over = {} } = {}) => {
  hub.cards = cards; hub.asks = []; hub.page = null; hub.jump = 0; hub.fail = hub.before = hub.after = null; toasts.length = 0;
  const P = Of.prototype, p = windowOf(Of, {
    sessionId: sid, _getSessionIds: () => ({ backend: 'claude', backendSessionId: w.conv, cwd: CWD, host: null }), _gapQueryBase: P._gapQueryBase, _forgetResident: P._forgetResident, _settleStruck() { }, winInfo: null,
    _renderers: { renderUserMsg: typedEl, renderAssistantMsg: elOf, renderToolMsg: elOf, renderSystemMsg: (m) => ({ el: elOf(m) }), addWrapToggles() { }, addOpenInEditorBtn() { }, appendSystem() { return null; }, renderHelperAsks() { } },
    _chatMinimap: { full: null, turns: [], setViewport() { }, render(turns) { this.turns = turns; }, renderFullExtent(x) { this.full = x; }, forgetExtent() { this.full = null; }, fileTurns() { return (this.full?.fullTurns || []).filter((r) => Number.isInteger(r.line)); }, addTurn() { }, appendFullTurn() { },
      lineNear(ts) { const r = (this.full?.fullTurns || []).slice().sort((a, b) => Math.abs(a.ts - ts) - Math.abs(b.ts - ts))[0]; return r ? r.line : null; } },
    _beginHistoryLoad: () => () => { }, _liftLoadLock() { this._loading = false; }, _autoPagingBlocked: () => null, _withViewportAnchor(f) { f(); return true; }, _reserveFreshHeights() { }, _gapReaderCard: () => null, _watchGapSettle() { }, _applyWheelCarry: () => 0, _dropWheelCarry() { }, _carryRoadOver() { },
    _foldedShort: () => false, _noWayToScroll: () => false, _setStableHeights() { }, _traceExpect() { }, _observeHistoryGap() { }, _reportVisibleTsRange() { }, _updatePosIndicator() { }, _placeOver() { }, _cancelForcedScroll() { }, _endResumeSettle() { }, _forceScrollToBottom() { },
    _scrollElStable(el) { p.landed.push(el._rawMsg); }, _reattach() { p.anew++; }, _judgeLostSends() { }, _noteEndedForkOf() { }, _noteRecordKind() { }, _liveInitModel() { }, applyStatus() { }, _hideTyping() { }, ...over,
  });
  Object.assign(p, { w, landed: [], anew: 0, asks: hub.asks }); hub.page = p;
  p.lay = (said = first || attached(w, newest)) => { p.v.loadHistory(said.messages, said.totalCount, false, { ...(epoch ? { normEpoch: said.normEpoch } : {}), historyFloor: said.historyFloor }); clearTimeout(p.v._blankProbe); return p; };
  p.lay(); w.mm().onOp((op) => p.v._onOp(JSON.parse(J(op))));
  if (map === 'failed') hub.fail = (a) => a.road === 'map';
  if (map) { await p.v._initGapMinimap(); await idle(); }
  p.v._setPinned(false, 'wheelUp'); p.list.scrollTop = 0; p.asked0 = hub.asks.length;
  return p;
};
export const shown = (p) => p.list.children.filter((el) => el._rawMsg).map((el) => el._rawMsg), drawn = (p) => sigs(p.w, shown(p));
export const lineNow = (p) => p.landed.at(-1)?.srcLine ?? null, asksOf = (p, road) => p.asks.slice(p.asked0).filter((a) => a.road === road);
/** asks for a stretch of the list that begins before the floor the page knew as it asked: none is right */
export const below = (p) => asksOf(p, 'list').filter((a) => Number(a.q.offset) < a.knew).length;
/** ONE NOTCH UP at the top of what is drawn, as the page's wheel takes it → was there a road */
export const up = async (p) => { if (!p.v._hasEarlier()) { p.v._noEarlier(true); return false; } void p.v._pageUp(); await idle(); p.v._loading = false; return true; };
/** …up to the end, and three notches more there → how many notches had a road */
export const toTop = async (p, most = 24) => { let n = 0; while (n < most && await up(p)) n++; for (let i = 0; i < 3; i++) await up(p); return n; };
/** what is wrong with what is drawn: [] = every card of the conversation, up to the last one drawn, once and in order, and the end said once */
export const faults = (p, { end = true } = {}) => {
  const got = drawn(p), want = WHOLE.slice(0, got.length), out = [];
  if (J(got) !== J(want)) out.push({ n: [got.length, want.length], missing: want.filter((s) => !got.includes(s)).slice(0, 3), first: got.findIndex((s, i) => s !== want[i]) });
  if (below(p)) out.push({ belowTheFloor: below(p) });
  const ends = p.seen.said.filter((s) => s === 'No earlier messages').length, more = p.seen.said.filter((s) => s !== 'No earlier messages');
  if (end && (ends !== 1 || more.length)) out.push({ said: p.seen.said });
  return out;
};
