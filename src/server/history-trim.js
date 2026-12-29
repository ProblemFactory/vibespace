'use strict';
/**
 * history-trim.js — THE HUB LETS THE OLDEST CARDS OF A LONG CONVERSATION GO (E8 cut (ii), unit 14; 主开发 r17547, r17699, r17826; lane lg-vault-file) ⇒ kb-file-structure «A FLOOR».
 *
 * A conversation whose cards hold more than WINDOW.trimAt characters (src/history-census.js) is cut down to its newest WINDOW.keep. The step that cuts, and every verdict on where a list may
 * begin, is src/server/history-floor.js cutHead; this file is its ONE CALLER and says WHEN, HOW FAR and IN WHAT PORTIONS. Nobody meets it: a window keeps what it drew, and the older messages are read
 * from the conversation's file as one scrolls up to them.
 *
 * THE SWITCH: `history.trimWindow`, off, read live at each pass (HELD: no row is drawn). Off, nothing is let go, and the REHEARSAL runs (below).
 * WHEN: the memory census's minute (src/server/memory-enforce.js), one conversation behind another. A turn that runs is no bar: it is never cut into, and a conversation that works for days with no pause would
 *   else never be cut.
 * HOW FAR: down to the card that reaches `keep`, counted from the newest, and no further than the last turn's first card, STAY_MIN cards, what the search index was sent, and the oldest card that something still
 *   waits on (an open question, a helper that runs: `keeper`).
 * WHAT IT ASKS THE FILE: the lines still missing above that place (linesLeft), then the places where a list could begin, PLACES at most, in ONE walk (recordsAt).
 * IN PORTIONS, a turn of the loop each: how many cards leave at one step follows from the time the last one took, for a step is to stay under 25 ms (r18380) and none may hold the loop HOLD_MS (r17826). What the hub knows is read again before each: a list read
 *   anew, a page that cannot read about a floor, a rewind on its way, the switch, how far the search index was handed the cards. One step that is over the bound though no smaller one could be made ends the pass, and is counted.
 * TO NO END, NOT EACH MINUTE: a conversation whose file was read and whose list was cut nowhere is left alone for a minute, then two, four, up to REST_MAX of them; a cut ends that.
 * A REFUSAL is no fault and gets no journal line (one that waits for a helper comes each minute): it is counted by its word (`stats`). A conversation that was cut gets one line.
 * THE REHEARSAL (主开发 r18227), while the switch is off: once an hour the trim goes its whole way over each conversation past the mark, by the same functions and up to the step's first write (cutHead's `trial`), and lets
 *   nothing go. One conversation behind another, never while a load or a View History is out (one that comes meanwhile ends it: the same conversation is asked again a minute later); in one minute one file is read, for
 *   one asking of missing lines (linesLeft: PORTIONS_MAX walks at most) and one walk for the places; a list with more of them goes on a minute later. WHAT IT LEAVES BEHIND is what a turn's end leaves: the lines it asked
 *   for stand on their cards, or beside them, and the open pages are told them; a typed message may take its record's name; a list born here learns which file it is of; a card its file has no record of is counted as looked for
 *   once more. Of the list itself, its pile and its floor: nothing.
 *   IT SAYS WHAT A TRIM WOULD COME TO, and asks nobody for it: that the search index was handed a list's cards is taken as given, and of how many it was not so is said (`unsent`; a trim asks the index, and cuts later).
 *   A FILE THAT DOES NOT ANSWER (主开发 r18274): a rehearsal is over at its first look that was not read, no rehearsal looks at that file again till a read of it was answered (src/adapters/codex.js lookOnce), and the second
 *   such file in a row ends the hour's rehearsal: each parks a thread of the reader for as long as the storage is silent.
 * THE HOUR's LINE: one, in figures, naming no conversation: what the rehearsal found, what the trims did and what ended them, how many pages of older cards were asked for and how (`paged`, told by src/routes/sessions.js).
 * IT STOPS BY ITSELF, till the hub starts again (`quit`), cuts and rehearsals: a step that throws, one whose word a page did not hear, the third step within a day that holds the loop past HOLD_MS, a page above a cut
 *   that its file does not give. The rehearsal's own slow steps end the rehearsal alone, at the third conversation within a day that had one: nothing leaves a rehearsed list, so the same step would be slow each hour, and
 *   such a conversation is left alone for a day, and the line says of how many that is so. One line says which, and so does each hour's.
 */
const HW = require('../history-weight.js');
const { WINDOW } = require('../history-census.js');
const { opensTurn } = require('../channel-touch.js');
const FLOOR = require('./history-floor.js');
const LINES = require('./card-lines.js');
const SEARCH = require('./search-index.js');
const { loadBusy } = require('./history-release.js');
const { rewindOut } = require('./rewind-requests.js');
const { KEPT_CARD } = require('../normalizers.js');

/** no step holds the loop longer than HOLD_MS (主开发 r17826); each is made as large as AIM_MS are enough for, so that one that takes twice as long is still under 25 (r18380 a) */
const HOLD_MS = 50, AIM_MS = 12;
const SLICE_MS = 8;           // the reading over the cards between two steps: the loop's turn after so much of it
const PORTION = Object.freeze({ first: 500, least: 50 });
const PLACES = 64;            // the places asked for in one walk over the file (it looks for each of them in every stretch it reads)
const GAP_MIN = 50;           // two places stand so many cards apart, at least
const LINE_ROUNDS = 16;       // asks for missing lines in one pass over one conversation, 1 024 cards each: the rest a minute later
const WORTH = 1048576;        // characters: a cut that lets less go is not worth the walk over the file
const REST_MAX = 32;          // passes a conversation is left alone at most, after its file was read and nothing could go
const HOUR = 60;              // of the census's minutes: one line an hour
const BEGIN = 10;             // …and so many of them into the hour its rehearsal begins: what a start of the hub loads is loaded by then
const SILENT_MOST = 2;        // files in a row that did not answer a rehearsal's look: the hour's is over
const SLOW_MOST = 3, DAY_MS = 86400000;   // so many steps past HOLD_MS within a day are the last
const AGAIN_MS = 60000, FORGOT_MS = 3600000;   // a page above a cut that was not given for a cause that may pass is a fault of the cut's when it is asked for again so much later, and is not given again; after an hour it is a new one

let deps = null, window = WINDOW;
let inPass = null, stopped = false, first = PORTION.first, portion = first;
const CLOCK = () => performance.now(), JOURNAL = (line) => { try { console.log(line); } catch { } };
let clock = CLOCK, journal = JOURNAL;
/** the figures of an hour: `slow` = steps past HOLD_MS · `turn` = the longest stretch the reading held the loop, beside the steps · `short` = what a cut that let something go stopped at, above the part that is to stay, `stops` = what let nothing go: each by its word, a conversation in one of the two */
const fresh = () => ({ passes: 0, trims: 0, steps: 0, cards: 0, longest: 0, slow: 0, turn: 0, stops: {}, short: {} });
let st = fresh();
const none = () => ({ asked: 0, late: 0, busy: 0, moved: 0, deeper: 0, bare: 0, refused: 0 });
let minutes = 0, pages = none(), round = null, unreached = [];   // round: this hour's rehearsal, `left` = the conversations not asked yet; `unreached`: those of the hour before, the first ones of the next
let off = null, still = false, slows = { cut: [], tried: [] }, slowMost = SLOW_MOST;   // `off` = no step any more, by its word; `still` = no rehearsal any more
let dry = PORTION.first;      // the rehearsal's own portion, from one minute to the next: the trims' is not moved by it
let silent = 0;               // files in a row that did not answer a rehearsal's look, over the hours
/** sessions: when a rehearsed step of theirs was slow · when a page above their cut was not given, for a cause that may pass */
let slowAt = new WeakMap(), faults = new WeakMap();
/** what a list held when it was last weighed to its end, and what it had been fed by then: it is weighed again once twice what it was fed since could bring it over the mark (a card holds its record's words and names
 *  of its own; the cards no record made are not in that count, so this says WHEN TO WEIGH, never that a list is small) */
const weighed = new WeakMap(), PER_FED = 2;
/** the lists whose file was read to no end: how often in a row, and how many passes they are left alone still */
const resting = new WeakMap();

const yieldTurn = () => new Promise((r) => setImmediate(r));
/** THE LOOP's TURN: `from` = when the reading got it last, `longest` = its longest stretch so far. Every wait goes through `over`; a step's own time is said apart */
const turn = { from: 0, longest: 0 };
const begun = () => { turn.from = clock(); turn.longest = 0; }, held = () => { turn.longest = Math.max(turn.longest, clock() - turn.from); };
const over = async (p) => { held(); try { return await p; } finally { turn.from = clock(); } };
const add = (words, word) => { words[word] = (words[word] || 0) + 1; };

/** WHY IT STOPPED BY ITSELF. The first word stands */
const QUITS = Object.freeze({ threw: 'a step threw', untold: 'a page did not hear of a step', slow: `${SLOW_MOST} steps within a day held the loop past ${HOLD_MS} ms`, page: 'the file did not give an older page above a cut' });
const STILL = `the rehearsal stopped by itself: ${SLOW_MOST} conversations within a day had a step past ${HOLD_MS} ms`;
function quit(word, code = '') {
  if (off) return;
  off = word;
  journal(`[history-trim] it stops by itself, till the hub starts again: ${QUITS[word]}${code && ` (${code})`}`);
}
/** { activeSessions, serverSetting }: the hub's, once (src/ws-handler.js) */
function wire(d) { deps = d && typeof d === 'object' ? d : null; }
const isOn = () => { try { return !!deps && deps.serverSetting('history.trimWindow') === true; } catch { return false; } };
/** may a card leave a list for the hub's sake at all: the switch, and the trim did not stop by itself */
const mayCut = () => isOn() && !off && !stopped;
/** THE SHORT LOAD's OWN SWITCH (主开发 r19475), `history.openNewest`, on as shipped and read live at each load: asked by src/server/short-load.js, read here, where the hub hands its settings in. No trim goes with it */
const opensNewest = () => { try { return !!deps && !stopped && deps.serverSetting('history.openNewest') !== false; } catch { return false; } };

/** MAY THIS LIST BE CUT AT ALL, as the hub knows it now (the step has its own verdicts; these two it does not read, or reads after a walk over the file) */
function bar(session) {
  const mm = session && session._normalizer;
  if (!mm || !Array.isArray(mm.messages) || session._historyLoaded !== true || session._rebuildPromise || session._rebuildQueue) return 'no-list';
  if (session.host) return 'other-machine';
  if (mm.constructor.CARD_UUID !== true) return 'no-record-ids';
  if (rewindOut(session)) return 'rewind-out';
  return FLOOR.wordlessSince(session) === null ? null : 'page-without-the-word';
}

/** a walk over a list gives the loop its turn after SLICE_MS; `goes()` is asked then: false ends the walk */
const slices = (goes) => async () => { if (clock() - turn.from < SLICE_MS) return true; await over(yieldTurn()); return goes(); };

/** HOW MUCH THE CARDS HOLD, from the newest back → the card at which `keep` is reached, once more than `trimAt` is held; null: less, or the list was replaced meanwhile */
async function overKeep(mm, goes) {
  const was = weighed.get(mm) || { held: 0, fed: 0 }, fed = Number(mm.fedChars) || 0;
  if (was.held + PER_FED * (fed - was.fed) <= window.trimAt) return null;
  const list = mm.messages, slice = slices(goes);
  let held = 0, reached = null;
  for (let i = list.length - 1; i >= 0; i--) {
    held += HW.recordWeight(list[i]);
    if (!reached && held >= window.keep) reached = list[i];
    if (held > window.trimAt) return reached;
    if (!await slice()) return null;
  }
  weighed.set(mm, { held, fed });
  return null;
}

/** the first card of the last turn: no cut goes into it */
function lastTurn(list) {
  for (let i = list.length - 1; i > 0; i--) if (opensTurn(list[i], list[i - 1])) return i;
  return 0;
}

/** HOW FAR A FLOOR MAY STAND: the first card from the top that stays wherever it stands, before `end` → { end, why, card, worth } (`why`: its word, `card`: itself; `worth`: what stands above is worth a cut); null: the list was replaced */
async function upTo(mm, end, goes) {
  const list = mm.messages, keeps = FLOOR.keeper(mm), slice = slices(goes);
  let chars = 0, i = 0, why = null;
  for (; i < end; i++) {
    why = keeps(list[i]);
    if (why) break;
    if (chars < WORTH) chars += HW.recordWeight(list[i]);
    if (!await slice()) return null;
  }
  return { end: i, why, card: why ? list[i] : null, worth: chars >= Math.min(WORTH, window.trimAt - window.keep) };
}

/** WHERE A LIST COULD BEGIN, from the top to `end`: records' first cards that no record, message or batch ties to the card right above, a turn's own first where one is near → [{ id, pos }] by their positions, the lowest first */
function placesUpTo(mm, end) {
  const list = mm.messages, gap = Math.max(GAP_MIN, Math.ceil(end / PLACES)), out = [];
  for (let from = end; from > 0 && out.length < PLACES;) {
    let at = 0;
    for (let i = from; i > 0 && (!at || from - i < gap / 2); i--) {
      const opens = opensTurn(list[i], list[i - 1]);
      if ((at && !opens) || !Number.isInteger(list[i].srcLine) || !FLOOR.firstOfRecord(list[i]) || FLOOR.tied(list[i], list[i - 1])) continue;
      at = i;
      if (opens) break;
    }
    if (!at) break;
    out.push({ id: list[at].id, pos: mm.posOf(at) });
    from = at - gap;
  }
  return out.reverse();
}

const ABOVE = new Set(['still-open', 'homeless', 'not-in-file', 'no-row', 'unread-block']);   // the step names a card that stays: no floor stands below it
const HERE = new Set(['not-a-record-start', 'floor-no-line', 'other-line']);                  // the step refuses this one place
/** HOW MANY CARDS THE NEXT STEP TAKES: as many as AIM_MS are enough for, by what this one took over its own `cards`, and never more than twice what this one was allowed (`was`) */
const portionAfter = (cards, ms, was) => Math.max(PORTION.least, Math.min(FLOOR.CUT_MAX, was * 2, ms > 0 ? Math.floor(cards * AIM_MS / ms) : Infinity));

/** THE STEPS over `places` ([{ id, pos, line, byte, ino, dev }]), the topmost first → { steps, cards, longest, why } (`why`: the last refusal's word, null when the last place was reached). `trial`: a rehearsal's (cutHead) */
async function cutAt(session, places, goes, trial = null) {
  const mm = session._normalizer, done = { steps: 0, cards: 0, longest: 0, why: null };
  portion = Math.min(portion, first);   // another conversation's cards may cost more
  let left = places;
  while (left.length) {
    await over(yieldTurn());
    if (!goes()) { done.why = 'changed'; break; }
    // how far the index was handed the cards is asked at EACH step, in its own turn: a batch refused while the file was read is owed again, and of what would leave above that place nobody would send the words
    const sent = trial ? Infinity : SEARCH.sentTo(session); left = left.filter((p) => p.pos <= sent);
    if (!left.length) { done.why = 'unsent'; break; }
    const from = mm.posOf(trial ? trial.past : 0);
    let k = 0;
    while (k + 1 < left.length && left[k + 1].pos - from <= portion) k++;
    held();
    const { pos, ...at } = left[k], t0 = clock();
    let r;
    try { r = FLOOR.cutHead(session, at, trial); } catch (e) { r = { refused: 'threw' }; quit('threw', (e && (e.code || e.name)) || 'an error'); }   // a store's reader, a file's mark: nothing was written then
    const ms = clock() - t0;
    done.longest = Math.max(done.longest, ms);
    turn.from = clock();
    if (ms > HOLD_MS) tooLong(trial);
    if (r.untold) quit('untold', r.untold);
    const next = portionAfter(pos - from, ms, portion);
    if (r.ok || next < portion) portion = next;   // a refused one did not do all of a step's work: it makes none larger
    if (ms > HOLD_MS && k === 0) { if (r.ok) { done.steps++; done.cards += r.gone; } done.why = 'slow'; break; }   // the places stand no closer: the next step would take as long
    if (r.ok) {
      done.steps++; done.cards += r.gone; done.why = null;
      left = left.slice(k + 1);
      continue;
    }
    done.why = r.refused;
    if (ABOVE.has(r.refused) && r.card) { const n = mm.messages.findIndex((m) => m.id === r.card), stays = n < 0 ? pos : mm.posOf(n); left = left.filter((p) => p.pos <= stays && p.pos !== pos); }
    else if (HERE.has(r.refused)) left = left.filter((p) => p.pos !== pos);
    else break;
  }
  return done;
}

/** a step held the loop past the bound: counted, and the last one if it is so many within a day. Of a rehearsal the first of a conversation is its one */
function tooLong(trial) {
  (trial || st).slow++;
  if (trial && trial.slow > 1) return;
  const now = clock(), of = trial ? 'tried' : 'cut';
  slows[of] = [...slows[of].filter((at) => now - at < DAY_MS), now];
  if (slows[of].length < slowMost) return;
  if (!trial) quit('slow');
  else if (!still) { still = true; journal(`[history-trim] ${STILL}, till the hub starts again`); }
}

/** THE RELEASE's BUDGET WEIGHS A LIST BY WHAT IT WAS FED (`fedChars`), which never falls: how much of that neither its cards hold any more nor those that were kept beside it is said there, behind the last cut
 *  (src/history-weight.js fedOf takes it off). In a turn of its own: the last step had the one before */
async function lighter(mm) {
  const list = mm.messages, slice = slices(() => !stopped && mm.messages === list);
  await over(yieldTurn());
  const n = list.length, fed = Number(mm.fedChars) || 0;
  let holds = 0, beside = 0;
  for (let i = 0; i < n; i++) { holds += HW.recordWeight(list[i]); if (!await slice()) return; }
  for (const d of (mm.olderDues || new Map()).values()) if (d.c.type === KEPT_CARD) { beside += HW.recordWeight(d.c.card); if (!await slice()) return; }
  mm.leftChars = Math.max(0, fed - holds - beside);
  weighed.set(mm, { held: holds, fed });
}

/** ONE CONVERSATION → the word that ended it: null = cut as far as it goes; 'under' = it holds less than the mark. `trial` = this one is rehearsed (trialOf): nothing of it goes, and what would is put into the trial */
async function trim(session, sid = null, trial = null) {
  const why = bar(session);
  if (why && (!trial || why === 'no-list')) return why;   // a rehearsal weighs the others too: how many of the long ones such a word stops
  const mm = session._normalizer, rest = resting.get(mm);
  if (!trial && rest && rest.left > 0) { rest.left--; return 'resting'; }
  const goes = () => !stopped && !off && (trial ? !isOn() && !loadBusy() : isOn()) && session._normalizer === mm && bar(session) === why;
  const reached = await overKeep(mm, goes);
  if (!goes()) return 'changed';
  if (!reached) return 'under';
  if (trial) { trial.asked = true; if (why) return why; }
  // a rehearsal takes it that the index was handed every card, for it asks nobody to do that: a list nothing was said in since it was loaded was handed over nowhere yet, and a trim that finds it so asks, and cuts a minute later
  const sent = trial ? Infinity : SEARCH.sentTo(session);
  if (trial) trial.unsent = SEARCH.sentTo(session) < mm.posOf(mm.messages.indexOf(reached));
  const far = () => Math.min(mm.messages.indexOf(reached), lastTurn(mm.messages), mm.messages.length - FLOOR.STAY_MIN, mm.idxOf(sent));   // -1: it left the list meanwhile
  /** its file was read, and nothing went: the word, and the list is left alone for a while */
  const toNoEnd = (word) => { if (trial) return word; const n = (rest ? rest.n : 0) + 1; resting.set(mm, { n, left: Math.min(2 ** (n - 1), REST_MAX) }); return word; };
  let stop = await upTo(mm, far(), goes), read = false, busy = false, r = { more: true };
  const unread = () => (r.silent ? 'not-read' : LINES.UNREAD.includes(r.said) ? r.said : null), looked = (trial && trial.looked) || new WeakSet();   // `looked`: a card is looked for once in one pass, in however many rounds
  for (let n = 0; stop && stop.why === 'not-in-file' && !looked.has(stop.card) && LINES.mayLearn(stop.card) && r.more && !unread() && n < LINE_ROUNDS; n++) {   // the card in the way was looked for: more lines move nothing
    if (trial && n) return 'unfinished';   // one asking a minute
    r = await LINES.linesLeft(session, over, { looked, holds: !trial });
    if (r.said === 'busy') busy = true; else { read = true; if (trial) { trial.read = true; trial.file = fileOf(r); } }
    stop = goes() ? await upTo(mm, far(), goes) : null;
  }
  if (!stop) return 'changed';
  if (trial && unread()) return unread();   // …and is not asked for the places either
  if (!stop.worth) {
    if (stop.why) return busy ? 'busy' : read ? toNoEnd(unread() || stop.why) : stop.why;   // busy: a turn's end is asking for these very lines. A minute later it has them
    if (sent < mm.posOf(mm.messages.length)) SEARCH.noteLive(session);   // asked to send what it owes: a minute later it has
    return 'little';
  }
  const places = placesUpTo(mm, stop.end);
  if (!places.length) return toNoEnd('no-place');   // …and its file is not asked
  if (trial) trial.read = true;
  const found = await LINES.recordsAt(session, places.map((p) => p.id), over, { holds: !trial });
  if (trial) trial.file = fileOf(found, trial.file);
  if (!goes()) return 'changed';
  if (found.said) return toNoEnd(found.said);
  const known = places.map((p, i) => ({ ...p, ...found[i] })).filter((p) => p.said === undefined);
  if (!known.length) return toNoEnd('no-place');
  const done = await cutAt(session, known, goes, trial);
  if (trial) return tried(mm, trial, done, stop.why, goes);
  st.longest = Math.max(st.longest, done.longest);
  if (!done.steps) return done.why === 'changed' || done.why === 'unsent' ? done.why : toNoEnd(done.why);
  resting.delete(mm);
  st.trims++; st.steps += done.steps; st.cards += done.cards;
  if (!done.why && stop.why) add(st.short, stop.why);   // …its last refusal's word: pass
  for (const id of new Set([session.claudeSessionId, session.backendSessionId])) if (id) require('../session-store.js').trimFacts(String(id)).catch(() => { });   // the kept reading of what left goes with it
  SEARCH.noteLive(session);   // …and the search index's names of it, at its next flush
  journal(`[history-trim] ${sid || 'a conversation'}: its oldest ${done.cards} messages are read from its file from now on (${done.steps} steps, the longest ${Math.round(done.longest)} ms; ${mm.messages.length} stay)`);
  await lighter(mm);
  return done.why;
}

// ── THE REHEARSAL ──
/** one conversation's: `past`, `rows`, `older` are the step's (src/server/history-floor.js cutHead); `asked` = it holds more than the mark, `read` = it had its minute, `file` = what its file did, `unsent` = the search index was not handed the cards that
 *  would go, `looked` = the cards looked for in its file in this rehearsal, which may take several minutes */
const fileOf = (r, was = null) => (r.silent ? 'silent' : r.read ? 'answered' : was);   // of an answer of src/server/card-lines.js; null: nobody looked into it
const trialOf = (looked = null) => ({ past: 0, rows: null, older: null, looked, asked: false, read: false, file: null, unsent: false, steps: 0, cards: 0, longest: 0, slow: 0, chars: 0, beside: 0, besideChars: 0, short: null });
/** …what would have gone, weighed, and what of it would stand beside the list → the word that ended it, as trim's */
async function tried(mm, trial, done, short, goes) {
  const list = mm.messages, slice = slices(goes), had = mm.olderDues;
  Object.assign(trial, { steps: done.steps, cards: done.cards, longest: done.longest, short: done.steps ? short : null });
  await over(yieldTurn());
  for (let i = 0; i < trial.past; i++) { trial.chars += HW.recordWeight(list[i]); if (!await slice()) return 'changed'; }
  for (const d of (trial.older || new Map()).values()) if (d.c.type === KEPT_CARD && !(had && had.has(d.id))) { trial.beside++; trial.besideChars += HW.recordWeight(d.c.card); if (!await slice()) return 'changed'; }
  return done.why;
}
const roundOf = () => ({ ...fresh(), left: [...new Set([...unreached.filter((sid) => deps.activeSessions.has(sid)), ...deps.activeSessions.keys()])], asked: 0, could: 0, unsent: 0, rested: 0, chars: 0, beside: 0, besideChars: 0, putOff: 0, ended: false, looked: new Map() });
/** ONE MINUTE OF THE HOUR's REHEARSAL: the conversations one behind another, up to the first whose file was read. Somebody's load ends it, and so does a list with more cards to look for: the one it was at is asked anew a
 *  minute later. One that changed meanwhile, or whose turn's end asks for the very lines, is asked again behind the others */
async function rehearse() {
  const r = round, was = portion;
  portion = dry;
  try {
    while (r.left.length) {
      await yieldTurn();
      if (stopped || off || still || isOn()) return;
      if (loadBusy()) { r.putOff++; return; }
      const sid = r.left[0], session = deps.activeSessions.get(sid);
      if (session && slowAt.has(session) && clock() - slowAt.get(session) < DAY_MS) { r.left.shift(); r.rested++; continue; }
      if (!r.looked.has(sid)) r.looked.set(sid, new WeakSet());
      const trial = trialOf(r.looked.get(sid));
      begun();
      const why = session ? await trim(session, sid, trial).catch(() => 'threw') : 'under';
      held();
      r.turn = Math.max(r.turn, turn.longest); r.longest = Math.max(r.longest, trial.longest); r.slow += trial.slow;
      if (trial.slow) slowAt.set(session, clock());   // before any return: asked three times, it is one
      silent = trial.file === 'silent' ? silent + 1 : trial.file ? 0 : silent;   // one whose file nobody read (it is held, or has no place to look) says nothing of the storage
      r.ended = trial.file === 'silent' && silent >= SILENT_MOST;
      if (why === 'changed' && loadBusy()) { r.putOff++; return; }
      if (why === 'unfinished') return;
      r.left.shift();
      if (why === 'changed' || why === 'busy') { r.left.push(sid); return; }
      if (trial.asked) { r.asked++; if (trial.unsent) r.unsent++; }
      if (trial.steps) { r.could++; for (const k of ['steps', 'cards', 'chars', 'beside', 'besideChars']) r[k] += trial[k]; if (why || trial.short) add(r.short, why || trial.short); }
      else if (why && (trial.asked || why === 'threw')) add(r.stops, why);
      if (trial.read) return;
    }
  } finally { dry = portion; portion = was; }
}

/** ONE PASS over the live conversations, one behind another: one that throws (a store's reader, a listener) is counted, and the next one has its turn. It ends where somebody waits for a conversation to be read (the same worker reads both) */
async function pass() {
  st.passes++;
  for (const [sid, session] of [...deps.activeSessions]) {
    await yieldTurn();
    if (stopped || off || !isOn() || loadBusy()) break;
    begun();
    const cuts = st.trims, why = await trim(session, sid).catch(() => 'threw');
    held(); st.turn = Math.max(st.turn, turn.longest);
    if (why && why !== 'under') add(st.trims === cuts ? st.stops : st.short, why);
  }
}

/** A PAGE OF OLDER CARDS WAS ASKED FOR (src/routes/sessions.js, at its answer: the next one up, one read downward, a jump's), of this live conversation or of none. `how`: null = its file gave it · 'late' = by the short road,
 *  for the file was not read in time · 'busy' = the reader starts again or has no turn free, or the file changed twice while it was read, asked anew by the page · 'moved' = the line it named is another file's, asked anew by a card · 'deeper' = given, from below the topmost cards it
 *  named: this file has not those · 'bare' = given, but for the cards kept beside the list · 'refused' = the file could not be read (its storage did not answer, its machine did not) · 'none' = the hub knows of no file, or of nothing above the list · 'lost' = the file has
 *  none of the cards the page named, whatever let them go. Of two that are true of one page the first is said. ABOVE A CUT the last is a fault of the cut's; the two before it may pass (a storage that did not answer; a fork whose file is not written yet), and are one when the same
 *  conversation meets them again AGAIN_MS later with no page given in between */
function paged(session, how = null) {
  const cut = !!(session && session._historyFloor);
  if (how === 'none' && !cut) return;
  pages.asked++;
  if (how) pages[how === 'none' || how === 'lost' ? 'refused' : how]++;
  if (!cut || how === 'busy' || how === 'moved') return;
  if (how === 'lost') return quit('page');
  if (how !== 'refused' && how !== 'none') { faults.delete(session); return; }
  const now = clock(), since = faults.has(session) ? now - faults.get(session) : FORGOT_MS;
  if (since >= FORGOT_MS) faults.set(session, now); else if (since >= AGAIN_MS) quit('page');
}
const PAGES = Object.freeze({ late: 'by the short road (their file was not read in time)', busy: 'while the reader was starting or busy', moved: 'by a line of another file', deeper: 'whose topmost cards the file has not', bare: 'without the cards kept beside the list', refused: 'refused' });
const millions = (n) => `${Math.round(n / 104857.6) / 10} M`, ms1 = (n) => Math.round(n * 10) / 10;
/** a word of `stops` or `short` as the line says it, for one who does not know the code; one that is not here is a refusal of the step's own (src/server/history-floor.js), said as it is */
const WHY = Object.freeze({ 'other-machine': "another machine's conversation", 'no-record-ids': 'an agent whose records have no ids', 'rewind-out': 'a rewind on its way', 'page-without-the-word': 'open in a page of an older version', 'no-list': 'its messages are not loaded', 'no-stamp': 'where it begins in its file is not known', 'no-file': 'its file is not known',
  'still-open': 'a message something still waits on', homeless: 'a message of an unknown kind', 'not-in-file': 'a message its file has no record of', 'no-row': 'a message from above the loaded part', 'unread-block': 'a message not read yet', 'other-line': 'a message that stands elsewhere in its file', 'not-a-record-start': 'a place where its file begins no message', 'not-read': 'its file could not be read', 'look-held': 'its file did not answer before, and is not asked again until a read of it was answered', 'file-moved': 'its file was replaced',
  'no-place': 'no place to begin the list at', little: 'too little would go', busy: 'the end of a turn asks for the same lines', slow: 'a step was slow and none smaller could be made', unsent: 'the search index has not its messages yet', resting: 'tried in vain a while ago', changed: 'it changed meanwhile', threw: 'an error' });
const said = (words) => Object.entries(words).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${WHY[w] || w} (${n})`).join(', ') || 'nothing';
/** THE HOUR's LINE (M = 2^20 characters), or null: nothing to say. No conversation is named in it */
function hourLine(loads = { n: 0, cards: 0, none: 0 }) {   // `loads`: said in every hour's line, 0 too, for an hour of a version before it is of another kind (主开发 r18268)
  const out = [], r = round, steps = (t) => `${t.steps} steps, the longest ${ms1(t.longest)} ms, ${t.slow} past ${HOLD_MS} ms; the reading beside them held the hub ${ms1(t.turn)} ms at most`;
  if (r && (r.asked || r.rested || r.putOff || r.ended || Object.keys(r.stops).length)) out.push(`rehearsed, nothing was let go: ${r.asked} conversations hold more than ${millions(window.trimAt)} characters, ${r.could} could be cut: ${r.cards} messages, ${millions(r.chars)}, in ${steps(r)}; ${r.beside} of them (${millions(r.besideChars)}) would stay in memory all the same;${r.unsent ? ` of ${r.unsent} the search index has first to be handed the messages;` : ''} cut less far for: ${said(r.short)}; not cut for: ${said(r.stops)};${r.rested ? ` ${r.rested} left alone for a day behind a slow step;` : ''}${r.ended ? ` it ended early, for ${SILENT_MOST} files in a row did not answer (counted over the hours);` : ''} ${r.left.length} not reached, put off ${r.putOff} times for a load`);
  if (st.trims || Object.keys(st.stops).length) out.push(`${st.trims} trims let ${st.cards} messages go in ${steps(st)}; cut less far for: ${said(st.short)}; not cut for, one a conversation and a minute: ${said(st.stops)}`);
  if (pages.asked) out.push(`pages of older cards: ${pages.asked} asked${Object.entries(PAGES).filter(([k]) => pages[k]).map(([k, w]) => `, ${pages[k]} ${w}`).join('')}`);
  if (out.length || off || still || loads.n || loads.none) out.push(`lines known from the load itself: ${loads.cards} messages of ${loads.n} loaded conversations${loads.none ? `, none of ${loads.none} more, whose file had changed` : ''}`);
  if (off) out.push(`it stopped by itself: ${QUITS[off]}`); else if (still) out.push(STILL);
  return out.length ? `[history-trim] the last hour: ${out.join('; ')}` : null;
}
function hourOver() { const line = hourLine(LINES.loadsSaid()); if (line) journal(line); minutes = 0; pages = none(); unreached = round ? round.left : []; round = null; st = fresh(); }
/** the memory census's minute asks this and never waits for it: one pass at a time, or with the switch off a minute of the rehearsal → what runs | null */
function tick() {
  if (stopped || !deps) return inPass;
  minutes++;
  if (inPass) return inPass;
  if (minutes >= HOUR) hourOver();
  const on = isOn();
  if (!on && !off && !still && !round && minutes >= BEGIN) round = roundOf();
  const go = off ? null : on ? pass : !still && round && !round.ended && round.left.length ? rehearse : null;
  if (!go) return null;
  inPass = go().catch((e) => { journal(`[history-trim] a pass failed: ${(e && e.code) || 'an error'}`); }).finally(() => { inPass = null; });
  return inPass;
}
/** the hub's stop: no step begins from now on */
function stop() { stopped = true; }

const stats = () => ({ ...st, stops: { ...st.stops }, portion, off, still, pages: { ...pages }, round });
/** the suites' own: other marks than the hub's, another clock, a journal they read, a first portion, how many steps past the bound are the last; what is not named is the hub's own again, and the figures begin anew */
function seams({ window: w, clock: c, journal: j, portion: p, slowMost: s } = {}) {
  window = w || WINDOW; clock = c || CLOCK; journal = j || JOURNAL; first = portion = p || PORTION.first; slowMost = s || SLOW_MOST;
  st = fresh(); stopped = false; off = null; still = false; slows = { cut: [], tried: [] }; minutes = 0; pages = none(); round = null; unreached = []; dry = p || PORTION.first; silent = 0; slowAt = new WeakMap(); faults = new WeakMap();
}

module.exports = { wire, isOn, mayCut, opensNewest, lastTurn, tick, trim, trialOf, stop, paged, stats, seams, HOLD_MS, PORTION, PLACES, WORTH, REST_MAX, HOUR, BEGIN, AGAIN_MS };
