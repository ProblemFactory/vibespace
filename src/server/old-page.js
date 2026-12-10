'use strict';
/**
 * old-page.js — E7 STEP FOUR UNIT B «THE FIFTH MUST» (memo 3 seam 7; 主开发 r11211 / r11220 / r11222; lane bl-chat-a). PURE but for its
 * journal's one mark (a bounded Set a hub run).
 *
 * AN OLDER PAGE is a page whose attach did not say the caps word «history-at». Every attach and create of this bundle says it (src/lib/ws.js
 * ATTACH_CAPS, added at the wire), so such a page is an OLDER BUNDLE — a version other than the hub's. ITS ONE RELOAD IS ITS OWN: the
 * stale-tab look at each socket (re)connect (src/lib/app.js _checkBundleFreshness → src/lib/stale-watch.js staleLook): one reload a hub
 * version a tab (its sessionStorage stamp), held while a person types or a box holds words typed and not sent (the pages since lane
 * think-tools-phone; the chat box's draft is saved and comes back at the load). THE HUB NEVER DISCONNECTS A PAGE TO MAKE IT RELOAD
 * (主开发 r11220 (a)): a page that did not reload stays old until its next reconnect, and is served as today meanwhile.
 * While the switch (history.rangeCards) is on:
 *  (ii)  its attach is answered AS TODAY (the index road: `historyAt` false) and SAID in the hub's journal — the conversation by its id
 *        only, once a conversation a hub run, bounded: SAID_MAX conversations named, then ONE line says the rest are not;
 *  (iii) THE RE-KEY WAITS while it holds the conversation (src/server/card-lines.js rekeyMay, read before and after the walk): an older
 *        page reads no `lines` op, so a typed message re-keyed under it would keep its old id there while every later read names the
 *        new one — the message twice. The wait ends when the last older page leaves (a detach, a close, its reload): the next placing
 *        re-keys.
 */
const { HISTORY_AT, closedWhy } = require('../history-at.js');

const SAID_MAX = 256;   // the conversations a hub run names in its journal (an id each, ~40 bytes): past it one line, then silence

/** One entry of a conversation's clients map — its socket `ws`, its entry `c` — is an OLDER PAGE: a page's socket (a headless creator's
 *  sink, an agent's or a job's open, is no page) whose attach did not say the word. The let-go's census reads the same shape
 *  (src/shown-clock.js 'old-page'): an entry with no caps at all (a page older than the caps, a helper's view the page opened without
 *  the conversation itself) counts as one — the safe side, where the re-key waits. */
function oldPage(ws, c) {
  return !(ws && ws._headless === true) && !(c && Array.isArray(c.caps) && c.caps.includes(HISTORY_AT));
}

/** Does an older page hold the conversation now (its clients map as it stands)? */
function holds(session) {
  const cl = session && session.clients;
  if (!cl || typeof cl.entries !== 'function') return false;
  for (const [ws, c] of cl.entries()) if (oldPage(ws, c)) return true;
  return false;
}

/** THE JOURNAL's LINE (ii), made with its own bounded mark: `say({ sid, caps, rangeCards, cardUuid, host })` writes ONE line the first
 *  time an older page attaches to the conversation `sid` in this run, and only where the road would be open for a page that said the
 *  word (the switch on, a harness whose cards carry their record's uuid, this machine's transcript — src/history-at.js closedWhy). Past
 *  `max` conversations it says so once and names no more. → true when a line naming the conversation was written */
function sayer({ max = SAID_MAX, log = (s) => console.log(s) } = {}) {
  const said = new Set();
  let over = false;
  return function say({ sid, caps = null, rangeCards, cardUuid = false, host = null } = {}) {
    if (!sid || (Array.isArray(caps) && caps.includes(HISTORY_AT))) return false;
    if (closedWhy({ word: true, rangeCards, cardUuid, host }) !== null) return false;
    const id = String(sid);
    if (said.has(id)) return false;
    if (said.size >= max) {
      if (!over) { over = true; log(`[history-at] older pages hold more than ${max} conversations this run — no more are named`); }
      return false;
    }
    said.add(id);
    log(`[history-at] an older page holds ${id} while history.rangeCards is on — served by index; its one reload is its own`);
    return true;
  };
}
/** the hub's own (src/ws-handler.js, at an attach's answer) */
const noteAttach = sayer();

module.exports = { oldPage, holds, sayer, noteAttach, SAID_MAX };
