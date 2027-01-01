'use strict';
/**
 * A MEMBER'S TURN ENDED, AND THE PERSON WAITS FOR ITS ANSWER IN A ROOM (row B-5418, 主开发 r18284: the owner's yes; lane bl-design). The rule is src/room-owed.js; here is what it is asked with, and what is done (src/server/groups-engine.js).
 *
 * THE LAST WORDS are read from the chat's own list (`session._normalizer`), which all four programs fill; no program's record is read for them. They go into the group as a line of that member marked `raw.words`: it wakes nobody (src/channel-groups.js wakeVerdict),
 * and is counted as unread for the person like any other line. Where the list is not at hand (a hub that began again while the turn ran, and nobody opened that chat since), what was said is not known here: the room says that it stands in its own chat.
 * WHO WROTE MEANWHILE: the person in the member's own chat too (`_userInputAt`) since the turn before ended. What was typed while a turn ran counts for that one, and for the turn behind it as well unless the turn that ran is seen to have taken it in (src/room-owed.js
 * seenAt); one whose bubble still waits as the turn ends is the next turn's (waitsThere). The last end of each chat is kept here for that, by its conversation, in memory: of a line taken in before this hub began nobody can say it, so it counts as yes.
 * WHICH OF THE TWO CAME FIRST, the turn's end or the next turn's taking of a line, is told by the end's own stamp. Claude Code's end record has none: there the order in which the hub hears of them stands.
 * IN DOUBT IT STAYS PRIVATE. The last words of a turn go before the team only where nothing says that the person may wait for them in that chat (`theirs`). It says so that
 *   the person wrote there (`typedBy`);
 *   nobody here saw the turn begin: the hub began again in the middle of it, or read that record out of a backlog (./turn-facts.js endFacts `opened`);
 *   the hub's own «continue» began it, and the turn that it goes on with was the person's: one that a limit cut while the person's own words were in it answers those first (`goesOnWith`);
 *   it gave no answer, and the person waited there before it: whatever turn goes on from there may still give that one, however many failed between the two.
 * Where no end of that chat was heard since this hub began, whose the turn before was is not known, and it counts as the person's, unless the chat's whole list holds no word that the person typed (`mayWait`).
 * And what its agent was told with the line holds (src/room-owed.js `apart`): words of which it was told that they stay in its chat stay there.
 * A TURN THAT ITS PROGRAM FAILED is an end like any other, and gives no answer (Codex ends one so: src/server/conversation-deliver.js onTurnFailed). Heard of late, out of a backlog, it closes what waited for that turn, and is not the last end of its chat: another one may run by now (`late`).
 * A TURN THAT IS CUT SHORT: its program ended with it, and no record says so (src/server/conversation-deliver.js onProcessGone). Its lines are written as stopped. No later turn's words answer those, but the turn's that the hub's own «continue» began.
 * AN END THAT CAME FIRST. A short turn is over before the hub has written down that its agent took the line in: at its end nothing is owed yet. So the last end of each chat is kept, and asked once more when a line is written as taken in from
 * before it (`takenLate`). What was settled by then is on the row, so nobody is answered twice; and a room that hears of that end after another had its words does not get them as well (`used`).
 * WHAT THE PERSON SAYS TO THAT MEMBER ALONE stands in its chat, and its answer too; that one came is news in the small room of the two all the same (`talkSaid`, the rule: src/team-room.js isNews). So is what it marked for them at the end of a turn that somebody else began (src/to-user.js), where it may speak to them unasked; and the next words behind a question of theirs that got none (src/talk-said.js owedIn), which need no such right: they asked.
 */
const OWED = require('../room-owed.js');
const { lastTurn, lastMarked, typedOn } = require('../private-room.js');
const { lastOwed } = require('../talk-said.js');
const { isNews, newsOf } = require('../team-room.js');
const { endFacts } = require('./turn-facts.js');
const BEGINS = require('./prompt-begins.js');
const { capsOf } = require('../backend-caps.js');
const ENDS_MAX = 1000;   // chats whose last end is kept

/** `groups()`: all there are · `update(fn)`: the one write of their store · `append(group, line)`: the log's one writer, inside that write · `changed(group ids, lines)`: the pages are told · `held(run)`: true where the store is unread now, and `run` is called once it reads · `aloneOf(cid)`: the group where that member of a team reports to the person alone | null · `speaks(cid)`: may it speak to them unasked? null: nobody can say now */
function create({ groups, update, append, aloneOf = () => null, speaks = () => null, changed = () => {}, held = () => false, now = () => Date.now(), textMax = 16 * 1024, warn = () => {} } = {}) {
  const began = now(), ends = new Map(), turns = new Map(), ranWell = (rec, reason) => require('./boot-restore.js').turnRan(rec, { _promptStopReason: reason });   // conversation id -> its last end · -> what is being written of it
  const listOf = BEGINS.listOf, inputOf = (session) => Number(session && session._userInputAt) || 0;
  const old = (rows) => rows.some((r) => OWED.owed(r.m).some((x) => x.took < began));
  /** for the turn that runs now: did the person write in that chat itself? null: nobody knows */
  const typedBy = (cid, input) => { const e = ends.get(cid); return e ? e.carried || input > e.at : input > 0 ? true : null; };
  /** a turn runs there whose beginning this hub did not see: it may be the person's */
  const unseen = (s) => !!s && s._isStreaming === true && !(endFacts(s).opened > began);
  /** …`rows`: what waits there · `begins`: the turn that begins now, by the hub's own hand, is asked about */
  const typedIn = (cid, session, rows = [], { begins = false } = {}) => { const t = typedBy(cid, inputOf(session)); return t === true || (!begins && unseen(session)) || (t === null && old(rows)) || goesOnWith(cid, session, now()); };
  /** may the person wait for an answer there, though no end of that chat is known? */
  const mayWait = (cid, session, until) => { const list = listOf(session); return !list || session._historyLoaded !== true || list.some((c) => Number(c && c.ts) <= until && !!typedOn(c)); };
  /** does the turn there go on, by the hub's own continue, with one that was the person's, or may have been? */
  const goesOnWith = (cid, session, until) => { const e = ends.get(cid); return (!e || e.theirs) && OWED.goesOn(listOf(session), e ? e.at : began, until) && (!!e || mayWait(cid, session, until)); };
  const howOf = (rec, { stopped, reason }) => { const kind = rec && rec.payload && rec.payload.type; return kind !== 'task_failed' && ranWell(rec, reason) ? null : stopped || reason === 'cancelled' || kind === 'turn_aborted' ? 'stopped' : 'failed'; };
  const stampOf = (rec) => { const t = rec && rec.timestamp ? (Number.isFinite(rec.timestamp) ? rec.timestamp : Date.parse(rec.timestamp)) : NaN; return Number.isFinite(t) ? t : null; };

  /** one end of a chat after the other, and none asked for before the store reads */
  function inTurn(cid, fn) {
    const go = () => { const p = (turns.get(cid) || Promise.resolve()).then(fn).then(after, failed); turns.set(cid, p); p.then(() => { if (turns.get(cid) === p) turns.delete(cid); }); return p; };
    return held(go) ? Promise.resolve(null) : go();
  }
  /** The end of a turn of `cid` (src/server/conversation-deliver.js onTurnEnd). `rec`: the record that ended it · `facts`: ./turn-facts.js endFacts, as they stood when it was heard of. A turn after it may have begun by now */
  function turnEnded(cid, session, rec = null, facts = null) {
    const said = { ...endFacts(session || {}, now()), ...facts }, { at, opened, typedAt } = said, before = ends.get(cid) || null, how = said.gone ? 'stopped' : howOf(rec, said);
    if (said.gone && before && !(opened > before.at)) return inTurn(cid, () => settleBy(cid, session, { ...before, at, how, endAt: at }));   // (no turn ran by then: what the last one came to stands)
    if (said.late) return inTurn(cid, () => settleBy(cid, session, { at, opened: 0, before: 0, how, endAt: stampOf(rec), typed: null, theirs: true, used: null }));
    const meanwhile = typedAt > Math.max(opened, before ? before.at : 0) && typedAt <= at, carried = OWED.waitsThere(listOf(session), at) || (meanwhile && OWED.seenAt(listOf(session), typedAt, at) === null);
    const end = { at, opened, how, endAt: stampOf(rec), typed: typedBy(cid, typedAt), before: before ? before.at : 0, carried, used: null }, stillWaits = !!how && (before ? before.theirs && !!before.how : mayWait(cid, session, at));
    end.theirs = end.typed === true || !(opened > began) || goesOnWith(cid, session, at) || stillWaits;   // (the rule: the head)
    ends.delete(cid); ends.set(cid, end); if (ends.size > ENDS_MAX) ends.delete(ends.keys().next().value);
    const settled = inTurn(cid, () => settleBy(cid, session, end)); if (!how || how === 'failed') inTurn(cid, () => talkSaid(cid, session, at, before ? before.at : 0)); return settled;
  }
  /** …and where the person began it in that chat, or its agent marked its last words for them: those are news in the room of the two. Asked behind what it owed, for a report of that turn stands there by then */
  async function talkSaid(cid, session, at, ended) {
    const room = aloneOf(cid); if (!room) return null;
    if (session && session._rebuildPromise) try { await session._rebuildPromise; } catch { /* (what the list holds then is what is read) */ }
    const marked = lastMarked(listOf(session), { until: at }), turn = marked || lastOwed(listOf(session), { until: at, ended }) || lastTurn(listOf(session), { until: at, late: capsOf((session && session.backend) || 'claude').peerDelivery === 'cli-inbox' });   // (by now the next turn may have begun)
    if (marked && speaks(cid) === false) { if (session) session._markUnheard = 'right'; return null; }   // (it is told so with its next turn: src/agent-routes.js)
    if (!isNews(room, turn)) return null;
    return update((gr) => { const g = gr.groups[room.id]; if (!g || g.archivedAt || !isNews(g, turn)) return wrote([]); g.said = newsOf(g, turn, at, (gr.ownerRead && Number(gr.ownerRead[g.id])) || 0); return wrote([g.id]); });
  }
  /** its program ended: a turn that ran by then gives no answer any more */
  const gone = (cid, session) => turnEnded(cid, session, null, { at: now(), gone: true });
  /** A line of `cid` was written as taken in: from before the last end of its chat that was heard of, and not judged by it → by that end */
  function takenLate(cid, session) {
    const end = ends.get(cid); if (!end || !OWED.rowsOf(groups(), cid, now()).some((r) => OWED.owed(r.m).some((x) => x.took <= end.at))) return Promise.resolve(null);
    return inTurn(cid, () => settleBy(cid, session, end));
  }
  async function settleBy(cid, session, end) {
    const { at, opened, before, how, endAt } = end, waits = OWED.rowsOf(groups(), cid, at).filter((r) => OWED.askedOf(r.m).length); if (!waits.length) return null;
    const typed = end.theirs || (end.typed === null && old(waits)), since = Math.max(before, Math.min(...waits.flatMap((r) => OWED.askedOf(r.m).map((x) => (Number.isFinite(x.took) ? x.took : x.at)))));   // (never the words of a turn before: one that was stopped may have left some)
    if (session && session._rebuildPromise) try { await session._rebuildPromise; } catch { /* (what the list holds then is what is read) */ }
    const list = listOf(session), words = how ? null : OWED.lastWords(list, { since, until: at }) || (session && session._historyLoaded ? null : 'unread'), last = before && OWED.goesOn(list, before, at) ? before : null;
    return update(async (gr) => {
      const lines = [], rows = OWED.rowsOf(gr.groups, cid, at), touched = [];   // (asked anew, inside the write: what a turn took in is on the rows by now)
      for (const d of OWED.settle(rows, { how, words, typed, endAt: endAt === null ? at : endAt, opened, cards: list, whole: !!(session && session._historyLoaded === true) || opened > began, after: last, used: end.used && end.used.room })) {
        const { group, m } = rows.find((r) => r.id === d.id); let rec2 = null;
        if (d.to === 'room' && end.used) rec2 = end.used;
        else if (d.to === 'room') { const said = OWED.clipped(words.text, textMax); rec2 = await append(group, { author: m.member, text: said.text, raw: { kind: 'message', words: true, ...(words.id ? { card: words.id } : {}), ...(said.cut ? { cut: true } : {}) } }); lines.push(rec2); end.used = { room: group.id, at: rec2.at }; }
        OWED.apply(m, d, rec2 && rec2.at, at); touched.push(d.id);
      }
      return wrote([...new Set(touched)], lines);
    });
  }
  const wrote = (ids, lines = []) => ({ groups: ids, lines });   // (the message groups that were written, and their new lines)
  const after = (r) => { if (r && r.groups.length) changed(r.groups, r.lines); return r; };
  const failed = (e) => { warn(`[groups] the end of a turn was not kept for the rooms that wait for it (${(e && (e.code || e.name)) || 'an error'})`); return null; };

  return { turnEnded, gone, takenLate, typedIn };
}

module.exports = { create };
