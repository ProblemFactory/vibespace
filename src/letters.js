'use strict';
// LETTERS MORE ON AN OPEN CARD (row B-f955, unit one, 主开发 r18790 / r18792, lane card-door-in-chat). PURE — imports nothing, CJS:
// the hub's one place that sends to pages and the page itself read the same rule; the suites drive it directly.
//
// Why: an answer that grows was sent as an edit with THE WHOLE TEXT SO FAR, a hundred times a second (measured: 260 KB a second for a
// text of 2.6 KB, ten times that at 26 KB), and each of them was kept in the ring a returning page is served from. Now a page gets the
// letters that are new, joined for JOIN_MS, and the card stands whole in the message manager at each moment.
//
//   { type: 'msg', sessionId, op: 'letters', id, at, text }    put `text` behind the first `at` letters of card `id`'s open block
//
// Neither numbered nor kept in the ring (src/op-seq.js). The end of the card is the numbered edit of ever, with its whole content.

/** the word a page says at its attach (src/lib/ws.js ATTACH_CAPS) when it knows the frame. One that does not gets the whole text, joined as well */
const LETTERS_CAP = 'letters';
/** pieces that come singly are joined for this long. The page draws an open card every 150 ms at most (src/lib/chat-view.js) */
const JOIN_MS = 100;
/** A PAGE THAT HAS NOT TAKEN THE LAST ONES: more than this still waits in its socket. It gets nothing till they have gone, then all that came meanwhile in one frame… */
const ROOM_BYTES = 16 * 1024;
/** …or after this long all the same: something else may keep that socket full */
const LATE_MS = 2000;

/** THE PAGE's RULE: `own` = the text its card has. → { text } the card's text now | { same } it has these letters | { ask } some before them are missing.
 *  A frame that was held while the page drew its list anew may be older than the card by then: it never takes a letter away */
function lettersOnto(own, at, text) {
  const o = String(own || ''), t = String(text || ''), n = Number(at);
  if (!Number.isInteger(n) || n < 0) return { same: true };
  if (n > o.length) return { ask: true };
  return n + t.length <= o.length ? { same: true } : { text: o.slice(0, n) + t };
}

/** THE OPEN CARDS OF ONE CONVERSATION, and how many letters of each a page was sent (by its socket; not known = none, so it gets the whole). `sid` = whose card it is: the conversation's own id, or a helper's view beside it */
function createOpenCards() {
  const cards = new Map(), key = (sid, id) => sid + '\n' + id;
  return {
    timer: null, own: null, resets: 0, at: 0, step: 0,   // the hub's: when they go out next; the conversation's own id; which list of its they are of; how many whole texts older pages were sent since which numbered frame
    get size() { return cards.size; },
    grew(sid, id, block) { const k = key(sid, id), c = cards.get(k); if (c) c.block = block; else cards.set(k, { sid, id, block, sent: new WeakMap() }); },
    /** its end (or a text that was put in its place): it is no open card any more → the block as it stood, or null */
    ended(sid, id) { const k = key(sid, id), c = cards.get(k); cards.delete(k); return c ? c.block : null; },
    /** what a page has is not known any more: of one card, or of all → was one of them open? */
    forget(client, sid = null, id = null) { let any = false; for (const c of cards.values()) if (id === null || (c.sid === sid && c.id === id)) { c.sent.delete(client); any = true; } return any; },
    /** what a page has not been sent yet: [{ sid, id, at, block }] */
    owed(client) { const out = []; for (const c of cards.values()) { const at = c.sent.get(client) || 0; if (at !== c.block.text.length) out.push({ sid: c.sid, id: c.id, at, block: c.block }); } return out; },
    took(client, o) { const c = cards.get(key(o.sid, o.id)); if (c) c.sent.set(client, o.block.text.length); },
  };
}

module.exports = { LETTERS_CAP, JOIN_MS, ROOM_BYTES, LATE_MS, lettersOnto, createOpenCards };
