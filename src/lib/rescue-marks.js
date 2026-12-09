// THE RESCUE's MARK ON EVERY CLIENT (主开发 r10125 (iii), lane bl-scratch). A transcript's Rescue runs off the hub's loop now, so it
// takes its time with the hub alive: the card of that conversation says «Rescuing» while it runs — on EVERY page that shows it, not
// only the presser's — and leaves it with the outcome. The hub's sessions answer carries `rescues` (sessionId → running | ended with its
// outcome, kept two minutes after its end: src/transcript-service.js rescuesView); the presser's page also marks its own press at once
// and is told the outcome by its POST's reply (the list's copy of that same outcome is not told twice).
import { t as tr } from './i18n.js';
import { showToast } from './utils.js';

let latest = {};            // the hub's last word: sessionId → { state, since, endedAt?, outcome? }
const own = new Map();      // sessionId → { at, replied } — a press made on THIS page
const told = new Set();     // `${sessionId}|${endedAt}` outcomes this page has told
const seen = new Set();     // 主开发 r10557 (small): the rescues THIS page saw running (or pressed) — an end is told only where it was seen
const endTold = new Set();  // 主开发 r10792 L3: the rescues whose END this page told (its reply or the list) — a late word (which file stands) is told there, once
let toast = (text, o) => showToast(text, o);
/** the suite's seam (test-rescue-off-loop): the page's toasts counted without a browser */
export function _setToastForTest(fn) { toast = typeof fn === 'function' ? fn : (text, o) => showToast(text, o); }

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

const runningOf = (sid) => (!!latest[sid] && latest[sid].state === 'running') || (own.has(sid) && !own.get(sid).replied);

/** one card's mark, as the hub's last word (and this page's own press) say — called when a card is drawn and when the word moves */
export function markRescue(card, sid) {
  if (!card || !sid) return;
  const running = runningOf(sid);
  card.classList.toggle('rescuing', running);
  let badge = card.querySelector(':scope > .rescue-mark');
  if (running && !badge) { badge = document.createElement('div'); badge.className = 'rescue-mark'; badge.textContent = tr('Rescuing the transcript… its result shows here when it ends'); card.appendChild(badge); }
  else if (!running && badge) badge.remove();
}

const patchAll = (root) => { for (const card of (root || document).querySelectorAll('.session-item-card')) markRescue(card, card._sessionId); };

/** THIS page pressed Rescue on `sid`: its card says «Rescuing» at once (before the hub's next answer) */
export function noteOwnRescue(sid) { own.set(sid, { at: Date.now(), replied: false }); seen.add(sid); patchAll(); }
/** its POST answered (`told`: the outcome was shown from that reply) — or never arrived (`told` false: the list's copy tells it).
 *  主开发 r10792 R2: a press the hub refused BEFORE any mark (`marked: false`) leaves NOTHING behind on this page — no entry walked at
 *  every poll, none that would swallow the end of a later rescue this page sees running */
export function endOwnRescue(sid, toldHere, { marked = true } = {}) {
  const o = own.get(sid); if (!o) return;
  if (marked === false) { own.delete(sid); if (!(latest[sid] && latest[sid].state === 'running')) seen.delete(sid); }
  else if (toldHere) o.replied = true; else own.delete(sid);
  patchAll();
}

/** the hub's sessions answer arrived: its `rescues` (or none) — marks moved, and each ended rescue's outcome told ONCE on this page */
export function applyRescues(rescues, root) {
  const next = rescues && typeof rescues === 'object' ? rescues : {};
  if (!Object.keys(next).length && !Object.keys(latest).length && !own.size) return;   // no rescue known, none pressed here: no walk of the page (every poll)
  latest = next;
  patchAll(root);
  // 主开发 r10557 (small): A PAGE TELLS A RESCUE's END ONCE, AND ONLY WHERE IT WAS SEEN — its own press's reply tells it (the list's answer
  // may come first: it waits for that reply); a card this page never showed running (a fresh load) tells nothing
  for (const [sid, r] of Object.entries(latest)) {
    if (!r) continue;
    if (r.state === 'running') { seen.add(sid); continue; }
    if (r.state !== 'ended') continue;
    const k = `${sid}|${r.endedAt}`;
    if (told.has(k)) continue;
    const o = own.get(sid);
    if (o && !o.replied) continue;   // this page's own press, its reply not here yet: the reply tells it (or, never arriving, the list's next copy)
    told.add(k);
    // r10792 L3: a LATE word (a step that had not returned, heard to end: which file stands) is told ONCE where this page told that end
    if (r.outcome && r.outcome.lateAt) { if (endTold.delete(sid)) { const lw = rescueOutcomeWords(r.outcome); toast(lw.say, { type: lw.type, duration: 9000 }); } continue; }
    const wasSeen = seen.delete(sid);
    if (o && o.replied && o.at <= Number(r.endedAt)) { own.delete(sid); endTold.add(sid); continue; }   // this page's own press: its reply told it
    if (!wasSeen) continue;   // never shown running on this page: nothing to tell
    endTold.add(sid);
    const w = rescueOutcomeWords(r.outcome);
    toast(w.say, { type: w.type, duration: 9000 });
  }
}
