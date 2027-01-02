// THE WINDOW OF AN INTERACTIVE CONVERSATION (row B-1c52: the third mode, Chat (interactive)) ⇒ kb-file-structure «AN INTERACTIVE CONVERSATION».
//
// To the page it is a terminal's window: the same kind, the same end with its Resume, the same two faces (src/lib/terminal-cards.js): Cards, and under Terminal the program's own screen
// (src/lib/interactive-screen.js) where another terminal has its own. It says no size and hands on no input: the size is the program's, and a key goes by the screen's own door.
//   · ONE LINE, ONE FACT AT A TIME (`factWords`, PURE), below whichever face is on show and always there: a page of the program's own stands before its start · it waits for the person, in its own words, where no card of
//     ours can answer · one of its helpers asks, which only a card shows · VibeSpace does not hear what it asks, and why as far as that is known · it works, or tries a request again, by its own row with the count.
//     What stands on the screen itself is not said there once more. It opens nothing by itself and answers nothing.
//   · UNDER THE CARDS (`foot`): the asks that wait for a reply, each a card with its buttons (src/lib/interactive-asks.js), and the box with what waits and Stop (src/lib/interactive-box.js). Cards is this window's face
//     until its person chooses the other one.
//   · NOT KNOWN IS NOT SAID: before the hub's first word (frame `interactive-facts`), and while a start is young, there is no line.
//   · The hub sends its screen while it can be seen: this face, this window on show, this tab in front.
//   · showAsk(id): the person is sent to one of its asks: its card, where it has one, else the program's own screen; what this browser keeps as this terminal's face stays as it was.
import { t } from './i18n.js';
import { TerminalSession, droppedPath } from './terminal.js';
import { InteractiveScreen, hidden } from './interactive-screen.js';
import { InteractiveBox, InteractiveHand, noFiles } from './interactive-box.js';
import { InteractiveAsks } from './interactive-asks.js';
import { whoFacts, whoLine } from './who-asks-view.js';
import { byItselfSentence, heldOverText } from './stopped-why.js';
import { isConversationGone } from './ws.js';
import { showToast } from './utils.js';
import { asksByItself, itselfWord, lateFocus } from './late-focus.js';
import { keyboardOwned } from './keyboard-owner.js';

/** why its calls do not reach us, by the hub's word for it (src/interactive-facts.js) */
const WHY = {
  addresses: () => t('Your Claude Code settings list the addresses that its hooks may call (allowedHttpHookUrls), and the one of VibeSpace is not among them. To change that, add http://127.0.0.1:* to that list.'),
  off: () => t('None of its calls comes here: hooks may be switched off in your Claude Code settings (disableAllHooks).'),
  'not-known': () => t('Why is not known.'),
};
/** is a turn open, by the hub's last word of it: by the marks round one; where none ever came, by what the program says of itself. PURE */
export const runs = (f) => !!f && f.stage === 'runs' && (f.turn === true || (f.turn === null && (f.says === 'working' || f.says === 'blocked')));
/** WHAT ITS WINDOW SAYS of it, '' = nothing. PURE. `f` = the hub's last word of it · `cards` = the Cards face is on show */
export function factWords(f, { cards = false } = {}) {
  if (!f || f.stage === 'ended') return '';
  const words = f.waits && f.waits.words ? hidden(f.waits.words) : '';
  if (cards && f.stage === 'page' && f.page?.rows) return '';   // (its card says it)
  if (cards && f.stage === 'page' && f.page?.is === 'server') return t('Claude Code asks whether it may use a server that this folder brings. Answer it in the terminal.');
  if (cards && f.stage === 'page' && !f.waits) return t('The program has not started yet. It may be asking something: look in the terminal.');
  if (cards && f.stage === 'page') return words ? t('The program asks something before it starts. Answer it in the terminal: “{words}”', { words }) : t('The program asks something before it starts. Answer it in the terminal.');
  const card = !!f.waits && (f.waits.kind === 'helper' || (f.open || []).some((a) => a.held && !a.agentId)); if (!cards && f.waits && f.waits.kind === 'helper') return t('A helper asks for your permission. This screen does not show that: the cards do.');
  if (cards && f.waits && f.waits.own) return words ? t('Claude Code wants this answered on its own screen: “{words}”', { words }) : t('Claude Code wants this answered on its own screen.');
  if (cards && f.waits && !card) return words ? t('It waits for you in the terminal: “{words}”', { words }) : t('It waits for you in the terminal.');
  if (f.calls !== 'none') return !cards || f.waits ? '' : f.again ? hidden(f.again) : f.sent ? '' : runs(f) ? t('Claude is working…') : '';
  return `${t('VibeSpace does not hear what this conversation asks, so its questions cannot be shown or answered as cards. Answer them in the terminal.')} ${(WHY[f.why] || WHY['not-known'])()}`;
}
const needs = (f) => !!f && !!f.waits, rests = (f) => !!f && /^(idle|done|error)$/.test(f.says || '');
/** does this word call the person → true, it does · false: it works again · null: nothing new. PURE. The first word of a window calls nobody: what it says stood there already */
export function callsPerson(was, now) {
  if (!was) return null;
  if (needs(now)) return !needs(was) || now.waits.words !== was.waits.words ? true : null;
  if (needs(was)) return false;   // answered, here or on another page
  return rests(now) && was.says === 'working' ? true : now.says === 'working' && was.says !== 'working' ? false : null;
}

const T = TerminalSession.prototype;
export class InteractiveWindow {
  /** what the rest of the page asks a terminal by: src/lib/window-standing-view.js draws its bars above the screen for it */
  interactive = true;
  constructor(winInfo, ws, sessionId, app) {
    Object.assign(this, { winInfo, ws, sessionId, app, facts: null, hides: new Set(), _ctl: new AbortController() });
    const box = this._box = Object.assign(document.createElement('div'), { className: 'terminal-container ixw' }), line = this.line = Object.assign(document.createElement('div'), { className: 'term-cards-line ixw-line' }), signal = this._ctl.signal;
    line.setAttribute('role', 'status'); this.screen = new InteractiveScreen({ ws, sessionId }); box.append(this.screen.element); winInfo.content.append(box, line); this.hand = new InteractiveHand({ ws, sessionId }); this._applyFontSize(T._getGlobalFontSize()); this.setFontFamily(T._getGlobalFontFamily());
    ws.on(sessionId, (m) => this._hear(m)); this._all = (m) => { if (m.type === 'terminal-waiting' && m.terminal === sessionId) this.box?.waiting(Array.isArray(m.waiting) ? m.waiting : []); }; ws.onGlobal(this._all);
    this._link = (up) => { if (up && !winInfo.exited) ws.send({ type: 'attach', sessionId, ...itselfWord(asksByItself(winInfo, app)) }); }; ws.onStateChange(this._link);   // the socket came back: this page is one of its pages again
    document.addEventListener('visibilitychange', () => this.look(), { signal }); this._unNamed = app?.sidebar?.hearList?.(() => this.asks?.named());
    winInfo.element.addEventListener('mousedown', () => this._setWaiting(false, { seen: true }), { signal });
    box.addEventListener('dragover', (e) => e.preventDefault()); box.addEventListener('drop', (e) => { e.preventDefault(); this.drop(e); });   // (left to the browser a file would open in the page's place)
    box.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'g' && winInfo._editorDoSave) { e.preventDefault(); e.stopPropagation(); winInfo._editorDoSave(); } }, true);   // as in a terminal: over the program's own editor, open under its screen, that key saves it and closes it
    this.look();
  }

  _hear(m) {
    if (m.type === 'interactive-left') this._left(m.putBack && typeof m.putBack === 'object' ? m.putBack : {}); else if (m.type === 'interactive-facts') this._told(m); else if (m.type === 'interactive-stopped') this.box?.stopped(m); else if (m.type === 'interactive-act-result') this.hand.hear(m);
    else if (m.type === 'exited') this._over([m.reason === 'process_gone' ? t('Session ended — its process ended outside VibeSpace; it answered none of five reconnects.') : '', m.ended && typeof m.ended === 'object' ? byItselfSentence(m.ended) : heldOverText(m.over)].filter(Boolean).join(' '));
    else if (this.winInfo.exited) return;
    else if (m.type === 'attached') this._notRead(null);
    else if (m.type === 'error' && isConversationGone(m)) { this._notRead(null); this._over(''); }
    else if (m.type === 'error') T._onSessionError.call(this, m);
  }
  _told(m) {
    const call = callsPerson(this.facts, m), how = this.app.settings?.get('terminal.waitingBlinkBehavior') ?? 'onlyUnfocused'; this.facts = m;
    if (call === false) this._setWaiting(false); else if (call && (how === 'always' || (how === 'onlyUnfocused' && !this.winInfo.element.classList.contains('window-active') && !this.winInfo._inFront?.()))) this._setWaiting(true);
    this._say(); if (this._sent) { const { id } = this._sent; this._sent = null; this.showAsk(id); if (this._came?.over) this._came = null; }   // (its window came with that press and had its keys already)
  }
  /** …on either face: the Cards have the same line in their pane */
  _say() { this._under(); const words = factWords(this.facts); if (this.line.textContent !== words) this.line.textContent = words; this.cards?._paint(); }
  /** what the Cards face says of it (terminal-cards.js faceWords); `urgent` = somebody is asked · `box`: one writes under these cards */
  fact() { return { fact: factWords(this.facts, { cards: true }), urgent: needs(this.facts) || this.facts?.stage === 'page', box: true }; }
  /** what stands under the cards (terminal-cards.js _build): made once, with the pane */
  foot() {
    const show = () => this.cards?.show('terminal', { press: true }); this.asks ||= new InteractiveAsks({ hand: this.hand, show, open: (file) => this.app.openEditor?.(file, file.split('/').pop(), { attended: true }), who: (row, of) => whoLine(t, whoFacts(this.app, this.sessionId), { row, of }), words: (text) => this.box?.put(text), says: (r) => this.box?.say(r) }); this.box ||= new InteractiveBox({ app: this.app, sessionId: this.sessionId, hand: this.hand, show, win: this.winInfo });
    this.asks.left = () => { if (this.cards?.face === 'cards' && !this.app.isTouch) lateFocus(this.box, { win: this.winInfo }); }; this._under();
    if (!this._slides) { this._slides = new ResizeObserver(() => this.asks.slid()); this._slides.observe(this.box.element); this._slides.observe(this.cards?.line || this.line); }   // the box grows with its words, the line with what it says: the cards above them move
    return { asks: this.asks.element, box: this.box.element };
  }
  _under() { this.asks?.told(this.facts); this.box?.told(runs(this.facts), this.facts?.ends, this.facts); }
  /** a file dropped on the window goes in by its path: as a terminal takes it on the screen, as it is into the box */
  drop(e) { const at = droppedPath(e, this.winInfo); if (!at) { if (e.dataTransfer?.files?.length) showToast(noFiles(), { type: 'error', duration: 9000 }); return; } if (this.cards?.face === 'cards' && this.box) this.box.add(at.replace(/\\(.)/g, '$1')); else this.screen.paste(at); }
  /** the person came for something that waits here, and nothing is known of it yet. `id` = the number of the ask, null: it has none */
  sentToAsk(id = null) { if (this.facts) this.showAsk(id); else this._sent = { id }; }
  /** what waited in the program as it ended, told behind the end: the words a chat's end has for it (chat-view.js _sayEndPutBack). `unread` = its file did not answer: said where this window showed that something waited */
  _left(d) {
    if (d.lost && (!d.unread || this._waited)) { showToast(t('The conversation ended, and its queued messages could not be kept for the next time. They stand in this window: copy from it what you still want to send.'), { duration: 9000 }); return; }
    const said = d.n > 0 ? [t('The conversation ended — {n} queued message(s) were kept: they stand in the input box when you resume it', { n: d.n })] : []; if (d.cut > 0) said.push(t('{m} message(s) came back shortened', { m: d.cut })); if (d.omitted > 0) said.push(t('{k} more queued message(s) were too long to put back', { k: d.omitted })); if (said.length) showToast(said.join(' · '), { duration: 6000 });
  }
  /** can somebody go on with it: it has a conversation of its own by now, by its id (as its Resume asks: session-lifecycle.js; the list brings it a moment later) or by a turn it had */
  _goesOn() { const s = this.winInfo._openSpec || {}; return (!!s.backendSessionId && s.backendSessionId !== s.serverId) || typeof this.facts?.turn === 'boolean'; }
  _over(words) {
    this._waited = !!this.box?.waits.length; const stay = !!this.box?.ended(this._goesOn()); this._exitedWords = stay ? [words || t('Session ended — the process exited.'), t('What you wrote stands in the box under the cards: copy it from there.')].join(' ') : words; this.winInfo.exited = true; this.facts = null; this.screen.over(); this.winInfo._notifyChanged?.(); this._say(); this._showExitedOverlay(); }

  /** the screen is asked for while it can be seen */
  look() { this.screen.show(!this.hides.size && document.visibilityState !== 'hidden' && this.cards?.face !== 'cards'); }
  setHidden(reason, on) { if (on) this.hides.add(reason); else this.hides.delete(reason); this.cards?.setHidden(reason, on); this.look(); }
  /** (somebody who was just sent to an ask finds the keys at its card, not in the box beside it: a jump shows the card and then its window. Where that ask is over by then, what else stands on the program's screen gets none of them) */
  focus() { const to = this._came, cards = this.cards?.face === 'cards'; this._came = null; if (!keyboardOwned() && !(to && (to.over ? !cards && needs(this.facts) : cards && this.asks?.go(to.id)))) (this.cards?.face !== 'cards' ? this.screen : this.app.isTouch || this.winInfo.exited || !this.box ? this.cards : this.box).focus(); this._setWaiting(false, { seen: true }); }
  /** to the ask of that number: to its card where one is held, else to the program's own screen (also where our answer to it was not taken), and to that screen for what has no number, whatever card is held beside it.
   *  A PAGE BEFORE THE START has no number either, but a card of its own, where its rows are known: to that one.
   *  AN ASK THAT IS OVER by now turns nothing: what stands there in its place is another one */
  showAsk(id = null) {
    const page = id === null && this.facts?.stage === 'page' && !!this.facts.page?.rows, to = page ? undefined : id;   // (undefined: the card that stands there)
    const ask = (this.facts?.open || []).find((a) => a.id === id); if (id !== null && !ask && !this.facts?.waits?.own) { this._came = { over: true }; return; }
    if (!this.asks && this.cards && (page || ask?.held)) this.cards.show('cards'); const card = (page || !!ask) && !!this.asks?.has(to); this.cards?.show(card ? 'cards' : 'terminal'); this._came = card && this.asks.go(to) ? { id: to } : null;
  }
  fit() { /* its size is the program's own, whatever this window's is */ }
  _applyFontSize(px) { this.screen.element.style.setProperty('--ixs-size', `${px}px`); this.cards?.setFontSize(px); }
  setFontFamily(family) { this.screen.element.style.setProperty('--ixs-font', family); }
  dispose() {
    this._ctl.abort(); this._unNamed?.(); this.ws.offStateChange(this._link); this.ws.off(this.sessionId); this.ws.offGlobal(this._all); this._slides?.disconnect(); this.cards?.dispose(); this.asks?.dispose(); this.box?.dispose(); this.hand.dispose(); this._notRead(null); this.screen.dispose();
    this._exitOverlayEl?.remove(); this._exitOverlayEl = null; this._box.remove(); this.line.remove();
  }
}
// what a terminal's window does with its end, with a conversation that is not read yet and with its blink is the same here, and written once
for (const name of ['_notRead', '_showExitedOverlay', 'exitWaits', 'exitAsks', '_setWaiting', '_updateRuns']) InteractiveWindow.prototype[name] = T[name];
