// THE RESCUE's MARK ON EVERY CLIENT (主开发 r10125 (iii), lane bl-scratch). A transcript's Rescue runs off the hub's loop now, so it
// takes its time with the hub alive: the card of that conversation says «Rescuing» while it runs — on EVERY page that shows it, not
// only the presser's — and leaves it with the outcome. The hub's sessions answer carries `rescues` (sessionId → running | ended with its
// outcome, kept two minutes after its end: src/transcript-service.js rescuesView); the presser's page also marks its own press at once
// and is told the outcome by its POST's reply (the list's copy of that same outcome is not told twice).
import { t as tr } from './i18n.js';
import { showToast } from './utils.js';

let latest = {};            // the hub's last word: sessionId → { state, since, endedAt?, outcome? }
// 主开发 r10990 (MUST): every entry below is bound to ONE mark (its own start stamp, `since`): a press of THIS page and a sighting of it
// running bind to the first mark the hub shows after them, never to the one this page already knew — a later rescue of the conversation
// is its own mark, never swallowed by an older press
const own = new Map();      // sessionId → { replied, before, since } — a press made on THIS page
const seen = new Map();     // sessionId → since of the mark this page saw running ({ before }: pressed here, its mark not shown yet)
const told = new Map();     // `${sessionId}|${since}` → { end, late } — what THIS page told for THAT mark
let toast = (text, o) => showToast(text, o);
/** the suite's seam (test-rescue-off-loop): the page's toasts counted without a browser */
export function _setToastForTest(fn) { toast = typeof fn === 'function' ? fn : (text, o) => showToast(text, o); }
/** the suite's seam: this page's entries, counted (what is forgotten) */
export function _entriesForTest() { return { own: own.size, seen: seen.size, told: told.size }; }

/** the words of a rescue's outcome — the presser's toast and every other page's (one place) */
export function rescueOutcomeWords(o) {
  if (!o || typeof o !== 'object') return { say: tr('The rescue ended — its outcome was not sent'), type: 'error' };
  if (o.late) return { say: String(o.late), type: o.lateOk ? 'info' : 'error' };   // r10792 L3: the late look's word (the hub's, as the refusal words are)
  if (!o.ok) return { say: String(o.error || tr('The rescue did not finish — its error was not sent')), type: 'error' };
  const nr = o.notRead && Number(o.notRead.records) > 0 ? o.notRead : null, freed = Math.round((Number(o.sizeBefore) - Number(o.sizeAfter)) / 1048576);
  const n = (Number(o.replaced) || 0) + (Number(o.skipped) || 0);
  if (!n && !nr) return { say: tr('Nothing oversized found — this transcript looks healthy'), type: 'info' };
  return {
    say: [n ? tr('Rescued: {n} oversized record(s) stubbed, {mb}MB freed — backup kept next to the transcript', { n, mb: freed }) : tr('Rescued: {mb}MB freed — backup kept next to the transcript', { mb: freed }),
      ...(nr ? [tr('{n} record(s) too large to read ({mb} MB) were removed whole, never read.', { n: Number(nr.records), mb: Math.round(Number(nr.bytes) / 1048576) })] : [])].join(' '),
    type: 'info',
  };
}

/** 主开发 r10990 (MUST): WHAT A PAGE TELLS IS ONE PURE FUNCTION of three inputs — the mark as it stands now, what this page has already
 *  told for THAT mark's own end stamps, and this page's tie to it — never of the order in which the copies arrived:
 *    `mark`  null (gone or not shown yet) | { state: 'running' } | { state: 'ended', outcome: { lateAt?, pending? } }
 *    `toldNow` { end, late } (this page's memory for that mark) or none
 *    `rel`   'waiting' (pressed here, its reply not back) | 'replied' (pressed here, its reply told the end) | 'seen' (shown running
 *            here) | 'none'
 *  → { say: 'end' | 'late' | null, told: { end, late }, keep } — `keep`: this page keeps its entries for that conversation (only while
 *  something is owed: its reply, or a late word the mark says is pending). THE TABLE of every order of sightings: test-rescue-off-loop */
export function tellOf(mark, toldNow, rel) {
  const t = { end: !!(toldNow && toldNow.end), late: !!(toldNow && toldNow.late) };
  if (!mark) return { say: null, told: t, keep: rel === 'waiting' };   // gone, or not shown yet: only a press waiting for its mark is kept
  if (mark.state !== 'ended') return { say: null, told: t, keep: true };   // running: nothing to tell yet
  const o = mark.outcome || {}, late = !!o.lateAt, pending = !late && !!o.pending;
  if (rel === 'none') return { say: null, told: t, keep: false };   // never shown running here, not pressed here: nothing told, nothing kept
  if (rel === 'waiting') return { say: null, told: t, keep: true };   // its press's reply tells the end (or, never arriving, the list's copy)
  if (rel === 'replied') t.end = true;   // the reply told the end
  if (late) return t.late ? { say: null, told: t, keep: false } : { say: 'late', told: { end: true, late: true }, keep: false };
  if (t.end) return { say: null, told: t, keep: pending };   // told (here or by the reply): kept only while a late word is owed
  return { say: 'end', told: { end: true, late: false }, keep: pending };
}

const runningOf = (sid) => (!!latest[sid] && latest[sid].state === 'running') || (own.has(sid) && !own.get(sid).replied);

/** one card's mark, as the hub's last word (and this page's own press) say — called when a card is drawn and when the word moves.
 *  r10990: the LATE word (which file stands) is the card's own line while the hub keeps that ended mark (two minutes after the late end),
 *  as the reply promises «this card says which file stands» — a person who looked away from the toast still reads it there */
export function markRescue(card, sid) {
  if (!card || !sid) return;
  const running = runningOf(sid), m = latest[sid];
  card.classList.toggle('rescuing', running);
  let badge = card.querySelector(':scope > .rescue-mark');
  if (running && !badge) { badge = document.createElement('div'); badge.className = 'rescue-mark'; badge.textContent = tr('Rescuing the transcript… its result shows here when it ends'); card.appendChild(badge); }
  else if (!running && badge) badge.remove();
  const lateWord = !running && m && m.state === 'ended' && m.outcome && m.outcome.lateAt ? rescueOutcomeWords(m.outcome).say : null;
  let late = card.querySelector(':scope > .rescue-late');
  if (lateWord && !late) { late = document.createElement('div'); late.className = 'rescue-late'; card.appendChild(late); }
  if (late && !lateWord) late.remove(); else if (late) late.textContent = lateWord;
}

const patchAll = (root) => { for (const card of (root || document).querySelectorAll('.session-item-card')) markRescue(card, card._sessionId); };

/** THIS page pressed Rescue on `sid`: its card says «Rescuing» at once (before the hub's next answer) */
export function noteOwnRescue(sid) {
  const before = latest[sid] ? latest[sid].since : null;   // the mark this page knew at the press: never the one the press binds to
  own.set(sid, { replied: false, before, since: null }); patchAll();
}
/** its POST answered (`told`: the outcome was shown from that reply; `since`: its mark's start, which the press is BOUND to — r11055 F2:
 *  never a mark an answer of the list in flight across the press carried) — or never arrived (`told` false: the list's copy tells it, the
 *  first mark after the press). 主开发 r10792 R2: a press the hub refused BEFORE any mark (`marked: false`) leaves NOTHING behind */
export function endOwnRescue(sid, toldHere, { marked = true, since = null } = {}) {
  const o = own.get(sid); if (!o) return;
  if (marked === false) own.delete(sid);
  else if (toldHere) { o.replied = true; if (Number.isFinite(since)) o.since = since; }
  else { own.delete(sid); if (typeof seen.get(sid) !== 'number') seen.set(sid, { before: o.before }); }
  patchAll();
}

/** the hub's sessions answer arrived: its `rescues` (or none) — marks moved, and each rescue told by `tellOf` alone */
export function applyRescues(rescues, root) {
  const next = rescues && typeof rescues === 'object' ? rescues : {};
  if (!Object.keys(next).length && !Object.keys(latest).length && !own.size && !seen.size) return;   // nothing known, nothing pressed here: no walk of the page
  latest = next;
  patchAll(root);
  for (const sid of new Set([...Object.keys(latest), ...own.keys(), ...seen.keys()])) {
    const r = latest[sid] || null, o = own.get(sid);
    // r11055 F2: a press binds by its REPLY (its mark's start); a press behind a LATER rescue's mark is behind us
    if (o && r && o.since != null && r.since > o.since) own.delete(sid);
    if (r && r.state === 'running') seen.set(sid, r.since);
    const sv = seen.get(sid); if (r && sv && typeof sv === 'object' && r.since !== sv.before) seen.set(sid, r.since);   // a press's sighting binds the same way
    const mine = own.get(sid), bound = (x) => x != null && typeof x !== 'object' && !!r && x === r.since;
    // a press not bound to a mark yet is WAITING (its mark not shown); once bound, its reply decides; a sighting bound to this mark: seen
    // r11055 F1: A PRESS ALREADY ANSWERED IS OWED NOTHING ONCE NO MARK STANDS (its mark gone from the hub's word: a restart, a tab frozen
    // past the keep) — it is forgotten, never kept for good, and never bound to a later rescue's mark
    const rel = mine ? (!mine.replied ? 'waiting' : mine.since == null || !r ? 'none' : bound(mine.since) ? 'replied' : 'waiting') : bound(seen.get(sid)) ? 'seen' : 'none';
    const key = r ? `${sid}|${r.since}` : null;
    const t = tellOf(r, key ? told.get(key) : null, rel);
    if (key) told.set(key, t.told);
    if (t.say) { const w = rescueOutcomeWords(r.outcome); toast(w.say, { type: w.type, duration: 9000 }); }
    if (!t.keep) { own.delete(sid); seen.delete(sid); }
  }
  for (const k of [...told.keys()]) { const i = k.lastIndexOf('|'), sid = k.slice(0, i); if (!latest[sid] || String(latest[sid].since) !== k.slice(i + 1)) told.delete(k); }   // a mark gone from the hub's word: its memory goes
}
