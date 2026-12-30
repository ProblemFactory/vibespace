// THE BOX OF AN INTERACTIVE CONVERSATION (row B-1c52: the third mode, Chat (interactive)) ⇒ kb-file-structure «THE WRAPPER AND THE SCREEN».
// Below the cards: what waits, the box, Send and Stop. What goes in and how is the hub's (src/server/interactive-hand.js over src/interactive-acts.js):
// a page says what somebody pressed, and hears what became of it.
//   · WORDS ARE IN ONE PLACE: in this box, on their way, waiting in the program, or in its conversation. What did not go in stands here again, in front of
//     what was typed since; what is taken back stands here and nowhere else.
//   · THIS BOX IS THE CONVERSATION'S DRAFT, one text on every page, by the chat's own rules (src/queue-putback.js landDraft: nobody's typing is replaced). From the press on
//     the words are the hub's: it lays what did not go in, and what came back, in front of that draft itself. A page that closes in between loses nothing, and
//     words that went in stand in no box any more.
//   · THE CARDS ARE THE BUBBLES: a message is drawn by its row in the conversation's file, one that waits by its row there too. This box draws neither.
//   · NOTHING IS SENT BY ITSELF, and nothing a second time: where nobody knows what became of a message, that is said.
//   · WHAT THE PROGRAM WOULD TAKE AS ITS OWN (a command, a word that ends it) is said while it is typed, before anybody presses. A name with words behind it («/tmp is full») is sent once somebody has said which
//     of the two it is: a program that knows no such command throws the words away.
//   · WHERE NOBODY CAN GO ON WITH A CONVERSATION (it ended before it was one) its box stays, to be read and copied.
import { t, tc } from './i18n.js';
import { UI_ICONS } from './icons.js';
import { kindOf, HEAD, ownPage } from '../interactive-acts.js';
import { landDraft, standsAt } from '../queue-putback.js';
import { hidden, WHY as KEYS_WHY } from './interactive-screen.js';
import { permissionModeWords } from './permission-mode-labels.js';
import { EnterGuard, imeOwnsKey } from './chat-enter-keys.js';
import { getStateSync, saveDraft, loadDraft } from './utils.js';
import { afterPointerUp } from './blur-commit.js';   // a press that is under way ends first: nothing moves under it
import { keyboardOwned } from './keyboard-owner.js';
import { lateFocus, startNow } from './late-focus.js';
import { attachDictation, voiceField } from './voice-input.js';   // the microphone, as on every message box

/** WHAT STANDS WHERE THE BOX WAS EXPECTED, by the rows the wrapper sent along → { words } of somebody on the program's own line · { page: true } · null. PURE */
export function whatStands(stood) {
  const rows = stood && Array.isArray(stood.rows) ? stood.rows : [], at = rows.findLastIndex((r) => r.startsWith(HEAD)); if (ownPage(rows)) return { page: true };
  if (at < 0 && rows.length >= 40) return { words: `…${rows.slice(-2).join(' ').trim()}` };   // (as many rows as are sent along, and none begins its line: a text that begins above them)
  return at < 0 ? null : { words: rows.slice(at).join(' ').slice(HEAD.length).trim() };
}
const short = (s, n = 120) => { const x = hidden(s.replace(/\s+/g, ' ').trim()); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };
/** why an act was not done, by the hub's word for it; '' = nothing to say. PURE but for the language */
export const WHY = {
  'box-taken': (r) => { const s = whatStands(r.stood); return s && s.words ? t('Unsent words stand on Claude Code’s own line: “{words}”. Yours were not sent.', { words: short(s.words) }) : t('Claude Code shows a page of its own. Yours were not sent.'); },
  'left-there': () => t('Only a part of it went in, and it was not sent: it stands on Claude Code’s own line.'), 'on-its-line': () => t('It stands on Claude Code’s own line now, and was not sent. Finish it in the terminal.'), 'left-behind': () => t('Words stand on Claude Code’s own line now. Look there before you send anything.'), 'not-looked': () => t('Nobody could look whether words stand on Claude Code’s own line. Look there before you send anything.'), 'not-pressed': () => t('Claude Code did not take it. Nothing was sent.'), prints: () => t('Claude Code prints without a pause, so nothing could be typed. Try again in a moment.'),
  'not-known': () => t('Nobody can say whether this arrived. Look at the conversation before you send it again.'), asks: () => t('Claude Code waits for an answer first.'), page: () => t('Claude Code asks something before it starts. Answer that first.'), starting: () => t('Claude Code has not started yet. Try again in a moment.'),
  'no-form': () => t('This Claude Code did not start in the form that VibeSpace can type into. Write in the terminal.'), 'command-in-turn': () => t('A command goes in when no turn is running.'), 'command-lines': () => t('A command stands on one line.'),
  'too-long': () => t('This is too long for Claude Code’s line. Put it into a file and name the file.'), ends: () => t('This would end Claude Code, so it was not typed.'), 'sign-in': () => t('Signing in and out goes by Manage Agents, so it was not typed.'), nothing: () => '',
  busy: () => t('Something else is going in right now. Try again in a moment.'), 'nothing-waits': () => t('Nothing waits any more.'), 'helper-there': () => t('A helper’s question stands in the terminal. Answer it there first, then stop.'), 'too-long-back': () => t('Together these are too long to come back. They wait on.'), 'too-much': () => t('This is too long for a card. Read it and answer it in the terminal.'), which: () => t('Is this a command of Claude Code, or are these your words? Nothing is sent until you say which.'),
  'line-taken': () => t('Something else stands where Claude Code takes words, so these wait on. Finish that in the terminal first.'), 'at-rest': () => t('Nothing is running.'), stopping: () => '', 'did-not-stop': () => t('It has not stopped yet.'),
  gone: () => t('This was answered already.'), 'page-gone': () => t('This was answered already.'), 'folder-no': () => t('You said no to what this folder brings, so no yes goes out from here.'), 'folder-unknown': () => t('VibeSpace cannot read right now what you said about this folder before, so no yes is offered. Try again in a moment, or answer in the terminal.'),
  'card-moved': () => t('Something on this card has changed since it came, so nothing was pressed. Read it again.'),
  'other-page': () => t('What stands in the terminal is not quite the page that VibeSpace knows: other words, or something is typed on its line already. Nothing was pressed. Answer it in the terminal.'), 'page-half': () => t('Nobody can say whether this was answered. Look in the terminal.'), 'not-held': () => t('Claude Code waits for this on its own screen now.'), 'not-answered': () => t('Pick an answer first'), 'not-whole': () => t('VibeSpace could not read the whole question.'), 'no-such-answer': () => t('Claude Code does not offer this answer.'),
};
const TERMINAL = new Set(['box-taken', 'line-taken', 'helper-there', 'too-much', 'left-there', 'on-its-line', 'left-behind', 'not-looked', 'not-pressed', 'prints', 'not-known', 'page', 'starting', 'no-form', 'did-not-stop', 'not-held', 'not-whole', 'no-such-answer', 'no-answer', 'other-page', 'page-half', 'folder-unknown']);   // …where the terminal has more to say
/** THE DIAGNOSTICS' ROWS OF THIS MODE (src/server/interactive-counts.js): how many presses had to be done in the terminal, by the version of Claude Code, the newest first, and under it which ones; counts only. '' where nobody uses it. An ask that somebody took there of their own accord is counted beside them. PURE but for the language */
export function countsSection(table, esc) {
  const rows = (table && Array.isArray(table.versions) ? table.versions : []).map(({ version, acts }) => {
    const all = Object.entries(acts || {}).flatMap(([act, codes]) => Object.entries(codes || {}).map(([code, n]) => ({ act, code, n: Number(n) || 0 }))), sum = (l) => l.reduce((x, r) => x + r.n, 0), own = all.filter((r) => r.act === 'let-go' || (r.act === 'terminal' && r.code === 'person')), pressed = all.filter((r) => !own.includes(r));
    return { version, own: sum(own), of: sum(pressed), there: pressed.filter((r) => r.act === 'terminal' || r.code === 'page' || r.code === 'left' || TERMINAL.has(r.code)).sort((a, b) => b.n - a.n), sum };
  }).filter((r) => r.of + r.own > 0).reverse(); if (!rows.length) return '';
  const row = (words, n) => `<tr><td>${esc(words)}</td><td class="n">${esc(String(n))}</td></tr>`;
  return `<h2>${esc(t('Chat (interactive)'))}</h2><table>${rows.map((r) => row(`${r.version ? `Claude Code ${r.version}` : t('Version not known')}: ${t('{n} of {m} presses had to be done in the terminal', { n: r.sum(r.there), m: r.of })}`, r.sum(r.there)) + r.there.map((x) => row(`${x.act} · ${x.code}`, x.n)).join('') + (r.own ? row(t('Questions that were taken there by hand'), r.own) : '')).join('')}</table>`;
}
export const whyNot = (r) => { const own = WHY[r && r.code] || KEYS_WHY[r && r.code]; return own ? `${r.prints ? `${t('Claude Code prints without a pause.')} ` : ''}${own(r)}` : t('It was not done.'); };

const ANSWER_MS = 90 * 1000;   // the longest text has gone in long before
/** ONE ACT, ONE ANSWER: a page says what was pressed and hears what became of it. Where the connection went it asks once it is back, by the key it gave the act; one that nobody there knows of (the hub started again) is «not known», and never done again */
export class InteractiveHand {
  constructor({ ws, sessionId }) { Object.assign(this, { ws, sid: sessionId, out: new Map(), no: 0, own: Array.from(crypto.getRandomValues(new Uint8Array(9)), (n) => n.toString(16).padStart(2, '0')).join('') }); this._link = (up) => { if (up) for (const [reqId, { key }] of this.out) this.ws.send({ type: 'interactive-act', sessionId: this.sid, reqId, act: 'became', key }); }; ws.onStateChange(this._link); }
  act(what, more = {}) {
    if (this.ws.connected !== true) return Promise.resolve({ ok: false, code: 'no-wrapper' }); const reqId = ++this.no, key = `${this.own}-${reqId}`;
    return new Promise((done) => { this.out.set(reqId, { done, key, timer: setTimeout(() => this._settle(reqId, { ok: false, code: 'not-known' }), ANSWER_MS) }); this.ws.send({ type: 'interactive-act', sessionId: this.sid, reqId, key, act: what, ...more }); });
  }
  hear(m) { if (m.type === 'interactive-act-result') this._settle(m.reqId, m); }
  _settle(id, r) { const o = this.out.get(id); if (!o) return; this.out.delete(id); clearTimeout(o.timer); o.done(r); }
  /** its window is gone: what is out is the hub's, and nobody here waits for it */
  dispose() { this.ws.offStateChange(this._link); for (const o of this.out.values()) clearTimeout(o.timer); this.out.clear(); }
}

/** A MODE THAT DOES THINGS WITHOUT ASKING stands beside the box for as long as the program's own row names it; it is never told by what was pressed. PURE but for the language */
const UNASKED = new Set(['acceptEdits', 'auto', 'bypassPermissions']);
export const modeWords = ({ mode, meant } = {}) => { const its = mode ? permissionModeWords('claude', mode, t) || mode : ''; return !mode ? '' : meant && meant !== mode ? t('Claude Code goes on in another mode than the one you chose: {mode}.', { mode: its }) : UNASKED.has(mode) ? its : ''; };

/** a picture that is pasted here, or a file dragged in from the computer the page runs on: only words go in, and the way there is. (A path is letters to Claude: it opens the file by itself) */
export const noFiles = () => t('Pictures and files cannot go in here yet. Upload the file in the file explorer, then write its path here or drag it in from there: Claude can open it.');
/** does a paste bring a file and no words */
const onlyFiles = (d) => !!d && (d.files?.length || 0) > 0 && !d.getData('text/plain');
const el = (tag, cls, more = {}) => Object.assign(document.createElement(tag), { className: cls }, more);
const button = (cls, text, press) => { const b = el('button', cls, { type: 'button', textContent: text }); b.addEventListener('click', press); return b; };
export class InteractiveBox {
  /** `show()` = the window turns to the program's own screen · `win` = its window */
  constructor({ app, sessionId, hand, show, win = null }) {
    Object.assign(this, { app, win, sid: sessionId, hand, show, busy: false, waits: [], going: '', stopping: false, taking: false, over: false, _told: '', _more: false, _guard: new EnterGuard(), _timer: null, _held: null });
    this.element = el('div', 'ixb'); this._group = el('div', 'ixb-waits'); this._group.setAttribute('role', 'group'); this._group.hidden = true;
    this._head = el('span', 'ixb-waits-head'); this._list = el('ul', 'ixb-waits-list'); this._back = button('term-standing-btn secondary', t('Take back'), () => this.takeBack()); this._back.title = t('All of them come back into this box, and Claude does not read them.');
    this._group.append(this._head, this._list, this._back);
    this._note = el('div', 'ixb-note'); this._said = el('span', 'ixb-said'); this._said.setAttribute('role', 'status'); this._go = button('term-standing-btn secondary', tc('interactive', 'Go to the terminal'), () => this.show()); this._words = button('term-standing-btn secondary ixb-words', t('Send it as words'), () => this.send({ as: 'text' })); this._command = button('term-standing-btn secondary', t('Send it as a command'), () => this.send({ as: 'command' })); this._note.append(this._said, this._words, this._command, this._go);
    const box = this.box = el('textarea', 'ixb-text', { rows: 1, placeholder: t('Write to Claude Code…') }); box.setAttribute('aria-label', t('Write to Claude Code…')); box.value = this._taken = loadDraft('chat', sessionId) || '';
    this._stop = button('ixb-stop', t('Stop'), () => this.stop()); this._send = button('ixb-send', t('Send'), () => this.send());
    const there = el('button', 'ixb-face', { type: 'button', innerHTML: UI_ICONS.terminal }); there.title = t('Show the terminal'); there.setAttribute('aria-label', there.title); there.addEventListener('click', () => this.show());   // a phone's window has no title bar with the two faces, and its top bar no room for one door more
    const row = el('div', 'ixb-row'); row.append(there, voiceField(box, attachDictation(box)), this._stop, this._send); this._mode = el('div', 'ixb-mode', { hidden: true }); this._mode.setAttribute('role', 'status'); this._first = el('div', 'ixb-first', { hidden: true }); this.element.append(this._first, this._group, this._note, this._mode, row);
    box.addEventListener('paste', (e) => { if (onlyFiles(e.clipboardData)) { e.preventDefault(); this._say(noFiles()); } });
    box.addEventListener('compositionstart', () => this._guard.compositionstart()); box.addEventListener('compositionend', () => this._guard.compositionend());
    box.addEventListener('keydown', (e) => this._key(e)); box.addEventListener('input', () => { this._sayNot(); this._kept(); this._paint(); });
    box.addEventListener('blur', () => { if (this._held !== null) afterPointerUp(() => { if (this._held !== null && !this.over) this._land(this._held, null, true); }); });
    this._draft = (value, key, op) => this._land(value || '', op); this._sync = getStateSync(); this._sync?.on('drafts', `chat:${sessionId}`, this._draft); this._offLeaving = this._sync?.onLeaving?.(() => { if (this._timer) this._keep(); }) || null; this._paint();   // (utils.js carryTyped)
  }
  _key(e) {
    if (e.key !== 'Enter' || imeOwnsKey(e)) return; const get = (k) => this.app.settings?.get(k);
    const act = this._guard.enter(e, { expanded: false, touch: !!this.app.isTouch, touchEnterSends: !!get('chat.touchEnterSends'), enterSends: get('chat.enterSends') !== false });
    if (act === 'send') { e.preventDefault(); this.send(); } else if (act === 'ime-swallow') { e.preventDefault(); this._say(t('Your input method just ended a word. Press Enter again.')); }
  }
  /** what stands here is kept as the conversation's draft: a page that is closed now loses none */
  _kept() { clearTimeout(this._timer); this._timer = setTimeout(() => this._keep(), 300); }
  _keep() { clearTimeout(this._timer); this._timer = null; this._held = null; saveDraft('chat', this.sid, this.box.value); }
  /** THE DRAFT MOVED ELSEWHERE: another page saved it, or the hub laid words in front of it. The chat's one verdict says whether it lands here, waits until this box lets go, or is old */
  _land(value, op, held = false) {
    const { box } = this, active = document.activeElement === box, v = landDraft({ focused: active && document.hasFocus(), dirty: this._timer !== null, current: box.value, incoming: value, prepended: op && op.prepended, selStart: box.selectionStart, selEnd: box.selectionEnd, held, stored: held ? loadDraft('chat', this.sid) : undefined, taken: this._taken });
    this._held = v.act === 'hold' ? value : null; if (v.act !== 'replace') return; clearTimeout(this._timer); this._timer = null; box.value = v.value;
    if (v.why !== 'putback') this._taken = v.value; else if (active) box.setSelectionRange(v.selStart, v.selEnd);
    this._paint(); if (v.save) saveDraft('chat', this.sid, v.value);
  }
  /** words that stand nowhere else (the hub could lay them nowhere; somebody typed them into a card that is over): here, in front, unless they stand here already. A window that is over leaves them with the draft */
  put(text) {
    const now = this.over ? loadDraft('chat', this.sid) : this.box.value; if (!text || !text.trim() || standsAt(now, text)) return; const all = now.trim() ? `${text}\n\n${now}` : text;
    if (this.over) { saveDraft('chat', this.sid, all); return; } this.box.value = all; this._keep(); this._paint();
  }

  // ── acts ──
  async send({ as = '' } = {}) {
    const text = this.box.value; if (!text.trim() || this.going || this.over || this.last) return; if (!as && kindOf(text).more) { this._say(WHY.which()); return; } const keys = document.activeElement === this.box;
    this.going = text; this.box.value = ''; this._sayNot(); const said = this.hand.act('say', { text, ...(as ? { as } : {}) }); this._keep(); this._paint(); if (keys) this.box.focus({ preventScroll: true });   // (first to the hub, then out of the draft: a page that closes in between has them twice, never not at all)
    const r = await said; this.going = ''; if (!r.ok && !r.back) this.put(text); if (this.over) return; if (!r.ok) { this._say(whyNot(r), r.code); return; }
    this._paint(); if (r.out) this._say(t('{n} invisible characters were left out.', { n: r.out }));
    if (r.page) { this._say(t('Claude Code shows a page of its own.'), 'page'); this.show(); }
  }
  async stop() {
    if (this.stopping) return; this.stopping = true; this._sayNot(); this._paint(); const r = await this.hand.act('stop', { ends: this.ends }); this.stopping = false; this.stopped(r);
  }
  /** what became of a Stop: its answer, or behind «It has not stopped yet» a word of its own once the turn is over after all */
  stopped(r) {
    this.put(r.text); if (this.over) return; if (r.ok === false) this._say(whyNot(r), r.code); else if (r.left) { const code = r.left === 'unseen' ? 'not-looked' : 'left-behind'; this._say(WHY[code](), code); } this._paint();
  }
  async takeBack() {
    if (this.taking || !this.waits.length) return; const since = startNow(); this.taking = true; this._sayNot(); this._paint(); const r = await this.hand.act('take-back', { texts: [...this.waits] }); this.taking = false; this.put(r.text); if (this.over) return;
    if (r.ok) { this.waits = []; lateFocus(this, { win: this.win, since }); } else this._say(whyNot(r), r.code); this._paint();
  }
  /** a path dropped on the window, or words of another part of the page: behind what stands here */
  add(text) { const v = this.box.value; this.box.value = v && !/\s$/.test(v) ? `${v} ${text}` : v + text; this._keep(); this._paint(); this.focus(); }

  // ── what the hub says ──
  /** `facts.first` = nobody has sent a message in this form here yet: until then one sentence says what is different · `busy` = a turn is open · `ends` = how many were over by then: a Stop says which one it saw run · `facts` = the rest of what is known: the mode it is in */
  told(busy, ends, facts = null) { this.busy = busy; this.ends = ends; const first = !!(facts && facts.first); if (first && !this._first.textContent) this._first.textContent = t('This is Claude Code’s own terminal with cards over it. Replies come whole, pictures cannot go in yet, and some menus open in the terminal.'); this._first.hidden = !first; const mode = facts && facts.stage === 'runs' ? modeWords(facts) : ''; if (this._mode.textContent !== mode) { this._mode.textContent = mode; this._mode.hidden = !mode; } this._paint(); }
  /** the messages that wait in the program, by its own file */
  waiting(list) { this.waits = list.filter((x) => typeof x === 'string' && x); this._paint(); }
  /** …the conversation is over. What stood here goes on with it into its next run, and so does what waited in the program: the hub lays that in front (src/server/terminal-cards.js leftWaiting). `goesOn` false: it ended before it had a record of its own, so there is no next run. Its words stay here,
   *  to be copied, and one that comes back from the hub now stands here too → do any */
  ended(goesOn = true) {
    if (this.over || this.last) return !!this.last; if (this._timer) this._keep(); if (goesOn) { this._off(); this.over = true; this.element.hidden = true; return false; }
    this.last = true; this.box.readOnly = true; this._paint(); return !!(this.going || this.box.value.trim());
  }
  _off() { this._sync?.off('drafts', `chat:${this.sid}`, this._draft); this._offLeaving?.(); this._offLeaving = this._sync = null; }

  focus() { if (!keyboardOwned()) this.box.focus({ preventScroll: true }); }
  /** what became of an act whose own place is gone */
  say(r) { if (!this.over) this._say(whyNot(r), r.code); }
  _say(text, code = '') { this._told = text; this._more = TERMINAL.has(code); this._paint(); }
  _sayNot() { this._told = ''; this._more = false; }
  _paint() {
    if (this.last) { this._ended(); return; } const { busy } = this, kind = kindOf(this.box.value), waits = busy ? this.waits : [];   // (nothing waits while no turn is open)
    const says = this._told || (this.going ? t('Sending…') : kind.kind === 'command' ? t('Claude Code takes this as its command {name}.', { name: `/${kind.name}` }) : kind.code && kind.code !== 'nothing' ? WHY[kind.code]() : /^\s*!/.test(this.box.value) ? t('This goes as words: nothing is run by it.') : '');
    if (this._said.textContent !== says) this._said.textContent = says; this._words.hidden = !!this.going || kind.kind !== 'command' || (!!this._told && !kind.more); this._command.hidden = this._words.hidden || !kind.more; this._go.hidden = !this._more; this._note.hidden = !says;
    this._stop.hidden = !busy; this._stop.textContent = this.stopping ? t('Stopping…') : t('Stop'); this._stop.title = waits.length ? t('Stops this turn. What waits goes next.') : '';
    this._group.hidden = !waits.length;
    if (waits.length) { this._head.textContent = t('{n} waiting: Claude reads them with its next step, or when this turn is over.', { n: waits.length }); this._list.replaceChildren(...waits.map((x) => el('li', 'ixb-wait', { textContent: short(x, 200), title: hidden(x.slice(0, 2000)) }))); }
    this._size();
  }
  _size() {
    this.box.style.height = 'auto'; const h = this.box.scrollHeight + (this.box.offsetHeight - this.box.clientHeight || 0); if (h) this.box.style.height = `${Math.min(h, 220)}px`;   // (its borders too: without them one line has a bar to scroll by)
  }
  /** …what stands here behind such an end */
  _ended() {
    const words = this.box.value.trim(); this.element.hidden = !words; this._group.hidden = this._go.hidden = this._words.hidden = this._command.hidden = this._stop.hidden = this._send.hidden = this._mode.hidden = this._first.hidden = true; this._note.hidden = !words;
    this._said.textContent = t('This conversation ended before it began, so nobody can go on with these words. Copy them from here.'); this._size();
  }
  dispose() { if (this._timer) this._keep(); this._off(); this.over = true; this.element.remove(); }
}
