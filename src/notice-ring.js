'use strict';
/**
 * notice-ring.js — VIBESPACE's OWN NOTICES KEPT ON THE CONVERSATION (C1 of stage C, 主开发 r7043 / r7047; memo 2's design «budget»,
 * unit 1). The cards VibeSpace writes itself into a conversation — the takeover card, auto-resume and pool notices, the wall card with
 * its reset-credit offer, the bridge-watch and restore notices, stash drains, the jobs notices — carry no msgId and no `recorded`
 * text, and the transcript never carries them. They lived only in the loaded history (or in a held list of 32 before the first
 * load), so a rebuild — and later a release — lost them. Now each is kept in ONE bounded ring on the SESSION, placed by its own time
 * at every rebuild; past the bound the oldest go and ONE counted line stands where they were.
 *
 * THE THREE LAWS (主开发 r7067, memo 3's first skeptic):
 *   (a) ONLY A CARD WITH NO TWIN IN THE TRANSCRIPT IS RINGED — the rebuild's own `recorded` rule (src/normalizers.js replayCard): a
 *       delivery the CLI recorded (peer mail, a group message, a jobs notice posted by the ladder) carries `recorded` and is drawn
 *       from its record; a harness-delivered message carries a msgId. Neither is ringed (isOwnNotice).
 *   (b) A RING CARD NEVER MOVES A TURN NUMBER — it takes the number of the turn it fell in, live and placed (the normalizers'
 *       `ownNotice`), so the turns carry the transcript's own numbers whether the notice is drawn or not.
 *   (c) A NOTICE THAT STILL WAITS FOR THE PERSON's ACT stays past the bound (isWaiting: an open reset-credit offer).
 * THE BOUND IS BYTES ONLY: RING_BYTES a conversation, no count of cards — and it counts EVERYTHING an entry stores (主开发 r7351, the
 * round's must): every field of the card it keeps (a «Machines» card's run block — its command and its output heads — included) plus
 * ENTRY_BYTES for the entry itself. A single card larger than the bound is REFUSED by name (never kept whole). The waiting set is
 * bounded: only an offer that draws its button waits, and only the WAITING_MAX newest of them.
 *
 * PURE (it reads the PURE src/reset-credit.js): no file, no clock, no I/O. An entry is { card, at, msg } — `msg` is the message injectPeerCard returned (the live card a later
 * fact may edit: a reset-credit resolution is read from it at the next rebuild). The ring object: { list, dropped, bytes, droppedAt,
 * droppedSeq, seq } — CHANGED IN PLACE with a running total (it is the session's own; r7351 S5) — each entry gets the ring's next `seq` (its order of arrival: notices of one millisecond keep their order);
 * `droppedAt` / `droppedSeq` = the time and the order of the newest notice the bound dropped (where the counted line stands).
 */
const { resetCreditCardView } = require('./reset-credit.js');

const RING_BYTES = 256 * 1024;   // all an entry stores, a conversation (r7067: bytes only; r7351: everything counted)
const ENTRY_BYTES = 1024;        // the entry object and its share of the message it drew (about 0.5–1 KB of fields), counted with each
const WAITING_MAX = 64;          // THE RING's OWN LIMIT on the open offers that stay past the bound (the same number as the manager's
                                 // list of open offers). An offer past it is still ANSWERED (normalizers resolveOffersOf reads the ring);
                                 // it only stops being protected from the bound (r7387 (2))

/** The UTF-8 length of a string. */
function utf8Len(text) {
  const s = String(text == null ? '' : text);
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1; else if (c < 0x800) n += 2; else if (c >= 0xd800 && c < 0xdc00) { n += 4; i++; } else n += 3;
  }
  return n;
}

/** Every byte the ring keeps of a card: the UTF-8 length of the card as stored (every field — words, sender, a run block, a channel,
 *  a group, an offer). */
const cardBytes = (card) => { try { return utf8Len(JSON.stringify(card || {})); } catch { return utf8Len(String(card && card.text)); } };
/** What one entry costs the ring: its card plus the entry itself. */
const entryBytes = (entry) => cardBytes(entry && entry.card) + ENTRY_BYTES;

/** Is this card one of VibeSpace's own notices (kept here)? A card with a msgId (the harness delivered it) or `recorded` text (the
 *  CLI's transcript holds its record) has its own source and is not. */
const isOwnNotice = (card) => !!card && typeof card === 'object' && !card.msgId && !(typeof card.recorded === 'string' && card.recorded.trim());

/** (c) Does this notice still wait for the person's act? An OPEN reset-credit offer that DRAWS ITS BUTTON (an account to spend on and a
 *  credit to spend — src/reset-credit.js resetCreditCardView; the one own notice with an act). Read off the card the view shows (a
 *  later fact resolves it THERE: message-manager resolveResetCreditOffers), else off the card as fed. */
function isWaiting(entry) {
  const rc = entry && (entry.msg ? entry.msg.resetCredit : entry.card && entry.card.resetCredit);
  if (!rc || typeof rc !== 'object' || rc.resolved) return false;
  try { return resetCreditCardView(rc).button === true; } catch { return false; }
}

/** Add `entry` to the ring (made when `ring` is none) and apply the bound: the OLDEST go first, the WAITING_MAX newest waiting notices
 *  are passed over, the newest is never dropped. A card larger than the whole bound is REFUSED (`refused: 'too_large'`, nothing kept) —
 *  and COUNTED with the dropped ones (r7387 (1)), so the one line a person sees after a rebuild covers it.
 *  The ring is changed IN PLACE (a running total; it is the session's own). → { ring, droppedNow, refused?, size } */
function addNotice(ring, entry, { bytes = RING_BYTES, waiting = isWaiting, waitingMax = WAITING_MAX } = {}) {
  const r = ring && Array.isArray(ring.list) ? ring : { list: [], dropped: 0, bytes: 0, droppedAt: 0, droppedSeq: 0, seq: 0 };
  const size = entryBytes(entry);
  if (size > bytes) {   // refused — and COUNTED in the one line; the line keeps its place (the «earlier» notices the bound dropped)
    r.dropped = (Number(r.dropped) || 0) + 1;
    return { ring: r, droppedNow: 1, refused: 'too_large', size };
  }
  r.seq = (Number(r.seq) || 0) + 1;
  r.list.push({ ...entry, seq: r.seq, size });
  r.bytes = (Number(r.bytes) || 0) + size;
  let droppedNow = 0;
  if (r.bytes > bytes) {
    const exempt = new Set();
    for (let i = r.list.length - 1; i >= 0 && exempt.size < waitingMax; i--) if (waiting(r.list[i])) exempt.add(r.list[i]);
    for (let i = 0; r.bytes > bytes && i < r.list.length - 1;) {
      if (exempt.has(r.list[i])) { i++; continue; }
      const [gone] = r.list.splice(i, 1);
      r.bytes -= Number(gone && gone.size) || entryBytes(gone); droppedNow++;
      r.droppedAt = Math.max(Number(r.droppedAt) || 0, Number(gone && gone.at) || 0);
      r.droppedSeq = Math.max(Number(r.droppedSeq) || 0, Number(gone && gone.seq) || 0);
    }
    r.dropped = (Number(r.dropped) || 0) + droppedNow;
  }
  r.bytes = Math.max(0, r.bytes);
  return { ring: r, droppedNow, size };
}

/** A CHAT THAT WAS CLEARED (row B-8656) goes on with the notices that still wait for the person's act, and with none of the others: those were said in the conversation it has let go → a ring of its own, or null */
function waitingOf(ring) {
  const list = (ring && Array.isArray(ring.list) ? ring.list : []).filter(isWaiting);
  return list.length ? { list, dropped: 0, bytes: list.reduce((n, e) => n + (Number(e.size) || entryBytes(e)), 0), droppedAt: 0, droppedSeq: 0, seq: Number(ring.seq) || list.length } : null;
}

/** The ring's cards in the order a rebuild places them (by their own time; equal times by their order of arrival). */
const byTime = (ring) => (ring && Array.isArray(ring.list) ? ring.list.map((e, i) => ({ e, i })).sort((a, b) => ((Number(a.e.at) || 0) - (Number(b.e.at) || 0)) || ((Number(a.e.seq) || 0) - (Number(b.e.seq) || 0)) || (a.i - b.i)).map((x) => x.e) : []);

/** Where the counted line stands among `list` (= byTime(ring)): before the first kept notice that came AFTER the newest dropped one —
 *  later in time, or of the same millisecond and later in arrival (an open offer kept from before the dropped ones stays above the
 *  line). → an index 0..list.length */
function lineIndex(ring, list = byTime(ring)) {
  const at = Number(ring && ring.droppedAt) || 0, sq = Number(ring && ring.droppedSeq) || 0;
  const i = list.findIndex((e) => (Number(e.at) || 0) > at || ((Number(e.at) || 0) === at && (Number(e.seq) || 0) > sq));
  return i < 0 ? list.length : i;
}

/** The counted line's English words (the normalizer bakes English and carries the number; the page rebuilds the sentence in its
 *  language — the rewind notice's contract). */
const droppedText = (n) => (Number(n) === 1 ? '1 earlier VibeSpace notice of this conversation was not kept' : `${Number(n) || 0} earlier VibeSpace notices of this conversation were not kept`);

module.exports = { RING_BYTES, ENTRY_BYTES, WAITING_MAX, utf8Len, cardBytes, entryBytes, isOwnNotice, isWaiting, waitingOf, addNotice, byTime, lineIndex, droppedText };
