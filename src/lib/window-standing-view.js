// WHAT A PAGE SAYS OF A TERMINAL WHOSE PROGRAM WENT ON WITH ANOTHER CONVERSATION, AND THE WAYS ON (row B-0848; of a program whose caps row says that it can: Claude's, and Codex's since row B-9a0f).
//
// The rule and the facts are the hub's (src/window-standing.js standingShown; a live row carries them as `standing` while the window is nobody, and as
// `wentOn` once it has let a conversation go). Here: the words, one table for the bar in the terminal and for the rows of the list, and the two acts. Both
// acts are made of acts that stand: «Terminate and open» is the road of «Terminate session», and then, once the hub has said that the program ended, the
// list's own Resume of the conversation; «Restart» is the same end, and then a new conversation in that window's place, started as that window was
// (`startsOver`: the hub lays what its create was asked with). A program that did not end is never followed by a start.
// The words and which of them stand are PURE (standingWords, rowWords, insideOf); the methods are laid on App (installWindowStanding).
import { t } from './i18n.js';
import { fetchJson, showConfirmDialog, showToast, stripCwdHostLabel } from './utils.js';
import { IN_TERMINAL, MAY_BE_IN_TERMINAL, leftOutRefusal } from '../window-standing.js';
import { i18nParams } from './stopped-why.js';
import { pressInternalLink } from './internal-link-door.js';   // the press that opens the conversation before, as the line «Cleared» of a chat does (row B-8656)
import { closeX, putAway } from './put-away.js';
import { capsOf } from '../backend-caps.js';   // which programs can go on with another conversation inside a terminal: their caps row, never an id
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place

/** how long a press waits for the hub's word that the program ended */
const END_MS = 30000;
/** how long the hub's word that a terminal ended, or left a conversation, stands over this page's list, which hears of it a moment later */
const FREE_MS = 15000;

const REASON = Object.freeze({
  'no-answer': () => t('its program has not answered'),
  'no-file': () => t('that conversation has no file yet'),
  'no-program': () => t('its program was not found'),
  record: () => t('VibeSpace lost its note of it'),
});
/** THE BAR OVER AN OLDER CONVERSATION that the window would go on with (row B-0848, step two; the hub's words of it: src/window-standing.js standingShown): what to do, one line for what goes with it, and the one other way. Where the last message changed nothing: what works here and what does not, for the program
 *  answered that message and works on below, and then why, and what to do about it. → { text, more?, older: true, presses: ['open'] | [] } or null */
const STAYS = Object.freeze({
  mode: () => t('Why: this terminal does not ask you first as that conversation did. To use the tools, press Shift+Tab for a permission mode that asks you more, then send a message.'),
  tools: () => t('Why: a tool is forbidden to that conversation, and this terminal does not forbid it.'),
  'not-told': () => t('Why: this terminal may be allowed more than that conversation was.'),
  'not-read': () => t('Why: VibeSpace cannot read right now what that conversation may do. Send a message again in a moment.'),
  elsewhere: () => t('Why: it may still be open in another window. Go on there, or send a message here again in a moment.'),
});
const staysWords = (why, name) => ({ more: (STAYS[why] || STAYS['not-told'])(), ...(why !== 'elsewhere' ? { text: t('You can go on talking here, but the conversation “{name}” cannot use VibeSpace\'s tools (Task Groups, messages to other agents and more)', { name }) }
  : { text: t('The conversation “{name}” cannot use VibeSpace\'s tools here (Task Groups, messages to other agents and more)', { name }), presses: [] }) });   // (its window is not known here, or the bar would lead to it: a press would end this terminal for a start the hub may refuse)
const olderWords = (st, name) => { const w = st.stays ? staysWords(st.stays, name) : st.invites ? { text: t('Send a message below to go on with the conversation “{name}”', { name }), more: t('It then uses the account of this terminal.') } : null; return w ? { presses: ['open'], ...w, kind: 'other', older: true } : null; };
const short = (id) => String(id || '').slice(0, 8);
const idOf = (s) => (s && (s.backendSessionId || s.sessionId)) || '';
const isChat = (s) => !!s && s.webuiMode === 'chat', goesOn = (s) => !!s && capsOf(s.backend).terminalGoesOn === true, onOf = (s) => (s && s.host) || null;   // (`onOf`: the machine of a row, null: this one. Two machines may hold a copy each of one conversation: a terminal of one runs nothing of the other's)

/** THE BAR (and the terminal's own row), or null: nothing to say. `name` = the name the list has for the conversation it runs · `at` = { id, name } of another open window that holds
 *  that conversation → { kind, text, more?: a line of its own under it, older?: the text is what to do (olderWords), presses: ['open' | 'go' | 'restart'] } */
export function standingWords(st, { name = '', at = null, chat = false } = {}) {
  if (!st) return null;
  if (chat) return chatWords(st);
  const who = name || short(st.named);
  // (what a person left the one before it out of is not written for this one yet, and why: said at once, for the hub knows it at its first look, and asks on. Never «open», for in a window of its own it would be left
  // out of nothing, and the hub refuses that start)
  // (one that is not taken as this window's own either, row B-1222: nothing comes on here once that is written, so the bar promises nothing: it says that it opens nowhere yet, in the words of that refusal)
  if (st.out && !st.was && !at && st.unproven) { const { i18n } = leftOutRefusal({ id: st.named, name: who, why: st.out, full: st.full }); return { kind: 'left-out', presses: ['restart'], text: t('This terminal now runs “{name}”, not the conversation it was opened for. Groups, messages and VibeSpace\'s tools are off here. {why}', { name: who, why: t(i18n.key, i18nParams(i18n)) }) }; }
  if (st.out && !st.was && !at) return { kind: 'left-out', presses: ['restart'], text: st.out === 'locked' ? t('This terminal now runs “{name}”. You left the conversation before it out of a stored secret, and VibeSpace can save that for this one only while the vault is unlocked. Until it is saved, groups, messages and VibeSpace\'s tools are off here. Unlock the vault (Unlock… at the top of the page): VibeSpace saves it then.', { name: who })
    : st.out === 'unread' ? t('This terminal now runs “{name}”. VibeSpace cannot read right now what the conversation before it is left out of. Until it can, groups, messages and VibeSpace\'s tools are off here. VibeSpace tries again at your next message.', { name: who })
      : st.out === 'full' && st.full ? t('This terminal now runs “{name}”. You left the conversation before it out of “{row}”, and the list of who is left out there is full. Until this one is on it, groups, messages and VibeSpace\'s tools are off here. Take an entry off that list: VibeSpace tries again at your next message.', { name: who, row: [t(st.full.kind), st.full.name].filter(Boolean).join(' · ') })
        : t('This terminal now runs “{name}”. You left the conversation before it out of a permission, and VibeSpace could not save that for this one yet. Until it is saved, groups, messages and VibeSpace\'s tools are off here. VibeSpace tries again at your next message.', { name: who }) };
  if (st.is === 'asking') return st.late ? { kind: 'asking', text: t('Checking which conversation this terminal runs now…'), presses: [] } : null;
  const older = st.is === 'other' && !at && !st.fresh ? olderWords(st, who) : null; if (older) return older;
  if (st.is === 'other' && st.ran) return at ? { kind: 'held', text: t('This terminal is back in “{name}”, which ran here before the last new conversation. Groups, messages and VibeSpace\'s tools are off here. “{name}” is open in “{window}”: go on there.', { name: who, window: at.name }), presses: ['go', 'restart'] }   // (it is the very one it was opened for, or one that began here: row B-9a0f, round 991)
    : { kind: 'other', text: t('This terminal is back in “{name}”, which ran here before the last new conversation. Groups, messages and VibeSpace\'s tools are off here. In a window of its own “{name}” has them. This terminal is terminated for that, and what its program is doing now ends.', { name: who }), presses: ['open', 'restart'] };
  if (st.is === 'other' && at) return { kind: 'held', text: t('This terminal now runs “{name}”, not the conversation it was opened for. Groups, messages and VibeSpace\'s tools are off here. “{name}” is open in “{window}”: go on there.', { name: who, window: at.name }), presses: ['go', 'restart'] };
  if (st.is === 'other' && st.fresh) return { kind: 'fresh', text: t('VibeSpace could not confirm that this new conversation began here. Groups, messages and VibeSpace\'s tools are off here. Restart begins a new one in this terminal, with the groups and settings it was opened with.'), presses: name ? ['restart', 'open'] : ['restart'] };
  if (st.is === 'other') return { kind: 'other', text: t('This terminal now runs “{name}”, not the conversation it was opened for. Groups, messages and VibeSpace\'s tools are off here. In a window of its own “{name}” has them. This terminal is terminated for that, and what its program is doing now ends.', { name: who }), presses: ['open', 'restart'] };
  return { kind: 'unknown', text: t('VibeSpace cannot tell which conversation this terminal runs now ({reason}). Groups, messages and VibeSpace\'s tools are off here. It asks again at your next message.', { reason: (REASON[st.why] || REASON['no-answer'])() }), presses: ['restart'] };
}
/** …AND OF A CHAT (row B-8656): it is nobody for one thing alone, what a person left the conversation before the clear out of is not saved for the new one yet. No press stands with it: it is tried again by itself */
function chatWords(st) {
  if (!st.out && st.is === 'asking') return st.late ? { kind: 'asking', text: t('Saving what you left the conversation before the clear out of…'), presses: [] } : null;
  return { kind: 'left-out', presses: [], text: st.out === 'locked' ? t('This chat went on with a new conversation. You left the one before it out of a stored secret, and VibeSpace can save that for the new one only while the vault is unlocked. Until it is saved, groups, messages and VibeSpace\'s tools are off here. Unlock the vault (Unlock… at the top of the page): VibeSpace saves it then.')
    : st.out === 'unread' ? t('This chat went on with a new conversation. VibeSpace cannot read right now what the one before it is left out of. Until it can, groups, messages and VibeSpace\'s tools are off here. VibeSpace tries again at your next message.')
      : st.out === 'full' && st.full ? t('This chat went on with a new conversation. You left the one before it out of “{row}”, and the list of who is left out there is full. Until the new one is on it, groups, messages and VibeSpace\'s tools are off here. Take an entry off that list: VibeSpace tries again at your next message.', { row: [t(st.full.kind), st.full.name].filter(Boolean).join(' · ') })
        : t('This chat went on with a new conversation. You left the one before it out of a permission, and VibeSpace could not save that for the new one yet. Until it is saved, groups, messages and VibeSpace\'s tools are off here. VibeSpace tries again at your next message.') };
}
export const pressLabel = (press, { name = '', window = '', older = false } = {}) => (press === 'open' && older ? t('Go on with it in a window of its own (this terminal ends)') : press === 'open' ? t('Terminate and open “{name}”', { name }) : press === 'go' ? t('Go to “{window}”', { window }) : t('Restart'));

/** THE OPEN TERMINAL THAT RUNS CONVERSATION `id`, OR MAY, among the live rows → { terminal, window, maybe, text, out? } or null. `maybe`: it was opened for that one, and is not proven to have left it · `out`: it is opened
 *  nowhere yet, with that terminal ended or not (leftOutRefusal, as the hub says it) */
export function insideOf(rows, { id, name = '', except = null, hostId } = {}) {   // `hostId`: that conversation's machine, where it is known
  if (!id) return null;
  for (const w of rows || []) {
    const st = goesOn(w) && (hostId === undefined || onOf(w) === (hostId || null)) && w.webuiId && w.webuiId !== except ? w.standing : null; if (!st) continue;
    const maybe = st.named !== id; if (maybe && st.was !== id) continue;
    const window = w.webuiName || w.name || 'Session';
    if (st.out && !maybe) { const { i18n } = leftOutRefusal({ id, name, why: st.out, full: st.full }); return { terminal: w.webuiId, window, maybe, out: true, text: t(i18n.key, i18nParams(i18n)) }; }
    return { terminal: w.webuiId, window, maybe, text: maybe ? t(MAY_BE_IN_TERMINAL, { window }) : t(IN_TERMINAL, { name: name || short(id), window }) };
  }
  return null;
}
/** THE ONE LINE A CARD OF THE LIST CARRIES, or null → { kind, text, tip?, add? }: a terminal that is nobody says what its bar says; the conversation it runs, or may still run, says where; one that a window
 *  has left says so, and which of its Task Groups the window's next conversation is not in. `rows` = the live rows with something to say (standRowsOf) */
export function rowWords(s, rows, { name = '', named = null, at = null } = {}) {
  if (!goesOn(s)) return null;
  if (s.standing) { const w = standingWords(s.standing, { name: named || '', at, chat: isChat(s) }); return w ? { kind: w.kind, text: w.more ? `${w.text} · ${w.more}` : w.text, press: w.presses[0] || null, add: w.presses[0] ? pressLabel(w.presses[0], { name: named || short(s.standing.named), window: at ? at.name : '', older: w.older === true }) : '' } : null; }
  if (s.webuiId || s.runsIn || !(rows || []).length) return null;   // (it has a window, or runs in one that goes by another conversation, row B-8c35: no terminal is ended for it)
  const id = idOf(s), inside = insideOf(rows, { id, name, hostId: onOf(s) });
  if (inside && inside.out) return { kind: 'left-out', text: inside.text };
  if (inside) return { kind: inside.maybe ? 'may-run' : 'runs', text: inside.text, press: 'open', add: t('Terminate and open'), inside };
  const w = rows.find((x) => x.wentOn && onOf(x) === onOf(s) && (x.letGo || []).includes(id)); if (!w || s.status !== 'stopped') return null;
  const hand = w.wentOn.was === id ? w.wentOn.hand || [] : [];
  return { kind: 'left', text: (isChat(w) ? t('Its chat went on with a new conversation.') : t('Its terminal went on with another conversation.')) + (hand.length ? ' ' + t('That one is not in {groups}, where this one was put by hand.', { groups: hand.map((g) => `“${g}”`).join(t(', ')) }) : '') };
}
/** WHAT STILL WAITS FOR THE CONVERSATIONS THIS WINDOW WENT ON FROM (row B-8656, 主开发 r18488), in one quiet line, or null: the new conversation is told nothing of it, the person is. `waits` = the live row's `waitsBefore`, { id, n, name }, the
 *  newest first: the hub's one count, which that conversation's own row and bar say too. Each is named by a press that opens it, WAITS_NAMED at most, and then how many more there are → { text, go: [{ id, label }], more } */
const WAITS_NAMED = 3;
export function waitsLine(waits, { chat = false, nameOf = () => '' } = {}) {
  const list = (waits || []).filter((w) => w && w.id && w.n > 0), n = list.length === 1 ? list[0].n : 0; if (!list.length) return null;
  const text = n === 1 ? (chat ? t('1 notice is waiting for the conversation before the clear:') : t('1 notice is waiting for the conversation that ran here before:'))
    : n ? (chat ? t('{n} notices are waiting for the conversation before the clear:', { n }) : t('{n} notices are waiting for the conversation that ran here before:', { n }))
      : chat ? t('Notices are waiting for conversations from before the clear:') : t('Notices are waiting for conversations that ran here before:');
  const named = (w) => nameOf(w.id) || w.name || short(w.id), more = list.length - WAITS_NAMED;
  return { text, go: list.slice(0, WAITS_NAMED).map((w) => ({ id: w.id, label: n ? named(w) : `${named(w)} · ${w.n}` })), more: more > 0 ? t('and {n} more', { n: more }) : '' };
}
export const standRowsOf = (rows) => (rows || []).filter((s) => s && s.webuiId && (s.standing || s.wentOn));
/** WHAT THE TERMINALS OF PAIRED MACHINES HAVE OPEN BESIDE THE ONE IN FRONT (row B-9a0f: Codex lets go of none before it ends; `opens` of a live row) → a Set of «machine id». Their machine's own list says of each that it runs there, which would read as «outside VibeSpace»: it runs in that very terminal, which a start of it names */
export const opensBehind = (rows) => new Set((rows || []).flatMap((s) => (s && s.host && Array.isArray(s.opens) ? s.opens.map((id) => `${s.host} ${id}`) : [])));
/** …and so the status that a row of that machine's list has as a card */
export const statusThere = (s, opens) => (!s.keeperSid && s.status === 'remote-running' && !(opens && opens.has(`${s.host} ${s.sessionId}`)) ? 'external' : 'stopped');

function barEl(words, labels, onPress) {
  const bar = document.createElement('div'), text = document.createElement('span');
  bar.className = 'term-standing-bar'; bar.dataset.standing = words.kind; text.className = 'term-standing-words' + (words.older ? ' lead' : ''); text.textContent = words.text; bar.appendChild(text);
  if (words.more) { const more = document.createElement('div'); more.className = 'term-standing-more'; more.textContent = words.more; text.appendChild(more); }
  for (const press of words.presses) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'term-standing-btn' + (press === words.presses[0] ? '' : ' secondary'); b.dataset.press = press; b.textContent = labels(press);
    b.onclick = (e) => { e.stopPropagation(); onPress(press); };
    bar.appendChild(b);
  }
  return bar;
}

function waitsEl(line, onPress, onAway) {
  const bar = document.createElement('div'), text = document.createElement('span');
  bar.className = 'term-standing-bar term-waits-line'; text.className = 'term-standing-words'; text.textContent = line.text; bar.appendChild(text);
  for (const w of line.go) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'term-standing-btn secondary'; b.dataset.before = w.id; b.textContent = w.label; b.title = t('Go to this conversation');
    b.onclick = (e) => { e.stopPropagation(); onPress(w.id, { x: e.clientX, y: e.clientY, el: b }); };
    bar.appendChild(b);
  }
  if (line.more) { const more = document.createElement('span'); more.className = 'term-waits-more'; more.textContent = line.more; bar.appendChild(more); }
  bar.appendChild(closeX(onAway, { cls: 'term-waits-x' }));   // row B-5e94
  return bar;
}

export function installWindowStanding(App) {
  Object.assign(App.prototype, {
    _rowOfWindow(webuiId) { return (webuiId && (this.sidebar?._allSessions || []).find((s) => s.webuiId === webuiId)) || null; },
    _winOfSession(webuiId) { for (const [winId, term] of this.sessions || []) if (term && term.sessionId === webuiId) return winId; return null; },
    /** what the list knows of conversation `id`: { name, cwd, at: another open window that holds it, or a chat's that went on in it (row B-8c35), win: that window's own row } */
    _knownOf(id, terminal, on = onOf(this._rowOfWindow(terminal))) {   // `on`: that terminal's machine
      const all = this.sidebar?._allSessions || [], row = all.find((s) => goesOn(s) && onOf(s) === on && idOf(s) === id && !s.early?.fork) || null;
      const live = (this.sidebar?._webuiSessions || []).find((w) => w.runs === id && goesOn(w) && onOf(w) === on && !w.early?.fork);   // the hub names it beside the terminal's own standing, some seconds before the list has a row for it
      const win = row && row.webuiId ? row : this._rowOfWindow((row && row.runsIn) || (live && live.id)) || row;
      const name = row ? nameOfConv(this.sidebar, row) || short(id) : '';
      return { row, win, name, cwd: row ? row.cwd : '', at: win && win.webuiId && win.webuiId !== terminal ? { id: win.webuiId, name: win.webuiName || name } : null };
    },
    /** a card's line, by the rows that have something to say (sidebar-render) */
    _standLineOf(s) {
      const rows = this.sidebar?._standRows || []; if (!s || (!s.standing && !rows.length)) return null;
      const x = s.standing && s.standing.named ? this._knownOf(s.standing.named, s.webuiId) : null;
      return rowWords(s, rows, { name: nameOfConv(this.sidebar, s), named: x ? x.name : null, at: x ? x.at : null });
    },
    _standPress(s, line) {
      if (s.standing) return this._standingPress(s.webuiId, line.press);
      return line.inside ? this.openInsteadOf({ ...line.inside, id: idOf(s), name: nameOfConv(this.sidebar, s, { own: true }), cwd: s.cwd, hostId: onOf(s) }) : undefined;
    },

    /** THE BAR IN THE TERMINAL ITSELF, above its screen, and in a chat above its status line: drawn, changed and taken down by the list's facts alone (sidebar _mergeAndRender) */
    paintStandings() {
      for (const [, term] of this.sessions || []) {
        const chat = !!term && !term.terminal && !term.interactive, foot = chat ? term._statusBar?.element : null, box = !term ? null : chat ? foot && foot.parentNode : term.winInfo?.content; if (!box) continue;
        const s = this._rowOfWindow(term.sessionId), st = s && !term.winInfo.exited ? s.standing : null;
        this._paintWaits(term, term.winInfo?.exited ? null : s, box, foot);
        if (!st && !term._standingEl) continue;
        const x = st && st.named ? this._knownOf(st.named, s.webuiId) : { name: '', at: null }, words = standingWords(st, { ...x, chat }), sig = words ? JSON.stringify([words, x.at]) : '';
        if (sig === (term._standingSig || '')) continue;
        term._standingSig = sig; term._standingEl?.remove(); term._standingEl = null;
        if (words) box.insertBefore(term._standingEl = barEl(words, (p) => pressLabel(p, { name: x.name || short(st.named), window: x.at ? x.at.name : '', older: words.older === true }), (p) => this._standingPress(s.webuiId, p)), term._waitsEl || foot || box.firstChild);
      }
    },
    /** …AND UNDER IT WHAT STILL WAITS FOR THE CONVERSATIONS BEFORE (waitsLine), in a chat and in a terminal alike */
    _paintWaits(term, s, box, foot) {
      const waits = s ? this._waitsUnseen(s, term) : null; if (!waits && !term._waitsEl) return;
      const nameOf = (id) => this._knownOf(id, s.webuiId).name, line = waits && waitsLine(waits, { chat: isChat(s), nameOf }), sig = line ? JSON.stringify(line) : '';
      if (sig === (term._waitsSig || '')) return;
      term._waitsSig = sig; term._waitsEl?.remove(); term._waitsEl = null;
      if (line) box.insertBefore(term._waitsEl = waitsEl(line, (id, at) => this._openBefore(s.webuiId, id, at), () => this._waitsAway(s, term, waits)), foot || (term._standingEl ? term._standingEl.nextSibling : box.firstChild));
    },
    /** what waits there and was not seen yet: once that conversation stands open in a window of its own, its own bar says what waits for it, so this line is gone, closed again too, until more comes → the rows of `waitsBefore` it says, or null.
     *  THE HUB REMEMBERS WHAT WAS SEEN (row B-5e94, src/server/hints-seen.js: it leaves such a row out of `waitsBefore`, on every page and after a reload); here is only what this page has told it and does not find in its list yet */
    _waitsUnseen(s, term) {
      const told = term._waitsTold ||= new Map(), open = new Set(), on = s.backend || 'claude', waits = Array.isArray(s.waitsBefore) ? s.waitsBefore : [];
      for (const id of [...told.keys()]) if (!waits.some((w) => w.id === id)) told.delete(id);   // (the hub has it, or nothing waits there any more: what comes from here on is new)
      if (!waits.length) return null;
      for (const [winId, w] of this.wm?.windows || []) { const spec = w && w._openSpec; if (spec && (spec.backend || 'claude') === on && this.sessions?.get(winId)?.sessionId !== s.webuiId) open.add(spec.backendSessionId); }
      const news = waits.filter((w) => w.n > (told.get(w.id) || 0)), list = news.filter((w) => !open.has(w.id)); if (list.length < news.length) this._waitsAway(s, term, news.filter((w) => open.has(w.id)), { pressed: false });
      return list.length ? list : null;
    },
    /** put away: this many wait there and were seen. By its ✕ (the hub refused: it is drawn again, and said), or because that conversation was opened (then this page keeps it, whatever the hub says) */
    _waitsAway(s, term, waits, { pressed = true } = {}) {
      const told = term._waitsTold ||= new Map(), seen = waits.map((w) => ({ id: w.id, n: w.n })); for (const w of seen) told.set(w.id, w.n);
      putAway(s.webuiId, { what: 'before', seen }, pressed ? { back: () => { for (const w of seen) if (told.get(w.id) === w.n) told.delete(w.id); this.paintStandings(); } } : { quiet: true }); if (pressed) this.paintStandings();
    },
    /** a press on its name: that conversation, to be read, as from the line «Cleared» of a chat */
    _openBefore(webuiId, id, at) {
      const s = this._rowOfWindow(webuiId); if (!s) return;
      const w = (s.waitsBefore || []).find((x) => x.id === id);
      pressInternalLink('conversation', `${s.backend || 'claude'}:${id}`, { ...at, opens: { name: this._knownOf(id, webuiId).name || (w && w.name) || '', cwd: stripCwdHostLabel(s.cwd || ''), host: onOf(s) } });
      this.paintStandings();
    },
    _standingPress(webuiId, press) {
      const s = this._rowOfWindow(webuiId), st = s && s.standing; if (!st) return undefined;
      if (press === 'restart') return this.restartAnew(webuiId);
      const x = this._knownOf(st.named, webuiId);
      if (press === 'go') return x.at ? this.attachSession(x.at.id, x.at.name, x.win.cwd, { mode: x.win.webuiMode, backend: x.win.backend || 'claude', backendSessionId: idOf(x.win), hostId: x.win.host || undefined }) : undefined;   // its window here is raised, else one is opened on it
      return this.openInsteadOf({ terminal: webuiId, window: s.webuiName || s.name || 'Session', id: st.named, name: x.name, cwd: x.cwd || s.cwd, hostId: onOf(s) });
    },

    /** one look by the hub, for a press that would act on what this page last heard (`quiet`: no press of anybody's; the hub gives a paired machine some seconds to answer then) → { is: 'own' | 'nobody' | 'unread' | 'gone' (the hub has no such window any more: it was started again on another page, say), id: the conversation the window holds, standing } */
    async askStanding(webuiId, { quiet = false, anew = false } = {}) { const r = await fetchJson(`/api/sessions/${encodeURIComponent(webuiId)}/standing`, { method: 'POST', ...(quiet || anew ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(quiet ? { quiet: true } : { anew: true }) } : {}) }).catch(() => null); return r && !r.error ? r : { is: r && r.code === 'no_window' ? 'gone' : 'unread', id: null, standing: null }; },
    /** a live window whose program can go on by itself, by its caps row (of a paired machine too, row B-8656: one that nobody can ask is answered as the hub holds it). A chat too, where its own line says so, to the
     *  hub; this page may have slept through it, or not be told yet, and its list would name the one that was cleared */
    _goesOnByItself(row) { return !!row && !!row.webuiId && row.status !== 'stopped' && (isChat(row) ? capsOf(row.backend).chatGoesOn === true : (row.webuiMode || '') === 'terminal' && goesOn(row)); },
    /** …AND BEFORE IT IS ENDED TO BE STARTED AGAIN BY ID `id` → the id it is to be started by, or null: said, and nothing ends. `exact`: this press cannot go on with another id than the one it was made on.
     *  No answer from the program: a person's press goes on, for its end was asked for; the pool's own (`quiet`) does not, and is asked again at its next decision */
    async _restartId(row, id, { exact = false, quiet = false } = {}) {
      if (!this._goesOnByItself(row)) return id;
      const chat = isChat(row), r = row.standing && !chat ? { is: 'nobody' } : await this.askStanding(row.webuiId, { quiet });
      const say = (words, more) => { if (!quiet) showToast(words, { type: 'warn', ...more }); return null; };
      if ((r.is === 'unread' || (r.is === 'gone' && !chat)) && quiet) return null;
      if (r.unspoken) {   // row B-9a0f: a Codex terminal that has just begun another conversation, and nobody has spoken in that one: there is nothing to bring back. A Restart begins a new one; another press has nothing to act on yet
        // (…only by a look of now, as `_restartUnspoken`: as the hub held it a moment ago, a first message may be on its way there)
        if (r.is === 'unread' && !exact) return say(t('“{name}” was not restarted: VibeSpace did not answer, so nothing was ended.', { name: row.webuiName || row.name || t('Session') }));
        if (!exact && !quiet) this.restartAnew(row.webuiId); else say(t('This terminal has just begun a new conversation, and nobody has written in it yet. Write something in it first, then try again.')); return null;
      }
      if (chat && r.is === 'unread') return say(t('“{name}” was not restarted: VibeSpace did not answer, so nothing was ended.', { name: row.webuiName || row.name || 'Session' }));
      if (chat && r.is === 'nobody') return say(t('This chat was not restarted yet. {why}', { why: (chatWords(r.standing || row.standing) || { text: '' }).text }).trim(), { duration: 12000 });   // (its new conversation cannot be started while that is not saved, and the one before it is never what a restart brings back)
      if (chat && exact && r.id && r.id !== id) return say(t('This chat has just begun a new conversation. Press again to act on that one.'));
      if (r.is === 'nobody') return say(t('This terminal runs another conversation now, so it was not restarted. The terminal itself says how to go on.'), { duration: 12000 });
      if (exact && r.id && r.id !== id) return say(t('This terminal has just begun a new conversation. Press again to act on that one.'));
      return r.id || id;
    },

    /** …OF A PRESS THAT WAS MADE ON A ROW A WHILE AGO (a menu and a question stood open since), and that ends what this window runs now: does it still run `id`? The hub says (row B-8656: of a chat too) → true: go on */
    async _stillRuns(live, id) {
      const row = this._rowOfWindow(live.webuiId) || live;
      return !this._goesOnByItself(row) || !!(await this._restartId(row, id, { exact: true }));
    },

    /** A START OF A CONVERSATION THAT AN OPEN TERMINAL RUNS, OR MAY: said before a window is closed or a program ended for it (as _forkHolds) → the words, '' where nothing holds, or where another window holds it as its own.
     *  A person's press is asked with the way on (`go`: the start that was asked, once that terminal has ended; `no`: it stays); `ask` false: said alone; `quiet`: not even that */
    _terminalHolds({ backend = 'claude', id, hostId = null, except = null, quiet = false, ask = true, mode = 'terminal', name = '', cwd = '', fromWin = null, go = null, no = null } = {}) {
      if (!goesOn({ backend }) || !(this.sidebar?._standRows || []).length) return '';
      const x = this._knownOf(id, null, hostId || null); if (x.at && x.at.id !== except) return '';
      const inside = insideOf(this.sidebar._standRows.filter((r) => !(this._standFree?.get(`${r.webuiId} ${id}`) > Date.now() - FREE_MS)), { id, name: name || x.name, except, hostId: hostId || null }); if (!inside) return '';
      if (!quiet && !ask) { showToast(inside.text, { type: 'error', ...(inside.out ? { duration: 12000 } : {}) }); if (inside.out) this.askStanding(inside.terminal); }   // (the hub's look saves it where it can now: the next press finds it so)
      else if (!quiet && inside.out) this.openInsteadOf({ ...inside, id, name: name || x.name, cwd: cwd || x.cwd, hostId, backend, mode, fromWin, go, no });   // (nothing to ask yet: no end of that terminal opens the way)
      else if (!quiet) this.askOpenInstead({ ...inside, id, name: name || x.name, cwd: cwd || x.cwd, hostId, backend, mode, fromWin, go, no });
      return inside.text;
    },
    /** …THAT A CHAT HOLDS OPEN (row B-449d, `resume-in-chat`): no chat is ended for it. Said with a press that shows that chat, where this page has its row */
    _sayHeldInChat(msg, text) {
      const row = this._rowOfWindow(msg.inId), name = (msg.i18n && msg.i18n.params && msg.i18n.params.window) || 'Session';
      showToast(text, { type: 'error', duration: 12000, ...(row ? { action: { label: t('Go to “{window}”', { window: name }), run: () => this.attachSession(row.webuiId, row.webuiName || name, row.cwd, { mode: row.webuiMode, backend: row.backend || 'claude', backendSessionId: idOf(row), hostId: row.host || undefined }) } } : {}) });
    },
    async askOpenInstead(ask) {
      const yes = await showConfirmDialog({ title: t('Terminate and open'), message: ask.text, confirmText: t('Terminate and open') });
      if (yes) await this.openInsteadOf(ask); else if (ask.no) ask.no(ask.text);
    },

    /** one act at a time on a terminal, and none after the one that ended it (its row stands in the list a moment longer, and a second press on it would start a second one) → '' or what the person is told */
    _standOnce(webuiId, window) {
      const on = this._standActs ||= new Set(); if (!on.has(webuiId)) { on.add(webuiId); return ''; }
      const said = t('The terminal “{window}” is being terminated already.', { window: window || 'Session' }); showToast(said); return said;
    },
    /** «TERMINATE AND OPEN»: the terminal's program ends, and once the hub has said so the conversation opens, in the window it was asked in (`fromWin`) or in that terminal's place, by the list's own Resume.
     *  Not ended: nothing is opened, and what is said stays */
    async openInsteadOf({ terminal, window = '', id, name = '', cwd = '', hostId = null, backend = (this._rowOfWindow(terminal) || {}).backend || 'claude', maybe = false, out = false, text = '', mode = 'terminal', fromWin = null, go = null, no = null }) {
      const busy = this._standOnce(terminal, window); if (busy) { if (no) no(busy); return; }
      const openAt = this._openStartNow?.(), start = go || ((more) => this.resumeSession(id, stripCwdHostLabel(cwd || ''), name, { mode, backend, backendSessionId: id, hostId: hostId || undefined, ...more }));
      const open = (from) => { (this._standFree ||= new Map()).set(`${terminal} ${id}`, Date.now()); start({ openAt, standingAsked: true, ...(from ? { fromWin: from } : {}) }); };   // (what goes on asks again, and finds this terminal in its way no more)
      if (maybe || out) {   // one look first: by now that terminal may be known to have left it, or to run it as its own (then its window is shown)
        const now = await this.askStanding(terminal), st = now.standing;
        if (now.is === 'own' || (st && st.was !== id && st.named !== id)) { this._standActs.delete(terminal); open(fromWin); return; }
        // `out`: what a person left the one before it out of was not saved when this page last heard. The look saved it where it could: then the way on is asked as ever; where not, why is said, and nothing ends
        if (out) {
          this._standActs.delete(terminal);
          const at = st && insideOf([{ backend, webuiId: terminal, webuiName: window, standing: st }], { id, name });
          if (at && !at.out) { this.askOpenInstead({ ...at, id, name, cwd, hostId, backend, mode, fromWin, go, no }); return; }
          const said = at ? at.text : text; showToast(said, { type: 'error', duration: 12000 }); if (no) no(said); return;
        }
      }
      const win = this._winOfSession(terminal), over = await this._endForGood(terminal);
      if (!over) {
        this._standActs.delete(terminal);
        const words = { window: window || 'Session', name: name || short(id) };
        const said = over === null ? t('The terminal “{window}” has not confirmed yet that it ended, so “{name}” was not opened. Look at that terminal before you try again.', words) : t('The terminal “{window}” was not terminated, so “{name}” was not opened.', words);
        showToast(said, { type: 'warn', duration: 12000 }); if (no) no(said); return;
      }
      open(fromWin || win);
    },
    /** «RESTART» OF SUCH A WINDOW: its program ends, and a new conversation begins in its place, started as that window was. A Codex one is not begun where what the person left the one before out of cannot be saved for it (row B-9a0f): the hub is asked before anything ends (`asked`: it was, by whoever comes here) */
    async restartAnew(webuiId, { asked = null } = {}) {
      const s = this._rowOfWindow(webuiId), openAt = this._openStartNow?.(), win = this._winOfSession(webuiId); if (!s || this._standOnce(webuiId, s.webuiName || s.name)) return;
      const held = (asked || (capsOf(s.backend).threadLocks === true ? await this.askStanding(webuiId, { anew: true }) : {})).held;
      if (held) { this._standActs.delete(webuiId); showToast(t(held.key, i18nParams(held)), { type: 'warn', duration: 12000 }); return; }
      showToast(t('Restarting the session…'));
      const over = await this._endForGood(webuiId);
      if (over === 'gone') { this._standActs.delete(webuiId); showToast(t('VibeSpace does not find this terminal any more, so nothing was started. For a new conversation, press New Session.'), { type: 'warn', duration: 12000 }); return; }   // (restarted elsewhere, or lost at a start of the hub: a second new conversation nobody asked for)
      if (!over) { this._standActs.delete(webuiId); showToast(over === null ? t('The terminal has not confirmed yet that it ended, so nothing was started. Look at it before you try again.') : t('The terminal was not terminated, so nothing was started.'), { type: 'warn', duration: 12000 }); return; }
      const re = win && this.wm.windows.has(win) ? this._reopenWin(win) : null;
      const st = s.standing || {}, ranBefore = [st.was, st.named, s.wentOn && s.wentOn.was, idOf(s)].filter(Boolean);
      this.createSession({ cwd: stripCwdHostLabel(s.cwd || ''), hostId: s.host || undefined, mode: 'terminal', backend: s.backend || 'claude', startsOver: webuiId, ranBefore, openAt, ...(re ? { winBounds: re.place, syncId: re.id } : {}) });
    },
    /** the kill of «Terminate session», and the hub's own word on it → true: the program ended · 'gone': the hub holds no such terminal, which proves no end by this press (what is opened next, the hub's own doors judge) · false: it did not · null: no word of it in this time (END_MS), and it may end yet */
    _endForGood(webuiId) {
      return new Promise((resolve) => {
        let timer = null;
        const done = (ok) => { clearTimeout(timer); this.ws.offGlobal(on); setTimeout(() => resolve(ok), ok ? 400 : 0); };   // (its program writes the last of its file as it ends)
        const on = (m) => { if (m && m.type === 'killed' && m.sessionId === webuiId) done(m.ok !== false || (m.reason === 'not-found' && 'gone')); };   // (the hub answers whoever asked)
        this.ws.onGlobal(on); timer = setTimeout(() => done(null), END_MS);
        this.endConversation(webuiId, undefined, { endTree: true });
      });
    },
  });
}
