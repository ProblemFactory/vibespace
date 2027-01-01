// THE CARDS THAT ANSWER IN AN INTERACTIVE CONVERSATION (row B-1c52: the third mode, Chat (interactive)) ⇒ kb-file-structure «THE WRAPPER AND THE SCREEN».
// One card for each ask the hub HOLDS (src/interactive-facts.js `open`, `held`): a permission, a question, a plan. An ask that is not held has none: the
// window's line says that it waits in the terminal, in the program's own words, and no button of ours stands there.
//   · A CARD SAYS WHICH BUTTON WAS PRESSED, never what the program is told: the hub makes the reply of the program's own call.
//   · NO BUTTON IS CALLED «ALWAYS»: what stands beside yes is what the program itself proposes for this conversation, by its own meaning; the wider mode
//     stands apart, and says what it is before its button: on a phone whoever sees the button has read it.
//   · «ALLOWED» IS NOT SAID HERE: a card says that the answer is on its way, and goes when the program has moved on. What it did stands in its conversation.
//   · WHAT SOMEBODY TYPED INTO A CARD IS NOT LOST WITH IT: where the ask is over before its words went out, they stand in the box below (`words`); and what
//     became of an answer whose card is gone is said there (`says`).
//   · A PAGE OF THE PROGRAM'S OWN BEFORE ITS START has a card too, where every row of it is known (src/interactive-claude.js KNOWN_PAGES): may it trust this folder, and the mode that asks nothing. The rows on the card are the recorded ones: they are not read off the screen, and a press goes in only where they stand there letter for letter. What VibeSpace asks a person
//     about a folder (src/server/folder-door.js) is not asked a second time: the card says what was answered, and what the program asks beyond it. Where that answer was No, no yes stands here.
//   · Words of an agent are text, never markup; a sign nobody sees is shown by its number, and yes takes a second press then.
import { t, tc } from './i18n.js';
import { askKind, offersOf } from '../interactive-acts.js';
import { hiddenCharsOf } from '../hidden-chars.js';
import { requestPhrases } from '../command-words.js';
import { secondPressVerdict } from '../helper-ask.js';
import { requestPre } from './chat-renderers.js';
import { pressVerdict } from './press-arm.js';
import { hidden } from './interactive-screen.js';
import { attachDictation, voiceField } from './voice-input.js';   // the microphone, as on every message box
import { whyNot } from './interactive-box.js';
import { drawLine } from './folder-ask.js';

const el = (tag, cls, more = {}, ...kids) => { const e = Object.assign(document.createElement(tag), { className: cls }, more); e.append(...kids.filter(Boolean)); return e; };
const words = (v) => hidden(String(v ?? ''));
/** what a request holds, as text: a command as it is, a file by its name and what goes into it, everything else by its fields. PURE */
export function requestText(tool, input) {
  const i = input && typeof input === 'object' ? input : {}; if (typeof i.command === 'string') return i.command;
  const file = i.file_path || i.notebook_path || ''; if (file && typeof i.content === 'string') return `${file}\n\n${i.content}`;
  if (file && typeof i.new_string === 'string') return `${file}\n\n− ${String(i.old_string ?? '').split('\n').join('\n− ')}\n+ ${i.new_string.split('\n').join('\n+ ')}`;
  return Object.keys(i).length ? JSON.stringify(i, null, 2) : tool;
}

/** one card. It is built once for its ask, and a second time where it could show a part only: nothing else in it changes under a finger */
class Ask {
  constructor(ask, { hand, show, over, who = null, grew = () => { } }) {
    Object.assign(this, { hand, show, over, who, grew, out: false, gone: false, much: false, fields: [], picks: [] });
    this.element = el('section', 'ixa-card'); this.element.dataset.ask = String(ask.id); this.element.tabIndex = -1; this.says = el('div', 'ixa-says'); this.says.setAttribute('role', 'status');
    this._draw(ask); if (ask.cut) this._whole();
  }
  /** what it shows, and its buttons. WHO SAYS YES HAS SEEN ALL OF IT: while only a part stands here no yes goes out, and a press on one says why. `odd` = the signs nobody sees in the whole call, by the hub; else they are looked for in what stands here */
  _draw(ask, odd = null) {
    const typed = this.fields.map((f) => f.value), at = this.fields.indexOf(document.activeElement), had = this.element.contains(document.activeElement); Object.assign(this, { ask, since: performance.now(), buttons: [], yeses: new Set(), below: [], fields: [] });
    this.actions = el('div', 'chat-permission-actions'); this.element.replaceChildren(); this.named(); if (ask.agentId) this.element.append(el('div', 'ixa-helper', { textContent: ask.agent ? t('A helper asks ({name}). The terminal does not show this.', { name: words(ask.agent) }) : t('A helper asks. The terminal does not show this.') }));
    this[askKind(ask.tool)](ask, odd || hiddenCharsOf(ask.input)); for (const [i, f] of this.fields.entries()) if (typed[i]) { f.value = typed[i]; if (f.row) f.row.hidden = false; }
    if (ask.cut) { this.part = el('span', '', { textContent: t('Only a part of it is shown here.') }); this.again = el('button', 'term-standing-btn secondary', { type: 'button', textContent: t('Look again') }); this.again.hidden = true; this.again.addEventListener('click', () => this._whole()); this.element.append(el('div', 'ixa-note', {}, this.part, this.again)); }
    const there = ask.agentId ? this._button('secondary', t('Ask me in the terminal instead'), () => this.letGo()) : this._button('secondary', tc('interactive', 'Go to the terminal'), () => this.show()); if (ask.agentId) there.title = t('If Claude Code cannot ask there, it counts as No.');
    this.actions.append(there); this.element.append(this.actions, ...this.below, this.says); if (had) (this.fields[at] || this.element).focus({ preventScroll: true });
  }
  /** who asks, above the rest of it (./who-asks-view.js whoLine) → is it another than it was? */
  named() { const line = this.who ? this.who(askKind(this.ask.tool), !!this.ask.agentId) : null, had = this.line; if ((had ? had.textContent : '') === (line ? line.textContent : '') && (!had || had.parentNode === this.element)) return false; if (had) had.remove(); this.line = line; if (line) this.element.insertBefore(line, this.element.firstChild); return true; }
  /** the whole of it, from the hub: then the card is drawn once more, and a press that was under way is none for that one */
  async _whole() {
    this.again.hidden = true; const r = await this.hand.act('whole', { call: this.ask.id }); if (this.gone || this.out) return;
    if (r.ok) { this.says.textContent = ''; this._draw({ ...this.ask, input: r.input || {}, offers: r.offers || undefined, cut: false }, r.odd); this.grew(); return; }
    this.much = r.code === 'too-much'; this.part.textContent = this.much ? whyNot(r) : `${t('Only a part of it is shown here.')} ${t('VibeSpace could not read the whole question.')}`; this.again.hidden = this.much; this.grew();
  }
  /** a button that says yes */
  _yes(cls, text, press) { const b = this._button(cls, text, press); this.yeses.add(b); return b; }
  _button(cls, text, press) { const b = el('button', `chat-perm-btn ${cls}`, { type: 'button', textContent: text }); b.addEventListener('click', () => { if (this.out || !pressVerdict({ since: this.since, now: performance.now() }).ok) return; if (this.ask.cut && this.yeses.has(b)) this.says.textContent = this.much ? whyNot({ code: 'too-much' }) : t('You see only a part of it. A yes goes out once all of it stands here.'); else press(b); }); this.buttons.push(b); return b; }   // (a card that came under a finger is not answered by it)

  permission(ask, odd) {
    const phrases = requestPhrases(ask.tool, ask.input), offers = offersOf(ask.offers);
    this.element.append(el('div', 'chat-permission-label', { textContent: t('Permission: {tool}', { tool: words(ask.tool) }) })); if (phrases.length) this.element.append(el('div', 'chat-permission-summary', { textContent: words(phrases.map((p) => t(p.key, p.params)).join(' · ')) }));
    if (typeof ask.input.description === 'string' && ask.input.description) this.element.append(el('div', 'ixa-note', { textContent: words(ask.input.description) }));
    this.element.append(requestPre(requestText(ask.tool, ask.input), 'chat-permission-cmd ixa-request')); if (odd.length) this.element.append(el('div', 'chat-permission-hidden', { textContent: t('This request holds {n} hidden character(s) that can make text read differently from what runs: {codes}. Each is shown as ⟦U+…⟧. Allow needs a second press.', { n: odd.length, codes: odd.join(', ') }) }));
    let armed = 0; const yes = (say) => (b) => { if (odd.length) { const v = secondPressVerdict(armed, Date.now()); if (v === 'arm') { armed = Date.now(); b.textContent = t('Press again to allow'); b.classList.add('armed'); return; } if (v === 'early') return; } this.answer({ say }); };
    this.actions.append(this._yes('chat-perm-allow', t('Allow once'), yes('yes')), this._button('chat-perm-deny', t('No'), () => this.answer({ say: 'no' }))); this._why(t('No, and say why…'));
    if (offers.folder) { const b = this._yes('', t('Allow, and this folder for this conversation'), yes('folder')); b.title = `${words(offers.folder.directories.join('\n'))}\n${t('Claude Code still asks before each command.')}`; this.actions.append(b); }
    if (offers.edits) this.below.push(el('div', 'ixa-wider', {}, el('span', 'ixa-note', { textContent: t('A wider mode: from then on files are changed without asking.') }), this._yes('', t('Allow, and accept edits for this conversation'), yes('edits'))));
  }
  plan(ask) {
    this.element.append(el('div', 'chat-permission-label', { textContent: t('Claude has a plan') }), el('div', 'ixa-plan', { textContent: words(ask.input.plan || '') || t('The plan stands in the terminal.') }));
    this.actions.append(this._yes('chat-perm-allow', t('Yes, and ask before each change'), () => this.answer({ say: 'yes', mode: 'default' })), this._button('chat-perm-deny', t('No, keep planning'), () => this.answer({ say: 'no' }))); this._why(t('No, and say why…'));
    this.below.push(el('div', 'ixa-wider', {}, el('span', 'ixa-note', { textContent: t('A wider mode: from then on files are changed without asking.') }), this._yes('', t('Yes, and accept edits for this conversation'), () => this.answer({ say: 'yes', mode: 'acceptEdits' }))));
  }
  question(ask) {
    const qs = Array.isArray(ask.input.questions) ? ask.input.questions : [], picked = this.picks = qs.map((_, i) => this.picks[i] || new Set()), own = [];   // (what was chosen while a part of it stood here stays chosen: the whole holds the same choices in the same order)
    this.element.append(el('div', 'chat-permission-label', { textContent: t('Claude asks') }));
    for (const [i, q] of qs.entries()) {
      const options = el('div', 'chat-ask-options'), all = []; options.setAttribute('role', 'group'); options.setAttribute('aria-label', words(q.question));
      const mark = () => { for (const [n, b] of all.entries()) { b.classList.toggle('selected', picked[i].has(n)); b.setAttribute('aria-pressed', String(picked[i].has(n))); } };
      const input = own[i] = el('input', 'filter-input chat-ask-custom', { placeholder: t('Or type a custom answer...') }); this.fields.push(input); input.setAttribute('aria-label', t('Or type a custom answer...')); input.addEventListener('input', () => { if (input.value.trim() && !q.multiSelect) { picked[i].clear(); mark(); } });
      for (const [n, o] of (Array.isArray(q.options) ? q.options : []).entries()) {
        const b = el('button', 'chat-ask-option', { type: 'button' }, el('strong', '', { textContent: words(o && o.label) }), o && o.description ? el('span', 'chat-ask-desc', { textContent: words(o.description) }) : null); all.push(b); this.buttons.push(b);
        b.addEventListener('click', () => { if (this.out) return; const on = picked[i].has(n); if (!q.multiSelect) { picked[i].clear(); input.value = ''; } if (on) picked[i].delete(n); else picked[i].add(n); mark(); });
      }
      options.append(...all); mark(); this.element.append(el('div', 'chat-ask-header', {}, q.header ? el('span', 'chat-ask-chip', { textContent: words(q.header) }) : null, el('span', '', { textContent: words(q.question) })), options, input);
    }
    this.actions.append(this._yes('chat-ask-submit', t('Send the answer'), () => this.answer({ say: 'yes', answers: qs.map((_, i) => ({ picks: [...picked[i]], own: own[i].value })) })), this._button('chat-perm-deny', t('No answer'), () => this.answer({ say: 'no' })));
  }
  /** «no» with words: they go to Claude as they stand */
  _why(label) {
    const text = el('textarea', 'ixa-why', { rows: 2, placeholder: t('What should Claude do instead?') }), go = this._button('chat-perm-deny', t('Send no with these words'), () => { if (text.value.trim()) this.answer({ say: 'no', words: text.value }); else text.focus(); }), box = el('div', 'ixa-why-row', { hidden: true }, voiceField(text, attachDictation(text)), go); text.setAttribute('aria-label', t('What should Claude do instead?'));
    text.row = box; this.fields.push(text); this.actions.append(this._button('', label, () => { box.hidden = !box.hidden; if (!box.hidden) text.focus(); })); this.below.push(box);
  }
  async _do(what, more) {
    this.out = true; for (const b of this.buttons) b.disabled = true; this.says.textContent = t('Sending your answer…');
    const r = await this.hand.act(what, { call: this.ask.id, ...more }), { words, answers } = more.press || {}; if (r.ok) { if (words === undefined && !answers) this.over(this.typed()); return; }   // (it goes when the program has moved on; what was typed and did not go with it stands below)
    if (this.gone) { this.over(this.typed(), r); return; } this.says.textContent = whyNot(r); if (r.code === 'gone' || r.code === 'not-held') return; this.out = false; for (const b of this.buttons) b.disabled = false; if (this.ask.cut) this._whole();
  }
  /** what stands in its fields */
  typed() { return this.fields.map((f) => f.value.trim()).filter(Boolean).join('\n\n'); }
  /** the ask is over: what was typed goes to the box, but for the words of an answer that is out: what became of them comes with its result */
  end() { this.gone = true; this.element.remove(); if (!this.out) this.over(this.typed()); }
  answer(press) { return this._do('answer', { press }); }
  letGo() { return this._do('let-go', {}); }
}

/** the card of a page before the start. `page` = { is: 'trust' | 'mode', rows, how, lines, root, below, more, home, unread, card } by the hub (`card`: its name, which goes with a press) · `open(file)` = a file the folder brings, in the editor */
class Page {
  constructor(page, { hand, show, open = null }) {
    Object.assign(this, { page, hand, show, since: performance.now(), out: false, buttons: [] }); const { is, rows, how, lines } = page, trust = is === 'trust', shut = trust && (how === 'without' || how === 'unknown'), note = (text) => el('div', 'ixa-note', { textContent: text });
    this.element = el('section', 'ixa-card ixa-page', { tabIndex: -1 }); this.element.dataset.page = is; this.says = el('div', 'ixa-says'); this.says.setAttribute('role', 'status'); this.actions = el('div', 'chat-permission-actions');
    this.element.append(el('div', 'chat-permission-label', { textContent: trust ? t('Claude Code asks before it starts: may it trust this folder?') : t('Claude Code asks before it starts: in this mode it asks nothing later') }), requestPre(rows.slice(trust ? 1 : 0, -2).join('\n'), 'chat-permission-cmd ixa-request'));
    if (trust && lines.length) { const door = ({ file, name }) => { if (!open) return el('span', 'folder-ask-file', { textContent: name }); const b = el('button', 'folder-ask-file', { type: 'button', textContent: name, title: t('Open in editor') }); b.addEventListener('click', () => open(file)); return b; }; this.element.append(note(page.unread ? t('VibeSpace could not read everything that this folder brings:') : t('This folder brings programs or settings of its own:')), el('ul', 'dialog-list folder-ask-list', {}, ...lines.map((l) => drawLine(l, door)))); }
    if (trust) this.element.append(note(how === 'without' ? t('You said no to what this folder brings, so chats open here without it. Claude Code cannot leave it out in this form, so no yes is offered. Open this folder as a chat; or take that answer back in the Session Properties of a chat in it (“Ask again next time”), and start again.')
      : how === 'unknown' ? t('VibeSpace cannot read right now what you said about this folder before, so no yes is offered. Try again in a moment, or answer in the terminal.')
      : `${how === 'with' ? t('You said yes to what this folder brings when a chat opened here. Claude Code asks for more than that.') : lines.length ? '' : page.unread ? t('VibeSpace could not read what this folder brings.') : page.home ? '' : t('VibeSpace found no programs or settings of its own in this folder.')} ${page.home ? t('This is your home folder: Claude Code keeps no yes for it and asks at every start.') : `${page.root ? t('Claude Code keeps a yes in a list of its own, for the whole repository {folder} and its worktrees. Chats and terminals there are not asked again.', { folder: words(page.root) }) : t('Claude Code keeps a yes in a list of its own, for this folder and for every folder inside it that is no repository of its own. Chats and terminals there are not asked again.')} ${t('Say yes only if you know where this folder comes from.')}`}`.trim()));
    if (trust && !shut && page.below) this.element.append(note(t('You said no to what these folders bring, and this yes would count there as well: {folders}', { folders: words(page.below.join(' · ')) + (page.more ? ` +${page.more}` : '') })));
    if (!trust) this.element.append(note(t('Claude Code remembers this yes: later starts in this mode do not ask again, possibly in other folders too.')));
    if (!shut) this.actions.append(this._button('chat-perm-allow', trust ? t('Yes, trust this folder') : t('Yes, I accept'), 'yes')); this.actions.append(this._button('chat-perm-deny', t('No, do not start'), 'no'));
    const there = el('button', 'chat-perm-btn secondary', { type: 'button', textContent: tc('interactive', 'Go to the terminal') }); there.addEventListener('click', () => this.show()); this.actions.append(there); this.element.append(this.actions, this.says);
  }
  _button(cls, text, say) { const b = el('button', `chat-perm-btn ${cls}`, { type: 'button', textContent: text }); b.addEventListener('click', () => { if (!this.out && pressVerdict({ since: this.since, now: performance.now() }).ok) void this.answer(say); }); this.buttons.push(b); return b; }
  async answer(say) {
    this.out = true; for (const b of this.buttons) b.disabled = true; this.says.textContent = t('Sending your answer…'); const r = await this.hand.act('page', { page: this.page.is, say, card: this.page.card }); if (r.ok) return;   // (it goes when the program has moved on)
    let c = this; while (c.next) c = c.next; c.says.textContent = whyNot(r); if (r.code === 'page-gone' || r.code === 'ended') return; this.out = false; for (const b of this.buttons) b.disabled = false;
  }
  end() { this.element.remove(); }
  /** the hub says something else about this page by now, and another card takes its place: what became of a press here is said on that one */
  moved(next) { this.next = next; }
}

/** WHAT CLAUDE GOT WAS NOT WHAT WAS PRESSED (src/interactive-told.js): said here for as long as it holds, for such asks stand on the program's own screen from then on. Without words: a hub that started since knows only that */
const offWords = ({ kind, why, words: got }) => {
  const then = kind === 'question' ? t('From now on this conversation asks its questions in the terminal.') : t('From now on this conversation asks for permission in the terminal.'), shown = words(got || '');
  return why === 'question' ? `${t('Claude was told something else than what you answered: “{words}”.', { words: shown })} ${then}` : why ? `${t('You said no, and what Claude got was no refusal: “{words}”.', { words: shown })} ${then}` : `${t('What was pressed here once arrived as something else.')} ${then}`;
};
/** all of them, the oldest first */
export class InteractiveAsks {
  constructor({ hand, show, open = null, who = null, words = () => { }, says = () => { } }) { Object.assign(this, { hand, show, open, who, cards: new Map(), over: (text, r) => { if (text) words(text); if (r) says(r); } }); this.element = el('div', 'ixa'); this.element.hidden = true; this.off = el('div', 'ixa-off'); this.off.setAttribute('role', 'status'); this.off.hidden = true; this.element.append(this.off); }
  /** …a page's card is made anew where anything that stands on it is another by now: a yes is for what the person has read */
  told(facts) {
    const page = facts && facts.stage === 'page' && facts.page?.rows ? facts.page : null, asks = facts && facts.stage === 'runs' ? (facts.open || []).filter((a) => a.held) : page ? [{ id: `page ${JSON.stringify(page)}`, page }] : [], ids = new Set(asks.map((a) => a.id));
    let moved = false; let left = null; for (const [id, c] of this.cards) if (!ids.has(id)) { moved = true; left = c; const had = c.element.contains(document.activeElement); c.end(); this.cards.delete(id); if (had) this.left?.(); }
    for (const a of asks) if (!this.cards.has(a.id)) { moved = true; const c = a.page ? new Page(a.page, { hand: this.hand, show: this.show, open: this.open }) : new Ask(a, { hand: this.hand, show: this.show, over: this.over, who: this.who, grew: () => this.slid() }); this.cards.set(a.id, c); this.element.append(c.element); if (a.page && left instanceof Page && left.page.is === a.page.is) left.moved(c); }
    const off = facts && facts.stage === 'runs' ? (facts.off || []).map(offWords).join('\n') : ''; if (this.off.textContent !== off) { this.off.textContent = off; this.off.hidden = !off; moved = true; }
    if (moved) this.slid();   // one came or went
    this.element.hidden = !this.cards.size && !off;
  }
  /** this page's list tells more of who asks, or something else of it */
  named() { if ([...this.cards.values()].filter((c) => c.named?.()).length) this.slid(); }
  /** they stand elsewhere now (one of them came or went; what stands below them grew): a press that was meant for something else is none for them */
  slid() { for (const c of this.cards.values()) c.since = performance.now(); }
  has(id) { return id === undefined ? this.cards.size > 0 : this.cards.has(id); }
  /** the person is sent to one of them */
  go(id) { const c = id === undefined ? [...this.cards.values()][0] : this.cards.get(id); if (!c) return false; c.element.scrollIntoView({ block: 'nearest' }); c.element.focus({ preventScroll: true }); return true; }
  dispose() { for (const c of this.cards.values()) c.end(); this.cards.clear(); this.element.remove(); }
}
