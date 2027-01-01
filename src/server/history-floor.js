'use strict';
/**
 * history-floor.js — A FLOOR, THE HUB's HALF (E8 cut (ii), unit 11; 主开发 r16195 / r16307; lane lg-vault-file) ⇒ kb-file-structure «A FLOOR».
 *
 * The hub lets the oldest cards of a long conversation go (src/server/history-trim.js, behind a switch that is off). The place where its list then
 * begins is THE FLOOR. This file holds the ONE STEP that sets one, and the mark of the pages that could not read about it. THE TRIM ALONE CALLS THE
 * STEP: scripts/test-history-floor.mjs holds its callers, and the writers of what it writes, to that one file.
 *
 * `cutHead(session, { id, line, byte, ino, dev })` — `id` names the floor by ITS CARD (the first that stays); `line`, `byte`, `ino`, `dev` are that card's
 * record in its file, as the reader of the file found them. One step of the loop, no wait inside. → `{ ok: true, at, gone }` (the floor's position, how
 * many cards left; `untold`: a listener threw at the op, by its code or its name, and those behind it did not hear it) or `{ refused: '<word>', card? }` (`card`: the first card that made it so). THREE PARTS, IN THIS ORDER: every verdict is read; all that
 * will be written is made; then plain assignments alone (and names taken out of a map). No write stands before a refusal, and nothing that can throw between the first write and the last.
 * THE MAKING CAN THROW (a store's own reader, the file's mark): the step throws then, nothing is written, and that is no refusal: its caller has to expect both.
 * A card that leaves is given back by something else: the conversation's file (a card that knows its own line), or the store of a card of the hub's own. The
 * file gives back what its record says: a word the list alone held of such a card goes with it (the handbook, «WHAT THE LIST ALONE HOLDS»). WHAT NOTHING GIVES BACK (a turn's end in words, a
 * hook the stream told, a rewind's notice, a store's card past its bound) goes beside the list AS IT IS, with the line it stands before, and the older pages lay it there (`olderDues`; src/card-homes.js standsBetween, ownOn). THE LOOP: one turn, and it grows with the
 * list, the cards that stay among it. ONE ROW OF EACH STAYS (src/history-rows.js, on the manager: `_leftRows`), for a rewind goes back to a message above the floor as to any other (主开发 r17699). CUT_MAX cards leave at a time, at most (`too-many`): who has more to let go does it in portions, a turn of the loop each. WHAT NOTHING HERE CAN CHECK is the byte: the offsets live with the reader of the file (and, for a list born here that no load
 * stamped, which file that is). The trim takes both from src/server/card-lines.js recordsAt.
 * A REHEARSAL (`trial`, the trim's while its switch is off; 主开发 r18227): the same step, every verdict and all of the making, and NO WRITE: what would be written goes into the trial's own rows and pile, and the
 * conversation's stand as they were. `trial.past` = how many of the list's first cards it has let go in thought: the next step begins behind them.
 */
const { HISTORY_FLOOR, FLOOR_REWIND, LIST_NAME, anchorable } = require('../history-at.js');
const HOMES = require('../card-homes.js');
const { owedOf } = require('../history-census.js');
const { HistoryRows } = require('../history-rows.js');
const { CARRIED } = require('../history-pass.js');
const { Dues, duesFor, dueWaits, noteAside, KEPT_CARD } = require('../normalizers.js');
const { rewindOut } = require('./rewind-requests.js');
const { bornHere, owedIds, kindOf, keyPartOf } = require('./card-lines.js');
const { fileLine } = HOMES;

/** THE CARDS THAT STAY, AT LEAST. The largest newest-page ask of a bundle in use is fifty cards, counted from the PAGE's own count, which may be behind the
 *  list's: fifty for the page, fifty for its lag */
const STAY_MIN = 100;
/** THE CARDS THAT LEAVE AT ONE CUT, AT MOST: each is asked for its home, its ties and its debts in one turn of the loop (what that takes: scripts/test-history-floor.mjs prints it) */
const CUT_MAX = 10000;

/** WHO HOLDS A CARD's ID, AND WHAT THE CUT DOES THERE. A card above a list's start is a case the tree has a table for already: CARRIED (src/history-pass.js), the maps
 *  by which a later record reaches an earlier card. Its two words are the cut's: «fold» = the key STAYS (a later record of a card that left is that card's own words: it draws
 *  nothing here, and the older page that has the card takes it from the list's own lines: src/history-pass.js rangeIn, `own`, told by the byte the list was loaded from, `began` of its
 *  stamp) · «window» = the leaving id goes. A third is the cut's own, «row»: the key goes, for the card's row answers for it (ROWED, below). Here the holders that table does not name, each
 *  with its word; the suite holds every holder of the re-key's census (src/server/card-lines.js REKEY_HOLDERS) to one of the two lists */
const BESIDE = Object.freeze([
  ['messageIndex', 'window', 'the cards by id'],
  ['_floatFacts', 'window', 'the facts of messages not read yet, and the card each rides before'],
  ['_floatSeq', 'window', 'the order messages went afloat'],
  ['_landedFloats', 'window', 'the messages that took their place'],
  ['_openedBy', 'window', 'the card that opened a turn, and the cards it landed'],
  ['_rewindPressed', 'fold', 'a rewind pressed: the last card of its cut. Its row answers for it: without the bound an answer that comes late would take back what was sent after the press'],
  ['_backAt', 'window', 'the last card above the first row written after a rewind in the terminal, for as long as the file has not proven it (a few rows)'],
  ['_rcOffers', 'window', 'the offers of a credit (one still open never leaves)'],
  ['_openText', 'window', 'the text of an answer still being written, the card itself (while it is open it never leaves)'],
  ['_stopMark', 'window', 'the program\'s own word of an interruption in the turn that runs: where its card left, the turn\'s end has a row of its own'],
  ['_writing', 'window', 'the text whose letters come before its record (row B-f955): its card, the newest of the list'],
  ['_cliUserUuids', 'row', 'a record\'s uuid → its card: the wrapper\'s late copy of a message whose own record was drawn draws no second bubble, also where that card left'],
  ['_rkCounts', 'row', 'how many cards a record\'s key has: a later record of a card that left mints the next number, never its id again'],
]);
/** …AND WHO HOLDS ONE OUTSIDE THE LIST: the rows of that census at the session and in the stores whose word is «moved» or «not-moved», each with what a cut means there. The
 *  step writes none of them. A row that says «cannot» holds a call's own id, a store's own card or a helper's list of its own: no card of this list by its id, so a cut changes nothing there; a row that
 *  says «stable» holds none, but for the op ring: an op that names a card that left is one of a moment when it stood */
const ELSEWHERE = Object.freeze([
  ['_searchIx', 'owed', 'the search index\'s cursor: the names it has sent go at its next flush (src/search-model.js forgetLeft). It is a position too: a card that leaves before it was sent is met by no later walk, and its words are found again once the file is read, when the conversation stops. The trim cuts no further than the index was handed (its sentTo)'],
  ['search index rows', 'stays', 'a card\'s words are found as before, and the hit names a card of an older page'],
  ['a page\'s id on its way to a hub door', 'found', 'a rewind to a card that left, and its question about files, find the card\'s row (`_leftRows`); any other press is answered as for a message that is not in the list (target-not-found)'],
  ['the rewind\'s kept-lines record', 'stays', 'nobody reads the card\'s id there'],
  ['an older page (no history-at word)', 'waits', 'such a page has no word for a floor either: the trim asks wordlessSince before it cuts. The step does not'],
]);
const wordOf = (name) => { const c = CARRIED.find((x) => x.name === name); if (c) return c.word; const b = BESIDE.find((x) => x[0] === name); return b ? b[1] : null; };
const LEAVES = Object.freeze([...CARRIED.map((c) => c.name), ...BESIDE.map((b) => b[0])].filter((n) => wordOf(n) === 'window'));

/** THE NAMES A ROW ANSWERS FOR (主开发 r17826): one entry a record, or one a typed message, for a card that left. Each goes only where the rows then say just what the holder
 *  said; whoever misses it there asks them (src/message-window.js _countLeft, src/message-manager.js _drawnFor). PURE: → the entries that go. `named(id)` = a card of that name left, now or before */
const ROWED = Object.freeze({
  /** the count of a record's key: when every card it counted has left. One of them in the list, or renamed since (its first name must be nobody else's), and the count stays */
  _rkCounts(counts, above, named, lead) {
    const out = new Set(), seen = new Set();
    for (const m of above) {
      const own = m.id.startsWith(lead) ? m.id.slice(lead.length) : null, dot = own === null ? -1 : own.lastIndexOf('.');
      for (const rk of own === null ? [] : dot > 0 ? [own, own.slice(0, dot)] : [own]) {
        const n = seen.has(rk) ? 0 : counts.get(rk) || 0;
        seen.add(rk);
        let k = 0;
        while (k < n && named(`${lead}${rk}${k ? '.' + k : ''}`)) k++;
        if (n && k === n) out.add(rk);
      }
    }
    return out;
  },
  /** a record's uuid → its card: when that card is the first of the record, which is the row the rows give */
  _cliUserUuids(cards, above) {
    const first = new Map();
    for (const m of above) if (m.uuid && !first.has(m.uuid)) first.set(m.uuid, m);
    return new Set([...first].filter(([u, m]) => cards.get(u) === m.id && m.role === 'user' && !m.originKind).map(([u]) => u));
  },
});

const idOf = (x) => (typeof x === 'string' ? x : x && typeof x === 'object' ? x.id || x.msgId || null : null);
/** a holder's value without the ids that leave: a new one, or the very same when it held none (PURE) */
function without(v, gone) {
  const goes = (x) => gone.has(idOf(x));
  const pointsAt = (x) => { const f = x && typeof x === 'object' ? ['lastId', 'rideBefore'].find((k) => gone.has(x[k])) : null; return f ? { ...x, [f]: null } : x; };
  if (v instanceof Map) { const kept = [...v].filter(([k, x]) => !gone.has(k) && !goes(x)).map(([k, x]) => [k, pointsAt(x)]); return kept.length === v.size && kept.every(([k, x]) => v.get(k) === x) ? v : new Map(kept); }
  if (v instanceof Set) { const kept = [...v].filter((x) => !goes(x)); return kept.length === v.size ? v : new Set(kept); }
  if (Array.isArray(v)) { const kept = v.filter((x) => !goes(x)); return kept.length === v.length ? v : kept; }
  if (goes(v)) return null;
  if (v && typeof v === 'object' && Array.isArray(v.landed)) { const landed = without(v.landed, gone); return landed === v.landed ? v : { ...v, landed }; }
  return pointsAt(v);
}

const lineOf = (m) => (m && Number.isInteger(m.srcLine) ? m.srcLine : null);
const text = (v) => String(v == null ? '' : v);
/** what a card shares with the others of its record, its message and its batch. The stream's stand-in uuid is every live card's, and `<synthetic>` every message's the CLI writes itself (MessageManager.recordKey): they name no record */
const tied = (a, b) => { const of = new Set(tiesOf(a)); return of.size > 0 && tiesOf(b).some((t) => of.has(t)); };   // …is it the same one of two cards
const tiesOf = (m) => [m.meta && m.meta.msgId && m.meta.msgId !== '<synthetic>' ? `m:${m.meta.msgId}` : null, anchorable(m.uuid) ? `u:${m.uuid}` : null, m.batchOf ? `u:${m.batchOf}` : null].filter(Boolean);
/** is this card a record's, and the first of its name? Told by its own fields alone: whoever looks for a place to cut asks it of many cards (src/server/history-trim.js) */
function firstOfRecord(card) {
  if (kindOf(card) !== 'file' || HOMES.rowOf(card).home !== 'file') return false;
  const own = text(card.id).slice(text(card.id).indexOf(':') + 1);   // the whole of its name: keyPartOf tells it without its number
  return own.startsWith('t:') ? own === `t:${card.toolCallId}` : own === keyPartOf(card.id);   // a number: not the first of its name. A call's id is its agent's own, whatever it ends with
}
/** may a list begin at this card? It is a record's, the first of its name, and no record, message or batch has cards on both sides of it: the list may stand
 *  between two cards of ONE message without being either (a hook's, a typed message's). Told by the cards' own fields */
function recordStart(card, above, stay, runCut) {
  const key = keyPartOf(card.id), msg = card.meta && card.meta.msgId;
  if (!firstOfRecord(card)) return false;
  if (runCut && (key === runCut || (msg && `m:${msg}` === runCut))) return false;
  const left = new Set(above.flatMap(tiesOf)), bare = new Set([...left].map((t) => t.slice(2)));   // `bare`: every card that stays is asked at every cut, and hardly one of them is tied. What it is tied by is put together for that one alone
  return !stay.some((m) => (bare.has(m.uuid) || bare.has(m.batchOf) || (m.meta && bare.has(m.meta.msgId))) && tiesOf(m).some((t) => left.has(t)));
}
/** A CARD THAT STAYS AND WHOSE RECORD's LINE IS NOT KNOWN: might the file have it above the floor? THREE KINDS stand where the stream told them, not where their record is. They learn its line at a turn's end
 *  (src/server/card-lines.js besideOf), and then that line says it (`lower`, below); till then they may stay only where the record is below the floor by what a turn is. A pull request's card (told
 *  once its push came back, while the file's pointer may be a line above cards that are drawn already): its pointer is taken to lie in the turn it was told in, so it stays where
 *  that turn began at or behind the floor. A person's message taken into a running turn (`landed`): laid behind cards of later records, and written in that same turn, so the same holds. A message of another agent stands where the stream told it: a moment after its turn began (src/server/stdout/claude-stream-json.js peerCommandCard) or at the turn's end, with
 *  the result (src/message-manager.js _processResult), while its record OPENED the turn. It knows no line, so it may stay only where its turn BEGAN behind the floor: its
 *  record is below the floor's then. The turn's mark (`turnStart`) stands on its first card of a person's, an agent's or a hook's kind; a line of the system's own (the
 *  model changed, a safety stop) may stand before that one and be the turn's first, so the turn is taken to begin at the first of those right before the mark. No mark
 *  above the message (the first turn after a load made between two turns wears none) = where it began is not known */
function openedAbove(stay, m, landed) {
  if (!m.noticeKind && (m.uuid != null || m.role !== 'user') && !landed.has(m.id)) return false;   // none of the three, by its own fields: every card that stays and knows no line is asked at every step, and to find a card's row is dear (75 000 cards: most of a step of 72 ms)
  const row = HOMES.rowOf(m), kind = row.kind, inTurn = kind === 'code-change' || (landed.has(m.id) && row.home === 'file');
  if (!inTurn && !(kind === 'peer' && m.uuid == null)) return false;
  let n = stay.indexOf(m);
  while (n > 0 && stay[n].turnStart !== true) n--;
  if (inTurn) return stay[n].turnStart !== true;
  while (n > 0 && stay[n - 1].role === 'system') n--;
  return n < 1;
}

/** THE STEP (above). Its verdicts, in the order they are read */
function cutHead(session, { id, line, byte, ino, dev } = {}, trial = null) {
  const no = (refused, card = null) => ({ refused, ...(card ? { card: card.id } : {}) });
  const mm = session && session._normalizer;
  if (session && (session._rebuildPromise || session._rebuildQueue)) return no('rebuilding');
  if (!mm || session._historyLoaded !== true || !Array.isArray(mm.messages) || !mm.messages.length) return no('no-list');
  if (session.host) return no('other-machine');
  if (rewindOut(session)) return no('rewind-out');   // its answer strikes from the message it names to the last card of its moment, a walk over what is there then: no card moves out of the list under it
  if (mm.constructor.CARD_UUID !== true) return no('no-record-ids');
  const born = bornHere(session), was = session._residentStart;
  const stamp = born ? { ino, dev, byte: 0, runCut: null } : was && Number.isFinite(was.byte) && was.ino != null ? was : null;
  if (!stamp) return no('no-stamp');
  if (ino == null || text(ino) !== text(stamp.ino) || text(dev) !== text(stamp.dev)) return no('other-file');
  if (!(Number.isInteger(byte) && byte >= stamp.byte)) return no('below-load');   // a card the output ring put in front of the load's first record has its true record there
  const list = mm.messages, card = mm.messageIndex.get(id), n = card ? list.indexOf(card) : -1;
  if (n < 0) return no('not-held');
  const unread = (mm._afloat || []).find((m) => list.indexOf(m) <= n);
  if (unread) return no('unread-block', unread);
  const last = session._historyFloor || null, past = trial ? trial.past : 0;
  if (n <= past || (last && !(line > last.line))) return no('not-past-the-last');
  if (n - past > CUT_MAX) return no('too-many');
  const above = list.slice(past, n), stay = list.slice(n);
  if (!recordStart(card, above, stay, stamp.runCut)) return no('not-a-record-start', card);
  if (lineOf(card) === null) return no('floor-no-line', card);
  if (lineOf(card) !== line) return no('other-line', card);
  // the page above draws every record before the floor's line: a card of one that stays would stand twice
  const landed = mm._landedFloats || new Set(), lower = stay.find((m) => { const at = fileLine(m); return at !== null ? at < line : openedAbove(stay, m, landed); });
  if (lower) return no('other-line', lower);
  if (stay.length < STAY_MIN) return no('too-few');
  const beside = new Set();   // the cards that stay as they are, beside the list
  const keeps = keeper(mm), rows = new Map(above.map((m) => [m, HOMES.rowOf(m)])), dues = duesFor(session, above.filter((m) => rows.get(m).home === 'kept'));
  for (const m of above) {
    const row = rows.get(m), due = dues.get(m) || null, why = due && dueWaits(due.c) ? 'still-open' : keeps(m, row);
    if (why) return no(why, m);
    if (row.home === 'file' && row.kind !== 'rewound') { if (fileLine(m) >= line) return no('other-line', m); }   // sent above, written below: another place may do
    else if (row.home !== 'kept' || row.unproved || !due) beside.add(m);
  }
  for (const m of beside) dues.delete(m);   // a store that was not shown to give its card back: the card itself stays
  const stands = HOMES.standsBetween(above, beside, line);
  // …and the last one: a row of each. Written here, behind the rows of the cards that left before, and nobody's until the writes below show them all at once
  const left = (trial ? trial.rows : mm._leftRows) || new HistoryRows({ lead: `${mm.sessionId}:` });
  left.unstage();   // what a step that threw may have left behind
  const bare = above.find((m) => !left.stage(m, lineOf(m), { record: fileLine(m) }));
  if (bare) { left.unstage(); return no('no-row', bare); }

  // what will be written, made whole before the first write
  const gone = new Set(above.map((m) => m.id)), at = mm.posOf(n), conv = session.claudeSessionId || session.backendSessionId;
  const older = new Dues((trial && trial.older) || mm.olderDues);
  for (const d of dues.values()) older.set(d.key, { id: d.id, c: d.c, at: d.at, came: d.came });   // each moves the pile's count: the search index sends it once more, under the same id
  above.forEach((m, i) => { if (beside.has(m)) older.set(m.id, { id: m.id, c: { type: KEPT_CARD, card: m }, at: Number(m.ts) || 0, came: Number(m.ts) || 0, ...stands.get(m), seat: mm.posOf(past + i), told: true }); });   // `seat`: its place in the list, which its clock may not say
  const border = mm.artifactSlab || {};   // of what the pages lay: a store's card that just left is below it, whatever its clock said, and it never moves down (a clock set back), or what the pages hold already would be drawn in the list too
  const slab = { slabFirstAt: Math.max(Number(border.slabFirstAt) || 0, Number(card.ts) || 0, ...[...dues.values()].map((d) => d.at)), slabLastAt: border.slabLastAt || 0 };
  const holders = LEAVES.filter((name) => name !== 'messageIndex' && mm[name] != null).map((name) => [name, without(mm[name], gone)]).filter(([name, v]) => v !== mm[name]).map(([name, v]) => [name, name === '_askIds' && v && !v.size ? null : v]);   // an empty set of asks reads «nothing waits» while a helper's may stand with no card
  // …and those as long as the whole conversation: the cards by id, and what a row answers for (ROWED). No second one is made of them: what leaves goes out of them, below
  const rowed = Object.entries(ROWED).map(([name, goes]) => { const v = mm[name]; return v instanceof Map && v.size ? [v, goes(v, above, (x) => gone.has(x) || left.findId(x) >= 0, `${mm.sessionId}:`)] : null; }).filter(Boolean);
  const start = { ...stamp, byte, began: Number.isFinite(stamp.began) ? stamp.began : stamp.byte, skipped: 0, runCut: null, held: false };   // `began`: the byte the list was loaded from, whatever its floor: which cards that left are its own (the older pages ask it). The rest as it was: `load` and `records` (which bytes the records were read from, and how many, do not move with a floor), `ahead` (nothing here proves it may go), `ring` (names)
  const floor = Object.freeze({ at, line, file: require('../transcript-service.js').fileMark(conv, start.dev, start.ino), epoch: epochOf(session) });   // the epoch its position counts in: the op, the attach and a page's answer all carry this object, and a window holds the number against the one it is drawn from
  if (trial) {   // …and here a rehearsal ends. The names' own walk, the one long part of the writes, is walked too, and takes none
    let named = 0;
    mm.messageIndex.forEach((m, k) => { if (gone.has(k) || gone.has(idOf(m))) named++; });
    left.commit(); Object.assign(trial, { past: n, rows: left, older, named });
    return { ok: true, at, gone: n - past };
  }

  left.commit();
  mm._leftRows = left;
  mm.messages = stay;
  mm._headCut = at;
  for (const [name, v] of holders) mm[name] = v;
  mm.messageIndex.forEach((m, k, index) => { if (gone.has(k) || gone.has(idOf(m))) index.delete(k); });
  for (const [map, keys] of rowed) for (const k of keys) map.delete(k);
  mm.olderDues = older;
  mm.artifactSlab = slab;
  if (dues.size || beside.size) noteAside(mm.sessionId);
  session._residentStart = start;
  session._historyFloor = floor;
  let untold = null;   // the list is cut by now, whatever a listener does: its throw is the caller's to say, and no refusal
  try { mm._emit({ op: 'historyFloor', historyFloor: floor }); } catch (e) { untold = String((e && (e.code || e.name)) || 'error'); }
  return { ok: true, at, gone: n, ...(untold === null ? {} : { untold }) };
}

/** WHAT KEEPS A CARD IN THE LIST, wherever a floor would stand below it → `(card, its row) → the word | null`. One rule with two readers: the step, over the cards that would leave; and whoever looks for a place to cut
 *  (src/server/history-trim.js), who asks the file for none below the first such card */
function keeper(mm) {
  const owed = owedIds(mm), calls = new Set([...(mm.pendingToolCalls || new Map()).values()].map((v) => v && v.msgId));
  return (m, row = HOMES.rowOf(m)) => {
    const owes = owedOf(m);
    // AN ANSWER STILL BEING WRITTEN STAYS. The list holds its one open text by name (`_openText`), whatever was told behind it since (a notice, a group's message): the
    // next text, call or message, or the turn's end, closes it, and the pages that drew it are owed that (they draw its pictures only then); of a card that left they
    // would never hear it. The mark `streaming` by itself says nothing of the kind: a card that wears it and is not the open one is whole, and nothing comes for it
    const waits = owes === 'open' && m.status === 'streaming' && m !== mm._openText ? null : owes;
    if (owed.has(m.id) || calls.has(m.id) || waits) return 'still-open';
    if (row === HOMES.UNKNOWN) return 'homeless';   // a kind no row knows: whether something draws it a second time is not known
    if (m.saidAbove === true) return 'no-row';   // one of the part from above the list's begin (src/message-window.js): it has no place in the order of the rows (src/history-rows.js stage refuses it)
    // a card's own line is the proof that the file has its record, whatever was seen of its kind. The mark of a rewind is no word of its record's: its row wears it, and so does the page
    return row.home === 'file' && row.kind !== 'rewound' && fileLine(m) === null ? 'not-in-file' : null;
  };
}

// ── THE PAGES THAT COULD NOT READ ABOUT A FLOOR ──
// The word is the caps' `history-floor` (src/history-at.js), said by no page before unit 12. An attach or a create WITHOUT it marks the conversation, by the rule of
// src/server/old-page.js for its own word (why the mark outlives the socket, and why it is the conversation's and not a tab's: there), on a field of its
// own: { epoch, at (when this epoch's first one came) }. It ends when the epoch moves. No journal line: it is told with the let-go's figures.
const epochOf = (session) => Number(session && session._normEpoch) || 0;
// Since the release after 2.369.462 a page has to say `history-floor-rewind` as well: one of 2.369.461 that was not loaded anew would leave unmarked what a rewind took back above the floor.
// …and `history-list-name` since .467: a page of before names no list with its asks by position, and would draw another one's messages into its own once its program ended.
const says = (caps) => Array.isArray(caps) && caps.includes(HISTORY_FLOOR) && caps.includes(FLOOR_REWIND) && caps.includes(LIST_NAME);
/** is there a page here without the word (`but`: the one that is asking does not count)? A headless creator and a page that only looks on are none */
const heldBy = (session, but = null) => { const cl = session && session.clients; return !!cl && typeof cl.entries === 'function' && [...cl.entries()].some(([ws, c]) => ws !== but && !(ws && ws._headless === true) && !(c && c.viewerOnly === true) && !says(c && c.caps)); };
/** at the attach's answer and at the create (`ws`: a headless creator's sink is no page) → true when marked. Where another page without the word stayed over the epoch's end, the
 *  new mark goes on from the old one's moment */
function markWordless(session, caps, ws = null, now = Date.now()) {
  if (!session || typeof session !== 'object' || (ws && ws._headless === true) || says(caps)) return false;
  const was = session._floorWordless, epoch = epochOf(session);
  if (!was || was.epoch !== epoch) session._floorWordless = { epoch, at: was && heldBy(session, ws) ? was.at : now };
  return true;
}
/** Since when does a page without the word hold the conversation → a moment | null. The mark of this epoch, OR any page's entry without the word, one that
 *  still waits for its attach's answer among them: no cut may run between an attach's arrival and its answer. A page that stayed over an epoch's end is no new one:
 *  its mark's moment goes on (a page that comes while an older epoch's mark still stands is told by that one until its own answer marks it) */
function wordlessSince(session, now = Date.now()) {
  const mark = session && session._floorWordless;
  if (mark && mark.epoch === epochOf(session)) return mark.at;
  return heldBy(session) ? (mark ? mark.at : now) : null;
}

module.exports = { cutHead, keeper, firstOfRecord, tied, markWordless, wordlessSince, STAY_MIN, CUT_MAX, BESIDE, ELSEWHERE, LEAVES, ROWED };
