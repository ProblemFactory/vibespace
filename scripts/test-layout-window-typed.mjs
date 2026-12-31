#!/usr/bin/env node
// test-layout-window-typed — WHAT COMES FROM ELSEWHERE LIES BEHIND THE WINDOW A PERSON IS TYPING IN (主开发 r19159, r19284, r19315, r19332, lane bl-storage; src/lib/layout.js _typed / _typedStays, src/lib/late-focus.js).
// On a wide page a window that another device opens takes the front, and one that somebody raises there is raised here: right where nobody types, but not over the very box. Every scene over the REAL window manager
// of this page (focusWindow, restoreTabChain, switchTab, _detachFromChain, toggleMaximize, minimize, restore, setWindowHidden as they are), the real layout manager and desktop manager, and the real hub's handler
// between the two pages (scripts/lib/two-pages.mjs). No browser: an element knows whether it is drawn (a pane out of show, a minimized frame), and a caret in one that is moved or not drawn is lost.
//   ① one that arrives, at once, by a slow opener, two of them in one turn; one that is raised there. RED: the release's lines
//   ② a window that stood higher before (nobody typed as it came) is maximized, moved or restored there over the box. RED: what lay above before let through
//   ③ a tab group forms around it there, as its host and as its guest; a tab is torn off it. RED: the pane left out of show; an equal height let through; the other half of a side-by-side group asked to go along;
//     and a chat that sits in its team's window (row B-5418) is still the one on show there behind any record. RED: the window around it named as the one typed in
//   ④ told to nobody: this page's next save lays the other window behind nothing there, nor in the record that a reload reads, and leaves the typed one as high as the other person has just raised it. RED: the front
//     given back with a raise, the height as it is shown, the height from before the record. The person's own act on that window is saved as ever; a desktop that is left ends the loan. RED: a window kept at it
//   ⑤ where nobody types it takes the front as ever; an embedded page counts only while the browser window has the keys; a throw in it leaves the page out of the apply
//   ⑥ the person's own hand: a window that was brought to the front here behind the last key (an Enter opened it, another tab was asked for), or beside an embedded page that keeps the caret, stays in front;
//     the next key in the box counts again. RED: which window is in front is not asked
// Real keys on real pages: test-draft-focus-chrome ⑥. Run: node scripts/test-layout-window-typed.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO, J, tick, acts, read, D, E, load, part, pair, saves, applied } from './lib/two-pages.mjs';
const { ok, report } = checker(), lib = (rel) => import(pathToFileURL(path.join(REPO, 'src/lib', rel)).href), MC = mutantCopies('window-typed', REPO), doc = globalThis.document;
const { WindowManager } = await lib('window.js'), { installTabGroupMixin } = await lib('tab-group.js'), LF = await lib('late-focus.js');

// ── a page with its real manager ──
const drawn = (e) => { for (let n = e; n; n = n.parent) if ((n.cls && n.cls.has('tab-hidden')) || (n.style && n.style.display === 'none')) return false; return true; }, lose = (e) => { if (doc.activeElement && e.contains(doc.activeElement)) doc.activeElement = doc.body; };
/** an element that keeps its classes, and out of which a caret goes when it is moved (as a browser does it) */
const dress = (e) => { e.cls = new Set(); e.classList = { add: (...n) => { for (const x of n) e.cls.add(x); }, remove: (...n) => { for (const x of n) e.cls.delete(x); }, toggle: (n, on = !e.cls.has(n)) => { if (on) e.cls.add(n); else e.cls.delete(n); return on; }, contains: (n) => e.cls.has(n) };
  e.removeChild = (c) => { lose(c); e.children = e.children.filter((x) => x !== c); c.parent = null; return c; }; e.appendChild = (c) => { if (c.parent && c.parent.removeChild) c.parent.removeChild(c); e.append(c); return c; }; return e; };
const window_ = (w) => { for (const k of ['element', 'content', 'titleBar', 'titleSpan']) dress(w[k]); w.element.append(w.titleBar, w.content); return w; };
const real = (P, WM) => { const wm = P.app.wm, open = P.open; for (const k of ['focusWindow', 'setWindowHidden', 'toggleMaximize', 'minimize', 'restore', 'syncHiddenViews']) delete wm[k]; Object.setPrototypeOf(wm, WM.prototype); installTabGroupMixin(wm);
  Object.assign(wm, { workspace: { offsetWidth: 1600, offsetHeight: 1000 }, _settings: { get: () => undefined }, _hideMq: { matches: false }, windowCounter: 0, _app: P.app, _followPartner: () => { wm.follows = (wm.follows || 0) + 1; return null; }, _workspaceBox: () => ({ left: 0, top: 0, width: 1600, height: 1000 }) }); for (const k of ['_mobileYieldSidebar', '_renderTabBar', '_applyChainLayout', '_clearSplitDom', '_notifyChainChange', '_placeInboxBadge', 'setAuthBadge', '_markStrip', '_labelSplitBtn', '_resizePanes', '_fitChipsSoon', '_placeSays', '_syncChainBounds', '_placeWindow', '_applyTitleMeta']) wm[k] = () => { };
  for (const w of P.wins.values()) window_(w); P.open = (...a) => window_(open(...a)); const cw = wm.createWindow; wm.createWindow = (o) => { const stood = P.wins.get(o.syncId), w = cw(o); return w === stood ? w : window_(w); }; };
const zOf = (w) => Number(w.element.style.zIndex) || 0, top = (P, w) => (w._tabChain && P.wins.get(w._tabChain.tabs[0])) || w;

/** x-1 (100) stands in front on both pages and the person types in it on A; x-2 lies at 90. `sets(A, B)`: how it stood before; `does(B)`: what the other person does, saved at once. `ms`: a slow opener here (`two`: two of
 *  them end in one turn). `typed`: how long ago the last key fell in x-1 (null: none; 'elsewhere': in x-2). `embedded`: the caret stands in an
 *  embedded page; `hand`: what the person does here behind the last key. → what stands on A then: which windows lie over the box, the front, whether its pane is on show, the caret */
const types = async (does, { LM, WM = WindowManager, sets = null, ms = 0, two = false, typed = 0, embedded = false, hand = null } = {}) => {
  const W = pair(LM), { A, B, H } = W, wm = A.app.wm, x1 = A.wins.get('x-1'), clock = performance.now.bind(performance); real(A, WM); B.app.wm.focusWindow = (id) => { B.app.wm.activeWindowId = id; B.wins.get(id).element.style.zIndex = B.app.wm.zIndex++; };
  const box = dress(doc.createElement(embedded ? 'iframe' : 'textarea')), has = doc.hasFocus; if (embedded) doc.hasFocus = () => true; x1.content.append(box); box.getClientRects = () => (drawn(box) ? [1] : []); box.focus = () => { if (drawn(box)) doc.activeElement = box; };
  for (const P of [A, B]) { P.wins.get('x-1').element.style.zIndex = 100; P.wins.get('x-2').element.style.zIndex = 90; P.app.wm.zIndex = 101; P.app.wm.activeWindowId = 'x-1'; }
  const make = (id) => { const w = A.open(id); w._desktopId = A.dm.activeDesktopId; w.element.style.zIndex = wm.zIndex++; A.lm.onWindowCreated(w); wm.focusWindow(id); }; A.opener(two ? null : ms); if (two) { const out = A.app.replayOpenSpec; A.app.replayOpenSpec = (...a) => { const p = out(...a); if (A.out.length === 2) setTimeout(A.answer, ms); return p; }; }
  if (sets) sets(A, B); doc.activeElement = box; if (typed !== null) acts(typed === 'elsewhere' ? A.wins.get('x-2').content : box); if (typed > 0) performance.now = () => clock() + typed; if (hand) hand(A, wm, make, box);
  const came = applied(A); does(B); B.saveNow(); await untilFact(came, 'the other page\'s record'); await tick(ms + 40); performance.now = clock;
  const look = () => { const host = top(A, x1), z = zOf(host); return { over: [...A.wins.values()].filter((w) => top(A, w) === w && w !== host && !w.isMinimized && !w._hiddenByDesktop && zOf(w) >= z).map((w) => w.id), front: wm.activeWindowId, shown: drawn(x1.content), caret: doc.activeElement === box && drawn(box), follows: wm.follows || 0 }; }, r = look(); doc.activeElement = null; doc.hasFocus = has;
  /** …then `then(A, wm)` by the person, and this page's next save → the heights in the hub's record, and on the other page */
  const next = async (then = null) => { if (then) await then(A, wm); const heard = applied(B); saves(A); await untilFact(heard, 'this page\'s next save'); return { record: Object.fromEntries(H.disk().desktops[D].autoSave.windows.map((w) => [w.winId, w.zIndex])), there: Object.fromEntries([...B.wins.values()].map((w) => [w.id, zOf(w)])), here: Object.fromEntries([...A.wins.values()].map((w) => [w.id, zOf(w)])) }; };
  return Object.assign(r, { next }); };
const GOOD = J({ over: [], front: 'x-1', shown: true, caret: true }), is = (r, want = GOOD) => J({ over: r.over, front: r.front, shown: r.shown, caret: r.caret }) === want, box = (r) => r.over.length === 0 && r.shown && r.caret, opens = (B, id = 'theirs') => { B.open(id); B.app.wm.focusWindow(id); }, up = (P, id, z) => { P.wins.get(id).element.style.zIndex = z; P.app.wm.zIndex = Math.max(P.app.wm.zIndex, z + 1); };
const STAYS = 'try { if (typed) this._typedStays(typed); }', FRONT = 'wm.focusWindow(frame.id);', BACK = 'if (zOf(frame) > z) frame.element.style.zIndex = z;', HIGH = 'zOf(w) >= z) lendHeight(w.element, z - 1);', TYPED = '_typed() { return this.app.isMobile ? null : typedWindow(this.app.wm); }';
/** (for a red leg) one thing more is remembered from before the record */
const remembers = (name, what) => [[TYPED, `_typed() { const wm = this.app.wm, typed = this.app.isMobile ? null : typedWindow(wm); return typed && { ...typed, ${name}: ${what} }; }`], ['_typedStays({ win, field }) {', `_typedStays({ win, field, ${name} }) {`]];
const release = await load('nobody-typed', [STAYS, 'try { }']);

part('① WHAT ARRIVES, AND WHAT IS RAISED THERE');
{
  const both = (B) => { opens(B); opens(B, 'third'); }, raised = (B) => up(B, 'x-2', 500);
  const now = await types(opens), slow = await types(opens, { ms: 60 }), two = await types(both, { ms: 60, two: true }), lift = await types(raised), was = [await types(opens, { LM: release }), await types(opens, { LM: release, ms: 60 }), await types(raised, { LM: release }), await types(both, { ms: 60, two: true, LM: release })];
  ok([now, slow, two, lift].every((r) => is(r)), 'a window that another page opens, made at once or by a slow opener, two whose openers end in one turn, and one that somebody raises there: each lies behind the one the person types in, which is the front, with the caret in it', { now, slow, two, lift });
  ok(was.map((r) => r.over.length).join() === '1,1,1,2' && was[0].front === 'theirs', 'RED (the release\'s lines): over the box, all four', was);
}
part('② ONE THAT STOOD HIGHER BEFORE');
{
  const higher = (A, B) => { A.app.wm.focusWindow('x-2'); up(B, 'x-2', 101); B.app.wm.activeWindowId = 'x-2'; }, small = (A, B) => { higher(A, B); A.app.wm.minimize('x-2'); B.wins.get('x-2').isMinimized = true; };
  const does = { maximized: [higher, (B) => { B.wins.get('x-2').isMaximized = true; }], moved: [higher, (B) => { const w = B.wins.get('x-2'); w.gridBounds = { left: 0, top: 0, width: 0.9, height: 0.9 }; }], restored: [small, (B) => { B.wins.get('x-2').isMinimized = false; }] };
  const before = await load('above-before', ...remembers('above', 'new Set([...wm.windows.values()].filter((w) => (parseInt(w.element.style.zIndex) || 0) > (parseInt(typed.win.element.style.zIndex) || 0)))'), [HIGH, 'zOf(w) >= z && !above.has(w)) lendHeight(w.element, z - 1);']);
  const now = {}, red = {}; for (const [k, [sets, act]] of Object.entries(does)) { now[k] = await types(act, { sets }); red[k] = await types(act, { sets, LM: before }); }
  ok(Object.values(now).every(box), 'a window that came to stand higher while nobody typed is maximized, moved, or restored there: not over the box', now); ok(Object.values(red).every((r) => r.over.join() === 'x-2'), 'RED (what lay above before let through): over the box, all three', red);
}
part('③ A TAB GROUP');
{
  const group = (tabs, active) => (B) => { if (tabs.includes('theirs')) opens(B); B.app.wm.restoreTabChain(tabs, active); }, grouped = (A, B) => { for (const P of [A, B]) P.app.wm.restoreTabChain(['x-1', 'x-2'], 0); A.app.wm.activeWindowId = 'x-1'; };
  const torn = (B) => { const w = B.wins.get('x-2'); B.app.wm._detachFromChain(w._tabChain, 'x-2'); B.wins.get('x-1')._tabChain = null; up(B, 'x-2', 300); w.gridBounds = { left: 0.1, top: 0.1, width: 0.5, height: 0.5 }; };
  const host = await types(group(['x-1', 'x-2'], 1)), hostNew = await types(group(['x-1', 'theirs'], 1)), hostSlow = await types(group(['x-1', 'theirs'], 1), { ms: 60 }), guest = await types(group(['x-2', 'x-1'], 0)), third = await types((B) => { opens(B); B.app.wm.restoreTabChain(['x-1', 'x-2', 'theirs'], 2); }, { sets: grouped }), off = await types(torn, { sets: grouped });
  const noTab = await load('no-tab-chosen', ["    if (chain && (wm.activeWindowId !== win.id || !displayedPanes(chain).includes(win.id))) wm.switchTab(chain, chain.tabs.indexOf(win.id), { follow: false });\n", '']), equal = await load('equal-let-through', [HIGH, 'zOf(w) > z) lendHeight(w.element, z - 1);']), redHost = await types(group(['x-1', 'x-2'], 1), { LM: noTab }), redOff = await types(torn, { sets: grouped, LM: equal }), along = await types(group(['x-2', 'x-1'], 0), { LM: await load('guest-focused', [FRONT, 'wm.focusWindow(win.id);']) });
  ok([host, hostNew, hostSlow, guest, third].every((r) => is(r)), 'a window dropped onto the one the person types in, a new one too, its window dropped onto another, a third tab beside it: its own tab is the one on show, in front, with the caret in it', { host, hostNew, hostSlow, guest, third });
  ok(!redHost.shown && !redHost.caret, 'RED (a host is only raised): the other tab is on show, and the letters go nowhere', redHost); ok(is(off), 'a tab torn off its group there lands here at the very height of the group: behind it', off); ok(redOff.over.join() === 'x-2', 'RED (an equal height let through): over the box', redOff);
  ok(guest.follows === 0 && along.follows > 0, 'the other half of a side-by-side group is not asked to go along with it. RED (the guest itself focused)', { guest, along });
  // …a frame with a seat (src/lib/tab-group.js _seatOf), older than the one that sits in it: every page meets it first, and the field lies in both
  const seats = (A, B) => { const [x1, x2] = ['x-1', 'x-2'].map((id) => A.wins.get(id)), el = dress(doc.createElement('div')); A.wins.delete('x-1'); A.wins.set('x-1', x1); x2._seat = { el, shown: () => { } }; x2.content.append(el); for (const P of [A, B]) P.app.wm.restoreTabChain(['x-2', 'x-1'], 1); x2.content.classList.remove('tab-hidden'); A.app.wm.activeWindowId = 'x-1'; };
  const list = (A) => { const row = dress(doc.createElement('button')); A.wins.get('x-2').content.append(row); acts(row); }, news = (B) => { const w = B.wins.get('x-2'); w.gridBounds = { ...w.gridBounds, left: w.gridBounds.left + 0.05 }; }, named = await load('frame-named', [TYPED, '_typed() { const typed = this.app.isMobile ? null : typedWindow(this.app.wm), c = typed && typed.win._tabChain; return typed && { ...typed, win: (c && this.app.wm.windows.get(c.tabs[0])) || typed.win }; }']);
  const seated = { any: await types(news, { sets: seats }), opened: await types(opens, { sets: seats }), listed: await types(opens, { sets: seats, hand: list }) }, redSeat = await types(news, { sets: seats, LM: named });
  ok(Object.values(seated).every((r) => is(r)), 'a chat that sits in its team\'s window: behind any record, and behind a window that is opened there, it is still the one on show, with the caret in it; also where the person\'s last press fell on the list beside it', seated); ok(!redSeat.shown && !redSeat.caret, 'RED (the window around it named): the seat is empty, and the letters go nowhere', redSeat);
}
part('④ TOLD TO NOBODY');
{
  const raise = await load('front-raised', [`${BACK}`, '']), shown = await load('height-as-shown', ['zIndex: ownHeight(el),', 'zIndex: parseInt(el.style.zIndex) || 0,']), former = await load('height-from-before', ...remembers('before', 'parseInt(typed.win.element.style.zIndex) || 0'), [BACK, 'frame.element.style.zIndex = before;']);
  const WIN = 'if (win._hiddenByDesktop || win._hiddenByStage) heightBack(win.element);', kept = (await import(pathToFileURL(MC.write('src/lib/window.js', anchored(read('src/lib/window.js'), WIN, '', 'height-kept'), 'height-kept', { esm: true })).href)).WindowManager;
  const press = (A, wm) => { acts(A.wins.get('theirs').content); wm.focusWindow('theirs'); }, drags = (A, wm) => { press(A, wm); const w = A.wins.get('theirs'); w.gridBounds = { ...w.gridBounds, left: 0.6 }; w._boundsAt = Date.now(); }, back = (A, wm) => { press(A, wm); acts(A.wins.get('x-1').content); wm.focusWindow('x-1'); };
  const leaves = async (A) => { await A.dm.switchTo(E); await tick(1150); await A.dm.switchTo(D); await tick(1150); }, lifts = (B) => { up(B, 'x-1', 170); opens(B); }, higher = (A, B) => { for (const P of [A, B]) up(P, 'x-2', 160); }, joins = (B) => B.app.wm.restoreTabChain(['x-2', 'x-1'], 0);
  const plan = { silent: [opens, {}], raise: [opens, { LM: raise }], shown: [opens, { LM: shown }], press: [opens, {}, press], drags: [opens, {}, drags], back: [opens, {}, back], leaves: [opens, {}, leaves], kept: [opens, { WM: kept }, leaves], lifts: [lifts, { sets: higher }], former: [lifts, { sets: higher, LM: former }], guest: [joins, {}], guestRaise: [joins, { LM: raise }] };
  const ready = {}, r = {}; for (const [k, [does, o]] of Object.entries(plan)) ready[k] = await types(does, o); await Promise.all(Object.entries(plan).map(async ([k, [, , then]]) => { r[k] = await ready[k].next(then); }));   // (the caret is one for this process; what the pages hold back for a second and more they hold back side by side)
  const front = (x, at, id = 'theirs') => x[at][id] > x[at]['x-1'], own = (x) => x.record.theirs === x.here.theirs;
  ok(is(ready.silent) && front(r.silent, 'there') && front(r.silent, 'record') && !front(r.silent, 'here'), 'this page\'s next save says nothing of it: on the other page the window just opened still lies in front, and in the record that a reload reads', r.silent);
  ok(!front(r.raise, 'there') && front(r.shown, 'there') && !front(r.shown, 'record'), 'RED: the front given back with a raise: the box covers that window there; the height saved as it is shown: a reload lays it behind', { raise: r.raise, shown: r.shown });
  ok(is(ready.lifts) && r.lifts.record['x-1'] === 170 && r.lifts.record['x-1'] > r.lifts.record['x-2'] && front(r.lifts, 'record') && r.former.record['x-1'] < r.former.record['x-2'], 'the other person raises that window and opens one from it in the same save: it stays as high as it was raised there. RED (its height from before the record): this page\'s next save lays it below what it had just been raised over', { lifts: r.lifts, former: r.former });
  ok(r.guest.record['x-2'] === 90 && r.guestRaise.record['x-2'] > 90, 'as a guest of a group formed there it takes the front of the group\'s frame, and the frame costs no height either. RED: raised', { guest: r.guest, raised: r.guestRaise });
  ok([r.press, r.drags].every((x) => own(x) && front(x, 'here') && front(x, 'there') && front(x, 'record')) && own(r.back) && !['here', 'there', 'record'].some((at) => front(r.back, at)), 'the person\'s own act on it here, brought to the front or dragged: from then on its height is the person\'s, and is saved as it stands; so it is where the person presses the first one again', { press: r.press, drags: r.drags, back: r.back });
  ok(own(r.leaves) && front(r.leaves, 'here') && front(r.leaves, 'record') && front(r.leaves, 'there') && !front(r.kept, 'here') && !own(r.kept), 'the desktop left and come back to: it stands at its own height again, as it is saved. RED (a hidden window keeps the loan): shown behind, said to lie in front', { leaves: r.leaves, kept: r.kept });
}
part('⑤ WHERE NOBODY TYPES, AND THE EDGES');
{
  const idle = await types(opens, { typed: null }), long = await types(opens, { typed: 61e3 }), away = await types(opens, { typed: 'elsewhere' }); ok([idle, long, away].every((r) => r.over.join() === 'theirs' && r.front === 'theirs'), 'where nobody types it takes the front as ever: a caret nobody used, one left a minute ago, one whose person went to another window since', { idle, long, away });
  const frame = dress(doc.createElement('iframe')), W = pair(), w = W.A.wins.get('x-1'), wm = W.A.app.wm, was = doc.hasFocus; w.content.append(frame); frame.getClientRects = () => [1]; wm.activeWindowId = 'x-1'; doc.activeElement = frame; const says = [true, false].map((has) => { doc.hasFocus = () => has; return !!LF.typedWindow(wm); }); doc.hasFocus = was; doc.activeElement = null;
  ok(J(says) === '[true,false]', 'an embedded page that has the caret counts as typed in while the browser window itself has the keys, and not when the person has left it', says);
  const T = pair(), log = console.error; console.error = () => { }; T.A.lm._typed = () => ({}); T.A.lm._typedStays = () => { throw new Error('made up'); }; const came = applied(T.A); T.B.open('theirs'); T.B.saveNow(); await untilFact(came, 'the record').catch(() => { }); console.error = log; ok(came() && T.A.lm._applying === false && T.A.has().join() === 'theirs', 'whatever is thrown there, the apply is over and the page goes on', { applying: T.A.lm._applying, has: T.A.has() });
}
part('⑥ THE PERSON\'S OWN HAND');
{
  const moves = (B) => { const w = B.wins.get('x-1'); w.gridBounds = { ...w.gridBounds, left: w.gridBounds.left + 0.05 }; }, bar = (A, wm) => { acts(A.wins.get('x-2').titleBar); wm.focusWindow('x-2'); }, blind = await load('front-not-asked', [TYPED, '_typed() { return this.app.isMobile ? null : typedWindow({ windows: this.app.wm.windows }); }']);
  const hands = { opened: [{ hand: (A, wm, make) => make('mine') }, 'mine'], asked: [{ hand: (A, wm) => wm.focusWindow('x-2') }, 'x-2'], embedded: [{ embedded: true, hand: bar }, 'x-2'] }, now = {}, red = {}; for (const [k, [o]] of Object.entries(hands)) { now[k] = await types(moves, o); red[k] = await types(moves, { ...o, LM: blind }); }
  const pressed = await types(moves, { hand: bar }), on = await types(moves, { hand: (A, wm, make, field) => { make('mine'); acts(field); } }), infront = (r, id) => is(r, J({ over: [id], front: id, shown: true, caret: true }));
  ok(Object.entries(hands).every(([k, [, id]]) => infront(now[k], id)) && infront(pressed, 'x-2'), 'a file that an Enter in the box opened, a window asked for by a shortcut, one pressed on its title bar beside a box or beside an embedded page: with the next record it is in front as before, and the caret is where it was', { now, pressed });
  ok(Object.values(red).every((r) => r.over.length === 0 && r.front === 'x-1'), 'RED (which window is in front is not asked): behind, all three', red); ok(is(on), 'the next key in the box, and it counts as typed in again', on);
}
part('the end'); report();
