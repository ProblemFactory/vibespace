// A CHAT WINDOW WITHOUT A BROWSER, for the suites of the reader's place (test-chat-place, test-chat-picture): a stand-in list whose cards have heights (a card
// never drawn has the browser's estimate of 80 px while the estimates are on), a conversation, and a window over the REAL methods of src/lib/chat-view.js, on
// a clock of the suite's own. A suite says takeClock() once its modules are loaded: timers and frames run only when a leg lets the time go on.

// ── the clock ──
export const clock = { now: Date.UTC(2026, 11, 24), jobs: [], n: 0 };
export const later = (f, ms) => { const id = ++clock.n; clock.jobs.push({ id, at: clock.now + Math.max(0, Number(ms) || 0), f }); return id; };
export const run = (ms) => { const end = clock.now + ms; for (;;) { const next = clock.jobs.filter((j) => j.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!next) break; clock.jobs = clock.jobs.filter((j) => j !== next); clock.now = Math.max(clock.now, next.at); next.f(); } clock.now = end; };
export function takeClock() {
  globalThis.setTimeout = (f, ms, ...a) => later(() => f(...a), ms); globalThis.clearTimeout = (id) => { clock.jobs = clock.jobs.filter((j) => j.id !== id); };
  globalThis.requestAnimationFrame = (f) => later(f, 16); globalThis.cancelAnimationFrame = globalThis.clearTimeout;
  Date.now = () => clock.now;
  globalThis.window = globalThis.window || globalThis; globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
}

// ── the stand-in list: every box is counted from the heights above it ──
// a selector's one step: a tag, then classes, `[a-part]`, `[a-part="its value"]`, `:not(…)`
const PART = /\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]|:not\(([^()]+)\)/g, partOf = (el, name) => (name.startsWith('data-') ? el.dataset[name.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] : el[name]);
const fits = (el, one) => {
  const tag = /^[a-z]*/.exec(one)[0], rest = one.slice(tag.length); if (!one || rest.replace(PART, '')) throw new Error(`a selector this stand-in does not read: ${one}`);
  return (!tag || el.tag === tag) && [...rest.matchAll(PART)].every(([, cls, part, value, not]) => (cls ? el.classList.contains(cls) : not ? !fits(el, not) : value === undefined ? partOf(el, part) != null && partOf(el, part) !== false : String(partOf(el, part)) === value));
};
export class El {
  constructor(tag, h = 0, cls = '') { const on = this._on = new Set(); this.tag = tag; this.h = h; this.className = cls; this.children = []; this.parentNode = null; this.dataset = {}; this.style = {}; this.moved = 0; this.classList = { add: (...c) => c.forEach((x) => on.add(x)), remove: (...c) => c.forEach((x) => on.delete(x)), contains: (c) => on.has(c), toggle: (c, v = !on.has(c)) => { if (v) on.add(c); else on.delete(c); return v; } }; }
  get className() { return [...this._on].join(' '); }
  set className(v) { this._on.clear(); for (const c of String(v).split(' ')) if (c) this._on.add(c); }
  get list() { let n = this; while (n && !(n instanceof List)) n = n.parentNode; return n; }
  get isConnected() { return !!this.list; }
  get nextSibling() { const l = this.parentNode ? this.parentNode.children : []; return l[l.indexOf(this) + 1] || null; }
  get nextElementSibling() { return this.nextSibling; }
  get previousElementSibling() { const l = this.parentNode ? this.parentNode.children : []; return l[l.indexOf(this) - 1] || null; }
  out() { const up = this.parentNode; if (!up) return; up.children.splice(up.children.indexOf(this), 1); this.parentNode = null; this.moved++; if (up instanceof List) up.st = up.scrollTop; }   // a list that grows short gives way, as the browser's does
  remove() { this.out(); }
  setAttribute(k, v) { this[k] = String(v); }
  contains(n) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
  get lastElementChild() { return this.children.at(-1) || null; }
  get firstChild() { return this.children[0] || null; }
  get childElementCount() { return this.children.length; }
  insertBefore(el, at) { if (el.tag === '#pieces') { for (const c of [...el.children]) this.insertBefore(c, at); return el; } el.out(); el.parentNode = this; this.children.splice(at ? this.children.indexOf(at) : this.children.length, 0, el); return el; }
  appendChild(el) { return this.insertBefore(el, null); }
  replaceWith(el) { this.parentNode.insertBefore(el, this); this.out(); }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll(sel) { return this.all().filter((el) => sel.split(',').some((s) => { const own1 = /^\s*:scope > (\S+)\s*$/.exec(s); if (own1) return el.parentNode === this && fits(el, own1[1]); const way = s.trim().split(/\s+/), own = way.pop(); if (!fits(el, own)) return false; for (let up = el.parentNode; way.length && up; up = up.parentNode) if (fits(up, way.at(-1))) way.pop(); return !way.length; })); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  get offsetHeight() { const l = this.list; return !l || l.hidden || this._rawMsg?.gone || this.classList.contains('chat-run-collapsed') ? 0 : l.stable || this.seen ? this.h + (this.children.length ? this.querySelectorAll('details').reduce((n, d) => n + (d.open ? d.h : 0), 0) : 0) : 80; }
  get offsetParent() { return this.offsetHeight > 0 ? this.list : null; }
  get offsetTop() { const l = this.list; if (!l || !this.offsetHeight) return 0; let y = l.padTop; for (const c of l.children) { if (c === this) return y; y += c.offsetHeight; } return 0; }
  getClientRects() { return this.offsetHeight > 0 ? [{}] : []; }
  closest(sel) { for (let n = this; n && !(n instanceof List); n = n.parentNode) if (fits(n, sel)) return n; return null; }
  scrollIntoView() { const l = this.list; if (l) l.scrollTop = this.offsetTop - (l.clientHeight - this.offsetHeight) / 2; }
  getBoundingClientRect() { const top = this.list ? this.list.y + this.offsetTop - this.list.scrollTop : 0; return { top, bottom: top + this.offsetHeight, height: this.offsetHeight }; }
}
export class List extends El {
  constructor(box) {
    super('div'); this.box = box; this.st = 0; this.y = 100; this.hidden = false;
    const list = this, pad = { paddingTop: '', paddingBottom: '' }, side = (k) => ({ get: () => pad[k], set: (v) => { pad[k] = v; list.st = list.scrollTop; } });   // less room: a list that grows short gives way
    this.style = Object.defineProperties({}, { paddingTop: side('paddingTop'), paddingBottom: side('paddingBottom') });
  }
  get padTop() { return parseFloat(this.style.paddingTop) || 0; }
  getBoundingClientRect() { return { top: this.y, bottom: this.y + this.clientHeight, height: this.clientHeight }; }
  dispatchEvent(e) { if (e.type === 'scroll') this.onscroll?.(); return true; }
  get stable() { return this.box.classList.contains('chat-no-content-visibility'); }
  get clientHeight() { return this.hidden ? 0 : 600; }
  get scrollHeight() { return this.children.reduce((n, c) => n + c.offsetHeight, this.padTop + (parseFloat(this.style.paddingBottom) || 0)); }
  get scrollTop() { return this.hidden ? 0 : Math.max(0, Math.min(this.st, this.scrollHeight - this.clientHeight)); }
  set scrollTop(v) { if (!this.hidden) { const was = this.scrollTop; this.st = v; this.st = this.scrollTop; if (this.st !== was) later(() => this.onscroll?.(), 1); } }
}

/** the page's own two makers of elements, for a suite whose cards come through the product's roads of paging */
export const maker = { createElement: (tag) => new El(tag), createDocumentFragment: () => new El('#pieces') };

// ── a conversation: line i of its file. `keys`: how its cards are named; `clockOff`: how far the clock that read it is from the file's ──
export const T0 = Date.UTC(2026, 11, 23, 9), words = (i) => `line ${i}: what was said there about the harbour and the ${i % 7} boats`;
export const talk = (n, { keys = 'u', clockOff = 0, odd = {} } = {}) => Array.from({ length: n }, (_, i) => ({
  id: keys === 'u' ? `win:u:rec-${i}` : `win:h:x${i}:${words(i).length}`, role: i % 2 ? 'assistant' : 'user', content: [{ type: 'text', text: words(i) }], ts: T0 + i * 60000 + clockOff, h: 60 + (i * 37) % 200, line: i, ...(odd[i] || {}),
}));
export const slab = (conv, epoch, more = {}) => ({ messages: conv.slice(-50).map((m) => ({ ...m })), totalCount: conv.length, isStreaming: false, normEpoch: epoch, ...more });

/** a window over the real methods. `steps`: a run of cards that fold into one head stands where a card's `step` is true */
export const windowOf = (Of, over = {}) => {
  const box = new El('div', 0, over._readOnly ? 'chat-no-content-visibility' : ''), list = new List(box), seen = { said: [], traces: [], asks: 0, errors: [] };
  const v = Object.assign(Object.create(Of.prototype), {
    sessionId: 'win', _container: box, _messageList: list, _messages: [], _elements: new Map(), _renderedMsgIds: new Set(), _canPaginate: true, _readOnly: false, _historyStatus: null, _pinned: true, _loading: false, _teleported: false, _suspended: false, _newMsgCount: 0, _windowStart: 0, _windowEnd: 0, _total: 0,
    _runs: [], _runExpanded: new WeakSet(), _runStickyOpen: new WeakSet(), _scrollBtn: { classList: box.classList, textContent: '' }, _chatMinimap: { setViewport() { }, setVisibleTsRange() { }, render() { }, rekeyTurn() { } }, _renderers: { appendSystem() { return null; }, renderHelperAsks() { } }, app: null,
    _trace(tag, more) { seen.traces.push([tag, more]); }, _toListPx: (d) => d, _gapQueryBase: () => null,
    _showHistoryStatus(text, o = {}) { seen.said.push(text); this._historyStatus = { isConnected: true, text, dataset: { kind: o.kind || 'info' }, retry: o.retry || null }; this._historyStatusAbout = o.about || null; clearTimeout(this._historyStatusTimer); if (o.autoHideMs) this._historyStatusTimer = setTimeout(() => this._hideHistoryStatus(), o.autoHideMs); }, _hideHistoryStatus() { this._historyStatus = this._historyStatusAbout = null; },
    _onCreateMessage(m) {
      if (this._renderedMsgIds.has(m.id)) return; this._renderedMsgIds.add(m.id); this._messages.push(m); if (!this._loadingHistory) { this._total++; this._windowEnd++; }
      const el = new El('div', m.h || 90, 'chat-msg'); el._rawMsg = m; el.dataset.msgId = m.id; el.dataset.ts = String(m.ts);
      for (const cls of m.parts || []) el.appendChild(Object.assign(new El('details', 40, cls), { open: false }));   // a card's own parts, by their kind
      if (m.permission && !m.permission.resolved) { const ask = el.appendChild(new El('div', 0, 'chat-permission-inline')); ask.dataset.requestId = m.permission.requestId; Object.assign(ask.appendChild(new El('form', 0, 'chat-ask-form')), { value: '' }); }
      this._elements.set(m.id, list.appendChild(el));
      clearTimeout(this._passSoon); this._passSoon = setTimeout(() => this._updateRuns(), 180); if (this._pinned && !this._loadingHistory) this._scrollToBottom();
    },
    _updateRuns() {   // the pass over the runs: every head is made anew, and what is read stays where it is
      const st = list.scrollTop, still = this._pinned ? null : list.children.find((c) => c.dataset.msgId && c.offsetHeight > 0 && c.offsetTop + c.offsetHeight > st), at = still ? still.offsetTop - st : 0;
      for (const r of this._runs) r.header.remove();
      for (const el of list.children) el.classList.remove('chat-run-collapsed');
      this._runs = []; let members = [];
      const close = () => { if (members.length > 1) { const header = new El('div', 30, 'chat-run-header'), r = { header, members, open: false }; list.insertBefore(header, members[0]); this._runs.push(r); r.kept = members.some((el) => this._runExpanded.has(el)); r.sticky = members.some((el) => this._runStickyOpen.has(el)); } members = []; };
      for (const el of [...list.children]) if (el._rawMsg?.step) members.push(el); else close();
      close();
      this._runs.forEach((r, k) => this._setRunOpen(r, r.kept && (r.sticky || !this._pinned || k === this._runs.length - 1)));   // one that follows its end closes every run but the last, unless a person opened it to stay
      if (still && still.offsetHeight > 0) list.scrollTop = still.offsetTop - at; else if (this._pinned) list.scrollTop = st;   // (the browser lays out behind the pass: its heads were never gone)
    },
    _setRunOpen(r, open) { r.open = open; for (const el of r.members) { if (open) this._runExpanded.add(el); else this._runExpanded.delete(el); el.classList.toggle('chat-run-collapsed', !open); } },
    ...Object.fromEntries(['_probeTurns', '_applyLiveMeta', '_redrawKeptLines', '_syncReviewAvailability', '_scheduleAttachFill', '_settleStruck', '_stopGapSettle', '_noHole', '_syncScrollBtn', '_applyElementMarks', '_patchChipOn', '_updateRunBar', '_scheduleRunBar', '_tickCollab', '_scheduleAxSync', '_askOwedChips', '_showAsks', '_sayShown', '_chooseAim', '_clearWheelCarry', '_forgetResident'].map((k) => [k, function () { }])),
    ...over,
  });
  list.onscroll = () => {   // chat-view.js's own listener, as far as it bears on the place: §2's last leg reads that it is so there
    v._placeSoon?.(); if (v._suspended || v._programmaticScroll || clock.now < (v._resumeSettleUntil || 0)) return;
    v._setPinned(v._atLiveTail(list.scrollTop, list.scrollHeight, list.clientHeight), 'scroll');
  };
  const paint = () => { if (list.hidden) return; let t = list.padTop - list.scrollTop; for (const c of list.children) { const h = c.offsetHeight; if (h > 0 && t < 600 && t + h > 0) c.seen = true; t += h; } };   // what is in the view is drawn, and has its height from then on
  const w = { v, list, seen, paint, go: (ms) => { for (let t = 0; t < ms; t += 16) { run(16); paint(); } return w; },
    wheel: (to) => { v._notePositioning('wheel'); list.scrollTop = to; return w.go(400); },   // the person's own scroll, and the moment after it
    card: (line) => v._elements.get((v._messages.find((m) => m.line === line) || {}).id) || null,
    stand: (line, px) => w.wheel((w.card(line) ? w.card(line).offsetTop : 0) - px).wheel(w.card(line).offsetTop - px),   // twice: the first look at a card gives it its height
    at: (line) => { const el = w.card(line); return !el || list.hidden || !el.offsetHeight ? null : Math.round(el.offsetTop - list.scrollTop); },
    end: () => list.scrollHeight - list.scrollTop - list.clientHeight < 2, traced: (tag) => seen.traces.filter(([x]) => x === tag).length, hide: (box = false) => { if (!box) { list.hidden = true; list.st = 0; } v.setHidden(box ? 'desktop' : 'tab', true); return w; }, show: (box = false) => { list.hidden = false; v.setHidden(box ? 'desktop' : 'tab', false); return w; } };
  return w;
};
export const opened = (Of, conv, over) => { const w = windowOf(Of, over); w.v.loadHistory(slab(conv, 1).messages, conv.length, false, { normEpoch: 1 }); return w.go(3000); };
export const LOST = 'This window lost its place in the history, so it is drawn again from the newest messages.';
export const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 2;
