'use strict';
/**
 * old-page.js — E7 STEP FOUR UNIT B «THE FIFTH MUST» (memo 3 seam 7; 主开发 r11211 / r11220 / r11222 / r11411 / r11414; lane bl-chat-a).
 * PURE but for its journal's one mark (a bounded Set a hub run) and the conversation's epoch mark (one field on the session).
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
 *        new one — the message twice.
 * THE WAIT OUTLIVES THE SOCKET, ONE EPOCH (主开发 r11411 M1 / r11414). An older page's socket closing is no proof it is gone: its link
 * drops (a sleeping laptop, a lost link), it comes back and resumes — by seq (the ring's frames: the `lines` op it ignores) or, past the
 * ring, by the catch-up from its window's end — and an older bundle rebuilds its window only when the history's EPOCH moved (its attach
 * handler: a same-epoch answer that is not a replay applies the live facts and fetches past the window's end only). So an older page's
 * attach or create MARKS the conversation with its epoch (`mark`), and the wait holds while an older page is attached OR the mark stands
 * at the current epoch. IT ENDS WHEN THE EPOCH MOVES (a hub restart, a rebuild of the history): a page that returns then is answered by
 * epoch and its own handler rebuilds the window from the slab, under the ids the hub holds. Within the epoch no re-key runs after the
 * first older attach, so nothing a returning page can receive carries one. NO ATTACH NAMES ITS TAB (the frame: the conversation, the
 * page's own rising attach count, the seq it holds, the caps; the socket's address is bare): the hub cannot tell a page gone for good
 * from one asleep, so the mark is the conversation's — a page's reload or its closed tab does not lift it. An older bundle re-attaches
 * its open conversations at its reconnect BEFORE its stale-tab look reloads it (the look fetches the hub's version first), so after an
 * update every conversation open in an older tab is marked once: its typed messages take the road of a typed message sent with the
 * switch off until the next start (drawn once on every page; nothing lost). Their line and record id come only once the epoch moves: the
 * at-need placing (card-lines placeNamed) asks the same wait (rekeyMay), and no route mounts it today (r11614 T3 (a)). The mark is made
 * with the switch off too, so a switch turned on mid-epoch re-keys nothing in a marked conversation until its epoch moves (T3 (c)); ANY
 * socket client whose attach or create lacks the word marks a conversation — for one epoch (T3 (d)).
 * A helper's view (sub-agent) makes an entry on the parent conversation; one made where the page holds no entry of its own for the parent
 * is VIEWER-ONLY (`viewerOnly`) and is no older page — that page draws none of the parent's cards (主开发 r11411 R1 / r11414).
 */
const { HISTORY_AT, closedWhy } = require('../history-at.js');

const SAID_MAX = 256;   // the conversations a hub run names in its journal (an id each, ~40 bytes): past it one line, then silence

/** One entry of a conversation's clients map — its socket `ws`, its entry `c` — is an OLDER PAGE: a page's socket (a headless creator's
 *  sink, an agent's or a job's open, is no page) whose attach did not say the word: an entry with no caps at all (a page older than the
 *  caps) counts as one — the safe side, where the re-key waits. A VIEWER-ONLY entry (a helper's view the page opened without the
 *  conversation itself: `viewerOnly` below) is none. The let-go's census (src/shown-clock.js 'old-page') reads the caps alone and still
 *  counts a viewer-only entry (r11614 T3 (b)): the two differ there, and the let-go's is the safe side (a history kept loaded). */
function oldPage(ws, c) {
  return !(ws && ws._headless === true) && !(c && c.viewerOnly === true) && !(c && Array.isArray(c.caps) && c.caps.includes(HISTORY_AT));
}

/** 主开发 r11411 R1 / r11414: the entry a helper's view makes on its parent conversation (src/ws-handler.js) is VIEWER-ONLY when the page
 *  holds no entry of its own for the parent (`prev`: that socket's entry before it) — such a page draws none of the parent's cards. A page
 *  that has the parent open and then opens a helper's view keeps counting by its own bundle: its one entry (one socket, one entry) is
 *  rewritten as a viewer's, so leaving every viewer entry out would let a re-key run under an older page that draws the parent. */
function viewerOnly(prev) { return !prev || prev.viewerOnly === true; }

const epochOf = (session) => Number(session && session._normEpoch) || 0;
/** THE MARK (r11414): an older page's attach or create marks the conversation with its history epoch. `caps`: that attach's or create's
 *  words (a page that said the word marks nothing); `ws`: its socket (a headless creator's sink is no page). → true when marked */
function mark(session, caps, ws = null) {
  if (!session || typeof session !== 'object' || (ws && ws._headless === true)) return false;
  if (Array.isArray(caps) && caps.includes(HISTORY_AT)) return false;
  session._olderPageEpoch = epochOf(session);
  return true;
}
/** Does the mark stand — an older page attached or created the conversation in its CURRENT epoch? */
function marked(session) { return !!session && session._olderPageEpoch != null && session._olderPageEpoch === epochOf(session); }

/** Does an older page hold the conversation — attached now (its clients map as it stands), or attached once in this epoch (the mark)? */
function holds(session) {
  if (marked(session)) return true;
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
/** the hub's own journal mark */
const noteAttach = sayer();

/** AT AN ATTACH's ANSWER (src/ws-handler.js, ONE call for every attach the hub answers — the replay's rung and the slab's alike): the
 *  conversation marked (r11414) and the journal's line said (ii), both from the attach's own words. `rangeCards`: the switch as the hub
 *  read it (history.rangeCards); `harnessOf`: the harness registry's lookup (src/harnesses: a harness whose cards carry their record's
 *  uuid). → { marked, said } */
function atAttach({ ws = null, data = null, session = null, rangeCards, harnessOf = null, say = noteAttach } = {}) {
  if (!data || !session || (ws && ws._headless === true)) return { marked: false, said: false };
  const caps = require('./session-broadcast.js').clientCaps(data);
  const m = mark(session, caps, ws);
  let cardUuid = false;
  try { cardUuid = typeof harnessOf === 'function' && harnessOf(session.backend || 'claude')?.Normalizer?.CARD_UUID === true; } catch { }
  const said = say({ sid: data.sessionId, caps, rangeCards, cardUuid, host: session.host || null });
  return { marked: m, said };
}

module.exports = { oldPage, viewerOnly, mark, marked, holds, sayer, noteAttach, atAttach, SAID_MAX };
