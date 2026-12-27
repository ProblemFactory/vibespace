// WHEN WAS A USAGE ANSWER TOLD, AND WHOSE IS IT (lane bl-accounts, 主开发 r18190 / r18193).
//
// THE LAW: an answer that did not come from the vendor in this very ask is never dated now. The hub asks Claude Code (a running chat's
// `get_usage`, or `claude -p /usage`), and Claude Code asks the vendor. When the vendor refuses, it answers all the same, and says nothing
// of it: with the figures its own process last heard, or with the last answer it stored, up to an hour old (read in 2.1.335). The hub
// stamped both «just now», over newer figures, for the person who had pressed because the number looked wrong.
//
// HOW IT IS KNOWN (2.1.358 measured whole by 主开发, offline: work/usage-kinds-2.1.358.md; 2.1.335 read), the first that speaks:
//   1. THE PROGRAM'S STORE (usage-probe-log.js programUsageStore): it keeps the vendor's last answer there with its time. These figures,
//      stored at or after the start of this ask: the vendor's, now — on a chat as on the panel.
//   2. These figures stored BEFORE it: dated then. Under a minute old the program answers out of its store without asking: true to the
//      minute, and counted as true. Older, the vendor was asked and gave nothing.
//   3. THE LIST `limits`, which the program takes out of every old answer, with other figures than the store's: the vendor's, now (it does
//      not write a store under a minute old). With the figures of an older store: those, and nobody says that the vendor gave nothing.
//      Where the store cannot be read, the list says when, and only the week says whose.
//   4. THE TWO PLAN WINDOWS and none of the vendor's other fields: the process's own memory of its last turn. As this chat last heard them,
//      on this row: dated then.
//   5. NOT KNOWN: a true answer without the list looks exactly like an old one. So does all without it where the store cannot be read.
//      Never a false word.
//
// WHOSE A STORED FIGURE IS has to be known (r18193 (2)): every chat of the machine writes one store, under the machine's own name, whatever
// account it runs on. The hub notes, at each ask of its own, the time the store was left with and the row it was asked for. A figure nobody
// noted counts only where its week is this row's own established one and no other row's; «cannot be compared» is a no.
'use strict';
const quotaModel = require('../quota-model.js');
const usageWrite = require('../usage-cache-write.js');
const { familyOfScopedBucket } = require('../model-family.js');
const { compareWindows, windowOf } = require('../reading-lag.js');
const { parseOAuthUsage } = require('../harnesses/claude-quota.js');

const SNAPSHOT_MS = 60e3;      // the program answers out of its store, unasked, while it is younger than this
const LOOK_MS = 1000, LOOK_STEP_MS = 150;   // the store is written beside the reply, not before it: looked at again, this long at most
const STILL_OPEN_MS = 60e3;    // an ask that got no reply in time may still write the store: it stays open for this long
const TURN_MS = 5000;          // one row's ask over the shared store waits this long at most for another row's to be answered
const ONE_LOOK_MS = 1000;      // a file that does not answer (a network home) is not read: no press waits for it
const SAME_RESET_SEC = 120;    // the panel prints a reset to the minute
const ROUNDED = 0.0005, PRINTED = 0.0101;   // the same percent: told twice by one program; printed whole by the panel
const NOTES_MAX = 64;
const LENGTH_SEC = { '5h': 5 * 3600, '7d': 7 * 86400 };

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
/** a reading's windows → { '5h': {u: 0..1, reset: s}, '7d', 'cap:<name>' } */
function windowsOf(r) {
  const out = {}, put = (id, b) => { if (b && typeof b === 'object' && b.utilization != null) out[id] = { u: num(b.utilization), reset: num(b.resetsAt) }; };
  put('5h', r && r.fiveHour); put('7d', r && r.sevenDay);
  for (const s of (r && Array.isArray(r.scopedWeekly) ? r.scopedWeekly : [])) if (s && s.name) put('cap:' + String(s.name).toLowerCase(), s);
  return out;
}
const full = (u) => Math.min(1, u);   // the panel's reader holds 104 % used at 100, the store states it
const sameWindow = (a, b, by) => !!a && !!b && Math.abs(full(a.u) - full(b.u)) <= by && (a.reset && b.reset ? Math.abs(a.reset - b.reset) <= SAME_RESET_SEC : true);
/** are these the same figures: every plan window of `a` stands in `b` alike, and every cap both state (at least one plan window) */
function sameFigures(a, b, by = ROUNDED, nowMs = Date.now()) {
  const x = windowsOf(a), y = windowsOf(b), ids = Object.keys(x);
  const over = (id) => !!y[id] && y[id].reset > 0 && y[id].reset * 1000 <= nowMs && x[id].u <= PRINTED;   // the window it stated has ended since: printed as empty, it says nothing of when
  return ids.some((id) => LENGTH_SEC[id] && y[id] && !over(id)) && ids.every((id) => (y[id] ? over(id) || sameWindow(x[id], y[id], by) : !LENGTH_SEC[id]));
}
/** does the reply hold the two plan windows (and the caps the program adds) and none of the vendor's other fields: the process's own memory */
const ownMemoryShape = (rl) => !!rl && typeof rl === 'object' && Object.keys(rl).every((k) => k === 'five_hour' || k === 'seven_day' || k === 'model_scoped');
/** WHAT A CONVERSATION LAST HEARD, each window with its time and the row it was filed on: the memory after one more report of its stream */
function heardAfter(had, reading, key, at) {
  const out = { ...(had || {}) };
  for (const [id, w] of Object.entries(windowsOf(reading))) out[id] = { ...w, at, key };
  return out;
}
/** when did this conversation hear these plan windows, on one of `ids` → the oldest of their times · 0 = not all of them · null = one of them
 *  on another row (a conversation that was moved: its program still holds the figures of the row it left) */
function heardAt(reading, heard, ids) {
  let at;
  for (const [id, w] of Object.entries(windowsOf(reading))) {
    if (!LENGTH_SEC[id]) continue;
    const h = heard && heard[id], same = sameWindow(w, h, PRINTED);
    if (same && !ids.includes(h.key)) return null;
    at = !same || at === 0 ? 0 : at ? Math.min(at, h.at) : h.at;
  }
  return at || 0;
}
/** is a window of unknown time AHEAD of the stored one: more used in the same window, or a later one once the stored one has ended (the
 *  status line's rule, data/bin/vibespace-usage aheadOf: row B-168d). `fell` = a reading showed this very window fall (a reset the vendor
 *  gave early): more used there is the figure of before it */
function aheadOf(w, stored, nowMs, fell = false) {
  if (!(w.reset * 1000 > nowMs)) return false;
  if (!stored) return true;
  if (!stored.reset) return w.u >= stored.u;
  return Math.abs(w.reset - stored.reset) <= 3600 ? !fell && w.u > stored.u + ROUNDED : w.reset > stored.reset && stored.reset * 1000 <= nowMs;
}
/** a window's name in the file (quota-model's lanes): 'plan:5h', 'plan:7d', a cap's own */
const laneOf = (id, obj) => (LENGTH_SEC[id] ? 'plan:' + id : quotaModel.laneOfBucket(obj, 'scoped', id.slice(4)));
/** THE TIMES A FIGURE OF UNKNOWN TIME MAY CARRY: only what is ahead of the stored window was heard after it, and takes that one's time and a
 *  moment; with nothing stored of it, the start of its window. → { window: ms }, empty = nothing to write */
function laterThan(reading, stored, nowMs) {
  const have = windowsOf(stored), out = {};
  const file = stored && typeof stored === 'object' ? stored : {};
  const bucket = (id) => (id === '5h' ? file.fiveHour : id === '7d' ? file.sevenDay : (file.scopedWeekly || []).find((s) => s && 'cap:' + String(s.name).toLowerCase() === id));
  for (const [id, w] of Object.entries(windowsOf(reading))) {
    if (!aheadOf(w, have[id], nowMs, !!(file.fellAt && file.fellAt[laneOf(id, file)]))) continue;
    const was = have[id] ? quotaModel.bucketInstant(bucket(id), { scopedAt: id.startsWith('cap:') ? file.scopedFetchedAt : null, fileAt: file.fetchedAt }) : null;
    out[id] = was ? Math.min(nowMs, was + 1) : Math.min(nowMs, Math.max(1, (w.reset - (LENGTH_SEC[id] || LENGTH_SEC['7d'])) * 1000));
  }
  return out;
}

/**
 * THE HUB'S OWN ASKS over the program's store, and the judge of each answer.
 * @param look       (dir|null, was, glance) → Promise<{at, utilization, none} | null>  the program's store (usage-probe-log.js programUsageStore; at 0 = none, `none` = there is no such file, null = not read;
 *                   `was` = the look before: the same file is not read twice, and is answered by `was` itself; `glance` = only whether it is another file by now)
 * @param windows    (row) → { row: its established window }, of that row's harness alone
 * @param ownIds     (row) → the rows that are the same account
 */
function createUsageAsks({ look, windows = () => ({}), ownIds = (k) => [k], now = Date.now, lookMs = LOOK_MS, stillOpenMs = STILL_OPEN_MS, turnMs = TURN_MS, oneLookMs = ONE_LOOK_MS, stepMs = LOOK_STEP_MS }) {
  const notes = new Map();   // the time the shared store was left with → { key: the row it was asked for, kept: was that figure written }
  const open = new Set();
  let last = null;   // the shared settings file as it was last read: unchanged since, it is not read again before the next ask
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  async function lookSafe(dir, was = null, glance = false) {
    let t = null;
    try { return (await Promise.race([look(dir, was, glance), new Promise((r) => { t = setTimeout(() => r(null), oneLookMs); })])) || null; } catch { return null; } finally { clearTimeout(t); }
  }
  /** the asks of other accounts that are still open: a row of the same account asks for the same figures */
  function othersOf(key) { let mine = [key]; try { mine = [key, ...ownIds(key)]; } catch { } return () => [...open].filter((o) => !mine.includes(o.key)); }
  /** ONE ACCOUNT'S ASK AT A TIME over the shared store, so that what it was left with is that account's beyond doubt («refresh all» starts its
   *  rows 1.5 s apart): a wait before the ask, never one ask more. → null = go now | Promise<true> once the turn is had | Promise<false> where it
   *  is not: another's ask is still open after `turnMs`, or got no reply and may still write the store (that is not waited for). An answer to
   *  an ask put then can be nobody's: a row with a road of its own takes that one (主开发 r18256 (1)) */
  function turn(key) {
    const others = othersOf(key), until = now() + turnMs;
    return others().length ? (async () => { while (others().length && !others().some((o) => o.lost) && now() < until) await pause(stepMs); return !others().length; })() : null;
  }
  /** in the same turn the question is put; `dir` = a folder of the row's own (the panel's), whose store nobody else writes */
  function begin(key, { dir = null } = {}) {
    const ask = { key, dir, t0: now(), before: lookSafe(dir, dir ? null : last), alone: true };
    if (!dir) { for (const o of othersOf(key)()) { o.alone = false; ask.alone = false; } open.add(ask); }
    return ask;
  }
  /** no reply came in time: the chat may still write the store, so whoever asks next is not alone with it until its program has surely ended */
  function lost(ask) { ask.lost = true; const t = setTimeout(() => open.delete(ask), stillOpenMs); if (t && t.unref) t.unref(); }
  /** it is over without a figure (a program that has ended, a reply that states none, a question never put): nothing will be written for it */
  function ended(ask) { open.delete(ask); }
  let stood = false;   // has a look ever found the shared settings file: one that is gone since then is a home that fails, not a program without a store
  /** the store after the reply → { read: is it known what the store holds, seen: …from a file that is there, hit: the store holding these figures |
   *  null }: stored since the ask, or else, when the look ends, as it stands or as it stood before the ask. A chat goes on, and may still write
   *  it; the panel has ended (`once`); where there is no file, nothing is waited for. That file is large and every program here writes it: after
   *  the first look it is only glanced at, and read again where it moved, once at its first move and once as the wait ends */
  const noFile = (s) => !s || s.none === true;
  async function storeAfter(ask, reading, by, once) {
    const until = now() + (once ? 0 : lookMs), was = await ask.before, holds = (s) => !!s && s.at > 0 && sameFigures(reading, parseOAuthUsage(s.utilization), by, now());
    const readAt = async (s0) => { const s = await lookSafe(ask.dir, s0); if (!ask.dir) { if (!(noFile(s) && noFile(was))) stood = true; if (!noFile(s)) last = s; } return s; };
    let s = await readAt(was), again = false;
    while (!(holds(s) && s.at >= ask.t0) && now() < until && !(noFile(s) && noFile(was))) {
      await pause(stepMs);
      const g = await lookSafe(ask.dir, s, true);
      if (!g || g === s || (again && now() < until)) continue;   // not another file than the one read; or that one look is spent, and the last comes as the wait ends
      again = true; s = (await readAt(s)) || s;
    }
    const seen = !noFile(s) || !noFile(was);
    return { read: seen || (!stood && !!s && !!was), seen, hit: holds(s) ? s : holds(was) ? was : null };
  }
  /** what the week of these figures says: 'ours' = the established one of this row (or of a row that is the same account) and no other's ·
   *  'another' = another row's, where this one has its own and it is not that · null = nothing that is certain. A row with no week of its own
   *  is not contradicted by another row that stands on this one (主开发 r18256 (3)): rows bought in one minute share theirs */
  function weekSays(key, reading) {
    let all = {}; try { all = windows(key) || {}; } catch { all = {}; }
    const week = windowOf(reading), mine = [key, ...ownIds(key)], says = (k) => (all[k] ? compareWindows(week, all[k]) : null);
    const own = mine.some((k) => says(k) === 'agree'), other = Object.keys(all).some((k) => !mine.includes(k) && says(k) === 'agree');
    return own ? (other ? null : 'ours') : other && mine.some((k) => says(k) === 'differ') ? 'another' : null;
  }
  /** is a figure stored at `at` this row's: what the hub noted of that time; what this ask alone can have left (a terminal of the person may
   *  have asked in the same seconds: never against its week); else the week */
  function isOurs(ask, at, reading) {
    if (ask.dir) return true;   // the row's own folder, written new for this read
    const n = notes.get(at);
    if (n && n.key !== ask.key && !ownIds(ask.key).includes(n.key)) return false;
    // a figure that was refused when it was new (the row's week has moved, or the login is another) is this row's for as long as the program hands it
    // on unasked, and is refused again there. As an OLD answer it would be laid down past those checks: then the week alone can say it
    if (n && (n.kept || at > ask.t0 - SNAPSHOT_MS)) return true;
    const week = weekSays(ask.key, reading);
    return week === 'ours' || (week === null && at >= ask.t0 && ask.alone);
  }
  /**
   * → { kind, at, ours, store, unsure }. `kind`: 'vendor' (at = ms, 0 = now: asked in this very ask) · 'old' (at = when it was told) · 'unknown'.
   * `ours` false = the figure is another row's, or nobody can say: a vendor's figure of now that is not ours ends the press like an old answer
   * (主开发 r18256 (2)): the vendor was asked, once. `store` = the store's time, for `note`. `unsure` = an old figure that may have been told anew.
   * Never rejects: what cannot be judged is not known
   * `raw` = the chat's verbatim reply (null = the panel, a fresh process: it holds nothing of its own); `heard` = what the chat last heard,
   * `rows` = the rows it may have heard it on.
   */
  const tell = (ask, answer) => judge(ask, answer).catch(() => ({ kind: 'unknown', at: 0, ours: false, store: 0 })).finally(() => open.delete(ask));
  async function judge(ask, { reading, raw = null, heard = null, rows = [ask.key] }) {
    const panel = raw === null, { read, seen, hit } = await storeAfter(ask, reading, panel ? PRINTED : ROUNDED, panel);
    if (hit) {
      const ours = isOurs(ask, hit.at, reading);
      if (hit.at >= ask.t0) return { kind: 'vendor', at: 0, ours, store: hit.at };
      return { kind: hit.at > ask.t0 - SNAPSHOT_MS ? 'vendor' : 'old', at: hit.at, ours, store: hit.at, unsure: limitsIn(raw) };   // the list beside an older store: told anew with the same figures, or so it seems
    }
    // the panel is a fresh process: a figure that is not the store's is the vendor's (a row's own folder was seeded with none). It has just written
    // that store, so where no file is seen, the hub looks in another place than the program: nothing is known. A chat's list says when; whose it
    // is, where the store could not be read, the week alone (another row's ask may have left it there half a minute ago)
    if (panel ? ask.dir || seen : limitsIn(raw)) return { kind: 'vendor', at: 0, ours: panel || read || weekSays(ask.key, reading) === 'ours', store: 0 };
    const own = !panel && ownMemoryShape(raw.rate_limits), when = own ? heardAt(reading, heard, rows) : 0, at = read && when ? when : 0;
    return { kind: at ? 'old' : 'unknown', at, ours: when > 0 || (when !== null && weekSays(ask.key, reading) === 'ours'), store: 0 };   // heard here, on this row; else the week alone can say it (after a restart nobody knows what the conversation heard)
  }
  /** a vendor's figure that is this row's (`told.ours`): the store's time is this row's from now on. `kept` = it was written, too */
  function note(ask, told, kept = false) {
    const n = notes.get(told.store);
    if (ask.dir || !told.store || (n && (n.kept || !kept))) return;
    notes.set(told.store, { key: ask.key, kept });
    if (notes.size > NOTES_MAX) notes.delete(notes.keys().next().value);
  }
  return { turn, begin, lost, ended, tell, note };
}
const limitsIn = (raw) => !!(raw && raw.rate_limits && Array.isArray(raw.rate_limits.limits));

/**
 * AN OLD ANSWER IS WRITTEN AS WHAT IT IS: each window with its own time, over nothing newer (the merge), and it states no lane — it settles
 * no claim of a reset, counts for no «no 5-hour limit» (`oldAnswer`), retires no cap and is told to no pool. A refused window it leaves as it
 * is where it was told before the refusal; told after it, it is the vendor's later word, and stands. `reading` null = nobody can
 * say it is this row's: nothing is written. `at` = the figures' time, 0 = not known. `unsure` = the vendor may have told them anew.
 * → { kind: 'known' | 'unsure' | 'unknown', at }: what a person may be told, and the time of the figure the row SHOWS now (0 = not known, or
 * none): the vendor gave nothing new · nothing certainly new came, ours stays · the figure shown is one of unknown time
 */
function writeOldAnswer({ cacheDir, key, reading, at = 0, unsure = false, nowMs = Date.now() }) {
  let file = null;
  try { file = usageWrite.baseOf(cacheDir, key); } catch { return { kind: 'unsure', at: 0 }; }   // the look the first write below stands on (B-574d U2a); its file cannot be read now: nothing goes over it
  const times = !reading ? {} : at ? Object.fromEntries(Object.keys(windowsOf(reading)).map((id) => [id, at])) : laterThan(reading, file, nowMs);
  for (const when of [...new Set(Object.values(times))].sort((a, b) => a - b)) {
    const obj = { ...(file || {}), source: reading.source, fetchedAt: when };
    for (const k of ['fiveHour', 'sevenDay', 'limits', 'corroborated', 'scopedFetchedAt']) delete obj[k];
    if (times['5h'] === when) obj.fiveHour = reading.fiveHour;
    if (times['7d'] === when) obj.sevenDay = reading.sevenDay;
    obj.scopedWeekly = (reading.scopedWeekly || []).filter((s) => s && times['cap:' + String(s.name).toLowerCase()] === when);
    if (obj.scopedWeekly.length) obj.scopedFetchedAt = when; else if (file && file.scopedFetchedAt) obj.scopedFetchedAt = file.scopedFetchedAt;   // no cap stated: the row's caps keep their time
    if (!at) obj.undatedAt = { ...((file && file.undatedAt) || {}), ...Object.fromEntries(Object.keys(times).filter((id) => times[id] === when).map((id) => [laneOf(id, reading), when])) };   // nobody knows since when: quota-model undatedLanes
    const dates = at ? Object.keys(times).map((id) => laneOf(id, reading)) : [];   // the same number with a known time ends «not known since when»
    const w = usageWrite.writeCacheObject({ cacheDir, key, obj, measuredAt: when, source: reading.source, familyOf: familyOfScopedBucket, backend: 'claude', stated: [], dates, oldAnswer: true });
    if (w.ok) file = w.object || file;
  }
  const undated = quotaModel.isUndated(file, 'plan');   // what the person is told of is the plan's figure
  return { kind: undated ? 'unknown' : reading && at && !unsure ? 'known' : 'unsure', at: undated ? 0 : num(file && file.fetchedAt) };
}

/** what an old answer brought, for the log and the record (English: a person reads the kind in the page's words, account-wall-words) */
const OLD_ANSWER_WHY = Object.freeze({
  known: 'the vendor gave the program no new figure: it answered with one it already held',
  unsure: 'the program answered with a figure nobody can say is new, or this account\'s',
  unknown: 'the program answered with a figure of unknown time',
});

module.exports = { createUsageAsks, writeOldAnswer, sameFigures, heardAfter, heardAt, laterThan, ownMemoryShape, OLD_ANSWER_WHY, SNAPSHOT_MS };
