'use strict';
// WHAT A PERSON SENT AND NO PROGRAM HAS YET, SEEN (主开发 r19146 / r19151; the hub's half: src/server/user-input.js waitingOf). A message that waits in front of its door (an agent that still starts, a long text whose file
// lands, a pool move) had left the box and stood nowhere: that is what a person takes for lost. Here it is the bubble it will be, dimmed, with one mark.
//
//   ① THE HUB'S LIST IS THE ONLY SOURCE. Every page of the conversation is told the whole list at each change, and has it in the answer to its attach: a second device and a reload draw the same. Nothing here sends, keeps
//     or gives back words, and no press on it does: the one page that sent the message does that, as ever (chat-input).
//   ② IT IS NO MESSAGE TO ANYTHING ELSE. Its place is a box of its own BESIDE the message list, never a row in it: the pager, the search, the minimap, the marks of a rewind and a fork, and every walk over the list's
//     cards see none of it. The list hugs its cards while something waits (chat.css), so a waiting bubble stands where the message will.
//   ③ IT GOES IN THE STEP ITS MESSAGE IS DRAWN (`landed`, by the message's id; the hub draws the message before it tells the shorter list): never both, never neither.
//   ④ A CONVERSATION THAT ENDED BEFORE THAT leaves it standing, marked «Not delivered», for as long as this page shows that conversation; its whole words are said beside it (chat-view _giveRefusedBack), for a reload
//     or another hub has no more than that.
//   ⑤ NONE LEAVES IN SILENCE (round 996). A row the list does not name any more WENT (the hub says so), or it stands in the conversation or in this page's box again (`stands`: a Stop gives it back, by the page that sent it
//     or, where that one is gone, by the hub). That may come a moment later than the list. One that stands nowhere by then stays, with its words, «Not delivered»: a hub that was started anew knows nothing of it.
import { t } from './i18n.js';

const ASKED_MS = [60, 300, 1200, 3000];   // after the list without it: when the page asks once more where it stands
/** The words of a message, as its bubble says them */
export const wordsOfMessage = (m) => (Array.isArray(m && m.content) ? m.content : []).filter((b) => b && b.type === 'text').map((b) => b.text || '').join('');

/** `draw(msg)` → the bubble of a message, `chip(el, msg)` its mark (both the view's own renderer's); `follow()`: the list's height changed under a reader who stands at its end; `stands(row)` → 'drawn' (in the conversation) ·
 *  'box' (back in this page's input box, with its pictures) · '' */
export function createWaits({ draw, chip, follow = () => {}, stands = () => '' }) {
  const el = document.createElement('div'), box = document.createElement('div'), rows = new Map();   // msgId → { id, el, lost, leaves, text, cut, n, names, sent }
  el.className = 'chat-waits hidden'; box.className = 'chat-waits-in'; el.appendChild(box);
  const words = (r, starting) => [r.cut ? t('shown in part') : '', r.attachments ? t('{n} attachment(s)', { n: r.attachments }) : '', starting ? t('Waiting for the agent to start') : t('Waiting to go')].filter(Boolean).join(' · ');
  const never = (x) => [t('Not delivered'), x.cut ? t('shown in part') : '', x.names.length ? x.names.join(', ') : x.n ? t('{n} attachment(s)', { n: x.n }) : ''].filter(Boolean).join(' · ');   // (its pictures are not drawn here: by their names)
  const mark = (x, text, lost) => chip(x.el, lost ? { role: 'user', queueState: 'undelivered', waitsFor: never(x) } : { role: 'user', queueState: 'queued', waitsFor: text });
  const shown = () => { const was = el.classList.contains('hidden'); el.classList.toggle('hidden', rows.size === 0); if (was !== (rows.size === 0) || rows.size) follow(); };
  const add = (r) => {
    const b = draw({ id: 'waits-' + r.msgId, role: 'user', status: 'complete', ts: r.at || null, typed: true, content: [{ type: 'text', text: String(r.text || '') + (r.cut ? '…' : '') }] }) || document.createElement('div');
    b.classList.add('chat-msg', 'chat-msg-waits'); b.dataset.waits = r.msgId; delete b.dataset.msgId; box.appendChild(b);
    const x = { id: r.msgId, el: b, lost: false, leaves: null, text: String(r.text || ''), cut: r.cut === true, n: r.attachments || 0, names: Array.isArray(r.names) ? r.names.map(String) : [], sent: Number(r.at) }; rows.set(r.msgId, x); return x;
  };
  const drop = (id) => { const x = rows.get(id); if (!x) return false; x.el.remove(); rows.delete(id); return true; };
  const giveUp = (x) => { x.lost = true; x.leaves = null; mark(x, '', true); };
  /** the list is without it, and nobody said that it went: ⑤ */
  const leave = (x) => {
    const asks = x.leaves = {}, ask = (i) => {
      if (rows.get(x.id) !== x || x.leaves !== asks) return;   // landed, given back, marked, or on the list again
      if (stands(x)) drop(x.id); else if (i < ASKED_MS.length) { setTimeout(() => ask(i + 1), ASKED_MS[i] - (ASKED_MS[i - 1] || 0)); return; } else giveUp(x);
      shown();
    };
    ask(0);
  };
  return {
    el,
    /** the hub's whole list. `went`: those that left it since the last one because their program has them; `fresh`: the answer to an attach: what was marked before goes where it stands elsewhere by now */
    set(sends, { starting = false, fresh = false, went = null } = {}) {
      const list = (Array.isArray(sends) ? sends : []).filter((r) => r && r.msgId != null).map((r) => ({ ...r, msgId: String(r.msgId) })), now = new Set(list.map((r) => r.msgId)), gone = new Set((Array.isArray(went) ? went : []).map(String));
      for (const [id, x] of [...rows]) {
        if (now.has(id)) continue;
        if (gone.has(id) || (x.lost && fresh && stands(x))) drop(id); else if (!x.lost && !x.leaves) leave(x);
      }
      for (const r of list) { const x = rows.get(r.msgId) || add(r); x.lost = false; x.leaves = null; mark(x, words(r, starting), false); }
      shown();
    },
    /** the message itself is drawn: its place is taken. `words`: one that did not go, and was sent again, is not shown as well */
    landed(id, words = '') {
      const was = id != null && drop(String(id)), again = words ? [...rows.values()].find((x) => x.lost && !x.cut && x.text === words) : null;
      if (again) drop(again.id);
      if (was || again) shown();
      return was;
    },
    /** its words stand in the input box again */
    back(id) { if (id != null && drop(String(id))) shown(); },
    /** the conversation ended before it went */
    lost(id) { const x = rows.get(String(id)); if (x) giveUp(x); },
    /** the conversation was drawn anew */
    judge() { let off = false; for (const x of [...rows.values()]) if ((x.lost || x.leaves) && stands(x) === 'drawn') off = drop(x.id) || off; if (off) shown(); },
    has: () => [...rows.values()].some((x) => !x.lost),
    ids: () => [...rows.keys()],
  };
}
