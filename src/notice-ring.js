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
 * THE BOUND IS BYTES ONLY: RING_BYTES a conversation, no count of cards.
 *
 * PURE: no file, no clock, no I/O. An entry is { card, at, msg } — `msg` is the message injectPeerCard returned (the live card a later
 * fact may edit: a reset-credit resolution is read from it at the next rebuild). The ring object: { list, dropped, bytes, droppedAt,
 * droppedSeq, seq } — each entry gets the ring's next `seq` (its order of arrival: notices of one millisecond keep their order);
 * `droppedAt` / `droppedSeq` = the time and the order of the newest notice the bound dropped (where the counted line stands).
 */
const RING_BYTES = 256 * 1024;   // of the cards' text, a conversation (r7067: bytes only)

/** The UTF-8 length of a card's words (its text and its sender's name). */
function cardBytes(card) {
  const s = `${(card && card.text) || ''}${(card && card.fromName) || ''}`;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1; else if (c < 0x800) n += 2; else if (c >= 0xd800 && c < 0xdc00) { n += 4; i++; } else n += 3;
  }
  return n;
}

/** Is this card one of VibeSpace's own notices (kept here)? A card with a msgId (the harness delivered it) or `recorded` text (the
 *  CLI's transcript holds its record) has its own source and is not. */
const isOwnNotice = (card) => !!card && typeof card === 'object' && !card.msgId && !(typeof card.recorded === 'string' && card.recorded.trim());

/** (c) Does this notice still wait for the person's act? An OPEN reset-credit offer (the wall card, the auto-resume arm card) — the
 *  one own notice that carries an act (src/lib/chat-renderers.js draws its button). Read off the card the view shows (a later fact
 *  resolves it THERE: message-manager resolveResetCreditOffers), else off the card as fed. */
function isWaiting(entry) {
  const rc = entry && (entry.msg ? entry.msg.resetCredit : entry.card && entry.card.resetCredit);
  return !!(rc && typeof rc === 'object' && !rc.resolved);
}

/** The ring with `entry` added and the bound applied: the OLDEST go first, a notice that still waits (`waiting`) is passed over, the
 *  newest is never dropped. → { ring, droppedNow } — a new ring, never a mutation. */
function addNotice(ring, entry, { bytes = RING_BYTES, waiting = isWaiting } = {}) {
  const was = ring && Array.isArray(ring.list) ? ring : { list: [], dropped: 0, bytes: 0, droppedAt: 0, droppedSeq: 0, seq: 0 };
  const seq = (Number(was.seq) || 0) + 1;
  const list = [...was.list, { ...entry, seq }];
  let total = (Number(was.bytes) || 0) + cardBytes(entry && entry.card);
  let droppedNow = 0, droppedAt = Number(was.droppedAt) || 0, droppedSeq = Number(was.droppedSeq) || 0;
  for (let i = 0; total > bytes && i < list.length - 1;) {
    if (waiting(list[i])) { i++; continue; }
    const [gone] = list.splice(i, 1);
    total -= cardBytes(gone && gone.card); droppedNow++;
    droppedAt = Math.max(droppedAt, Number(gone && gone.at) || 0);
    droppedSeq = Math.max(droppedSeq, Number(gone && gone.seq) || 0);
  }
  return { ring: { list, dropped: (Number(was.dropped) || 0) + droppedNow, bytes: Math.max(0, total), droppedAt, droppedSeq, seq }, droppedNow };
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

module.exports = { RING_BYTES, cardBytes, isOwnNotice, isWaiting, addNotice, byTime, lineIndex, droppedText };
