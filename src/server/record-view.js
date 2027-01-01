'use strict';
/**
 * record-view.js — ORCH (row B-333c): A WINDOW OPENED ON THE HISTORY OF A CONVERSATION THAT HAS ENDED, ANSWERED FROM ITS RECORD ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * Its newest screen is a few rows of a file on this machine's own disk, however long the conversation is. Where there is no record yet, or it is not there in WAIT_MS, or what is asked of it not in VIEW_MS, the window is drawn as before, from the source, and the record is there the next time: this road never makes anybody wait for itself.
 *   · ONLY WHERE VIBESPACE's OWN LINES ARE WHAT WOULD BE SHOWN: a program with no history of its own, or one whose service is off (one that is starting is asked, by the other road). Then the last card says whose copy it is, as the other road says it.
 *   · THE HUB's OWN CARDS (a browser's, a proposal, the line of a cleared chat, a write that was lost) stand among them by their time, and stay as they were laid for as long as this window has this list: a place that was counted once never moves.
 *   · THE LIST HAS A NAME (`record:…`), as each list a page counts places in (src/transcript-service.js): its pages, its map and its search are asked with it. A record that was made anew since, a hub that was started anew: it is told «moved», and draws itself once more.
 */
const crypto = require('crypto');
const REC = require('./conversation-record.js');

const WAIT_MS = 400, VIEW_MS = 1500, VIEWS_MOST = 400, MARK = 'record:';
const views = new Map();   // a list's name → { w, made, laid, sid }
const isMark = (rs) => typeof rs === 'string' && rs.startsWith(MARK);

/** may it be shown from its record → null: no; else { says }: the program has a history of its own and does not give it now */
function may({ backend, host = null, conv }, activeSessions = null) {
  if (host || !conv || !REC.installed() || !REC.keepsOf(backend)) return null;
  for (const [, s] of activeSessions || []) if (s && (s.backend || 'claude') === backend && (s.backendSessionId === conv || s.claudeSessionId === conv)) return null;   // (one that runs is shown by its window's own list)
  const st = require('../harnesses').get(backend).store, own = typeof st.offBecause === 'function'; let off = null; try { off = own ? st.offBecause() : null; } catch { return null; }
  return own && !off ? null : { says: own };
}
const within = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(r, ms, null); t.unref?.(); })]).finally(() => clearTimeout(t)); };
/** the hub's own cards of it, each with the row it stands in front of → [{ before, card }] */
async function laidOf(R, w, made, sid, { says }) {
  const N = require('../normalizers.js'), Reader = require('../acp-message-manager.js').AcpMessageManager, home = N.browserCardsReady(); if (home) await home; if (N.browserCardsOwed()) return null;   // (the browser's record is not read yet: the other road draws them later)
  const cards = N.cardsInOrder(N.browserCardsFor({ conversationId: w.conv })), at = await R.tell(w, made, 'places', { at: cards.map((c) => N.cardPlaceAt(c)) }); if (!at) return null;
  const out = []; cards.forEach((c, i) => { const card = N.placeAnyCard(new Reader(sid), c); if (card) out.push({ before: at.before[i], card: { ...card, turnIndex: at.turns[i] } }); });
  if (says) { const program = require('../harnesses').get(w.program).label || w.program, part = at.holes === true, SOME = 'Some of what was said here could not be kept.';
    const [card] = new Reader(sid).convertHistory([{ ts: at.till ? new Date(at.till).toISOString() : undefined, type: 'acp', kind: 'notice', level: 'info', noticeKind: 'own-lines', text: `This is VibeSpace's own copy of the conversation: ${program} did not give it. What was said outside VibeSpace may be missing.${part ? ` ${SOME}` : ''}`, says: { code: 'own-lines', program, ...(part ? { part: true } : {}) } }]); if (card) out.push({ before: at.total + 1, card: { ...card, turnIndex: at.lastTurn } }); }
  return out;
}
/** the newest screen → { mark, messages, total, chatStatus } | null: as before */
async function view({ backend, conv, sid, host = null, opts = {} }, activeSessions, { waitMs = WAIT_MS, viewMs = VIEW_MS } = {}) {
  const ok = may({ backend, host, conv }, activeSessions); if (!ok || typeof sid !== 'string' || !sid) return null;
  return within(shown({ backend, conv, sid, opts, ok, waitMs }), waitMs + viewMs);   // (one line for all windows: a long search of another one may stand in front)
}
async function shown({ backend, conv, sid, opts, ok, waitMs }) {
  const R = REC.installed(), w = { program: backend, conv };
  try {
    const m = await within(R.make({ ...w, window: null }), waitMs); if (!m || m.no || !m.made) return null;
    const laid = await laidOf(R, w, m.made, sid, ok); if (!laid) return null;
    const a = await R.tell(w, m.made, 'newest', { sessionId: sid, opts, laid }); if (!a || !a.total) return null;
    const mark = `${MARK}${crypto.randomBytes(9).toString('base64url')}`; views.set(mark, { w, made: m.made, laid, sid }); if (views.size > VIEWS_MOST) views.delete(views.keys().next().value);
    return { mark, messages: a.messages, total: a.total, chatStatus: require('../acp-message-manager.js').statusOver(a.facts.status || {}, null) };
  } catch (e) { console.warn(`[record] a history could not be shown from its record (${(e && e.code) || 'an error'}); it is read as before`); return null; }
}
/** a later ask of that window → the answer, or null: that list is not to be had any more */
async function ask(mark, conv, what, q = {}) { const v = views.get(mark), R = REC.installed(); if (!v || !R || v.w.conv !== conv) return null; views.delete(mark); views.set(mark, v); return R.tell(v.w, v.made, what, { ...q, sessionId: v.sid, laid: v.laid }); }
module.exports = { isMark, may, view, ask };
