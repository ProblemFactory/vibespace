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

/** the words of a rescue's outcome — the presser's toast and every other page's (one place) */
export function rescueOutcomeWords(o) {
  if (!o || typeof o !== 'object') return { say: tr('The rescue ended — its outcome was not sent'), type: 'error' };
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
export function noteOwnRescue(sid) { own.set(sid, { at: Date.now(), replied: false }); patchAll(); }
/** its POST answered (`told`: the outcome was shown from that reply) — or never arrived (`told` false: the list's copy tells it) */
export function endOwnRescue(sid, toldHere) { const o = own.get(sid); if (!o) return; if (toldHere) o.replied = true; else own.delete(sid); patchAll(); }

/** the hub's sessions answer arrived: its `rescues` (or none) — marks moved, and each ended rescue's outcome told ONCE on this page */
export function applyRescues(rescues, root) {
  const next = rescues && typeof rescues === 'object' ? rescues : {};
  if (!Object.keys(next).length && !Object.keys(latest).length && !own.size) return;   // no rescue known, none pressed here: no walk of the page (every poll)
  latest = next;
  patchAll(root);
  for (const [sid, r] of Object.entries(latest)) {
    if (!r || r.state !== 'ended') continue;
    const k = `${sid}|${r.endedAt}`;
    if (told.has(k)) continue;
    told.add(k);
    const o = own.get(sid);
    if (o && o.replied && o.at <= Number(r.endedAt)) { own.delete(sid); continue; }   // this page's own press: its reply told it
    const w = rescueOutcomeWords(r.outcome);
    showToast(w.say, { type: w.type, duration: 9000 });
  }
}
