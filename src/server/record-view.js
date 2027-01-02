'use strict';
/**
 * record-view.js — ORCH (row B-333c): A WINDOW OPENED ON THE HISTORY OF A CONVERSATION THAT HAS ENDED, ANSWERED FROM ITS RECORD ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * Its newest screen is a few rows of a file on this machine's own disk, however long the conversation is. Where there is no record yet, or it is not there in WAIT_MS, or what is asked of it not in VIEW_MS, the window is drawn as before, from the source, and the record is there the next time: this road never makes anybody wait for itself.
 *   · ONLY WHERE VIBESPACE's OWN LINES ARE WHAT WOULD BE SHOWN: a program with no history of its own, or one whose service is off (one that is starting is asked, by the other road). Then the last card says whose copy it is, as the other road says it.
 *   · …AND A PROGRAM WHOSE OWN TRANSCRIPT FILLS WHAT OUR LINES HAVE NOT (Antigravity): the record has both. Where its program does not have the conversation here any more, its account was removed for one, the window says so (`ownCopy`), and where VibeSpace has nothing of it either it says that, and not that nothing was said yet.
 *   · …A PROGRAM WITH A FILE OF ITS OWN, whose harness says so (`recordOpens`: Codex): the record is asked to go on with what the file has by now, and where that takes longer the window is drawn as before. Its rows keep of a tool's words the first part; the rest of each card of an answer is read of that file for it (`wholly`), so the window shows what it always did.
 *   · …OR ONE WHOSE PROGRAM'S OWN FILE IS GONE (`viewGone`): asked only when its own road came back empty and the file was looked for everywhere. Nobody else has that conversation, so it may take a moment longer, and where that is not enough the page asks again by itself. What this is its window says under it (`ownCopy`; chat-view.js _showResumeBar), and what is not in it each card that was cut: one thing at one place.
 *   · THE HUB's OWN CARDS (a browser's, a proposal, the line of a cleared chat, a write that was lost) stand among them by their time, and stay as they were laid for as long as this window has this list: a place that was counted once never moves.
 *   · THE LIST HAS A NAME (`record:…`), as each list a page counts places in (src/transcript-service.js): its pages, its map and its search are asked with it. A record that was made anew since, a hub that was started anew: it is told «moved», and draws itself once more.
 */
const crypto = require('crypto');
const REC = require('./conversation-record.js');
const FORM = require('../record-form.js');
const { sliceTextWindow } = require('../text-window.js');
const { alone } = require('../record-copy.js');

const WAIT_MS = 400, VIEW_MS = 1500, GONE_MS = 5000, VIEWS_MOST = 400, MARK = 'record:';
const views = new Map();   // a list's name → { w, made, laid, sid, drawn: what is said at the cards whose rest stood in the file alone }
const isMark = (rs) => typeof rs === 'string' && rs.startsWith(MARK);

/** …OF A PAIRED MACHINE'S CONVERSATION, of a program with a file of its own: from the record that is made of the copies here, as they were brought for this very opening. Its window is drawn from them as any is, so it is told when one of them moves; and where one stands still it is drawn as before, for the line that says so
 *  stands at that copy's end and in no record (src/copy-stands.js) → may it be */
async function copiesMove(w) {
  const STANDS = require('../copy-stands.js'), of = { host: w.host, backend: w.program, id: w.conv }, f = await w.files(); if (!f || f.no || !f.files.length) return false;
  for (const x of f.files) STANDS.readBy(x.fp, of); await STANDS.recordsHome(w.host, w.program, w.conv); return !STANDS.conversation(w.host, w.program, w.conv);
}
/** may it be shown from its record → null: no; else { says }: the program has a history of its own and does not give it now. On another machine (`host`): a program that answers there is asked there first, and only where that gave nothing (`away`) what we have is shown; of any other what we have is all that there is (`far`: the record asked this computer's accounts who holds the conversation, and that machine was not asked: nobody says that its program has it no more) */
function may({ backend, host = null, conv, away = false }, activeSessions = null) {
  const file = REC.opensOf(backend), lines = REC.keepsOf(backend); if (!conv || !REC.installed() || !(file || lines) || (host && !lines && !REC.farOf(backend))) return null;
  for (const [, s] of activeSessions || []) if (s && (s.backend || 'claude') === backend && (s.backendSessionId === conv || s.claudeSessionId === conv)) return null;   // (one that runs is shown by its window's own list)
  if (file) return { says: false, file, ...(host ? { far: true } : {}) }; const st = require('../harnesses').get(backend).store, own = typeof st.offBecause === 'function'; let off = null; try { off = own ? st.offBecause() : null; } catch { return null; }
  return own && !(host ? away : off) ? null : { says: own, ...(host ? { far: true } : {}) };
}
const within = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(r, ms, null); t.unref?.(); })]).finally(() => clearTimeout(t)); };
/** the hub's own cards of it, each with the row it stands in front of → [{ before, card }] */
async function laidOf(R, w, made, sid, { says, gone = false, unsure = false }) {
  const N = require('../normalizers.js'), Reader = require('../acp-message-manager.js').AcpMessageManager, home = N.browserCardsReady(); if (home) await home; if (N.browserCardsOwed()) return null;   // (the browser's record is not read yet: the other road draws them later)
  const cards = N.cardsInOrder(N.browserCardsFor({ conversationId: w.conv })), at = await R.tell(w, made, 'places', { at: cards.map((c) => N.cardPlaceAt(c)) }); if (!at) return null;
  const out = []; out.part = at.holes === true; cards.forEach((c, i) => { const card = N.placeAnyCard(new Reader(sid), c); if (card) out.push({ before: at.before[i], card: { ...card, turnIndex: at.turns[i] } }); });
  if (says && !gone && !unsure) { const program = require('../harnesses').get(w.program).label || w.program, part = at.holes === true, SOME = 'Some of what was said here could not be kept.';
    const [card] = new Reader(sid).convertHistory([{ ts: at.till ? new Date(at.till).toISOString() : undefined, type: 'acp', kind: 'notice', level: 'info', noticeKind: 'own-lines', text: `This is VibeSpace's own copy of the conversation: ${program} did not give it. What was said outside VibeSpace may be missing.${part ? ` ${SOME}` : ''}`, says: { code: 'own-lines', program, ...(part ? { part: true } : {}) } }]); if (card) out.push({ before: at.total + 1, card: { ...card, turnIndex: at.lastTurn } }); }
  return out;
}
/** the newest screen → { mark, messages, total, chatStatus } | null: as before */
async function view({ backend, conv, cwd = '', name = '', sid, host = null, away = false, opts = {} }, activeSessions, { waitMs = WAIT_MS, viewMs = VIEW_MS } = {}) {
  const ok = may({ backend, host, conv, away }, activeSessions); if (!ok || typeof sid !== 'string' || !sid) return null;
  const w = ok.file ? REC.ofEnded({ backend, host, conv, cwd, name }) : { program: backend, conv }; if (!w) return null;
  return (await within(w.host ? copiesMove(w).then((yes) => (yes ? shown({ w, sid, opts, ok, waitMs }) : null), () => null) : shown({ w, sid, opts, ok, waitMs }), waitMs + viewMs)) || null;   // (one line for all windows: a long search of another one may stand in front)
}
/** where a conversation's file stands now. A look that took longer than whoever asked would wait goes on, and its answer is the next asking's */
const looks = new Map(), LOOK_MS = 60000;
async function standsNow(w, ms) {
  const k = `${w.program}\0${w.conv}`, was = looks.get(k), l = was && Date.now() - was.t < LOOK_MS ? was : { t: Date.now(), p: REC.standsSomewhere(w).catch(() => ({ at: undefined })) };
  const r = await within(l.p, ms); if (r) looks.delete(k); else { looks.set(k, l); if (looks.size > 200) looks.delete(looks.keys().next().value); } return r;
}
/** …of one whose program's own file is not there, or holds nothing that anybody said (`empty`): from what VibeSpace has of it. Where that is one record of that file and none of our own lines, as it stands, and they are written behind the answer; else from all that there is → as `view` · null: nothing, or its file stands somewhere after all ·
 *  { late }: no answer yet · { cannot }: there is something, and it cannot be read now · { maybe }: nobody can say now whether there is · { none }: neither its program nor VibeSpace has it · { unread }: where its program keeps it gives no answer. Where nobody can say whether the file stands (`unsure`), what was read of it last is shown, and nobody is told that it is gone */
async function viewGone({ backend, conv, cwd = '', name = '', sid, host = null, opts = {}, empty = false }, { waitMs = GONE_MS, viewMs = VIEW_MS } = {}) {
  const R = REC.installed(), w = R && typeof sid === 'string' && sid ? REC.ofEnded({ backend, host, conv, cwd, name }) : null, late = { late: true }, cannot = { cannot: true }; if (!w) return R && conv && !host && REC.keepsOf(backend) ? heldNowhere(R, { program: backend, conv }, waitMs) : null;
  const holds = () => within(R.holds(w).catch(() => ({ no: 'unread' })), waitMs), has = await holds(); if (!has) return late; if (!has.rec && !has.copies && (!has.no || has.no === 'place')) return null;   // ('place': this computer keeps none at all)
  const stands = await standsNow(w, waitMs); if (!stands) return late; const { at } = stands; if (stands.runs || (at && !empty)) return null; if (has.no) return has.copies ? cannot : at ? null : { maybe: true };
  const ok = { says: true, gone: at !== undefined, unsure: at === undefined }, asRead = (h) => (h.rec ? within(shown({ w: h.rec.w, sid, opts, ok, waitMs, make: async () => ({ made: h.rec.made }) }), viewMs) : false);
  if (ok.unsure || (at === null && !has.copies && !has.more)) { const v = await asRead(has); if (v) { if (at === null) R.gone(w, { make: false }); return v; } }
  let why = null; const v = await within(shown({ w, sid, opts, ok, waitMs, make: () => R.gone(w, { at }).then((m) => { why = m.no; return m; }) }), waitMs + viewMs); if (v) return v; if (v === null) return late; if (at && why === 'storage') return null;   // (its file has all that was ever read of it, or another folder's does)
  const h = await holds(), last = h ? await asRead(h) : null; if (last) return last; if (last === null) return late; return h.rec || h.copies || h.no || why === 'broken' ? cannot : null;   // (null: there was nothing in it, or it was deleted meanwhile)
}
/** …of a program whose conversations stand among our own lines: its own road came back empty, and so it has none of those. Does the program have it anywhere → null: yes, or that is not known, and then it is drawn as before */
async function heldNowhere(R, w, ms) { const a = await within(R.held(w).then((is) => ({ is }), () => ({ is: null })), ms); return !a ? { late: true } : a.is === false ? { none: true } : a.is === null ? { unread: true } : null; }
/** → the newest screen of it · false: it cannot be shown · null: no answer yet */
async function shown({ w, sid, opts, ok, waitMs, make = (R) => R.make({ ...w, window: null }) }) {
  const R = REC.installed();
  try {
    const m = await within(make(R), waitMs); if (!m) return null; if (m.no || !m.made) return false; const own = ok.gone === true || ok.unsure === true || (m.gone === true && !ok.far), drawn = own ? (c) => alone(c, ok.unsure === true) : null;
    const laid = await laidOf(R, w, m.made, sid, ok); if (!laid) return false;
    let a = await R.tell(w, m.made, 'newest', { sessionId: sid, opts, laid, ...(own ? {} : WHOLE(w)) }); if (!a || !a.total) return false; if (!own && a.whole) { a = await opened(w, `${m.made} ${a.total}`, a, opts); if (!a) return false; }
    const mark = `${MARK}${crypto.randomBytes(9).toString('base64url')}`; views.set(mark, { w, made: m.made, laid, sid, drawn }); if (views.size > VIEWS_MOST) views.delete(views.keys().next().value);
    return { mark, messages: drawn ? a.messages.map(drawn) : a.messages, total: a.total, ...(own ? { ownCopy: ok.unsure ? 'unsure' : laid.part ? 'part' : true } : {}), chatStatus: own ? null : ok.file ? a.facts.chat || null : require('../acp-message-manager.js').statusOver(a.facts.status || {}, null) };
  } catch (e) { console.warn(`[record] a history could not be shown from its record (${(e && e.code) || 'an error'}); it is read as before`); return false; }
}
/** a later ask of that window → the answer, or null: that list is not to be had any more */
async function ask(mark, conv, what, q = {}) { const v = views.get(mark), R = REC.installed(); if (!v || !R || v.w.conv !== conv) return null; views.delete(mark); views.set(mark, v); const a = await R.tell(v.w, v.made, what, { ...q, sessionId: v.sid, laid: v.laid, ...(v.drawn ? {} : WHOLE(v.w)) }); return !a || !Array.isArray(a.messages) ? a : v.drawn ? { ...a, messages: a.messages.map(v.drawn) } : wholly(v.w, a, PAGE_MS).then(({ none, ...x }) => x); }
/** THE CARDS OF AN ANSWER, WHOLE, of a program whose own file has what the record kept in part (src/card-whole.js, in the thread that reads transcripts; `whole`: what it takes, of src/record-reader.js). One that cannot be had, or not in `ms`, says how much of it cannot be read just now (`cutLate`), as in a copy */
const OPEN_MS = 1000, PAGE_MS = 8000, WHOLE = (w) => (w.files && w.by ? { whole: true } : {});
/** …of the newest screen: cut once more by the rule of every opening, for a whole card is larger than its row, and a phone is sent no more than it ever was · null: not one of them came (pictures make the stretch longer than is read at once, or a drive is slow): the window is drawn of the program's file, as before, and for NOT_MS as long as the conversation stands so nobody waits for it again */
const late = new Map(), NOT_MS = 600000;
async function opened(w, as, given, opts) {
  const k = `${w.program}\0${w.conv}`, was = late.get(k); if (was && was.as === as && Date.now() - was.t < NOT_MS) return null; late.delete(k);
  const { none, ...a } = await wholly(w, given, OPEN_MS); if (!none) return { ...a, messages: sliceTextWindow(a.messages, opts) }; late.set(k, { as, t: Date.now() }); if (late.size > 200) late.delete(late.keys().next().value); return null;
}
async function wholly(w, { whole, ...a }, ms) {
  if (!whole) return a; const t0 = Date.now(), f = await within(w.files(), ms), pool = require('../adapters/codex.js').transcriptPool(), left = ms - (Date.now() - t0); let cards = null;
  if (f && !f.no && pool && left > 0) { const { wants, place, tills } = whole; cards = ((await pool.call('cardWhole', { by: w.by, files: f.files, conv: w.conv, wants, place, tills }, { timeoutMs: left, waitMs: left }).catch((e) => { console.warn(`[record] the cards of a history could not be read whole (${(e && e.code) || 'an error'})`); return null; })) || {}).cards || null; }
  const at = new Map(whole.at.map((i, k) => [i, cards && cards[k]])); return { ...a, none: !cards, messages: a.messages.map((m, i) => { if (!at.has(i)) return m; const c = at.get(i); if (!c) return { ...m, cutLate: true }; const { cut, ...own } = m; return { ...own, ...FORM.partsOf(c) }; }) };   // (all but the two parts that were cut is the record's own)
}

module.exports = { isMark, may, view, viewGone, ask };
