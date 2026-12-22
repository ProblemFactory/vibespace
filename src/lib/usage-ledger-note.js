// THE USAGE WINDOW'S LEDGER NOTE (B-9428 r4, verify #1/#6): an answer that left rows out (a ledger file
// vanished during the read — `partial`) or that is a snapshot behind now (`asOf`, the walk's start) SAYS so
// under the totals — a server console line is not a report. PURE (imports nothing) + a tiny builder over the
// caller's document, so the window suite asserts the element.
export const LEDGER_NOTE_WORDS = {
  partial: '{n} rows from a missing ledger file were not counted — the ledger is being rebuilt',
  asOf: 'As of {time}',
  // lane ledger-dedup-law F4: a machine's ingest PAUSED (its monthly file out of shape) — a state the window shows
  // r2: the words say what IS happening or what HAPPENED (the remedy's state), never a promise — r3: a row for EVERY state
  // the remedy can be in (src/usage-history.js REMEDY_STATES), none of them a fallback to «the repeated rows are being removed»
  pausedRunning: 'Usage of {machine} for {month} is held: its ledger file {shard} is out of shape ({size}) — the repeated rows are being removed; recording resumes when that brings it back in shape',
  pausedJudging: 'Usage of {machine} for {month} is held: its ledger file {shard} was judged out of shape by its index ({size}) — judged again by it after the ledger loads',
  pausedFailed: 'Usage of {machine} for {month} is held: its ledger file {shard} is out of shape ({size}) — removing the repeated rows failed ({error}); tried again after {time}',
  pausedNotRewritten: 'Usage of {machine} for {month} is held: its ledger file {shard} is out of shape ({size}) — the file was not rewritten ({error}); tried again after {time}',
  pausedStill: 'Usage of {machine} for {month} is held: its ledger file {shard} is still out of shape ({size}) after the repeated rows were removed; checked again after {time}',
  pausedProvenOver: 'Usage of {machine} for {month} is held: its ledger file {shard} is over 2 GiB ({size}) and already deduplicated — the month\'s file needs splitting or its bound raising; VibeSpace does not try again',
  pausedIds: 'Usage of {machine} for {month} is held: its ledger file {shard} holds more distinct records than the index keeps ({size}) — the month\'s file needs splitting or its bound raising; VibeSpace does not try again',
  pausedNone: 'Usage of {machine} for {month} is held: its ledger file {shard} is out of shape ({size}) — recording stays paused while it is',
  // r4: a pause is ONE month's (its other months are recorded as usual) — what is held, the bound, what was dropped past it
  pausedHeld: '{held} events of {machine} for {month} held until its file is back in shape (at most {bound}; then recorded, in order) — its other months are recorded as usual',
  pausedDropped: 'Past the bound, the {dropped} oldest held events of {machine} for {month} were dropped — counted, never recorded',
  // r8: a count the hold could not check against the ledger (rows read back after a restart …) says so — checked at its end
  pausedDroppedMaybe: 'Past the bound, the {dropped} oldest held events of {machine} for {month} were dropped — counted; some may already be recorded (checked once its file is back in shape)',
  // r5: a month back in shape stays held until its held events are in the ledger (a resume follows the drain)
  pausedDraining: 'Usage of {machine} for {month} is held: its file is back in shape — its {held} held events are being recorded, in order',
  pausedDrainFailed: 'Usage of {machine} for {month} is held: {held} held events could not be recorded ({error}) — retrying at its next harvest',
  // ledger-boot-load follow-up: the ledger's first load not landed yet is a STATE, never «Could not load usage»
  loading: 'The usage ledger is still loading — next try at {time}',
  // B-cdad (主开发 r8851): THE EARLY ANSWER (the window's first ask, answered at once from what the hub holds) SAYS what it leaves out,
  // under the totals — a partial total is never drawn as the whole; the fill (the window's second ask) replaces it
  earlyOlder: 'Partial: the usage before {time} is still being read — these totals and every panel below leave it out',
  earlySlots: 'Partial: {n} older rows in {k} quarter-hours are still being read — these totals and every panel below leave those rows out',
  earlyWalk: 'The newest usage is still being read — these numbers are as of the last read',
  fillReading: 'Reading the rest… {n} s',
  fillNotBack: 'The rest did not come back in {n} s — these totals and every panel below still leave it out',
  fillFailed: 'The rest could not be read ({why}) — these totals and every panel below still leave it out',
  loadingRunning: 'The usage ledger is still loading — its first load is running; asked again at {time}',
  // record 3128's hole (lane hub-loop-stalls, 主开发 r8906): a month whose newest usage WAITS on its paired machine — said, never a
  // silent smaller number: its ledger file being read or checked, or not read (the device keeps the rows; nothing is lost)
  waitReading: 'The newest usage of {machine} for {month} waits on that machine while its ledger file is read — nothing is lost: it is recorded once the read ends',
  waitUnread: 'The newest usage of {machine} for {month} waits on that machine: its ledger file could not be read ({error}) — nothing is lost: it is asked again at the machine\'s next harvest',
  // B-574d (round 429): the machine's rows came and the ledger's file did not take them in time (or was refused more) — the batch unacked
  waitDisk: 'The newest usage of {machine} for {month} waits on that machine: the disk of VibeSpace\'s data folder is slow to take it — nothing is lost: that machine sends it again',
  // r8950 (3): past the four months said, the rest COUNTED — never a smaller number in silence
  waitMore: '{n} more months wait on their machines the same way — nothing is lost',
  waitMoreOne: 'One more month waits on its machine the same way — nothing is lost',   // r9014 (d)
  // r8950 (2): a pause said before a restart whose file is read again to judge its shape (no dedup started meanwhile)
  pausedReading: 'Usage of {machine} for {month} is held: its ledger file {shard} ({size}) is being read again to judge its shape — recording resumes if it reads in shape',
};
/** The remedy's state → its words (a state this window does not know is said as `none`: paused, no claim). */
export const PAUSED_WORDS = { running: 'pausedRunning', judging: 'pausedJudging', failed: 'pausedFailed', 'not-rewritten': 'pausedNotRewritten', insufficient: 'pausedStill', 'proven-over': 'pausedProvenOver', ids: 'pausedIds', none: 'pausedNone' };
export const AS_OF_LAG_MS = 60e3; // a walk answers as of its start; more than a minute behind now ⇒ the window says when
const hhmm = (ms) => { const x = new Date(ms); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
const hhmmss = (ms) => { const x = new Date(ms); return [x.getHours(), x.getMinutes(), x.getSeconds()].map((v) => String(v).padStart(2, '0')).join(':'); };
export const LOADING_REASK_MIN_MS = 1000;
/** B-cdad: does this answer leave something out (the early answer)? — the window draws «so far» under every total, and asks the rest */
export const isEarlyPartial = (d) => !!(d && d.early && (Number.isFinite(d.early.olderBefore) || Number(d.early.rowsUnread) > 0 || d.early.walk));
/** B-cdad: the early answer's lines → [{kind, words, vars}]; `fill` = the window's second ask: {at} while it runs (its waited time
 *  is said from `sayMs`), {failed: 'timeout' | words, waitedMs} when it did not land; `stamp(ms)` = the caller's ONE formatter of a time
 *  (the window hands page-time's sentence form — this PURE module builds none) */
export function earlyNote(d, { fill = null, now = Date.now(), sayMs = 3000, stamp = (ms) => String(ms) } = {}) {
  const out = [];
  if (!isEarlyPartial(d)) return out;
  const e = d.early;
  if (Number.isFinite(e.olderBefore)) out.push({ kind: 'early', words: LEDGER_NOTE_WORDS.earlyOlder, vars: { time: stamp(e.olderBefore) } });
  if (Number(e.rowsUnread) > 0) out.push({ kind: 'early', words: LEDGER_NOTE_WORDS.earlySlots, vars: { n: Number(e.rowsUnread), k: Number(e.slotsUnread) || 0 } });
  if (e.walk) out.push({ kind: 'early', words: LEDGER_NOTE_WORDS.earlyWalk, vars: {} });
  if (fill && fill.failed) out.push({ kind: 'fill-failed', words: fill.failed === 'timeout' ? LEDGER_NOTE_WORDS.fillNotBack : LEDGER_NOTE_WORDS.fillFailed, vars: { n: Math.round((Number(fill.waitedMs) || 0) / 1000), why: String(fill.failed).slice(0, 160) } });
  else if (fill && Number.isFinite(fill.at) && now - fill.at >= sayMs) out.push({ kind: 'fill-reading', words: LEDGER_NOTE_WORDS.fillReading, vars: { n: Math.floor((now - fill.at) / 1000) } });
  return out;
}
/** An answer that says the ledger is still LOADING (ledger-boot-load follow-up) → {words, vars, reaskInMs, nextTryAt}, else null:
 *  the window shows the words (no error toast) and asks again by itself at that time. */
export function ledgerLoadingOf(got, now = Date.now()) {
  if (!got || got.code !== 'LOADING') return null;
  const at = Number.isFinite(got.nextTryAt) && got.nextTryAt > now ? got.nextTryAt : now + 5000;
  return { words: got.running ? LEDGER_NOTE_WORDS.loadingRunning : LEDGER_NOTE_WORDS.loading, vars: { time: hhmmss(at) }, reaskInMs: Math.max(LOADING_REASK_MIN_MS, at - now), nextTryAt: at };
}
/** The notes an answer carries: [{kind, words, vars}] (empty = nothing to say). */
export function ledgerNote(d, now = Date.now()) {
  const out = [];
  if (d && d.partial && d.partial.missingRows > 0) out.push({ kind: 'partial', words: LEDGER_NOTE_WORDS.partial, vars: { n: d.partial.missingRows } });
  if (d && Number.isFinite(d.asOf) && now - d.asOf > AS_OF_LAG_MS) out.push({ kind: 'asof', words: LEDGER_NOTE_WORDS.asOf, vars: { time: hhmm(d.asOf) } });
  for (const p of (d && Array.isArray(d.ingestPaused) ? d.ingestPaused : []).slice(0, 4)) {
    const r = (p && p.remedy) || {}, dr = (p && p.drain) || null, draining = !!(dr && (dr.state === 'failed' || dr.state === 'draining'));
    const words = p.waiting ? LEDGER_NOTE_WORDS.pausedReading : dr && dr.state === 'failed' ? LEDGER_NOTE_WORDS.pausedDrainFailed : dr && dr.state === 'draining' ? LEDGER_NOTE_WORDS.pausedDraining : LEDGER_NOTE_WORDS[(Object.prototype.hasOwnProperty.call(PAUSED_WORDS, r.state) && PAUSED_WORDS[r.state]) || 'pausedNone'];
    const month = String(p.month || (/(\d{4}-\d{2})/.exec(String(p.shard || '')) || [])[1] || '');
    const vars = { machine: String(p.hostName || p.host || ''), month, shard: String(p.shard || ''), size: p.size == null ? '—' : `${((Number(p.size) || 0) / 2 ** 30).toFixed(2)} GiB`, error: String((dr && dr.code) || r.code || r.error || '').slice(0, 120), time: r.nextAt ? hhmm(r.nextAt) : '', held: String(Number(p.held) || 0), dropped: String(Number(p.dropped) || 0), bound: `${Math.round((Number(p.holdMax) || 64 * 2 ** 20) / 2 ** 20)} MiB` };
    out.push({ kind: 'paused', words, vars });
    if (Number(p.held) > 0 && !draining) out.push({ kind: 'paused', words: LEDGER_NOTE_WORDS.pausedHeld, vars }); // a drain's row says what is held
    if (Number(p.dropped) > 0) out.push({ kind: 'paused', words: p.unchecked ? LEDGER_NOTE_WORDS.pausedDroppedMaybe : LEDGER_NOTE_WORDS.pausedDropped, vars });
  }
  const waiting = d && Array.isArray(d.ingestWaiting) ? d.ingestWaiting : [];
  for (const w of waiting.slice(0, 4)) {   // record 3128's hole (r8906)
    const vars = { machine: String(w.hostName || w.host || ''), month: String(w.month || ''), error: String(w.code || '').slice(0, 60) };
    out.push({ kind: 'waiting', words: w.why === 'unread' ? LEDGER_NOTE_WORDS.waitUnread : w.why === 'disk' ? LEDGER_NOTE_WORDS.waitDisk : LEDGER_NOTE_WORDS.waitReading, vars });
  }
  if (waiting.length > 4) out.push({ kind: 'waiting', words: waiting.length === 5 ? LEDGER_NOTE_WORDS.waitMoreOne : LEDGER_NOTE_WORDS.waitMore, vars: { n: waiting.length - 4 } });   // r8950 (3); r9014 (d): one month more reads as one
  return out;
}
/** The element under the totals (null when there is nothing to say); `t` = the window's translator. */
export function ledgerNoteEl(doc, d, t, now = Date.now(), { fill = null, sayMs = 3000, stamp } = {}) {
  const notes = [...earlyNote(d, { fill, now, sayMs, ...(stamp ? { stamp } : {}) }), ...ledgerNote(d, now)];
  if (!notes.length) return null;
  const el = doc.createElement('div');
  el.className = 'usage-ledger-note';
  for (const n of notes) {
    const line = doc.createElement('div');
    line.className = 'usage-ledger-note-' + n.kind;
    line.textContent = t(n.words, n.vars);
    el.appendChild(line);
  }
  return el;
}
