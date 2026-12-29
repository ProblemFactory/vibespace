'use strict';
/**
 * short-load.js — A LONG CONVERSATION IS LOADED FROM ITS NEWEST PART ALONE, WHERE THAT PART MAY BE ITS LIST (主开发 r18345, r18380; lane lg-vault-file) ⇒ kb-file-structure «THE SHORT LOAD».
 *
 * Behind a switch of its own (`history.openNewest`, on: 主开发 r19475), with the trim (`history.trimWindow`) or without it: nobody waits for what nobody sees yet. A file longer than twelve MiB is read from its last eight
 * (src/adapters/codex.js SHORT_TAIL), and the list begins where that part does, as the list of every file past the tail bound begins inside its file: the same stamp, the same older pages by their lines.
 *
 * ONE RULE FOR WHAT MAY STAND ABOVE A LIST, THE TRIM's, ASKED OF CARDS (`above`): the last turn begins in it, a hundred cards stay, and nothing that waits stands above it. What waits up there no card of the list can say: that is
 * asked by name, of what the hub knows (the calls of the background tasks that run, the questions whose card did not come), and of what its reader left out (a message handed to a program that died, which that part cannot say whether the transcript has). What a status asks was asked of the records already (src/session-store.js warmTurn).
 * ONE NO, AND THE CONVERSATION IS LOADED AS EVER, its last thirty-two MiB, a file of up to thirty-four whole (src/ws-handler.js, the attach), and the trim comes behind it: two steps, no ladder. What was drawn first is
 * nobody's: this attach was not answered, and nothing that is handed over once was spent on it (src/normalizers.js rebuildHistory, `may`).
 *
 * THE ROWS OF WHAT STANDS ABOVE IT (`bringRows`). A card that a cut lets go leaves a row, by which a rewind goes back to it and beyond it; of the cards above a list's begin the hub never had any. The walk that goes behind the
 * answer to a window a person sees writes them (src/walk-rows.js), and here they are put in front of the table of what left the list since: no position a page was told moves (src/history-rows.js `base`). Wherever a list begins
 * inside its file, while this switch is on or the trim's: behind a whole load of a file longer than its bound too, whose older messages had no row either. OF A FILE TOO LONG FOR ALL OF THEM those of its newest part come, as far up as a whole load would read (主开发 r19331):
 * what a person could go back to with the switch off, they can with it, at every size.
 * AND THE SEARCH INDEX, which is handed the cards of a list alone, is asked by these names whether it has the words of those that a whole load would have had in its list (`askIndex`).
 * AND THE DELIVERABLES that only the records above the list know (the last portion brings them, src/walk-made.js) join those the conversation has: src/server/artifact-registry.js learnAbove.
 */
const FLOOR = require('./history-floor.js');
const SEAM = require('../history-seam.js');
const TRIM = require('./history-trim.js');
const { helperWaits, movedToBackground } = require('../conversation-facts.js');
const { HistoryRows } = require('../history-rows.js');
const SEARCH = require('./search-index.js');
const MADE = require('./artifact-registry.js');
const HANDED = require('../handed-records.js');

/** the conversations whose newest part alone was no list, by their session: the next load of each is a whole one, and ends that */
const whole = new WeakSet();
/** …and those that were none for a helper that runs, begun above it: a conversation → these tasks. While one of them runs its newest part is not read again: a helper may run for days, and each load would pay for a part nobody is shown (round 917) */
const long = new WeakMap();
/** …and those that were none for a message sent before it that no record is known to have (`unsaid`: src/session-store.js _drawHanded): a conversation → which. Till the person ends them («Send again», «Dismiss»), or a wrapper's word does, each
 *  load is a whole one, which draws them, as the trim cuts none of them out of a list (src/server/history-floor.js, `still-open`). ONE THAT THE WHOLE LOAD FOUND IN THE TRANSCRIPT has no card, so nobody could end it: `found`, and it holds no load up again */
const lost = new WeakMap(), found = new WeakMap();
const openOf = (session, { ids, dir }) => { const recs = HANDED.recordsFor(require('../session-store.js').handedIdsOf(session) || [], { dir }); return ids.filter((id) => recs.has(id) && HANDED.isOpen(recs.get(id))); };
const stillLost = (session) => { const l = lost.get(session); if (!l) return false; if (openOf(session, l).length) return true; lost.delete(session); return false; };
const notFound = (session, { ids }) => ids.filter((id) => !(found.has(session) && found.get(session).has(id)));
function lookedFor(session, mm) {
  const l = lost.get(session); if (!l) return;
  const has = openOf(session, l).filter((id) => !mm.undeliveredOf(id));
  if (has.length) { found.set(session, new Set([...(found.get(session) || []), ...has])); lost.set(session, { ...l, ids: notFound(session, l) }); }
}
const stillRuns = (session, mm) => { const tasks = long.get(session); if (!tasks) return false; const now = new Set([...running(session).map(([, task]) => task), ...(mm.backgroundTasks() || []).map((t) => t.id)]); if (tasks.some((t) => now.has(t))) return true; long.delete(session); return false; };

/** a list that begins inside its file has the rows of what stands above it by either switch */
const rowsOn = () => TRIM.opensNewest() || TRIM.mayCut();

/** MAY THE NEXT LOAD OF THIS CONVERSATION BE A SHORT ONE: asked before each of its reads, and a yes binds nobody (who asked for a short tail may be given a longer one). A page that cannot read about a list that begins inside its
 *  file waits for none, by the trim's own bar. NOR IS IT ONE WHERE A REWIND PUTS FILES BACK (`_fileCheckpoints`, a person's own setting): what the agent did to a file is judged by records that reach the first one
 *  (src/server/rewind-files-door.js), and a file of up to thirty-four MiB is loaded whole today */
function wants(session) {
  if (!session || session.mode !== 'chat' || session._historyLoaded === true || session.host || session._fileCheckpoints === true || whole.has(session) || !TRIM.opensNewest()) return false;
  const mm = session._normalizer;
  return !!mm && mm.constructor.CARD_UUID === true && FLOOR.wordlessSince(session) === null && !stillRuns(session, mm) && !stillLost(session);
}

/** the calls whose work goes on in the background, by the hub's own records of them → [[the call, its task], …]. A helper that waits for helpers of its own has not ended */
function running(session) {
  const out = [];
  for (const [call, cur] of Object.entries(session._taskRecords || {})) {
    const s = cur && (cur.started || cur.progress);   // its start was let go of here (forty calls are kept), and it said a word since: it runs
    if (!s || (cur.notification && !helperWaits(cur.notification))) continue;
    if (s.is_backgrounded !== false || movedToBackground(session._convFacts, s.task_id)) out.push([call, s.task_id]);
  }
  return out;
}

/** WHAT STANDS ABOVE THE LIST THAT HAS TO BE IN IT → its word | null: this list may be the conversation's */
function above(session, mm) {
  const list = mm.messages;
  if (TRIM.lastTurn(list) === 0) return 'turn';
  if (list.length < FLOOR.STAY_MIN) return 'few';
  if (mm.asksWithNoCard()) return 'ask';
  if (parted(list)) return 'twice';
  if (outside(session, mm).length) return 'task';
  const { unsaid } = session._residentStart || {};
  return unsaid && notFound(session, unsaid).length ? 'lost' : null;
}
/** the tasks that run and have no card in this list */
function outside(session, mm) {
  return [...running(session).filter(([call, task]) => !mm._taskMsgFor(call, task)).map(([, task]) => task), ...listed(session, mm).filter((task) => !mm._taskMsgFor(null, task))];
}
/** …and those the program itself lists as running (its last word in its output) that no record of the hub's names: it keeps the forty it heard of last */
function listed(session, mm) {
  const known = new Set(Object.values(session._taskRecords || {}).flatMap((cur) => [cur && cur.started, cur && cur.progress, cur && cur.notification].map((r) => r && r.task_id && String(r.task_id))));
  return (mm.backgroundTasks() || []).map((t) => t.id).filter((id) => !known.has(id));
}

/** …ASKED ONCE THE LIST IS DRAWN, of a list that was read short (src/normalizers.js rebuildHistory `may`): a word sends the conversation to its whole load */
function may(session, mm) {
  const stamp = session._residentStart, why = stamp && stamp.short === true && stamp.byte > 0 ? above(session, mm) : null;
  if (why) whole.add(session); else whole.delete(session);
  if (why === 'task') long.set(session, outside(session, mm));
  if (why && stamp.unsaid) lost.set(session, stamp.unsaid);   // whichever word came first
  if (!stamp || stamp.short !== true) lookedFor(session, mm);
  return why;
}
/** is that load owed? */
const owed = (session) => whole.has(session);

/** A WINDOW THAT ONLY READS (View History; 主开发 r19478) OPENS FROM THE NEWEST PART TOO: asked of its attach's frame, before its read. Nothing runs in it and nothing is taken back there, so its list may begin inside a turn, or in a stretch
 *  that its file holds twice, as that of every file past the tail bound always could; its older pages go by their lines. NOT ONE OF ANOTHER MACHINE's CONVERSATION, nor one that names no window: their pages count in the list this hub makes of the
 *  whole tail (src/transcript-service.js listFor) */
const viewWants = ({ host, sessionId }) => !host && !!sessionId && TRIM.opensNewest();
/** …AND ASKED ONCE IT IS DRAWN. `list` = its own list (src/view-list.js), by which its pages are counted: where it has none they count in the whole tail's. A message of which that part cannot say whether the transcript has it
 *  is drawn by the whole load alone (`unsaid`, as above). `read` = its reader has records, of a kind that says where they begin: without a stamp nobody knows whether they are that part's. These three are known before it is drawn, and asked then.
 *  `above()`, once it is: how many cards of its records stand above those the window begins with; with none, the newest screen may go on above this part → its word | null */
function viewWhy(stamp, { list, read = false, above = null }) {
  if (!stamp) return read ? 'no-place' : null;
  if (stamp.short !== true || !(stamp.byte > 0)) return null;
  return !list ? 'no-list' : stamp.unsaid ? 'lost' : above && !(above() > 0) ? 'few' : null;
}

/** the lists whose rows are on their way, or came: a list → that, by its word ('way', 'home', or why not), and the ask itself */
const asked = new WeakMap();
/** …of which none come: the walk of so long a file was given up, another file stands there by now, or the reader took none of so many asks. And those of which none came yet, for the reader was away: a list → { n, go } = how often a press asked for them, and how it does */
const never = new WeakSet(), failed = new WeakMap(), PRESSES = 3;
const NAMES_PART = 10000;   // names of a list looked at in one turn of the loop, as many as rows cross at a time (src/adapters/codex.js ROWS_PART)
const nextTurn = () => new Promise((r) => setImmediate(r));
/** begins it inside a stretch its file holds twice? Then a part from above its begin stands among its own cards (src/rewind-cut.js inSaidOrder), and no row has a place before or behind that one */
const parted = (list) => list.some((m) => m && m.saidAbove === true);
/** WHERE A LIST BEGINS WHOSE ROWS ARE WANTED → the byte its load began at, or null: it holds its file from the first line, or the switch is off, or they were asked for */
function rowsFrom(session) {
  const mm = session && session._normalizer, stamp = session && session._residentStart;
  if (!mm || !stamp || session._historyLoaded !== true || session.host || mm.constructor.CARD_UUID !== true || asked.has(mm) || !rowsOn()) return null;
  const byte = Number.isFinite(stamp.began) ? stamp.began : stamp.byte;   // a floor's stamp says its own place, and the load's
  return byte > 0 && stamp.ino != null && !parted(mm.messages) ? byte : null;
}
/** THEY ARE ASKED FOR, once a list. `ask(byte, on)` hands over the walk's portions (src/transcript-service.js rowsAbove) → the word; never throws. Between two portions the loop has its turn, and in the last turn they are laid.
 *  A NAME IS ONE CARD's: a card of the file whose name the list has, or had, is not among them (the file holds that record twice, or the name says no record: src/message-window.js _nextId); the page there names it by its line */
async function bringRows(session, byte, ask) {
  const mm = session._normalizer, stamp = session._residentStart, way = { word: 'way', done: null };
  const here = () => session._normalizer === mm && session._historyLoaded === true && mm.recordsFromStart === false;   // …and not once the chat was cleared (row B-8656): that list goes on with a conversation that begins in it, and what the walk brings is the one's before
  let made = null, tail = 0;   // `tail` = the line a whole load of the file would begin at
  const table = () => new HistoryRows({ lead: `${mm.sessionId}:` }), had = new Set(), names = new Set();
  let rows = table();
  /** the names the list has. A whole list of long texts has tens of thousands: they are looked at behind the turn that answered the window, so many a turn */
  const look = async () => {
    let k = 0; await nextTurn();
    for (const id of mm.messageIndex.keys()) { had.add(id); names.add(rows.hash(id)); if (++k % NAMES_PART === 0) await nextTurn(); }
  };
  const on = (part, at) => {
    if (!here() || String(part.ino) !== String(stamp.ino) || String(part.dev) !== String(stamp.dev)) return false;   // another list by now, or another file
    if (part.made) made = part.made;
    if (Number.isInteger(part.tail)) tail = part.tail;
    if (at === 0 && rows.n) rows = table();   // the newest part's alone, for the others found no room any more
    const from = rows.n; rows.add(part);
    const left = mm._leftRows, own = new Map(), twice = new Set();
    for (let i = from; left && i < rows.n; i++) own.set(rows.idHash[i], i);
    for (let i = 0; left && i < left.n; i++) if (own.has(left.idHash[i])) twice.add(left.idOf(i));
    rows.sift(from, (i) => !(names.has(rows.idHash[i]) && had.has(rows.idOf(i))) && !(twice.size && twice.has(rows.idOf(i))));
    return true;
  };
  const lay = () => {
    for (const id of mm.messageIndex.keys()) if (!had.has(id)) { const i = rows.findId(id); if (i >= 0) rows.drop(i); }   // named meanwhile
    if (mm._border && mm._border.carried) rows.compactAway(mm._border.carried);   // row B-16b9: a compaction the list knows left behind all above it but these; the walk may have ended before it came
    rows.base = rows.n;
    if (mm._leftRows) rows.add(mm._leftRows.all());
    if (rows.n) mm._leftRows = rows;
    tellGone(mm, rows);
  };
  asked.set(mm, way); never.delete(mm);
  way.done = (async () => {
    try { await look(); way.word = (here() && await ask(byte, on)) || (here() ? 'home' : 'left'); if (way.word === 'home') lay(); } catch (e) { way.word = String((e && (e.readerCause || e.code || e.name)) || 'error'); }
    if (way.word !== 'home' && here()) {   // …and the next attach asks again
      const n = (failed.get(mm) || { n: 0 }).n; asked.delete(mm);
      if (way.word === 'over-budget' || way.word === 'left' || n >= PRESSES) { failed.delete(mm); never.add(mm); if (way.word === 'over-budget') tellGone(mm, table()); } else failed.set(mm, { n, go: again(session, byte, ask) });
    }
    return way.word;
  })();
  way.done.then((word) => (word === 'home' && made ? MADE.learnAbove(session, made, here) : false)).catch(() => { });
  way.done.then((word) => (word === 'home' ? askIndex(rows, tail, () => here() && mm._leftRows === rows, (ids) => SEARCH.askAbove(session, ids)) : word === 'over-budget' && stamp.short === true && here() && !unasked.has(mm) ? (unasked.add(mm), SEARCH.keepAbove(session)) : null)).catch(() => { });
  return way.done;
}
/** the same ask once more. Made out here: in there it would keep what the failed one had: the rows that came, and the names it looked at (主开发 r18625) */
const again = (session, byte, ask) => () => bringRows(session, byte, ask);
/** the lists whose rows never come, for their file is too long for the walk: the index was told so, once a list */
const unasked = new WeakSet();
/** the index's share of them: those that had words, by name, as many at a time as it takes of a list, up to the first one it has not. From the line `tail` on: the backfill, which reads what is missing, reads no farther up than a whole load */
async function askIndex(rows, tail, goes, ask) {
  let from = 0; while (from < rows.base && !(rows.recordLine(from) >= tail)) from++;
  for (let at = from; at < rows.base && goes(); at += SEARCH.PORTION.cards) {
    const ids = [];
    for (let i = at; i < Math.min(rows.base, at + SEARCH.PORTION.cards); i++) if (rows.hadWords(i)) ids.push(rows.idOf(i));
    if (ids.length && !await ask(ids)) return;
  }
}
/** THE WALK BEHIND A WINDOW's ANSWER, and behind it these rows: `walk({ byte, cwd })` begins or joins it, told of the list that wants them (null: none does) → what it answers (src/transcript-service.js attachWalk, firstTurnWalk) */
async function walkFor(session, { prefix, conv }, walk) {
  const byte = rowsFrom(session), cwd = session && session.cwd ? String(session.cwd) : '', w = await walk(byte === null ? null : { byte, cwd });
  if (byte !== null && w && w.fp && rowsFrom(session) === byte) bringRows(session, byte, (from, on) => require('../transcript-service.js').rowsAbove(w.fp, session.backend || 'claude', { prefix, threadId: conv, byte: from, cwd, to: (SEAM.loadOf(session._residentStart) || {}).to, short: session._residentStart.short === true }, on));
  return w;
}
/** AN OLDER PAGE's CARD WHOSE ROW IS ON ITS WAY says that the hub will know it, and its button stands (src/server/card-lines.js asHeld), but where the list knows already that a compaction left it behind (row B-16b9). Where the walk alone
 *  finds that out, the pages that were handed such a card (`told`: a list → a card's record and its name) are told by it once the rows are laid, by whichever ask they come: one that failed leaves them their word. So are they of a card
 *  that has no row now (`far`: it stands farther up than those of the newest part, or none come at all), and its button goes: no door offers what the press refuses (主开发 r16782) */
const told = new WeakMap();
function due(mm, card) {
  if (mm._border && mm._border.carried && !mm._border.carried.has(card.uuid)) return { ...card, inRows: true, compacted: true };
  if (!told.has(mm)) told.set(mm, new Map());
  told.get(mm).set(card.uuid, card.id);
  return { ...card, inRows: true };
}
function tellGone(mm, rows) {
  const ids = [], far = [], all = rows.over([]), cards = told.get(mm) || new Map(), at = rows.placesOf(cards.keys()); told.delete(mm);
  for (const [uuid, id] of cards) { const i = at.get(uuid); if (i === undefined) far.push(id); else if (i < rows.base && all.at(i).compacted) ids.push(id); }
  if (ids.length || far.length) mm._emit({ op: 'meta', subtype: 'compacted-away', data: { ids, ...(far.length ? { far } : {}) } });
}
/** are the rows of this list on their way? → the ask, or null */
const onWay = (mm) => { const way = mm ? asked.get(mm) : null; return way && way.word === 'way' ? way.done : null; };
/** …or did they fail to come, and a press asks for them again (`onceMore`)? Then an older page drawn now offers it as one drawn on the way does */
const hoped = (mm) => !!onWay(mm) || (!!mm && failed.has(mm) && !asked.has(mm) && rowsOn());
const onceMore = (session, mm) => { const f = failed.get(mm); if (!f || rowsFrom(session) === null) return null; f.n++; return f.go(); };
const WAIT_MS = 12000;   // a page asks again after fifteen seconds
/** A PRESS ON A MESSAGE THAT STANDS ABOVE THE LIST, WHILE ITS ROW IS ON ITS WAY, waits for it (the page says so meanwhile: src/lib/chat-view.js _rewindFromMessage) → null: there is nothing to wait for; else a promise, true = it is known now
 *  what is there (they came, or they never come, or the chat was cleared: `cleared`), false = not yet (or the list was laid anew, and its rows are asked for with the next answer). WHERE THE READER WAS AWAY as they were asked for, a press asks once more, three of them at most: «still
 *  loading, try again» is true then, and is not said for good of a file that nobody can read */
function awaited(session, id) {
  const mm = session && session._normalizer;
  if (!mm || mm.messageIndex.has(id) || (mm._leftRows && mm._leftRows.findId(id) >= 0)) return null;
  const way = onWay(mm) || onceMore(session, mm);
  if (!way) return null;
  let t = null;
  return Promise.race([way.then((word) => word === 'home' || never.has(mm) || cleared(session)), new Promise((r) => { t = setTimeout(() => r(false), WAIT_MS); })]).finally(() => clearTimeout(t));
}
/** NO ROWS STAND ABOVE THIS LIST AND NONE COME (`never`, or the walk brought none that is not in the list): a page drawn while they were still has «Rewind to here» up there, and takes it away at the first press's answer (chat-view.js _noRows; r16782: no door offers what the press refuses) */
const rowless = (session) => { const mm = session && session._normalizer, way = mm ? asked.get(mm) : null; return !!mm && rowsOn() && !(mm._leftRows && mm._leftRows.base > 0) && (way ? way.word === 'home' : never.has(mm)); };

/** …AND NONE COME FOR THE CHAT WAS CLEARED WHILE THEY WERE ON THEIR WAY (row B-8656): what stands up there is of the conversation before, and no «try again» helps a press on it (主开发 r18625) */
const cleared = (session) => { const mm = session && session._normalizer, way = mm ? asked.get(mm) : null; return !!way && way.word === 'left' && mm.recordsFromStart === true; };

module.exports = { wants, above, may, owed, viewWants, viewWhy, rowsFrom, bringRows, walkFor, due, onWay, hoped, awaited, rowless, cleared, WAIT_MS };
