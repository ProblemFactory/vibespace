// chat-cleared.js: A CHAT THAT WAS CLEARED, THE PAGE's HALF (row B-8656, 主开发 r17938; the hub's: src/server/cleared-line.js) ⇒ kb-file-structure «THE LINE OF A CHAT THAT WAS CLEARED».
// The window goes on with a new conversation, in the list there are two, and one line in the window opens the one before. The messages above that line stay to be read till the window is drawn
// anew: each says so itself (`beforeClear`, src/message-manager.js), and no rewind and no fork starts from one, for this window's program holds none of them. Drawn anew it begins with the line.
// Installed on ChatView.prototype at chat-view.js's module tail, as chat-view-seek.js is.
// …AND A CHAT WHOSE PROGRAM HAS NO CLEAR (主开发 r18488): the typed word is caught before it is sent, and a new session is offered (`_noClearHere`).
import { t } from './i18n.js';
import { escHtml, showConfirmDialog, stripCwdHostLabel } from './utils.js';
import { getBackendMeta } from './agent-meta.js';
import { capsOf } from '../backend-caps.js';
import { vsLinkHtml, linkTargetOf } from './internal-link-door.js';

export const CLEARED_LINE_CLASS = 'chat-cleared-line';
const HERE = '\uE000';   // (a sign no translation holds: where the link goes)
export const beforeClearWords = () => t('These messages are from before the clear. The line «Cleared» below them opens that conversation.');
export const isClearedLine = (msg) => msg?.noticeKind === 'harness-informational' && msg.content?.[0]?.say === 'cleared';

/** the line's words, the conversation before as a link by the name it has now, else the one it was left with. The list of conversations may not have it yet, a moment after the clear: the line is the hub's own word that there is one */
export function clearedLineHtml(params, backend = 'claude') {
  const ref = `${backend}:${params.id}`, known = linkTargetOf('conversation', ref), name = known.name || params.name || t('the conversation before');
  const link = vsLinkHtml('conversation', ref, escHtml(name), { cls: 'chat-link chat-vs-link', attrs: ` data-vs-kind="conversation" data-vs-ref="${escHtml(ref)}"`, target: { state: 'known', name } });
  const words = params.begun ? t('This conversation began at a clear. Before it: {name}', { name: HERE }) : t('Cleared. Before it: {name}', { name: HERE });   // (`begun`: older cards of its own can come above this line)
  return escHtml(words).replace(HERE, () => link);
}

export function installChatCleared(ChatView) {
  Object.assign(ChatView.prototype, {
    /** A TYPED «/clear» WHERE THIS PROGRAM'S CHAT HAS NONE, by its caps row (`chatClear: 'text'`: its wrapper hands the word on as a message, so a turn is paid and nothing is cleared). Nothing is sent, the word stays in
     *  the box, and the press opens the New Session form with this chat's program, machine, folder and Task Groups; who pays, the model and the permissions are the form's, picked there before anything starts. A program
     *  whose own list of commands names it has it, and one whose row says nothing is not spoken for → true: taken here */
    _noClearHere() {
      const ids = this._getSessionIds(), backend = ids.backend || 'claude'; if (capsOf(backend).chatClear !== 'text' || (this._chatInput?._slashCommands || []).some((c) => String(c).toLowerCase() === '/clear')) return false;
      if (this._noClearAsks) return true;   // (its question stands already)
      this._noClearAsks = true;
      showConfirmDialog({ title: t('{program} has no /clear in a chat', { program: getBackendMeta(backend).label }), message: t('Nothing was sent. In this chat /clear goes out as a message: it would use a turn and clear nothing. For an empty conversation, start a new session; the form opens with this chat’s agent, machine, folder and Task Groups.'), confirmText: t('New session…') }).then((yes) => {
        this._noClearAsks = false; if (!yes) return;
        this._chatInput?.dropWord(/^\/clear$/i);
        const sb = this.app.sidebar, row = (sb?._allSessions || []).find((s) => s.webuiId === this.sessionId) || null;
        this.app.showNewSessionDialog({ cwd: stripCwdHostLabel(ids.cwd || ''), backend, hostId: ids.host || undefined, taskIds: row ? (sb._getSessionTaskGroups?.(row) || []).map((g) => g.id) : [] });
      });
      return true;
    },
    /** THE LINE CAME LIVE. From here on this window is the new one's: its older pages, its map, its forks and its search are asked under that one's id (`_clearedTo`, before the list of conversations says it), and
     *  what it knew of the other one's file goes, by the road of a window whose list is another one: its whole answer, laid where the reader stands */
    _clearedHere(msg) {
      const p = msg.content[0].params || {};
      for (const m of this._messages) { if (m.id === msg.id) break; m.beforeClear = true; m.wentAlong = false; m.srcLine = null; }
      this._clearedIs(p.id, p.of);
      this._clearedAway([msg]);
      if (this._readOnly) return;
      this._listOther = true; this._seqPoisoned = true;
      setTimeout(() => { if (!this._disposed && !this._disconnected && this._seqPoisoned) this._reattach(); }, 0);   // (the ops of the same step are applied first)
    },
    /** which conversation this window is, by the hub's own word, before the list of conversations says it */
    _clearedIs(from, to) {
      const spec = this.winInfo?._openSpec; if (!to) return;
      this._clearedTo = { from, to }; if (spec) { spec.backendSessionId = to; spec.sessionKey = `${spec.backend || 'claude'}:${to}`; }
    },
    /** A MESSAGE CAME BACK, FOR IT WAS TYPED IN THE CONVERSATION BEFORE A CLEAR THAT THIS PAGE HAD NOT HEARD OF (row B-f5dc; `typedIn`, `now`: the hub's word). This window is the new one's from here on, so the next press reaches it, and it is drawn
     *  anew with its line. Where nobody had spoken to the one before there is no line, and only this says it */
    _clearedMeanwhile(msg) {
      if (!msg.now || this._clearedTo?.to === msg.now) return;
      this._clearedIs(msg.typedIn, msg.now); if (this._readOnly) return;
      setTimeout(() => { if (!this._disposed && !this._disconnected) this._reattach(); }, 0);
    },
    /** WHAT THE BAR SAYS IS THIS CONVERSATION'S ALONE: the goal, the context and the cost of the one before go, once for each clear. A page that was away as the line came hears it of the hub's answer (`begunAtClear`: which conversation this window's is, begun at a clear, and which one was before it; the
     *  line itself may lie above what that answer brings), else finds the line in the list it is handed (`msgs`), and asks here before what the answer says of the new one is laid → true: a clear this page had not heard of, so the cards that stand are another conversation's */
    _clearedAway(msgs, answer = null) {
      const told = answer?.begunAtClear || null; let of = told?.of || null; if (!of) for (const m of msgs || []) if (isClearedLine(m)) of = m.content[0].params?.of || m.id;
      if (!of || of === this._barOf) return false;
      if (told) this._clearedIs(told.before, told.of);
      this._barOf = of; this._statusBar?.cleared?.(); return true;
    },
    /** …the same question alone, changing nothing: a window that would lay what it missed below its cards is drawn anew instead (_reattach) */
    _clearedSince(answer) { const of = answer?.begunAtClear?.of; return !!of && of !== this._barOf; },
    /** the id the list of conversations gives this window, unless that is still the one before the clear, or none yet (then the list says the window's own name) */
    _idSinceClear(said) { const c = this._clearedTo; return c && (!said || said === c.from || said === this.sessionId) ? c.to : said; },
    /** AT THE TOP: what stands above is another conversation's, and the line says which. Is the line itself the first card, it is the word there: nothing more is said → true: said, or nothing to say */
    _clearedAtTop() {
      const top = this._messageList?.querySelector?.('.chat-msg'); if (!top) return false;
      if (top.classList.contains(CLEARED_LINE_CLASS)) return true;
      if (this._messages?.[0]?.beforeClear !== true) return false;
      this._showHistoryStatus(beforeClearWords(), { kind: 'info', autoHideMs: 6000 });
      return true;
    },
  });
}
