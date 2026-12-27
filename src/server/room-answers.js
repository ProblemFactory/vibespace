'use strict';
/**
 * A MEMBER'S TURN ENDED, AND THE PERSON WAITS FOR ITS ANSWER IN A ROOM (row B-5418, 主开发 r18284: the owner's yes; lane bl-design). The rule is src/room-owed.js; here is what it is asked with, and what is done (src/server/groups-engine.js).
 *
 * THE LAST WORDS are read from the chat's own list (`session._normalizer`), which all four programs fill; no program's record is read for them. They go into the group as a line of that member marked `raw.words`: it wakes nobody (src/channel-groups.js wakeVerdict),
 * and is counted as unread for the person like any other line. Where the list is not at hand (a hub that began again while the turn ran, and nobody opened that chat since), what was said is not known here: the room says that it stands in its own chat.
 * WHO WROTE MEANWHILE: the person in the member's own chat too (`_userInputAt`) since the turn before ended. That instant is kept here, by session, in memory: of a line taken in before this hub began nobody can say it, so it counts as yes.
 * WHICH OF THE TWO CAME FIRST, the turn's end or the next turn's taking of a line, is told by the end's own stamp. Claude Code's end record has none: there the order in which the hub hears of them stands.
 * AN END THAT CAME FIRST. A short turn is over before the hub has written down that its agent took the line in: at its end nothing is owed yet. So the last end of each chat is kept, and asked once more when a line is written as taken in from
 * before it (`takenLate`). What was settled by then is on the row, so nobody is answered twice.
 */
const OWED = require('../room-owed.js');

/** `groups()`: all there are · `update(fn)`: the one write of their store · `append(group, line)`: the log's one writer, inside that write · `changed(group ids, lines)`: the pages are told · `held(run)`: true where the store is unread now, and `run` is called once it reads */
function create({ groups, update, append, changed = () => {}, held = () => false, now = () => Date.now(), textMax = 16 * 1024, warn = () => {} } = {}) {
  const began = now(), ends = new WeakMap(), lastEnd = new WeakMap(), ranWell = (rec, session) => require('./boot-restore.js').turnRan(rec, session);
  /** the person wrote in that chat itself since its last turn ended. `rows`: what waits there */
  const typedIn = (session, rows = []) => { const u = Number(session && session._userInputAt) || 0; return session && ends.has(session) ? u > ends.get(session) : u > 0 || rows.some((r) => OWED.owed(r.m).some((x) => x.took < began)); };
  const howOf = (rec, session) => (ranWell(rec, session) ? null : (session && (session._turnPersonStop || session._promptStopReason === 'cancelled')) || (rec && rec.payload && rec.payload.type === 'turn_aborted') ? 'stopped' : 'failed');
  const stampOf = (rec) => { const t = rec && rec.timestamp ? (Number.isFinite(rec.timestamp) ? rec.timestamp : Date.parse(rec.timestamp)) : NaN; return Number.isFinite(t) ? t : null; };

  /** The end of a turn of `cid` (src/server/conversation-deliver.js onTurnEnd). `rec`: the record that ended it */
  async function turnEnded(cid, session, rec = null) {
    const at = now(), waits = OWED.rowsOf(groups(), cid, at).filter((r) => OWED.askedOf(r.m).length), typed = typedIn(session, waits), before = (session && ends.get(session)) || 0, end = { at, typed, before, how: howOf(rec, session), endAt: stampOf(rec) };
    if (session) { ends.set(session, at); lastEnd.set(session, end); }
    return waits.length ? settleBy(cid, session, end, waits) : null;
  }
  /** A line of `cid` was written as taken in: from before the last end of its chat that was heard of, and not judged by it → by that end */
  function takenLate(cid, session) {
    const end = session && lastEnd.get(session); if (!end) return Promise.resolve(null);
    const waits = OWED.rowsOf(groups(), cid, now()).filter((r) => OWED.owed(r.m).some((x) => x.took <= end.at && !x.end)); return waits.length ? settleBy(cid, session, end, waits) : Promise.resolve(null);
  }
  async function settleBy(cid, session, { at, typed, before, how, endAt }, waits) {
    const since = Math.max(before, Math.min(...waits.flatMap((r) => OWED.askedOf(r.m).map((x) => (Number.isFinite(x.took) ? x.took : x.at)))));   // (never the words of a turn before: one that was stopped may have left some)
    if (session && session._rebuildPromise) try { await session._rebuildPromise; } catch { /* (what the list holds then is what is read) */ }
    const list = session && session._normalizer && session._normalizer.messages, words = how ? null : OWED.lastWords(list, { since, until: at }) || (session && session._historyLoaded ? null : 'unread');
    const run = () => update(async (gr) => {
      const lines = [], rows = OWED.rowsOf(gr.groups, cid, at), touched = [];   // (asked anew, inside the write: what a turn took in is on the rows by now)
      for (const d of OWED.settle(rows, { how, words, typed, endAt: endAt === null ? at : endAt })) {
        const { group, m } = rows.find((r) => r.id === d.id); let rec2 = null;
        if (d.to === 'room') { const said = OWED.clipped(words.text, textMax); rec2 = await append(group, { author: m.member, text: said.text, raw: { kind: 'message', words: true, ...(words.id ? { card: words.id } : {}), ...(said.cut ? { cut: true } : {}) } }); lines.push(rec2); }
        OWED.apply(m, d, rec2 && rec2.at); touched.push(d.id);
      }
      return { groups: [...new Set(touched)], lines };
    });
    if (held(() => run().then(after, failed))) return null;
    return run().then(after, failed);
  }
  const after = (r) => { if (r && r.groups.length) changed(r.groups, r.lines); return r; };
  const failed = (e) => { warn(`[groups] the end of a turn was not kept for the rooms that wait for it (${(e && (e.code || e.name)) || 'an error'})`); return null; };

  return { turnEnded, takenLate, typedIn };
}

module.exports = { create };
