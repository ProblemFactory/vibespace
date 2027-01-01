#!/usr/bin/env node
// test-team-seat — THE TALK WITH ONE OF A TEAM IS THAT CONVERSATION'S OWN WINDOW, TAKEN INTO THE TEAM'S (row B-5418, the owner's words of 2026-12-31). What can be judged without a browser: the REAL methods of src/lib/window.js and src/lib/tab-group.js over a
// small stand-in page, and the one rule of src/lib/team-talk.js. The window itself, with real presses ⇒ test-team-rooms-chrome.
//   ① a guest of a frame with a seat is drawn in the seat; the host is on show always; one guest at a time; no strip, no halves; the group's record is an ordinary one, and is built again from it
//   ② the frame named by itself (the task bar, the window list) shows who sits in it; one that leaves takes its content along, and whoever is left stays
//   ③ closed, nobody is asked and nobody is ended · ④ nobody comes in by a drag, and what is opened from a seated window stands by itself
//   ⑤ THE RULE: where a conversation of a team is born that a person opens, and when it is not (a record, another page, an open nobody pressed, the Stage, no team) · ⑥ one that goes on after a stop sits where it sat
//   ⑦ (beside ②) from window to window by the keyboard the letters go to whoever is in front; and no part of a window says for itself that it is to be seen: one on another desktop is out of sight whole
//   RED copies of each: the host hidden behind its guest, a strip over the seat, the question at the close, the frame that shows itself, a drag that gets in, a record's window that is moved
// Run: node scripts/test-team-seat.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), href = (f) => pathToFileURL(f).href;
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), MK = mutantCopies('team-seat', REPO);

// ── the stand-in page: elements that know where they hang, and nothing of how they look ──
class El {
  constructor() { const on = new Set(); this.children = []; this.parentNode = null; this.style = {}; this.dataset = {}; this.classList = { add: (...c) => c.forEach((x) => on.add(x)), remove: (...c) => c.forEach((x) => on.delete(x)), contains: (c) => on.has(c), toggle: (c, is = !on.has(c)) => { if (is) on.add(c); else on.delete(c); return is; } }; }
  appendChild(e) { e.remove(); e.parentNode = this; this.children.push(e); return e; }
  removeChild(e) { if (e.parentNode !== this) throw new Error('not its child'); e.remove(); return e; }
  append(...l) { l.forEach((e) => this.appendChild(e)); } insertBefore(e) { return this.appendChild(e); }
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter((x) => x !== this); this.parentNode = null; }
  contains(e) { for (let x = e; x; x = x.parentNode) if (x === this) return true; return false; }
  replaceChildren(...l) { [...this.children].forEach((e) => e.remove()); this.append(...l); } before() {}
  get firstChild() { return this.children[0] || null; } get isConnected() { return true; }
  querySelector(q) { return this._strip && /tab-bar-tabs/.test(q) ? this._strip : null; } querySelectorAll() { return []; } closest() { return null; } getClientRects() { return []; } getBoundingClientRect() { return { left: 0, top: 0, right: 9, bottom: 9, width: 9, height: 9 }; }
  setAttribute() {} removeAttribute() {} getAttribute() { return null; } addEventListener() {} removeEventListener() {} dispatchEvent() { return true; } focus() {} getContext() { return { font: '', measureText: () => ({ width: 1 }) }; }
}
let under = null; const quiet = { addEventListener() {}, removeEventListener() {} };
Object.assign(globalThis, { window: globalThis, innerWidth: 1600, innerHeight: 1000, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, ...quiet }), localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: clearTimeout, getComputedStyle: () => ({}),
  ResizeObserver: class { observe() {} unobserve() {} disconnect() {} }, MutationObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} disconnect() {} },
  document: { createElement: () => new El(), createElementNS: () => new El(), createDocumentFragment: () => new El(), createTextNode: () => new El(), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], elementFromPoint: () => under, body: new El(), head: new El(), documentElement: new El(), activeElement: null, hidden: false, visibilityState: 'visible', getSelection: () => null, ...quiet } });
Object.defineProperty(globalThis, 'navigator', { value: { language: 'en', userAgent: 'node' }, configurable: true });
const BUILT = path.join(REPO, 'src/lib/build-version.js'); if (!fs.existsSync(BUILT)) fs.writeFileSync(BUILT, `export const BUILD_VERSION = ${J(JSON.parse(text('package.json')).version)};\n`);   // (the build writes it, and a tree that was never built has none)

const TG = 'src/lib/tab-group.js', WM = 'src/lib/window.js', TALK = 'src/lib/team-talk.js', LIFE = 'src/lib/session-lifecycle.js';
const real = await import(href(path.join(REPO, WM))), tabs = await import(href(path.join(REPO, TG))), talk = await import(href(path.join(REPO, TALK)));
const red = async (f, from, to, name) => import(href(MK.write(f, anchored(text(f), from, to, name), name, { esm: true })));

/** a window manager over the real methods: a team's window `T` with a seat, two chats and one window that is no chat */
function world({ W = real.WindowManager, G = null } = {}) {
  const wm = Object.create(W.prototype); (G || tabs).installTabGroupMixin(wm); const said = { shown: [], fronts: [], left: [], closed: [], asked: 0 };
  Object.assign(wm, { windows: new Map(), workspace: new El(), activeWindowId: null, zIndex: 10, _app: { sessions: new Map() }, _notify() {}, _scheduleOverlapUpdate() {}, _fitChipsSoon() {}, setAuthBadge() {}, _placeInboxBadge() {}, _placeSays() {}, placeMute() {}, _mobileYieldSidebar() {}, _bringBack() {}, confirmCloseGroup: async () => { said.asked++; return true; } });
  const make = (id, type = 'chat', more = {}) => { const w = { id, type, title: id, element: new El(), content: new El(), titleBar: new El(), titleSpan: new El(), _tabChain: null, _listenerCtl: new AbortController(), titleMeta: {}, ...more }; w.element.append(w.titleBar, w.content); wm.workspace.appendChild(w.element); wm.windows.set(id, w); return w; };
  const T = make('T', 'team'), seat = new El(); T.content.appendChild(seat); T._seat = { el: seat, shown: (id) => said.shown.push(id), front: () => said.fronts.push(T._tabChain.tabs[T._tabChain.active]), leave: (w) => { said.left.push(w.id); w.onClose = () => said.closed.push(w.id); wm.closeWindow(w.id); } };
  const A = make('A'), B = make('B'), F = make('F', 'files'); T.onClose = () => said.closed.push('T'); return { wm, T, seat, A, B, F, said, make };
}
const hid = (w) => w.content.classList.contains('tab-hidden');

console.log('① drawn in the seat');
{
  const x = world(); x.wm.createTabChain(x.T, x.A); const c = x.T._tabChain;
  ok(x.A.content.parentNode === x.seat && !hid(x.T) && !hid(x.A) && x.A.element.style.display === 'none' && x.said.shown.at(-1) === 'A' && x.wm.activeWindowId === 'A' && x.wm.seated(x.A) && !x.wm.seated(x.T) && !x.wm.seated(x.B), 'who is taken in is drawn in the seat, the host stays on show, and the host is told who it is', { hostHidden: hid(x.T), shown: x.said.shown });
  x.wm.addToTabChain(c, x.B); ok(x.B.content.parentNode === x.seat && hid(x.A) && !hid(x.B) && !hid(x.T) && x.said.shown.at(-1) === 'B', 'one at a time: the next one takes the place, the first waits behind it');
  x.wm.switchTab(c, 0); ok(hid(x.A) && hid(x.B) && !hid(x.T) && x.said.shown.at(-1) === null, 'the host by itself: nobody is on show in the seat'); x.wm.focusWindow('A'); ok(!hid(x.A) && !hid(x.T) && x.said.shown.at(-1) === 'A', 'a chat that is gone to by whatever door comes on show there');
  ok(c.layout === 'tabs' && same(c.tabs, ['T', 'A', 'B']) && x.wm.splitActive(c) === null && x.wm.bindSplit(x.A, x.F) === null && c.layout === 'tabs' && x.F._tabChain === null, 'the group is an ordinary one of tabs, and there are no halves in it', c.layout);
  const y = world(); y.wm.restoreTabChain(['T', 'A', 'B'], 1, { layout: 'split', split: { pair: ['T', 'A'], ratio: 0.5, left: ['T'], right: ['A', 'B'] }, order: ['T', 'A', 'B'] }); ok(y.T._tabChain.layout === 'tabs' && y.A.content.parentNode === y.seat && y.B.content.parentNode === y.seat && !hid(y.T) && !hid(y.A) && hid(y.B) && y.said.shown.at(-1) === 'A', 'built again from a record it is the same, also from one that says halves', y.T._tabChain);
  const z = world(), bar = new El(); z.T.titleBar._strip = bar; z.wm.createTabChain(z.T, z.A); ok(z.T.titleSpan.style.display !== 'none' && !z.T.titleBar.children.length, 'the host keeps its own title bar: no strip over it');
  const plain = world(); plain.wm.createTabChain(plain.F, plain.A); ok(plain.A.content.parentNode === plain.F.element && hid(plain.F) && plain.F.titleSpan.style.display === 'none', 'a group without a seat is drawn as ever');
  const R = world({ G: await red(TG, 'if (seat) shown.add(host.id);', '', 'the-host-is-hidden') }); R.wm.createTabChain(R.T, R.A); ok(hid(R.T), 'RED (the host is a tab like any other): the whole window is gone behind the chat, the seat with it');
  const R2 = world({ G: await red(TG, 'if (hostWin._seat) return;', '', 'a-strip-all-the-same') }); R2.wm.createTabChain(R2.T, R2.A); ok(R2.T.titleSpan.style.display === 'none', 'RED (a strip is drawn all the same): the team\'s name goes from its title bar');
  const R3 = world({ G: await red(TG, "(hostWin._seat ? hostWin._seat.el : hostWin.element).appendChild(", '(hostWin.element).appendChild(', 'beside-the-seat') }); R3.wm.createTabChain(R3.T, R3.A); ok(R3.A.content.parentNode === R3.T.element, 'RED (the seat is not asked for): the chat hangs beside the host\'s content');
}

console.log('② named by itself, and left');
{
  const x = world(); x.wm.createTabChain(x.T, x.A); x.wm.addToTabChain(x.T._tabChain, x.B); x.wm.focusWindow('F'); x.wm.revealWindow('T'); ok(!hid(x.B) && x.wm.activeWindowId === 'B' && x.wm._whoSits('T') === 'B' && x.wm._whoSits('A') === 'A' && x.wm._whoSits('F') === 'F', 'the frame, named by itself, comes to the front with whoever sits in it', x.wm.activeWindowId);
  // …and one that sits there while another part of the window is on show
  const named = (W) => { const y = world(W ? { W } : {}); y.wm.createTabChain(y.T, y.A); y.wm.addToTabChain(y.T._tabChain, y.B); y.wm.switchTab(y.T._tabChain, 0); y.wm.revealWindow('A', { replay: true }); const record = y.said.fronts.length; y.wm.switchTab(y.T._tabChain, 0); y.wm.revealWindow('A'); const press = [...y.said.fronts]; y.wm.revealWindow('F'); return { record, press, after: y.said.fronts.length, shown: y.said.shown.at(-1) }; };
  const told = named(), mute = named((await red(WM, 'if (press && this.seated?.(win)) this._seatOf(win._tabChain).front?.();', '', 'the-part-stays')).WindowManager); ok(same(told, { record: 0, press: ['T'], after: 1, shown: 'A' }) && !mute.press.length, 'a press that names somebody who sits there brings that part of the window on show first; a record\'s reveal, and one of a window elsewhere, turn nothing. RED (it is not told): the window stays on the part it showed, and nothing is seen', { told, mute });
  const R = world({ W: (await red(WM, "return c && c.tabs[0] === id && c.active > 0 ? c.tabs[c.active] : id; }", 'return id; }', 'the-frame-shows-itself')).WindowManager }); R.wm.createTabChain(R.T, R.A); R.wm.revealWindow('T'); ok(hid(R.A), 'RED (it shows itself, as a tab does): a press on the task bar puts the chat out of sight');
  x.wm._detachFromChain(x.T._tabChain, 'B'); ok(x.B.content.parentNode === x.B.element && x.B._tabChain === null && x.B.element.style.display === '' && x.A.content.parentNode === x.seat && !x.wm.seated(x.B), 'one that leaves takes its content into its own frame, and the other stays');
  x.wm._detachFromChain(x.T._tabChain, 'A'); ok(x.T._tabChain === null && x.A.content.parentNode === x.A.element && !hid(x.T) && x.said.shown.at(-1) === null, 'the last one gone, the host stands as before and is told that nobody sits there', x.said.shown);
  const deaf = world({ G: await red(TG, ' lastWin._seat?.shown(null);', '', 'the-last-one-leaves-in-silence') }); deaf.wm.createTabChain(deaf.T, deaf.A); deaf.wm._detachFromChain(deaf.T._tabChain, 'A'); ok(deaf.said.shown.at(-1) === 'A', 'RED (it is not told): the place stays blank, and nothing says why', deaf.said.shown);
  // a group of before there were seats: the team's window is one tab of it, and the first one is closed
  const old = (G) => { const o = world(G ? { G } : {}); try { o.wm.createTabChain(o.F, o.T); o.wm.addToTabChain(o.F._tabChain, o.A); o.wm.closeWindow('F'); const inSeat = o.A.content.parentNode === o.seat && o.T.content.parentNode === o.T.element && !hid(o.T); o.wm._detachFromChain(o.T._tabChain, 'A'); const out = o.A.content.parentNode === o.A.element; o.wm.closeWindow('T'); return [inSeat, out, [...o.wm.windows.keys()].join()]; } catch (e) { return String(e.message); } };
  const heir = old(), stuck = old(await red(TG, 'if (gw === newHost) newHost.element.appendChild(gw.content); else this._holdIn(newHost, gw);', 'newHost.element.appendChild(gw.content);', 'beside-the-seat-it-inherits')); ok(same(heir, [true, true, 'A,B']) && stuck === 'not its child', 'a team\'s window that was one tab of an older group becomes its first: the others stand in its seat, can be put out, and it can be closed. RED (they are laid beside it): neither, till the page is loaded again', { heir, stuck });
  const y = world(); y.wm.createTabChain(y.T, y.A); y.wm.addToTabChain(y.T._tabChain, y.B); y.wm.closeWindow('T'); ok(!y.wm.windows.has('T') && y.wm.windows.has('A') && y.wm.windows.has('B') && y.A.element.contains(y.A.content) && y.A.element.contains(y.B.content), 'a team that is gone: whoever sat there stands on the desktop still', [...y.wm.windows.keys()]);
}

// …and from window to window by the keyboard (Ctrl+\\, Tab): who is in front has the keys. The block of commands as it stands in src/lib/command-mode.js, run over the real window manager
{
  const CM = 'src/lib/command-mode.js', block = (s) => s.slice(s.indexOf('export function registerCommandModeCommands() {') + 'export '.length, s.indexOf('\nregisterCommandModeCommands();')), cycle = (src) => { let run = null; new Function('registerCommand', 'showInputDialog', 'showToast', 't', `${block(src)}\nregisterCommandModeCommands();`)((c) => { if (c.id === 'activeWindow.cycle') run = c.run; }, null, null, String); return run; };
  /** the caret stands in A's box; after each step: which window is in front, and where the letters go */
  const walk = (src, { sits = true, part = false, small = false } = {}) => {
    const x = world(), { wm } = x, sessions = new Map(), box = (w) => ({ closest: (q) => (q === '.window' ? w.element : null), blur() { document.activeElement = null; }, of: w.id }), run = cycle(src), steps = []; if (sits) wm.createTabChain(x.T, x.B); if (part) wm.switchTab(x.T._tabChain, 0); if (small) { x.T.isMinimized = true; x.T.element.style.display = 'none'; wm.windows.delete('F'); }   // (another part of the team's window is on show, and nobody sits in front)
    for (const w of [x.A, x.B]) sessions.set(w.id, { focus() { if (!w.content.classList.contains('tab-hidden')) document.activeElement = box(w); } }); wm.focusWindow('A'); sessions.get('A').focus(); for (let i = 0; i < (small ? 1 : 3); i++) { run({ app: { wm, sessions } }); steps.push([wm.activeWindowId, document.activeElement?.of || null].join()); } document.activeElement = null; return steps.join(' ') + (small ? ` ${x.T.isMinimized ? 'small' : 'back'}` : '');
  };
  const src = text(CM), now = walk(src), plain = walk(src, { sits: false }), chart = walk(src, { part: true }); ok(now === 'F, B,B A,A' && plain === 'B,B F, T,' && chart === 'F, T, A,A', 'from a chat to the team\'s window and on: the letters go to whoever sits in it, every window has its turn, and one without a box leaves them to nobody', { now, plain, chart });
  const small = walk(src, { small: true }), stuck2 = walk(anchored(src, 'const nextWin = wm.windows.get(frame);', 'const nextWin = wm.windows.get(nextId);', 'the-guest-is-asked'), { small: true }); ok(small === 'B,B back' && stuck2.endsWith('small'), 'a team\'s window that is minimised comes back, with the keys in its chat. RED (whoever sits in it is asked whether it is minimised): it stays away, and what is typed goes to a chat that nobody sees', { small, stuck2 });
  const frame = walk(anchored(src, 'nextId = wm._whoSits?.(frame) ?? frame;', 'nextId = frame;', 'the-frame-itself')), lost = walk(anchored(src, 'cycleIds.indexOf(wm.frameOf?.(wm.activeWindowId) ?? wm.activeWindowId)', 'cycleIds.indexOf(wm.activeWindowId)', 'the-seated-one-is-no-window')), stays = walk(anchored(src, 'if (was && was !== nextWin?.element) at.blur();', '', 'the-caret-stays'));
  ok(!frame.includes('B,B') && lost !== now && stays.startsWith('F,A'), 'RED (the frame named by itself · the seated one is not found among the windows · the caret left where it was): the team\'s window in front without its chat · the walk begins again at the first · what is typed for the next window goes to the chat before', { frame, lost, stays });
}

console.log('⑦ out of sight is out of sight');
{
  // a window on another desktop is hidden on its frame (`visibility`, src/lib/view-visibility.js windowMarks): a part that says `visible` for itself is drawn over the desktop that is on show, its box takes the keys, and only a chat's own window has a second mark against that
  const says = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{([^{}]*)\}/g)].filter((m) => /(?:^|[;\s])visibility:\s*visible/.test(m[2])).flatMap((m) => m[1].split(',').map((x) => x.trim())), OWN = /^\.window\.seamless[.:]|data-undrawn|window-titlebar|window-content/, loud = (css) => says(css).filter((x) => !OWN.test(x));
  const style = text('public/style.css'), chat = text('public/chat.css'), all = [...loud(style), ...loud(chat)]; ok(!all.length && says(style).length >= 2, 'no part of a window says by itself that it is to be seen: it is seen with its window', all);
  const reds = [anchored(style, '\n.team-t-pane.on { visibility: inherit; }', '\n.team-t-pane.on { visibility: visible; }', 'the-open-talk'), anchored(chat, '.chat-artifacts-panel .chat-artifact-more { visibility: inherit;', '.chat-artifacts-panel .chat-artifact-more { visibility: visible;', 'a-button-on-a-phone')].map((x) => loud(x).join()); ok(same(reds, ['.team-t-pane.on', '.chat-artifacts-panel .chat-artifact-more']), 'RED (as it stood): the open talk, and a phone\'s buttons beside a file, are named', reds);
  ok(/\.team-t\.narrow\.in-room:not\(\.is-waiting\) > \.team-t-thr, \.team-t\.narrow\.in-room \.team-t-pane\.on \{ visibility: inherit; \}/.test(style) && style.indexOf('.team-t.narrow.in-room:not(.is-waiting) > .team-t-thr') > style.indexOf('.team-t.narrow > .team-t-thr { position: absolute; inset: 0; visibility: hidden; }'), 'in a narrow window the talk that is open shows the part around it too, which a list on show hides');
}

console.log('⑧ what is dropped into a chat');
{
  const CV = 'src/lib/chat-view.js', drop = async (V, sits) => {
    const went = [], on = {}, c = Object.assign(new El(), { addEventListener(k, f) { on[k] = f; } }), v = Object.assign(Object.create(V.prototype), { app: { settings: { get: () => '' } }, ...(sits ? { _reach: {} } : {}), _chatInput: { uploadFiles: (l) => went.push(`folder: ${l.map((f) => f.name)}`), _addImageAttachment: (l) => went.push(`message: ${l.map((f) => f.name)}`) } });
    v._setupChatDrop(c); const dataTransfer = { types: ['Files'], items: [], files: [{ name: 'hero.png', type: 'image/png', size: 9 }, { name: 'data.csv', type: 'text/csv', size: 9 }] }, e = { dataTransfer, target: null, preventDefault() {} }; on.dragover(e); const says = c.children[0].children[0].textContent; await on.drop(e); clearTimeout(v._dropHideTimer); return { says, went };
  };
  const { ChatView } = await import(href(path.join(REPO, CV))), own = await drop(ChatView, false), team = await drop(ChatView, true), { ChatView: Every } = await red(CV, 'const pics = this._reach ? files.filter(', 'const pics = true ? files.filter(', 'a-picture-everywhere'), lost = await drop(Every, false);
  ok(same(own, { says: 'Drop to upload to the working directory', went: ['folder: hero.png,data.csv'] }) && same(team, { says: 'Drop to upload to the working directory · a picture goes into the message', went: ['message: hero.png', 'folder: data.csv'] }), 'in a chat of its own window every file goes into the folder, as the sheet says; in the team\'s window, where the talk stands, a picture goes into the message, and the sheet says that', { own, team });
  ok(same(lost.went, ['message: hero.png', 'folder: data.csv']), 'RED (a picture is a picture everywhere): the sheet promises the folder, and the file is nowhere in it', lost);
}

console.log('⑨ who is taken from the list at the @');
{
  const AT = 'src/lib/team-at.js', heard = (e) => { const on = {}; return Object.assign(e, { addEventListener(k, f) { (on[k] = on[k] || []).push(f); }, dispatchEvent(x) { for (const f of on[x.type] || []) f(x); return true; } }); };
  const crew = [{ key: 'l', name: 'Main', lead: true, for: 'leads' }, { key: 'x', name: 'Reviewer', for: 'the page' }, { key: 'y', name: 'Reviewer', for: 'the hub' }];
  /** the box of the lead's chat, with the list at it: type(words) at its end, key(name), send() → what went where */
  const box = (M) => {
    const ta = heard(new El()), wrap = heard(new El()), sent = [], back = [], at = { people: crew }, press = { preventDefault() {}, stopPropagation() {} }, input = { _textarea: ta, element: new El(), giveBack(text) { ta.value = [text, ta.value].filter(Boolean).join('\n'); ta.dispatchEvent(new Event('input')); } }; Object.assign(ta, { value: '', selectionStart: 0, closest: () => wrap, setSelectionRange(a) { ta.selectionStart = a; }, focus() { document.activeElement = ta; } });
    M.reachOf(input, { people: () => at.people, self: () => 'l', send: (m) => { sent.push(m.to.join()); back.push(m.back); }, signal: new AbortController().signal }); const line = input.element.children[0], put = (v) => { ta.value = v; ta.selectionStart = v.length; ta.focus(); ta.dispatchEvent(new Event('input')); };
    return { at, put, type: (w) => put(ta.value + w), key: (key) => wrap.dispatchEvent({ type: 'keydown', key, target: ta, ...press }), says: () => line.textContent, value: () => ta.value, back: () => back.at(-1)?.(), send() { const r = input._reach.route({ text: ta.value.trim(), attachments: [] }); if (r === true) put(''); return r === true ? sent.at(-1) : r; } };
  };
  const walk = (M) => {
    const b = box(M), out = {}, second = () => { b.type('@Rev'); b.key('ArrowDown'); b.key('Enter'); };
    second(); b.type('drop the old table'); out.line = b.says(); out.hub = b.send(); b.back(); out.stands = b.value(); out.again = b.send();
    second(); b.put(''); b.type('@Rev'); b.key('Enter'); b.type('read it'); out.page = b.send();   // the one for the hub taken, wiped out, and then the one for the page
    b.type('@Reviewer go'); out.hand = b.send(); out.says = b.says(); b.put(''); second(); b.at.people = crew.slice(0, 2); b.type('go'); out.left = b.send(); document.activeElement = null; return out;
  };
  const M = await import(href(path.join(REPO, AT))), got = walk(M); ok(same(got, { line: 'Reviewer (the hub) gets it and answers here', hub: 'y', stands: '@Reviewer drop the old table', again: 'y', page: 'x', hand: 'kept', says: '"@Reviewer" names several members — pick the one you mean from the @ list', left: 'kept' }), 'two of one name: the one that was taken from the list gets it, also after it came back unsent and after another was taken first; typed by hand, or once that one has left, it goes to nobody and says so', got);
  const name = walk(await red(AT, 'picks.push({ id: r.all ? ALL', 'void ({ id: r.all ? ALL', 'the-choice-is-forgotten')), stuck = walk(await red(AT, 'picks = placesAfter(picks, seen, ta.value); ', '', 'the-places-stand-still')); ok(name.hub === 'kept' && stuck.page !== 'x', 'RED (the choice is forgotten, and its name read): nobody can write to either; RED (the places do not follow the words): a choice that was wiped out still counts', { name, stuck });
}

console.log('③ closed');
{
  const x = world(); x.wm.createTabChain(x.T, x.A); x.wm.addToTabChain(x.T._tabChain, x.B); await x.wm.requestCloseGroup('T'); ok(x.said.asked === 0 && same(x.said.left, ['B', 'A']) && same(x.said.closed, ['B', 'A', 'T']) && same([...x.wm.windows.keys()], ['F']), 'its ✕: nobody is asked, each guest is put away by the seat\'s own way, the frame last', x.said);
  const R = world({ G: await red(TG, 'if (seat) { const host = chain.tabs[0];', 'if (false) { const host = chain.tabs[0];', 'it-asks') }); R.wm.createTabChain(R.T, R.A); await R.wm.requestCloseGroup('T'); ok(R.said.asked === 1 && !R.said.left.length, 'RED (a group like any other): it asks how many tabs to close, and closes the chats as their setting says');
  const doors = async (W) => { const y = world(W ? { W } : {}); y.wm.createTabChain(y.T, y.A); y.wm.addToTabChain(y.T._tabChain, y.B); const front = y.wm.activeWindowId; await y.wm.requestClose(y.wm.frameOf(front)); return [front, y.wm.frameOf('F'), y.said.asked, [...y.wm.windows.keys()].join()]; };
  const any = await doors(), lies = await doors((await red(WM, 'if (win._seat && win._tabChain?.tabs[0] === id && !opts.asked) return this.requestCloseGroup(id);', '', 'each-door-its-own-way')).WindowManager); ok(same(any, ['B', 'F', 0, 'F']) && same(lies, ['B', 'F', 0, 'A,B,F']), 'closed from any other door (the task bar, the window list, a phone\'s ✕ over whoever is in front) it goes the same way. RED (each door its own): the chats are left lying in its place', { any, lies });
  ok(/leave: \(w\) => \{ if \(w\._tookFrom\) return out\(w, \{ hand: false \}\); w\._closeEnds = \(\) => false; return wm\.closeWindow\(w\.id\); \}/.test(text(TALK)) && (text(LIFE).match(/const shouldKill = winInfo\._closeEnds\(\);/g) || []).length >= 3, 'the talk puts a chat away without ending it, whatever the person chose that a chat\'s own ✕ does; one that came from another place of the desktop goes back there');
}

console.log('④ by a drag, and from inside');
{
  const over = (x, w) => { const zone = { closest: (q) => (q === '.window' ? w.element : zone) }; under = zone; return x.wm._detectTabMergeTarget(1, 1, 'F', []); };
  const x = world(); ok(over(x, x.T) === null && over(x, x.B) === x.B, 'a window let go over the team\'s head is not taken in; over another\'s it is, as ever');
  const R = world({ G: await red(TG, ' || w._seat) continue;', ') continue;', 'a-drag-gets-in') }); ok(over(R, R.T) === R.T, 'RED (it is not asked for a seat): a folder window lands in the talk');
  const win = text(WM), app = text('src/lib/app.js'); ok(win.includes('const born = from && !intoChain.seat && (from._seat || this.seated(from)) ? null : from;') && win.includes('tabMergeTarget = win._tabChain || win._seat ? null :') && app.includes('this.stage?.isActive || this.wm.seated?.(src)) return undefined;') && text(TG).includes('targetWin = winInfo._seat ? null :'), 'a file or a browser opened from a chat that sits there is a window of its own, and the frame itself joins no other group');
}

console.log('⑤ the one rule');
{
  const cid = (n) => `${String(n).repeat(8)}-0000-4000-8000-000000000000`, team = { id: 'T-1' }; let asks = [];
  /** what openTeam is asked for, in the place of the window itself: a copy of the module with the page's own replaced (its window type is registered once, by the module itself) */
  const copy = async (name, edit = (s) => s) => import(href(MK.write(TALK, edit(anchored(anchored(text(TALK), "import { stands, nameOf, openChatOf, openTeam, rowOf, goesFar, waitsFar } from './team-window.js';", 'const { stands, nameOf, openChatOf, openTeam, rowOf, goesFar, waitsFar } = globalThis.__page;', `${name}-page`), "import { registerWindowType, svgIcon16 } from './window-types.js';", 'const registerWindowType = () => {}, svgIcon16 = () => null;', `${name}-type`)), name, { esm: true })));
  globalThis.__page = { openTeam: (app, id, o) => { asks.push([id, o]); return { id: 'win-team', _seat: {}, ...(globalThis.__far ? { _hiddenByDesktop: true } : {}) }; }, rowOf: (sidebar, key) => sidebar.rows[key] || null, waitsFar: () => (globalThis.__waits ? { desk: 'D-2', id: 'w-t' } : null), goesFar: (app, id, then) => { if (!globalThis.__waits) return false; asks.push(['far', id]); globalThis.__waits = false; then(); return true; } };
  const M = await copy('rule'), app = ({ stage = false, wins = [], rows = {}, views = {} } = {}) => ({ stage: { isActive: stage }, wm: { windows: new Map(wins.map((w) => [w.id, w])) }, sessions: new Map(Object.entries(views).map(([id, sid]) => [id, { sessionId: sid }])), sidebar: { rows, _teamOf: (key) => ([cid(1), cid(2)].some((c) => key === `claude:${c}`) ? team : null) } });
  const at = M.seatFor(app(), { backend: 'claude', backendSessionId: cid(1) }); ok(same(at, { hostId: 'win-team', seat: true }) && same(asks, [['T-1', { room: cid(1), comes: true }]]), 'a conversation of a team that a person opens is born in its team\'s window, which is told who comes', { at, asks });
  const from = { left: '1px', desk: 'D-2' }, goes = (m) => [m.backTo(from, { hand: true, here: 'D-1' }), m.backTo(from, { hand: true, here: 'D-2' }), m.backTo(from, { hand: false, here: 'D-1' }), m.backTo(null, { hand: true, here: 'D-1' })].map((p) => (p === from ? 'back' : p)), away = await copy('to-another-desktop', (t) => anchored(t, '!(hand && from.desk && here && from.desk !== here)', 'true', 'to-another-desktop'));
  ok(same(goes(M), [null, 'back', 'back', null]) && same(goes(away), ['back', 'back', 'back', null]), 'a chat that a press puts out stays on the desktop in front of the person, beside the window; as the window closes it goes back to where it was, whichever desktop. RED (back wherever it came from): the press sends it out of sight', { now: goes(M), red: goes(away) });
  // its window stands on another desktop: the person is taken there, once whoever comes sits in it
  const led = async (m, hidden) => { const went = [], a = app(); a.wm.revealWindow = (id) => went.push(id); globalThis.__far = hidden; const got = m.seatFor(a, { backendSessionId: cid(1) }); const before = went.length; await null; globalThis.__far = false; return [!!got, before, went.join()]; };
  const far = await led(M, true), near = await led(M, false), unseen = await led(await copy('out-of-sight', (t) => anchored(t, 'if (win._hiddenByDesktop) queueMicrotask(() => app.wm.revealWindow(win.id));', '', 'out-of-sight')), true); ok(same(far, [true, 0, 'win-team']) && same(near, [true, 0, '']) && same(unseen, [true, 0, '']), 'the team\'s window stands on another desktop: the person is taken there once the new one sits in it, and not before. RED (nobody is): the chat opens out of sight', { far, near, unseen });
  // …or on one that this page has not built
  asks = []; globalThis.__waits = true; const alone = M.seatFor(app(), { backendSessionId: cid(1) }), first = M.farFirst(app(), { backendSessionId: cid(1) }, () => asks.push(['again'])), other = M.farFirst(app(), { backendSessionId: cid(9) }, () => asks.push(['never'])); ok(alone === null && first === true && other === false && same(asks, [['far', 'T-1'], ['again']]), 'the team\'s window waits on a desktop that this page has not built: the person goes there first and the chat is opened in it, and no second window of the team is made', { alone, first, other, asks }); globalThis.__waits = false;
  const DM = (await import(href(path.join(REPO, 'src/lib/desktop-manager.js')))).DesktopManager, held = (built, active = 'D-1') => Object.assign(Object.create(DM.prototype), { app: { wm: { windows: new Map(built.map((x) => [x, {}])) } }, _activeId: active, _desktops: [{ id: 'D-1' }, { id: 'D-2' }], _savedStates: new Map([['D-1', { windows: [{ winId: 'w-1', openSpec: { teamId: 'T-1' } }] }], ['D-2', { windows: [{ winId: 'w-2', openSpec: { teamId: 'T-2' } }] }], ['gone', { windows: [{ winId: 'w-3', openSpec: { teamId: 'T-3' } }] }]]) }), looks = (d, t) => d.heldElsewhere((w) => w.openSpec.teamId === t);
  ok(same([looks(held([]), 'T-2'), looks(held([]), 'T-1'), looks(held(['w-2']), 'T-2'), looks(held([]), 'T-3'), looks(held([], 'D-2'), 'T-1')], [{ desk: 'D-2', id: 'w-2' }, null, null, null, { desk: 'D-1', id: 'w-1' }]), 'only a row of another desktop that stands, and that this page has not built');
  const LM = (await import(href(path.join(REPO, 'src/lib/layout.js')))).LayoutManager, again = (keeps) => { const put = [], lm = Object.assign(Object.create(LM.prototype), { app: { isMobile: false, wm: { windows: new Map([['T', { id: 'T', ...(keeps === undefined ? {} : { _seat: { keeps: () => keeps } }) }], ['A', { id: 'A' }], ['B', { id: 'B' }]]), restoreTabChain: (tabs, at) => put.push(tabs[at]), _detachFromChain() { } } } }); lm._reconcileChain({ key: 'k', tc: { tabs: ['T', 'A', 'B'], active: 2, layout: 'tabs', order: ['T', 'A', 'B'] }, desk: null, gone: [], at: 0 }); return put[0]; };
  ok(same([again('A'), again('T'), again(undefined)], ['A', 'T', 'B']), 'another page changed who is in it, and the group is built again here: whom this page showed stays, and nobody where nobody was; a group without a seat follows the record', [again('A'), again('T'), again(undefined)]);
  const TW = text('src/lib/team-window.js'); ok(TW.indexOf('win._teamTab = setTab') > 0 && TW.indexOf('talk.begin()') > TW.indexOf('win._teamTab = setTab') && !/talkOf\(app, win[^\n]*\bdraw\(\)/.test(TW), 'the talk begins once its window is whole: whom it opens comes back by the rule, and asks the window for its parts');
  asks = []; ok(M.seatFor(app(), { backendSessionId: cid(9) }) === null && M.seatFor(app(), {}) === null && M.seatFor(app({ stage: true }), { backendSessionId: cid(1) }) === null && !asks.length, 'one of no team, one without a name yet, and any while the Stage is on, open as ever', asks);
  const W = (id, spec, type = 'chat') => ({ id, type, _openSpec: spec }), key = `claude:${cid(1)}`, rows = { [key]: { webuiId: 'sess-1', status: 'live' } }, past = W('old', { backendSessionId: cid(1) }), runs = W('live', { serverId: 'sess-1' }), viewer = W('sub', { backendSessionId: cid(1), agentKind: 'subagent' });
  const find = (o) => (M.windowOf(app(o), key) || {}).id || null; ok(find({ rows, wins: [past, runs] }) === 'live' && find({ rows, wins: [past, W('x', {})], views: { x: 'sess-1' } }) === 'x' && find({ wins: [past] }) === 'old' && find({ wins: [viewer, W('f', { backendSessionId: cid(1) }, 'files')] }) === null && find({ wins: [W('c', { backend: 'codex', backendSessionId: cid(1) })] }) === null, 'its window on the page: the one that runs it before one that shows its history; no helper\'s, no other kind, no other program\'s of the same name');
  ok(M.standsFor(app({ wins: [past] }), { backendSessionId: cid(1) }) === past && M.standsFor(app({ wins: [past] }), { backendSessionId: cid(9) }) === null, 'the history of one that is stopped is not opened twice');
  // who asks the rule
  const life = text(LIFE), body = life.slice(life.indexOf('  _seatAgain(was, spec,'), life.indexOf('  _snapshotWinBounds(win) {')), seatAgain = (seatFor) => new Function('seatFor', `return ({ ${body.trim().replace(/,$/, '')} })._seatAgain;`)(seatFor);
  const calls = [], rule = (a, s) => { calls.push(s); return { hostId: 'win-team', seat: true }; }, me = { wm: { windows: new Map([['win-team', { id: 'win-team', _seat: {} }], ['plain', { id: 'plain' }]]) } }, ask = (was, spec, how) => seatAgain(rule).call(me, was, spec, how), spec = { backendSessionId: cid(1) }, seat = { intoChain: { hostId: 'win-team', seat: true } };
  ok(same(ask(null, spec, {}), seat) && calls.length === 1, 'a person\'s open asks it'); calls.length = 0;
  ok([{ syncId: 'w' }, { quiet: true }, { byItself: true }, { machine: true }].every((how) => same(ask(null, spec, how), {})) && same(ask(null, { ...spec, agentKind: 'subagent' }, {}), {}) && same(ask(null, null, {}), {}) && !calls.length, 'a record, another page, an open that nobody pressed and a helper\'s own talk do not', calls);
  console.log('⑥ after a stop');
  ok(same(ask({ seat: 'win-team' }, spec, { syncId: 'w', quiet: true }), seat) && same(ask({ seat: 'gone' }, spec, { syncId: 'w' }), {}) && same(ask({ seat: 'plain' }, null, {}), {}), 'one that takes over from a window that sat there sits there again, whoever started it; where that frame is gone it stands by itself');
  ok(life.includes('...(this.wm.seated?.(win) ? { seat: frame.id } : {}) };') && life.includes('|| this.wm.seated?.(winInfo)) return;') && (life.match(/this\._seatAgain\(/g) || []).length === 3, 'the place it leaves says so, and the frame\'s box is not laid on it');
  const RS = new Function('seatFor', `return ({ ${body.trim().replace(/,$/, '').replace('!syncId && !quiet', '!quiet')} })._seatAgain;`)(rule); ok(body.includes('!syncId && !quiet') && same(RS.call(me, null, spec, { syncId: 'w' }), seat), 'RED (it is not asked who opens it): a layout that is laid pulls the chat out of the place the person gave it');
}
report();
