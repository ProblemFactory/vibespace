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
import { t } from './i18n.js';

/** `draw(msg)` → the bubble of a message, `chip(el, msg)` its mark (both the view's own renderer's); `follow()`: the list's height changed under a reader who stands at its end */
export function createWaits({ draw, chip, follow = () => {} }) {
  const el = document.createElement('div'), box = document.createElement('div'), rows = new Map();   // msgId → { el, lost }
  el.className = 'chat-waits hidden'; box.className = 'chat-waits-in'; el.appendChild(box);
  const words = (r, starting) => [r.cut ? t('shown in part') : '', r.attachments ? t('{n} attachment(s)', { n: r.attachments }) : '', starting ? t('Waiting for the agent to start') : t('Waiting to go')].filter(Boolean).join(' · ');
  const mark = (x, text, lost) => chip(x.el, lost ? { role: 'user', queueState: 'undelivered' } : { role: 'user', queueState: 'queued', waitsFor: text });
  const shown = () => { const was = el.classList.contains('hidden'); el.classList.toggle('hidden', rows.size === 0); if (was !== (rows.size === 0) || rows.size) follow(); };
  const add = (r) => {
    const b = draw({ id: 'waits-' + r.msgId, role: 'user', status: 'complete', ts: r.at || null, typed: true, content: [{ type: 'text', text: String(r.text || '') + (r.cut ? '…' : '') }] }) || document.createElement('div');
    b.classList.add('chat-msg', 'chat-msg-waits'); b.dataset.waits = r.msgId; delete b.dataset.msgId; box.appendChild(b);
    const x = { el: b, lost: false }; rows.set(r.msgId, x); return x;
  };
  const drop = (id) => { const x = rows.get(id); if (!x) return false; x.el.remove(); rows.delete(id); return true; };
  return {
    el,
    /** the hub's whole list. `fresh`: the answer to an attach: what an ended conversation left standing goes too */
    set(sends, { starting = false, fresh = false } = {}) {
      const list = (Array.isArray(sends) ? sends : []).filter((r) => r && r.msgId != null).map((r) => ({ ...r, msgId: String(r.msgId) })), now = new Set(list.map((r) => r.msgId));
      for (const [id, x] of [...rows]) if (!now.has(id) && (fresh || !x.lost)) drop(id);
      for (const r of list) { const x = rows.get(r.msgId) || add(r); x.lost = false; mark(x, words(r, starting), false); }
      shown();
    },
    /** the message itself is drawn: its place is taken */
    landed(id) { const was = id != null && drop(String(id)); if (was) shown(); return was; },
    /** the conversation ended before it went */
    lost(id) { const x = rows.get(String(id)); if (!x) return; x.lost = true; mark(x, '', true); },
    has: () => [...rows.values()].some((x) => !x.lost),
  };
}
