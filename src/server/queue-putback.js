'use strict';
// THE ONE WRITER OF A STOP PUT-BACK (lane stop-refills-composer — the law and its PURE rules live in src/queue-putback.js).
// A wrapper's `queue_dropped` record (ONE per Stop: the person's rows Stop removed from the queue) becomes ONE write of
// the session's draft — the texts, oldest first, in front of what the drafts store holds — broadcast to EVERY client
// (senderWs null: the one that pressed Stop too, no ack) with the op's `prepended` stamp, so each client lands it as a
// prefix over its live box. Hooked at the ONE live gate every stdout consumer feeds (session-stdout's per-attach
// `helpersFor(id).feedLive`, BEFORE the normalizer: the draft op precedes that record's meta op), never inside a parse
// block or a protocol module; a history rebuild never passes the gate, so a restart never re-puts a past Stop.
//   · idempotent per dropId (session._putbackSeen, bounded): the same bytes fed twice write once;
//   · the server BELT's memory (session._putbackBelt, bounded): {version, prefix} per put-back — ws-handler's
//     `state-set` keeps the prefix in front of a client set whose basedOn proves it never saw the put-back;
//   · a machine write: no `_draftEditAt` stamp (that is the PERSON's door, ws-handler) and never a turn — nothing is sent
//     to the agent, the words only come back into the box;
//   · never throws into the gate (a malformed record is a journal line at most).
// ITS SECOND ACT (row B-cf46, 主开发 r17167): goesOn — A CHAT's DRAFT GOES ON WITH ITS CONVERSATION. The box is kept under the run's id and a
// Resume begins a new run, so what a person had typed, or an end had put back, stood under a run nobody shows any more. The create
// (src/ws-create.js) names the conversation's last ended chat; its words are laid in the new run's box and leave the old key, ONCE.
// The boot asks it as well, for a chat over ssh it brings back under a new id (boot-restore.js readoptOrphanKeeperSessions).
//   · by the same stamp and belt as a put-back: every page has them, in front of whatever its box holds;
//   · while the drafts cannot be read nothing moves and nothing is emptied: it is done after their lift (SyncStore whenRead);
//   · a page's later save under the ended run (its last autosave, all those of a page that was away, a box it emptied, a restore) comes here (SyncStore goneOn): it is
//     that page's WHOLE box and takes the place of what the page had seen or written there (PURE lateDraft), the last of a page's flush alone (SyncStore late); nothing is ever sent to the agent by it.
// ITS THIRD ACT (row B-b79a): atEnd — WHAT WAITED WITH A WRAPPER THAT WAS ENDED FROM OUTSIDE. One that ends says the person's words itself (the record above); one that is killed cannot, so its
// own file says at any moment what that record would hold (PURE leftWaitingOf). Each end reads it (leftOnFile): the program's exit, the re-attach ladder's end, Terminate, a socket found dead at
// the hub's start, a second run of one conversation that is retired. The words go into the ended run's box, as that record's would, and on from there by goesOn.
// ITS FOURTH ACT (row B-1c52): back — WORDS OF A PERSON THAT ONE PROGRAM DID NOT TAKE, OR GAVE BACK, in the third mode, Chat (interactive), where the program has its own list of what waits
// (src/server/interactive-hand.js). Not from a record of a wrapper: whole, however long. What still waited as that program ended comes by atEnd, off its conversation's own file.
const fs = require('fs');
const path = require('path');
const { queueDroppedOf, leftWaitingOf, leftMark, putbackNotice, mergeDraft, noteBelt, draftGoesOn, lateDraft, frontOf, standsAt, beltSwap, PUTBACK_SEP } = require('../queue-putback.js');
const { waitsWithWrapper } = require('../queue-chips.js');   // PURE: a row that waits with the wrapper
const { addressableId } = require('../claude-lock-capture.js'), { endsIn } = require('../window-standing.js');   // a fork that still carries its parent's id is no run of that conversation

const SEEN_MAX = 32, FILE_READ_MS = 2000;   // the wrapper's own file, on this machine's disk: an end does not wait longer for it
/** what the wrapper of run `id` says waits with it, read off the loop from its file in `dir` → the record; null: nothing waited, or there is no file; { unread }: nobody knows, and why */
async function leftOnFile(dir, id, ms = FILE_READ_MS) {
  let t = null;
  const read = fs.promises.readFile(path.join(dir, `${id}.json`), 'utf8').then((raw) => leftWaitingOf(JSON.parse(raw))).catch((e) => (e && e.code === 'ENOENT' ? null : { unread: String((e && (e.code || e.name)) || 'error') }));
  try { return await Promise.race([read, new Promise((r) => { t = setTimeout(() => r({ unread: `no answer within ${ms} ms` }), ms); })]); } finally { clearTimeout(t); }
}
/** THE BELT OF A RUN THAT HAS ENDED: a page that was away at that end saves its box as it knew it, before the words came back; until the conversation goes on in another run (goesOn: from there
 *  on the late save is weighed by what went on) the state-set door keeps them in front of that too, as it does for a run that is listed. The last ENDED_MAX runs */
const endedBelts = new WeakMap(), ENDED_MAX = 64;   // by the store whose versions they name
const beltsOf = (store) => { if (!endedBelts.has(store)) endedBelts.set(store, new Map()); return endedBelts.get(store); };
function keepBelt(store, id, belt) { const all = beltsOf(store); all.delete(id); if (!Array.isArray(belt) || !belt.length) return; all.set(id, belt); if (all.size > ENDED_MAX) all.delete(all.keys().next().value); }
const endedBelt = (store, id) => beltsOf(store).get(id) || null;

/** WHAT WAS GIVEN BACK AS THE RUN ENDED, by whom ever, is not given back once more (r19154): a wrapper that took a line down in its file and was ended before it could say that it had it leaves the hub two witnesses of one
 *  message, that file and the line without an answer (src/server/input-road.js neverRead) */
const backAtEnd = new WeakMap();   // session → the ids of those messages
const noteBack = (session, items) => { const ids = backAtEnd.get(session) || new Set(); for (const it of items) if (it.msgId) ids.add(it.msgId); backAtEnd.set(session, ids); };
const notYetBack = (session, d) => { const had = backAtEnd.get(session), items = had ? d.items.filter((it) => !had.has(it.msgId)) : d.items; return items.length === d.items.length ? d : { ...d, items }; };

function create({ getSyncStore = () => null, activeSessions = null, log = (...a) => console.log(...a), pictures = () => require('./draft-pictures.js').current() } = {}) {
  const draftsOf = () => { try { return getSyncStore('drafts') || null; } catch { return null; } };
  /** is this record new to the run? (idempotent per dropId) */
  function firstSeen(session, dropId) {
    const seen = Array.isArray(session._putbackSeen) ? session._putbackSeen : (session._putbackSeen = []);
    if (seen.includes(dropId)) return false;
    seen.push(dropId);
    if (seen.length > SEEN_MAX) seen.shift();
    return true;
  }
  /** a record's words in front of what the box `key` holds; `run`: the run whose box it is, for the belt (none: it has ended) */
  function land(run, key, d, store) {
    const id = key.slice(5), put = d.by === 'hand' ? 'the hand of a person put' : d.by === 'stop' ? 'Stop put' : `the wrapper (${d.by}) put`;   // B-4f35: whose put-back it is
    const { text, count, prepended } = mergeDraft(store.get(key), d.items);
    const note = (version, prefix) => { if (run) run._putbackBelt = noteBelt(run._putbackBelt, { version, prefix }); };
    // lane lg-recovery (主开发 r3890): the drafts cannot be read — the words go to the open pages (each keeps them as typed text) or,
    // with none open, are owed in memory until the drafts read; the belt is noted where the put-back really lands, never at a held version
    if (count && typeof store.heldPutBack === 'function' && typeof store.held === 'function' && store.held()) {
      const prefix = text.slice(0, prepended);
      const how = store.heldPutBack(key, prefix, { onLanded: (version) => note(version, prefix) });
      log(`[queue-putback] ${id}: ${put} ${count} queued message(s) back while the drafts cannot be read — ${how === 'handed' ? 'handed to the open page(s), which keep them in the box' : 'kept in memory only until the drafts read (no page is open; a restart first loses them)'} (+${prepended} chars, ${d.omitted} omitted, dropId ${d.dropId})`);
      return;
    }
    if (count) {
      store.set(key, text, null, undefined, { prepended });
      note(store.version, text.slice(0, prepended));
    }
    log(`[queue-putback] ${id}: ${put} ${count} queued message(s) back into the draft (+${prepended} chars, ${d.omitted} omitted, dropId ${d.dropId})`);
  }
  /** THE PICTURES OF THOSE MESSAGES (row B-1e68): out of their cards, in this very step, into the box where the words land; the files are written behind it (src/server/draft-pictures.js). What
   *  comes back is told to the list that says the toast. WHERE NO PAGE HEARS THAT TOAST (a run found dead at the hub's start; one that no page shows, for the list of it is
   *  empty behind a restart until one does; one that a page is still loading) what did not come back is owed: the first page that shows this box, or the one it goes on in, says it. null: no store of pictures: the toast says of each that it did not come back, as
   *  before */
  let unsent = null;   // …of messages that waited in front of their door and have no card yet: out of their own frames, for the one step of `onLiveRecord` (src/server/user-input.js intoBox)
  function bring(session, box, d) {
    try {
      const pics = pictures(), list = session && session._normalizer, cards = !!list && typeof list.picturesOf === 'function';
      if (!pics || !d.items.some((it) => it.attachments.length)) return null;
      const heard = cards && [...(session.clients || new Map()).values()].some((page) => !(page && (page.pending || (Array.isArray(page.caps) && !page.resumeArmed) || page.viewerOnly)));   // its attach is not answered yet: it stands in the line for its history, or that is being read (`resumeArmed` comes behind the answer: ws-handler.js; the page that began the run states no `caps`); or it shows a helper of the run alone (old-page.js)
      const got = pics.take(box, d.items, unsent ? (msgId) => unsent.get(String(msgId)) || [] : cards ? (msgId) => list.picturesOf(msgId) : () => [], { owe: !heard });
      if (cards) list.notePicturesBack(d.dropId, got);
      return got;
    } catch (e) { log(`[queue-putback] ${box}: the pictures of the messages did not come back (dropId ${d.dropId}): ${(e && (e.code || e.name)) || 'error'}`); return null; }
  }
  function onLiveRecord(session, id, msg, { pictures: own = null } = {}) {
    if (!session || !msg || typeof msg !== 'object') return;
    let d;
    try { d = queueDroppedOf(msg); } catch { return; }
    if (!d) return;
    try {
      if (!firstSeen(session, d.dropId)) return;
      if (!d.items.length && !d.omitted) return;
      const store = draftsOf();
      if (!store) { log(`[queue-putback] ${id}: drafts store not up — ${d.items.length} message(s) NOT put back (dropId ${d.dropId})`); return; }
      unsent = own;
      land(session, 'chat:' + id, d, store); bring(session, id, d);
      if (d.by === 'exit') { noteBack(session, d.items); if (!d.dropId.startsWith('hub-')) { session._waitedBack = leftMark(d); return true; } }   // its file goes on saying them (`left`), and it may live on for a while (a jump whose restart failed): the caller keeps the mark
    } catch (e) { log(`[queue-putback] ${id}: put-back failed (dropId ${d.dropId}): ${e && e.message ? e.message : e}`); } finally { unsent = null; }
  }
  /** A MESSAGE THAT WAITED WENT (row B-fea9): the page that sent it had pinned its words as the draft, against a hub that ends. That page takes them off itself; one that was reloaded meanwhile knows nothing of the send, and the
   *  words stood in the box beside their own bubble. Taken off here too, where they still are exactly those words; `went` (how many characters, and the first of them) says so to the pages: a box into which a person typed the same words once more keeps them. → were they there? (`stays`: it is only asked) */
  function wentOff(id, words, { stays = false } = {}) {
    try { const store = draftsOf(), key = 'chat:' + id, there = !!words && !!store && !(typeof store.held === 'function' && store.held()) && store.get(key) === words; if (there && !stays) store.set(key, '', null, undefined, { went: { chars: words.length, head: words.slice(0, 200) } }); return there; } catch (e) { log(`[queue-putback] ${id}: the words of a message that went stay in its box: ${(e && (e.code || e.name)) || 'error'}`); }
  }
  /** the box where the words of the run `id` stand now: its own, or that of the run its conversation went on with (goesOn), as far as that one has ended as well */
  function boxNow(store, id) {
    let to = 'chat:' + id;
    for (let next; activeSessions && typeof store.goneTo === 'function' && !activeSessions.has(to.slice(5)) && (next = store.goneTo(to));) to = next;
    return to;
  }
  /** the person's rows that waited with the wrapper as it published them last; none where its record at the end was read, and none whose start had gone out (`waits`) */
  const waitedAt = (session) => ((session._putbackSeen || []).some((x) => /-end-\d+$/.test(x)) ? [] : ((session._normalizer && session._normalizer._queue) || []).filter((r) => waitsWithWrapper(r) && r.kind === 'user' && r.waits !== false));
  /** THE RUN `id` ENDED. `left` = what waited with its wrapper by the wrapper's own file (leftOnFile), given back here where its own record was not read (one id for both); `conv` = the conversation
   *  it was, none where it had no id of its own yet: nobody can resume it (a chat whose next one is not taken yet ends in that one: row B-8656). → that put-back's facts for the `exited` frame (putbackNotice; `lost`: nothing brings the words back), or null:
   *  nothing waited, or its record said it already */
  function atEnd(session, id, left = null, conv = addressableId(session) || endsIn(session)) {
    if (!session || !id) return null;
    let facts = null, gone = [];
    try {
      if (left && !left.unread && session._waitedBefore && session._waitedBefore === leftMark(left)) left = null;   // they were given back at an end this hub saw in its life before: the run's own record says so
      else {   // nobody can give back what that file does not hold (it was not read, or a full disk kept it from being written); which ones there were is known from the list on the page
        const has = left && !left.unread ? left : null, kept = new Set(has ? has.items.map((it) => it.msgId) : []);
        gone = waitedAt(session).filter((r) => !kept.has(r.msgId)).map((r) => r.id);
        if (has) gone.splice(0, has.omitted || 0);   // …those the record counts as too long
        if (gone.length || (left && left.unread)) log(`[queue-putback] ${id}: ended, and ${left && left.unread ? `what waited with its wrapper could not be read (${left.unread})` : "its wrapper's file does not hold all that waited with it"}: ${gone.length ? `${gone.length} message(s) are not given back (${gone.slice(0, 8).join(', ')})` : 'none is known of'}`);
        if (gone.length) facts = { ...putbackNotice(null), n: gone.length, lost: true };
      }
      const all = left && !left.unread ? queueDroppedOf(left) : null, news = !!all && firstSeen(session, all.dropId), d = news ? notYetBack(session, all) : all, fresh = news && (d === all || d.items.length > 0 || d.omitted > 0), store = draftsOf(), words = fresh ? mergeDraft('', d.items).text.trim() : '';
      if (fresh) facts = { ...putbackNotice(d, conv ? bring(session, store ? boxNow(store, id).slice(5) : id, d) : null), ...(gone.length ? { missing: gone.length } : {}) };
      if (!conv) pictures()?.drop(id);   // nobody can resume it: what its record brought back ends with it
      if (store && words) {   // (a run found dead at the hub's start: its record may have been read in the hub's life before)
        const to = boxNow(store, id);
        if (!standsAt(String(store.get(to) || ''), words)) land(to === 'chat:' + id ? session : activeSessions.get(to.slice(5)), to, d, store);
      }
      if (store && d) session._waitedBack = leftMark(left);
      const back = !conv && store ? (session._putbackBelt || []).some((b) => standsAt(String(store.get('chat:' + id) || ''), b.prefix)) : false;
      if ((words && (!store || !conv)) || back) {
        facts = { ...(facts || putbackNotice(null)), lost: true };
        log(`[queue-putback] ${id}: ended with words that waited or were given back — nothing brings them back (${store ? 'it had no conversation of its own yet' : 'the drafts store is not up'}${d ? `, dropId ${d.dropId}` : ''})`);
      }
      if (store && boxNow(store, id) === 'chat:' + id) keepBelt(store, id, session._putbackBelt);
    } catch (e) { log(`[queue-putback] ${id}: what waited with it was not given back: ${(e && (e.code || e.name)) || 'error'}`); }
    return facts;
  }
  /** `texts`, the oldest first, in front of the box of the run `id`, or of the one its conversation went on in → do they stand there. No store of drafts: whoever asked keeps them. `once`: from the record of a hub before this one; a page may have laid them there itself */
  function back(session, id, texts, { once = false } = {}) {
    const store = draftsOf(), items = texts.map((text) => ({ text })); if (!store || !id || !session) return false;
    try { const to = boxNow(store, id), run = to === 'chat:' + id ? session : activeSessions.get(to.slice(5)); if (once && standsAt(String(store.get(to) || ''), texts.join(PUTBACK_SEP))) return true; land(run, to, { by: 'hand', dropId: 'none', items, omitted: 0 }, store); keepBelt(store, to.slice(5), run && run._putbackBelt); return true; } catch (e) { log(`[queue-putback] ${id}: words were not put back: ${(e && (e.code || e.name)) || 'error'}`); return false; }
  }
  /** the mark of what `atEnd` gave back to this run, once the drafts are on the disk. null: nothing was, or the disk does not have them yet: words that come back twice are better than words that never do */
  async function keptBack(session) {
    const store = session && session._waitedBack ? draftsOf() : null;
    return store && (typeof store.durable !== 'function' || await store.durable()) ? session._waitedBack : null;
  }
  /** the draft of the ended run `from` goes on in the box of its conversation's new run `id`. A run that is listed (again) keeps its own. `shown`: that run was there before, so a page may
   *  have its box open, with words the hub has not seen: a blank line stands between the two (row B-b79a). WHAT IS LEFT BEHIND IN THE STORE holds ids, text and
   *  numbers (r17202: it lives as long as the hub, a run's loaded history goes with the run): each run is looked up in the live map at the moment of the write */
  function goesOn(id, from, { shown = false } = {}) {
    if (!id || !from || from === id || !activeSessions) return;
    let store = null;
    try { store = getSyncStore('drafts') || null; } catch { store = null; }
    if (!store || typeof store.whenRead !== 'function') return;
    const was = 'chat:' + from, key = 'chat:' + id;
    const noteOf = (to, change) => { const run = activeSessions.get(to.slice(5)); if (run) run._putbackBelt = change(run._putbackBelt); };   // an ended run needs none
    const put = (to, text, prefix) => {
      store.set(to, text, null, undefined, { prepended: prefix.length });
      noteOf(to, (belt) => noteBelt(belt, { version: store.version, prefix: prefix.endsWith(PUTBACK_SEP) ? prefix : prefix + PUTBACK_SEP }));
    };
    const begin = (late) => {
      if (activeSessions.has(from) || store.goneTo(was)) return;   // …or its words went on already, with the run that was begun first
      const moved = typeof store.get(was) === 'string' ? store.get(was) : '', writes = store.lastWrites(was), r = draftGoesOn(moved, store.get(key), late || shown);
      if (r) { put(key, r.text, r.prefix); store.delete(was); log(`[draft] ${id}: the box of its conversation's ended run ${from} goes on here (${moved.length} chars${late ? ', once the drafts read again' : ''})`); }
      beltsOf(store).delete(from);
      pictures()?.goesOn(id, from);   // row B-1e68: the pictures go with the words, and without any too
      const gone = r ? store.version : Infinity; let pieces = frontOf(moved, writes);
      store.goneOn(was, key, { lives: () => activeSessions.has(from), take: (value, basedOn, by, saves) => {
        let to = key;   // …where the words stand now: the run they went to may have ended as well
        for (let next; !activeSessions.has(to.slice(5)) && (next = store.goneTo(to));) to = next;
        const l = lateDraft({ pieces, gone, was: moved, now: store.get(to), value, basedOn, by });
        if (!l) return;
        pieces = l.pieces;
        if (l.put) put(to, l.text, l.put);
        else { if (l.text) store.set(to, l.text, null); else store.delete(to); noteOf(to, (belt) => beltSwap(belt, l.old, l.fresh)); }
        log(`[draft] ${to.slice(5)}: a page wrote under the ended run ${from} after its words went on (${saves} save${saves === 1 ? '' : 's'}): its box stands here (${value.length} chars)`);
      } });
    };
    try { store.whenRead(begin); } catch (e) { log(`[draft] ${id}: the box of the ended run ${from} did not go on: ${(e && (e.code || e.name)) || 'error'}`); }
  }
  return { onLiveRecord, goesOn, atEnd, back, keptBack, wentOff };
}

module.exports = { create, leftOnFile, endedBelt, SEEN_MAX };
