'use strict';
/**
 * PURE — HOW FAR THE HUB HAS HEARD A CONVERSATION, so that it hears what was said while nobody listened, and nothing twice. A wrapper writes each line it says into its file first (src/said-journal.js); what it says while no hub is connected, or while the line to it is down, is there and was
 * told to nobody. The hub keeps the digests of the last lines it heard (never a word of them): the newest of them that the file still holds is the place to go on from.
 *   createEar(said)   fed with each piece of a stream, as its reader is → `mark()`: { lines: the digests, the oldest first, end: that of the last turn's end } · `said(line)` at each whole line that can be looked for
 *   placeIn(raw, lines)   where in the file's bytes the first line begins that was not heard | null: none of them is there any more. Found by a line that carries a number of its own, or a time: one that carries none may be said twice letter by letter
 *   goesOn(raw, mark)   the same, where more was said than the file keeps: none of those lines is there, so all that is there came behind them. null where that is not sure: its last ended turn is one that was heard
 *   weighty(line)   a line that something follows from: a turn's begin and end, a question and its end, what became of a message. Behind one of those the place is written at once, behind any other in a while
 *   standing(text)  [before, its last turn, behind]: the last turn of it that has ended and that no other came behind. How that one ended is how the conversation stands NOW, however long ago it was; of every older one a late end says nothing any more
 *   slices(text, most)   its lines, in pieces that one turn of the loop takes
 *   known(session)   WHAT THE HUB KNEW OF IT AT THAT PLACE and no file says again: when its turn began and who began it, that it compacts, that a person stopped it, when a person used it. Kept with the place, in one write, so what is heard from there on finds the conversation as it stood
 *   giveBack(session, known, { turn })   …and there it stands again. `turn` false: the place itself is not there any more, so of the turn nothing is said
 */
const crypto = require('crypto');
const { boundSaid } = require('./stopped-by.js'), { failedForGood } = require('./turn-state.js');   // PURE: an error that the program tries again is no end

const KEPT = 8, SLICE = 64 * 1024;
const digest = (line) => `${Buffer.byteLength(line)}.${crypto.createHash('md5').update(line).digest('base64').slice(0, 14)}`;
// A LINE THAT CARRIES NO NUMBER AND NO TIME (a wrapper's own: an empty queue, a rest that it says itself) may be said again letter by letter, so it is no place by itself: its digest says so, and it counts only behind one that is (placeIn)
const BARE = '-', NUMBERS = ['"uuid":"', '"timestamp":"', '"ts":"', '"request_id":"'], numbered = (line) => NUMBERS.some((w) => line.includes(w));
// lines that stand in no file: a transport's own records, and the letters of a text that is being written. Their type stands first, or none
const inNoFile = (line) => line[0] !== '{' || /^\{"type":"_/.test(line);
const CONNECT = /^(?:\x1b\[H|\x1b\[[0-3]?J)+/;
const WEIGHTY = /"(?:type|subtype|kind)":"(?:result|control_request|control_cancel_request|session_state_changed|compact_boundary|task_started|task_complete|task_failed|turn_aborted|server_request|server_request_resolved|prompt_start|prompt_end|permission|permission_resolved|form|peer_message_result|peer_result|queue_op_result|queue_dropped|prompt_cut|webui_hold|input_handover)"/;
const BEGINS = /"(?:type|kind)":"(?:task_started|prompt_start)"|^\{"type":"system","subtype":"init"/, ENDS = /^\{"type":"result"|"(?:type|kind)":"(?:task_complete|task_failed|turn_aborted|prompt_end)"/;
const HEAD = 400;   // these words stand in front: what comes behind them is somebody's text
const ends = (line) => { const h = headOf(line); if (!ENDS.test(h)) return false; if (!h.includes('"task_failed"')) return true; try { return failedForGood(JSON.parse(line).payload); } catch { return true; } };
const headOf = (line) => (line.length > HEAD ? line.slice(0, HEAD) : line), weighty = (line) => WEIGHTY.test(headOf(line));

function createEar(said = () => { }) {
  let tail = '', last = [], end = null;
  return {
    take(piece) {
      const s = tail + String(piece); let at = 0;
      for (let nl = s.indexOf('\n'); nl >= 0; at = nl + 1, nl = s.indexOf('\n', at)) {
        const line = s.slice(at, s[nl - 1] === '\r' ? nl - 1 : nl).replace(CONNECT, ''); if (!line || inNoFile(line)) continue;
        const d = digest(line); last.push(numbered(line) ? d : d + BARE); if (last.length > KEPT) last = last.slice(-KEPT); if (ends(line)) end = d; said(line);
      }
      tail = s.slice(at); if (tail.length > 16 * 1024 * 1024) tail = '';   // (no line of a wrapper is that long)
    },
    mark: () => ({ lines: last.slice(), end }),
    begin(mark) { last = ((mark && mark.lines) || []).slice(-KEPT); end = (mark && mark.end) || null; },
  };
}

function placeIn(raw, lines) {
  const kept = lines || [], sure = kept.filter((d) => !d.endsWith(BARE)), want = new Set(sure.length ? sure : kept.map((d) => d.slice(0, -BARE.length))); if (!want.size || !raw || !raw.length) return null;
  const of = (at, end) => { const line = raw.subarray(at, end); return `${line.length}.${crypto.createHash('md5').update(line).digest('base64').slice(0, 14)}`; };
  for (let end = raw.lastIndexOf(10); end >= 0;) {
    const at = end > 0 ? raw.lastIndexOf(10, end - 1) + 1 : 0, d = end > at ? of(at, end) : '';
    if (want.has(d)) return sure.length ? behind(end + 1, kept.slice(kept.lastIndexOf(d) + 1)) : end + 1;
    if (at === 0) break; end = at - 1;
  }
  return null;
  // …and those that were heard behind it and carry no number, as far as the file has them there, in that order
  function behind(place, rest) { for (const d of rest) { let at = place, nl = raw.indexOf(10, at); while (nl >= 0 && inNoFile(raw.toString('latin1', at, Math.min(nl, at + 12)))) { at = nl + 1; nl = raw.indexOf(10, at); } if (nl < 0 || of(at, nl) + BARE !== d) break; place = nl + 1; } return place; }
}

function goesOn(raw, mark) {
  const lines = (mark && mark.lines) || [], at = placeIn(raw, lines); if (at !== null || !lines.length || !raw || !raw.length) return at;
  const turn = standing(raw.toString('utf8'))[1].trimEnd(); return turn && mark.end === digest(turn.slice(turn.lastIndexOf('\n') + 1)) ? null : 0;
}

function standing(text) {
  const s = String(text || ''); let begin = 0, from = -1, to = -1;
  for (let at = 0, nl = s.indexOf('\n'); nl >= 0; at = nl + 1, nl = s.indexOf('\n', at)) {
    const head = s.slice(at, Math.min(nl, at + HEAD)); if (BEGINS.test(head)) { begin = at; from = to = -1; } else if (ends(s.slice(at, nl))) { from = begin; to = nl + 1; begin = nl + 1; }
  }
  return to < 0 ? [s, '', ''] : [s.slice(0, from), s.slice(from, to), s.slice(to)];
}

function slices(text, most = SLICE) {
  const s = String(text || ''), out = [];
  for (let at = 0; at < s.length;) { let end = s.length; if (end - at > most) { const nl = s.lastIndexOf('\n', at + most); end = nl >= at ? nl + 1 : (s.indexOf('\n', at + most) + 1) || s.length; } out.push(s.slice(at, end)); at = end; }
  return out;
}

const OF_TURN = Object.freeze(['_turnOpenedAt', '_turnOpenSaidAt', '_turnOpenLate', '_turnBy', '_turnByBackground', '_turnPersonStop', '_turnLive', '_streamingKind', '_fallbackStopFired',
  '_turnWallSigs', '_turnWorkAfterSig', '_turnLedgerHeld', '_turnLaneDefer', '_turnBannerLane', '_turnWallRefuted', '_turnWallRefile', '_turnLastError', '_boundWall', '_turnStartedAt', '_lastRequestOutAt']);   // (…and the limit or the error that it met, whose limit it was found not to be, and when its last request went out: its end, or the answer, may be heard by the next hub)
const OF_CHAT = Object.freeze(['_userInputAt', '_machineInputAt', '_draftEditAt', '_bookkeptAt', '_lastGoalStatusUuid', '_promptStopReason', '_planAllowed', '_planWho', '_modeAccepted', '_typedModel', '_lastSendLocal', '_servedModel', '_servedModelAt', '_markUnheard']);
const WHEN_LAST = Object.freeze(['_userInputAt', '_machineInputAt', '_draftEditAt']);   // the last hour of something: one that came between the start and this is later than what was kept
function known(session) {
  const take = (names) => { const o = {}; for (const k of names) { const v = session[k]; if (v !== undefined && v !== null) o[k] = v; } return o; }, turn = take(OF_TURN), by = turn._turnBy;
  if (by) { const { step, ...rest } = by; turn._turnBy = rest; }   // (`step`: of the clock of this hub's own life)
  if (turn._turnLastError) turn._turnLastError = { error: turn._turnLastError.error, said: boundSaid(turn._turnLastError.said) };   // (the program's own line of it, as a stop's record keeps it)
  return { turn, chat: take(OF_CHAT) };
}
function giveBack(session, was, { turn = true } = {}) {
  const put = (names, o) => { for (const k of names) { if (WHEN_LAST.includes(k) && Number(session[k]) > (Number(o && o[k]) || 0)) continue; if (o && Object.hasOwn(o, k)) session[k] = o[k]; else if (session[k] !== undefined) session[k] = typeof session[k] === 'boolean' ? false : null; } };
  if (was && was.chat) put(OF_CHAT, was.chat); if (turn) put(OF_TURN, (was && was.turn) || {});
}

module.exports = { known, giveBack, OF_TURN, OF_CHAT, createEar, placeIn, goesOn, weighty, standing, slices, KEPT, SLICE };
