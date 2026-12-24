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
const { queueDroppedOf, mergeDraft, noteBelt, draftGoesOn, lateDraft, frontOf, beltSwap, PUTBACK_SEP } = require('../queue-putback.js');

const SEEN_MAX = 32;

function create({ getSyncStore = () => null, activeSessions = null, log = (...a) => console.log(...a) } = {}) {
  function onLiveRecord(session, id, msg) {
    if (!session || !msg || typeof msg !== 'object') return;
    let d;
    try { d = queueDroppedOf(msg); } catch { return; }
    if (!d) return;
    try {
      const seen = Array.isArray(session._putbackSeen) ? session._putbackSeen : (session._putbackSeen = []);
      if (seen.includes(d.dropId)) return;
      seen.push(d.dropId);
      if (seen.length > SEEN_MAX) seen.shift();
      if (!d.items.length && !d.omitted) return;
      let store = null;
      try { store = getSyncStore('drafts') || null; } catch { store = null; }
      if (!store) { log(`[queue-putback] ${id}: drafts store not up — ${d.items.length} message(s) NOT put back (dropId ${d.dropId})`); return; }
      const key = 'chat:' + id, put = d.by === 'stop' ? 'Stop put' : `the wrapper (${d.by}) put`;   // B-4f35: whose put-back it is
      const { text, count, prepended } = mergeDraft(store.get(key), d.items);
      // lane lg-recovery (主开发 r3890): the drafts cannot be read — the words go to the open pages (each keeps them as typed text) or,
      // with none open, are owed in memory until the drafts read; the belt is noted where the put-back really lands, never at a held version
      if (count && typeof store.heldPutBack === 'function' && typeof store.held === 'function' && store.held()) {
        const prefix = text.slice(0, prepended);
        const how = store.heldPutBack(key, prefix, { onLanded: (version) => { session._putbackBelt = noteBelt(session._putbackBelt, { version, prefix }); } });
        log(`[queue-putback] ${id}: ${put} ${count} queued message(s) back while the drafts cannot be read — ${how === 'handed' ? 'handed to the open page(s), which keep them in the box' : 'kept in memory only until the drafts read (no page is open; a restart first loses them)'} (+${prepended} chars, ${d.omitted} omitted, dropId ${d.dropId})`);
        return;
      }
      if (count) {
        store.set(key, text, null, undefined, { prepended });
        session._putbackBelt = noteBelt(session._putbackBelt, { version: store.version, prefix: text.slice(0, prepended) });
      }
      log(`[queue-putback] ${id}: ${put} ${count} queued message(s) back into the draft (+${prepended} chars, ${d.omitted} omitted, dropId ${d.dropId})`);
    } catch (e) { log(`[queue-putback] ${id}: put-back failed (dropId ${d.dropId}): ${e && e.message ? e.message : e}`); }
  }
  /** the draft of the ended run `from` goes on in the box of its conversation's new run `id`. A run that is listed (again) keeps its own. WHAT IS LEFT BEHIND IN THE STORE holds ids, text and
   *  numbers (r17202: it lives as long as the hub, a run's loaded history goes with the run): each run is looked up in the live map at the moment of the write */
  function goesOn(id, from) {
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
      const moved = typeof store.get(was) === 'string' ? store.get(was) : '', writes = store.lastWrites(was), r = draftGoesOn(moved, store.get(key), late);
      if (r) { put(key, r.text, r.prefix); store.delete(was); log(`[draft] ${id}: the box of its conversation's ended run ${from} goes on here (${moved.length} chars${late ? ', once the drafts read again' : ''})`); }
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
  return { onLiveRecord, goesOn };
}

module.exports = { create, SEEN_MAX };
