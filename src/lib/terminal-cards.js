// THE TWO FACES OF A CLAUDE TERMINAL'S WINDOW: CARDS AND TERMINAL (row B-1c52, 主开发 r18332 / r18337) ⇒ kb-file-structure «THE CARDS OF A LIVE TERMINAL: THE WINDOW's HALF».
//
// The window's one session stays its TerminalSession (`app.sessions`): whoever asks the window for a chat finds none. This is held BY that session (`term.cards`) and is in no list. The cards are a
// read-only ChatView in a pane over the terminal; the terminal stays laid out beneath it, so a change of face sends no size, no key and no word to the program.
//   · WHICH FACE: a press, or the window's menu. Each browser keeps the face of each terminal by itself (`vibespace.terminalFace`); one never chosen is Terminal. A press in For you that is answered
//     on the terminal's own screen turns its window to Terminal and leaves what is kept as it was (landOnTerminal).
//   · WHAT THE PANE HOLDS is the hub's (src/server/terminal-cards.js). It is asked for while the Cards face can be seen: this face, this window on show, this tab in front, a socket. Each ask has a
//     number and only the newest one's answers count. One that comes back names the last edit it has and is sent what came after it, so its reader stays where they read. The hiders of one pass
//     are heard before anything is asked, and nothing is asked while the page still lays its windows out: a window behind another asks for nothing. A machine that is not looked at for a window
//     nobody opened (`held`) is looked at once the person acts in it.
//   · ANOTHER CONVERSATION (/clear, a branch, /resume inside) comes as another list under another id: another ChatView. While the hub asks which one runs, the old cards are dimmed.
//   · THE KEYS: on the Cards face everything beneath the pane is `inert`: no key, no paste and no press reaches the terminal, and none of it is read out. Back on Terminal it has the keys again.
import { t, tc } from './i18n.js';
import { UI_ICONS } from './icons.js';
import { ATTACH_CAPS } from './ws.js';
import { ChatView } from './chat-view.js';
import { whenOn } from './owner-facts.js';
import { asksByItself, itselfWord, owe } from './late-focus.js';
import { stripCwdHostLabel } from './utils.js';
import { registerCommand, registerMenuItem } from './contributions.js';
import { agentUpdateDoor } from './agent-update-door.js';   // «Update its agent…» beside the words that say a machine's agent is too old
import { capsOf } from '../backend-caps.js';   // which programs keep their conversation in a file it can follow: their caps row, never an id

const KEPT = 'vibespace.terminalFace', KEPT_MAX = 100;
const keptIds = () => { try { const ids = JSON.parse(localStorage.getItem(KEPT) || '[]'); return Array.isArray(ids) ? ids.filter((x) => typeof x === 'string') : []; } catch { return []; } };
const OTHER = '|terminal';   // …of a window whose own face is Cards: that its person chose Terminal
/** `own` = the face of a window nobody chose one for: Terminal, and Cards where one writes under them (src/lib/interactive-window.js) */
export const keptFace = (id, own = 'terminal') => { const ids = keptIds(); return ids.includes(id) ? 'cards' : own === 'cards' && !ids.includes(id + OTHER) ? 'cards' : 'terminal'; };
/** the terminals this browser shows as Cards, the newest last: one put back to Terminal leaves the list */
export function keepFace(id, face, own = 'terminal') { const ids = keptIds().filter((x) => x !== id && x !== id + OTHER); if (face !== own) ids.push(face === 'cards' ? id : id + OTHER); try { localStorage.setItem(KEPT, JSON.stringify(ids.slice(-KEPT_MAX))); } catch { /* no store here: the face lasts as long as the page */ } }

/** the hub's words that speak of a list this page holds */
const OF_A_LIST = new Set(['live', 'held', 'away', 'later', 'read', 'fault']);
/** WHAT IS SAID, in the hub's word `s` → { line: under the cards, again: with a press that looks again, note: in the pane's middle where no cards stand }. PURE.
 *  `host`: the machine's name · `time`: when the cards were true last · `cards`: are there any · `off`: this page has no connection · `editor`: the program waits for a text, in an editor under the cards · `fact`: what
 *  the window has to say of its program (src/lib/interactive-window.js). Each is said where the line would only say where to write; one that is `urgent`
 *  (somebody is asked) goes before everything but an end */
export function faceWords(s, { host = '', time = '', cards = false, off = false, editor = false, fact = '', urgent = false, box = false } = {}) {
  const now = s && s.now; if (box) { const w = faceWords(s, { host, time, cards, off, editor, fact, urgent }), own = [t('You write in the terminal.'), t('These cards follow the conversation. You write in the terminal.')]; return own.includes(w.line) ? { ...w, line: '' } : w; }   // (one writes under these cards)
  const early = !now || s.why === 'starting';   // ('starting': the hub began anew, and this terminal is on its way back)
  const plain = early ? !cards && !now : now === 'live' || (now === 'none' && s.why !== 'gone'), edits = editor && plain;
  if (!off && (edits || (fact && (plain || (urgent && !(now === 'none' && s.why === 'gone')))))) { const w = faceWords(s, { host, time, cards }); return { line: edits ? t('An editor is open in the terminal, and the program waits for it.') : fact, again: w.again, note: w.note }; }
  if (off) return { line: t('Not connected to VibeSpace. The cards go on once it is back.') };
  if (now === 'changing' && s.why === 'unread') return cards ? { line: t('These cards are from {time}. They go on once VibeSpace has started again and can read this conversation.', { time }) }
    : { line: '', note: t('The cards come once VibeSpace has started again and can read this conversation.') };   // (why, and that nothing typed is sent, stands above the screen: src/lib/terminal.js _notRead)
  if (early) return cards ? { line: t('Loading messages…') } : { line: now ? '' : t('You write in the terminal.'), note: t('Loading messages…') };   // (what is typed is not sent before it is back: src/lib/terminal.js _notRead)
  if (now === 'changing') return { line: t('This terminal is changing its conversation…'), note: cards ? null : t('Loading messages…') };
  if (now === 'none' && s.why === 'gone') return cards ? { line: s.unread ? t('This session has ended. These cards are from {time}.', { time }) : t('This session has ended. The cards show this conversation to its end.'), again: !!s.look }   // (`look`: its file could not be read to the end, and a press tries again)
    : { line: s.look ? t('VibeSpace could not read this conversation.') : '', again: !!s.look, note: t('This session has ended.') };
  if (now === 'none') return { line: t('You write in the terminal.'), note: s.why === 'ssh' ? t('VibeSpace cannot ask {host} which conversation a terminal runs, so there are no cards here. Pair the machine to get them.', { host })
    : s.why === 'no-procfs' ? t('On {host} VibeSpace cannot tell which conversation a terminal runs, so there are no cards here. A chat there shows its conversation.', { host })
    : s.why === 'agent-older' ? t('The VibeSpace agent on {host} is older than this version, so there are no cards here. Reconnect the machine to upgrade it.', { host })
    : s.why === 'not-held' ? t('The connection to {host} was interrupted, and VibeSpace no longer knows which conversation this terminal runs. A new terminal there shows its cards again.', { host })
    : s.why === 'not-yet' ? t('This terminal has no conversation yet. The cards begin with your first message.') : t('VibeSpace cannot tell now which conversation this terminal runs, so it shows no cards. They come back once it can.') };
  const note = cards ? null : ['fault', 'held', 'awaiting', 'away', 'later'].includes(now) ? '' : t("No messages in this session's transcript yet.");
  if (now === 'fault') return { line: !cards ? t('VibeSpace could not read this conversation.') : s.why === 'apart' ? t('At each look VibeSpace found another file for this conversation, so these cards do not go on. They are from {time}.', { time }) : t('VibeSpace cannot read this conversation any more. These cards are from {time}.', { time }), again: true, note };
  if (now === 'awaiting') return { line: cards ? t('To look at {host} by itself, VibeSpace waits for your yes in “For you”. These cards are from {time}.', { host, time }) : t('To look at {host} by itself, VibeSpace waits for your yes in “For you”.', { host }), again: true, note };
  if (now === 'held') return { line: cards ? t('VibeSpace does not look at {host} by itself now. These cards are from {time}.', { host, time }) : t('VibeSpace does not look at {host} by itself now.', { host }), again: true, note };
  if (now === 'away') return { line: cards ? t('{host} does not answer. These cards are from {time}.', { host, time }) : t('{host} does not answer.', { host }), again: true, note };
  if (now === 'later' && s.kind === 'ssh') return { line: cards ? t('This conversation is long, and its newest part can be fetched from {host} in a few minutes. These cards are from {time}.', { host, time }) : t('VibeSpace could not read this conversation.'), again: true, note };   // (no clock looks there: a press does)
  if (now === 'later') return { line: cards ? t('This conversation is long, and its newest part is fetched from {host} a little later. These cards are from {time}.', { host, time }) : t('This conversation is long, and its newest part is fetched from {host} a little later.', { host }), note };   // (no press: it would change nothing)
  if (now === 'read') return { line: t('Read from {host} at {time}. What happens there after that, a /clear too, is not seen from here.', { host, time }), again: true, note };
  if (s.blind) return { line: s.kind === 'paired' ? t('These cards come from {host} some seconds later. A /clear there is not seen from here.', { host }) : t('These cards follow this conversation. VibeSpace cannot see a /clear on this computer.'), note };
  return { line: s.kind === 'paired' ? t('These cards come from {host} some seconds later. You write in the terminal.', { host }) : t('These cards follow the conversation. You write in the terminal.'), note };
}

const el = (tag, cls, more = {}) => Object.assign(document.createElement(tag), { className: cls }, more);
let asks = 0;   // this page's rising count of asks

export class TerminalCards {
  constructor(term, app) {
    this.term = term; this.app = app; this.ws = term.ws; this.winInfo = term.winInfo; this.id = term.sessionId;
    this.face = 'terminal'; this.own = typeof term.foot === 'function' ? 'cards' : 'terminal';
    this.hidden = new Set();   // what hides the window (src/lib/view-visibility.js), told by the window manager
    this.looking = false; this.askId = null; this.asking = false; this.itself = false; this.due = false;
    this.gap = false; this.trueAt = 0; this.left = false;   // an edit never came, and no whole list since · when these cards were true last · nothing was heard since they were let go
    this.oldDoor = this._old = null;   // the button that leads to an old agent's update, and of which machine
    this._laid = Promise.resolve(app.ready).catch(() => { });   // the page's windows stand where they belong (none of them asks before that)
    this.view = null; this.of = null; this.state = null;   // the cards · whose they are { conv, host, kind } · the hub's last word
    this.seq = null; this.epoch = null;   // the last edit this page has, and of which drawing
    this._doors = new Set(); this._inert = new Set();
    this._ctl = new AbortController();
    this._hear = (m) => this._frame(m); this._link = () => { this._sync(); this._paint(); };
    this.ws.onGlobal(this._hear); this.ws.onStateChange(this._link);
    document.addEventListener('visibilitychange', () => this._sync(), { signal: this._ctl.signal });
    this.winInfo.titleBar?.querySelector('.window-controls')?.prepend(this._switch());
    this.winInfo._tabDoor = () => this.door();   // in a group its own title bar is not drawn: its tab has the door (tab-group.js)
    if (this.winInfo._tabChain) app.wm?._renderTabBar?.(this.winInfo._tabChain);
  }

  // ── the face ──
  /** a press, or what this browser kept */
  show(face, { press = false } = {}) {
    if (this.over || face === this.face || (face !== 'cards' && face !== 'terminal')) return;
    this.face = face; if (press) keepFace(this.id, face, this.own);
    if (face === 'cards') { this.app.wm?.syncHiddenViews?.(); if (!this.pane) this._build(); this.pane.hidden = false; this._cover(); this.view?.setHidden('face', false); }
    else { this.view?.setHidden('face', true); this.pane.hidden = true; this._uncover(); }
    this.term.look?.(); this._sync(); this._paint();   // (a screen that is asked for as the cards are: interactive-window.js)
    if (press && !this.hidden.size) this.term.focus();   // (from the task bar's menu of a window nobody sees: it is not seen by that)
    this.app._mobileNav?.updateTitle?.();
  }
  turn() { this.show(this.face === 'cards' ? 'terminal' : 'cards', { press: true }); }
  /** the cards on show (the phone's magnifier searches in them), or null */
  shown() { return this.face === 'cards' ? this.view : null; }
  /** the title bar's two halves */
  _switch() {
    const box = this._seg = el('div', 'term-face'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', t('What this window shows'));
    for (const [face, icon, word] of [['cards', UI_ICONS.chat, t('Cards')], ['terminal', UI_ICONS.terminal, t('Terminal')]]) {
      const b = el('button', 'term-face-btn', { type: 'button', innerHTML: icon, title: word }); b.dataset.face = face; b.append(el('span', '', { textContent: word }));
      b.onclick = (e) => { e.stopPropagation(); this.show(face, { press: true }); };
      box.append(b); this._doors.add(b);
    }
    this._paintDoors();
    return box;
  }
  /** one button that goes to the other face: a tab's (its press never switches, drags or maximizes the group) */
  door() {
    const b = el('button', 'tab-door term-face-door'); b.type = 'button'; b.dataset.face = 'other';
    b.onmousedown = b.ondblclick = (e) => e.stopPropagation();
    b.onclick = (e) => { e.stopPropagation(); this.turn(); };
    for (const x of this._doors) if (!x.isConnected && x.dataset.face === 'other') this._doors.delete(x);
    this._doors.add(b); this._paintDoors(); return b;
  }
  _paintDoors() {
    for (const b of this._doors) {
      if (b.dataset.face === 'other') this.wear(b); else b.setAttribute('aria-pressed', String(b.dataset.face === this.face));
    }
  }
  /** a button that goes to the other face says which one that is */
  wear(b) { const cards = this.face === 'cards', word = cards ? t('Show the terminal') : t('Show the cards'); b.innerHTML = cards ? UI_ICONS.terminal : UI_ICONS.chat; b.title = word; b.setAttribute('aria-label', word); }

  // ── the pane ──
  _build() {
    const pane = this.pane = el('div', 'term-cards', { tabIndex: -1, hidden: true }); pane.setAttribute('role', 'region'); pane.setAttribute('aria-label', t('Cards'));
    this.body = el('div', 'term-cards-body');
    this.note = el('div', 'term-cards-note'); this.body.append(this.note);
    this.line = el('div', 'term-cards-line'); this.words = el('span', 'term-cards-words'); this.words.setAttribute('role', 'status');
    this.againBtn = el('button', 'term-standing-btn secondary', { type: 'button', textContent: t('Look again') }); this.againBtn.onclick = () => { this.ask({ again: true }); };
    this.goBtn = el('button', 'term-standing-btn', { type: 'button', textContent: this.term.foot ? tc('interactive', 'Go to the terminal') : t('Go to the terminal') }); this.goBtn.onclick = () => this.show('terminal', { press: true });
    this.line.append(this.words, this.againBtn, this.goBtn);
    const foot = this.term.foot?.(); if (foot) pane.append(this.body, foot.asks, this.line, foot.box); else pane.append(this.body, this.line);
    // Ctrl+F searches in the cards wherever in the pane the keys are; a file dropped on it goes nowhere, or by its path into the box under the cards (left to the browser it would open in the page's place). Said to go nowhere it is no drop at all to a browser: only where the terminal has no door for one
    pane.addEventListener('keydown', (e) => { if (!e.defaultPrevented && (e.ctrlKey || e.metaKey) && e.key === 'f' && this.view?._search) { e.preventDefault(); this.view._search.open(); } });
    pane.addEventListener('dragover', (e) => { e.preventDefault(); if (e.dataTransfer && !this.term.drop) e.dataTransfer.dropEffect = 'none'; }); pane.addEventListener('drop', (e) => { e.preventDefault(); this.term.drop?.(e); });
    this.winInfo.content.append(pane);
    // it covers the terminal and what stands in it, and begins where the terminal's screen begins: below every line the window has above it, however many and whoever draws them (what the window says of its conversation, what waits
    // for the one before: window-standing-view.js). Each of them takes its room from the screen, so the screen's own size tells that one came, grew or went
    this._ro = new ResizeObserver(() => this._place()); this._mo = new MutationObserver(() => { if (this.face === 'cards') this._cover(); this._paint(); });
    this._mo.observe(this.winInfo.content, { childList: true });
    const screen = this._screen = this.winInfo.content.querySelector('.terminal-container'); if (screen) this._ro.observe(screen); if (screen) this._mo.observe(screen, { childList: true });   // (what lies over the screen while an editor is open goes with the editor's word, also where its pane stays: external-editor.js)
  }
  _place() { const top = `${this._screen?.offsetTop || 0}px`; if (this.pane.style.top !== top) this.pane.style.top = top; }
  /** everything beneath the pane takes no key, no press and no paste, whatever comes into the window later */
  _cover() { for (const x of this.winInfo.content.children) if (x !== this.pane && !x.inert && !x.matches('.term-standing-bar, .window-fill-panel')) { x.inert = true; this._inert.add(x); } }
  _uncover() { for (const x of this._inert) x.inert = false; this._inert.clear(); }
  /** the pane has the keys: they move the cards (and Ctrl+F searches in them) */
  focus() { if (!this.pane || this.pane.contains(document.activeElement)) return; this.pane.focus({ preventScroll: true }); this._keys(); }
  /** …and the cards have them from the pane once they are drawn AND shown: what is hidden takes no key (the cards of a conversation that is not known to run here yet are, in a terminal's first seconds) */
  _keys() { if (this.pane && document.activeElement === this.pane) this.view?._messageList.focus({ preventScroll: true }); }
  setHidden(reason, on) { if (on) this.hidden.add(reason); else this.hidden.delete(reason); this.view?.setHidden(reason, on); this._sync(); }
  setFontSize(px) { this.view?._applyFontSize?.(px); }

  // ── what it asks the hub for ──
  /** asked for while it can be seen, and let go when it cannot */
  _seen() { return !this.over && this.face === 'cards' && !this.hidden.size && document.visibilityState !== 'hidden' && this.ws.connected === true; }
  _sync() {
    if (this._seen()) { if (!this.looking && !this.due) { this.due = true; this._laid.then(() => { if (this.due && this._seen()) { this.looking = true; this.ask(); } this.due = false; }); } return; }
    this.due = false; if (!this.looking) return;
    this.looking = this.asking = false; this.askId = null; this._mark(); this.left = true;   // (an answer that comes now is of an ask that is over)
    if (this.ws.connected) this.ws.send({ type: 'terminal-cards', terminal: this.id, on: false });
  }
  /** the cards that stand were true until now, or until when the hub said */
  _mark() { const s = this.state; if (s?.now === 'live') { if (!this.left) this.trueAt = Date.now(); } else if (s?.at) this.trueAt = s.at; }
  /** what came after the last edit this page has, or the newest part where one is missing · `again`: the file is to be read anew, by a press */
  ask({ again = false } = {}) {
    if (!this.looking) return;
    const v = this.view, has = !again && !this.gap && !!v && !v._seqPoisoned && this.epoch != null && this.seq != null;
    this.askId = ++asks; this.asking = true; this.itself = !again && asksByItself(this.winInfo, this.app);
    this.ws.send({ type: 'terminal-cards', terminal: this.id, on: true, askId: this.askId, caps: ATTACH_CAPS, ...(again ? { again: true } : {}), ...(has ? { sinceSeq: this.seq, sinceEpoch: this.epoch } : {}), ...itselfWord(this.itself) });
    if (again) this._paint();
  }
  _frame(m) {
    if (m.terminal === this.id && (m.type === 'attached' || m.type === 'terminal-cards')) {
      if (this.over || m.askId !== this.askId) return;   // of an ask that is over
      this.asking = false;
      if (m.type === 'attached') this._take(m); else this._heard(m);
    } else if (this.view && m.sessionId === this.view.sessionId) {
      if (m.type === 'lagged') this.ask();
      else if (m.type === 'msg') {   // (the view draws it by its own handler)
        const next = m.seq === this.seq + 1; this.seq = m.seq;
        if (!next) { this.gap = true; if (!this.asking) this.ask(); }   // one is missing: the newest part again, now or with the next ask (an ask that is out: _take)
        if (this.note.textContent) queueMicrotask(() => this._paint());   // the first card came
      }
    }
  }
  _heard(m) {
    if (m.conv && this.of && m.conv !== this.of.conv) { this._letGo(); this.of = { ...this.of, conv: m.conv }; }   // it speaks of another conversation than these cards: its own come with its list
    if (OF_A_LIST.has(m.now) && m.now !== 'fault' && !this.view) { this.ask(); return; }   // it speaks of cards this page does not have
    this._now({ ...m, kind: this.of?.kind, host: m.host || this.of?.host });
  }
  /** the hub's newest word. A machine that was not looked at because nobody opened this window: the person's first act in it looks (late-focus.js owe) */
  _now(state) {
    const unlooked = () => this.state?.now === 'held' || this.state?.now === 'awaiting' || !!this.state?.look;
    this._mark(); this.left = false; this.state = state;
    if (this.itself && unlooked()) { this.itself = false; owe(this.winInfo, 'cards', () => { if (unlooked()) this.ask({ again: true }); }); }
    this._paint();
  }
  /** THE CARDS: the first time, those of another conversation, the same ones drawn anew, or what came while this page was away */
  _take(m) {
    const held = m.slab === 'held' && Array.isArray(m.replay);
    if (this.view && this.view.sessionId !== m.sessionId) this._letGo();
    if (held && (!this.view || this.gap)) { this.ask(); return; }   // (an edit came over a gap that this answer, counted from its ask, would not fill)
    this.gap = false;
    this.of = { conv: m.conv, host: m.host || null, kind: m.kind }; this.seq = m.opSeq; this.epoch = m.normEpoch;
    const v = this.view, list = m.messages || [], unread = !!m.historyNotLoaded || m.state?.now === 'fault', notLooked = m.state?.now === 'held';   // (held back: the line below says so, no fault)
    if (held) v._applyHeldResume(m);
    else if (!v) this._draw(m, list);
    else if (list.length || !unread) { v._reopenForce = true; if (!v._reloadViewSlab(m)) v._noteResidentMark(m); v._normEpoch = m.normEpoch; v._applyLiveMeta({ opSeq: m.opSeq, normEpoch: m.normEpoch }); }
    else this.epoch = null;   // it could not be read again: the cards that stand are kept, and the next ask is for all of it
    if (!held && !(notLooked && m.historyNotLoaded)) { if (m.historyNotLoaded) this.view._sayHistoryNotLoaded(m.historyNotLoaded, { info: m.historyNotLoadedInfo || null }); else this.view._historyLoadedNow(m); this.view._residentMovedFor = null; }
    this._now({ ...m.state, ...(!m.historyNotLoaded || notLooked ? {} : m.state?.now === 'none' ? { unread: true, look: true } : { now: 'fault' }), kind: m.kind, host: m.host });
  }
  _draw(m, list) {
    const v = this.view = new ChatView(this.winInfo, this.ws, m.sessionId, this.app, { readOnly: true, cards: { pane: this.body, ids: () => this._ids(), again: () => this.ask() } });
    for (const r of this.hidden) v.setHidden(r, true);
    if (this.face !== 'cards') v.setHidden('face', true);
    v._noteResidentMark(m);
    if (list.length) v.loadHistory(list, m.totalCount, false, { chatStatus: m.chatStatus, opSeq: m.opSeq, normEpoch: m.normEpoch }); else { v._normEpoch = m.normEpoch; v._applyLiveMeta({ opSeq: m.opSeq, normEpoch: m.normEpoch }); }
    this.app._mobileNav?.updateTitle?.();
  }
  _letGo() {
    const v = this.view, keys = !!v && v._container.contains(document.activeElement); this.view = null; this.seq = this.epoch = null; if (v) { v.dispose(); v._container.remove(); }
    if (keys && this.pane) this.pane.focus({ preventScroll: true });   // (the next cards take them from there)
  }
  /** whose cards they are: a View History window's ids, of the conversation the hub says */
  _ids() { const { conv = null, host = null } = this.of || {}; return { backend: 'claude', backendSessionId: conv, claudeId: conv, cwd: stripCwdHostLabel(this.winInfo._openSpec?.cwd || this.winInfo.cwd || ''), host }; }

  // ── what it says ──
  _paint() {
    this._paintDoors();
    if (!this.pane) return;
    const said = this.state, s = this.term._unread && (!said || said.now === 'live') ? { ...said, now: 'changing', why: 'starting' } : said;   // (the hub has begun anew and has not read this terminal, and its word on the cards is not here yet: nothing says to write in it)
    const host = s?.host ? this.app._hostLabel?.(s.host) || s.host : '', bare = s?.now === 'none' && s.why !== 'gone', cards = !!this.view?._total;
    const at = s?.at || this.trueAt, w = faceWords(s, { host, time: at ? whenOn(this.app, at, { now: Date.now() }) : '', cards, off: this.ws.connected !== true, editor: !!this.winInfo._editorState, ...this.term.fact?.() });
    if (bare && this.view?._container.contains(document.activeElement)) this.pane.focus({ preventScroll: true });   // (the cards are hidden now)
    this.pane.dataset.now = s?.why === 'unread' ? 'unread' : s?.now || 'asking'; this.pane.classList.toggle('term-cards-none', bare);   // none of a conversation that is not known to run here
    this._keys();
    if (this.words.textContent !== w.line) this.words.textContent = w.line;
    if (this.term.foot) this.line.hidden = !w.line && !w.again; this.againBtn.hidden = !w.again; if (this.asking) this.againBtn.disabled = true; else this.againBtn.disabled = false;   // (a look that is out)
    const old = bare && s.why === 'agent-older' ? s.host || '' : null;   // that machine's old agent: the way to its update
    if (old !== this._old) { this._old = old; this.oldDoor?.remove(); this.oldDoor = old === null ? null : agentUpdateDoor(old, { cls: 'term-standing-btn secondary agent-update-door', app: this.app }); if (this.oldDoor) this.line.append(this.oldDoor); }
    const note = bare || !cards ? w.note || '' : ''; if (this.note.textContent !== note) this.note.textContent = note;
    this._place();
  }

  dispose() {
    if (this.over) return;
    this.over = true; this._sync(); this._ctl.abort(); this.ws.offGlobal(this._hear); this.ws.offStateChange(this._link);
    this._ro?.disconnect(); this._mo?.disconnect(); this._letGo(); this._uncover(); this.pane?.remove(); this._seg.remove(); this._doors.clear(); this.winInfo._tabDoor = null;
  }
}

/** THE FACES OF A TERMINAL WHOSE PROGRAM KEEPS ITS CONVERSATION IN A FILE (src/lib/session-lifecycle.js _wireTerminalWindow): given once it is the window's session */
export function giveFaces(term, app, backend) {
  const { until = 0, call } = sentTo.get(term.sessionId) || {}; sentTo.delete(term.sessionId);
  if (capsOf(backend).terminalRecord !== true) return;
  term.cards = new TerminalCards(term, app); if (keptFace(term.sessionId, term.cards.own) === 'cards' && (!(until > Date.now()) || term.sentToAsk)) term.cards.show('cards'); if (until > Date.now()) term.sentToAsk?.(call);
  app._mobileNav?.updateTitle?.();
}

const SENT_MS = 60 * 1000, sentTo = new Map();   // a terminal whose window is not here yet → { until: when it comes as Terminal, call: the ask it was opened for }
/** THE PERSON IS SENT TO WHAT STANDS ON THE TERMINAL'S OWN SCREEN (a For-you item that is answered there: src/lib/user-todos-actions.js jump, by app.landOnTerminal). Its window shows the terminal: now, or as it comes, where it is
 *  opened by that press or stands on a desktop this page has not laid out yet. `call` = the number of the ask, null: what stands there has none. It is no choice of a face: what this browser keeps for that terminal stays, and stands again the next time its window is opened */
export function landOnTerminal(app, id, call = null) {
  let here = false; for (const term of app.sessions.values()) if (term && term.sessionId === id) { here = true; if (term.interactive) term.sentToAsk(call); else term.cards?.show('terminal'); }
  if (here) sentTo.delete(id); else sentTo.set(id, { until: Date.now() + SENT_MS, call });
}

/** the two faces of the window a menu is of (of a group's own menu: the tab on show), or null */
const facesOf = (c) => { const ch = c.group ? c.win?._tabChain : null; return c.app?.sessions?.get(ch ? ch.tabs[ch.active] : c.id)?.cards || null; };
registerCommand({ id: 'window.terminalFace', title: (c) => (facesOf(c)?.face === 'cards' ? t('Show the terminal') : t('Show the cards')), run: (c) => facesOf(c)?.turn() });
registerMenuItem({ menu: 'window', group: '1_window', order: 25, id: 'window/terminal-face', command: 'window.terminalFace', kind: 'face', when: (c) => !!facesOf(c) });
