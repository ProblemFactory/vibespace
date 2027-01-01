#!/usr/bin/env node
// EVERY HIDER SUSPENDS THE CHAT VIEW (inc-mu6bfv1t-4drq, 2026-09-18, owner:
// "每次手机上切对话都会滚到对话历史里而不是最新位置"). The 2.369.1 law — a
// hidden window's geometry is meaningless, decide nothing off it — was made
// physical for the DESKTOP hider only (visibility:hidden, desktop-manager →
// setSuspended). Three hiders use display:none, which additionally ZEROES the
// scroller's scrollTop: the mobile inactive window (`.window {display:none}` ≤768px),
// a grouped guest's `.tab-hidden` content, a minimized window. None suspended.
// Captured on the owner's phone, every switch: scroll →0 with no touch input,
// `unpin`, the top sentinel paging 50 older messages in, `trimBottom removed:50`,
// then `userNav via jumpToBottom` by hand — and at page load `autoFill rendered:50
// sh:0 ch:0` on every hidden window. FIX: the view keeps a REASON SET (mobile /
// tab / minimized / desktop compose; suspended while any holds, the settle +
// pinned re-tail runs when the last clears) and WindowManager.syncHiddenViews
// derives the three from the classes it owns at every site that changes them.
// ⑥ B-360d (the window-open fan-out): a hidden view OWES its chip reads (artifacts, pages, designs, the touches'
// ring, the published files) and asks each once when it is shown; counted over a fake fetch, RED: the gate cut (the release's count).
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.error('src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);

// ── 1. the PURE rule ──
console.log('— view-visibility (pure)');
{
  const { HIDE_REASONS, hiddenReasons, isDisplayed } = require(path.join(REPO, 'src/lib/view-visibility.js'));
  // inc-munl8jkl-gaih: the two visibility hiders (a desktop, the Stage) are reasons of the SAME set — the marks they
  // imply are derived (view-visibility windowMarks; the table + the census live in test-stage-visibility)
  ok('five reasons, named (desktop / stage joined the three display:none ones)', HIDE_REASONS.join(',') === 'desktop,stage,mobile,tab,minimized');
  ok('narrow layout + inactive → mobile holds', hiddenReasons({ mobile: true, active: false }).mobile === true);
  ok('narrow layout + active → mobile does not hold', hiddenReasons({ mobile: true, active: true }).mobile === false);
  ok('wide layout + inactive → mobile does not hold (desktop shows every window)', hiddenReasons({ mobile: false, active: false }).mobile === false);
  ok('a hidden tab holds regardless of activity', hiddenReasons({ mobile: false, active: true, tabHidden: true }).tab === true);
  ok('minimized holds', hiddenReasons({ minimized: true }).minimized === true);
  ok('isDisplayed = no reason holds', gateOf(isDisplayed(hiddenReasons({}))) && !isDisplayed(hiddenReasons({ minimized: true })));
}

// ── 2. the ChatView reason set (real prototype, fake geometry) ──
console.log('— ChatView.setHidden / setSuspended compose');
const { ChatView } = await import(path.join(REPO, 'src/lib/chat-view.js'));
const mkView = ({ pinned = true, proto = ChatView.prototype } = {}) => {
  const v = Object.create(proto);
  Object.assign(v, {
    _suspended: false, _disposed: false, _pinned: pinned, _pinnedAtSuspend: false, _resumeSettleUntil: 0, _resumeAt: 0, _lastNavAt: 0,
    _lastUserScrollAt: 0, _lastPositionAt: 0, _lastStructuralAt: 0, _resumeRetailTimers: [], _teleported: false, _windowStart: 200, _windowEnd: 250, _total: 250,
    _newMsgCount: 0, _scrollBtn: { classList: { add() { }, remove() { } } }, _messageList: { scrollHeight: 0, clientHeight: 0, querySelectorAll: () => ({ length: 50 }) },
    _updateRunBar() { }, _scheduleRunBar() { }, _tickCollab() { }, _scrollToBottom() { v._scrolledToBottom = (v._scrolledToBottom || 0) + 1; }, jumpToBottom() { v._jumped = (v._jumped || 0) + 1; },
  });
  return v;
};
{
  const v = mkView();
  v.setHidden('mobile', true);
  ok('mobile-hidden → suspended', v._suspended === true);
  ok('…the pin snapshot is taken at suspend (the last honest reading)', v._pinnedAtSuspend === true);
  ok('…paging is blocked with the suspended reason', v._autoPagingBlocked() === 'suspended');
  ok('…the attach short-view rescue decides nothing (sh:0 ch:0 is an artifact, the capture\'s autoFill)', v._shortViewNeedsFill(v._messageList) === false);
  v.setHidden('tab', true);
  v.setHidden('mobile', false);
  ok('two hiders: releasing one keeps the view suspended', v._suspended === true);
  v.setHidden('tab', false);
  ok('releasing the LAST hider resumes', v._suspended === false);
  ok('…and arms the resume settle (the un-hidden window is re-measuring)', v._resumeSettleUntil > Date.now() && v._autoPagingBlocked() === 'resume-settle');
  ok('…and the pinned re-tail series is armed (scrollTop was zeroed by display:none — the view returns to the live tail)', v._resumeRetailTimers.length >= 2);
  v._clearResumeRetail();
}
{
  const v = mkView();
  v.setSuspended(true);
  ok('legacy setSuspended(true) = the desktop reason', v._suspended === true && verdictOf(v._hiddenReasons.has('desktop')));
  v.setHidden('mobile', true);
  v.setSuspended(false);
  ok('desktop-manager resuming its reason does NOT resume a window a mobile tab still hides', v._suspended === true);
  v.setHidden('mobile', false);
  ok('…until the mobile reason clears too', v._suspended === false);
  v._clearResumeRetail();
}
{
  const v = mkView({ pinned: false });
  v.setHidden('minimized', true);
  ok('a window that was reading history snapshots pinned=false', v._pinnedAtSuspend === false);
  v.setHidden('minimized', false);
  ok('…and its resume arms NO re-tail (a reader is never yanked to the bottom)', v._resumeRetailTimers.length === 0);
  v.setHidden('minimized', false);
  ok('a redundant release is a no-op', v._suspended === false);
}

// ── 3. WindowManager.syncHiddenViews derives the three reasons from the classes it owns ──
console.log('— WindowManager.syncHiddenViews');
const { WindowManager } = await import(path.join(REPO, 'src/lib/window.js'));
const cls = (...names) => { const s = new Set(names); return { contains: (n) => s.has(n), add: (n) => s.add(n), remove: (n) => s.delete(n) }; };
const mkWin = (id, { active = false, tabHidden = false, minimized = false, chain = null } = {}) => ({ id, element: { classList: cls(...(active ? ['window-active'] : [])) }, content: { classList: cls(...(tabHidden ? ['tab-hidden'] : [])) }, isMinimized: minimized, _tabChain: chain });
const mkSess = () => { const s = { calls: {}, setHidden(r, on) { s.calls[r] = on; } }; return s; };
const drive = ({ mobile }) => {
  const wm = Object.create(WindowManager.prototype);
  const chain = { tabs: ['A', 'C'], active: 0 };
  const windows = new Map([
    ['A', mkWin('A', { active: true, chain })],           // active host of a tab chain
    ['B', mkWin('B')],                                     // plain, inactive
    ['C', mkWin('C', { tabHidden: true, chain })],         // guest of A, its tab not current
    ['D', mkWin('D', { minimized: true })],                // minimized
    ['T', { id: 'T', element: { classList: cls() }, content: { classList: cls() } }], // a terminal (no setHidden) — skipped
  ]);
  const sessions = new Map([['A', mkSess()], ['B', mkSess()], ['C', mkSess()], ['D', mkSess()], ['T', { write() { } }]]);
  Object.assign(wm, { windows, _app: { sessions }, _hideMq: { matches: mobile } });
  wm.syncHiddenViews();
  return { s: Object.fromEntries([...sessions].map(([k, v]) => [k, v.calls])) };
};
{
  const { s } = drive({ mobile: true });
  ok('phone: the active window is displayed (no reason holds)', s.A.mobile === false && s.A.tab === false && s.A.minimized === false, JSON.stringify(s.A));
  ok('phone: the inactive window is mobile-hidden', s.B.mobile === true && s.B.tab === false);
  ok('phone: a guest of the ACTIVE host is not mobile-hidden (displayed through its host) but its tab is', s.C.mobile === false && s.C.tab === true, JSON.stringify(s.C));
  ok('phone: the minimized window is minimized-hidden (and mobile-hidden — it is not active either)', s.D.minimized === true && s.D.mobile === true);
  ok('a terminal session without setHidden is skipped, never thrown on', true);
}
{
  const { s } = drive({ mobile: false });
  ok('desktop: nothing is mobile-hidden', verdictOf([s.A, s.B, s.C, s.D].every((c) => c.mobile === false)));
  ok('desktop: the hidden tab still holds', s.C.tab === true && s.B.tab === false);
  ok('desktop: minimized still holds', s.D.minimized === true && s.B.minimized === false);
}

// ── 4. wiring pins (the unstaged-wiring class): every site that changes the classes re-derives ──
console.log('— wiring pins');
{
  const wj = read('src/lib/window.js'), tg = read('src/lib/tab-group.js'), sl = read('src/lib/session-lifecycle.js'), cv = read('src/lib/chat-view.js'), css = read('public/style.css');
  ok('focusWindow re-derives on BOTH branches (grouped guest and plain)', (wj.match(/this\.activeWindowId = id; this\.syncHiddenViews\(\); this\._notify\(\);/g) || []).length === 2);
  // minimize's body (2.369.125 r2: the ≤768px refocus sits between the mark and the derivation — the derivation must see the NEW active class)
  const minBody = wj.slice(wj.indexOf('  minimize(id) {'), wj.indexOf('  _focusMostRecent('));
  ok('minimize re-derives AFTER the mark and after the phone refocus (restore goes through focusWindow)',
    minBody.indexOf('win.isMinimized=true;') > 0 && minBody.indexOf('this._focusMostRecent(win.id)') > minBody.indexOf('win.isMinimized=true;') && minBody.indexOf('this.syncHiddenViews();') > minBody.indexOf('this._focusMostRecent(win.id)') && verdictOf(/win\.isMinimized=false; this\.focusWindow\(id\);/.test(wj)),
    minBody.slice(-200));
  ok('switchTab re-derives after flipping the guest\'s content', verdictOf(/this\.activeWindowId = chain\.tabs\[index\];\s*\n\s*this\.syncHiddenViews\?\.\(\);/.test(tg)));
  ok('every ChatView registration re-derives (a view born hidden starts suspended — the page-load autoFill)', (sl.match(/sessions\.set\(winInfo\.id, (chatView|view)\); (this|app)\.wm\.syncHiddenViews\?\.\(\);/g) || []).length === 4);
  ok('the breakpoint flip re-derives (matchMedia change → syncHiddenViews)', gateOf(/matchMedia\(VC_PHONE_MEDIA\)/.test(wj)) && verdictOf(/addEventListener\?\.\('change', \(\) => this\.syncHiddenViews\(\)\)/.test(wj)));
  ok('the rule is imported from the PURE module, not re-spelled', verdictOf(/import \{ HIDE_REASONS, hiddenReasons, windowMarks(?:, revealDesktop)? \} from '\.\/view-visibility\.js'/.test(wj)));
  ok('setSuspended is the desktop reason of the same set (the derivation drives every reason through setHidden)', gateOf(/setSuspended\(on\) \{ this\.setHidden\('desktop', on\); \}/.test(cv)) && verdictOf(/_applySuspend\(on\) \{/.test(cv)));
  ok('every gate still reads the derived flag (suspended / resume-settle / shortViewNeedsFill / extendTop)', gateOf(/if \(this\._suspended\) return 'suspended';/.test(cv)) && verdictOf(/if \(this\._suspended \|\| this\._disposed\) return; \/\/ hidden window: sh<=ch is an artifact/.test(cv)));
  // WHY the sync exists: the three display:none hiders (a CSS refactor that keeps geometry would still need the sync for scrollTop)
  ok('style.css: the phone layout displays only the active window (display:none for the rest)', verdictOf(/\.window \{[^}]*display: none !important;[^}]*\}\s*\n\s*\.window\.window-active \{ display: flex !important; \}/.test(css)));
  ok('style.css: a grouped guest\'s hidden tab is display:none', verdictOf(/\.tab-hidden \{ display: none !important; \}/.test(css)));
  ok('window.js: minimize is display:none', verdictOf(/win\.element\.style\.display='none'; win\.isMinimized=true;/.test(wj)));
  ok('the incident is named at the rule (future readers find the bundle)', gateOf(/inc-mu6bfv1t-4drq/.test(read('src/lib/view-visibility.js'))) && verdictOf(/inc-mu6bfv1t-4drq/.test(wj)));
  ok('ci.mjs runs this suite', verdictOf(/'test-hidden-view-suspend'/.test(read('scripts/ci.mjs'))));
}

// ── 5. RECONNECT SLOTS (perf lane ⑤b, inc-mtndq0vb's third layer): after a
//      socket drop every ChatView re-attached in the same tick (19 windows in
//      one second, most of them hidden). A displayed view attaches at once; a
//      SUSPENDED one (any reason of the set above — never a fourth flag) waits
//      for its slot in the App's queue; un-hiding it attaches it NOW. ──
console.log('— reconnectSlot (pure)');
{
  const vv = require(path.join(REPO, 'src/lib/view-visibility.js'));
  const { reconnectSlot } = vv;
  ok('reconnectSlot is exported by the PURE module', typeof reconnectSlot === 'function');
  if (typeof reconnectSlot === 'function') {
    ok('visible ⇒ 0 (attach at once, whatever the index)', reconnectSlot({ suspended: false, index: 7 }) === 0 && reconnectSlot({}) === 0);
    ok('hidden slot 0 ⇒ base (1500)', reconnectSlot({ suspended: true, index: 0 }) === 1500);
    ok('hidden slot k ⇒ base + k·step (k=1 → 1750, k=13 → 4750)', reconnectSlot({ suspended: true, index: 1 }) === 1750 && reconnectSlot({ suspended: true, index: 13 }) === 4750);
    ok('capped at 6000 (k=18 → 6000, k=500 → 6000)', reconnectSlot({ suspended: true, index: 18 }) === 6000 && reconnectSlot({ suspended: true, index: 500 }) === 6000);
    ok('a negative / NaN / missing index ⇒ base, never "at once"', verdictOf([-3, NaN, undefined, Infinity, '2x'].every((index) => reconnectSlot({ suspended: true, index }) === 1500)));
    ok('the knobs are parameters (base 100 / step 10 / cap 150: k=3 → 130, k=9 → 150)', reconnectSlot({ suspended: true, index: 3, baseMs: 100, stepMs: 10, capMs: 150 }) === 130 && reconnectSlot({ suspended: true, index: 9, baseMs: 100, stepMs: 10, capMs: 150 }) === 150);
  }
}

console.log('— ChatView reconnect: displayed now, suspended by slot (fake ws + fake timers)');
{
  let createReconnectQueue = null;
  try { ({ createReconnectQueue } = await import(path.join(REPO, 'src/lib/reconnect-queue.js'))); } catch { }
  ok('the App\'s queue module exists (src/lib/reconnect-queue.js)', typeof createReconnectQueue === 'function');
  ok('ChatView has the reconnect entry (_reconnectAttach) and the deferred attach (_runQueuedReattach)', typeof ChatView.prototype._reconnectAttach === 'function' && typeof ChatView.prototype._runQueuedReattach === 'function');
  // BEHAVIOURAL on every build: without the fix the state handler's reconnect act
  // was `this._reattach(true)` for every view (pinned in git history), so the legs
  // below run that and go RED on the suspended views instead of being skipped.
  const reconnectOf = (v) => (typeof v._reconnectAttach === 'function' ? v._reconnectAttach() : v._reattach(true));
  if (typeof createReconnectQueue !== 'function') createReconnectQueue = () => ({ enqueue() { }, landed() { }, take() { return false; }, cancel() { }, reset() { }, has() { return false; }, get size() { return 0; } });
  {
    // fake timers + a manual microtask flush — deterministic, no wall clock
    let now = 0; const timers = []; const deferred = [];
    const setTimer = (fn, ms) => { const h = { fn, due: now + ms, live: true }; timers.push(h); return h; };
    const clearTimer = (h) => { if (h) h.live = false; };
    const advance = (ms) => { const end = now + ms; for (;;) { const nx = timers.filter((h) => h.live && h.due <= end).sort((a, b) => a.due - b.due)[0]; if (!nx) break; now = nx.due; nx.live = false; nx.fn(); } now = end; };
    const drain = () => { while (deferred.length) deferred.shift()(); };
    const ranks = new Map();
    const q = createReconnectQueue({ setTimer, clearTimer, defer: (fn) => deferred.push(fn), rankOf: (v) => ranks.get(v) || [9, 9] });
    const sent = [];
    const fakeWs = { send(m) { sent.push({ ...m, at: now }); }, onGlobal() { }, offGlobal() { } };
    const mkLive = (name, rank) => {
      const v = mkView();
      Object.assign(v, { name, sessionId: 'sid-' + name, ws: fakeWs, app: { _reconnectQueue: q }, _readOnly: false, _disconnected: false, _normEpoch: 'e1',
        _chatInput: { disabled: null, setDisconnected(on) { this.disabled = on; } }, _hideTyping() { }, _renderers: { appendSystem() { } } });
      ranks.set(v, rank);
      return v;
    };
    const attachesOf = (v) => sent.filter((m) => m.type === 'attach' && m.sessionId === v.sessionId);
    const reconnect = (views) => { for (const v of views) reconnectOf(v); };

    // one displayed + one hidden by EACH of the four reasons, ranked in desktop/window order
    const vis = mkLive('vis', [0, 0]);
    const hid = { desktop: mkLive('desk', [2, 4]), mobile: mkLive('mob', [0, 1]), tab: mkLive('tab', [0, 2]), minimized: mkLive('min', [1, 3]) };
    for (const [reason, v] of Object.entries(hid)) v.setHidden(reason, true);
    reconnect([hid.desktop, vis, hid.mobile, hid.tab, hid.minimized]); // registration order ≠ rank order
    ok('the displayed view sends its attach SYNCHRONOUSLY in the reconnect pass', attachesOf(vis).length === 1 && attachesOf(vis)[0].at === 0);
    for (const [reason, v] of Object.entries(hid)) ok(`a view hidden by '${reason}' sends NOTHING in the reconnect pass`, attachesOf(v).length === 0);
    ok('…and a queued view\'s composer stays disabled (it is not re-registered yet)', verdictOf(Object.values(hid).every((v) => v._chatInput.disabled === true)));
    drain();
    advance(1499);
    ok('no hidden attach before the base slot (1500 ms)', verdictOf(Object.values(hid).every((v) => attachesOf(v).length === 0)));
    advance(1);
    ok('slot 0 = the best-ranked hidden view (active desktop, mobile-hidden) at 1500 ms', attachesOf(hid.mobile).length === 1 && attachesOf(hid.mobile)[0].at === 1500);
    advance(250);
    ok('slot 1 = the tab guest at 1750 ms', attachesOf(hid.tab).length === 1 && attachesOf(hid.tab)[0].at === 1750);
    advance(250);
    ok('slot 2 = the minimized window (desktop rank 1) at 2000 ms', attachesOf(hid.minimized).length === 1 && attachesOf(hid.minimized)[0].at === 2000);
    advance(250);
    ok('slot 3 = the window on the far desktop at 2250 ms', attachesOf(hid.desktop).length === 1 && attachesOf(hid.desktop)[0].at === 2250);
    advance(10000);
    ok('every view attached exactly once (no double send from the queue)', gateOf([vis, ...Object.values(hid)].every((v) => attachesOf(v).length === 1)) && q.size === 0);
  }
  {
    // B-a26e (主开发 r4686; the lane's own read of 4c2a64f15, MUST 1): A HELD WINDOW's RETRY AFTER A RECONNECT RIDES THE RECONNECT
    // PASS — enqueued with the hidden windows of the same reconnect, so that pass never cancels it (the tip's slot of its own, `join`,
    // was cancelled by the very pass of its reconnect when a hidden window came after it: the window held on a live socket, asking
    // nothing). Its slot runs ONE new cycle (`_runQueuedReattach('slot')` → `_reattach`: a new attach id on the new socket, never a
    // re-send of the old frame); two reconnects in a row ask once. Jitter off here (`random` = 0) so the slots are the exact ones;
    // the storm legs below judge the jitter and the cap
    let now = 0; const timers = []; const deferred = [];
    const setTimer = (fn, ms) => { const h = { fn, due: now + ms, live: true }; timers.push(h); return h; };
    const clearTimer = (h) => { if (h) h.live = false; };
    const advance = (ms) => { const end = now + ms; for (;;) { const nx = timers.filter((h) => h.live && h.due <= end).sort((a, b) => a.due - b.due)[0]; if (!nx) break; now = nx.due; nx.live = false; nx.fn(); } now = end; };
    const drain = () => { while (deferred.length) deferred.shift()(); };
    const q = createReconnectQueue({ setTimer, clearTimer, defer: (fn) => deferred.push(fn), rankOf: () => [0, 0], random: () => 0, now: () => now });
    ok('B-a26e: the queue has no join (a held retry rides the pass) and counts the held retries it released (landed, inFlight)', typeof q.join !== 'function' && typeof q.landed === 'function' && typeof q.inFlight === 'number');
    const sent = [];
    const fakeWs = { connected: true, send(m) { sent.push({ ...m, at: now }); }, onGlobal() { }, offGlobal() { } };
    const mk = (name) => { const v = mkView(); Object.assign(v, { name, sessionId: 'sid-' + name, ws: fakeWs, app: { _reconnectQueue: q }, _readOnly: false, _disconnected: false, _normEpoch: 'e1',
      _chatInput: { disabled: null, why: undefined, setDisconnected(on, why) { this.disabled = on; this.why = why; } }, _hideTyping() { }, _renderers: { appendSystem() { } } }); return v; };
    const attachesOf = (v) => sent.filter((m) => m.type === 'attach' && m.sessionId === v.sessionId);
    const a = mk('a'), b = mk('b'), held = mk('held'), held2 = mk('held2');
    for (const v of [held, held2]) { v._attachHold = { frame: { type: 'attach', sessionId: v.sessionId, slab: 'floor' }, line: null, timer: 0 }; v._reattach = function () { this.ws.send({ type: 'attach', sessionId: this.sessionId, cycle: true }); }; }   // the new cycle's send, counted (its ladder is chat-view's)
    a.setHidden('tab', true); b.setHidden('tab', true);
    reconnectOf(held); reconnectOf(a); reconnectOf(held2); reconnectOf(b);   // ONE reconnect, in the windows' order, hidden windows in it (the tip's red: their pass cancelled the held windows' own slots)
    ok('B-a26e: a held window on a reconnect sends nothing at once and keeps the hold\'s reason on its composer', attachesOf(held).length === 0 && held._chatInput.disabled === true && held._chatInput.why === 'attaching', held._chatInput);
    drain();
    ok('B-a26e: one reconnect = ONE pass of four slots, the held windows\' among them (none cancelled by the pass)', q.size === 4 && gateOf(q.has(held)) && verdictOf(q.has(held2)), q.snapshot && q.snapshot());
    advance(10000);
    ok('B-a26e: every window of the pass attaches ONCE, in its slot, in the windows\' order (held 1500, a 1750, held2 2000, b 2250)', gateOf([held, a, held2, b].every((v) => attachesOf(v).length === 1)) && attachesOf(held)[0].at === 1500 && attachesOf(a)[0].at === 1750 && attachesOf(held2)[0].at === 2000 && attachesOf(b)[0].at === 2250, sent);
    ok('B-a26e: each held window runs ONE new cycle — never a re-send of the held frame (r4686)', attachesOf(held)[0]?.cycle === true && attachesOf(held2)[0]?.cycle === true && held._reattachGen === undefined, sent);
    ok('B-a26e: the queue counts the two held retries it released until they land', q.inFlight === 2, q.inFlight);
    q.landed?.(held);   // (optional: a red-first run on a tree without it reads red here, never a throw)
    ok('B-a26e: …a landed one no longer counts', q.inFlight === 1, q.inFlight);
    reconnectOf(held); drain(); advance(200); reconnectOf(held); reconnectOf(a); drain();   // two reconnects in a row: the second pass supersedes the first
    advance(10000);
    ok('B-a26e: two reconnects in a row ask ONCE for a held window (the newer pass\'s slot)', attachesOf(held).length === 2 && attachesOf(a).length === 2, sent);
    held._disconnected = true;
    reconnectOf(held); drain(); advance(10000);
    ok('B-a26e: a held window\'s slot whose socket is down meanwhile asks nothing (the belt in _runQueuedReattach)', attachesOf(held).length === 2, sent);
    // r4708's belt, its own leg (主开发 r4857's round): the socket CLOSING (its onclose not run yet) — the slot asks nothing and is not
    // counted (the reconnect's pass asks on the next socket); CONTROL: the same held window on an OPEN socket asks once
    const closing = mk('closing'); closing._attachHold = { frame: null, line: null, timer: 0 }; closing.ws = { ...fakeWs, ws: { readyState: 2 } };
    const inF0 = q.inFlight;
    reconnectOf(closing); drain(); advance(10000);
    ok('B-a26e (r4708): a held retry whose socket is CLOSING asks nothing and is not counted', attachesOf(closing).length === 0 && q.inFlight === inF0, { sent: attachesOf(closing), inF0, now: q.inFlight });
    closing.ws = { ...fakeWs, ws: { readyState: 1 } };
    reconnectOf(closing); drain(); advance(10000);
    ok('B-a26e CONTROL: the same held window on an OPEN socket asks once — the leg above can go red', attachesOf(closing).length === 1, attachesOf(closing));
  }
  {
    // B-a26e (主开发 r4686): THE STORM — a hundred held windows in ONE reconnect's pass. Their retries are JITTERED (never one tick) and
    // the page never has more than the cap of them in flight: the queue counts each held retry it released until it lands (here its
    // answer 3 s later, `landed`); the page's own count (`pageInFlight`, the socket's attaches in flight) holds them too; a retry the
    // hub never answers stops counting after HELD_FLIGHT_MS (the queue never starves). CONTROL: no cap and no jitter (the slots
    // alone, the release's pass) piles them up.
    const storm = ({ n = 100, cap, jitterMs, answerMs = 3000, page = () => 0, until = 600000 } = {}) => {
      let now = 0; const timers = []; const deferred = [];
      const setTimer = (fn, ms) => { const h = { fn, due: now + ms }; timers.push(h); return h; };
      const clearTimer = (h) => { const i = timers.indexOf(h); if (i >= 0) timers.splice(i, 1); };
      const advance = (ms) => { const end = now + ms; for (;;) { let nx = null; for (const h of timers) if (h.due <= end && (!nx || h.due < nx.due)) nx = h; if (!nx) break; clearTimer(nx); now = nx.due; nx.fn(); } now = end; };
      let seed = 42; const random = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };   // seeded (mulberry32): the same run every time
      let live = 0, maxLive = 0; const fires = [];
      const q = createReconnectQueue({ setTimer, clearTimer, defer: (fn) => deferred.push(fn), rankOf: () => [0, 0], random, now: () => now, pageInFlight: () => page(now), ...(cap != null ? { cap } : {}), ...(jitterMs != null ? { jitterMs } : {}) });
      const views = Array.from({ length: n }, (_, i) => { const v = { name: 'held' + i, _attachHold: {}, _runQueuedReattach() { live++; maxLive = Math.max(maxLive, live); fires.push(now); if (answerMs != null) setTimer(() => { live--; q.landed?.(v); }, answerMs); } }; return v; });
      for (const v of views) q.enqueue(v);
      while (deferred.length) deferred.shift()();
      advance(until);
      const sorted = [...fires].sort((x, y) => x - y), perTick = new Map(); for (const f of fires) perTick.set(f, (perTick.get(f) || 0) + 1);
      return { fires: fires.length, maxLive, maxPerTick: fires.length ? Math.max(...perTick.values()) : 0, ticks: perTick.size, first: sorted[0] ?? null, fifth: sorted[4] ?? null, last: sorted[sorted.length - 1] ?? null };
    };
    let RQ = {}; try { RQ = await import(path.join(REPO, 'src/lib/reconnect-queue.js')); } catch { }
    const CAP = RQ.HELD_CAP, FLIGHT = RQ.HELD_FLIGHT_MS;
    const s = storm({});
    ok(`B-a26e (r4686): a hundred held windows in one reconnect's pass all retry (${s.fires}), never more than the cap in flight (${s.maxLive} ≤ ${CAP}), at most ${s.maxPerTick} in one tick; the last within ${Math.round((s.last || 0) / 1000)} s`, typeof CAP === 'number' && s.fires === 100 && s.maxLive <= CAP && s.maxPerTick <= CAP, s);
    const j = storm({ cap: Infinity });
    ok(`B-a26e (r4686): THE JITTER alone (no cap): the hundred retries fire at ${j.ticks} distinct moments, at most ${j.maxPerTick} in one tick (the slots alone put 82 of them at 6 s)`, j.fires === 100 && j.ticks >= 90 && j.maxPerTick <= (CAP || 4), j);
    const g = storm({ n: 8, page: (at) => (at < 20000 ? 9 : 0) });
    ok(`B-a26e (r4686): the page's own attaches in flight hold the held retries too (9 in flight until 20 s: the first retry at ${Math.round((g.first || 0) / 1000)} s; all ${g.fires} go after)`, g.fires === 8 && g.first >= 20000, g);
    const f = storm({ n: 6, answerMs: null, until: 400000 });
    ok(`B-a26e (r4686): a retry the hub never answers stops counting after HELD_FLIGHT_MS (${FLIGHT} ms): four go, the fifth at ${Math.round((f.fifth || 0) / 1000)} s, all ${f.fires} by 400 s — the queue never starves`, typeof FLIGHT === 'number' && f.fires === 6 && f.fifth >= FLIGHT, f);
    const x = storm({ cap: Infinity, jitterMs: 0 });
    ok(`B-a26e CONTROL (r4686): with no cap and no jitter (the slots alone) the same storm piles up — ${x.maxLive} in flight, ${x.maxPerTick} in one tick — the legs above can go red`, x.maxLive > (CAP || 4) && x.maxPerTick > (CAP || 4), x);
  }
  {
    // B-a26e (r4708's delta read: three cures no leg could red) — the REAL _holdAttach / _reattach / its cycle handler on a fake
    // clock (setTimeout and Date.now swapped for this synchronous block, put back after): (a) the 15-minute words run from the
    // hold's START — a new cycle 10 minutes in (its ladder's end calls _holdAttach again) does not restart them (RED in the
    // re-arm form: at 25 minutes); a new hold after its end says the first words; (b) a held retry is counted until ITS OWN answer
    // lands through the real cycle handler (`landed`); (c) a cycle whose view another road attached unhooks its handler at its check
    // (d) THE HOLD NEVER OUTLIVES ITS WINDOW (主开发 r4857, the full round's MUST): its RED CONTROL is the tip's dispose with its
    // hold-clear line cut — a copy of chat-view (its imports the real modules), loaded before the clock is swapped
    const DISPOSE_CLEAR = '    try { this._clearAttachHold(); } catch { }   // B-a26e: a closed view\'s attach hold ends (its timer, its queue slot, its line)\n';
    let CVx = null, mutantErr = null;
    try { ({ ChatView: CVx } = await import(mutantCopies('hold-dispose', REPO).write('src/lib/chat-view.js', anchored(read('src/lib/chat-view.js'), DISPOSE_CLEAR, '', 'dispose-no-hold-clear'), 'dispose-no-hold-clear', { esm: true }))); } catch (e) { mutantErr = String((e && e.message) || e).slice(0, 300); }
    // r5118: ONE MUTANT a words leg — each a copy of chat-view with ONE anchored line put back to the form its leg reds
    const CV_SRC = read('src/lib/chat-view.js'), WORDS_MUT = {}, wordsMutErr = [];
    for (const [k, anchor, to] of [
      ['a3', '    const now = Date.now(), life = Math.max(H.askedAt || 0, holdAck);', '    const now = Date.now(), life = H.askedAt || 0;'],   // the clock from the ask only (follow 6's form)
      ['a4', 'ack = ackAt >= Math.max(H.askedAt || 0, H.cycleAt || 0) ? ackAt : 0;', 'ack = ackAt;'],   // any acknowledgement counts (an earlier attach's too)
      ['a5', 'this._attachHoldWords(true); }, longLeft);', 'this._attachHoldWords(); }, longLeft);'],   // the long timer re-reads the clock
      ['a6', ' this._attachHold.cycleAt = Date.now(); this._attachHoldWords(); }', ' }'],   // the new ask decides nothing
      ['a7', 'life = Math.max(H.askedAt || 0, holdAck);', 'life = Math.max(H.askedAt || 0, ack);'],   // r5160: the long clock fed from the filtered acknowledgement   // stale-pins: kept (the cured form planted back as a7's RED CONTROL)
    ]) { try { ({ ChatView: WORDS_MUT[k] } = await import(mutantCopies('hold-words-' + k, REPO).write('src/lib/chat-view.js', anchored(CV_SRC, anchor, to, 'words-' + k), 'words-' + k, { esm: true }))); } catch (e) { wordsMutErr.push(k + ': ' + String((e && e.message) || e).slice(0, 160)); } }
    const clock = { now: 1.8e12, timers: [] };
    const real = { st: globalThis.setTimeout, ct: globalThis.clearTimeout, now: Date.now, doc: globalThis.document };
    const tick = (ms) => { const end = clock.now + ms; for (;;) { let nx = null; for (const h of clock.timers) if (h.live && h.due <= end && (!nx || h.due < nx.due)) nx = h; if (!nx) break; nx.live = false; clock.now = nx.due; try { nx.fn(); } catch { } } clock.now = end; };
    const R = {};
    globalThis.setTimeout = (fn, ms) => { const m = Number(ms) || 0; const h = { fn, due: clock.now + (clock.short && m > 600000 && m <= 900000 ? m / 100 : m), live: true }; clock.timers.push(h); return h; };   // clock.short: the chrome suite's own short clock (a long delay at 1/100, the wall clock real)
    globalThis.clearTimeout = (h) => { if (h && typeof h === 'object') h.live = false; };
    Date.now = () => clock.now;
    globalThis.document = { createElement: () => ({ className: '', textContent: '', parentNode: null, append() { }, remove() { } }) };
    try {
      const stubs = (v, sid, extra = {}) => Object.assign(v, { sessionId: sid, _readOnly: false, _disconnected: false, _normEpoch: 'e1', _container: null, _statusBar: null, _chatInput: { setDisconnected() { } }, _hideTyping() { }, _renderers: { appendSystem() { } }, _trace() { } }, extra);
      const v = stubs(mkView(), 'sid-long');
      v._holdAttach({ type: 'attach', sessionId: 'sid-long' }, 1, null);
      R.first = v._attachHold?.note?.textContent;
      tick(10 * 60000);
      v._holdAttach({ type: 'attach', sessionId: 'sid-long' }, 2, null);   // a reconnect's new cycle reached its ladder's end: the same hold
      tick(5 * 60000 + 1);
      R.at15 = v._attachHold?.note?.textContent;
      v._clearAttachHold();
      v._holdAttach({ type: 'attach', sessionId: 'sid-long' }, 3, null);
      R.again = v._attachHold?.note?.textContent;
      v._clearAttachHold();
      // (a2) r4857: the words run from the ASK that began the hold — one asked 10 minutes before its ladder ended says Reload 5 minutes on
      const v3 = stubs(mkView(), 'sid-asked');
      v3._holdAttach({ type: 'attach', sessionId: 'sid-asked' }, 1, null, Date.now() - 10 * 60000);
      tick(5 * 60000 - 1000); R.asked1 = v3._attachHold?.note?.textContent;
      tick(2000); R.asked2 = v3._attachHold?.note?.textContent;
      v3._clearAttachHold();
      // THE WORDS LEGS (r4875 / its own heavy reads / r5118), one function over a ChatView class: the tip's, and below one mutant
      // copy a leg (主开发 r5118: each red RUN, never only stated)
      const wordsLegs = (CV) => {
        const X = {};
        const mkv = (sid, extra) => { const v = stubs(mkView(), sid, extra); Object.setPrototypeOf(v, CV.prototype); return v; };
        // (a3) r4875: a hub that keeps ACKNOWLEDGING (it re-acks every 10 s while it works) — the ask began 15 minutes ago, the
        // ladder waited on its acks: «still working», never the Reload words; its acks stopped: «waiting», the Reload words 15
        // minutes after the last one
        const v4 = mkv('sid-working');
        v4._lastAttachAckAt = Date.now();
        v4._holdAttach({ type: 'attach', sessionId: 'sid-working' }, 1, null, Date.now() - 15 * 60000);
        X.w0 = v4._attachHold?.note?.textContent;
        for (let k = 0; k < 60; k++) { tick(10000); v4._lastAttachAckAt = Date.now(); v4._attachHoldWords?.(); }   // ten more minutes of acks
        X.w1 = v4._attachHold?.note?.textContent;
        tick(31000); X.w2 = v4._attachHold?.note?.textContent;   // its acks stopped 31 s ago
        tick(15 * 60000 - 32000); X.w3 = v4._attachHold?.note?.textContent;   // 1 s before 15 minutes after the last ack
        tick(2000); X.w4 = v4._attachHold?.note?.textContent;
        v4._clearAttachHold();
        // (a4) an acknowledgement from BEFORE the hold's ask is an earlier attach's (the window's last answered one): «waiting»,
        // the Reload words 15 minutes after the ask
        const v5 = mkv('sid-old-ack');
        v5._lastAttachAckAt = Date.now() - 5000;
        v5._holdAttach({ type: 'attach', sessionId: 'sid-old-ack' }, 1, null, Date.now() - 2000);
        X.o0 = v5._attachHold?.note?.textContent;
        tick(15 * 60000 - 3000); X.o1 = v5._attachHold?.note?.textContent;   // 1 s before 15 minutes after the ask
        tick(2000); X.o2 = v5._attachHold?.note?.textContent;
        v5._clearAttachHold();
        // (a5) THE SHORT CLOCK (the chrome suite's ③): the long bound's timer fires at 1/100 while the wall clock runs real — its
        // firing is the fact, never re-read against the clock
        clock.short = true;
        const v6 = mkv('sid-short');
        v6._holdAttach({ type: 'attach', sessionId: 'sid-short' }, 1, null, Date.now() - 1500);
        tick(9500); X.s1 = v6._attachHold?.note?.textContent;
        v6._lastAttachAckAt = Date.now(); v6._attachHoldWords?.(); X.s2 = v6._attachHold?.note?.textContent;   // an acknowledgement after the Reload words: alive again
        v6._clearAttachHold(); clock.short = false;
        // (a6) r5118: held and «still working», then a RECONNECT's new cycle — the dropped socket's last acknowledgement is not this
        // ask's: «waiting» at once; the new attach's acknowledgement: «still working» again
        const v7 = mkv('sid-recycle', { ws: { send() { }, onGlobal() { }, offGlobal() { } } });
        v7._lastAttachAckAt = Date.now();
        v7._holdAttach({ type: 'attach', sessionId: 'sid-recycle' }, 1, null, Date.now() - 1000);
        X.r0 = v7._attachHold?.note?.textContent;
        tick(5000); v7._reattach(true); X.r1 = v7._attachHold?.note?.textContent;
        tick(100); v7._lastAttachAckAt = Date.now(); v7._attachHoldWords?.(); X.r2 = v7._attachHold?.note?.textContent;
        try { v7._clearAttachHold(); v7._cycleOff?.(); } catch { }
        const noWs = { send() { }, onGlobal() { }, offGlobal() { } };
        // (a7) r5160 THE MUST: an ask 15 minutes old, acknowledged until the reconnect — after it «waiting», NEVER the Reload words;
        // the Reload words 15 minutes after the LAST acknowledgement (the long clock counts any acknowledgement of this hold)
        const v8 = mkv('sid-ack-then-drop', { ws: noWs });
        v8._lastAttachAckAt = Date.now();
        v8._holdAttach({ type: 'attach', sessionId: 'sid-ack-then-drop' }, 1, null, Date.now() - 15 * 60000);
        for (let k = 0; k < 6; k++) { tick(10000); v8._lastAttachAckAt = Date.now(); v8._attachHoldWords?.(); }   // a minute more of acks
        tick(2000); v8._reattach(true); X.d0 = v8._attachHold?.note?.textContent;   // the socket dropped and came back: the new ask, 2 s after the last ack
        tick(15 * 60000 - 3000); X.d1 = v8._attachHold?.note?.textContent;   // 1 s before 15 minutes after the last ack
        tick(2000); X.d2 = v8._attachHold?.note?.textContent;
        try { v8._clearAttachHold(); v8._cycleOff?.(); } catch { }
        // (a8) r5160's small: the new attach acknowledged in the very millisecond of its ask counts as this ask's («still working»)
        const v9 = mkv('sid-same-ms', { ws: noWs });
        v9._holdAttach({ type: 'attach', sessionId: 'sid-same-ms' }, 1, null, Date.now() - 1000);
        tick(5000); v9._reattach(true); v9._lastAttachAckAt = Date.now(); v9._attachHoldWords?.(); X.m0 = v9._attachHold?.note?.textContent;
        try { v9._clearAttachHold(); v9._cycleOff?.(); } catch { }
        // (a9) r5160's small: a link FLAPPING every two minutes with no answer and no acknowledgement still reaches the Reload words
        // 15 minutes after the FIRST ask (a reconnect never restarts that clock)
        const v10 = mkv('sid-flap', { ws: noWs });
        v10._holdAttach({ type: 'attach', sessionId: 'sid-flap' }, 1, null, Date.now());
        for (let k = 0; k < 7; k++) { tick(120000); v10._reattach(true); }   // 14 minutes of reconnects
        tick(59000); X.f0 = v10._attachHold?.note?.textContent;   // 1 s before 15 minutes after the first ask
        tick(2000); X.f1 = v10._attachHold?.note?.textContent;
        try { v10._clearAttachHold(); v10._cycleOff?.(); } catch { }
        return X;
      };
      R.wl = wordsLegs(ChatView);
      R.wm = {};
      for (const [k, CVm] of Object.entries(WORDS_MUT)) { try { R.wm[k] = wordsLegs(CVm); } catch (e) { R.wm[k] = { threw: String((e && e.message) || e).slice(0, 200) }; } }
      const handlers = [], sent = [], deferred = [];
      const fws = { send(m) { sent.push(m); }, onGlobal(h) { handlers.push(h); }, offGlobal(h) { const i = handlers.indexOf(h); if (i >= 0) handlers.splice(i, 1); } };
      const q = createReconnectQueue({ setTimer: (fn, ms) => setTimeout(fn, ms), clearTimer: (h) => clearTimeout(h), defer: (fn) => deferred.push(fn), rankOf: () => [0, 0], random: () => 0, now: () => Date.now() });
      const w = stubs(mkView(), 'sid-land', { ws: fws, app: { _reconnectQueue: q } });
      w._holdAttach({ type: 'attach', sessionId: 'sid-land' }, 0, null);   // held: an earlier cycle's ladder ended
      w._reconnectAttach(); while (deferred.length) deferred.shift()();
      tick(4000);   // its slot (1500 ms, no jitter) fires: a REAL new cycle
      const frame = sent.find((m) => m.type === 'attach' && m.sessionId === 'sid-land');
      R.inFlightSent = q.inFlight; R.handlersSent = handlers.length;
      for (const h of [...handlers]) { try { h({ type: 'attached', sessionId: 'sid-land', attachId: frame && frame.attachId, normEpoch: 'e1' }); } catch { } }
      R.inFlightLanded = q.inFlight; R.heldAfter = !!w._attachHold; R.frame = !!frame;
      const w2 = stubs(mkView(), 'sid-other', { ws: fws, app: { _reconnectQueue: q } });
      R.n0 = handlers.length;
      w2._reattach(true);
      R.n1 = handlers.length;
      w2._lastAttachedAt = Date.now() + 1;   // another road's answer landed first (the permanent handler stamped it)
      tick(20001);   // the cycle's first check
      R.n2 = handlers.length;
      // (d) a view HELD by a real cycle (never answered), its reconnect retry gone out (counted), then CLOSED
      const holdThenDispose = (CV) => {
        clock.timers.length = 0;   // a clean clock: only this view's timers from here
        const hs = [], out = [], deferredD = [];
        const fwsD = { send(m) { out.push(m); }, onGlobal(h) { hs.push(h); }, offGlobal(h) { const i = hs.indexOf(h); if (i >= 0) hs.splice(i, 1); } };
        const qD = createReconnectQueue({ setTimer: (fn, ms) => setTimeout(fn, ms), clearTimer: (h) => clearTimeout(h), defer: (fn) => deferredD.push(fn), rankOf: () => [0, 0], random: () => 0, now: () => Date.now() });
        const v = stubs(mkView(), 'sid-close', { ws: fwsD, app: { _reconnectQueue: qD }, _settingsListeners: [], _clearPendingSteers() { }, _stopCollabTick() { } });
        Object.setPrototypeOf(v, CV.prototype);
        v._reattach(true);
        tick(20000 + 5 * 25000 + 1);   // its ladder ends un-acked: the HOLD (the handler it owns, its 15-minute timer)
        const H = v._attachHold, held = !!H;
        v._reconnectAttach(); while (deferredD.length) deferredD.shift()();
        tick(4000);   // the reconnect pass's slot fires: a new cycle, counted in flight
        const before = { handlers: hs.length, inFlight: qD.inFlight, sent: out.length };
        try { CV.prototype.dispose.call(v); } catch { }   // the person closes the window (the fake lacks DOM teardown bits past the hold's clear)
        const atClose = { handlers: hs.length, has: qD.has(v), inFlight: qD.inFlight, hold: v._attachHold ?? null, holdTimerLive: !!(H && H.timer && H.timer.live) };
        const sent0 = out.length;
        tick(20 * 60000);   // twenty minutes on
        return { held, before, atClose, after: { handlers: hs.length, sent: out.length - sent0, liveTimers: clock.timers.filter((h) => h.live).length } };
      };
      R.d = holdThenDispose(ChatView);
      if (CVx) R.dx = holdThenDispose(CVx);
    } catch (e) { R.threw = String((e && e.stack) || e).slice(0, 400); } finally { globalThis.setTimeout = real.st; globalThis.clearTimeout = real.ct; Date.now = real.now; if (real.doc === undefined) delete globalThis.document; else globalThis.document = real.doc; }
    ok(`B-a26e (r4708): the 15-minute words run from the hold's START — a new cycle 10 minutes in does not restart them (at 15 minutes: «${R.at15}»)`, gateOf(/^Still attaching — waiting for the hub to answer/.test(R.first || '')) && verdictOf(/has not answered for 15 minutes/.test(R.at15 || '')), R);
    ok('B-a26e: a NEW hold after the last one ended says the first words again', verdictOf(/^Still attaching — waiting for the hub to answer/.test(R.again || '')), R.again);
    ok(`B-a26e (r4708): a held retry counts as in flight until ITS OWN answer lands through the real cycle handler (${R.inFlightSent} → ${R.inFlightLanded}); the hold ends`, R.frame === true && R.inFlightSent === 1 && R.handlersSent === 1 && R.inFlightLanded === 0 && R.heldAfter === false, R);
    ok(`B-a26e (r4708): a cycle whose view another road attached unhooks its handler at its check (${R.n1} → ${R.n2})`, R.n0 === 0 && R.n1 === 1 && R.n2 === 0, R);
    const WORK = /^Still attaching — the hub is still working/, WAIT = /^Still attaching — waiting for the hub to answer/, LONG = /has not answered for 15 minutes/;
    const a3ok = (x) => !!x && WORK.test(x.w0 || '') && WORK.test(x.w1 || '') && WAIT.test(x.w2 || '') && WAIT.test(x.w3 || '') && LONG.test(x.w4 || '');
    const a4ok = (x) => !!x && WAIT.test(x.o0 || '') && WAIT.test(x.o1 || '') && LONG.test(x.o2 || '');
    const a5ok = (x) => !!x && LONG.test(x.s1 || '') && WORK.test(x.s2 || '');
    const a6ok = (x) => !!x && WORK.test(x.r0 || '') && WAIT.test(x.r1 || '') && WORK.test(x.r2 || '');
    const a7ok = (x) => !!x && WAIT.test(x.d0 || '') && WAIT.test(x.d1 || '') && LONG.test(x.d2 || '');
    const a8ok = (x) => !!x && WORK.test(x.m0 || '');
    const a9ok = (x) => !!x && WAIT.test(x.f0 || '') && LONG.test(x.f1 || '');
    ok('B-a26e (r5160, THE MUST): an ask 15 minutes old, acknowledged until a reconnect — after it «waiting», NEVER the Reload words; the Reload words 15 minutes after the LAST acknowledgement (the long clock counts any acknowledgement of this hold, on any socket)', verdictOf(a7ok(R.wl)), R.wl && { d0: R.wl.d0, d1: R.wl.d1, d2: R.wl.d2 });
    ok('B-a26e (r5160): the new attach acknowledged in the very millisecond of its ask counts as this ask\'s («still working»)', verdictOf(a8ok(R.wl)), R.wl && R.wl.m0);
    ok('B-a26e (r5160): a link flapping every two minutes with no answer and no acknowledgement reaches the Reload words 15 minutes after the FIRST ask, not before (a reconnect never restarts that clock)', verdictOf(a9ok(R.wl)), R.wl && { f0: R.wl.f0, f1: R.wl.f1 });
    ok('B-a26e (r4875): while the hub keeps ACKNOWLEDGING the bar says it is still working (at the hold, and through ten minutes of acks); its acks stopped: «waiting» after 31 s, the Reload words 15 minutes after the last ack and not before', verdictOf(a3ok(R.wl)), R.wl);
    ok('B-a26e (r5118): a RECONNECT while held — the dropped socket\'s last acknowledgement is not the new ask\'s: «waiting» at once, «still working» again at the new attach\'s acknowledgement', verdictOf(a6ok(R.wl)), R.wl && { r0: R.wl.r0, r1: R.wl.r1, r2: R.wl.r2 });
    ok(`B-a26e RED CONTROLS (r5118: each words leg's red RUN, one mutant of chat-view a leg): the clock from the ask only — a3 red (${!a3ok(R.wm.a3)}); any acknowledgement counts — a4 red (${!a4ok(R.wm.a4)}); the long timer re-reads the clock — a5 red (${!a5ok(R.wm.a5)}); the new ask decides nothing — a6 red (${!a6ok(R.wm.a6)}); the long clock fed from the filtered acknowledgement — a7 red (${!a7ok(R.wm.a7)}); each mutant leaves the other legs green`, wordsMutErr.length === 0 && Object.keys(R.wm).length === 5 && !a7ok(R.wm.a7) && gateOf(a3ok(R.wm.a7)) && gateOf(a4ok(R.wm.a7)) && gateOf(a5ok(R.wm.a7)) && gateOf(a6ok(R.wm.a7)) && !a3ok(R.wm.a3) && gateOf(a4ok(R.wm.a3)) && gateOf(a5ok(R.wm.a3)) && !a4ok(R.wm.a4) && gateOf(a3ok(R.wm.a4)) && gateOf(a5ok(R.wm.a4)) && !a5ok(R.wm.a5) && gateOf(a3ok(R.wm.a5)) && gateOf(a4ok(R.wm.a5)) && !a6ok(R.wm.a6) && gateOf(a3ok(R.wm.a6)) && gateOf(a4ok(R.wm.a6)) && verdictOf(a5ok(R.wm.a6)), wordsMutErr.join(' | ') || R.wm);
    ok('B-a26e (its own heavy read at 28800d6f7): under a short clock the long bound\'s timer is the fact — the Reload words when it fires, «still working» again at a later acknowledgement', verdictOf(a5ok(R.wl)), R.wl && { s1: R.wl.s1, s2: R.wl.s2 });
    ok('B-a26e: an acknowledgement from BEFORE the hold\'s ask (an earlier, answered attach) is no sign of life for it — «waiting» at the hold, the Reload words 15 minutes after the ask and not before', verdictOf(a4ok(R.wl)), R.wl && { o0: R.wl.o0, o1: R.wl.o1, o2: R.wl.o2 });
    ok('B-a26e (r4857): the 15-minute words run from the ASK that began the hold (asked 10 minutes before: Reload 5 minutes on, not 15)', gateOf(/^Still attaching — waiting for the hub to answer/.test(R.asked1 || '')) && verdictOf(/has not answered for 15 minutes/.test(R.asked2 || '')), { asked1: R.asked1, asked2: R.asked2 });
    const dOk = (d) => !!d && d.held === true && d.before.handlers === 2 && d.before.inFlight === 1 && d.atClose.handlers === 0 && d.atClose.has === false && d.atClose.inFlight === 0 && d.atClose.hold === null && d.atClose.holdTimerLive === false && d.after.handlers === 0 && d.after.sent === 0 && d.after.liveTimers === 0;   // r4875's round: and no live timer of the closed view at all
    ok(`B-a26e (r4857, THE MUST): THE HOLD NEVER OUTLIVES ITS WINDOW — a view held by a real cycle, its retry counted (${R.d?.before?.handlers} handlers, ${R.d?.before?.inFlight} in flight), closed: at once no handler on the link (${R.d?.atClose?.handlers}), no slot or count, no hold, no live 15-minute timer; nothing sent in the twenty minutes after`, verdictOf(dOk(R.d)), R.d || R.threw);
    ok(`B-a26e RED CONTROL (r4857): the tip's dispose with its hold-clear line cut leaves the hold behind (${R.dx?.atClose?.handlers} handler(s), hold ${R.dx?.atClose?.hold ? 'up' : 'gone'}, its timer ${R.dx?.atClose?.holdTimerLive ? 'live' : 'cleared'}, ${R.dx?.atClose?.inFlight} counted) — the leg can go red`, mutantErr === null && !!R.dx && R.dx.held === true && !dOk(R.dx) && R.dx.atClose.handlers === 1 && R.dx.atClose.hold !== null && R.dx.atClose.holdTimerLive === true, mutantErr || R.dx);
  }
  {
    // un-hide mid-queue ⇒ attach NOW, slot cancelled; dispose ⇒ dequeued; a second drop ⇒ superseded
    let now = 0; const timers = []; const deferred = [];
    const setTimer = (fn, ms) => { const h = { fn, due: now + ms, live: true }; timers.push(h); return h; };
    const clearTimer = (h) => { if (h) h.live = false; };
    const advance = (ms) => { const end = now + ms; for (;;) { const nx = timers.filter((h) => h.live && h.due <= end).sort((a, b) => a.due - b.due)[0]; if (!nx) break; now = nx.due; nx.live = false; nx.fn(); } now = end; };
    const drain = () => { while (deferred.length) deferred.shift()(); };
    const q = createReconnectQueue({ setTimer, clearTimer, defer: (fn) => deferred.push(fn), rankOf: () => [0, 0] });
    const sent = [];
    const fakeWs = { send(m) { sent.push({ ...m, at: now }); }, onGlobal() { }, offGlobal() { }, offStateChange() { } };
    const mkLive = (name) => { const v = mkView(); Object.assign(v, { name, sessionId: 'sid-' + name, ws: fakeWs, app: { _reconnectQueue: q }, _readOnly: false, _disconnected: false, _chatInput: { setDisconnected() { } }, _hideTyping() { }, _renderers: { appendSystem() { } } }); return v; };
    const attachesOf = (v) => sent.filter((m) => m.type === 'attach' && m.sessionId === v.sessionId);
    const a = mkLive('a'), b = mkLive('b'), c = mkLive('c');
    for (const v of [a, b, c]) v.setHidden('desktop', true);
    for (const v of [a, b, c]) reconnectOf(v);
    drain();
    advance(500);
    b.setHidden('desktop', false);   // the user switched to b's desktop 500 ms after the reconnect
    ok('un-hidden before its slot ⇒ the attach is sent AT the un-hide (no stale window waits for a timer)', attachesOf(b).length === 1 && attachesOf(b)[0].at === 500);
    ok('…and its slot is cancelled (the queue no longer holds it)', !q.has(b));
    advance(5000);
    ok('…no second attach when its old slot time passes', attachesOf(b).length === 1);
    ok('the other queued views still attached by slot', attachesOf(a).length === 1 && attachesOf(c).length === 1);
    // dispose dequeues
    const d = mkLive('d'), e = mkLive('e');
    for (const v of [d, e]) { v.setHidden('tab', true); reconnectOf(v); }
    drain();
    ok('two queued views', gateOf(q.has(d)) && verdictOf(q.has(e)));
    try { ChatView.prototype.dispose.call(Object.assign(d, { _statusBar: null, _settingsListeners: [], ws: fakeWs, _clearPendingSteers() { }, _stopCollabTick() { } })); } catch (err) { /* the fake lacks DOM teardown bits; the dequeue is the first act */ }
    ok('dispose dequeues the view (it never takes its slot)', !q.has(d));
    advance(10000);
    ok('…and a disposed view sends no attach', attachesOf(d).length === 0 && attachesOf(e).length === 1);
    // a second drop while slots are pending supersedes them
    const f = mkLive('f');
    f.setHidden('minimized', true); reconnectOf(f); drain();
    q.reset(); // the App's disconnect handler
    advance(10000);
    ok('a drop while a slot is pending supersedes it (reset ⇒ no attach into the dead socket)', attachesOf(f).length === 0 && q.size === 0);
    reconnectOf(f); drain(); advance(1500);
    ok('…the next reconnect pass queues it afresh', attachesOf(f).length === 1);
    // a read-only view is never queued (it has nothing to re-attach)
    const r = mkLive('r'); r._readOnly = true; r.setHidden('desktop', true); reconnectOf(r); drain();
    ok('a read-only view never enters the queue', !q.has(r));
    // a view with no App queue (older wiring, subagent viewer) keeps the old behaviour: attach at once
    const n = mkLive('n'); n.app = {}; n.setHidden('desktop', true); reconnectOf(n);
    ok('no queue on the App ⇒ attach at once (the pre-⑤b behaviour, never a stuck window)', attachesOf(n).length === 1);
  }
}

// ── 6. reconnect wiring pins ──
console.log('— reconnect wiring pins');
{
  const cv = read('src/lib/chat-view.js'), app = read('src/lib/app.js'), rq = fs.existsSync(path.join(REPO, 'src/lib/reconnect-queue.js')) ? read('src/lib/reconnect-queue.js') : '';
  ok('the ChatView state handler re-attaches through _reconnectAttach (not a bare _reattach(true))', verdictOf(/this\._connNotice\.up\(\);\s*\n\s*this\._reconnectAttach\(\);/.test(cv)));
  ok('B-a26e (r4875): an acknowledgement of the live attach while held decides the bar\'s words again at once', verdictOf(/this\._lastAttachAckAt = Date\.now\(\); if \(this\._attachHold\) this\._attachHoldWords\(\); \}/.test(cv)));
  ok('the queued view is decided by the DERIVED flag (_offShow: hidden, and not merely resting behind the talk), never a fourth flag', verdictOf(/if \(q && this\._offShow && !this\._readOnly && !this\._disposed\) \{/.test(cv)));
  ok('B-a26e (r4686): a HELD window\'s retry is enqueued in its reconnect\'s pass (never a slot of its own)', verdictOf(/if \(q && this\._attachHold && !this\._readOnly && !this\._disposed\) \{\n[^\n]*setDisconnected\(true, 'attaching'\);[^\n]*\n\s*q\.enqueue\(this\);\n\s*return;/.test(cv)));
  ok('_applySuspend(false) takes a queued view and attaches it now', verdictOf(/if \(!on && this\.app\?\._reconnectQueue\?\.take\(this\)\) this\._runQueuedReattach\('unhide'\);/.test(cv)));
  ok('dispose cancels the view\'s slot', verdictOf(/this\.app\?\._reconnectQueue\?\.cancel\(this\)/.test(cv)));
  ok('the App owns ONE queue, ranked by _reconnectRank, its held retries capped by the page\'s attaches in flight too (r4686: the socket\'s own count), reset on every drop', gateOf(/this\._reconnectQueue = createReconnectQueue\(\{ rankOf: \(view\) => this\._reconnectRank\(view\), pageInFlight: \(\) => this\.ws\?\.attachesInFlight\?\.\(\) \?\? 0 \}\);/.test(app)) && verdictOf(/if \(!connected\) \{ this\._reconnectQueue\.reset\(\); return; \}/.test(app)));
  ok('the queue asks the PURE verdict (reconnectSlot), never re-spells the delays', gateOf(/import \{ reconnectSlot \} from '\.\/view-visibility\.js';/.test(rq)) && !/1500|250\b|6000/.test(rq.replace(/^\/\/.*$/gm, '')));
  ok('the terminal re-attach loop is untouched (still sends attach at once for TerminalSession)', verdictOf(/if \(session instanceof TerminalSession && session\.sessionId\) \{\s*\n\s*this\.ws\.send\(\{ type: 'attach', sessionId: session\.sessionId, \.\.\.itselfWord\(asksByItself\(this\.wm\.windows\.get\(winId\), this\)\) \}\);/.test(app)));
  ok('the ladder still stamps reattachAt at the SEND inside _reattach (queue time is never server silence)', verdictOf(/const attachFrame = \{ type: 'attach', sessionId: this\.sessionId, attachId, \.\.\.\(this\._offShow \? \{ shown: false \} : \{\}\), \.\.\.askedAgain\(this, press\) \};[\s\S]{0,2400}this\.ws\.send\(attachFrame\);[\s\S]{0,1600}const reattachAt = Date\.now\(\);/.test(cv))); // (perf D: the frame may carry sinceSeq — built once, sent once: r4686, the ladder no longer re-sends it)
  ok('ci.mjs runs the reconnect-storm harness (heavy)', verdictOf(/name: 'test-reconnect-storm', tier: 'heavy'/.test(read('scripts/ci.mjs'))));
}

// ── 7. THE SLAB AN ATTACH ASKS FOR (perf r1 — the verifier's 19-window probe:
//      the text window shipped to every window cost ×2.4 the bytes of a cold
//      open and the 14 hidden windows of a restart paid for it too). A
//      SUSPENDED view asks for the floor (tail(50)); a displayed one past the
//      FIRST of a burst too (any other attach in flight); the rest the text window. ──
console.log('— attachSlab (pure) + the frames views send');
{
  const vv = require(path.join(REPO, 'src/lib/view-visibility.js'));
  const { attachSlab, ATTACH_TEXT_BURST } = vv;
  ok('attachSlab is exported by the PURE module (burst 1: only the first attach of a burst gets the text window)', typeof attachSlab === 'function' && ATTACH_TEXT_BURST === 1);
  if (typeof attachSlab === 'function') {
    ok("suspended ⇒ 'floor' whatever the burst", attachSlab({ suspended: true }) === 'floor' && attachSlab({ suspended: true, inFlight: 0 }) === 'floor');
    ok("displayed, nothing else in flight ⇒ 'text' (one window opened — the common case)", attachSlab({ inFlight: 0 }) === 'text' && attachSlab() === 'text');
    ok("displayed, 1+ other attaches in flight ⇒ 'floor' (a burst gives the text window to its first attach only)", verdictOf([1, 4, 18].every((inFlight) => attachSlab({ inFlight }) === 'floor')));
    ok('garbage inFlight ⇒ 0 (never a floor by accident); burst is a parameter', gateOf([NaN, -2, undefined, 'x'].every((inFlight) => attachSlab({ inFlight }) === 'text')) && attachSlab({ inFlight: 3, burst: 4 }) === 'text' && attachSlab({ inFlight: 4, burst: 4 }) === 'floor');
  }
  // the ChatView's re-attach frame carries it (fake ws: an attachesInFlight count the test sets)
  const sent = []; let inFlight = 0;
  const fakeWs = { send(m) { sent.push(m); }, onGlobal() { }, offGlobal() { }, attachesInFlight: () => inFlight };
  const mk = () => { const v = mkView(); Object.assign(v, { sessionId: 'sid-slab', ws: fakeWs, app: {}, _readOnly: false, _disconnected: false, _chatInput: { setDisconnected() { } }, _hideTyping() { }, _renderers: { appendSystem() { } } }); return v; };
  const last = () => sent[sent.length - 1] || {};
  const a = mk(); a._reattach(true);
  ok("a displayed view's re-attach asks for the text window", last().type === 'attach' && last().slab === 'text', JSON.stringify(last()));
  const b = mk(); b.setHidden('desktop', true); b._reattach(true);
  ok("a SUSPENDED view's re-attach (its queued slot) asks for the floor", last().slab === 'floor', JSON.stringify(last()));
  inFlight = 1; const c = mk(); c._reattach(true);
  ok("a displayed view behind another attach in flight asks for the floor", last().slab === 'floor', JSON.stringify(last()));
  inFlight = 0;
  for (const v of [a, b, c]) v._reattachGen++; // retire the ladders' timers (they check the generation)
  // the ws layer counts them: sent ⇒ in flight until attached / error; a drop clears
  const wsSrc = read('src/lib/ws.js');
  ok('WsManager counts attaches in flight (sent → attached|error — never another window\'s refusal of one action — the opening\'s own test, 主开发 r11186 F4 / r11325 G2; cleared on a drop; 15 s staleness)', gateOf(/this\._attachInFlight\.set\(d\.sessionId, Date\.now\(\)\)/.test(wsSrc)) && gateOf(/\(d\.type === 'attached' \|\| \(d\.type === 'error' && !isScopedRefusal\(d\)\)\) && d\.sessionId\) this\._attachInFlight\.delete\(d\.sessionId\)/.test(wsSrc)) && gateOf(/this\._connected = false;\s*\n\s*this\._attachInFlight\.clear\(\);/.test(wsSrc)) && verdictOf(/attachesInFlight\(now = Date\.now\(\)\)/.test(wsSrc)));
  const sl = read('src/lib/session-lifecycle.js');
  ok("every chat attach site asks: the live open (burst), the view-only open (suspended + burst), the rescue + the re-attach (ChatView._attachSlabHint)",
    gateOf(/type: 'attach', sessionId: serverId, slab: attachSlab\(\{ inFlight: this\.ws\.attachesInFlight\?\.\(\) \?\? 0 \}\)/.test(sl))
    && gateOf(/slab: attachSlab\(\{ suspended: !!chatView\._suspended, inFlight: this\.ws\.attachesInFlight\?\.\(\) \?\? 0 \}\)/.test(sl))
    && gateOf(/type: 'attach', sessionId: viewId, viewOnly: true, backend, slab: this\._attachSlabHint\(\),/.test(read('src/lib/chat-view.js')))
    && verdictOf(/attachFrame\.slab = this\._attachSlabHint\(\);/.test(read('src/lib/chat-view.js'))));
}

// ── 8. THE WATERMARK MEANS APPLIED (perf r1 — the verifier's race probe: a
//      renderer exception on one op of a held replay left the view one card
//      short for the life of the epoch; `_lastSeq` had been stamped before the
//      op ran, the next held resume replayed [] ). ──
console.log('— a failed op poisons the resume watermark; the next attach heals from the slab');
{
  const sent = []; const handlers = [];
  const fakeWs = { send(m) { sent.push(m); }, onGlobal(h) { handlers.push(h); }, offGlobal(h) { const i = handlers.indexOf(h); if (i >= 0) handlers.splice(i, 1); }, attachesInFlight: () => 0 };
  const mk = () => {
    const v = mkView();
    const rendered = [];
    Object.assign(v, { sessionId: 'sid-poison', ws: fakeWs, app: {}, _readOnly: false, _disconnected: false, _normEpoch: 'e1', _seqEpoch: 'e1', _serverOpSeq: 60, _lastSeq: 60,
      _chatInput: { setDisconnected() { } }, _hideTyping() { }, _renderers: { appendSystem() { } }, _messages: [], _trace() { },
      _noteRecordKind() { }, _onServerStreamLabel() { }, applyStatus() { }, _applyLiveMeta() { },
      _onCreateMessage(m) { if (v.__throwOn === m.id) { v.__throwOn = null; throw new Error('renderer boom'); } rendered.push(m.id); } });
    v.rendered = rendered;
    return v;
  };
  const opOf = (seq, id) => ({ type: 'msg', sessionId: 'sid-poison', op: 'create', seq, message: { id } });
  const lastAttach = () => [...sent].reverse().find((m) => m.type === 'attach') || {};
  // (a) the LIVE path: op 61 throws (ws.js isolates the handler — the throw escapes _onOp), 62 applies
  {
    const v = mk(); v.__throwOn = 'm61';
    let threw = false; try { v._onOp(opOf(61, 'm61')); } catch { threw = true; }
    v._onOp(opOf(62, 'm62'));
    ok('(a) a throwing op still throws out of _onOp (the per-handler isolation reports it)', verdictOf(threw));
    v._reattach(true); v._reattachGen++;
    ok('(a) …and the next re-attach carries NO sinceSeq (a resume from 62 would skip 61 forever)', lastAttach().sinceSeq === undefined && lastAttach().sinceEpoch === undefined, JSON.stringify(lastAttach()));
  }
  // (b) the HELD replay: 23 ops, #3 throws ⇒ the watermark is not advanced to opSeq, the next attach asks no seq
  {
    const v = mk(); v.__throwOn = 'm63';
    const replay = Array.from({ length: 23 }, (_, i) => opOf(61 + i, 'm' + (61 + i)));
    v._applyHeldResume({ type: 'attached', sessionId: 'sid-poison', slab: 'held', replay, opSeq: 83, normEpoch: 'e1' });
    ok('(b) the rest of the replay still applies (22 of 23 rendered)', v.rendered.length === 22 && !v.rendered.includes('m63'));
    ok('(b) the watermark is NOT stamped to the replay\'s opSeq past the failed op', v._lastSeq !== 83, `lastSeq ${v._lastSeq}`);
    handlers.length = 0;
    v._reattach(true);
    ok('(b) the next re-attach carries NO sinceSeq (the verifier\'s second held resume replayed [] here)', lastAttach().sinceSeq === undefined, JSON.stringify(lastAttach()));
    // the full-rung reply: same epoch, a slab ⇒ the view is REBUILT from the slab (a catch-up from _windowEnd cannot reach the lost card)
    let reset = null, caught = 0;
    v._fullViewReset = function (msg) { reset = msg; this._seqPoisoned = false; };
    v._reattachCatchUp = () => { caught++; };
    const slab = { type: 'attached', sessionId: 'sid-poison', normEpoch: 'e1', opSeq: 84, totalCount: 149, messages: [{ id: 'm63' }, { id: 'm84' }] };
    for (const h of [...handlers]) h(slab);
    v._reattachGen++;
    ok('(b) the same-epoch full rung of a POISONED view rebuilds from the slab (_fullViewReset), not a catch-up', reset === slab && caught === 0, `reset ${!!reset} catchUps ${caught}`);
    ok('(b) …and the heal clears the flag: the next re-attach resumes by seq again', verdictOf((() => { v._lastSeq = 84; v._reattach(true); v._reattachGen++; return lastAttach().sinceSeq === 84; })()), JSON.stringify(lastAttach()));
  }
  // (b2) STAGE B, r7927 (4): a same-epoch full rung that says the hub KEPT THE HISTORY BACK (`not_shown`) — a hidden view's own re-attach
  // (its reconnect slot, a `lagged`) — is rebuilt from its ring slab: the catch-up would ask the history road, which reads the whole
  // transcript of a conversation not loaded. CONTROL: the same rung of a loaded history catches up. RED: the heal's condition without it
  const ringRung = (proto) => {
    const v = mk(); Object.setPrototypeOf(v, proto);
    let reset = 0, caught = 0;
    v._armViewReset = function () { reset++; }; v._fullViewReset = function () { reset += 100; }; v._reattachCatchUp = () => { caught++; };   // r8028: the ring rung takes the epoch road's STAGGER (_armViewReset), never an instant reset
    handlers.length = 0; v._reattach(true);
    for (const h of [...handlers]) h({ type: 'attached', sessionId: 'sid-poison', normEpoch: 'e1', opSeq: 61, totalCount: 70, historyNotLoaded: 'not_shown', messages: [{ id: 'm60' }, { id: 'm61' }] });
    v._reattachGen++;
    handlers.length = 0; v._reattach(true);   // r8044: the settle's spent rounds (no epoch: «no change» read) — a reset as well, never a catch-up
    for (const h of [...handlers]) h({ type: 'attached', sessionId: 'sid-poison', normEpoch: 0, opSeq: 61, totalCount: 70, historyNotLoaded: 'rebuild_in_flight', historyNotLoadedInfo: { readerCause: 'busy' }, messages: [{ id: 'm60' }] });
    v._reattachGen++;
    handlers.length = 0; v._reattach(true);
    for (const h of [...handlers]) h({ type: 'attached', sessionId: 'sid-poison', normEpoch: 'e1', opSeq: 61, totalCount: 70, messages: [{ id: 'm60' }, { id: 'm61' }] });
    v._reattachGen++;
    return { reset, caught };
  };
  {
    const RR = ringRung(Object.getPrototypeOf(mk()));
    ok('(b2) STAGE B (r7927 (4) + r8028): a same-epoch rung answered «not shown» is rebuilt from its ring slab BY THE EPOCH ROAD\'s STAGGER (_armViewReset: a reconnect\'s hidden windows never re-render in one tick) — no catch-up fetch (the history road reads the whole transcript of a conversation not loaded); a loaded rung still catches up', RR.reset === 2 && RR.caught === 1, JSON.stringify(RR));
    let XCV = null, xErr = null;
    try { ({ ChatView: XCV } = await import(mutantCopies('stage-b-catch-up', REPO).write('src/lib/chat-view.js', anchored(fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8'), "      if (Array.isArray(msg.messages) && !this._seqPoisoned && (msg.historyNotLoaded === 'not_shown' || msg.historyNotLoaded === 'rebuild_in_flight' || (msg.historyNotLoaded && this._suspended))) {\n", "      if (false) {   /* STAGE B RED: the ring rung caught up */\n", 'stage-b-catch-up'), 'stage-b-catch-up', { esm: true }))); } catch (e) { xErr = String((e && e.message) || e); }
    if (!XCV) ok('(b2) STAGE B RED control (the catch-up): the copy could not be built — the control is not the control it says', false, xErr);
    else { const R = ringRung(XCV.prototype); ok(`(b2) STAGE B RED control (the heal's condition without «not shown»): the ring rung catches up — it asks the history road (${R.caught} catch-ups)`, R.caught === 3 && R.reset === 0, JSON.stringify(R)); }
  }
  // (c) control: nothing throws ⇒ the watermark follows the ops and the resume asks from it
  {
    const v = mk();
    v._applyHeldResume({ type: 'attached', sessionId: 'sid-poison', slab: 'held', replay: [opOf(61, 'm61'), opOf(62, 'm62')], opSeq: 62, normEpoch: 'e1' });
    v._reattach(true); v._reattachGen++;
    ok('(c) control: a clean replay stamps the watermark and the next attach resumes from it (sinceSeq 62)', lastAttach().sinceSeq === 62 && !v._seqPoisoned, JSON.stringify(lastAttach()));
  }
  const cv = read('src/lib/chat-view.js');
  ok('wiring: _fullViewReset clears the flag only after loadHistory ran through', verdictOf(/this\.loadHistory\(msg\.messages \|\| \[\], msg\.totalCount \|\| 0, msg\.isStreaming, msg\);\s*\n(\s*\/\/.*\n)*\s*this\._seqPoisoned = false;/.test(cv)));
}

// ── 6. B-360d (the window-open fan-out, lane bl-loop-b): a HIDDEN view OWES its chip reads ──
// A page restoring many windows over its desktops asked about five reads a window at once: the artifacts list (at the
// build and at the attach), the pages and the designs (at the first paint), the touches' ring (at the attach) and the
// published files' pages (at the history's meta), for views nobody sees, on the hub's six sockets. Now a hidden view keeps them OWED by name and asks each once when it is
// SHOWN; a shown view asks as before; a live artifacts re-read (an open Artifacts window follows it) is asked hidden or not.
// COUNTED, never timed: the real prototype over a fake fetch. The first paint's line, the meta's published-files line and
// the registry broadcast's line are read from chat-view.js and RUN as they stand (never re-spelled here). Every wait is on a fact (a read asked, a read owed)
// under a counted ceiling, red by name. RED: _chipRead's owing line cut (a mutant copy): the release's count. The follow (主开发
// r5752): a SECOND show with nothing owed asks nothing; a view HIDDEN AGAIN while its asks are in flight owes nothing again and its
// answers land; the close runs the REAL dispose; an owed read that throws is said on the console.
console.log('— B-360d: a hidden view owes its chip reads until it is shown (counted)');
{
  const CV6 = read('src/lib/chat-view.js');
  const { createChannelTouchView } = await import(path.join(REPO, 'src/lib/channel-touch-view.js'));
  const lineOf = (re) => { const m = CV6.match(re); return m ? m[1] : null; };
  const FIRST_PAINT = lineOf(/\n    (if \(this\._chatInput\) \{ this\._chipRead\('pages', \(\) => this\._loadPages\(\)\); this\._chipRead\('designs', \(\) => this\._loadDesigns\(\)\); \}) \/\/ design chip/);
  const META_FILES = lineOf(/\n    (try \{ this\._chipRead\('published-files', \(\) => this\._loadPublishedUserFiles\(\)\); \} catch \{ \})/);
  const DESIGNS_BCAST = lineOf(/\n        (if \(this\._chatInput\) \{ clearTimeout\(this\._designsReloadTimer\); this\._designsReloadTimer = setTimeout\(\(\) => this\._chipRead\('designs', \(\) => this\._loadDesigns\(\)\), 300\); \})/);
  ok('⑥ fixture: the first paint\'s line, the meta\'s published-files line and the registry broadcast\'s line are where the legs read them (each found once)', !!FIRST_PAINT && !!META_FILES && !!DESIGNS_BCAST, JSON.stringify({ FIRST_PAINT: !!FIRST_PAINT, META_FILES: !!META_FILES, DESIGNS_BCAST: !!DESIGNS_BCAST }));
  const asked = [], answered = {}, held = new Set();
  let heldGate = null, releaseHeld = null;
  const sidOf = (u) => { const m = /(?:sessionId=|conversationId=conv-)([^&]+)/.exec(String(u)); return m ? decodeURIComponent(m[1]) : ''; };
  const realFetch = globalThis.fetch;
  // a held session's answers wait for releaseHeld() (the in-flight leg); every answer read is counted per session (json())
  globalThis.fetch = async (u) => { asked.push(String(u)); const sid = sidOf(u); if (held.has(sid)) await heldGate; return { ok: true, status: 200, json: async () => { answered[sid] = (answered[sid] || 0) + 1; return { ok: true, items: [], code: [], count: 0, pages: [], designs: [], touches: [], turnAt: 0 }; } }; };
  const readsOf = (sid) => asked.filter((u) => u.includes('sessionId=' + sid + '&') || u.endsWith('sessionId=' + sid) || u.endsWith('?conversationId=conv-' + sid));
  const kindOf = (u) => (u.startsWith('/api/pages?conversationId=') ? 'published-files' : u.slice(5, u.indexOf('?')));   // the published files' read is told by its own URL
  const kinds = (sid) => readsOf(sid).map(kindOf).sort().join(',');
  const ALL5 = 'artifacts,channel-touches,designs,pages,published-files';
  const until = async (f, polls = 400) => { for (let i = 0; i < polls; i++) { if (f()) return true; await new Promise((r) => setTimeout(r, 5)); } return !!f(); };
  const chipView = (proto, sid, hidden) => {
    const v = mkView({ proto });
    Object.assign(v, { sessionId: sid, _readOnly: false, _chatInput: { dispose() { } }, ws: { offGlobal() { }, offStateChange() { }, send() { } }, _statusBar: { setArtifacts() { }, setPages() { }, setDesigns() { } }, _getSessionIds: () => ({ claudeId: 'conv-' + sid, backendSessionId: 'conv-' + sid }) });
    if (hidden) v.setHidden('desktop', true);
    v._channelTouches = createChannelTouchView(v);
    return v;
  };
  const opened = (v) => { v._refreshArtifacts({ open: true }); v._channelTouches.onAttached(); v._refreshArtifacts({ open: true }); new Function(META_FILES).call(v); new Function(FIRST_PAINT).call(v); };   // the build, the attach, the meta, the first paint
  const owes = (v) => (v._chipsOwed ? [...v._chipsOwed.keys()].sort().join(',') : '');
  const OWED5 = 'artifacts,designs,pages,published-files,touches';
  if (FIRST_PAINT && META_FILES && DESIGNS_BCAST) {
    let RCV = null, redErr = null;
    try { ({ ChatView: RCV } = await import(mutantCopies('b360d-chips', REPO).write('src/lib/chat-view.js', anchored(CV6, "    if (this._offShow) { (this._chipsOwed || (this._chipsOwed = new Map())).set(name, fn); return false; }\n", '', 'chip-gate-cut'), 'chip-gate-cut', { esm: true }))); } catch (e) { redErr = String((e && e.message) || e); }
    const rtag = 'b360dred-' + process.pid;
    const [RA, RB, RC] = RCV ? ['A', 'B', 'C'].map((k) => chipView(RCV.prototype, `${rtag}${k}`, k !== 'A')) : [];
    const tag = 'b360d-' + process.pid;
    const [A, B, C, D, E, F] = ['A', 'B', 'C', 'D', 'E', 'F'].map((k) => chipView(ChatView.prototype, `${tag}${k}`, k !== 'A'));
    for (const v of [A, B, C, D, F, ...(RCV ? [RA, RB, RC] : [])]) opened(v);
    new Function(DESIGNS_BCAST).call(E); new Function(DESIGNS_BCAST).call(E);   // E: only the registry broadcast reached it, twice
    const formed = await until(() => kinds(A.sessionId) === ALL5 && [B, C, D, F].every((v) => owes(v) === OWED5) && owes(E) === 'designs');
    ok(`⑥ a page of six chat views, one shown and five hidden: the shown one asks its five reads once each (${kinds(A.sessionId)}); the four hidden ones that opened ask NONE and owe the five (${owes(B)}); the one the registry broadcast reached twice owes ONE designs read`,
      gateOf(formed) && readsOf(A.sessionId).length === 5 && verdictOf([B, C, D, E, F].every((v) => readsOf(v.sessionId).length === 0)), JSON.stringify({ A: kinds(A.sessionId), owedB: owes(B), owedE: owes(E), asked: asked.length }));
    C._refreshArtifacts();   // a born artifact while hidden: the live road (an open Artifacts window follows it)
    const live = await until(() => readsOf(C.sessionId).length === 1);
    ok('⑥ a LIVE artifacts re-read of a hidden view is asked at once (an open Artifacts window of the conversation follows it), and the owed open read of the same name is dropped', gateOf(live) && kinds(C.sessionId) === 'artifacts' && owes(C) === 'designs,pages,published-files,touches', JSON.stringify({ C: kinds(C.sessionId), owedC: owes(C) }));
    B.setHidden('desktop', false); C.setHidden('desktop', false); E.setHidden('desktop', false);
    const shown = await until(() => readsOf(B.sessionId).length === 5 && readsOf(C.sessionId).length === 5 && readsOf(E.sessionId).length === 1);
    // every owed read calls its fetch INSIDE the show (synchronously: the artifacts ask, fetchJson's first line, the touches' load), so
    // a read asked twice is already counted when the show returns: the counts below need no wait
    for (const v of [B, C, E]) v._clearResumeRetail();   // the resume's re-tail series: nothing of this leg
    ok(`⑥ SHOWN, a view asks what it owed once each: B ${kinds(B.sessionId)}; C the four it still owed beside its live read (${kinds(C.sessionId)}); E one designs read for two broadcasts (${kinds(E.sessionId)}); nothing is owed after`,
      gateOf(shown) && kinds(B.sessionId) === ALL5 && kinds(C.sessionId) === ALL5 && kinds(E.sessionId) === 'designs' && !B._chipsOwed && !C._chipsOwed && !E._chipsOwed, JSON.stringify({ B: kinds(B.sessionId), C: kinds(C.sessionId), E: kinds(E.sessionId) }));
    B.setHidden('desktop', true); B.setHidden('desktop', false); B._clearResumeRetail();   // a SECOND show (each owed read would ask inside it)
    ok('⑥ a SECOND show with nothing owed asks nothing: B hidden and shown again still counts its five reads and owes nothing', readsOf(B.sessionId).length === 5 && !B._chipsOwed, JSON.stringify({ B: readsOf(B.sessionId).length, owedB: owes(B) }));
    // HIDDEN AGAIN WHILE ITS ASKS ARE IN FLIGHT: F's answers are held by the fake fetch until released
    heldGate = new Promise((r) => { releaseHeld = r; }); held.add(F.sessionId);
    F.setHidden('desktop', false); F._clearResumeRetail();   // the show asks the five F owed, each fetch called inside it
    const askedAtShow = readsOf(F.sessionId).length;
    F.setHidden('desktop', true);                            // hidden again, the five in flight
    const owedInFlight = owes(F);
    releaseHeld(); held.delete(F.sessionId);
    const landedF = await until(() => (answered[F.sessionId] || 0) >= 5);
    F.setHidden('desktop', false); F._clearResumeRetail();
    ok(`⑥ HIDDEN AGAIN while its five asks were in flight: the show asked them once (${askedAtShow}), nothing became owed again (${owedInFlight || 'none'}), the five answers landed (${answered[F.sessionId] || 0}), and the next show asks nothing (${readsOf(F.sessionId).length} reads)`,
      askedAtShow === 5 && owedInFlight === '' && gateOf(landedF) && readsOf(F.sessionId).length === 5 && !F._chipsOwed, JSON.stringify({ askedAtShow, owedInFlight, answered: answered[F.sessionId], reads: readsOf(F.sessionId).length }));
    // CLOSED WHILE HIDDEN: the REAL dispose
    let disposeErr = null;
    try { D.dispose(); } catch (e) { disposeErr = String((e && e.message) || e); }
    D.setHidden('desktop', false); D._clearResumeRetail();
    ok('⑥ a view CLOSED while hidden (the real dispose) drops what it owed and asks nothing, even when its window is shown after', !disposeErr && D._disposed === true && D._chipsOwed === null && readsOf(D.sessionId).length === 0, JSON.stringify({ disposeErr, owed: owes(D), reads: readsOf(D.sessionId).length }));
    // AN OWED READ THAT THROWS is said on the console (a read that never came can be seen); the other owed reads are still asked
    const G = chipView(ChatView.prototype, `${tag}G`, true);
    G._chipRead('planted-throw', () => { throw new Error('planted: the read could not be asked'); });
    G._chipRead('pages', () => G._loadPages());
    const warned = []; const realWarn = console.warn;
    console.warn = (...a) => { warned.push(a.map(String).join(' ')); };
    try { G.setHidden('desktop', false); } finally { console.warn = realWarn; }
    G._clearResumeRetail();
    ok('⑥ an OWED read that throws at the show is said on the console by its name and its error, and the other owed read is still asked', gateOf(warned.some((w) => /planted-throw/.test(w) && /planted: the read could not be asked/.test(w))) && kinds(G.sessionId) === 'pages', JSON.stringify({ warned, G: kinds(G.sessionId) }));
    ok('⑥ wiring: the build\'s and the attach\'s artifacts reads are OPEN ones, the resume asks what is owed, the touches\' ring read goes through the same door',
      (CV6.match(/this\._refreshArtifacts\(\{ open: true \}\);/g) || []).length === 2 && gateOf(/this\._scheduleAxSync\('resume'\);[^\n]*\n\s*this\._askOwedChips\(\);/.test(CV6))
      && verdictOf(/if \(typeof view\._chipRead === 'function'\) view\._chipRead\('touches', read\); else read\(\);/.test(read('src/lib/channel-touch-view.js'))));
    // RED: _chipRead without its owing line (the release asked every read at once, hidden or not) — its views opened beside the law's
    if (!RCV) ok('⑥ RED control: the copy without the gate could not be built — the control is not the control it says', false, redErr);
    else {
      const redDone = await until(() => [RA, RB, RC].every((v) => kinds(v.sessionId) === ALL5));
      ok(`⑥ RED control (_chipRead's owing line cut, the release's road): the two HIDDEN views ask their five reads at once (${kinds(RB.sessionId)} · ${kinds(RC.sessionId)}), as the shown one does — 15 reads for a page of three, not 5 (red)`,
        gateOf(redDone) && RB._suspended === true && RC._suspended === true && readsOf(RB.sessionId).length === 5 && readsOf(RC.sessionId).length === 5, JSON.stringify({ RB: kinds(RB.sessionId), RC: kinds(RC.sessionId) }));
    }
  }
  globalThis.fetch = realFetch;
}

// ── 7. STAGE B (主开发 r7043 / r7047, the owner's «step four»): A WINDOW NOT ON SCREEN GETS NO TRANSCRIPT BYTE — the page's half ──
// The restore knows from the saved entry, BEFORE the first attach, which windows it holds off-screen (PURE restoredHidden) and says
// `shown: false` on their first attach beside the caps word; a chat view answered `not_shown` asks for its history ONCE when it is shown.
console.log('— STAGE B: restoredHidden (pure), the frames, a view kept back asks once when shown');
{
  const { restoredHidden } = require(path.join(REPO, 'src/lib/view-visibility.js'));
  const chain = (tabs, active, extra = {}) => ({ tabs, active, ...extra });
  const host = { winId: 'w1', tabChain: chain(['w1', 'w2', 'w3'], 0) }, hostBack = { winId: 'w1', tabChain: chain(['w1', 'w2'], 1) };
  const split = (pair) => ({ winId: 'w1', tabChain: chain(['w1', 'w2', 'w3'], 0, { layout: 'split', split: { pair } }) });
  const rows = [
    ['a lone window ⇒ shown', restoredHidden({ winId: 'a' }, {}) === false],
    ['minimized in this page\'s arrangement ⇒ held', restoredHidden({ winId: 'a' }, { arrangement: { isMinimized: true } }) === true],
    ['a tab group\'s host in front ⇒ shown', restoredHidden(host, { windows: [host] }) === false],
    ['a tab group\'s host behind its guest ⇒ held', restoredHidden(hostBack, { windows: [hostBack] }) === true],
    ['a guest behind its host ⇒ held (its chain read off the host\'s saved entry)', restoredHidden({ winId: 'w2', isTabGuest: true }, { windows: [host] }) === true],
    ['the guest in front ⇒ shown', restoredHidden({ winId: 'w2', isTabGuest: true }, { windows: [hostBack] }) === false],
    ['a number and its string name one window', restoredHidden({ winId: 2, isTabGuest: true }, { windows: [{ winId: 1, tabChain: chain([1, 2], 1) }] }) === false && restoredHidden({ winId: '1', tabChain: chain([1, 2], 1) }, {}) === true],
    ['a split shows its pair ⇒ both members shown', restoredHidden({ winId: 'w2', isTabGuest: true }, { windows: [split(['w1', 'w2'])] }) === false && restoredHidden(split(['w1', 'w2']), {}) === false],
    ['a third tab of a split ⇒ held', restoredHidden({ winId: 'w3', isTabGuest: true }, { windows: [split(['w1', 'w2'])] }) === true],
    ['a split whose pair is not of its tabs ⇒ shown (a record it cannot read never holds a window back)', restoredHidden({ winId: 'w3', isTabGuest: true }, { windows: [split(['w1', 'w9'])] }) === false],
    ['a guest whose host entry is missing ⇒ shown', restoredHidden({ winId: 'w2', isTabGuest: true }, { windows: [] }) === false],
    ['a chain with no front index ⇒ shown', restoredHidden({ winId: 'w2', tabChain: { tabs: ['w1', 'w2'] } }, {}) === false],
    ['no entry ⇒ shown', restoredHidden(null) === false && restoredHidden(undefined, {}) === false],
  ];
  for (const [n, c] of rows) ok('⑦ STAGE B restoredHidden (PURE): ' + n, c === true);

  // the frames: one caps word on the wire; the restore's first attach and a suspended view's re-attach say shown:false
  const wsSrc = read('src/lib/ws.js'), slSrc = read('src/lib/session-lifecycle.js'), layoutSrc = read('src/lib/layout.js'), cvSrc = read('src/lib/chat-view.js'), hubSrc = read('src/ws-handler.js');
  ok('⑦ STAGE B (wiring): the page\'s caps word is the hub\'s — every attach carries it at the wire (and, since C3, r8894, the let-go word beside it)',
    /const ATTACH_CAPS = \['op-seq', 'letters', 'history-on-show', 'history-let-go', 'history-at', 'history-floor', 'history-floor-rewind', 'history-list-name'\];/.test(wsSrc) && hubSrc.includes("const HISTORY_ON_SHOW = 'history-on-show';"));
  const rowsSrc = read('src/lib/window-layout-rows.js');   // B-cfe6 slice 2 (2.369.429): the chat's restore is its row's — the restore hands it the page's facts
  ok('⑦ STAGE B (wiring): the restore asks restoredHidden of the saved entry (its facts\' shownOf) and the chat row\'s alive attach carries it; the first attach says shown:false only then',
    /shownOf: \(w\) => !hidden\(w\) && !restoredHidden\(w, \{ arrangement: arrangementFor\(layers, w\), windows: \(state && state\.windows\) \|\| \[\] \}\)/.test(layoutSrc)
    && rowsSrc.includes('backendSessionId || undefined, ...(ctx.shownOf ? { shown: ctx.shownOf(ws) } : {}) }')
    && slSrc.includes('slab: attachSlab({ inFlight: this.ws.attachesInFlight?.() ?? 0 }), ...(shown === false ? { shown: false } : {}), ...itselfWord(asksByItself(winInfo, this)) }'));
  ok('⑦ STAGE B (wiring): a suspended view\'s re-attach says shown:false — and clears the asked mark (the next show asks again)',
    cvSrc.includes("const attachFrame = { type: 'attach', sessionId: this.sessionId, attachId, ...(this._offShow ? { shown: false } : {}), ...askedAgain(this, press) };")
    && cvSrc.includes('    if (this._suspended) this._historyShowAsked = false;'));

  // the view's rule, on the real prototype
  const stageView = (proto) => {
    const v = mkView({ proto }), lines = [];
    Object.assign(v, { _readOnly: false, _asks: 0, _lines: lines, _reattach() { v._asks++; },
      _renderers: { appendSystem: (w) => { lines.push(w); return { isConnected: true, removed: false, remove() { this.removed = true; this.isConnected = false; }, querySelector: () => ({ set textContent(x) { lines.push(x); } }) }; } } });
    return v;
  };
  const tick = () => new Promise((r) => setTimeout(r, 5));
  const scene = async (proto) => {
    const v = stageView(proto);
    v.setHidden('minimized', true);
    v._sayHistoryNotLoaded('not_shown'); await tick();
    const hidden = { asks: v._asks, lines: v._lines.length };
    v.setHidden('minimized', false); v._clearResumeRetail(); await tick();
    const shown = { asks: v._asks, lines: [...v._lines] };
    const line = v._historyNotLoadedEl;
    v._sayHistoryNotLoaded('not_shown'); await tick();
    const again = { asks: v._asks, removed: !!(line && line.removed), reask: v._reask ? { code: v._reask.code, due: v._reask.due > 0 } : null, words: v._lines[v._lines.length - 1] };
    clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null;   // the armed re-ask, said and stopped (the scene ends)
    return { hidden, shown, again };
  };
  const S = await scene(ChatView.prototype);
  ok('⑦ STAGE B: a view answered not_shown while it is HIDDEN asks nothing and draws no line', S.hidden.asks === 0 && S.hidden.lines === 0, JSON.stringify(S.hidden));
  ok('⑦ STAGE B: SHOWN, it asks ONCE (a shown attach) and says «Loading its saved history…»', S.shown.asks === 1 && S.shown.lines.length === 1 && S.shown.lines[0] === 'Loading its saved history…', JSON.stringify(S.shown));
  ok('⑦ STAGE B (r7927 (3)): a not_shown answer after its ask, ON SCREEN, is never a silent end — no second shown attach at once (no loop), its line STAYS in the words of when, and the re-ask decision is armed (its back-off, the cheap ask)',
    S.again.asks === 1 && S.again.removed === false && !!S.again.reask && S.again.reask.code === 'not_shown' && S.again.reask.due === true && /not loaded yet/.test(S.again.words || ''), JSON.stringify(S.again));
  const D = stageView(ChatView.prototype);
  D._sayHistoryNotLoaded('not_shown'); await tick(); await tick();
  ok('⑦ STAGE B: a view ON SCREEN answered not_shown (the window showed before the answer) asks at once — one ask', D._asks === 1, JSON.stringify({ asks: D._asks }));
  // THE RESTORE's ORDER (the race a real page has): the restore rebuilds its tab chains a second after its windows (layout.js — the
  // chain step), and a not_shown answer reads no transcript, so it lands FIRST: a view the restore held off-screen waits for that step
  // (layout.js restoreChainsQueued) before it judges itself displayed — its tab's hider stands then and it asks nothing; one the chain
  // step leaves on screen asks once after it. RED: the form without the wait — the hidden tab asks before its hider stands
  const restoreScene = async (proto, { hiddenByChain }) => {
    const v = stageView(proto); let release = null;
    v._restoredHidden = true; v.app = { layoutManager: { restoreChainsQueued: new Promise((r) => { release = r; }) } };
    v._sayHistoryNotLoaded('not_shown'); await tick(); await tick();
    const before = v._asks;
    if (hiddenByChain) v.setHidden('tab', true);   // the chain step: its hider for a tab behind the front one
    release(); await tick(); await tick();
    const after = v._asks;
    if (hiddenByChain) { v.setHidden('tab', false); v._clearResumeRetail(); await tick(); }
    return { before, after, shown: v._asks, lines: [...v._lines] };
  };
  const RH = await restoreScene(ChatView.prototype, { hiddenByChain: true }), RS = await restoreScene(ChatView.prototype, { hiddenByChain: false });
  ok('⑦ STAGE B, THE RESTORE\'s ORDER: a window the restore held off-screen, answered not_shown BEFORE its chain step, asks nothing then nor after its tab\'s hider stands — and asks once when its tab is brought to the front',
    RH.before === 0 && RH.after === 0 && RH.shown === 1 && RH.lines[0] === 'Loading its saved history…', JSON.stringify(RH));
  ok('⑦ STAGE B, THE RESTORE\'s ORDER: one the chain step leaves on screen asks once, after the step', RS.before === 0 && RS.after === 1, JSON.stringify(RS));
  ok('⑦ STAGE B (wiring): the restore\'s chain step is made in the turn of its windows, and restoreChainsQueued says so; a view born of a hidden restore is marked',
    /\n    this\.queueRecordChains\(desk, state\);\n    if \(front\) this\._frontOfLaid\(desk\);\n    this\.restoreChainsQueued = Promise\.resolve\(\);/.test(layoutSrc)
    && slSrc.includes('if (shown === false) chatView._restoredHidden = true;'));
  let NCV = null, noWaitErr = null;
  try { ({ ChatView: NCV } = await import(mutantCopies('stage-b-no-wait', REPO).write('src/lib/chat-view.js', anchored(cvSrc, '        const settled = this._restoredHidden ? this.app?.layoutManager?.restoreChainsQueued : null;', '        const settled = null;   // STAGE B RED: no wait for the chain step', 'stage-b-no-wait'), 'stage-b-no-wait', { esm: true }))); } catch (e) { noWaitErr = String(e && e.message || e); }
  if (!NCV) ok('⑦ STAGE B RED control (no wait): the copy could not be built — the control is not the control it says', false, noWaitErr);
  else { const NR = await restoreScene(NCV.prototype, { hiddenByChain: true }); ok(`⑦ STAGE B RED control (the form without the wait): the tab behind its front one asked before its hider stood (${NR.before} ask)`, NR.before === 1, JSON.stringify(NR)); }
  let RCV = null, redErr = null;
  try { ({ ChatView: RCV } = await import(mutantCopies('stage-b-show', REPO).write('src/lib/chat-view.js', anchored(cvSrc, '    if (this._historyNotShown && !this._readOnly) { this._askOwedAtShow = false; this._showHistoryNow(); }', '    if (false) { /* STAGE B RED: no ask at the show */ }', 'stage-b-no-show-ask'), 'stage-b-no-show-ask', { esm: true }))); } catch (e) { redErr = String(e && e.message || e); }
  if (!RCV) ok('⑦ STAGE B RED control: the copy could not be built — the control is not the control it says', false, redErr);
  else { const R = await scene(RCV.prototype); ok(`⑦ STAGE B RED control (a copy whose un-hide does not ask): the view shown stays without its history (${R.shown.asks} asks)`, R.shown.asks === 0, JSON.stringify(R.shown)); }
  // r7927 (3): the RED of the line kept — the release's form (the asked view answered not_shown removed its line and stopped for good)
  let SCV = null, silentErr = null;
  try { ({ ChatView: SCV } = await import(mutantCopies('stage-b-silent', REPO).write('src/lib/chat-view.js', anchored(cvSrc, "        if (this._suspended) return;\n        const at = this._reaskEvent({ type: 'not-loaded', code, info }).due;", "        try { this._historyNotLoadedEl?.remove(); } catch { } this._historyNotLoadedEl = null; return;   /* STAGE B RED: the silent end */\n        const at = 0;", 'stage-b-silent'), 'stage-b-silent'))); } catch (e) { silentErr = String(e && e.message || e); }
  if (!SCV) ok('⑦ STAGE B RED control (the silent end): the copy could not be built — the control is not the control it says', false, silentErr);
  else { const R = await scene(SCV.prototype); ok(`⑦ STAGE B RED control (the release's silent end): the asked window answered not_shown again loses its line and asks nothing more (removed ${R.again.removed}, re-ask ${JSON.stringify(R.again.reask)})`, R.again.removed === true && !(R.again.reask && R.again.reask.code === 'not_shown'), JSON.stringify(R.again)); }
  // r7927 (4): a window kept back «not shown» that is HIDDEN AGAIN asks the hub nothing that reads its transcript — the cheap ask's
  // timer, due while it is hidden, cancels and clears the asked mark (its show asks again). RED: a copy without that guard asks
  const hiddenAsk = (proto, code = 'not_shown') => {
    const v = stageView(proto); let reqs = 0;
    v.ws = { request: () => { reqs++; return () => { }; } };
    v._historyNotShown = code === 'not_shown'; v._historyShowAsked = code === 'not_shown';
    v._reask = { code, tries: 0, due: Date.now() + 2000, owed: false, reloadAt: 0 };
    v.setHidden('minimized', true);
    v._askHistory();
    clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null;
    return { reqs, asked: v._historyShowAsked, code: v._reask ? v._reask.code : null, due: v._reask ? v._reask.due : null, timer: !!v._historyReaskTimer, owed: !!v._askOwedAtShow };
  };
  const HA = hiddenAsk(ChatView.prototype);
  ok('⑦ STAGE B (r7927 (4) + r8044): a window kept back «not shown» and hidden again asks the hub NOTHING when its re-ask comes due (the cheap ask reads the transcript): the timer stops, THE CAUSE IS KEPT (the second stop, never a reset) and its show owes one ask', HA.reqs === 0 && HA.asked === false && HA.code === 'not_shown' && HA.due === 0 && !HA.timer && HA.owed, JSON.stringify(HA));
  let HCV = null, hidErr = null;
  try { ({ ChatView: HCV } = await import(mutantCopies('stage-b-hidden-ask', REPO).write('src/lib/chat-view.js', anchored(cvSrc, "    if (this._reask && this._reask.code && this._suspended) { this._historyShowAsked = false; this._askOwedAtShow = true; this._reaskEvent({ type: 'hidden' }); return; }", "    /* STAGE B RED: a hidden window's cheap ask */", 'stage-b-hidden-ask'), 'stage-b-hidden-ask'))); } catch (e) { hidErr = String(e && e.message || e); }
  if (!HCV) ok('⑦ STAGE B RED control (the hidden ask): the copy could not be built — the control is not the control it says', false, hidErr);
  else { const R = hiddenAsk(HCV.prototype, 'storage_unread'); ok(`⑦ STAGE B RED control (a copy without the guard — a storage cause: «not shown» alone is also held by the displayed road's own refusal while hidden): the hidden window's re-ask reads its transcript (${R.reqs} ask)`, R.reqs === 1, JSON.stringify(R)); }
  // r8028 (2), THE NEW M2: A WINDOW NOT ON SCREEN ASKS THE HUB NOTHING THAT READS A TRANSCRIPT, WHATEVER CAUSE STANDS. A displayed window's
  // load failed with a STORAGE cause (its re-ask armed, its line «trying again at …»); the person hid it; its re-ask came due THREE times
  // on a clock the leg holds (the leg fires the due itself, the window's own timer cleared): no ask reaches the hub while hidden; its
  // SHOW asks ONCE, AT ONCE, its line saying so. RED: f61c48f0e's guard (it ended «not shown» alone): asks while hidden, nothing at show
  const storageHidden = (proto) => {
    const v = stageView(proto), reqs = [];
    v.ws = { request: (f) => { reqs.push(f.type); return () => { }; } };
    const held = () => { clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; };
    v._sayHistoryNotLoaded('storage_unread', { info: { storageHung: true, retryAt: Date.now() + 60000 } }); held();
    const armed = !!(v._reask && v._reask.code === 'storage_unread'), before = v._lines[v._lines.length - 1] || null;
    v.setHidden('minimized', true);
    for (let k = 0; k < 3; k++) { v._reaskEvent({ type: 'due' }); held(); }
    const hidden = reqs.length;
    v.setHidden('minimized', false); v._clearResumeRetail(); held();
    return { armed, before, hidden, shown: reqs.length - hidden, asks: reqs.slice(hidden), line: v._lines[v._lines.length - 1] || null };
  };
  const SH = storageHidden(ChatView.prototype);
  ok('⑦ STAGE B (r8028 (2), M2): a hidden window whose load failed with a STORAGE cause asks the hub NOTHING while hidden (its re-ask came due three times on the leg\'s clock: 0 asks); its show asks ONCE, AT ONCE, the line saying «Loading its saved history…»',
    SH.armed && SH.hidden === 0 && SH.shown === 1 && SH.asks[0] === 'history-ask' && SH.line === 'Loading its saved history…', JSON.stringify(SH));
  // row B-28c8: kept back «not shown», shown, and its ask answered «nobody looked»; hidden, it becomes its person's, and the look it owes them is asked at its show. RED: a copy in which «not shown»
  // stands on beside the other cause takes the show for the one that asked already, and its line stays
  const keptThenUnlooked = (proto) => {
    const v = stageView(proto), reqs = []; let person = null;
    v.ws = { request: (f) => { reqs.push(f.type); return () => { }; } }; v._oweLook = () => { person = () => { v._askOwedAtShow = true; }; };
    const held = () => { clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; };
    v.setHidden('minimized', true); v._sayHistoryNotLoaded('not_shown');
    v.setHidden('minimized', false); v._clearResumeRetail(); held(); const attaches = v._asks;
    v._sayHistoryNotLoaded('transcript_reader_restarting', { info: { readerCause: 'not-looked' } }); held(); const said = v._lines.at(-1);
    v.setHidden('minimized', true); person?.();
    v.setHidden('minimized', false); v._clearResumeRetail(); held();
    return { attaches, waits: !!person && said !== 'Loading its saved history…', then: `${v._asks - attaches} ${reqs.join()}`, line: v._lines.at(-1) };
  };
  const KU = keptThenUnlooked(ChatView.prototype), StaysCV = await import(mutantCopies('stage-b-stays-kept', REPO).write('src/lib/chat-view.js', anchored(cvSrc, '    if (this._historyShowAsked) this._historyNotShown = this._historyShowAsked = false;   // row B-28c8', '    // row B-28c8', 'stage-b-stays-kept'), 'stage-b-stays-kept')).then((m) => m.ChatView, (e) => ({ error: String((e && e.message) || e) }));
  ok('⑦ B-28c8: a window kept back «not shown», then told that nobody looked at its machine, becomes its person\'s while it is hidden: its show asks once, and its line says so', KU.attaches === 1 && KU.waits && KU.then === '0 history-ask' && KU.line === 'Loading its saved history…', JSON.stringify(KU));
  // …and one never shown keeps the attach its show owes it, whatever cause came behind it while it was hidden
  const neverShown = (proto) => { const v = stageView(proto), held = () => { clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; }; v.ws = { request: () => () => { } }; v.setHidden('minimized', true); v._sayHistoryNotLoaded('not_shown'); v._sayHistoryNotLoaded('transcript_reader_restarting'); held(); v.setHidden('minimized', false); v._clearResumeRetail(); held(); return v._asks; };
  const EndsCV = await import(mutantCopies('stage-b-ends-unshown', REPO).write('src/lib/chat-view.js', anchored(cvSrc, 'if (this._historyShowAsked) this._historyNotShown = this._historyShowAsked = false;   // row B-28c8', 'this._historyNotShown = this._historyShowAsked = false;   // row B-28c8', 'stage-b-ends-unshown'), 'stage-b-ends-unshown')).then((m) => m.ChatView, (e) => ({ error: String((e && e.message) || e) }));
  const NS = [neverShown(ChatView.prototype), EndsCV.prototype ? neverShown(EndsCV.prototype) : EndsCV.error].join();
  ok('⑦ B-28c8: a window kept back «not shown» that another cause reaches while it is still hidden attaches at its show; RED («not shown» ended by it all the same): its show asks nothing', NS === '1,0', NS);
  const KR = StaysCV.prototype ? keptThenUnlooked(StaysCV.prototype) : null;
  ok('⑦ B-28c8 RED control («not shown» stands on beside the other cause): its show asks nothing, and the line stays until «Try now» is pressed', !!KR && KR.attaches === 1 && KR.waits && KR.then === '0 ' && KR.line !== 'Loading its saved history…', StaysCV.error || JSON.stringify(KR));
  let GCV = null, guardErr = null;
  try { ({ ChatView: GCV } = await import(mutantCopies('stage-b-any-cause', REPO).write('src/lib/chat-view.js', anchored(cvSrc, "    if (this._reask && this._reask.code && this._suspended) { this._historyShowAsked = false; this._askOwedAtShow = true; this._reaskEvent({ type: 'hidden' }); return; }", "    if (this._reask && this._reask.code === 'not_shown' && this._suspended) { this._historyShowAsked = false; this._reaskEvent({ type: 'loaded' }); return; }   /* STAGE B RED: f61c48f0e's guard */", 'stage-b-any-cause'), 'stage-b-any-cause'))); } catch (e) { guardErr = String((e && e.message) || e); }
  if (!GCV) ok('⑦ STAGE B RED control (M2, the storage cause): the copy could not be built — the control is not the control it says', false, guardErr);
  else { const R = storageHidden(GCV.prototype); ok(`⑦ STAGE B RED control (M2, f61c48f0e's guard — «not shown» alone): the hidden window asked ${R.hidden} times (each a whole-transcript read) and its show asked ${R.shown}`, R.hidden >= 1 && R.shown === 0, JSON.stringify(R)); }
  // r8044 THE SHOW's ONE ASK ALWAYS LANDS: a window whose re-ask a HIDDEN STOP ended (a storage cause) is shown — its one ask's reply
  // «ready» (the storage recovered meanwhile) goes on to ONE reload and the line goes (the reload's answer carried the history); a live
  // window (its «history-ready» heard by its attach handler: _onHistoryReady) and a view-only one (its own listener; its reload = its
  // view request, answered with the history). RED: eecc848df (the hidden stop forgot the cause: «ready» found nothing to do — the
  // window stayed on «Loading its saved history…»)
  const showLands = (proto, { view = false } = {}) => {
    const v = stageView(proto), reqs = [], globals = [];
    let reloads = 0, el = null;
    v.ws = { request: (f, cb) => { reqs.push({ f, cb }); return () => { }; }, onGlobal: (h) => { globals.push(h); return () => { }; }, offGlobal() { } };
    const app0 = v._renderers.appendSystem;
    v._renderers = { appendSystem: (w) => (el = app0(w)) };
    if (view) { v._readOnly = true; v._viewAttachSpec = { type: 'view-attach', sessionId: 'view-1', backend: 'claude', backendSessionId: 'b-1', claudeSessionId: 'b-1', cwd: '/w', host: null }; }
    else v._reattach = () => { reloads++; v._historyLoadedNow({ type: 'attached' }); };   // the live reload's answer carries the history
    const held = () => { clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; };
    v._sayHistoryNotLoaded('storage_unread', { info: { storageHung: true, retryAt: Date.now() + 60000 } }); held();
    v.setHidden('minimized', true);
    v._reaskEvent({ type: 'due' }); held();   // the timer comes due while hidden: the hidden stop
    v.setHidden('minimized', false); v._clearResumeRetail(); held();   // the show: its one ask
    const asks = reqs.filter((r) => r.f && r.f.type === 'history-ask');
    const ask = asks[0];
    if (ask && typeof ask.cb === 'function') ask.cb({ type: 'history-ready', sessionId: ask.f.sessionId });   // the hub: readable now
    if (view) { for (const h of [...globals]) h({ type: 'history-ready', sessionId: 'view-1' }); }   // a view hears it by its own listener
    else v._onHistoryReady();   // a live window's attach handler (chat-view's entry for `history-ready`)
    held();
    if (view) { const r = reqs.find((x) => x.f && x.f.type === 'view-attach'); if (r) { reloads++; r.cb({ type: 'attached', sessionId: 'view-1', messages: [] }); } }   // the view's reload, answered with the history
    held();
    return { asks: asks.length, reloads, line: v._lines[v._lines.length - 1] || null, gone: !!(el && el.removed), code: v._reask ? v._reask.code : null };
  };
  const SL = showLands(ChatView.prototype), SLv = showLands(ChatView.prototype, { view: true });
  ok('⑦ r8044 THE SHOW\'s ONE ASK LANDS: a window whose re-ask a hidden stop ended asks once at its show; the reply «ready» goes on to ONE reload and the line goes — a live window and a view-only one',
    SL.asks === 1 && SL.reloads === 1 && SL.gone && !SL.code && SLv.asks === 1 && SLv.reloads === 1 && SLv.gone && !SLv.code, JSON.stringify({ live: SL, view: SLv }));
  let LCV = null, landErr = null;
  try { ({ ChatView: LCV } = await import(mutantCopies('show-lands', REPO).write('src/lib/chat-view.js', anchored(cvSrc, "this._askOwedAtShow = true; this._reaskEvent({ type: 'hidden' }); return; }", "this._askOwedAtShow = true; this._reaskEvent({ type: 'loaded' }); return; }   /* r8044 RED: eecc848df — the hidden stop forgets the cause */", 'show-lands'), 'show-lands'))); } catch (e) { landErr = String((e && e.message) || e); }
  if (!LCV) ok('⑦ r8044 RED control (the show lands): the copy could not be built — the control is not the control it says', false, landErr);
  else { const R = showLands(LCV.prototype), Rv = showLands(LCV.prototype, { view: true }); ok(`⑦ r8044 RED control (eecc848df — the hidden stop forgot the cause): «ready» found nothing to do — ${R.reloads} / ${Rv.reloads} reloads, the line «${R.line}» stands`, R.reloads === 0 && !R.gone && Rv.reloads === 0 && !Rv.gone, JSON.stringify({ live: R, view: Rv })); }
  // ROW B-1309, STEP A: A WINDOW DRAWN FROM A COPY THAT STANDS STILL (`copyStands` of its answer; the line is a card of the history) says
  // nothing of waiting: a minute on it asks the hub whether that is still so, naming what it has drawn; «still so» changes nothing on the
  // page. The hub's word that it changed (`history-copy-moved`) draws the window again; one not on screen asks nothing until its show, and
  // then by the ask that reads (the copy may have changed twice meanwhile: «still so» would leave the old one on the page)
  const standsLeg = (proto) => {
    const v = stageView(proto), reqs = [], globals = [], said = [];
    v.ws = { request: (f, cb) => { reqs.push({ f, cb }); return () => { }; }, onGlobal: (h) => { globals.push(h); return () => { }; }, offGlobal() { } };
    v._readOnly = true; v._viewAttachSpec = { type: 'view-attach', sessionId: 'view-1', backend: 'claude', backendSessionId: 'b-1', claudeSessionId: 'b-1', cwd: '/w', host: 'h-1' }; v._showHistoryStatus = (w) => said.push(w);
    const held = () => { clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; }, dueIn = () => Math.round((v._reask.due - Date.now()) / 1000), ready = () => { for (const h of [...globals]) h({ type: 'history-ready', sessionId: 'view-1' }); };
    v._historyLoadedNow({ type: 'attached', copyStands: true }); v._noteCopyStands({ copyStands: true });
    const first = `${v._reask.code} ${dueIn()} ${reqs.length}`; held();
    v._reaskEvent({ type: 'due' }); held();
    const ask = reqs.at(-1); ask.cb({ type: 'history-not-loaded', sessionId: 'view-1', historyNotLoaded: 'copy-stands', historyNotLoadedInfo: { retryIn: 4000 } });
    const still = `${ask.f.type} ${ask.f.copyStands} ${dueIn()} ${reqs.length} ${v._lines.length} ${said.length}`; held();
    v.setHidden('minimized', true); v._onCopyMoved(); held(); const hidden = reqs.length - 1;
    v.setHidden('minimized', false); v._clearResumeRetail(); held(); const shown = reqs.slice(1).map((r) => `${r.f.type} ${'copyStands' in r.f}`).join();
    ready(); held(); const again = reqs.at(-1); again.cb({ type: 'attached', sessionId: 'view-1', messages: [] }); held();
    const after = `${again.f.type} ${said.length} ${v._reask ? v._reask.code : null} ${v._lines.length}`, n = reqs.length;
    v._onCopyMoved(); held();   // on screen: drawn again at once
    return { first, still, hidden, shown, after, moved: reqs.slice(n).map((r) => r.f.type).join() };
  };
  const CS = standsLeg(ChatView.prototype), CSwant = { first: 'copy-stands 60 0', still: 'history-ask true 60 1 0 0', hidden: 0, shown: 'history-ask false', after: 'view-attach 1 null 0', moved: 'view-attach' };
  ok('⑦ B-1309 step A: a window of a copy that stands still says no time and asks a minute on whether it is still so; hidden it asks nothing, and its show, or the hub\'s word on screen, draws it again', JSON.stringify(CS) === JSON.stringify(CSwant), JSON.stringify(CS));
  let ZCV = null, stillErr = null;
  try { ({ ChatView: ZCV } = await import(mutantCopies('copy-stands-still', REPO).write('src/lib/chat-view.js', anchored(cvSrc, '    this._copyStands = null;', '    /* B-1309 RED: what it has drawn still stands for the copy */', 'copy-stands-still'), 'copy-stands-still'))); } catch (e) { stillErr = String((e && e.message) || e); }
  if (!ZCV) ok('⑦ B-1309 RED control (still so): the copy could not be built — the control is not the control it says', false, stillErr);
  else { const R = standsLeg(ZCV.prototype); ok(`⑦ B-1309 RED control (its show asks «is it still so»): a copy that changed twice while the window was hidden answers yes, and the old one stays on the page (${R.shown})`, R.shown === 'history-ask true', JSON.stringify(R)); }
  // …a file landed that draws no card: the old one's cards and its mark go all the same, or every ask would be refused under it for ever
  const noCard = (proto, had) => {
    const v = stageView(proto), reqs = [], held = () => { clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; };
    v.ws = { request: (f, cb) => { reqs.push({ f, cb }); return () => { }; }, onGlobal: () => () => { }, offGlobal() { } };
    Object.assign(v, { _readOnly: true, _residentMark: '41', _viewAttachSpec: { type: 'view-attach', sessionId: 'view-1', backend: 'claude', backendSessionId: 'b-1', cwd: '/w', host: 'h-1' }, _showHistoryStatus() { }, _resetGapAfterJump() { }, _elements: new Map(), _renderedMsgIds: new Set(),
      _messages: had, _messageList: { querySelectorAll: () => [] }, loadHistory(ms) { v._messages = ms; } });
    const say = (o) => { v._onCopyMoved(); held(); reqs.at(-1).cb({ type: 'attached', sessionId: 'view-1', messages: [], totalCount: 0, residentMark: '42', ...o }); held(); return `${v._messages.length} ${v._residentMark}`; };
    return `${say({ historyNotFound: true })}, ${say({ historyNotLoaded: 'transcript_reader_restarting', residentMark: undefined })}, ${say({})}`;
  };
  const NOCARD = [noCard(ChatView.prototype, [{ id: 'o1' }]), noCard(ChatView.prototype, [])];
  ok('⑦ B-1309 step A3: another file that draws no card takes the place of the old one, with its mark; an answer that found no file, or has not read it, takes nothing', NOCARD.join(' · ') === '1 41, 1 41, 0 42 · 0 41, 0 41, 0 42', NOCARD.join(' · '));
  let NoCardCV = null, noCardErr = null;
  try { ({ ChatView: NoCardCV } = await import(mutantCopies('copy-no-card', REPO).write('src/lib/chat-view.js', anchored(cvSrc, 'if ((this._copyMoved === true || this._copyStands === null) && !msg.messages?.length', 'if (false && !msg.messages?.length', 'copy-no-card'), 'copy-no-card'))); } catch (e) { noCardErr = String((e && e.message) || e); }
  ok('⑦ B-1309 RED control (a file with no card passed over)', !!NoCardCV && noCard(NoCardCV.prototype, [{ id: 'o1' }]) === '1 41, 1 41, 1 41', noCardErr || (NoCardCV && noCard(NoCardCV.prototype, [{ id: 'o1' }])));
  // …AND WHERE NOBODY LOOKED AT THAT MACHINE (row B-0577), «not loaded» beside a mark is another copy's cards all the same: as many as the old ones, or none at all. How that copy stands is noted with them, or every
  // older line would be kept back; no clock begins; a window no copy moved for keeps what it has. A live one notes it too, and as its session ends it says so and still waits for its person
  const nobodyLooked = (proto) => {
    const NOBODY = { historyNotLoaded: 'transcript_reader_restarting', historyNotLoadedInfo: { readerCause: 'not-looked' } }, paired = () => ({ backend: 'claude', backendSessionId: 'b-1', host: 'h-1', cwd: '/w' });
    const staged = (o) => { const v = stageView(proto), reqs = [], sent = []; return Object.assign(v, { ws: { request: (f, cb) => { reqs.push(cb); return () => { }; }, onGlobal: () => () => { }, offGlobal() { }, send: (f) => { sent.push(f); } }, _reqs: reqs, _sent: sent, _getSessionIds: paired, _oweLook() { }, _showHistoryStatus() { }, _resetGapAfterJump() { },
      _elements: new Map(), _renderedMsgIds: new Set(), _messages: [{ id: 'o1' }], _total: 1, _residentMark: '41', _messageList: { querySelectorAll: () => [] }, loadHistory(ms) { v._messages = ms; } }, o); }, stop = (v) => { const on = !!v._historyReaskTimer; clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; return on; };
    const again = (cards, copyStands, moved = true) => {
      const v = staged({ _readOnly: true, _viewAttachSpec: { type: 'view-attach', sessionId: 'view-1', backend: 'claude', backendSessionId: 'b-1', cwd: '/w', host: 'h-1' } }); if (moved) v._onCopyMoved(); else v._reloadHistory(); stop(v);
      v._reqs.at(-1)({ type: 'attached', sessionId: 'view-1', messages: cards, totalCount: cards.length, copyStands, residentMark: '42', ...NOBODY }); return `${v._messages.map((x) => x.id).join() || 'none'} ${v._residentMark} ${v._copyStands}${stop(v) ? ' asks' : ''}`;
    };
    const atShow = (cards = [{ id: 'n1' }], first = null) => {   // not on screen as the word comes: at its show the ask it owes is answered «nobody looked» as well. `first`: that ask was answered by another cause before, which takes the place of the one the move had left, and later the word came that the history can be read
      const v = staged({ _readOnly: true, _suspended: true, _viewAttachSpec: { type: 'view-attach', sessionId: 'view-1', backend: 'claude', backendSessionId: 'b-1', cwd: '/w', host: 'h-1' } }); v._onCopyMoved(); stop(v); const early = v._reqs.length; v._suspended = false; v._showAsks(); stop(v);
      v._reqs.at(-1)({ type: 'history-not-loaded', sessionId: 'view-1', ...(first || NOBODY) }); stop(v); if (first) { v._onHistoryReady(); stop(v); } const asked = v._reqs.length; v._reqs.at(-1)({ type: 'attached', sessionId: 'view-1', messages: cards, totalCount: cards.length, copyStands: false, residentMark: '42', ...NOBODY });
      return `${early} ${asked} ${v._messages.map((x) => x.id).join() || 'none'} ${v._residentMark}${stop(v) ? ' asks' : ''}`;
    };
    const bare = () => {   // it held no card, and the new copy holds none either: that word is over with it
      const v = staged({ _readOnly: true, _messages: [], _total: 0, _viewAttachSpec: { type: 'view-attach', sessionId: 'view-1', backend: 'claude', backendSessionId: 'b-1', cwd: '/w', host: 'h-1' } }); v._onCopyMoved(); stop(v);
      v._reqs.at(-1)({ type: 'attached', sessionId: 'view-1', messages: [], totalCount: 0, copyStands: false, residentMark: '42', ...NOBODY }); stop(v); return `${v._copyMoved} ${v._residentMark}`;
    };
    const notes = (o, msg = {}) => { const v = staged({ _messages: [], ...o }); v._noteResidentMark({ sessionId: 's', residentMark: '42', copyStands: true, ...NOBODY, ...msg }); return `${v._copyStands} ${v._ofCopyAlone}`; };
    const ends = () => { const v = staged({ sessionId: 'sess-9', _chatInput: null, _messages: [], _attachSlabHint: () => 'text', _showResumeBar() { }, _clearAttachHold() { }, _refreshQueueChips() { } }); v._noteResidentMark({ sessionId: 'sess-9', residentMark: '42', copyStands: true, ...NOBODY }); v._sayHistoryNotLoaded(NOBODY.historyNotLoaded, { info: NOBODY.historyNotLoadedInfo }); proto._setReadOnly.call(v);
      return `${v._sent.map((f) => `${f.type} ${f.here} ${f.copyStands} of ${f.residentMark}`).join('+')} ${v._reask.code}${stop(v) ? ' asks' : ''}`; };
    return { many: again([{ id: 'n1' }], true), stood: again([{ id: 'n1' }], false), none: again([], false), unmoved: again([{ id: 'n1' }], true, false), kept: again([], false, false), atShow: atShow(), second: atShow([], { historyNotLoaded: 'transcript_reader_restarting', historyNotLoadedInfo: { retryIn: 4000 } }), bare: bare(), notes: [notes({}), notes({}, { viewOnly: true }), notes({ _readOnly: true }), notes({}, { historyNotLoaded: null }), notes({ _getSessionIds: () => ({ host: '' }) })].join(', '), ends: ends() };
  };
  const UNLOOKED = nobodyLooked(ChatView.prototype), unlookedWant = { many: 'n1 42 true', stood: 'n1 42 false', none: 'none 42 false', unmoved: 'o1 41 undefined', kept: 'o1 41 undefined', atShow: '0 2 n1 42', second: '0 2 none 42', bare: 'false 42', notes: 'true undefined, true true, true true, undefined undefined, undefined undefined', ends: 'history-ask true true of 42 transcript_reader_restarting' };
  ok('⑦ B-1309 step A3 × B-0577: a window told that its copy moved is drawn from the new one where nobody looked at that machine, as many cards or none, at once or at its show; how it stands is noted, no clock begins, and a live one says it as its session ends', JSON.stringify(UNLOOKED) === JSON.stringify(unlookedWant), JSON.stringify(UNLOOKED));
  for (const [name, cut, to, red] of [
    ['as many cards taken for the same ones', ' && !(moved && msg.residentMark)) return false;', ') return false;', (R) => R.many === 'o1 41 null' && R.none === unlookedWant.none],
    ['its owed ask answered by a line alone', /\n        if \(spec && this\._copyStands === null && readerKindOf\(msg\.historyNotLoadedInfo\) === 'not-looked'\)[^\n]*/, '', (R) => R.atShow === '0 1 o1 41' && R.many === unlookedWant.many],
    ['a new copy with no card passed over', '(!msg.historyNotLoaded || msg.residentMark) && !msg.historyNotFound', '!msg.historyNotLoaded && !msg.historyNotFound', (R) => R.none === 'o1 41 null' && R.many === unlookedWant.many],
    ['with no card, by that word alone', [['if ((this._copyMoved === true || this._copyStands === null) && !msg.messages?.length', 'if (this._copyMoved === true && !msg.messages?.length'], ['this._copyStands = null; this._copyMoved = true;', 'this._copyStands = null;']], null, (R) => R.second === '0 2 o1 41' && R.none === unlookedWant.none && R.atShow === unlookedWant.atShow],
    ['where no copy moved', '|| this._copyStands === null) && !msg.messages?.length', '|| this._copyStands == null) && !msg.messages?.length', (R) => R.kept === 'none 42 false' && R.unmoved === unlookedWant.unmoved && R.second === unlookedWant.second],
    ['the word that stays on', 'else { this._slabGoes(true); this._noteResidentMark(msg); } }', 'else this._noteResidentMark(msg); }', (R) => R.bare === 'true 42' && R.none === unlookedWant.none],
    ['how it stands not noted', /\n    if \(mark && msg\.historyNotLoaded && this\._getSessionIds[^\n]*/, '', (R) => R.many === 'n1 42 null' && R.ends === ' transcript_reader_restarting'],
    ['its session ended, a clock begins', " && !(this._reask?.code && readerKindOf(this._historyLastInfo) === 'not-looked')) this._copyAskLater();", ') this._copyAskLater();', (R) => R.ends === 'history-ask true true of 42 copy-stands asks' && R.many === unlookedWant.many],
  ]) {
    let V = null, err = null; const tag = `nobody-looked-${name.split(' ').slice(-2).join('-')}`;
    try { ({ ChatView: V } = await import(mutantCopies(tag, REPO).write('src/lib/chat-view.js', (Array.isArray(cut) ? cut : [[cut, to]]).reduce((src, [from, by]) => anchored(src, from, by, tag), cvSrc), tag))); } catch (e) { err = String((e && e.message) || e); }
    const R = V ? nobodyLooked(V.prototype) : null;
    ok(`⑦ B-1309 RED control (${name})`, !!R && red(R), err || JSON.stringify(R));
  }
  // …and drawn again it is another file's window: the old one's start, lines, sentinel and map go with its cards, a page, a jump or a probe
  // still out answers nobody, and what is noted («the copy stands still», or not) is what the answer DRAWN here says — never an older ask's
  const otherFile = (proto) => {
    const v = stageView(proto), reqs = [], did = [], held = () => { clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; };
    v.ws = { request: (f, cb) => { reqs.push({ f, cb }); return () => { }; }, onGlobal: () => () => { }, offGlobal() { } };
    Object.assign(v, { _readOnly: true, _viewAttachSpec: { type: 'view-attach', sessionId: 'view-1', backend: 'claude', backendSessionId: 'b-1', cwd: '/w', host: 'h-1' }, _showHistoryStatus() { }, _resetGapAfterJump() { }, _elements: new Map(), _renderedMsgIds: new Set(),
      _messages: [{ id: 'o1' }], _messageList: { querySelectorAll: () => [] }, loadHistory(ms) { v._messages = ms; did.push(ms[0].id); }, _chatMinimap: { startOver: () => did.push('map') }, _seekSentinel: { remove: () => did.push('sentinel') }, _gapBounds: { startLine: 9 }, _gapStartFile: 'the old one', _windowGen: 7, _residentGen: 3 });
    const probe = v._askRecord('slab');
    v._onCopyMoved(); held(); const older = reqs.at(-1); v._onCopyMoved(); held(); const newer = reqs.at(-1), heard = `${v._windowMoved(7, 'up', 0)} ${v._residentGen !== 3} ${v._askStill(probe)} ${did.length}`; Object.assign(v, { _windowGen: 7, _residentGen: 3 });
    const took = newer.cb({ type: 'attached', sessionId: 'view-1', askId: older.f.askId, copyStands: true, messages: [{ id: 'x1' }], totalCount: 1 }), early = `${took === true} ${v._copyStands} ${did.length}`;
    newer.cb({ type: 'attached', sessionId: 'view-1', askId: newer.f.askId, messages: [{ id: 'n1' }], totalCount: 1 }); held();
    return { heard, early, did: did.join(), start: `${v._gapBounds} ${v._gapStartFile}`, probe: v._askStill(probe), out: `${v._windowMoved(7, 'up', 0)} ${v._residentGen !== 3}`, stands: v._copyStands };
  };
  const OF = otherFile(ChatView.prototype), OFwant = { heard: 'true true false 0', early: 'false null 0', did: 'sentinel,map,n1', start: 'null null', probe: false, out: 'true true', stands: false };
  ok('⑦ B-1309 step A: the window is drawn from its own newest ask\'s answer, and nothing of the file before stays: its start, sentinel and map gone, what was still asked of it dropped, a page that is out already at the hub\'s word, before anything is drawn', JSON.stringify(OF) === JSON.stringify(OFwant), JSON.stringify(OF));
  for (const [name, cut, to, red] of [
    ['an older ask\'s answer taken', /\n      if \(msg\.askId != null && msg\.askId !== askId\) return;[^\n]*/, '', (R) => R.early === 'true true 3' || R.early.startsWith('true')],
    ['the old file\'s sentinel and map kept', /\n    if \(moved\) \{ this\._copyMoved = false; this\._forgetCopy\?\.\(\); \}[^\n]*/, '', (R) => R.did === 'n1' && R.start === 'null null'],   // (its start goes at any redraw of a view, from another file or not: 主开发 r16897 (2a1), test-chat-list-made-anew)
    ['the places of the old slab kept', '    this._placesVoid(); this._ofAgent = false;\n', '    this._ofAgent = false;\n', (R) => R.out === 'false false' && R.heard === OFwant.heard],
    ['its places void from the redraw alone', /\n    this\._placesVoid\(\); this\._copyRedraws[^\n]*/, '', (R) => R.heard === 'false false true 0' && R.out === OFwant.out],
  ]) {
    let V = null, err = null; const tag = `other-file-${name.split(' ').slice(-2).join('-')}`;
    try { ({ ChatView: V } = await import(mutantCopies(tag, REPO).write('src/lib/chat-view.js', anchored(cvSrc, cut, to, tag), tag))); } catch (e) { err = String((e && e.message) || e); }
    const R = V ? otherFile(V.prototype) : null;
    ok(`⑦ B-1309 RED control (${name})`, !!R && red(R), err || JSON.stringify(R));
  }
  // …the map of the old file, asked for before the hub's word and answered after the redraw, is drawn over nothing: the map's own object, and the ask's
  const { ChatMinimap } = await import(path.join(REPO, 'src/lib/chat-minimap.js')), mapSrc = read('src/lib/chat-minimap.js');
  const lateMap = async (proto, Map_ = ChatMinimap) => {
    const cls = (on = []) => { const s = new Set(on); return { add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c) }; }, asks = [], was = [globalThis.fetch, globalThis.document];
    const map = Object.assign(Object.create(Map_.prototype), { _fullExtent: { fullTurns: [{ ts: 1, line: 1 }], firstTs: 1, lastTs: 9, live: [] }, _turnMap: [{ role: 'user', ts: 1, startIdx: 0 }], _total: 60, _thumb: null, _minimap: { classList: cls(), children: [], appendChild() { } }, _tocBtn: { classList: cls() }, _messageList: { classList: cls(['chat-minimap-active']) }, syncBounds() { } });
    const v = stageView(proto), seen = () => `${!!map._fullExtent} ${map._turnMap.length} ${!map._minimap.classList.contains('hidden')}`;
    Object.assign(v, { _readOnly: true, _total: 60, _canPaginate: true, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'b-1', host: 'h-1', cwd: '/w' }), _initGapMinimap() { }, _chatMinimap: map, _seekSentinel: null, _resetGapAfterJump() { }, _elements: new Map(), _renderedMsgIds: new Set(), _messages: [], _messageList: { querySelectorAll: () => [] }, loadHistory(ms) { v._messages = ms; }, _showHistoryStatus() { }, _copyMoved: true });
    globalThis.fetch = () => new Promise((r) => asks.push(() => r({ json: async () => ({ turns: Array.from({ length: 5 }, (_, i) => ({ role: 'user', ts: 1 + i, startIdx: i })) }) }))); globalThis.document = { createElement: () => ({ style: {}, className: '', classList: cls(), remove() { } }) };
    try { v._probeTurns({}); const before = seen(); v._reloadViewSlab({ messages: [{ id: 'n1' }], totalCount: 1 }); const drawn = seen(); asks[0](); await new Promise((r) => setTimeout(r, 5)); return `${before} · ${drawn} · ${seen()}`; } finally { [globalThis.fetch, globalThis.document] = was; }
  };
  const LATE = await lateMap(ChatView.prototype), LATE_WANT = 'true 1 true · false 0 false · false 0 false';
  ok(`⑦ B-1309 step A: a window drawn from another file has no map of the old one, nor takes it when it comes late: ${LATE}`, LATE === LATE_WANT, LATE);
  const redOf = async (file, src, cut, to, tag) => { try { return await import(mutantCopies(tag, REPO).write(file, anchored(src, cut, to, tag), tag)); } catch (e) { return { error: String((e && e.message) || e) }; } };
  const TakesCV = await redOf('src/lib/chat-view.js', cvSrc, ' || copies !== (this._copyRedraws || 0)) return;', ') return;', 'copy-late-map'), KeepsCM = await redOf('src/lib/chat-minimap.js', anchored(mapSrc, '  forgetExtent() {\n', '  forgetExtent() {\n    return;\n', 'copy-map-kept'), 'startOver() { this._fullExtent = null; this.render([]); }', 'startOver() { this.render([]); }', 'copy-map-kept');   // (both roads: a list made anew forgets the map too, 主开发 r16897 (2a1))
  const TAKES = TakesCV.ChatView && await lateMap(TakesCV.ChatView.prototype), KEEPS = KeepsCM.ChatMinimap && await lateMap(ChatView.prototype, KeepsCM.ChatMinimap);
  ok(`⑦ B-1309 RED controls (the late map taken; the old map's extent kept): ${TAKES}; ${KEEPS}`, TAKES === 'true 1 true · false 0 false · false 5 true' && KEEPS === 'true 1 true · true 1 true · true 1 true', TakesCV.error || KeepsCM.error || { TAKES, KEEPS });
  // …A WINDOW ITS MACHINE's AGENT DREW, past a copy of another file (`byAgent` of its first page: session-lifecycle), says whose it is with every ask of its
  // history — a page, the map, the lines, the search — until its list is replaced: by a view's redraw or by an attach. It tells the hub no word of
  // the copies here, and a page asked by places that are void sets no total
  const { ChatSearch } = await import(path.join(REPO, 'src/lib/chat-search.js'));
  const asksOf = async (proto, Search = ChatSearch) => {
    const v = stageView(proto), urls = [], sent = [], was = globalThis.fetch, says = (u) => /(^|[?&])by=agent(&|$)/.test(u);
    Object.assign(v, { _readOnly: false, sessionId: 'sess-9', ws: { send: (f) => sent.push(f) }, _total: 60, _canPaginate: true, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'b-1', host: 'h-1', cwd: '/w' }), _initGapMinimap() { }, _chatMinimap: { render() { } }, _elements: new Map(), _renderedMsgIds: new Set(), _messageList: { querySelectorAll: () => [] }, _resetGapAfterJump() { }, loadHistory() { }, _drainResetQueue() { } });
    const bar = Object.assign(Object.create(Search.prototype), { _byAgent: () => v._ofAgent === true, _bar: { classList: { contains: () => true } } });
    const each = async () => { urls.length = 0; await v._fetchMessagePage(0, 50, { applyTotal: false }); v._probeTurns({}); await bar._pageSearch({ backend: 'claude', backendSessionId: 'b-1', cwd: '/w', host: 'h-1', q: 'word', stale: () => false }); return `${urls.length} ${[...urls, v._gapQueryBase()].map(says).join()}`; };
    globalThis.fetch = async (u) => { urls.push(String(u)); return { ok: true, json: async () => ({ messages: [], total: 7, hits: [] }) }; };
    try {
      v._ofAgent = true; const own = await each(); v._pageCopyStands(false); const told = sent.length; v._slabGoes(); const redrawn = await each();
      let fork = null; v.app = { ...v.app, forkFromMessage: (s) => { fork = s; } }; v._ofAgent = true; v._forkFromMessage('u-1', {}); const forks = [fork && fork.byAgent];
      const out = v._fetchMessagePage(0, 50); v._fullViewReset({ messages: [], totalCount: 0 }); await out; const over = v._total; const attached = await each(); v._forkFromMessage('u-1', {}); forks.push(fork.byAgent); v._pageCopyStands(false);
      const page = v._fetchMessagePage(0, 50); v._placesVoid(); await page; const kept = v._total; await v._fetchMessagePage(0, 50);
      const reset = (own1) => { v._ofAgent = own1; const [w, r] = [v._windowGen, v._residentGen]; v._fullViewReset({ messages: [], totalCount: 0 }); return `${v._windowGen !== w} ${v._residentGen !== r}`; };   // is a page that is out dropped, and a jump
      return { own, told: `${told} ${sent.length}`, redrawn, attached, over, forks: forks.map(String).join(), total: `${kept} ${v._total}`, resets: [reset(false), reset(true)].join() };
    } finally { globalThis.fetch = was; }
  };
  // …A LIVE WINDOW of a paired machine that an attach draws again: another mark than its cards were drawn under says another list — the line its
  // file's end began at, the map and what a search found count the old one. «Not loaded» that replaces no card leaves it its mark
  const liveAgain = (proto, Search = ChatSearch) => {
    const v = stageView(proto), did = [], said = [], bar = Object.assign(Object.create(Search.prototype), { _searchQuery: 'x', _updateSearchStatus() { } });
    Object.assign(v, { _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'b-1', host: 'h-1', cwd: '/w' }), _residentMark: '41', _drawnEpoch: 3, _resetGapAfterJump() { }, _elements: new Map(), _renderedMsgIds: new Set(), _messages: [{ id: 'o1' }], _messageList: { querySelectorAll: () => [] },
      loadHistory(ms) { v._messages = ms; }, _drainResetQueue() { }, _chatMinimap: { startOver: () => did.push('gone') }, _search: bar, _showHistoryStatus: () => said.push(1) });
    const drawn = (mark, id) => { Object.assign(v, { _gapMinimapActive: true, _gapBounds: { tailStartLine: 5000 } }); bar._serverSearchResults = [{ id: 'o1', line: 9, index: 3 }]; did.length = 0; v._noteResidentMark({ residentMark: mark }); v._fullViewReset({ messages: [{ id }], totalCount: 1, normEpoch: 3 }); return `${v._gapBounds ? v._gapBounds.tailStartLine : 'no'} ${v._gapMinimapActive} ${did.join() || 'kept'} ${bar._serverSearchResults.length}`; };
    const told = (how, msg) => { v._suspended = how === 'hidden'; said.length = 0; v._onHistoryLetGo(msg); return said.length; };
    return { same: drawn('41', 'o2'), other: drawn('42', 'n1'), told: [told('shown', {}), told('hidden', {}), told('shown', { epoch: 'e-7' })].join() };
  };
  const LIVE = liveAgain(ChatView.prototype), LIVEwant = { same: '5000 true kept 1', other: 'no false gone 0', told: '1,0,0' };
  ok(`⑦ B-1309 step A3: a live window drawn again from another list forgets the old one's start, map and what a search found, and under the same mark nothing; on screen it is told: ${JSON.stringify(LIVE)}`, JSON.stringify(LIVE) === JSON.stringify(LIVEwant), JSON.stringify(LIVE));
  for (const [name, file, cut, to, red] of [
    ['the old start kept', 'src/lib/chat-view.js', 'if (this._listOther) { this._listOther = false; this._forgetCopy?.(); } else if (', 'if (', (R) => R.other === LIVEwant.same && R.same === LIVEwant.same],
    ['the mark not compared', 'src/lib/chat-view.js', 'if (mark !== (this._residentMark || null) && this._messages?.length && ', 'if (this._messages?.length && ', (R) => R.same === LIVEwant.other],
    ['what was found kept', 'src/lib/chat-search.js', "_serverSearchResults: [], _searchResultIdx: -1, _landMiss: null, _pages: { going: false, notSearched: [], failed: 'drawn-anew',", "_searchResultIdx: -1, _landMiss: null, _pages: { going: false, notSearched: [], failed: 'drawn-anew',", (R) => R.other === 'no false gone 1'],
    ['said when hidden', 'src/lib/chat-view.js', 'if (!this._suspended && (!msg || msg.epoch == null) && ', 'if ((!msg || msg.epoch == null) && ', (R) => R.told === '1,1,0'],
    ['said of a history let go for room', 'src/lib/chat-view.js', 'if (!this._suspended && (!msg || msg.epoch == null) && ', 'if (!this._suspended && ', (R) => R.told === '1,0,1'],
  ]) {
    const M = await redOf(file, read(file), cut, to, `live-again-${name.replace(/\W+/g, '-')}`), R = (M.ChatView || M.ChatSearch) && liveAgain((M.ChatView || ChatView).prototype, M.ChatSearch || ChatSearch);
    ok(`⑦ B-1309 RED control (${name})`, !!R && red(R), M.error || JSON.stringify(R));
  }
  const ASKS = await asksOf(ChatView.prototype), ASKSwant = { own: '3 true,true,true,true', told: '0 1', redrawn: '3 false,false,false,false', attached: '3 false,false,false,false', over: 60, forks: 'true,undefined', total: '60 7', resets: 'true false,true true' };
  ok('⑦ B-1309 step A: a window its machine\'s agent drew names that with each of its four asks, and with a fork from one of its messages, and to nobody else, until its list is replaced; a page that is out then sets no total, and a jump that is out is dropped only where it was asked by that agent\'s list', JSON.stringify(ASKS) === JSON.stringify(ASKSwant), JSON.stringify(ASKS));
  for (const [name, cut, to, red] of [
    ['a page that does not say it', "    if (this._ofAgent) query.set('by', 'agent');", '    ', (R) => R.own === '3 false,true,true,true'], ['a map', "${this._ofAgent ? '&by=agent' : ''}", '', (R) => R.own === '3 true,false,true,true'],
    ['the lines', "    if (this._ofAgent) q.set('by', 'agent');", '    ', (R) => R.own === '3 true,true,true,false'], ['said after a redraw', 'this._placesVoid(); this._ofAgent = false;', 'this._placesVoid();', (R) => R.redrawn === ASKSwant.own],
    ['said after an attach', '    this._ofAgent = false;   // …and this slab is the hub\'s\n', '', (R) => R.attached === ASKSwant.own], ['told to the hub', 'if (!fork && !this._ofAgent) this.ws.send(', 'if (!fork) this.ws.send(', (R) => R.told === '1 2'],
    ['a page out over an attach', '    this._windowGen = (this._windowGen || 0) + 1;   // an extend still in flight drops its slab, as at a jump\n', '', (R) => R.over === 7], ['every jump dropped', '    if (this._ofAgent) this._residentGen = ', '    this._residentGen = ', (R) => R.resets === 'true true,true true'],
    ['no jump dropped', '    if (this._ofAgent) this._residentGen = ', '    if (false) this._residentGen = ', (R) => R.resets === 'true false,true false'], ['a fork that does not say it', "byAgent: this._ofAgent === true || this._linesOf === 'agent' || undefined,", '', (R) => R.forks === 'undefined,undefined'],
    ['a late total', 'if (applyTotal && gen === this._windowGen && ', 'if (applyTotal && ', (R) => R.total === '7 7'],
  ]) {
    const M = await redOf('src/lib/chat-view.js', cvSrc, cut, to, `copy-asks-${name.replace(/\W+/g, '-')}`), R = M.ChatView && await asksOf(M.ChatView.prototype);
    ok(`⑦ B-1309 RED control (${name})`, !!R && red(R), M.error || JSON.stringify(R));
  }
  { const M = await redOf('src/lib/chat-search.js', read('src/lib/chat-search.js'), "    if (typeof this._byAgent === 'function' && this._byAgent()) base.set('by', 'agent');\n", '', 'copy-asks-search'), R = M.ChatSearch && await asksOf(ChatView.prototype, M.ChatSearch);
    ok('⑦ B-1309 RED control (a search that does not say it)', !!R && R.own === '3 true,true,false,true', M.error || JSON.stringify(R)); }
  // …the poll of a history window that may grow (a harness that reviews): a reply asked before the window was drawn anew is nobody's, and under a copy that
  // stands still it asks at the quiet ask's pace, for each ask has the hub read the whole history: until the file lands
  const polls = async (proto) => {
    const v = stageView(proto), was = [globalThis.setTimeout, globalThis.document, Date.now], due = []; let answer = null, asks = 0, from = 0, now = 1e9; const got = [];
    Object.assign(v, { _readOnly: true, sessionId: 'view-1', _getSessionIds: () => ({ backend: 'codex', backendSessionId: 'b-1', host: 'h-1', cwd: '/w' }), _windowGen: 3, _windowEnd: 9, _total: 9, _pinned: false, _onCreateMessage: (m) => got.push(m.id), applyStatus() { got.push('status'); }, _applyTaskState() { got.push('tasks'); }, _fillHole() { got.push('anew'); }, _fetchMessagePage: (o) => { asks++; from = o; return new Promise((r) => { answer = r; }); } });
    globalThis.setTimeout = (fn, ms) => { due.push({ fn, ms }); return due.length; }; globalThis.document = { hidden: false }; Date.now = () => now;
    const turn = async (during = () => { }, after = 2000, off = 0) => { now += after; const n = asks, t = due.at(-1).fn(); during(); if (asks > n) answer({ messages: [{ id: 'n1' }], at: from + off, chatStatus: {}, taskState: {} }); await t; return asks > n ? `${got.splice(0).join()} ${v._windowEnd}` : 'held'; }, asked = async (after) => ((await turn(() => { }, after)) === 'held' ? 'held' : 'asked');
    try { v._startReadOnlyPolling(); const plain = await turn(), late = await turn(() => { v._placesVoid(); v._windowEnd = 4; }), far = await turn(() => { }, 2000, 3); v._copyStands = true; const quiet = [await asked(2000), await asked(56000), await asked(2000), await asked(2000)]; v._copyStands = null; quiet.push(await asked(2000), await asked(61000)); v._copyStands = false; quiet.push(await asked(2000)); return `${plain} · ${late} · ${far} · ${quiet.join()} · ${[...new Set(due.map((d) => d.ms))].join()}`; } finally { [globalThis.setTimeout, globalThis.document, Date.now] = was; }
  };
  const POLLS = await polls(ChatView.prototype), POLLSwant = 'status,tasks,n1 9 ·  4 · status,tasks,anew 4 · held,held,asked,held,held,held,asked · 2000';
  ok(`⑦ B-1309 step A: the poll of a history window drops a reply its redraw overtook, lays none that begins elsewhere than the window ends (it is drawn anew), and asks a minute apart under a copy that stands still, nothing from the word that the copy is another one to the redraw, and at once when it stands still no more: ${POLLS}`, POLLS === POLLSwant, POLLS);
  const TakesPoll = await redOf('src/lib/chat-view.js', cvSrc, 'if (this._windowGen === gen) {', 'if (true) {', 'copy-poll-late'), PacePoll = await redOf('src/lib/chat-view.js', cvSrc, 'if (this._copyStands === true && Date.now() - read < COPY_ASK_MS) {', 'if (false) {', 'copy-poll-pace');
  const [TOOK, FAST] = [TakesPoll.ChatView && await polls(TakesPoll.ChatView.prototype), PacePoll.ChatView && await polls(PacePoll.ChatView.prototype)];
  const PlacePoll = await redOf('src/lib/chat-view.js', cvSrc, 'if (msgs.length && page.at !== nextOffset) this._fillHole(', 'if (false) this._fillHole(', 'copy-poll-place'), ANYWHERE = PlacePoll.ChatView && await polls(PlacePoll.ChatView.prototype);
  ok(`⑦ RED control (a reply that begins elsewhere is laid at the window's end): ${ANYWHERE}`, /· status,tasks,n1 \d+ · held/.test(ANYWHERE), PlacePoll.error || ANYWHERE);
  const HoldPoll = await redOf('src/lib/chat-view.js', cvSrc, 'if (this._copyStands === null) { this._readOnlyPollTimer', 'if (false) { this._readOnlyPollTimer', 'copy-poll-hold'), MIXED = HoldPoll.ChatView && await polls(HoldPoll.ChatView.prototype);
  ok(`⑦ B-1309 RED control (asked between the word and the redraw): ${MIXED}`, MIXED === POLLSwant.replace('held,held,held,asked', 'held,asked,asked,asked'), HoldPoll.error || MIXED);
  ok(`⑦ B-1309 RED controls (the late reply taken; every two seconds): ${TOOK}; ${FAST}`, /· status,tasks,n1 \d+ ·/.test(TOOK) && FAST === POLLSwant.replace('held,held,asked,held,', 'asked,asked,asked,asked,'), TakesPoll.error || PacePoll.error || { TOOK, FAST });
  // …nor does it page either way between that word and the redraw: the lines and the places it would ask by are the old list's
  const paging = async (proto) => {
    const v = stageView(proto), out = []; let asks = 0;
    Object.assign(v, { _readOnly: true, _loading: false, _pinned: false, _beginHistoryLoad: () => () => { }, _dropWheelCarry() { }, _liftLoadLock() { }, _showHistoryStatus() { }, _fetchMessages: async () => { asks++; throw Object.assign(new Error('not here'), { code: 'resident-moved' }); } });
    for (const stands of [false, null, true]) { v._copyStands = stands; asks = 0; for (const way of ['_extendTop', '_extendBottom']) { Object.assign(v, { _loading: false, _windowStart: 50, _windowEnd: 100, _total: 150 }); await v[way](); }
      Object.assign(v, { _teleported: true, _gapDownLoading: false, _gapCursorDown: 9, _loadLaterGap() { asks++; } }); v._maybeSeekLater(); v._teleported = false; out.push(`${asks} ${v._autoPagingBlocked() === 'copy-moved'}`); }
    return out.join();
  };
  const PAGES = await paging(ChatView.prototype), pagesRed = [];
  for (const [cut, to, tag] of [['this._windowStart <= this._floorAt() || this._copyStands === null) return;', 'this._windowStart <= this._floorAt()) return;', 'copy-page-top'], ['this._windowEnd >= this._total || this._copyStands === null) return;', 'this._windowEnd >= this._total) return;', 'copy-page-bottom'], ["    if (this._copyStands === null) return 'copy-moved';", '    ', 'copy-page-lines']]) { const M = await redOf('src/lib/chat-view.js', cvSrc, cut, to, tag); pagesRed.push(M.ChatView ? await paging(M.ChatView.prototype) : M.error); }
  { const M = await redOf('src/lib/chat-view-seek.js', read('src/lib/chat-view-seek.js'), '    if (this._copyStands === null) return;', '    ', 'copy-page-later'); class Later extends ChatView { } if (M.installChatSeek) M.installChatSeek(Later); pagesRed.push(M.installChatSeek ? await paging(Later.prototype) : M.error); }
  ok(`⑦ B-1309 step A: between the hub's word and the redraw neither end is paged, nor the lines above by themselves, nor those below a jump: ${PAGES}; RED (each let through): ${pagesRed.join(' / ')}`, PAGES === '3 false,0 true,3 false' && pagesRed.join(' / ') === '3 false,1 true,3 false / 3 false,1 true,3 false / 3 false,0 false,3 false / 3 false,1 true,3 false', { PAGES, pagesRed });
  // …the hub names a window by the view it asks for and its machine: one whose session ended here goes on under that view's id. The page has
  // TWO handlers, each lifted out whole and run: a history window opened as one registers the first and never the second. And an answer
  // another window of the same id asked for passes through this one's handler too — its own quiet ask goes on
  const HANDLERS = [...cvSrc.matchAll(/\n( {4}| {6})this\._handler = (\(msg\) => \{[\s\S]*?\n\1\});/g)].map((m) => m[2]), PASSING = /else (\{ this\._historyLoadedNow\(msg\); if \(!this\._readOnly\) this\._copyStands = msg\.copyStands; else if [^\n}]*\})/.exec(cvSrc);
  const hears = (handler, how = ChatView.prototype._hearCopyMoved) => {
    const v = stageView(ChatView.prototype); let n = 0; v._hearCopyMoved = how;
    const on = new Function('sessionId', `return ${handler};`).call(v, 'sess-9');
    Object.assign(v, { sessionId: 'sess-9', _readOnly: true, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'b-1', host: 'h-1', cwd: '/w' }), _attachSlabHint: () => 'text', _onCopyMoved() { n++; } });
    const id = v._viewSpecNow().sessionId;
    return [[id, 'h-1'], [id, 'h-2'], ['view-other', 'h-1']].map(([sessionId, host]) => { n = 0; on({ type: 'history-copy-moved', sessionId, host }); return n; }).join();
  };
  const passes = (block) => { const v = stageView(ChatView.prototype); v._readOnly = true; v._noteCopyStands({ copyStands: true }); new Function('msg', block).call(v, { type: 'attached' }); clearTimeout(v._historyReaskTimer); return `${v._reask && v._reask.code} ${v._copyStands}`; };
  const heard = HANDLERS.map((h) => hears(h)).join(' ');
  ok('⑦ B-1309 step A: a history window and one whose session ended here, each by its own handler, hear it by the view they ask for now, of their own machine alone; another window\'s answer under the same id leaves the quiet ask going', HANDLERS.length === 2 && !!PASSING && heard === '1,0,0 1,0,0' && passes(PASSING[1]) === 'copy-stands true', JSON.stringify({ handlers: HANDLERS.length, heard, passes: PASSING && passes(PASSING[1]) }));
  const deaf = HANDLERS.map((h) => hears(anchored(h, /history-copy-moved/, 'history-copy-moved-to-nobody', 'copy-moved-deaf'))).join(' '), byOwnId = HANDLERS.map((h) => hears(h, function (msg) { if (msg.sessionId === this.sessionId) this._onCopyMoved(); })).join(' ');
  ok('⑦ B-1309 RED controls (a handler that does not know the word; heard by the id the window was opened under; the quiet ask not begun again)', deaf === '0,0,0 0,0,0' && byOwnId === '0,0,0 0,0,0' && passes('this._historyLoadedNow(msg);') === 'null true', JSON.stringify({ passes: passes('this._historyLoadedNow(msg);') }));
  // …a window drawn while its conversation ran holds what no copy does: a copy that begins to stand still, or goes on standing under its other word,
  // takes nothing from it, one that is the file's again draws it anew; a window drawn from the copy alone is drawn again for either
  const begins = (how) => {
    const one = (alone, stands, had = false) => {
      const v = stageView(ChatView.prototype); let n = 0;
      Object.assign(v, { sessionId: 'sess-9', _readOnly: true, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'b-1', host: 'h-1', cwd: '/w' }), _attachSlabHint: () => 'text', _onCopyMoved() { n++; } });
      if (alone) v._noteCopyStands({}); else v._copyStands = had;
      how.call(v, { type: 'history-copy-moved', sessionId: v._viewSpecNow().sessionId, host: 'h-1', stands }); return n;
    };
    return `${one(false, true)}${one(false, false)} ${one(false, true, true)}${one(false, false, true)} ${one(true, true)}${one(true, false)}`;
  };
  const hearLine = '    if (msg.stands === true && typeof this._copyStands === \'boolean\' && !this._ofCopyAlone) return;\n', deafHow = ChatView.prototype._hearCopyMoved.toString();
  const BEGINS = begins(ChatView.prototype._hearCopyMoved), TAKEN = begins(new Function(`return function ${anchored(deafHow, hearLine, '', 'copy-begins')};`)()), GOES_ON = begins(new Function(`return function ${anchored(deafHow, "typeof this._copyStands === 'boolean'", 'this._copyStands === false', 'copy-goes-on')};`)());
  ok('⑦ B-1309 step A: a window whose session ended keeps what it has drawn when its copy begins to stand still or goes on standing, and is drawn anew when the file lands; a history window for either', BEGINS === '01 01 11', BEGINS);
  ok(`⑦ B-1309 RED control (drawn anew at the beginning too): what ran since is gone from the page (${TAKEN}; where it goes on standing alone: ${GOES_ON})`, TAKEN === '11 11 11' && GOES_ON === '01 11 11', { TAKEN, GOES_ON });
  // …and one kept back «not shown» whose session ended meanwhile has no shown attach any more: at its show the ask it is owed goes
  const showing = (proto) => {
    const v = stageView(proto), did = []; Object.assign(v, { _historyNotShown: true, _askOwedAtShow: true, _showHistoryNow() { did.push('attach'); }, _askOwedNow() { did.push('ask'); } });
    v._showAsks(); v._readOnly = true; v._askOwedAtShow = true; v._showAsks(); return did.join();
  };
  const SHOWING = showing(ChatView.prototype); let ShowCV = null, showErr = null;
  try { ({ ChatView: ShowCV } = await import(mutantCopies('copy-show', REPO).write('src/lib/chat-view.js', anchored(cvSrc, 'if (this._historyNotShown && !this._readOnly) { this._askOwedAtShow = false;', 'if (this._historyNotShown) { this._askOwedAtShow = false;', 'copy-show'), 'copy-show'))); } catch (e) { showErr = String((e && e.message) || e); }
  ok('⑦ B-1309 step A: a window kept back «not shown» asks its attach at its show, one whose session ended meanwhile the ask it is owed', SHOWING === 'attach,ask', SHOWING);
  ok('⑦ B-1309 RED control (its show asks an attach nobody answers): it stays on the live part', !!ShowCV && showing(ShowCV.prototype) === 'attach,attach', showErr || (ShowCV && showing(ShowCV.prototype)));
  // …the hub knows the windows to tell by their socket, so each says that it is here, and what it has drawn: on a new socket (a history window by
  // its own state handler, one whose session ended by its re-attach) and as a live window's session ends. One that knows no word says
  // nothing; one that names no machine says it too: it may be drawn from another machine's copy. A live window under the line asks from then on as any history window does
  const STATE = /\n {6}this\._stateHandler = (\(up\) => [^\n]*?\});/.exec(cvSrc);
  const here = (proto) => {
    const one = (how, stands, host = 'h-1', mark = null) => {
      const v = stageView(proto), sent = []; v._residentMark = mark;
      v.ws = { send: (f) => { sent.push(f); }, request: () => () => { }, onGlobal: () => () => { }, offGlobal() { } };
      Object.assign(v, { sessionId: 'sess-9', _readOnly: how !== 'ends', _copyStands: stands, _chatInput: null, _messages: [], _messageList: { querySelectorAll: () => [] }, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'b-1', host, cwd: '/w' }), _attachSlabHint: () => 'text', _showResumeBar() { }, _clearAttachHold() { }, _refreshQueueChips() { } });
      if (how === 'opened') { const on = new Function(`return ${STATE[1]};`).call(v); on(false); const off = sent.length; on(true); if (off) return 'said to nobody'; }
      else if (how === 'ended') proto._reattach.call(v); else proto._setReadOnly.call(v);
      clearTimeout(v._historyReaskTimer);
      return `${sent.map((f) => `${f.type} ${f.here} ${f.copyStands} ${f.sessionId === v._viewSpecNow().sessionId} ${f.host}${f.residentMark ? ` of ${f.residentMark}` : ''}`).join('+')}${v._reask && v._reask.code ? ` ${v._reask.code} ${Math.round((v._reask.due - Date.now()) / 1000)}` : ''}`;
    };
    return { opened: one('opened', false), ended: one('ended', true), ends: one('ends', true), endsPlain: one('ends', false), wordless: one('ended', undefined), ours: one('ended', false, ''), marked: one('opened', false, 'h-1', '41') };
  };
  const HERE = STATE && here(ChatView.prototype), hereWant = { opened: 'history-ask true false true h-1', ended: 'history-ask true true true h-1', ends: 'history-ask true true true h-1 copy-stands 60', endsPlain: 'history-ask true false true h-1', wordless: '', ours: 'history-ask true false true undefined', marked: 'history-ask true false true h-1 of 41' };
  ok('⑦ B-1309 step A: a history window says on a new socket that it is here and what it has drawn, a live one as its session ends; one with no word says nothing', JSON.stringify(HERE) === JSON.stringify(hereWant), JSON.stringify(HERE));
  for (const [name, cut, to, red] of [
    ['a new socket says nothing', 'if (this._readOnly) { this._copyHere?.(); return; }', 'if (this._readOnly) return;', (R) => R.ended === ''],
    ['its read not named', ', residentMark: this._residentMark || undefined', '', (R) => R.marked === hereWant.opened],
    ['an end says nothing', '\n    this._copyHere?.();\n    this._refreshQueueChips', '\n    this._refreshQueueChips', (R) => R.ends === ' copy-stands 60' && R.endsPlain === ''],
    ['an end begins no ask', "    if (this._copyStands && !(this._reask?.code && readerKindOf(this._historyLastInfo) === 'not-looked')) this._copyAskLater();", '    ', (R) => R.ends === hereWant.endsPlain.replace('false', 'true')],
  ]) {
    let V = null, err = null; const tag = `copy-here-${name.split(' ').slice(-2).join('-')}-${name.length}`;
    try { ({ ChatView: V } = await import(mutantCopies(tag, REPO).write('src/lib/chat-view.js', anchored(cvSrc, cut, to, tag), tag))); } catch (e) { err = String((e && e.message) || e); }
    const R = V && STATE ? here(V.prototype) : null;
    ok(`⑦ B-1309 RED control (${name})`, !!R && red(R), err || JSON.stringify(R));
  }
  // …one made with its conversation is drawn from the page's own ask, and no «attached» ever tells it the word: it notes it, and says it to the hub
  // while it runs (a fork, which is another conversation than the one it draws, says nothing); its session ended by then, as its end would have
  const made = (stands, { over = false, fork = false } = {}) => {
    const v = stageView(ChatView.prototype), sent = []; v.ws = { send: (f) => { sent.push(f); }, request: () => () => { }, onGlobal: () => () => { }, offGlobal() { } };
    Object.assign(v, { sessionId: 'sess-9', _readOnly: over, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'b-1', host: 'h-1', cwd: '/w' }), _attachSlabHint: () => 'text' });
    v._pageCopyStands(stands, { fork }); clearTimeout(v._historyReaskTimer);
    return `${v._copyStands} ${sent.map((f) => `${f.type} ${f.sessionId === 'sess-9' ? 'itself' : 'its view'} ${f.here} ${f.copyStands}`).join('+')}${v._reask && v._reask.code ? ` ${v._reask.code}` : ''}`;
  };
  const MADE = [made(true), made(false), made(true, { fork: true }), made(true, { over: true }), made(false, { over: true })].join(' · ');
  ok('⑦ B-1309 step A: a window made with its conversation notes what the page\'s answer said of the copy, and says it on', MADE === 'true history-ask itself true true · false history-ask itself true false · true  · true history-ask its view true true copy-stands · false history-ask its view true false', MADE);
  // …and where the draw of such a window failed (refused, or no answer came) it is asked about at its own pace, a minute on, not at a lost window's
  const failed = (proto) => ['error', 'silence'].map((how) => {
    const v = stageView(proto), reqs = [], globals = [];
    v.ws = { request: (f, cb, o) => { reqs.push({ f, cb, o }); return () => { }; }, onGlobal: (h) => { globals.push(h); return () => { }; }, offGlobal() { } };
    v._readOnly = true; v._viewAttachSpec = { type: 'view-attach', sessionId: 'view-1', backend: 'claude', backendSessionId: 'b-1', claudeSessionId: 'b-1', cwd: '/w', host: 'h-1' };
    const held = () => { clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; };
    v._noteCopyStands({ copyStands: true }); held(); v._reaskEvent({ type: 'due' }); held();
    for (const h of [...globals]) h({ type: 'history-ready', sessionId: 'view-1' });
    held(); const r = reqs.at(-1); if (how === 'error') r.cb({ type: 'error', sessionId: 'view-1' }); else r.o.onTimeout();
    const said = `${r.f.type} ${v._reask.code} ${Math.round((v._reask.due - Date.now()) / 1000)}`; held(); return said;
  }).join();
  const FAILED = failed(ChatView.prototype);
  ok('⑦ B-1309 step A: a draw of it that failed is tried a minute on', FAILED === 'view-attach copy-stands 60,view-attach copy-stands 60', FAILED);
  let PaceCV = null, paceErr = null;
  try { ({ ChatView: PaceCV } = await import(mutantCopies('copy-pace', REPO).write('src/lib/chat-view.js', anchored(cvSrc, 'later = () => (code() === COPY_STANDS ? { retryIn: COPY_ASK_MS } : null);', 'later = () => null;', 'copy-pace'), 'copy-pace'))); } catch (e) { paceErr = String((e && e.message) || e); }
  const PACED = PaceCV && failed(PaceCV.prototype);
  ok(`⑦ B-1309 RED control (its failed draw at a lost window's pace): ${PACED}`, !!PACED && PACED !== FAILED && /^view-attach copy-stands \d+,view-attach copy-stands \d+$/.test(PACED), paceErr || PACED);
  // B-1309 step A3: a window drawn from a copy carries the mark of its read with every ask, a page's, the older lines', and what is new at its end
  // (said as that: the machine's agent answers it). Refused as another file's it is drawn again, once a mark: a history window as one whose copy
  // moved, a live one by its hub's let-go. A window of this machine's own keeps its own road and hands the older lines no mark
  // what the product itself does with the mark as an answer comes: the two lines of every «attached» a window hears, and the one behind a history window's redraw
  const lineOf = (from, to) => { const i = cvSrc.indexOf(from), j = cvSrc.indexOf(to, i); if (i < 0 || j < 0 || cvSrc.indexOf(from, i + 1) >= 0) throw new Error(`not found once: ${from}`); return cvSrc.slice(i, j + to.length); };
  const NOTES = lineOf('if (!this._readOnly && (!msg.historyNotLoaded || msg.normEpoch', 'this._noteResidentMark(msg);'), LETS = lineOf('if (!this._readOnly && !msg.historyNotLoaded) this._residentMovedFor = null;', ';'), REDRAWN = lineOf('if (replaced || !msg.historyNotLoaded) this._residentMovedFor = null;', ';');
  const attached = (v, msg, notes = NOTES) => { new Function('msg', `${notes}\n${LETS}`).call(v, msg); if (v._readOnly) new Function('replaced', 'msg', REDRAWN).call(v, true, msg); };
  const carries = async (proto, { readOnly = true, host = 'h-1' } = {}) => {
    const v = stageView(proto), urls = [], did = [], was = globalThis.fetch, older = `/api/session-history-gap?backendSessionId=b-1&count=5${host ? `&host=${host}` : ''}`; let refuse = false;
    Object.assign(v, { sessionId: 'sess-1', _readOnly: readOnly, _residentMark: '41', _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'b-1', cwd: '/w', host }), _onCopyMoved() { did.push('view'); }, _onHistoryLetGo() { did.push('live'); }, _reloadHistory() { did.push('own'); }, _showHistoryStatus(w, o) { if (o && o.retry) did.push('said'); } });
    globalThis.fetch = async (u) => { urls.push(new URL(u, 'http://hub').searchParams); return { ok: true, status: 200, json: async () => ({ messages: [], total: 0, ...(refuse ? { refused: 'resident-moved' } : {}) }) }; };
    try {
      await v._fetchMessagePage(0, 50); await v._fetchMessagePage(50, 200, { end: true }); await v._gapFetch(older); await v._gapFetch(older + v._gapSidQ());   // (…and as the product's own asks name their window)
      const sent = urls.map((p) => `${p.getAll('rs').join('+') || null}${p.get('end') ? '+end' : ''}${p.has('offset') && p.has('host') && p.get('webuiId') !== 'sess-1' ? ' unnamed' : ''}`).join(); refuse = true;
      const page = await v._fetchMessagePage(0, 50).then(() => 'taken', () => 'refused'), lines = await v._gapFetch(older); v._residentMark = '42'; await v._gapFetch(older);
      const drawnAgain = did.splice(0).join(); attached(v, { residentMark: '42', historyNotLoaded: null }); await v._gapFetch(older); await v._gapFetch(older);   // its draw came in under the very same mark, and that is refused again
      return `${sent} · ${page} ${lines.code} · ${drawnAgain} · ${did.join()}`;
    } finally { globalThis.fetch = was; }
  };
  const ofAll = async (proto) => [await carries(proto), await carries(proto, { readOnly: false }), await carries(proto, { host: '' })], refusedAs = (how) => `41,41+end,41,41 · refused resident-moved · ${how},${how} · said,said`;
  const MARKED = await ofAll(ChatView.prototype);
  ok('⑦ B-1309 step A3: every ask of a window of a paired machine\'s copy carries its mark; refused, the window is drawn again once a mark, a live one by its let-go, and where the mark it is drawn under is refused once more that is said; one of this machine\'s own as before. Its pages and its map name the conversation the window is of', cvSrc.includes("&webuiId=${encodeURIComponent(this.sessionId || '')}` : ''}&turnmap=1") && MARKED[0] === refusedAs('view') && MARKED[1] === refusedAs('live') && MARKED[2] === '41,41+end,null,41 · refused undefined · own · ' && /_fetchMessagePage\(nextOffset, 200, \{ withStatus: true, quietRefusal: true, end: true \}\)/.test(cvSrc), JSON.stringify(MARKED));
  for (const [name, cut, to, red] of [
    ['the older lines asked with no mark', '      if (askedWith && !/[?&]rs=/.test(url)) url = `${url}&rs=${encodeURIComponent(askedWith)}`;\n', '', (R) => R[0].startsWith('41,41+end,null,41 ')],
    ['the mark twice in one ask', 'if (askedWith && !/[?&]rs=/.test(url)) url', 'if (askedWith) url', (R) => R[0].startsWith('41,41+end,41,41+41 ')],
    ['a page that names no conversation', "if (this.sessionId) query.set('webuiId', this.sessionId);", '', (R) => R[0].startsWith('41 unnamed,41+end unnamed,41,41 ') && R[2] === MARKED[2]],
    ['refused as a window of this machine', 'const paired = !!this._getSessionIds?.()?.host;', 'const paired = false;', (R) => R[0].endsWith(' · own,said · said,said') && R[1].endsWith(' ·  · ')],
    ['drawn again at every refusal', 'if (this._residentMovedFor === this._residentMark || this._copyStands === null) return;', 'if (this._copyStands === null) return;', (R) => R[0].endsWith(' · view,said,view · said,said')],
    ['the second refusal of one mark not said', 'if (soon || this._residentRefused === this._residentMark) {', 'if (false) {', (R) => R[0].endsWith(' · view,view · view')],
    ['a second file within the minute not drawn', 'const soon = !paired && ', 'const soon = ', (R) => R[0].endsWith(' · view,said · said,said')],
  ]) {
    let V = null, err = null; const tag = `copy-mark-${name.split(' ').slice(-2).join('-')}`;
    try { ({ ChatView: V } = await import(mutantCopies(tag, REPO).write('src/lib/chat-view.js', anchored(cvSrc, cut, to, tag), tag))); } catch (e) { err = String((e && e.message) || e); }
    const R = V ? await ofAll(V.prototype) : null;
    ok(`⑦ B-1309 RED control (${name})`, !!R && red(R), err || JSON.stringify(R));
  }
  // THE MARK GOES WITH THE CARDS: a live window's answer brings both; «not loaded» under the epoch it is drawn in brings none, and they keep theirs; what a history
  // window hears as «attached» may be an answer that kept its cards, or another window's of the same id: it takes a mark where it replaces them, and nowhere else
  const goesWith = (notes) => [[false, { residentMark: '43', normEpoch: 1 }], [false, { historyNotLoaded: 'not_shown', normEpoch: 1 }], [false, { historyNotLoaded: 'not_shown', normEpoch: 2 }], [true, { residentMark: '43', normEpoch: 1 }]]
    .map(([readOnly, msg]) => { const v = stageView(ChatView.prototype); Object.assign(v, { _readOnly: readOnly, _residentMark: '41', _normEpoch: 1 }); attached(v, { historyNotLoaded: null, ...msg }, notes); return String(v._residentMark); }).join();
  const CARDS = goesWith(NOTES), anyones = goesWith(anchored(NOTES, 'if (!this._readOnly && (!msg.historyNotLoaded || msg.normEpoch !== this._normEpoch))', 'if (this._readOnly || !msg.historyNotLoaded || msg.normEpoch !== this._normEpoch)', 'copy-mark-anyones')), always = goesWith(anchored(NOTES, 'if (!this._readOnly && (!msg.historyNotLoaded || msg.normEpoch !== this._normEpoch))', 'if (!this._readOnly)', 'copy-mark-always'));
  ok('⑦ B-1309 step A3: a window\'s mark goes with its cards: a live one takes its answer\'s, keeps its own where that is «not loaded» under the same epoch, and has none under another; a history window takes none of an answer that replaced nothing', CARDS === '43,41,null,41', CARDS);
  ok('⑦ B-1309 RED control (a mark from every answer a history window hears; the mark let go with no card replaced)', anyones === '43,41,null,43' && always === '43,null,null,41', JSON.stringify({ anyones, always }));
  // r8031 THE PRESS «Try now» (the not-loaded line's one press): drawn only for a DISPLAYED window (a stand-in document — one button in
  // the line; none while hidden); a press asks AT ONCE through the re-ask decision (here the storage's cause: the cheap ask), the line says
  // it is loading, a second press asks nothing new; the failure comes back as the line in its cause's words with the next time, the press
  // drawn again, and it asks again. RED: a copy whose press keeps no «out» mark (the second press asks again)
  const pressLeg = (proto) => {
    const fakeDoc = { createElement: (tag) => ({ tag, type: '', className: '', textContent: '', addEventListener() { } }) };
    const withDoc = (f) => { const had = 'document' in globalThis, d = globalThis.document; globalThis.document = fakeDoc; try { return f(); } finally { if (had) globalThis.document = d; else delete globalThis.document; } };   // a stand-in document only while the line is drawn
    {
      const v = stageView(proto), reqs = [], drawn = [];
      const inner = { set textContent(x) { v._lines.push(x); drawn.length = 0; }, append: (...xs) => { for (const x of xs) if (x && typeof x === 'object') drawn.push(x.className); } };
      v._renderers = { appendSystem: (w) => { v._lines.push(w); drawn.length = 0; return { isConnected: true, querySelector: () => inner, remove() { } }; } };
      v.ws = { request: (f, cb) => { reqs.push({ f, cb }); return () => { }; } };
      const held = () => { clearTimeout(v._historyReaskTimer); v._historyReaskTimer = null; };
      withDoc(() => v._sayHistoryNotLoaded('storage_unread', { info: { storageHung: true, retryAt: Date.now() + 60000 } })); held();
      const first = { presses: drawn.length, cls: drawn[0] || null };
      const p1 = v._historyTryNow(); held();
      const asking = { asked: p1, reqs: reqs.length, line: v._lines[v._lines.length - 1], presses: drawn.length };
      const p2 = v._historyTryNow(); held();
      const second = { asked: p2, reqs: reqs.length };
      if (reqs[0] && typeof reqs[0].cb === 'function') withDoc(() => reqs[0].cb({ type: 'error', sessionId: v.sessionId })); held();
      const failed = { line: v._lines[v._lines.length - 1], presses: drawn.length };
      const p3 = v._historyTryNow(); held();
      const again = { asked: p3, reqs: reqs.length };
      v.setHidden('minimized', true);
      withDoc(() => v._sayHistoryNotLoaded('storage_unread', { info: { storageHung: true, retryAt: Date.now() + 60000 } })); held();
      const hidden = { presses: drawn.length, asked: v._historyTryNow(), reqs: reqs.length };
      return { first, asking, second, failed, again, hidden };
    }
  };
  const PR = pressLeg(ChatView.prototype);
  ok('⑦ r8031 THE PRESS «Try now»: a displayed window\'s waiting line draws ONE press; a press asks AT ONCE (one cheap ask), the line says it is loading, a second press asks nothing new; the failure comes back as the line in its cause\'s words with the next time and the press, which asks again; a hidden window draws none and asks nothing',
    PR.first.presses === 1 && PR.first.cls === 'chat-history-trynow' && PR.asking.asked && PR.asking.reqs === 1 && PR.asking.line === 'Loading its saved history…' && PR.asking.presses === 0
    && !PR.second.asked && PR.second.reqs === 1 && /Trying again at/.test(PR.failed.line || '') && PR.failed.presses === 1 && PR.again.asked && PR.again.reqs === 2
    && PR.hidden.presses === 0 && !PR.hidden.asked && PR.hidden.reqs === 2, JSON.stringify(PR));
  let TCV = null, tryErr = null;
  try { ({ ChatView: TCV } = await import(mutantCopies('trynow-out', REPO).write('src/lib/chat-view.js', anchored(cvSrc, '    if (this._historyTryOut || this._suspended || this._disposed || !this._reask || !this._reask.code) return false;\n', '    if (this._suspended || this._disposed || !this._reask || !this._reask.code) return false;   /* r8031 RED: no «out» mark */\n', 'trynow-out'), 'trynow-out'))); } catch (e) { tryErr = String((e && e.message) || e); }
  if (!TCV) ok('⑦ r8031 RED control (the press): the copy could not be built — the control is not the control it says', false, tryErr);
  else { const R = pressLeg(TCV.prototype); ok(`⑦ r8031 RED control (a press with no «out» mark): the second press asked again (${R.second.reqs} asks)`, R.second.reqs === 2, JSON.stringify(R.second)); }
  // r7927 (4), M3: a RING slab (`historyNotLoaded: 'not_shown'`) asks no turn map and starts no gap probe — a whole-file index and turn
  // scan, or a whole pull of a remote conversation, for a window nobody sees; the full slab of the show's answer asks each ONCE.
  // RED: a copy without the ring-slab check probes the hidden window
  const probes = (proto, meta) => {
    const got = { fetches: [], gaps: 0, renders: 0 };
    const v = { _total: 60, _canPaginate: true, _chatMinimap: { render() { got.renders++; } }, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'cl-m3', cwd: '/w', host: '' }), _initGapMinimap() { got.gaps++; } };
    const f0 = globalThis.fetch;
    globalThis.fetch = (u) => { got.fetches.push(String(u).split('?')[0]); return Promise.resolve({ json: () => Promise.resolve({}) }); };
    try { proto._probeTurns.call(v, meta); } finally { globalThis.fetch = f0; }
    return got;
  };
  const M3h = probes(ChatView.prototype, { historyNotLoaded: 'not_shown' }), M3s = probes(ChatView.prototype, { chatStatus: {} });
  ok('⑦ STAGE B (r7927 (4), M3): a hidden window\'s RING slab asks no turn map and starts no gap probe; the full slab of its show asks each once', M3h.fetches.length === 0 && M3h.gaps === 0 && M3s.fetches.length === 1 && M3s.fetches[0] === '/api/session-messages' && M3s.gaps === 1, JSON.stringify({ hidden: M3h, shown: M3s }));
  let PCV = null, probeErr = null;
  try { ({ ChatView: PCV } = await import(mutantCopies('stage-b-probe', REPO).write('src/lib/chat-view.js', anchored(cvSrc, "    const ringSlab = !!meta?.historyNotLoaded && meta.historyNotLoadedInfo?.readerCause !== 'not-looked';\n", "    const ringSlab = false;   /* STAGE B RED: the ring slab probed */\n", 'stage-b-probe'), 'stage-b-probe'))); } catch (e) { probeErr = String(e && e.message || e); }
  if (!PCV) ok('⑦ STAGE B RED control (M3): the copy could not be built — the control is not the control it says', false, probeErr);
  else { const R = probes(PCV.prototype, { historyNotLoaded: 'not_shown' }); ok(`⑦ STAGE B RED control (M3, a copy without the ring-slab check): the hidden window asks the turn map and the gap probe (${R.fetches.length} fetch, ${R.gaps} probe)`, R.fetches.length === 1 && R.gaps === 1, JSON.stringify(R)); }
}

// ── 8. C2 OF STAGE C (memo 2's «budget» unit 2): THE PAGE SAYS WHEN A WINDOW STARTS OR STOPS BEING SHOWN ──
// To a hub whose answer said `shownWord` (an older hub hears nothing): the attach's own word first, then one `view-shown` frame per
// change (every hider of the reason set), a closed window «not shown» once. RED: a copy whose suspend says nothing.
console.log('— C2: the page\'s view-shown word');
{
  const cvSrc = read('src/lib/chat-view.js'), slSrc = read('src/lib/session-lifecycle.js');
  const shownView = (proto, { word = true, said = true } = {}) => {
    const v = mkView({ proto }), sent = [];
    Object.assign(v, { sessionId: 'sess-c2', _readOnly: false, ws: { send: (m) => sent.push(m) }, _saidShown: said, _sent: sent });
    v._noteShownWord({ type: 'attached', ...(word ? { shownWord: true } : {}) });
    return v;
  };
  const words = (v) => v._sent.filter((m) => m.type === 'view-shown').map((m) => m.shown);
  const A = shownView(ChatView.prototype);
  const atAnswer = words(A).length;
  A.setHidden('minimized', true); A.setHidden('tab', true); A.setHidden('minimized', false); A.setHidden('tab', false); A._clearResumeRetail();
  const afterCycle = words(A);
  A._sayShown(false); A._disposedSaid = true; A._sayShown(true);
  ok('⑧ C2: a view says its present state ONCE at the answer (r8512 MUST 2: whatever it said before); hidden by two hiders in turn and shown again it says ONE «not shown» and ONE «shown» (the reason set\'s edges, not each hider)',
    atAnswer === 1 && afterCycle.join() === 'true,false,true', JSON.stringify(afterCycle));
  ok('⑧ C2: a closed window says «not shown» once and nothing after it', words(A).join() === 'true,false,true,false', JSON.stringify(words(A)));
  // row B-5418: the talk stands in the place of the chat's own list (src/lib/chat-said.js): the list is put away, the window is before the person
  const says = (proto) => { const v = shownView(proto), n = words(v).length; v.setHidden('said', true); const inTalk = words(v).slice(n).join(), rests = v._suspended === true; v.setHidden('minimized', true); v.setHidden('minimized', false); v.setHidden('tab', true); v.setHidden('said', false); v.setHidden('tab', false); v._clearResumeRetail(); return `${rests} ${inTalk}|${words(v).slice(n).join()}`; };
  ok('⑧ a chat whose list gives way to the talk rests, and its window is shown all the same; hidden by anything else it is hidden', says(ChatView.prototype) === 'true |false,true,false,true', says(ChatView.prototype));
  const { ChatView: RCS } = await import(mutantCopies('talk-shown', REPO).write('src/lib/chat-view.js', anchored(cvSrc, "set.size > 0 && !(set.size === 1 && set.has('said'));", 'set.size > 0;', 'the talk counts as hidden'), 'talk-shown', { esm: true }));
  ok('⑧ RED control (the talk counts as hidden): the hub would let go of a chat that the person reads', says(RCS.prototype) !== says(ChatView.prototype), says(RCS.prototype));
  const O = shownView(ChatView.prototype, { word: false }); O.setHidden('minimized', true); O.setHidden('minimized', false); O._clearResumeRetail();
  ok('⑧ C2: to an OLDER hub (no shownWord in its answer) the page says nothing', words(O).length === 0, JSON.stringify(words(O)));
  const Hn = mkView(); const sentH = []; Object.assign(Hn, { sessionId: 'sess-c2h', _readOnly: false, ws: { send: (m) => sentH.push(m) }, _saidShown: true });
  Hn.setHidden('minimized', true);   // hidden while its attach flew: the hub still holds «shown» from the attach's word
  Hn._noteShownWord({ type: 'attached', shownWord: true });
  ok('⑧ C2: a window hidden while its attach flew says «not shown» at the answer (the hub held the attach\'s word)', sentH.filter((m) => m.type === 'view-shown').map((m) => m.shown).join() === 'false', JSON.stringify(sentH));
  // r8512 MUST 2: THE PAGE RESTATES ITS PRESENT STATE AT EVERY ANSWER — a window that said «shown» while its attach still flew (the hub
  // then wrote the attach's OLDER word, «hidden», over it) says «shown» again at the answer: one frame. RED: the release's rule (only a
  // change is said — the hub would hold a window in view as hidden, and the next unit would free it)
  const restate = (proto) => { const v = mkView({ proto }), sent = []; Object.assign(v, { sessionId: 'sess-c2r', _readOnly: false, ws: { send: (m) => sent.push(m) }, _hubShownWord: true, _saidShown: true }); v._noteShownWord({ type: 'attached', shownWord: true }); return sent.filter((m) => m.type === 'view-shown').map((m) => m.shown); };
  const RS = restate(ChatView.prototype);
  ok('⑧ C2 (r8512 MUST 2): a window that said «shown» while its attach flew says «shown» AGAIN at the answer — one frame (the hub had written the attach\'s older word over it)', RS.join() === 'true', JSON.stringify(RS));
  let RCV3 = null, err3 = null;
  try { ({ ChatView: RCV3 } = await import(mutantCopies('c2-restate', REPO).write('src/lib/chat-view.js', anchored(cvSrc, 'if (this._hubShownWord) this._sayShown(!this._offShow, { atAnswer: true });', 'if (this._hubShownWord) this._sayShown(!this._offShow);   /* C2 RED: only a change is said */', 'c2-restate'), 'c2-restate'))); } catch (e) { err3 = String((e && e.message) || e); }
  if (!RCV3) ok('⑧ C2 RED control (the restatement): the copy could not be built — the control is not the control it says', false, err3);
  else { const R3 = restate(RCV3.prototype); ok(`⑧ C2 RED control (only a change said): the window in view says nothing at the answer (${R3.length} frames) — the hub keeps «hidden»`, R3.length === 0, JSON.stringify(R3)); }
  // r8512 (b): THE HUB's WORD IS FORGOTTEN AT EVERY (RE)ATTACH — before its answer the page sends no view-shown (a hub rolled back to an
  // older build must never be sent a frame it does not know); an older hub's answer (no shownWord) leaves it silent. RED: a copy that
  // keeps the word across the re-attach — the hide goes to the older hub
  const forget = (proto) => {
    const sent = [], handlers = [];
    const v = mkView({ proto });
    Object.assign(v, { sessionId: 'sess-c2f', ws: { send(m) { sent.push(m); }, onGlobal(h) { handlers.push(h); }, offGlobal() { }, attachesInFlight: () => 0 }, app: {}, _readOnly: false, _disconnected: false, _normEpoch: 'e1', _seqEpoch: 'e1', _serverOpSeq: 60, _lastSeq: 60,
      _chatInput: { setDisconnected() { } }, _hideTyping() { }, _renderers: { appendSystem() { return { isConnected: false }; } }, _messages: [], _trace() { }, _noteRecordKind() { }, _onServerStreamLabel() { }, applyStatus() { }, _applyLiveMeta() { }, _hubShownWord: true, _saidShown: true });
    v._reattach(true); v._reattachGen++;
    const view = () => sent.filter((m) => m.type === 'view-shown').length;
    const n0 = view(); v.setHidden('minimized', true); const inFlight = view() - n0;
    v._noteShownWord({ type: 'attached' });   // an older hub's answer: no shownWord
    return { word: v._hubShownWord, inFlight, afterOld: view() - n0 };
  };
  const FG = forget(ChatView.prototype);
  ok('⑧ C2 (r8512 (b)): the hub\'s word is FORGOTTEN at a re-attach — a hide before the answer sends nothing; an older hub\'s answer (no shownWord) leaves the page silent', FG.word === false && FG.inFlight === 0 && FG.afterOld === 0, JSON.stringify(FG));
  let RCV4 = null, err4 = null;
  try { ({ ChatView: RCV4 } = await import(mutantCopies('c2-forget', REPO).write('src/lib/chat-view.js', anchored(cvSrc, '    this._saidShown = !this._offShow; this._hubShownWord = false;', '    this._saidShown = !this._offShow;   /* C2 RED: the hub\'s word kept across the re-attach */', 'c2-forget'), 'c2-forget'))); } catch (e) { err4 = String((e && e.message) || e); }
  if (!RCV4) ok('⑧ C2 RED control (the forget): the copy could not be built — the control is not the control it says', false, err4);
  else { const R4 = forget(RCV4.prototype); ok(`⑧ C2 RED control (the word kept across a re-attach): the hide before the answer went to a hub that may not know it (${R4.inFlight} frame)`, R4.inFlight === 1, JSON.stringify(R4)); }
  const RO = mkView(), sentRO = []; Object.assign(RO, { sessionId: 'sess-c2', _readOnly: true, ws: { send: (m) => sentRO.push(m) }, _saidShown: true, _sent: sentRO }); RO._noteShownWord({ type: 'attached', shownWord: true }); RO.setHidden('minimized', true);   // view-only from its birth (r8512: the answer's restatement is a live window's)
  ok('⑧ C2: a view-only window says nothing (no live conversation to weigh)', words(RO).length === 0);
  ok('⑧ C2 (wiring): the restore\'s first attach and a re-attach carry the attach\'s own word into _saidShown; a created window counts as shown; dispose says «not shown»',
    slSrc.includes("chatView._saidShown = shown !== false;   // C2: the first attach's own word\n          this.sessions.set(winInfo.id, chatView); this.wm.syncHiddenViews?.(); chatView._noteShownWord?.(msg);") && slSrc.includes('chatView._saidShown = true;   // C2')
    && cvSrc.includes('    this._saidShown = !this._offShow; this._hubShownWord = false;   // C2: this attach\'s own word is the hub\'s first value') && cvSrc.includes("try { this._sayShown(false); } catch { } this._disposedSaid = true;")
    && cvSrc.includes('        this._noteShownWord(msg);   // C2: does this hub read view-shown (and the page\'s state now)'));
  let RCV2 = null, err2 = null;
  try { ({ ChatView: RCV2 } = await import(mutantCopies('c2-say', REPO).write('src/lib/chat-view.js', anchored(cvSrc, '    this._sayShown(!this._offShow);   // C2 (stage C): a hub that reads it learns the window stopped / started being shown\n', '', 'c2-no-say'), 'c2-no-say', { esm: true }))); } catch (e) { err2 = String(e && e.message || e); }
  if (!RCV2) ok('⑧ C2 RED control: the copy could not be built — the control is not the control it says', false, err2);
  else { const R2 = shownView(RCV2.prototype); R2.setHidden('minimized', true); ok(`⑧ C2 RED control (a suspend that says nothing): the hub would hold a hidden window as shown (${words(R2).filter((w) => w === false).length} «not shown» said)`, !words(R2).includes(false)); }
}

// ── ⑨ an unseen chat's clock rests ──
console.log('— ⑨ what is left of a wait: said each second where it is seen, and at once as it is shown');
{
  /** a chat with one waiting card (or none), its second struck three times: hidden, shown, and once more in the same second */
  const ticks = (proto, { waits = true } = {}) => { const real = Date.now, at = real(); Date.now = () => at; try { return struck(proto, waits); } finally { Date.now = real; } };   // (one moment for all of it: the seconds left are rounded, and two looks a millisecond apart may say two of them)
  const struck = (proto, waits) => {
    let asked = 0, written = 0; const el = { dataset: { sleepUntil: String(Date.now() + 90_500) }, _t: 'as it was drawn', get textContent() { return this._t; }, set textContent(x) { written++; this._t = x; } };
    const box = { querySelector: () => { asked++; return waits ? el : null; }, querySelectorAll: (sel) => { asked++; return waits && sel.includes('data-sleep-until') ? [el] : []; } }, v = mkView({ proto }); v._container = box; v.setHidden('desktop', true);
    v._sayTicking(); const hidden = [asked, written]; v.setHidden('desktop', false); const shown = [asked, written, el._t !== 'as it was drawn']; v._sayTicking(); return { hidden, shown, again: written - shown[1] };
  };
  const t = ticks(ChatView.prototype), none = ticks(ChatView.prototype, { waits: false });
  ok('⑨ hidden: nothing is looked for and nothing written; shown: its words are said at once; the same words are not written twice', JSON.stringify(t) === JSON.stringify({ hidden: [0, 0], shown: [5, 1, true], again: 0 }), JSON.stringify(t));
  ok('⑨ a shown chat that waits for nothing is looked through once', none.shown[0] === 1 && none.shown[1] === 0, JSON.stringify(none));
  // the talk stands in the place of its list (src/lib/chat-said.js): the list rests, and the strip above the box is before the person all the same
  const behind = (proto) => { const real = Date.now; let at = real(), words = ''; Date.now = () => at; try { const el = { dataset: { sleepUntil: String(at + 90_500) }, get textContent() { return words; }, set textContent(x) { words = x; } }, v = mkView({ proto }); v._container = { querySelector: () => el, querySelectorAll: (sel) => (sel.includes('data-sleep-until') ? [el] : []) }; v.setHidden('said', true); v._sayTicking(); const first = words; at += 30_000; v._sayTicking(); const later = words; v.setHidden('desktop', true); at += 30_000; v._sayTicking(); const unseen = words; v.setHidden('desktop', false); return [!!first, later !== first, unseen === later, words !== unseen]; } finally { Date.now = real; } };
  const talk = behind(ChatView.prototype); ok('⑨ behind the talk the clock goes on; on another desktop it rests, and is said at once as the window is shown again', JSON.stringify(talk) === '[true,true,true,true]', JSON.stringify(talk));
  const M = mutantCopies('unseen-clock', REPO), src = read('src/lib/chat-view.js'), { ChatView: Never } = await import(M.write('src/lib/chat-view.js', anchored(src, "if (this._offShow || !this._container?.querySelector?.('[data-sub-since]", "if (!this._container?.querySelector?.('[data-sub-since]", 'it goes on unseen'), 'goes-on', { esm: true })), { ChatView: Late } = await import(M.write('src/lib/chat-view.js', anchored(src, '      this._sayTicking?.();   // …and what is left of a wait\n', '', 'not said at the show'), 'late', { esm: true }));
  const red = [ticks(Never.prototype), ticks(Late.prototype)]; ok('⑨ RED: a clock that goes on unseen; and one that leaves the old words standing as the chat is shown', red[0].hidden[0] === 5 && red[1].shown[2] === false, JSON.stringify(red));
  const { ChatView: Rests } = await import(M.write('src/lib/chat-view.js', anchored(src, "if (this._offShow || !this._container?.querySelector?.('[data-sub-since]", "if (this._suspended || !this._container?.querySelector?.('[data-sub-since]", 'it rests with the list'), 'rests', { esm: true })), still = behind(Rests.prototype); ok('⑨ RED: a clock that rests with the list behind the talk stands still before the person', still[1] === false, JSON.stringify(still));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
