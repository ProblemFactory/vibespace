'use strict';
/**
 * history-trim.js — THE HUB LETS THE OLDEST CARDS OF A LONG CONVERSATION GO (E8 cut (ii), unit 14; 主开发 r17547, r17699, r17826; lane lg-vault-file) ⇒ kb-file-structure «A FLOOR».
 *
 * A conversation whose cards hold more than WINDOW.trimAt characters (src/history-census.js) is cut down to its newest WINDOW.keep. The step that cuts, and every verdict on where a list may
 * begin, is src/server/history-floor.js cutHead; this file is its ONE CALLER and says WHEN, HOW FAR and IN WHAT PORTIONS. Nobody meets it: a window keeps what it drew, and the older messages are read
 * from the conversation's file as one scrolls up to them.
 *
 * THE SWITCH: `history.trimWindow`, off, read live at each pass (HELD: no row is drawn). Off, nothing of this file runs.
 * WHEN: the memory census's minute (src/server/memory-enforce.js), one conversation behind another. A turn that runs is no bar: it is never cut into, and a conversation that works for days with no pause would
 *   else never be cut.
 * HOW FAR: down to the card that reaches `keep`, counted from the newest, and no further than the last turn's first card, STAY_MIN cards, what the search index was sent, and the oldest card that something still
 *   waits on (an open question, a helper that runs: `keeper`).
 * WHAT IT ASKS THE FILE: the lines still missing above that place (linesLeft), then the places where a list could begin, PLACES at most, in ONE walk (recordsAt).
 * IN PORTIONS, a turn of the loop each: how many cards leave at one step follows what the last one took, for no step may hold the loop HOLD_MS (r17826). What the hub knows is read again before each: a list read
 *   anew, a page that cannot read about a floor, a rewind on its way, the switch, how far the search index was handed the cards. One step that is over the bound though no smaller one could be made ends the pass, and is counted.
 * TO NO END, NOT EACH MINUTE: a conversation whose file was read and whose list was cut nowhere is left alone for a minute, then two, four, up to REST_MAX of them; a cut ends that.
 * A REFUSAL is no fault and gets no journal line (one that waits for a helper comes each minute): it is counted by its word (`stats`). A conversation that was cut gets one line.
 */
const HW = require('../history-weight.js');
const { WINDOW } = require('../history-census.js');
const { opensTurn } = require('../channel-touch.js');
const FLOOR = require('./history-floor.js');
const LINES = require('./card-lines.js');
const SEARCH = require('./search-index.js');
const { loadBusy } = require('./history-release.js');
const { rewindOut } = require('./rewind-requests.js');

/** no step holds the loop longer (主开发 r17826): the portion is halved well before that, and grows while a step takes little of it */
const HOLD_MS = 50, SLOW_MS = HOLD_MS * 0.7, QUICK_MS = HOLD_MS * 0.3;
const SLICE_MS = 8;           // the reading over the cards between two steps: the loop's turn after so much of it
const PORTION = Object.freeze({ first: 500, least: 50 });
const PLACES = 64;            // the places asked for in one walk over the file (it looks for each of them in every stretch it reads)
const GAP_MIN = 50;           // two places stand so many cards apart, at least
const LINE_ROUNDS = 16;       // asks for missing lines in one pass over one conversation, 1 024 cards each: the rest a minute later
const WORTH = 1048576;        // characters: a cut that lets less go is not worth the walk over the file
const REST_MAX = 32;          // passes a conversation is left alone at most, after its file was read and nothing could go

let deps = null, window = WINDOW;
let inPass = null, stopped = false, portion = PORTION.first;
const CLOCK = () => performance.now(), JOURNAL = (line) => { try { console.log(line); } catch { } };
let clock = CLOCK, journal = JOURNAL;
const fresh = () => ({ passes: 0, trims: 0, steps: 0, cards: 0, longest: 0, slow: 0, stops: {} });
let st = fresh();
/** what a list held when it was last weighed to its end, and what it had been fed by then: it is weighed again once twice what it was fed since could bring it over the mark (a card holds its record's words and names
 *  of its own; the cards no record made are not in that count, so this says WHEN TO WEIGH, never that a list is small) */
const weighed = new WeakMap(), PER_FED = 2;
/** the lists whose file was read to no end: how often in a row, and how many passes they are left alone still */
const resting = new WeakMap();

const yieldTurn = () => new Promise((r) => setImmediate(r));
/** { activeSessions, serverSetting }: the hub's, once (src/ws-handler.js) */
function wire(d) { deps = d && typeof d === 'object' ? d : null; }
const isOn = () => { try { return !!deps && deps.serverSetting('history.trimWindow') === true; } catch { return false; } };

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
function slices(goes) {
  let from = clock();
  return async () => { if (clock() - from < SLICE_MS) return true; await yieldTurn(); from = clock(); return goes(); };
}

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

/** THE STEPS over `places` ([{ id, pos, line, byte, ino, dev }]), the topmost first → { steps, cards, longest, why } (`why`: the last refusal's word, null when the last place was reached) */
async function cutAt(session, places, goes) {
  const mm = session._normalizer, done = { steps: 0, cards: 0, longest: 0, why: null };
  let left = places;
  while (left.length) {
    await yieldTurn();
    if (!goes()) { done.why = 'changed'; break; }
    // how far the index was handed the cards is asked at EACH step, in its own turn: a batch refused while the file was read is owed again, and of what would leave above that place nobody would send the words
    const sent = SEARCH.sentTo(session); left = left.filter((p) => p.pos <= sent);
    if (!left.length) { done.why = 'unsent'; break; }
    let k = 0;
    while (k + 1 < left.length && left[k + 1].pos - mm.posOf(0) <= portion) k++;
    const { pos, ...at } = left[k], t0 = clock();
    let r;
    try { r = FLOOR.cutHead(session, at); } catch { r = { refused: 'threw' }; }   // a store's reader, a file's mark: nothing was written then
    const ms = clock() - t0;
    done.longest = Math.max(done.longest, ms);
    if (ms > SLOW_MS) portion = Math.max(PORTION.least, Math.floor(portion / 2));
    if (ms > HOLD_MS && k === 0) { st.slow++; if (r.ok) { done.steps++; done.cards += r.gone; } done.why = 'slow'; break; }   // the places stand no closer: the next step would take as long
    if (r.ok) {
      done.steps++; done.cards += r.gone; done.why = null;
      if (ms < QUICK_MS) portion = Math.min(FLOOR.CUT_MAX, portion * 2);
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

/** ONE CONVERSATION → the word that ended it: null = cut as far as it goes; 'under' = it holds less than the mark */
async function trim(session, sid = null) {
  let why = bar(session);
  if (why) return why;
  const mm = session._normalizer, rest = resting.get(mm);
  if (rest && rest.left > 0) { rest.left--; return 'resting'; }
  const goes = () => !stopped && isOn() && session._normalizer === mm && bar(session) === null;
  const reached = await overKeep(mm, goes);
  if (!goes()) return 'changed';
  if (!reached) return 'under';
  const sent = SEARCH.sentTo(session);
  const far = () => Math.min(mm.messages.indexOf(reached), lastTurn(mm.messages), mm.messages.length - FLOOR.STAY_MIN, mm.idxOf(sent));   // -1: it left the list meanwhile
  /** its file was read, and nothing went: the word, and the list is left alone for a while */
  const toNoEnd = (word) => { const n = (rest ? rest.n : 0) + 1; resting.set(mm, { n, left: Math.min(2 ** (n - 1), REST_MAX) }); return word; };
  let stop = await upTo(mm, far(), goes), read = false;
  for (let n = 0, r = { more: true }; stop && stop.why === 'not-in-file' && LINES.mayLearn(stop.card) && r.more && r.said !== 'not-read' && r.said !== 'file-moved' && n < LINE_ROUNDS; n++) {
    r = await LINES.linesLeft(session); read = true;
    stop = goes() ? await upTo(mm, far(), goes) : null;
  }
  if (!stop) return 'changed';
  if (!stop.worth) {
    if (stop.why) return read ? toNoEnd(stop.why) : stop.why;
    if (sent < mm.posOf(mm.messages.length)) SEARCH.noteLive(session);   // asked to send what it owes: a minute later it has
    return 'little';
  }
  const places = placesUpTo(mm, stop.end), found = await LINES.recordsAt(session, places.map((p) => p.id));
  if (!goes()) return 'changed';
  if (found.said) return toNoEnd(found.said);
  const known = places.map((p, i) => ({ ...p, ...found[i] })).filter((p) => p.said === undefined);
  if (!known.length) return toNoEnd('no-place');
  const done = await cutAt(session, known, goes);
  st.longest = Math.max(st.longest, done.longest);
  if (!done.steps) return done.why === 'changed' || done.why === 'unsent' ? done.why : toNoEnd(done.why);
  resting.delete(mm);
  st.trims++; st.steps += done.steps; st.cards += done.cards;
  for (const id of new Set([session.claudeSessionId, session.backendSessionId])) if (id) require('../session-store.js').trimFacts(String(id)).catch(() => { });   // the kept reading of what left goes with it
  SEARCH.noteLive(session);   // …and the search index's names of it, at its next flush
  journal(`[history-trim] ${sid || 'a conversation'}: its oldest ${done.cards} messages are read from its file from now on (${done.steps} steps, the longest ${Math.round(done.longest)} ms; ${mm.messages.length} stay)`);
  return done.why;
}

/** ONE PASS over the live conversations, one behind another: one that throws (a store's reader, a listener) is counted, and the next one has its turn. It ends where somebody waits for a conversation to be read (the same worker reads both) */
async function pass() {
  st.passes++;
  for (const [sid, session] of [...deps.activeSessions]) {
    await yieldTurn();
    if (stopped || !isOn() || loadBusy()) break;
    const why = await trim(session, sid).catch(() => 'threw');
    if (why && why !== 'under') st.stops[why] = (st.stops[why] || 0) + 1;
  }
}
/** the memory census's minute asks this and never waits for it: one pass at a time → the pass that runs | null */
function tick() {
  if (inPass || stopped || !isOn()) return inPass;
  inPass = pass().catch((e) => { journal(`[history-trim] a pass failed: ${(e && e.code) || 'an error'}`); }).finally(() => { inPass = null; });
  return inPass;
}
/** the hub's stop: no step begins from now on */
function stop() { stopped = true; }

const stats = () => ({ ...st, stops: { ...st.stops }, portion });
/** the suites' own: other marks than the hub's, another clock, a journal they read, a first portion; what is not named is the hub's own again, and the figures begin anew */
function seams({ window: w, clock: c, journal: j, portion: p } = {}) { window = w || WINDOW; clock = c || CLOCK; journal = j || JOURNAL; st = fresh(); portion = p || PORTION.first; stopped = false; }

module.exports = { wire, isOn, tick, trim, stop, stats, seams, HOLD_MS, PORTION, PLACES, WORTH, REST_MAX };
