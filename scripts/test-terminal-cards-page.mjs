#!/usr/bin/env node
// CARDS AND TERMINAL, THE TWO FACES OF A CLAUDE TERMINAL'S WINDOW: THE PAGE'S HALF (src/lib/terminal-cards.js, row B-1c52, 主开发 r18332, r18337) — in-process: the real module of the page against the real
// module of the hub (scripts/lib/followed-world.mjs: made files, a clock let go by hand), over a socket of this suite's own. The page is a stand-in: elements that take the focus as a browser's do, and in the
// place of the chat view one that holds what it was given (scripts/lib/followed-page.mjs). THE LAW at every step: what stands on the Cards face is what a history of that conversation makes now; nothing
// but its asks for cards ever leaves the page; and no key reaches the terminal beneath the cards.
//   §1 WHICH FACE: Terminal until a press; a press asks, and nothing is asked before it; each browser keeps the face of each terminal; the keys go to the face on show, and come back
//   §2 WHILE IT CAN BE SEEN: a hidden window, a hidden page and a socket that is gone let the cards go; one that comes back goes on by the last edit it has, in the view that stood. A page that is still laying
//      its windows out asks for none that ends up behind another
//   §3 ANOTHER CONVERSATION is another view, and no word of the first comes into it; between the two the words say so
//   §4 WHAT CAN GO WRONG: an answer to an ask that is over, an edit that is missing (also between two asks), a list drawn anew, a file that cannot be read, a machine held back, a slow page
//   §5 WHAT IS SAID, every word of the hub's in a table; and its end: nothing of it stays behind
//   §6 THE TREE AROUND IT: every door of the chat view it uses is there; which terminals have the two faces; the phone's top bar; a call without a result
// REDS: each cure taken out of a copy by a string-exact edit.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { page } from './lib/followed-page.mjs';
import { conv, talk, begun, worldIn } from './lib/followed-world.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), J = (x) => JSON.stringify(x), turns = async (n = 14) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const REL = 'src/lib/terminal-cards.js', SRC = read(REL), M = mutantCopies('terminal-cards-page', REPO), world = worldIn(scratchDir('terminal-cards-page'));

// ── the page: elements that hold each other, and the focus as a browser keeps it (nothing inert, hidden or gone has it) ──
const inside = (el, test) => { for (let x = el; x; x = x.up) if (test(x)) return true; return false; };
/** no key goes there: it is inert or hidden, or the cards of a pane whose style hides them (public/style.css, .term-cards-none) */
const keyless = (el) => inside(el, (x) => x.inert || x.hidden) || (inside(el, (x) => x.matches('.chat-view')) && inside(el, (x) => x.matches('.term-cards-none')));
const settleFocus = () => { const a = document.activeElement; if (a !== document.body && (!inside(a, (x) => x === document.body) || keyless(a))) document.activeElement = document.body; };
class El {
  constructor(tag) {
    const on = new Set(); this.tag = tag; this.up = null; this.children = []; this.dataset = {}; this.style = {}; this.said = {}; this.textContent = ''; this.innerHTML = ''; this._on = on; this._inert = this._hidden = false;
    this.classList = { add: (c) => on.add(c), remove: (c) => on.delete(c), contains: (c) => on.has(c), toggle: (c, v = !on.has(c)) => { if (v) on.add(c); else on.delete(c); if (document.body) settleFocus(); } };
  }
  get className() { return [...this._on].join(' '); } set className(v) { this._on.clear(); for (const c of String(v).split(' ')) if (c) this._on.add(c); }
  get inert() { return this._inert; } set inert(v) { this._inert = v; settleFocus(); }
  get hidden() { return this._hidden; } set hidden(v) { this._hidden = v; settleFocus(); }
  get isConnected() { return inside(this, (x) => x === document.body); }
  get offsetHeight() { return this.h || 0; } get offsetTop() { const k = this.up ? this.up.children : []; return k.slice(0, Math.max(0, k.indexOf(this))).reduce((n, x) => n + x.offsetHeight, 0); }   // (one under the other)
  _put(els, at) { for (const e of els) { e.remove(); e.up = this; } this.children.splice(at, 0, ...els); for (const f of document.kids) f(this); }
  append(...els) { this._put(els, this.children.length); } prepend(...els) { this._put(els, 0); }
  remove() { if (!this.up) return; const up = this.up; up.children.splice(up.children.indexOf(this), 1); this.up = null; settleFocus(); for (const f of document.kids) f(up); }
  contains(x) { return inside(x, (y) => y === this); }
  matches(sel) { return sel.split(', ').some((s) => this._on.has(s.slice(1))); }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelector(sel) { const own = sel.startsWith(':scope > '); return (own ? this.children : this.all()).find((c) => c.matches(own ? sel.slice(9) : sel)) || null; }
  addEventListener(type, f) { (this.ears ||= []).push([type, f]); }
  /** what a press of a key or a file over it does here: true = the browser is kept from it */
  hears(type, more = {}) { let kept = false; const e = { ...more, preventDefault() { kept = true; } }; for (const [t, f] of this.ears || []) if (t === type) f(e); return kept; }
  setAttribute(k, v) { this.said[k] = v; } getAttribute(k) { return this.said[k] ?? null; }
  focus() { if (this.isConnected && !keyless(this)) document.activeElement = this; }
  press() { this.onclick({ stopPropagation() { } }); }
}
const ears = new Map(), kept = new Map();
globalThis.document = { visibilityState: 'visible', kids: new Set(), body: null, activeElement: null, createElement: (tag) => new El(tag), addEventListener(type, f, o) { if (!ears.has(type)) ears.set(type, new Set()); ears.get(type).add(f); o?.signal?.addEventListener('abort', () => ears.get(type).delete(f)); }, removeEventListener() { }, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, documentElement: new El('html') };
document.body = document.activeElement = new El('body');
globalThis.window = globalThis.window || globalThis; globalThis.addEventListener = () => { }; globalThis.removeEventListener = () => { };   // (the page's modules listen to the window as they load)
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); } };
const sized = new Set(), resized = (...els) => { for (const o of [...sized]) if (els.some((x) => o.of.has(x))) o.f(); };
globalThis.ResizeObserver = class { constructor(f) { this.f = f; this.of = new Set(); sized.add(this); } observe(x) { this.of.add(x); } unobserve(x) { this.of.delete(x); } disconnect() { sized.delete(this); } };
globalThis.MutationObserver = class { constructor(f) { this.f = f; this.on = []; } observe(el) { const on = (up) => { if (up === el) this.f(); }; this.on.push(on); document.kids.add(on); } disconnect() { for (const x of this.on.splice(0)) document.kids.delete(x); } };

/** in the chat view's place: what it was given, and by which of its doors */
const views = [];
class View {
  constructor(winInfo, ws, sid, app, { readOnly, cards }) {
    Object.assign(this, { sessionId: sid, ws, readOnly, cards, hid: new Set(), did: [], p: page(), over: false, _total: 0, _container: new El('div'), _messageList: new El('div'), _seqPoisoned: false });
    this._container.className = 'chat-view'; this._container.append(this._messageList); cards.pane.append(this._container); Object.assign(this.p, { sid, conv: sid.replace(/^cards-t\d+-/, '') }); views.push(this);
    this.h = (m) => { if (m.type === 'msg' && m.sessionId === sid) { this.p.ws.send(J(m)); this.top = m.seq; this._total = this.p.cards.length; } }; ws.onGlobal(this.h); this._search = { open: () => { this.searched = true; } };
  }
  _fill(list, seq, epoch) { Object.assign(this.p, { cards: list.map((x) => ({ ...x })), seq, epoch }); this.top = seq; this._total = list.length; }
  loadHistory(list, total, streaming, { opSeq, normEpoch }) { this.did.push(`drawn ${list.length} of ${total}${streaming ? ', running' : ''}`); this._fill(list, opSeq, normEpoch); }
  _reloadViewSlab(m) { this.did.push(this._reopenForce ? 'drawn anew' : 'left as it is'); this._reopenForce = false; this._fill(m.messages, m.opSeq, m.normEpoch); return true; }
  /** (as the view does: an edit at or below the last one it saw is skipped, whatever is missing below it) */
  _applyHeldResume(m) { this.did.push(`${m.replay.length} missed`); this.p.ws.send(J({ ...m, replay: m.replay.filter((o) => !(o.seq <= this.top)) })); this.top = m.opSeq; this._total = this.p.cards.length; }
  _applyLiveMeta(f) { Object.assign(this.p, { cards: this.p.cards || [], seq: f.opSeq, epoch: f.normEpoch }); this.top = f.opSeq; }
  _noteResidentMark() { } _historyLoadedNow() { this.refused = null; } _sayHistoryNotLoaded(code) { this.refused = code; }
  _applyFontSize(px) { this.px = px; }
  setHidden(r, on) { if (on) this.hid.add(r); else this.hid.delete(r); }
  dispose() { this.over = true; this.ws.offGlobal(this.h); }
}
globalThis.StandInView = View; globalThis.MENU = {};
const HERE = [["import { ChatView } from './chat-view.js';", 'const ChatView = globalThis.StandInView;'], ["import { registerCommand, registerMenuItem } from './contributions.js';", 'const registerCommand = (c) => { globalThis.MENU.command = c; }, registerMenuItem = (r) => { globalThis.MENU.row = r; };']];
const made = async (what, ...edits) => { let s = SRC; for (const [a, b] of [...HERE, ...edits]) s = anchored(s, a, b, what); return import(pathToFileURL(M.write(REL, s, what.replace(/\W+/g, '-').slice(0, 40))).href); };
const REAL = await made('as it is'), MENU = { ...globalThis.MENU };
const red = (what, from, to) => made(what, [from, to]);

/** the page's end of the socket: what it says goes to the hub, what the hub sends is heard by whoever listens. `hold`: the hub's answers wait */
function socket(w) {
  const s = { connected: true, out: [], ears: [], ups: [], held: null, bad: [] };
  const far = () => (s.far = { readyState: 1, bufferedAmount: 0, send(text) { const m = JSON.parse(text); if (s.held) s.held.push(m); else s.hear(m); } });
  Object.assign(s, {
    onGlobal(h) { s.ears.push(h); return () => s.offGlobal(h); }, offGlobal(h) { const i = s.ears.indexOf(h); if (i >= 0) s.ears.splice(i, 1); }, onStateChange(h) { s.ups.push(h); }, offStateChange(h) { s.ups = s.ups.filter((x) => x !== h); },
    hear(m) { for (const h of [...s.ears]) h(m); }, let() { const q = s.held; s.held = null; for (const m of q) s.hear(m); },
    send(m) { s.out.push(m); w.one.look(s.far, JSON.parse(J(m)), { by: m.byItself ? null : 'human:1' }).catch((e) => { s.bad.push(String(e)); }); },
    drop() { s.connected = false; w.one.gone(s.far); for (const h of [...s.ups]) h(false); }, back() { far(); s.connected = true; for (const h of [...s.ups]) h(true); },
  });
  far(); return s;
}
/** `focus()` and `setHidden()` of the real terminal (src/lib/terminal.js) */
const TERM = read('src/lib/terminal.js'), own = (name) => { const m = new RegExp(`^  ${name}\\(.*\\) \\{.*\\}`, 'm').exec(TERM); if (!m) throw new Error(`terminal.js has no one-line ${name}()`); return m[0]; };
const terminalOf = new Function('keyboardOwned', `return { ${own('focus').replace(/\s*\/\/.*$/, '')}, ${own('setHidden').replace(/\s*\/\/.*$/, '')} };`)(() => false);

/** a window with a terminal in it, on a page of this module */
function windowOf(T, w, id = 't1', { byItself = false, ready, backend } = {}) {
  const ws = socket(w), element = new El('div'), titleBar = new El('div'), controls = new El('div'), content = new El('div'), screen = new El('div'), keys = new El('textarea'); controls.className = 'window-controls'; screen.className = 'terminal-container';
  titleBar.append(controls); screen.append(keys); content.append(screen); element.append(titleBar, content); document.body.append(element);
  const hides = {}, winInfo = { id: 'w1', element, titleBar, content, _byItself: byItself, _openSpec: { cwd: '/home/u/shop' } }, app = { sessions: new Map(), _hostLabel: (x) => (x ? 'Harbour' : ''), told: 0, ready };
  const term = { ...terminalOf, ws, winInfo, sessionId: id, terminal: { focus: () => keys.focus() }, _setBell() { }, _setWaiting() { } };
  app.sessions.set('w1', term); app.wm = { syncHiddenViews: () => { for (const [r, on] of Object.entries(hides)) term.setHidden(r, on); } }; app._mobileNav = { updateTitle: () => { app.told++; } };
  T.giveFaces(term, app, backend);
  const v = { ws, term, app, content, screen, keys, titleBar, winInfo, get c() { return term.cards; }, get view() { return term.cards.view; }, get line() { return v.c.words.textContent; }, get note() { return v.c.note.textContent; },
    face: (name) => controls.all().find((b) => b.dataset.face === name).press(), hide: (r, on) => { hides[r] = on; term.setHidden(r, on); }, close: () => { v.c.dispose(); element.remove(); } };
  return v;
}
const see = (state) => { document.visibilityState = state; for (const f of [...(ears.get('visibilitychange') || [])]) f(); };
/** what a view did: `it goes on` = by the last edit it had, however many came since */
const did = (view, from = 0) => view.did.slice(from).map((x) => (/^\d+ missed$/.test(x) ? 'it goes on' : x));
const settle = async (w) => { await w.c.settle(); await turns(); await w.c.settle(); };
/** what leaves a page is its asks for cards alone */
const onlyAsks = (v) => v.ws.out.every((m) => m.type === 'terminal-cards' && m.terminal === 't1') && v.ws.bad.length === 0;

console.log('§1 WHICH FACE');
/** the lines a window has above its screen, whoever draws them (主开发 r18596): one, a second under it, one that grows, another module's above them all; and they go, one after the other */
const above = async (T) => {
  kept.clear(); const w = world(), C = conv(); begun(w, C); w.term('t1', { conv: C }); const v = windowOf(T, w), r = [], top = () => r.push(v.c.pane.style.top), line = (h) => Object.assign(new El('div'), { className: 'term-standing-bar', h }), a = line(31), b = line(40), c = line(20);
  v.face('cards'); await settle(w); top(); v.term._standingEl = a; v.content._put([a], 0); top(); v.term._waitsEl = b; v.content._put([b], 1); top(); b.h = 80; resized(b, v.screen); top(); v.content._put([c], 0); top();
  const free = [a, b, c].every((x) => !x.inert) && v.screen.inert; v.term._standingEl = null; for (const x of [a, c, b]) { x.remove(); top(); } v.close(); return [r.join(), free, sized.size];
};
{
  const ab = await above(REAL), old = await above(await red('one line alone', "_place() { const top = `${this._screen?.offsetTop || 0}px`;", "_place() { const bar = this.term._standingEl || null; if (bar !== this._bar) { if (this._bar) this._ro.unobserve(this._bar); this._bar = bar; if (bar) this._ro.observe(bar); } const top = `${bar?.offsetHeight || 0}px`;")), still = await above(await red('its size is not heard', 'if (screen) this._ro.observe(screen); ', ''));
  ok(J(ab) === '["0px,31px,71px,111px,131px,100px,80px,0px",true,0]', 'the pane begins below every line the window has above its screen, whoever draws it: one, two, one that grows, a third at the very top; each can be pressed, and as they go the pane goes up again', ab);
  ok(old[0] === '0px,31px,31px,31px,31px,0px,0px,0px', 'RED (the window\'s word about its conversation alone): what waits for the one before, and a line of another module, lie under the cards', old); ok(still[0].startsWith('0px,31px,71px,71px,'), 'RED (its size is not heard): one that grows is covered', still);
}
{
  kept.clear();
  const w = world(), C = conv(), t = begun(w, C), s = w.term('t1', { conv: C }), was = J(s), v = windowOf(REAL, w), r = {};
  v.term.focus(); await settle(w);
  ok(v.c.face === 'terminal' && v.ws.out.length === 0 && w.opens.length === 0 && v.content.children.length === 1 && document.activeElement === v.keys && kept.size === 0, 'a window opens as Terminal: no pane, nothing asked, nothing read, and the terminal has the keys');
  v.face('cards'); r.before = [v.c.words.textContent, v.c.note.textContent]; await settle(w);
  ok(w.odd(v.view.p, C) === null && v.view.did.join() === 'drawn 5 of 5' && v.view.readOnly === true && J(v.c._ids()) === J({ backend: 'claude', backendSessionId: C, claudeId: C, cwd: '/home/u/shop', host: null }), 'a press on Cards: the cards of its conversation, in a view that only reads, which knows whose they are', { odd: w.odd(v.view.p, C), did: v.view.did, ids: v.c._ids() });
  ok(J(r.before) === J(['You write in the terminal.', 'Loading messages…']) && v.line === 'These cards follow the conversation. You write in the terminal.' && v.note === '' && v.c.againBtn.hidden, 'until they are here it says that they are loading; then one line under them says where to write', { before: r.before, line: v.line, note: v.note });
  ok(document.activeElement === v.view._messageList && v.screen.inert === true, 'the cards have the keys, and the terminal beneath takes none', { on: document.activeElement.tag, inert: v.screen.inert });
  v.keys.focus(); v.term.terminal.focus(); const late = new El('div'), bar = new El('div'), fill = new El('div'); bar.className = 'term-standing-bar'; bar.h = 31; fill.className = 'window-fill-panel'; v.content.prepend(bar); v.content.append(late, fill);
  ok(document.activeElement === v.view._messageList && late.inert && !bar.inert && !fill.inert && v.c.pane.style.top === '31px', 'nor does what comes into the window later; its line about the conversation stays above the cards, and a panel beside them, both to be pressed');
  await w.write(C, [t.user('Third.'), t.call('toolu_p')]); await w.write(C, [t.result('toolu_p', 'three files')]);
  ok(w.odd(v.view.p, C) === null && v.view.did.length === 1, 'the conversation goes on: each card and each result comes as an edit', { odd: w.odd(v.view.p, C), did: v.view.did });
  const pressed = v.titleBar.all().filter((b) => b.dataset.face).map((b) => [b.dataset.face, b.getAttribute('aria-pressed')]);
  const F = { key: 'f', ctrlKey: true }, keysHere = [v.c.pane.hears('keydown', F), v.view.searched, v.c.pane.hears('keydown', { key: 'f' }), v.c.pane.hears('keydown', { ...F, defaultPrevented: true }), v.c.pane.hears('dragover'), v.c.pane.hears('drop')];
  ok(J(keysHere) === '[true,true,false,false,true,true]', 'Ctrl+F searches in the cards from wherever in the pane the keys are; a file let go over them opens nothing in the page\'s place', keysHere);
  const over = () => { const dataTransfer = {}; v.c.pane.hears('dragover', { dataTransfer }); return dataTransfer.dropEffect; }, went = [], bare = over(); v.term.drop = (e) => went.push(e.key); const taken = over(); v.c.pane.hears('drop', { key: 'a file' }); delete v.term.drop; ok(bare === 'none' && taken === undefined && J(went) === J(['a file']) && over() === 'none', 'over a terminal without a door for files a drop is said to go nowhere; one that has a door is told of it, for a browser tells nobody of a drop that goes nowhere', [bare, taken, went]);
  v.c.goBtn.press();
  ok(v.c.face === 'terminal' && document.activeElement === v.keys && !v.screen.inert && !late.inert && v.c.pane.hidden && J(pressed) === J([['cards', 'true'], ['terminal', 'false']]), 'the press under the cards goes to the terminal, which has the keys again', { on: document.activeElement.tag, pressed });
  await settle(w); ok(onlyAsks(v) && J(v.ws.out.map((m) => m.on)) === '[true,false]' && w.watched().length === 0 && J(s) === was && v.ws.out[0].byItself === undefined, 'all that left the page: one ask for the cards and one word that they are let go; the terminal\'s own record is untouched, and nothing is followed', v.ws.out);
  // the window's menu, a tab's door
  const ctx = { app: v.app, id: 'w1' }, name = MENU.command.title(ctx); MENU.command.run(ctx); const door = v.winInfo._tabDoor(), to = door.title; door.press();
  ok(name === 'Show the cards' && to === 'Show the terminal' && v.c.face === 'terminal' && MENU.row.when(ctx) && !MENU.row.when({ app: v.app, id: 'w2' }) && MENU.row.when({ app: { sessions: new Map([['w9', v.term]]) }, id: 'w1', group: true, win: { _tabChain: { tabs: ['w1', 'w9'], active: 1 } } }), 'the window\'s menu and a tab have the other face too, by its name; a group\'s menu means the tab on show', { name, to });
  v.hide('minimized', true); document.body.focus(); document.activeElement = document.body; MENU.command.run(ctx); const unseen = [v.c.face, document.activeElement === document.body, v.ws.out.length]; MENU.command.run(ctx); v.hide('minimized', false); await settle(w);
  ok(J(unseen) === J(['cards', true, 2]), 'its face changed from the menu while nobody sees the window: nothing is asked, and nothing takes the keys (that would say it was looked at)', unseen);
  // kept by this browser
  v.face('cards'); await settle(w); v.close(); const again = windowOf(REAL, w), other = windowOf(REAL, w, 't2'); await settle(w);
  ok(again.c.face === 'cards' && w.odd(again.view.p, C) === null && other.c.face === 'terminal' && other.ws.out.length === 0, 'opened again in this browser it shows the face it had; another terminal has its own', { face: again.c.face });
  again.face('terminal'); ok(kept.get('vibespace.terminalFace') === '[]', 'and one put back to Terminal is forgotten', [...kept]);
  for (let i = 0; i < 140; i++) REAL.keepFace(`t-${i}`, 'cards');
  ok(JSON.parse(kept.get('vibespace.terminalFace')).length === 100 && REAL.keptFace('t-139') === 'cards' && REAL.keptFace('t-3') === 'terminal', 'a hundred of them are kept, the newest');
  kept.set('vibespace.terminalFace', '{"no":"list"}'); ok(REAL.keptFace('t1') === 'terminal', 'a store that holds something else is no face'); kept.clear();
  // a window under whose cards one writes (src/lib/interactive-window.js) has Cards as its own face
  const faces = [REAL.keptFace('t1', 'cards')]; REAL.keepFace('t1', 'terminal', 'cards'); faces.push(REAL.keptFace('t1', 'cards'), REAL.keptFace('t1')); REAL.keepFace('t1', 'cards', 'cards'); faces.push(REAL.keptFace('t1', 'cards'), kept.get('vibespace.terminalFace')); kept.clear();
  ok(J(faces) === J(['cards', 'terminal', 'terminal', 'cards', '[]']), 'where one writes under the cards they are the face until the person chooses the other one, and that choice is what is kept', faces);
  const here = [{ now: 'live' }, null, { now: 'none', why: 'not-yet' }, { now: 'live', at: 1 }].map((s) => REAL.faceWords(s, { box: true, cards: true }).line), asked = REAL.faceWords({ now: 'live' }, { box: true, cards: true, fact: 'It waits', urgent: true }).line, away = REAL.faceWords({ now: 'live' }, { box: true, cards: true, off: true }).line;
  ok(here.every((l) => !l.includes('You write in the terminal')) && here[0] === '' && asked === 'It waits' && away.startsWith('Not connected'), 'and nothing says that one writes in the terminal; what is asked, and a lost connection, is said all the same', [here, asked, away]); again.close(); other.close();
  // a press in For you that is answered on the terminal's own screen (src/lib/user-todos-actions.js jump): in a window that stands on Cards, in one that opens by that press, and in one that opens a good while later
  const sent = async (T, { open = false, later = 0 } = {}) => {
    kept.clear(); T.keepFace('t1', 'cards'); const q = world(), Q = conv(), r = [], real = Date.now; begun(q, Q); q.term('t1', { conv: Q }); let z = open ? windowOf(T, q) : null; await settle(q); if (z) r.push(z.c.face);
    T.landOnTerminal(z ? z.app : { sessions: new Map() }, 't1'); if (!z) { Date.now = () => real() + later; try { z = windowOf(T, q); } finally { Date.now = real; } }
    z.term.focus(); await settle(q); r.push(z.c.face, document.activeElement === z.keys && !z.screen.inert, T.keptFace('t1')); z.close(); const next = windowOf(T, q); r.push(next.c.face); next.close(); kept.clear(); return r;
  };
  const chosen = await red('the press keeps the face it shows', "term.cards?.show('terminal');", "term.cards?.show('terminal', { press: true });"), covered = await red('it opens as it was kept', ' && (!(until > Date.now()) || term.sentToAsk)', '');
  const now = [await sent(REAL, { open: true }), await sent(REAL), await sent(REAL, { later: 3600 * 1000 })], reds = [await sent(chosen, { open: true }), await sent(covered)];
  ok(J(now) === J([['cards', 'terminal', true, 'cards', 'cards'], ['terminal', true, 'cards', 'cards'], ['cards', false, 'cards', 'cards']]), 'sent to what stands on the terminal\'s screen: its window turns from Cards to Terminal, or opens so, and the terminal has the keys; the face chosen for it is kept, and stands the next time. One that is opened long after that press opens as it was kept', now);
  ok(J(reds) === J([['cards', 'terminal', true, 'terminal', 'terminal'], ['cards', false, 'cards', 'cards']]), 'RED (a press on the face, a copy): the choice of the person is lost; RED (no word of it to a window that is to be opened, a copy): its cards cover what is asked', reds);
  // the program opens an editor beneath the cards (src/lib/external-editor.js: a pane below the terminal, and a word over its screen); the terminal takes the text, and the pane stays for what was typed since
  const edits = async (T) => {
    kept.clear(); const q = world(), Q = conv(); begun(q, Q); q.term('t1', { conv: Q }); const z = windowOf(T, q), pane = new El('div'), veil = new El('div'), r = []; pane.className = 'editor-container'; z.face('cards'); await settle(q);
    z.winInfo._editorState = { signalPath: 's' }; z.screen.append(veil); z.content.append(pane); r.push(z.line, pane.inert); z.winInfo._editorState = null; veil.remove(); r.push(z.line, pane.inert); z.close(); return J(r);
  };
  const ED = ['An editor is open in the terminal, and the program waits for it.', true, 'These cards follow the conversation. You write in the terminal.', true], ed = await edits(REAL), edRed = await edits(await red('only the window is watched', 'if (screen) this._mo.observe(screen, { childList: true });', ''));
  ok(ed === J(ED), 'the program opens an editor beneath the cards: the line says that it waits, until the terminal has the text, also where the pane stays', ed); ok(edRed === J([ED[0], true, ED[0], true]), 'RED (the terminal\'s own part is not watched): the program is said to wait for good', edRed);
  const N = await red('nothing beneath is covered', "if (this.face === 'cards') this._cover(); this._paint();", 'this._paint();'), n = windowOf(N, w); n.face('cards'); await settle(w); const come = new El('div'); n.content.append(come);
  ok(come.inert === false, 'RED (only what stood at the press is covered): what comes later takes the keys'); n.close();
}

console.log('§2 WHILE IT CAN BE SEEN');
const away = async (T) => {
  kept.clear();
  const w = world(), C = conv(), t = begun(w, C), v = windowOf(T, w), r = {}; w.term('t1', { conv: C });
  v.face('cards'); await settle(w); const first = v.view; r.on = w.watched().length;
  v.hide('tab', true); await settle(w); r.hidden = [w.watched().length, [...first.hid]];
  await w.write(C, [t.user('Third.'), t.say('Answer three.')]); r.quiet = first.p.cards.length;
  v.hide('tab', false); await settle(w); r.back = [w.odd(first.p, C), did(first, 1), v.view === first, w.opens.length, first.hid.size];
  see('hidden'); await settle(w); r.page = w.watched().length; await w.write(C, [t.user('Fourth.')]); see('visible'); await settle(w); r.seen = [w.odd(first.p, C), did(first, 2)];
  v.ws.drop(); await settle(w); r.gone = [v.line, w.watched().length]; await w.write(C, [t.user('Fifth.')]); v.ws.back(); await settle(w); r.up = [w.odd(first.p, C), did(first, 3), v.line, v.view === first];
  v.hide('desktop', true); await w.c.go(61000); await w.write(C, [t.user('Sixth.')]); v.hide('desktop', false); await settle(w); r.later = [w.odd(first.p, C), did(first, 4), v.view === first, w.opens.length];
  v.hide('tab', true); await settle(w); const n = v.ws.out.length; v.hide('tab', false); v.hide('desktop', true); await settle(w); v.hide('desktop', false); v.hide('stage', true); await settle(w); r.pass = v.ws.out.length - n; v.hide('stage', false); await settle(w); r.asks0 = v.ws.out.length - n;
  v.face('terminal'); v.hide('stage', true); v.hide('stage', false); r.asks = v.ws.out.map((m) => (m.on ? 1 : 0)).join(''); r.only = onlyAsks(v); v.close(); return r;
};
{
  const r = await away(REAL), follow = 'These cards follow the conversation. You write in the terminal.';
  ok(r.on === 1 && J(r.hidden) === J([0, ['tab']]) && r.quiet === 5, 'its tab is put behind another: the cards are let go, and nothing is followed for them', r);
  ok(J(r.back) === J([null, ['it goes on'], true, 1, 0]), 'in front again: what came meanwhile, in the view that stood, and no second read', r.back);
  ok(r.page === 0 && J(r.seen) === J([null, ['it goes on']]), 'a page behind another page is the same', { page: r.page, seen: r.seen });
  ok(J(r.gone) === J(['Not connected to VibeSpace. The cards go on once it is back.', 0]) && J(r.up) === J([null, ['it goes on'], follow, true]), 'the socket goes: the window says so; it is back: what was missed', { gone: r.gone, up: r.up });
  ok(J(r.later) === J([null, ['drawn anew'], true, 2]), 'away for more than a minute: the hub has let its list go, and the newest part is drawn anew in the same view', r.later);
  ok(r.only && r.asks === '10101101010', 'on the Terminal face nothing is asked, whatever happens to the window', r.asks);
  ok(r.pass === 0 && r.asks0 === 1, 'one thing that hid it goes and another comes, in one pass: nothing is asked in between', { pass: r.pass, then: r.asks0 });
  // a page that loads: this browser kept the Cards face, and the window ends up behind another
  const loads = async (T) => {
    kept.clear(); T.keepFace('t1', 'cards'); const w = world(), C = conv(); begun(w, C); w.term('t1', { conv: C }); let done; const v = windowOf(T, w, 't1', { ready: new Promise((x) => { done = x; }) }), o = [];
    await settle(w); o.push(v.ws.out.length, v.c.face); v.hide('tab', true); done(); await settle(w); o.push(v.ws.out.length, w.opens.length); v.hide('tab', false); await settle(w); o.push(v.ws.out.length, w.odd(v.view.p, C)); v.close(); return J(o);
  };
  const ld = await loads(REAL), ldRed = await loads(await red('asked before the page stands', 'this.due = true; this._laid.then(() => { if (this.due && this._seen()) { this.looking = true; this.ask(); } this.due = false; });', 'this.looking = true; this.ask();'));
  ok(ld === '[0,"cards",0,0,1,null]', 'a page that loads asks once its windows stand where they belong: one behind another asks for nothing until it is in front', ld);
  ok(ldRed !== ld, 'RED (asked at once): conversations are read for windows nobody sees', ldRed);
  const bad = await away(await red('followed behind the others', "&& !this.hidden.size && document", '&& document'));
  ok(bad.hidden[0] === 1, 'RED (asked for whether it can be seen or not): a file is followed for a tab nobody sees', bad.hidden);
  const whole = await away(await red('all of it again', 'const v = this.view, has = !again && !this.gap && !!v &&', 'const v = this.view, has = false && !!v &&'));
  ok(whole.back[1].join() === 'drawn anew', 'RED (it never says what it has): every return draws the cards anew, and the reader\'s place is to be found again', whole.back);
}

console.log('§3 ANOTHER CONVERSATION');
/** a /clear, and the new conversation's disk gives no answer: the hub's word is of a list whose cards are not here yet */
const wordFirst = async (T) => {
  kept.clear(); const w = world(), C = conv(), D = conv(), s = w.term('t1', { conv: C }), v = windowOf(T, w), says = () => [!!v.view, v.line, v.note]; let free = null; begun(w, C); begun(w, D); v.face('cards'); await settle(w);
  w.shut = new Promise((r) => { free = r; }); s.claudeSessionId = s.backendSessionId = D; w.one.recheck(); await settle(w); const r = [says()]; await w.c.go(16000); await settle(w); r.push(says()); w.shut = null; free(); await settle(w); await settle(w); r.push([w.odd(v.view.p, D), v.line]); v.close(); return r;
};
{
  const wf = await wordFirst(REAL), wfRed = await wordFirst(await red('whose word it is', 'if (m.conv && this.of && m.conv !== this.of.conv) {', 'if (false) {'));
  ok(J(wf) === J([[true, 'This terminal is changing its conversation…', ''], [false, 'VibeSpace could not read this conversation.', ''], [null, 'These cards follow the conversation. You write in the terminal.']]), 'a /clear, and the new conversation cannot be read: the old cards go with that word, and the new ones come once they can', wf);
  ok(wfRed[1][0] === true && wfRed[1][1].startsWith('VibeSpace cannot read this conversation any more.'), 'RED (whose word it is, unasked): the cards of the old conversation, as those that cannot be read any more', wfRed[1]);
}
// A PRESS IN A TERMINAL'S FIRST SECONDS (主开发 r19093): the hub does not know yet which conversation runs there, and says so; the cards that come behind that word have the keys
const tooSoon = async (T) => {
  kept.clear(); const w = world(), C = conv(), s = w.term('t1', { conv: null }), v = windowOf(T, w), r = {}, on = () => (document.activeElement === v.c.pane ? 'pane' : v.view && document.activeElement === v.view._messageList ? 'cards' : 'nobody'); begun(w, C);
  v.face('cards'); await settle(w); r.early = [v.c.pane.dataset.now, v.c.pane.matches('.term-cards-none'), on()];
  s.claudeSessionId = s.backendSessionId = C; w.one.recheck(); await settle(w); r.known = [v.c.pane.dataset.now, v.c.pane.matches('.term-cards-none'), on()];
  s.claudeSessionId = s.backendSessionId = null; w.one.recheck(); await settle(w); r.gone = [v.c.pane.dataset.now, on()]; s.claudeSessionId = s.backendSessionId = C; w.one.recheck(); await settle(w); r.back = on(); v.close(); return r;
};
{
  const r = await tooSoon(REAL), drawn = await tooSoon(await made('given as they are drawn, still hidden', ["    this._keys();\n", ''], ["    this.app._mobileNav?.updateTitle?.();\n  }\n  _letGo()", "    this._keys(); this.app._mobileNav?.updateTitle?.();\n  }\n  _letGo()"])), left = await tooSoon(await red('the hidden ones keep them', "if (bare && this.view?._container.contains(document.activeElement)) this.pane.focus({ preventScroll: true });", ''));
  ok(J(r) === J({ early: ['none', true, 'pane'], known: ['live', false, 'cards'], gone: ['none', 'pane'], back: 'cards' }), 'a press before the hub knows the conversation: the pane has the keys, and the cards have them as soon as they are shown; hidden again they give them back', r);
  ok(drawn.known[2] === 'pane', 'RED (given as they are drawn, one word before they are shown): the pane keeps them, and no key moves the cards', drawn); ok(left.gone[1] === 'nobody', 'RED (hidden cards keep the keys): nobody has them', left);
}
const clears = async (T) => {
  kept.clear();
  const w = world(), A = conv(), B = conv(), s = w.term('t1', { conv: A }), t = begun(w, A), u = begun(w, B), v = windowOf(T, w), r = {};
  v.face('cards'); await settle(w); const first = v.view;
  s.claudeSessionId = s.backendSessionId = null; s._nobody = { was: A, named: null, left: false, why: null }; w.one.recheck(); await settle(w);
  r.between = [v.line, v.c.pane.dataset.now, v.view === first, v.note];
  s._nobody = null; s.claudeSessionId = s.backendSessionId = B; w.one.recheck(); await settle(w);
  r.keys = document.activeElement === v.view._messageList; r.next = [w.odd(v.view.p, B), v.view !== first, first.over, first._container.up === null, v.line, v.c._ids().claudeId === B, v.view.did.join()];
  await w.write(A, [t.say('Words of the first one.')]); await w.write(B, [u.user('Words of the second.')]); r.apart = [w.odd(v.view.p, B), v.ws.ears.length];
  v.close(); return r;
};
{
  const r = await clears(REAL);
  ok(J(r.between) === J(['This terminal is changing its conversation…', 'changing', true, '']), 'while the hub asks which conversation runs, the window says so, over the cards that stood', r.between);
  ok(J(r.next) === J([null, true, true, true, 'These cards follow the conversation. You write in the terminal.', true, 'drawn 5 of 5']) && J(r.apart) === '[null,2]', 'then another view, of the other conversation alone; the first is gone from the page and hears nothing more', r);
  ok(r.keys === true, 'and it has the keys the first one had');
  const lost = await clears(await red('the keys go with the first', 'if (keys && this.pane) this.pane.focus({ preventScroll: true });', '')); ok(lost.keys === false, 'RED (nobody takes them on): no key moves the cards any more');
  const bad = await clears(await red('one view for all', 'if (this.view && this.view.sessionId !== m.sessionId) this._letGo();', ''));
  ok(bad.next[1] === false && bad.apart[0] !== null, 'RED (the view that stood is kept): the cards of the second under the first one\'s name, and nothing that is said there comes', bad);
}

console.log('§4 WHAT CAN GO WRONG');
const wrong = async (T) => {
  kept.clear();
  const w = world(), C = conv(), t = begun(w, C), v = windowOf(T, w), r = {}; w.term('t1', { conv: C });
  v.face('cards'); v.ws.held = []; await settle(w); v.hide('tab', true); await settle(w); await w.write(C, [t.user('Third.')]); v.hide('tab', false); await settle(w);   // two asks are out: the first one's cards come late
  v.ws.let(); await settle(w); r.late = [w.odd(v.view.p, C), v.view.did.join(), views.filter((x) => x.p.conv === C).length];
  const seq = v.view.p.seq; v.ws.held = []; await w.write(C, [t.user('Fourth.'), t.user('Fifth.')]); v.ws.held.shift(); v.ws.let(); await settle(w);
  r.hole = [v.view.p.odd.length > 0, seq > 0, w.odd({ ...v.view.p, odd: [] }, C), v.view.did.slice(1)];
  // two asks are out, and between their answers comes the newest edit: the first answer is over, so what it told is missing below that edit
  v.view.p.odd.length = 0; const n0 = v.view.did.length, other = page('another page'); await w.look(other, 't1'); v.hide('tab', true); await settle(w); await w.write(C, [t.user('Sixth.')]); v.ws.held = []; v.hide('tab', false); await settle(w); await w.write(C, [t.user('Seventh.')]); v.ws.hear({ type: 'lagged', sessionId: v.view.sessionId }); await settle(w); v.ws.let(); await settle(w);
  r.between = [w.odd({ ...v.view.p, odd: [] }, C), v.view.did.slice(n0).join()]; v.view.did.splice(n0); w.one.gone(other.ws);
  v.view.p.odd.length = 0; const at = v.view; fs.writeFileSync(w.file(C), fs.readFileSync(w.file(C), 'utf8').split('\n').slice(0, 3).join('\n') + '\n'); await w.stir(C, 'rename'); await w.c.go(12000); await settle(w);
  r.cut = [w.odd(v.view.p, C), v.view === at, v.view.did.slice(2).join()];
  v.ws.hear({ type: 'lagged', sessionId: v.view.sessionId }); await settle(w); r.slow = [w.odd(v.view.p, C), v.view.did.at(-1)];
  v.close(); return r;
};
{
  const r = await wrong(REAL);
  ok(r.late[0] === null && r.late[2] === 1 && r.late[1] === 'drawn 5 of 5', 'the answer to an ask that is over is not taken: one view, with the newest ask\'s cards', r.late);
  ok(J(r.hole) === J([true, true, null, ['drawn anew']]), 'an edit never came: the newest part is asked for and drawn anew', r.hole);
  ok(J(r.between) === '[null,"drawn anew"]', 'edits come between the answers of two asks: none is missing afterwards', r.between);
  ok(r.cut[0] === null && r.cut[1] && /^drawn anew/.test(r.cut[2]), 'the file was cut: the hub draws its list anew, and the page the same view from it', r.cut);
  ok(J(r.slow) === J([null, '0 missed']), 'a page the hub let go because it was slow asks again by what it has', r.slow);
  const over = await wrong(await red('every answer is taken', 'if (this.over || m.askId !== this.askId) return;', 'if (this.over) return;'));
  ok(over.late[1] !== 'drawn 5 of 5', 'RED (whoever answers is heard): the cards of an ask that is over are drawn first', over.late);
  const hole = await wrong(await red('no edit is counted', 'if (!next) { this.gap = true; if (!this.asking) this.ask(); }', ''));
  ok(hole.hole[2] !== null, 'RED (nothing is counted): a card is missing from then on', hole.hole);
  const cross = await wrong(await red('a gap while an ask is out', '{ this.gap = true; if (!this.asking) this.ask(); }', '{ if (!this.asking) { this.gap = true; this.ask(); } }'));
  ok(cross.between[0] !== null, 'RED (an edit over a gap is let pass while an ask is out): its answer fills from below, and the view skips it', cross.between);

  // an edit over a gap, an ask out for it, and the person looks elsewhere before its answer
  const leaves = async (T) => {
    kept.clear(); const q = world(), Q = conv(), t = begun(q, Q), z = windowOf(T, q); q.term('t1', { conv: Q }); z.face('cards'); await settle(q);
    z.ws.held = []; await q.write(Q, [t.user('Third.'), t.user('Fourth.')]); const [, fourth] = z.ws.held.splice(0); z.ws.hear({ type: 'lagged', sessionId: z.view.sessionId }); await settle(q); z.ws.hear(fourth); z.hide('tab', true); z.ws.let(); await settle(q); z.hide('tab', false); await settle(q);
    const r = [q.odd({ ...z.view.p, odd: [] }, Q), z.view.did.slice(1).join()]; z.close(); return r;
  };
  const lv = await leaves(REAL), lvRed = await leaves(await red('a gap is forgotten', 'this.askId = null; this._mark();', 'this.askId = null; this.gap = false; this._mark();'));
  ok(J(lv) === '[null,"drawn anew"]', 'an edit is missing, and the person looks elsewhere before its ask is answered: back again, the newest part is drawn', lv); ok(lvRed[0] !== null, 'RED (the gap is forgotten on leaving): the card is missing for good', lvRed);

  kept.clear(); const w = world(), C = conv(), t = begun(w, C), v = windowOf(REAL, w); w.term('t1', { conv: C }); w.breaks = true; v.face('cards'); await settle(w);
  const said = [v.line, v.c.againBtn.hidden, !!v.view]; w.breaks = false; v.c.againBtn.press(); const waits = v.c.againBtn.disabled; await settle(w);
  ok(J(said.slice(0, 2)) === J(['VibeSpace could not read this conversation.', false]) && waits && w.odd(v.view.p, C) === null && v.c.againBtn.hidden && v.ws.out.at(-1).again === true, 'it could not be read: the window says so, with a press; the press reads it again', { said, line: v.line, odd: v.view && w.odd(v.view.p, C) });
  w.breaks = true; v.hide('tab', true); await w.c.go(61000); v.hide('tab', false); await settle(w); const stood = v.view.p.cards.length;
  ok(stood === 5 && /^VibeSpace cannot read this conversation any more\. These cards are from .+\.$/.test(v.line), 'it cannot be read a second time: the cards that stood are kept', { stood, line: v.line });
  w.breaks = false; v.c.againBtn.press(); await settle(w); await w.write(C, [t.user('Third.')]); ok(w.odd(v.view.p, C) === null, 'and the next press draws all of it', w.odd(v.view.p, C)); v.close();
  {   // words the hub says without cards, and a machine that is held back
    kept.clear(); const q = world(), Q = conv(); begun(q, Q); q.term('t1', { conv: Q }); const z = windowOf(REAL, q), hub = (m) => z.ws.hear({ type: 'terminal-cards', terminal: 't1', askId: z.c.askId, ...m }), r = {};
    z.ws.held = []; z.face('cards'); await settle(q); const first = z.ws.held.shift(); hub({ now: 'fault' }); r.fault = [z.ws.out.length, z.line, z.c.againBtn.hidden, z.view]; hub({ now: 'live' }); r.live = z.ws.out.length; z.ws.held = null;
    z.ws.hear({ ...first, askId: z.c.askId, messages: [], totalCount: 0, host: 'h1', kind: 'paired', historyNotLoaded: 'transcript_reader_restarting', state: { now: 'held' } }); r.held = [z.line, z.note, z.c.againBtn.hidden, z.view.refused || null];
    z.c.againBtn.press(); await settle(q); const good = q.odd(z.view.p, Q); z.hide('tab', true); await settle(q); const left = z.c.trueAt; z.hide('tab', false); await settle(q); hub({ now: 'none', why: 'gone', unread: true }); r.unread = [/^This session has ended\. These cards are from .+\.$/.test(z.line), z.view.p.cards.length, left > 0]; z.close();
    ok(J(r.fault) === J([1, 'VibeSpace could not read this conversation.', false, null]) && r.live === 2, 'a fault before the first card is said, and is not asked again by itself (it would come back at once); a word of cards this page does not have asks for them', r);
    ok(J(r.held) === J(['VibeSpace does not look at Harbour by itself now.', '', false, null]) && good === null, 'a machine VibeSpace does not look at by itself: that is said, with a press, and is no fault', r.held);
    ok(J(r.unread) === '[true,5,true]', 'it ended, and this hub cannot say how: the cards stay, with the time they are from', r.unread);
  }
  {   // a machine whose agent is too old to say it: the way to its update stands beside the words, once, and goes with them
    const old = async (T) => {
      kept.clear(); const q = world(), Q = conv(); begun(q, Q); q.term('t1', { conv: Q }); const z = windowOf(T, q), hub = (m) => z.ws.hear({ type: 'terminal-cards', terminal: 't1', askId: z.c.askId, ...m }), doors = () => z.c.line.all().filter((b) => b.dataset.agentDoor), went = [];
      z.app.sidebar = { _hostsData: { hosts: [{ id: 'h1', transport: 'dial', deviceId: 'd1' }] }, _showDevicePairDialog: (h) => went.push(h.id) }; z.face('cards'); await settle(q); const n = [doors().length];
      for (let i = 0; i < 2; i++) { hub({ now: 'none', why: 'agent-older', host: 'h1' }); n.push(doors().length); } doors()[0]?.onclick({ preventDefault() { }, stopPropagation() { } }); hub({ now: 'live' }); n.push(doors().length); z.close(); return J([n, went]);
    };
    const od = await old(REAL), odRed = await old(await red('no way out', "const old = bare && s.why === 'agent-older' ? s.host || '' : null;", 'const old = null;'));
    ok(od === '[[0,1,1,0],["h1"]]', 'a machine whose agent is too old: beside the words a button that leads to its update, which goes with them', od); ok(odRed === '[[0,0,0,0],[]]', 'RED (no button): the words say to reconnect it, and nothing leads there', odRed);
  }
  {   // the time cards are from is when they were true, not when the person looked elsewhere
    const AT = Date.parse('2026-01-02T03:04:00Z'), old = async (T) => { kept.clear(); const q = world(), Q = conv(); begun(q, Q); q.term('t1', { conv: Q }); const z = windowOf(T, q), hub = (m) => z.ws.hear({ type: 'terminal-cards', terminal: 't1', askId: z.c.askId, ...m }); z.face('cards'); await settle(q); hub({ now: 'read', at: AT }); z.hide('tab', true); await settle(q); z.ws.held = []; z.hide('tab', false); await settle(q); hub({ now: 'none', why: 'gone', unread: true }); const l = z.line; z.ws.held = null; z.close(); return l; };
    const is = await old(REAL), isRed = await old(await red('when it was left', "if (s?.now === 'live') { if (!this.left) this.trueAt = Date.now(); } else if (s?.at) this.trueAt = s.at;", 'this.trueAt = Date.now();'));
    ok(/^This session has ended\. These cards are from 2026-01-0[12] \d\d:\d\d \S+\.$/.test(is), 'cards read on another day, the window left since, and a hub that knows no more: the line has the day and the time of the reading', is); ok(!/2026-01-0/.test(isRed), 'RED (the moment the person looked elsewhere): later than the cards are', isRed);
    // …and cards that went on until the window was left are from then, whatever is heard as it comes back
    const since = async (T) => { kept.clear(); const q = world(), Q = conv(), real = Date.now; begun(q, Q); q.term('t1', { conv: Q }); const z = windowOf(T, q); z.face('cards'); await settle(q); z.hide('tab', true); await settle(q); const left = z.c.trueAt; z.ws.held = []; z.hide('tab', false); await settle(q); try { Date.now = () => real() + 3600 * 1000; z.ws.hear({ type: 'terminal-cards', terminal: 't1', askId: z.c.askId, now: 'changing', why: 'unread' }); } finally { Date.now = real; } const r = [left > 0, z.c.trueAt - left, z.c.pane.dataset.now, /^These cards are from .+\. They go on once /.test(z.line)]; z.ws.held = null; z.close(); return J(r); };
    const si = await since(REAL), siRed = await since(await red('true until the next word', 'if (!this.left) this.trueAt = Date.now();', 'this.trueAt = Date.now();')), faded = await since(await red('as one that changes', "s?.why === 'unread' ? 'unread' : ", ''));
    ok(si === '[true,0,"unread",true]', 'a window that was left at its live cards, and comes back an hour later to a hub that could not read its terminal: they are from when it was left, and they stand in full colour', si); ok(/^\[true,3[56]\d{5},/.test(siRed) && faded.includes('"changing"'), 'RED (true until the next word): an hour too new; RED (as one that changes): pale until the next start', [siRed, faded]);
    // the hub has begun anew, and the terminal has heard that it is not read yet (src/lib/terminal.js _notRead) before the hub's word on the cards is here: nothing says to write there
    const mute = async (T) => { kept.clear(); const q = world(), Q = conv(), r = [], bar = () => Object.assign(new El('div'), { className: 'term-standing-bar', h: 31 }); begun(q, Q); q.term('t1', { conv: Q }); const z = windowOf(T, q), a = bar(); z.term._unread = { el: a }; z.content.prepend(a); z.ws.held = []; z.face('cards'); await settle(q); r.push(z.line, z.note); z.term._unread = null; a.remove(); z.ws.let(); await settle(q); r.push(z.line); z.ws.drop(); const b = bar(); z.ws.held = []; z.ws.back(); z.term._unread = { el: b }; z.content.prepend(b); await settle(q); r.push(z.line, z.view.p.cards.length); z.ws.held = null; z.close(); return r; };
    const mu = await mute(REAL), muRed = await mute(await red('its own word alone', "this.term._unread && (!said || said.now === 'live')", 'false'));
    ok(J(mu) === J(['', 'Loading messages…', 'These cards follow the conversation. You write in the terminal.', 'Loading messages…', 5]), 'a hub that began anew has not read this terminal yet: before its word on the cards is here, no line says to write in the terminal, where nothing that is typed is sent', mu); ok(muRed[0] === 'You write in the terminal.' && / You write in the terminal\.$/.test(muRed[3]), 'RED (its own word alone): it says to write there', muRed);
  }
  {   // a window nobody opened (a page that loads): that machine's list holds the look back, and the person's first act in the window looks
    const { becomesPersons } = await import('../src/lib/late-focus.js'), acts = async (T, now = 'held') => {
      kept.clear(); const q = world(), Q = conv(); begun(q, Q); q.term('t1', { conv: Q }); const z = windowOf(T, q, 't1', { byItself: true }); z.face('cards'); await settle(q); z.ws.hear({ type: 'terminal-cards', terminal: 't1', askId: z.c.askId, now }); await settle(q);
      const n = z.ws.out.length; becomesPersons(z.winInfo); await new Promise((r) => setTimeout(r, 5)); await settle(q); const r = [n, z.ws.out.map((m) => [!!m.byItself, !!m.again]), z.c.state.now]; z.close(); return J(r);
    };
    const ac = await acts(REAL), acRed = await acts(await red('nothing is owed', 'if (this.itself && unlooked()) {', 'if (false) {'));
    ok(ac === '[1,[[true,false],[false,true]],"live"]', 'a look held back for a window nobody opened is asked again in the person\'s name at the first act in it, once', ac); ok(acRed === '[1,[[true,false]],"held"]', 'RED (nothing is owed): the act changes nothing, only the press does', acRed);
    const aw = await acts(REAL, 'awaiting'), awRed = await acts(await red('a yes is waited for all the same', "this.state?.now === 'held' || this.state?.now === 'awaiting' ||", "this.state?.now === 'held' ||"), 'awaiting');
    ok(aw === ac, 'and one that waits for a yes in For you: the person\'s act in the window needs none', aw); ok(awRed === '[1,[[true,false]],"awaiting"]', 'RED (a yes is waited for all the same): the window waits on', awRed);
  }
  // a conversation nobody has spoken in, and none at all
  const N = conv(), x = world(), z = windowOf(REAL, x); x.term('t1', { conv: N }); z.face('cards'); await settle(x); const none = [z.note, z.line]; const n = talk(); fs.writeFileSync(x.file(N), ''); await x.write(N, [n.user('The first word.')]); await x.c.go(20000); await settle(x);
  ok(J(none) === J(["No messages in this session's transcript yet.", 'These cards follow the conversation. You write in the terminal.']) && x.odd(z.view.p, N) === null && z.note === '', 'nobody has spoken yet: it says so until the first card comes', { none, note: z.note, odd: x.odd(z.view.p, N) });
  x.live.delete('t1'); x.one.recheck(); await settle(x); await x.c.go(3000); ok(z.line === 'This session has ended. The cards show this conversation to its end.' && z.view.p.cards.length === 1 && !z.c.pane.classList.contains('term-cards-none'), 'the session ends: its cards stay, and it says that they are all', z.line); z.close();
}

console.log('§5 WHAT IS SAID');
{
  const W = REAL.faceWords, H = { host: 'Harbour', time: '10:20' }, WRITE = 'You write in the terminal.', NONE = "No messages in this session's transcript yet.";
  const T = [[null, 0, WRITE, false, 'Loading messages…'], [{ now: 'changing' }, 1, 'This terminal is changing its conversation…', false, null], [{ now: 'changing' }, 0, 'This terminal is changing its conversation…', false, 'Loading messages…'],
    [{ now: 'live' }, 1, `These cards follow the conversation. ${WRITE}`, false, null], [{ now: 'live', kind: 'paired' }, 1, `These cards come from Harbour some seconds later. ${WRITE}`, false, null], [{ now: 'live' }, 0, `These cards follow the conversation. ${WRITE}`, false, NONE],
    [{ now: 'read', kind: 'ssh' }, 1, 'Read from Harbour at 10:20. What happens there after that, a /clear too, is not seen from here.', true, null], [{ now: 'held', kind: 'paired' }, 1, 'VibeSpace does not look at Harbour by itself now. These cards are from 10:20.', true, null],
    [{ now: 'awaiting', kind: 'paired' }, 1, 'To look at Harbour by itself, VibeSpace waits for your yes in “For you”. These cards are from 10:20.', true, null], [{ now: 'awaiting', kind: 'paired' }, 0, 'To look at Harbour by itself, VibeSpace waits for your yes in “For you”.', true, ''],
    [{ now: 'fault', why: 'apart' }, 1, 'At each look VibeSpace found another file for this conversation, so these cards do not go on. They are from 10:20.', true, null], [{ now: 'fault', why: 'apart' }, 0, 'VibeSpace could not read this conversation.', true, ''],
    [{ now: 'away', kind: 'paired' }, 1, 'Harbour does not answer. These cards are from 10:20.', true, null], [{ now: 'away', kind: 'paired' }, 0, 'Harbour does not answer.', true, ''], [{ now: 'fault' }, 1, 'VibeSpace cannot read this conversation any more. These cards are from 10:20.', true, null], [{ now: 'fault' }, 0, 'VibeSpace could not read this conversation.', true, ''],
    [{ now: 'none', why: 'gone' }, 1, 'This session has ended. The cards show this conversation to its end.', false, null], [{ now: 'none', why: 'gone' }, 0, '', false, 'This session has ended.'],
    [{ now: 'none', why: 'gone', unread: true }, 1, 'This session has ended. These cards are from 10:20.', false, null], [{ now: 'none', why: 'gone', unread: true, look: true }, 1, 'This session has ended. These cards are from 10:20.', true, null],
    [{ now: 'none', why: 'gone', unread: true, look: true }, 0, 'VibeSpace could not read this conversation.', true, 'This session has ended.'], [{ now: 'changing', why: 'starting' }, 0, '', false, 'Loading messages…'], [{ now: 'changing', why: 'unread' }, 0, '', false, 'The cards come once VibeSpace has started again and can read this conversation.'], [{ now: 'changing', why: 'unread' }, 1, 'These cards are from 10:20. They go on once VibeSpace has started again and can read this conversation.', false, null],
    [{ now: 'later', kind: 'paired' }, 1, 'This conversation is long, and its newest part is fetched from Harbour a little later. These cards are from 10:20.', false, null], [{ now: 'later', kind: 'paired' }, 0, 'This conversation is long, and its newest part is fetched from Harbour a little later.', false, ''], [{ now: 'later', kind: 'ssh' }, 1, 'This conversation is long, and its newest part can be fetched from Harbour in a few minutes. These cards are from 10:20.', true, null], [{ now: 'later', kind: 'ssh' }, 0, 'VibeSpace could not read this conversation.', true, ''], [{ now: 'changing', why: 'starting' }, 1, 'Loading messages…', false, null], [{ now: 'held', kind: 'paired' }, 0, 'VibeSpace does not look at Harbour by itself now.', true, ''],
    [{ now: 'live', blind: true }, 1, 'These cards follow this conversation. VibeSpace cannot see a /clear on this computer.', false, null], [{ now: 'live', kind: 'paired', blind: true }, 1, 'These cards come from Harbour some seconds later. A /clear there is not seen from here.', false, null],
    [{ now: 'none', why: 'no-procfs' }, 0, WRITE, false, 'On Harbour VibeSpace cannot tell which conversation a terminal runs, so there are no cards here. A chat there shows its conversation.'], [{ now: 'none', why: 'agent-older' }, 0, WRITE, false, 'The VibeSpace agent on Harbour is older than this version, so there are no cards here. Reconnect the machine to upgrade it.'],
    [{ now: 'none', why: 'not-held' }, 0, WRITE, false, 'The connection to Harbour was interrupted, and VibeSpace no longer knows which conversation this terminal runs. A new terminal there shows its cards again.'],
    [{ now: 'none', why: 'ssh' }, 0, WRITE, false, 'VibeSpace cannot ask Harbour which conversation a terminal runs, so there are no cards here. Pair the machine to get them.'], [{ now: 'none', why: 'not-yet' }, 0, WRITE, false, 'This terminal has no conversation yet. The cards begin with your first message.'],
    [{ now: 'none', why: 'unknown' }, 1, WRITE, false, 'VibeSpace cannot tell now which conversation this terminal runs, so it shows no cards. They come back once it can.']];
  const bad = T.filter(([s, cards, line, again, note]) => { const x = W(s, { ...H, cards: !!cards }); return x.line !== line || !!x.again !== again || (x.note || null) !== (note || null); }).map(([s, c]) => [s, c, W(s, { ...H, cards: !!c })]);
  ok(bad.length === 0, `${T.length} words of the hub's, each with its line, its press and what stands where there is no card`, bad);
  const EDIT = 'An editor is open in the terminal, and the program waits for it.', OFF = 'Not connected to VibeSpace. The cards go on once it is back.', two = T.map(([s, cards, line, , note]) => { const x = W(s, { ...H, cards: !!cards, editor: true }), y = W(s, { ...H, cards: !!cards, editor: true, off: true }); return [line.includes(WRITE) || !!(s && s.blind) ? x.line === EDIT : x.line === line, (x.note || null) === (note || null), y.line === OFF]; });
  ok(two.every((x) => x.every(Boolean)), 'an editor open in the terminal is said where the line would only say where to write; an end, a fault, a machine that is away, a page that is not connected and every reason why there are no cards are said as before', two.map((x, i) => [x.join(), T[i][0]]).filter((x) => x[0].includes('false')));
  const FACT = 'Its program waits.', by = T.map(([s, cards, line, again, note]) => { const plain = line.includes(WRITE) || !!(s && s.blind), as = (more) => W(s, { ...H, cards: !!cards, fact: FACT, ...more }), x = as({}), y = as({ editor: true }), u = as({ urgent: true }); return [x.line === (plain ? FACT : line), y.line === (plain ? EDIT : line), u.line === (s && s.why === 'gone' ? line : FACT), !!u.again === again, [x, u].every((z) => (z.note || null) === (note || null)), as({ urgent: true, off: true }).line === OFF]; });
  ok(by.every((x) => x.every(Boolean)), 'what a window has to say of its own program (interactive-window.js) stands in the same place, an open editor before it; where somebody is asked it goes before a fault and a machine that is away too, with their press, and never before an end', by.map((x, i) => [x.join(), T[i][0]]).filter((x) => x[0].includes('false')));
  { kept.clear(); const w = world(), C = conv(); begun(w, C); w.term('t1', { conv: C }); const v = windowOf(REAL, w), did = []; v.term.look = () => did.push(v.c.face); v.term.fact = () => ({ fact: FACT }); v.face('cards'); await settle(w); const line = v.line; v.face('terminal'); ok(line === FACT && did.join() === 'cards,terminal', '…asked at each painting, and the window hears of each change of its face', [line, did]); v.close(); }
  const said = new Set([...read('src/server/terminal-cards.js').matchAll(/now: (?:[^,'{}]+ \? '([a-z-]+)' : )?'([a-z-]+)'/g)].flatMap((m) => [m[1], m[2]]).filter(Boolean)), known = new Set(T.map(([s]) => s && s.now).filter(Boolean));
  ok([...said].every((x) => known.has(x)) && said.size === known.size, 'the hub says no word this table does not hold', { said: [...said], known: [...known] });
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), keys = [...SRC.matchAll(/\bt\((?:'((?:[^'\\]|\\.)*)'|"([^"]*)")/g)].map((m) => m[1] ?? m[2]), lost = keys.filter((k) => ![zh, ja].every((d) => d.includes(`${J(k)}: `)));
  ok(keys.length > 20 && lost.length === 0, `${keys.length} texts of the window, each in both languages`, lost);
  // its end
  kept.clear(); const w = world(), C = conv(); begun(w, C); w.term('t1', { conv: C }); const had = (ears.get('visibilitychange') || new Set()).size, v = windowOf(REAL, w); v.face('cards'); await settle(w); const view = v.view; v.c.setFontSize(17); v.c.dispose(); v.c.dispose(); await settle(w);
  ok(view.px === 17 && view.over && v.ws.ears.length === 0 && v.ws.ups.length === 0 && document.kids.size === 0 && ears.get('visibilitychange').size === had && v.content.children.length === 1 && !v.screen.inert && v.titleBar.all().length === 1 && v.winInfo._tabDoor === null && v.ws.out.at(-1).on === false && w.watched().length === 0, 'the window is closed: the hub is told, and nothing of it hears, stands or covers any more', { ears: v.ws.ears.length, ups: v.ws.ups.length, last: v.ws.out.at(-1) });
}

console.log('§6 THE TREE AROUND IT');
{
  const CV = ['src/lib/chat-view.js', 'src/lib/chat-view-seek.js', 'src/lib/chat-place.js', 'src/lib/chat-picture.js', 'src/lib/chat-floor.js'].filter((f) => fs.existsSync(path.join(REPO, f))).map(read).join('\n');
  const uses = [...new Set([...SRC.matchAll(/(?:\bv|this\.view\??)\.(_?[a-z]\w*)\??\.?\(/g)].map((m) => m[1]))], gone = uses.filter((n) => !new RegExp(`^  ${n}\\(|this\\.${n} = \\(`, 'm').test(CV));
  ok(uses.length >= 9 && gone.length === 0 && uses.every((n) => typeof View.prototype[n] === 'function'), `${uses.length} doors of the chat view it goes through, each there under that name, and in this suite's stand-in`, { uses, gone });
  // the hub's answer comes to that view too, by its id: it leaves it to this window to say what could not be read
  const whole = read('src/lib/chat-view.js'), ra = whole.indexOf('    if (this._readOnly) {\n      container.classList.add('), rb = whole.indexOf('      this.ws.onGlobal(this._handler);', ra), hears = whole.slice(ra, rb), rest = whole.slice(rb, whole.indexOf('\n    }\n', rb));
  ok(ra > 0 && rb > ra && hears.includes("msg.type === 'attached' && msg.sessionId === sessionId") && !hears.includes('NotLoaded') && rest.endsWith('\n      return;'), 'a view that only reads hears the hub\'s answer by a handler of its own, which says nothing of a history that was not loaded', { ra, rb, end: rest.slice(-40) });
  // which terminals have the two faces: the line of the wiring itself
  const line = /if \((.*)\) giveFaces\(term, this, backend\);/.exec(read('src/lib/session-lifecycle.js'));
  const given = (backend) => { const v = windowOf(REAL, world(), 'tb', { backend }), has = !!v.term.cards; if (has) v.close(); else v.winInfo.element.remove(); return has; };
  const has = new Function('killOnClose', 'ephemeral', `return ${line[1]};`), rows = [[true, false, 'claude'], [true, true, 'claude'], [false, false, 'claude'], [true, false, 'codex'], [true, false, 'shell']].map(([k, e, b]) => has(k, e) && given(b));
  ok(J(rows) === '[true,false,false,false,false]', 'a Claude terminal has the two faces; an automation helper\'s own, a tmux pane, another program\'s and a shell have the one', rows);
  // the phone's top bar: the door to the cards while the terminal is on show, the magnifier while the cards are
  const NAV = read('src/lib/mobile-nav.js'), method = (n) => { const a = NAV.indexOf(`\n  ${n}() {`), one = /^.*\}$/.test(NAV.slice(a + 1, NAV.indexOf('\n', a + 1))); return a < 0 ? '' : one ? NAV.slice(a + 1, NAV.indexOf('\n', a + 1)) : NAV.slice(a + 1, NAV.indexOf('\n  }', a) + 4); };
  const marks = [...NAV.matchAll(/^    \{ const (?:sb|fb) = document\.getElementById\('mobile-nav-(?:search|face)'\).*$/gm)].map((m) => m[0]), bar = { search: new El('button'), face: new El('button') };
  const nav = new Function('document', `return { ${method('_shownFaces')},\n${method('_shownChat')},\nmark() { ${marks.join('\n')} } };`)({ getElementById: (id) => bar[id.slice('mobile-nav-'.length)] });
  const on = (sessions, home = false) => { nav.app = { sessions: new Map(sessions.map((x, i) => [`w${i + 1}`, Object.assign(x, { winInfo: { id: `w${i + 1}` } })])), wm: { activeWindowId: 'w1' }, phoneHome: { shown: () => home } }; nav.mark(); return `${bar.face.classList.contains('on') ? 'cards ' : ''}${bar.search.classList.contains('on') ? 'search' : ''}`.trim(); };
  const chat = { _messageList: {}, _search: {} }, terminal = () => ({ cards: { face: 'terminal', shown: () => null } }), cards = () => ({ cards: { face: 'cards', shown: () => chat } }), got = [on([terminal()]), on([cards()]), on([{ ...chat }]), on([{}]), on([{}, terminal()]), on([terminal()], true)];
  ok(marks.length === 2 && J(got) === J(['cards', 'search', 'search', '', '', '']), 'on a phone the top bar has the door to the cards, and on the cards the magnifier in its place: never both, and none for another window', { got, marks: marks.length });
  // whose questions stand among the cards, and what a chat asks the hub for in a clock of its own
  const NC = read('src/lib/chat-needs-card.js'), kb = NC.indexOf('\n  keys() {'), keysOf = new Function(`return { ${NC.slice(kb + 1, NC.indexOf('\n  }', kb) + 4)} };`)().keys;
  const asks = (of, had) => keysOf.call({ app: { foryouRows: { keysForWin: () => had }, sessions: new Map() }, view: { winInfo: { id: 'w1' }, ...(of ? { _cards: { ids: () => ({ claudeId: of }) } } : {}) } }), whose = [asks('B', ['claude:A', 'webui:t1']), asks('A', ['claude:A', 'webui:t1']), asks('B', null), asks(null, ['claude:A'])];
  ok(kb > 0 && J(whose) === J([['claude:B'], ['claude:A', 'webui:t1'], ['claude:B'], ['claude:A']]), 'behind a /clear the questions among the cards are those of the conversation the cards are of, not of the one the window was opened for; a chat\'s are its window\'s, as before', whose);
  const folds = []; new Function(`return { ${own('_updateRuns')} };`)()._updateRuns.call({ cards: { view: { _updateRuns: () => folds.push(1) } } }); new Function(`return { ${own('_updateRuns')} };`)()._updateRuns.call({ cards: null });
  const tracks = read('src/lib/chat-view.js').split('\n').filter((l) => l.includes('this._statusBar.trackWorkflow('));
  ok(folds.length === 1 && tracks.length >= 2 && tracks.every((l) => l.includes('if (runId && !this._cards)')), 'a fold setting changed on the page reaches these cards too; a workflow in them is not asked for in a clock of its own (nobody here waits for it)', { folds, tracks: tracks.length });
  const { runSummaryLabel } = await import('../src/lib/chat-run-summary.js'), en = (s, p = {}) => s.replace(/\{(\w+)\}/g, (_, k) => p[k]), of = (o) => runSummaryLabel({ byKind: { Bash: 2 }, ...o }, en);
  const { ChatRenderers } = await import('../src/lib/chat-renderers.js'), cardOf = (more, status = 'pending') => new ChatRenderers({ ws: null, sessionId: 'cards', app: null, messageList: { addEventListener() { } }, getSessionCtx: () => ({ cwd: '/w', host: null }), ...more }).renderToolMsg({ role: 'tool', status, toolCallId: 'toolu_c', content: [{ type: 'tool_call', toolName: 'Bash', input: { command: 'ls' } }] }).innerHTML;
  const says = [cardOf({ fromFile: true }), cardOf({})].map((h) => [h.includes('no result yet'), h.includes('chat-spinner'), h.includes('running...')]); ok(J(says) === '[[true,false,false],[false,true,true]]', '…and on the card itself: «no result yet», and nothing spins; a chat\'s, whose program tells what runs, says that it runs', says);
  ok(of({ noResult: true }) === `${of({})} · no result yet` && of({ running: true }) === `${of({})} · running…`, 'a call without a result, folded: the file does not say that it runs, so its head does not either', [of({ noResult: true }), of({ running: true })]);
}
report();
