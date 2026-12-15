'use strict';
/**
 * THE HUB's OWN MEMORY, SAID TO A PERSON (主开发 r12251 / r12252; lane hub-loop-stalls; row B-54e3's «LEFT» (3) and (4)). PURE: no
 * require of I/O, no clock (every time is handed in). The I/O half is src/server/hub-memory.js.
 *
 *  (a) BEFORE THE CLIFF: the memory census (src/server/memory-sampler.js, every 60 s) reads the main heap's use and the heap's limit.
 *      An EPISODE opens at two samples in a row at or past ON_FRAC of the limit and closes at two in a row under OFF_FRAC; a new episode
 *      opens only GAP_MS after the last one closed. ONE For-you item an episode (key «hub-memory»), edited in place ONCE when the heap
 *      passes URGENT_FRAC; the episode's close resolves it. It NAMES the conversations whose loaded histories weigh most (the weight
 *      lane lg-rewind's src/history-weight.js keeps per message manager; names only, never a count of characters: the journal keeps
 *      ids and counts) and the ONE act that frees that weight BY THE CODE (src/server/history-release.js, the release road of the
 *      histories: a hub over its history budget lets go of a history no page has shown for ten minutes, least recently shown first):
 *        · the release on and the histories over the budget ⇒ CLOSE the windows of conversations not in use (the mildest act that works);
 *        · the release on and the histories within the budget ⇒ closing a window frees nothing now: ENDING a conversation lets its history
 *          go (a history stays loaded for its conversation's life);
 *        · the release off (Settings «Let go of chat histories off screen») ⇒ that setting, by its name.
 *  (b) AN END THAT WAS NOT A CLEAN STOP, SAID AT THE NEXT START: the hub's MARK (data/hub-run.json, through the store writer only): its
 *      start facts, its last kept reading, and `stoppedAt` at a clean stop or `crashedAt` on the crash road. The next start reads it and
 *      says (key «hub-end», one item, the next one replacing it): nothing when no mark stands (a first start after the update), when the
 *      mark says a clean stop, or when this process IS the mark's run re-executed (the heap bound's execve at boot: the same pid and the
 *      same process start time); else an end that was not a clean stop with the last kept reading, «close to its bound» only when that
 *      reading was at or past URGENT_FRAC — NEVER «out of memory» as a fact (a death at the heap's bound, a kill by the machine and a
 *      power loss leave the same mark); another boot id: the machine itself restarted; `crashedAt`: an error of the hub's own.
 *  THE SWITCHES (主开发 r12252: the items are new things a person sees; the owner's word decides): each item is FILE_HEAP_ITEM /
 *  FILE_END_ITEM away from not being filed; the journal lines stay in every case.
 */

const FILE_HEAP_ITEM = true;
const FILE_END_ITEM = true;

const ON_FRAC = 0.8;        // the census's own HEAP_HIGH (src/memory-census.js): the hourly journal line's mark
const OFF_FRAC = 0.7;
const URGENT_FRAC = 0.9;
const OPEN_SAMPLES = 2;
const CLOSE_SAMPLES = 2;
const GAP_MS = 30 * 60 * 1000;
const HEAVY_N = 3;
const MOVE_FRAC = 0.1;      // r12252 (4): the mark's reading is written again only when it moved by a tenth of the bound…
const HEAP_ITEM_SPAN_MS = 6 * 60 * 60 * 1000;   // 主开发 r12372 S3: at most ONE heap item in six hours (an episode inside says its journal line only)
const FLOOR_WRITE_MS = 60 * 60 * 1000;   // …or crossed a band, or an hour passed since the last landed write (the last word's bound)
const NAMES_MAX = 400;

const ITEM_KEY = 'hub-memory';
const END_KEY = 'hub-end';
const i18nKey = (s) => s;

const gb = (b) => (Math.max(0, Number(b) || 0) / 2 ** 30).toFixed(1);
const pctOf = (used, limit) => Math.round((Number(used) / Number(limit)) * 100);
const fracOf = (used, limit) => (Number(limit) > 0 && Number.isFinite(Number(used)) ? Number(used) / Number(limit) : null);
/** an instant a person reads in any language: «2026-12-14 14:02 UTC» */
const timeOf = (at) => { const d = new Date(Number(at)); return Number.isFinite(d.getTime()) ? `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC` : '?'; };

/** THE EPISODE's step: `state` {on, hi, lo, episode, closedAt, urgentSaid} and one reading → { state, open, close, urgent } (a reading
 *  with no limit changes nothing) */
function episodeStep(state, { used, limit, at } = {}) {
  const s = { on: false, hi: 0, lo: 0, episode: 0, closedAt: -Infinity, urgentSaid: false, ...(state || {}) };
  const f = fracOf(used, limit);
  if (f == null) return { state: s, open: false, close: false, urgent: false };
  if (!s.on) {
    s.hi = f >= ON_FRAC ? s.hi + 1 : 0;
    if (s.hi >= OPEN_SAMPLES && Number(at) - s.closedAt >= GAP_MS) {
      s.on = true; s.episode += 1; s.lo = 0; s.urgentSaid = f >= URGENT_FRAC;
      return { state: s, open: true, close: false, urgent: false };
    }
    return { state: s, open: false, close: false, urgent: false };
  }
  s.lo = f < OFF_FRAC ? s.lo + 1 : 0;
  if (s.lo >= CLOSE_SAMPLES) { s.on = false; s.hi = 0; s.closedAt = Number(at); return { state: s, open: false, close: true, urgent: false }; }
  if (!s.urgentSaid && f >= URGENT_FRAC) { s.urgentSaid = true; return { state: s, open: false, close: false, urgent: true }; }
  return { state: s, open: false, close: false, urgent: false };
}

/** The conversations whose loaded histories weigh most: `entries` [[id, session]…], `weightOf(session)` → characters (lane lg-rewind's
 *  census of that one) → [{id, name, chars}] heaviest first, at most `n`, none weighing nothing */
function heaviest(entries, weightOf, n = HEAVY_N) {
  const out = [];
  for (const [id, s] of entries || []) {
    let chars = 0; try { chars = Number(weightOf(s)) || 0; } catch { chars = 0; }
    if (chars <= 0) continue;
    out.push({ id: String(id), name: String((s && (s.name || s.webuiName)) || id), chars });
  }
  return out.sort((a, b) => b.chars - a.chars).slice(0, n);
}

/** 主开发 r12372 M-A: the conversations WITH their release bar — `barOf(s)` is the release's own (src/shown-clock.js letGoBar through
 *  src/server/history-release.js barOf): null = it may be let go now; 'shown' / 'attaching' / 'recent' / 'old-page' = only a page holds it;
 *  anything else ('harness': its agent keeps no ring to reload from, 'running', 'asking', 'unreadable', 'rebuild', …) a window cannot change.
 *  → [{ id, name, chars, bar }] with a weight, heaviest first (asked at an episode's open and once at nine tenths — never each minute) */
function weighed(entries, weightOf, barOf = () => undefined, freeOf = null) {   // freeOf (r12379 (1)): held by nothing but a page — the same judge with the page set aside
  const out = [];
  for (const [id, s] of entries || []) {
    let chars = 0; try { chars = Number(weightOf(s)) || 0; } catch { chars = 0; }
    if (chars <= 0) continue;
    let bar; try { bar = barOf(s); } catch { bar = undefined; }
    let free = false; try { free = typeof freeOf === 'function' ? !!freeOf(s) : false; } catch { free = false; }
    out.push({ id: String(id), name: String((s && (s.name || s.webuiName)) || id), chars, bar: bar === undefined ? 'unknown' : bar, free });
  }
  return out.sort((a, b) => b.chars - a.chars);
}
/** THE ACT that frees the weight — TRUE for the conversations it names (主开发 r12252 (1), r12372 M-A). By the release road's state
 *  ({ on, budget, resident, envHeld }) and the conversations' bars (weighed):
 *   · the release OFF: 'service' when the service's own environment holds it (the Settings switch changes nothing), else 'setting';
 *   · within the budget: 'end' (closing a window frees nothing now);
 *   · over the budget: the release has let go of all it may, so what stands over is HELD — 'close' only when the weight a page alone
 *     holds covers what stands over; else 'held' (ending a conversation is the act true for every harness). */
function actOf(release, convs = null) {
  if (!release || !release.on) return release && release.envHeld ? 'service' : 'setting';
  const over = Number(release.resident) - Number(release.budget);
  if (!(over > 0)) return 'end';
  const closable = (Array.isArray(convs) ? convs : []).filter((c) => c.free === true).reduce((a, c) => a + (Number(c.chars) || 0), 0);   // r12379 (1): only what NOTHING BUT A PAGE holds (a shown conversation that runs or asks is no such one)
  return closable >= over ? 'close' : 'held';
}
/** the names FOLLOW the act: «close» names the heaviest a page alone holds; every other act the heaviest of all */
function namedFor(act, convs, n = HEAVY_N) { return (Array.isArray(convs) ? convs : []).filter((c) => act !== 'close' || c.free === true).slice(0, n); }
const ACT_WORDS = {
  close: i18nKey('Close the windows of conversations you are not using: ten minutes after no page shows one, VibeSpace lets its history go from memory, and loads it again when you open it.'),
  end: i18nKey('The chat histories in memory are within their budget, so closing a window frees nothing now; ending a conversation you are done with lets its history go.'),
  held: i18nKey('The histories that weigh most are kept for reasons closing a window does not change (their agent keeps nothing VibeSpace can load them again from, or they are working or waiting for an answer); ending a conversation you are done with lets its history go.'),
  setting: i18nKey('«Let go of chat histories off screen» is off in Settings; turned on, a window off screen for ten minutes lets its history go from memory.'),
  service: i18nKey('The service\'s own environment keeps the release of chat histories off, so the Settings switch changes nothing and closing a window frees nothing; ending a conversation you are done with lets its history go.'),
};
const namesOf = (heavy) => (heavy || []).map((h) => h.name).join(', ').slice(0, NAMES_MAX);

/** (a) the item → { text, detail, i18n } — names only, no count of characters */
function heapItem({ used, limit, heavy = [], act = 'end', urgent = false, readAt = null } = {}) {   // `readAt` (r12372 S2): when the act was read — said, never refreshed
  const P = pctOf(used, limit), U = gb(used), L = gb(limit);
  const head = urgent
    ? { text: `VibeSpace's own memory is close to its bound: ${P}% (${U} of ${L} GB)`, key: i18nKey("VibeSpace's own memory is close to its bound: {pct}% ({used} of {limit} GB)") }
    : { text: `VibeSpace's own memory is at ${P}% of its bound (${U} of ${L} GB)`, key: i18nKey("VibeSpace's own memory is at {pct}% of its bound ({used} of {limit} GB)") };
  const params = { pct: P, used: U, limit: L };
  const lines = [], rows = [];
  const add = (key, text, p) => { lines.push(text); rows.push(p ? { key, params: p } : { key }); };
  add(i18nKey('At its bound VibeSpace stops: every page drops and the vault locks.'), 'At its bound VibeSpace stops: every page drops and the vault locks.');
  const names = namesOf(heavy);
  if (names) add(i18nKey('The conversations whose loaded histories weigh most: {names}.'), `The conversations whose loaded histories weigh most: ${names}.`, { names });
  const aw = ACT_WORDS[act] || ACT_WORDS.end;
  add(aw, aw);
  if (readAt != null) add(i18nKey('The memory and the act above were read at {time}; this item is not redrawn as they move.'), `The memory and the act above were read at ${timeOf(readAt)}; this item is not redrawn as they move.`, { time: timeOf(readAt) });   // r12372 S2
  add(i18nKey('The System window shows the figure live. This item resolves itself when the memory falls below 70%.'), 'The System window shows the figure live. This item resolves itself when the memory falls below 70%.');
  return { text: head.text, detail: lines.join('\n'), i18n: { text: { key: head.key, params }, detail: rows } };
}

/** THE MARK's documents */
function startDoc({ runId, pid, starttime = null, bootId = null, startedAt, version = null } = {}) {
  return { v: 1, runId: String(runId), pid: Number(pid) || null, starttime: Number.isFinite(Number(starttime)) && starttime != null ? Number(starttime) : null, bootId: bootId ? String(bootId) : null, startedAt: Number(startedAt) || null, version: version || null, last: null, stoppedAt: null, crashedAt: null, writtenAt: Number(startedAt) || null };
}
/** the band of a reading: 0 under ON_FRAC, 1 under URGENT_FRAC, 2 at or past it (a band crossed is written) */
const bandOf = (used, limit) => { const f = fracOf(used, limit); return f == null ? null : f >= URGENT_FRAC ? 2 : f >= ON_FRAC ? 1 : 0; };
/** r12252 (4): is this reading WORTH a write over the last LANDED one? (none landed: yes) */
function worthWriting(landed, reading, at) {
  if (!reading || !(Number(reading.heapLimit) > 0)) return false;
  if (!landed || !(Number(landed.heapLimit) > 0)) return true;
  if (Math.abs(Number(reading.heapUsed) - Number(landed.heapUsed)) >= MOVE_FRAC * Number(reading.heapLimit)) return true;
  if (bandOf(reading.heapUsed, reading.heapLimit) !== bandOf(landed.heapUsed, landed.heapLimit)) return true;
  return Number(at) - Number(landed.at) >= FLOOR_WRITE_MS;
}

/** (b) THE VERDICT on the previous run's mark → null (nothing to say) | { kind: 'unclean' | 'machine' | 'crash', runId, lastWordAt, last, near } */
function endVerdict(prev, self = {}) {
  if (!prev || typeof prev !== 'object' || !prev.runId) return null;   // no mark (a first start after the update): nothing said
  if (prev.stoppedAt) return null;   // a clean stop
  // the SAME run re-executed (the heap bound's execve at boot keeps the pid and the process start time): not an end
  if (prev.pid != null && self.pid != null && Number(prev.pid) === Number(self.pid) && prev.starttime != null && self.starttime != null
    && Number(prev.starttime) === Number(self.starttime) && (!prev.bootId || !self.bootId || prev.bootId === self.bootId)) return null;
  const last = prev.last && Number(prev.last.heapLimit) > 0 ? prev.last : null;
  const near = !!(last && fracOf(last.heapUsed, last.heapLimit) >= URGENT_FRAC);
  const lastWordAt = Number(prev.crashedAt) || Number(prev.writtenAt) || Number(prev.startedAt) || null;
  const kind = prev.crashedAt ? 'crash' : (prev.bootId && self.bootId && prev.bootId !== self.bootId ? 'machine' : 'unclean');
  return { kind, runId: String(prev.runId), lastWordAt, last, near };
}

/** (b) the item → { text, detail, i18n }; `names` the conversations of the last reading's heaviest still present (names only) */
function endItem(v, names = '') {
  const t = timeOf(v.lastWordAt);
  const head = v.kind === 'crash'
    ? { text: `VibeSpace stopped on an error of its own (${t})`, key: i18nKey('VibeSpace stopped on an error of its own ({time})') }
    : v.kind === 'machine'
      ? { text: `VibeSpace started on a machine that has restarted, or on another one (VibeSpace's last kept word: ${t})`, key: i18nKey("VibeSpace started on a machine that has restarted, or on another one (VibeSpace's last kept word: {time})") }   // r12372 S4: another boot id is a restart OR another machine (a data folder moved, a pod on another node)
      : { text: `VibeSpace did not stop cleanly (its last kept word: ${t})`, key: i18nKey('VibeSpace did not stop cleanly (its last kept word: {time})') };
  const lines = [], rows = [];
  const add = (key, text, p) => { lines.push(text); rows.push(p ? { key, params: p } : { key }); };
  if (v.last) {
    const p = { time: timeOf(v.last.at), pct: pctOf(v.last.heapUsed, v.last.heapLimit), used: gb(v.last.heapUsed), limit: gb(v.last.heapLimit) };
    if (v.near) add(i18nKey('Its last kept reading, at {time}: its own memory at {pct}% of its bound ({used} of {limit} GB), close to its bound.'), `Its last kept reading, at ${p.time}: its own memory at ${p.pct}% of its bound (${p.used} of ${p.limit} GB), close to its bound.`, p);
    else add(i18nKey('Its last kept reading, at {time}: its own memory at {pct}% of its bound ({used} of {limit} GB).'), `Its last kept reading, at ${p.time}: its own memory at ${p.pct}% of its bound (${p.used} of ${p.limit} GB).`, p);
    if (v.near && names) add(i18nKey('The conversations whose loaded histories weighed most then: {names}.'), `The conversations whose loaded histories weighed most then: ${names}.`, { names });
  } else add(i18nKey('No reading of its memory was kept before it ended.'), 'No reading of its memory was kept before it ended.');
  if (v.kind !== 'crash') add(i18nKey('VibeSpace cannot tell a stop at its memory bound from a kill by the machine: this says only what it kept.'), 'VibeSpace cannot tell a stop at its memory bound from a kill by the machine: this says only what it kept.');
  return { text: head.text, detail: lines.join('\n'), i18n: { text: { key: head.key, params: { time: t } }, detail: rows } };
}

/** THE JOURNAL's lines — ids and counts only */
const heapLine = ({ episode, used, limit, heavy = [], filed }) =>
  `[memory] the hub's heap is at ${pctOf(used, limit)}% of its bound (${gb(used)} of ${gb(limit)} GB): episode ${episode}; the heaviest loaded histories ${(heavy || []).map((h) => `${h.id} ${h.chars}`).join(', ') || 'none'} — For-you item ${filed}`;
const closeLine = ({ episode, used, limit }) => `[memory] the hub's heap is back under ${Math.round(OFF_FRAC * 100)}% of its bound (${pctOf(used, limit)}%): episode ${episode} ends`;
const endLine = (v, filed) => `[memory] the previous run ${v.runId} ended ${v.kind === 'crash' ? 'on an error of its own' : v.kind === 'machine' ? 'with the machine restarted' : 'without a clean stop'} (${v.last ? `last kept reading ${pctOf(v.last.heapUsed, v.last.heapLimit)}% at ${timeOf(v.last.at)}` : 'no reading kept'}) — For-you item ${filed}`;

module.exports = {
  FILE_HEAP_ITEM, FILE_END_ITEM, ON_FRAC, OFF_FRAC, URGENT_FRAC, OPEN_SAMPLES, CLOSE_SAMPLES, GAP_MS, HEAVY_N, MOVE_FRAC, FLOOR_WRITE_MS, HEAP_ITEM_SPAN_MS,
  ITEM_KEY, END_KEY, ACT_WORDS, episodeStep, heaviest, weighed, namedFor, actOf, heapItem, startDoc, bandOf, worthWriting, endVerdict, endItem,
  heapLine, closeLine, endLine, timeOf,
};
