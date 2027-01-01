'use strict';
/**
 * A TEAM'S LEAD HEARS ONCE THAT ROOM TURNS TIGHT (the owner's word of 2026-12-31 on spending; the design of it, section 3). ORCH: when it is looked, who is told, and by which road; what is news and its words are PURE src/spend-room-line.js.
 *
 *   NO TIMER. Room goes by turns, so the end of a member's turn is what looks: twenty minutes behind the last look of that team at the soonest, two where a limit refused it. A team in which nobody works is never looked at.
 *   NOBODY IS ASKED: a look is the lead's own question (`vibespace-team room`), answered from what the hub keeps. One team at a time, for the ledger has one loop.
 *   ONCE, AND FOR GOOD: what was said stands in the team's record (`led.room`, src/team-record.js), so a start of the hub says nothing again, and goes with whom it was said to: another lead hears it anew.
 *   IT WAITS FOR THE LEAD'S NEXT TURN and begins none. A newer line takes the place of one that was not read yet, and says again what stood there (PURE `withUnread`). One case is worth a turn that nobody typed: somebody has to be put on hold now (PURE `stops`; never where nothing serves any more, for a hold frees nothing there); the lead itself
 *     can take a turn; and no such turn was begun for this team in the last six hours, whoever led it then (one that was asked for and did not begin is none); a line that waits for want of those hours alone gets its turn at a later look. It passes the one gate as `team-room` and is counted there; refused, the line waits like any other.
 *   THE ORDER OF THE WRITES: the line lies in the lead's place first, then what was said is written down, with the time of the turn it asks for, and then the turn is asked: a hub that dies in between says a line twice at the worst, and begins no
 *     second turn for it.
 */
const LINE = require('../spend-room-line.js');
const TR = require('../team-record.js');
const { sameConversation } = require('../task-membership.js');
const { sentUnanswered } = require('../delivery-wake.js');

const EVERY_MS = 20 * 60e3, SOON_MS = 2 * 60e3, WAKE_MS = 6 * 3600e3;

/**
 * @param {object} o
 * @param {() => object|null} o.tasks                                    the Task Groups
 * @param {(session: object) => string|null} o.keyOf
 * @param {(lead: string) => Promise<object>} o.roomOf                   what the lead would read: src/server/team-acts.js `room`
 * @param {(lead: string, text: string|null, set: string[]) => boolean} o.waits   the line waits for the lead's next turn, in the place of the one before it; null: it waits no more → does it stand there? false: the one before is on its way to the lead just now
 * @param {(lead: string) => boolean} o.unread                           does the last line wait there still
 * @param {(lead: string, text: string) => Promise<object>} o.wakes      a turn for it, by the ladder → { ok, … }
 */
function create({ tasks, keyOf, roomOf, waits, unread, wakes, clock = () => Date.now(), everyMs = EVERY_MS, soonMs = SOON_MS, wakeMs = WAKE_MS, log = () => { } }) {
  const last = new Map(), queued = new Set(); let chain = Promise.resolve();
  const store = () => { const tk = tasks(); return tk && !tk.isHeldUnread() ? tk : null; };

  /** one look at one team → what was said of it (for the suites) | null */
  async function look(T) {
    const lead = () => { const tk = store(), l = tk && tk.ledOf(T); return (l && l.lead) || null; }, to = lead(); if (!to) return null;
    const r = await roomOf(to); if (!r || !r.ok) { last.set(T, clock() - everyMs + soonMs); return null; }
    if (lead() !== to) return null; const tk = store(), had = TR.roomSaid(tk.get(T).led), same = !!had && sameConversation(had.to, to), mine = { rows: same ? had.rows : {}, open: same && had.open.length && unread(to) ? had.open : [], woke: had ? had.woke : 0 };
    const { news, next } = LINE.changes(mine.rows, r), now = clock(), { all, rows } = LINE.withUnread(news, mine.open, next, r), turn = all.some(LINE.stops) && LINE.leadServes(r) && now - mine.woke >= wakeMs; if (!news.length && next === mine.rows && !turn) return null;
    const text = LINE.lineOf(all, r), set = all.map((x) => `${x.key}:${x.step}:${now}`); if (text ? waits(to, text, set) === false : mine.open.length > 0 && waits(to, null, set) === false) { last.set(T, clock() - everyMs + soonMs); return null; }   // (the line before is being handed over: looked at again behind it, and nothing is written down as said)
    tk.writeLed(T, 'what its lead was told of the room that is left', (led) => TR.withRoomSaid(led, { to, rows, open: all.map((x) => x.key), woke: turn ? now : mine.woke }));
    const none = () => { tk.writeLed(T, 'that no turn was begun for it', (led) => { const r = TR.roomSaid(led); return r && r.woke === now ? TR.withRoomSaid(led, { ...r, woke: mine.woke }) : led; }); return { to, text, turn: false }; };   // (the six hours are of a turn that was begun)
    if (!turn) return { to, text, turn: false }; if (!(await tk.persisted()) || !unread(to) || waits(to, null, set) === false) return none();   // (a turn that no record tells of could be begun again; and one that the lead began by itself meanwhile took the line along)
    let went = null, threw = false; try { went = await wakes(to, text); } catch (e) { threw = true; log(`${T}: the turn for what room is left was not begun (${(e && (e.code || e.name)) || 'an error'})`); }
    if (went && went.ok) return { to, text, turn: true }; waits(to, text, set); return threw || sentUnanswered(went) ? { to, text, turn: false } : none();   // (sent, and nobody can say whether it was read: it may have been one)
  }

  /** THE END OF A TURN of session `s`. `refused`: a limit ended it */
  function turnEnded(s, { refused = false } = {}) {
    const tk = store(), key = tk && s ? keyOf(s) : null; if (!key) return;
    for (const T of tk.teamsWith(key)) {
      const now = clock(); if (queued.has(T) || now - (last.get(T) ?? -Infinity) < (refused ? soonMs : everyMs) || !(tk.ledOf(T) || {}).lead) continue; queued.add(T); last.set(T, now);
      chain = chain.then(() => look(T)).catch((e) => log(`${T}: what room is left could not be looked at (${(e && (e.code || e.name)) || 'an error'})`)).then(() => { queued.delete(T); });
    }
  }
  return { turnEnded, look, /** all that was asked for has been looked at (the suites) */ rests: () => chain };
}

/** the two roads of a line, over the delivery ladder: one place in what waits for the lead, which a newer line takes over; and a turn, behind the gate */
const SLOT = 'team-room', cidIn = (key) => key.slice(key.indexOf(':') + 1), belted = (text) => require('../peer-text.js').toAgentText(text);
const roadsOver = (deliver) => { const roads = {
  waits: (lead, text, set) => { const r = deliver.stashSlot(cidIn(lead), SLOT, text === null ? null : { source: 'agent', fromName: 'VibeSpace teams', text: belted(text) }, { set, forget: text === null }); return text === null ? !roads.unread(lead) : !r || r.filed !== false; },
  unread: (lead) => { const cid = cidIn(lead); return deliver.stashPeek(cid, { memory: true }).some((e) => e && e.slot === SLOT); },
  wakes: (lead, text) => deliver.deliverToConversation(cidIn(lead), belted(text), { fromName: 'VibeSpace teams', kind: 'notification', spendReason: 'team-room' }),
}; return roads; };

module.exports = { create, roadsOver, SLOT, EVERY_MS, SOON_MS, WAKE_MS };
