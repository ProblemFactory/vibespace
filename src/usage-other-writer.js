'use strict';
/**
 * WHAT OF ANOTHER WRITER'S TEXT ENTERS A READING THE HUB HOLDS (row B-574d U2a, 主开发 r16082 / r18249 / r18497). PURE.
 *
 * An account's reading file has two writers: this hub, and the shipped status line (data/bin/vibespace-usage) in each terminal's own
 * process. The status line reads the file, lays the windows it rendered over what it read and replaces the file. Where the hub wrote
 * between that read and that replace, or could not write at all, the text it leaves holds the hub's OLDER words beside its own new
 * ones: «paid overage in use», told two seconds before, would be gone. So its text is no reading of its own, it is one event:
 *  - it says everything the hub holds, and more ⇒ it is taken WHOLE, byte for byte (nearly always: it read what the hub last wrote);
 *  - else only what it STATED enters: a window with its own stamp newer than the hub's last word on it, and its own bookkeeping.
 *    Overage, spend, credits, an identity and every other field are the hub's own words, whatever that text carries.
 *    ONE EXCEPTION: paid overage dated LATER than the held one is no older copy, for no status line ever states it: a second hub on this folder heard it
 *    from the vendor (on a file that a status line wrote last, its report keeps that name), and what is newer is the account's.
 * A REMOVAL AND A LOWERING BY THE HUB ARE WORDS TOO (`wordsAfter`): a wall that was taken back does not return with an older text.
 * A STAMP AHEAD OF THE CLOCK IS NO WORD against another figure, on either side (`past`; the status line's own rule): the clock ran fast when the hub wrote, and was set right.
 * Were it one, every newer figure of a terminal would be refused, and written over, until the clock has caught up.
 * ANY OTHER HAND'S TEXT (a person's, another program's: `byStatusLine` says no) IS BELIEVED WHOLE, as ever: nothing is known of what it had read. But where
 * the hub's own text still waits for the disk (`waits`), nobody can have read it there, and that text too is judged as an event.
 */
const QM = require('./quota-model.js');

const pos = (v) => (Number(v) > 0 ? Number(v) : 0);
/** an instant the hub holds, as far as the clock has come: one ahead of it counts for nothing */
const past = (v, now) => (pos(v) > now ? 0 : pos(v));
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** what the status line writes itself; every other field it carries from the file it read */
const ITS_OWN = new Set(['fiveHour', 'sevenDay', 'scopedWeekly', 'limits', 'fetchedAt', 'source', 'overallStatus', 'corroborated', 'fiveHourAbsent', 'fiveHourAbsentWitnesses', 'windowChangeUnsaid', 'heldFiveHour', 'startedAgain']);
const FIVE = 'plan:5h', WEEK = 'plan:7d';
const lower = (s) => String(s || '').toLowerCase();

/** two values say the same, whatever the order of their fields */
function same(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!isObj(a) || !isObj(b)) return false;
  const ka = Object.keys(a).filter((k) => a[k] !== undefined), kb = Object.keys(b).filter((k) => b[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => same(a[k], b[k]));
}
const lanesOf = (o) => { try { return new Map(QM.lanesOfReading(o).map((l) => [l.lane, l])); } catch { return new Map(); } };
/** one figure of one instant, however the text spells it (the typed limit's window, or the bucket the status line leaves in its place) */
const sameFigure = (a, b) => (a.usedPct == null || b.usedPct == null ? a.usedPct == b.usedPct : Math.abs(a.usedPct - b.usedPct) < 1e-6) && ['resetsAt', 'refusedAt', 'statedAt', 'guessedAt'].every((k) => (a[k] || null) === (b[k] || null));
/** a limit no status line measures: neither the plan's nor a model's */
const others = (o) => (Array.isArray(o && o.limits) ? o.limits : []).filter((l) => l && l.limitId !== 'plan' && l.scope !== 'model');

const overRow = (o) => others(o).find((l) => l.scope === 'overage') || null;
/** when paid overage was last stated: its own time, else its row's among the limits */
const overageAt = (o) => (isObj(o && o.overage) ? pos(o.overage.asOf) || pos((overRow(o) || {}).fetchedAt) : 0);
/** THE HUB'S WORDS THAT A TEXT DOES NOT SHOW → lane → the instant of the figure it last took away or lowered, after the hub put `next` in the place of `prev`: that
 *  figure and every older one stay out, and one heard after it (while the hub was at it, too) is newer than both */
function wordsAfter(words, prev, next, now, { replace = false } = {}) {
  const a = lanesOf(prev), b = lanesOf(next), out = new Map(words || []), own = replace ? 0 : past(next && next.fetchedAt, now);   // a window that a full reading no longer lists is gone since THAT reading, which is the vendor's word; a take-back and a repair (`replace`) end with the figure
  for (const [lane, l] of a) { const n = b.get(lane); if (!n || pos(n.at) < pos(l.at)) out.set(lane, Math.max(past(out.get(lane), now), past(l.at, now) || now, n ? 0 : own)); }
  for (const [lane, l] of b) if (out.has(lane) && pos(l.at) > out.get(lane)) out.delete(lane);   // a newer figure is the word now
  const was = overageAt(prev), is = overageAt(next);   // …and paid overage, by its own time: taken away with a reading that was another account's, it does not return
  if (is < was) out.set('overage', Math.max(past(out.get('overage'), now), past(was, now) || now)); else if (out.has('overage') && is > out.get('overage')) out.delete('overage');
  return out;
}

/** did the status line leave this text? Whatever that tool writes has a window it dated by `asOf` alone (one the hub wrote carries `measuredAt`), or a five-hour figure it
 *  kept beside, by its own name; and a change it saw it leaves unsaid. The name in `source` and the witness rows are NO sign of it: a second hub's report leaves the one as it met
 *  it and moves the others, and two hubs that took each other for the status line went on writing over each other */
function byStatusLine(held, text) {
  const its = (b) => isObj(b) && pos(b.asOf) > 0 && !pos(b.measuredAt);
  return its(text.fiveHour) || its(text.sevenDay) || (Array.isArray(text.scopedWeekly) && text.scopedWeekly.some(its))
    || (isObj(text.heldFiveHour) && text.heldFiveHour.by === 'statusline' && !same(text.heldFiveHour, held.heldFiveHour))
    || (isObj(text.windowChangeUnsaid) && !same(text.windowChangeUnsaid, held.windowChangeUnsaid));
}
/** paid overage that this text says and the hub has not heard: stated later than the held one, or than the one it took away, and not ahead of the clock */
function newerOverage(held, text, now, words) {
  const at = pos(isObj(text.overage) && text.overage.asOf);
  return at > Math.max(past(overageAt(held), now), past(words && words.get('overage'), now)) && at <= now;
}

/** what the hub holds and `text` does not say → the names of it, [] = `text` says it all */
function missingIn(held, text, { words = null, said = null, now = Date.now() } = {}) {
  const out = [], h = lanesOf(held), t = lanesOf(text), w = words || new Map(), its = newerOverage(held, text, now, w), kept = (l) => !(its && l.scope === 'overage'), at = (l) => past(l && l.at, now);
  for (const k of new Set([...Object.keys(held), ...Object.keys(text)])) if (!ITS_OWN.has(k) && !same(held[k], text[k]) && !(its && k === 'overage')) out.push(k);
  const ho = others(held).filter(kept), to = others(text).filter(kept);
  if (ho.length !== to.length || !ho.every((l) => to.some((x) => x.limitId === l.limitId && same(x, l)))) out.push('limits');
  const absentT = past(text.fiveHourAbsent, now), absentH = past(held.fiveHourAbsent, now), lastFive = Math.max(at(h.get(FIVE)), past(w.get(FIVE), now), absentH);
  for (const [lane, l] of h) {
    const x = t.get(lane);
    if (!x) { if (!(lane === FIVE && absentT > lastFive)) out.push(lane); } else if (at(x) < at(l) || (pos(x.at) === pos(l.at) && !sameFigure(x, l))) out.push(lane);
  }
  for (const [lane, x] of t) if ((w.has(lane) && past(w.get(lane), now) >= pos(x.at)) || (lane === FIVE && absentH && absentH >= pos(x.at))) out.push(lane);   // taken back since, or known to have no such window
  if (pos(held.fiveHourAbsent) && !absentT && !(t.has(FIVE) && pos(t.get(FIVE).at) > absentH)) out.push('fiveHourAbsent');
  if (past(held.fetchedAt, now) > past(text.fetchedAt, now)) out.push('fetchedAt');
  if (isObj(text.windowChangeUnsaid) && said && same(text.windowChangeUnsaid, said)) out.push('windowChangeUnsaid');
  if (isObj(held.heldFiveHour) && !isObj(text.heldFiveHour) && !(t.has(FIVE) && pos(t.get(FIVE).at) > lastFive)) out.push('heldFiveHour');   // a figure of the account's own ends the one held beside it
  if (!same(held.startedAgain, text.startedAgain)) out.push('startedAgain');
  return [...new Set(out)];
}

/** the text the status line would have written had it read what the hub holds */
function laidOver(held, text, { words = null, said = null, now = Date.now() } = {}) {
  const h = lanesOf(held), t = lanesOf(text), w = words || new Map(), out = { ...held }, took = [];
  const lastWord = (lane) => Math.max(past(h.get(lane) && h.get(lane).at, now), past(w.get(lane), now), lane === FIVE ? past(held.fiveHourAbsent, now) : 0);
  const newer = (lane) => { const x = t.get(lane), at = pos(x && x.at); return at > lastWord(lane) && at <= now; };   // a stamp ahead of the clock is no word
  const dated = (field, lane) => { const b = out[field], l = h.get(lane); if (isObj(b) && !pos(b.measuredAt) && !pos(b.asOf) && pos(l && l.at)) out[field] = { ...b, measuredAt: l.at }; };   // a figure that is carried keeps its own time once the file's moves
  const hubs = (b) => (pos(b.measuredAt) || !pos(b.asOf) ? b : { ...b, measuredAt: pos(b.asOf) });   // from here on it is in a text of the hub's: dated as the hub dates one, so another hub does not take that text for the status line's
  const fiveBefore = lastWord(FIVE), gone = pos(text.fiveHourAbsent) > fiveBefore && pos(text.fiveHourAbsent) <= now;
  if (newer(FIVE) && isObj(text.fiveHour)) { out.fiveHour = hubs(text.fiveHour); delete out.fiveHourAbsent; delete out.heldFiveHour; took.push(FIVE); } else if (gone) { delete out.fiveHour; out.fiveHourAbsent = text.fiveHourAbsent; took.push(FIVE); }
  if (newer(WEEK) && isObj(text.sevenDay)) { out.sevenDay = hubs(text.sevenDay); took.push(WEEK); }
  const plan = took.length > 0, caps = [];
  if (plan) { if (!took.includes(FIVE)) dated('fiveHour', FIVE); if (!took.includes(WEEK)) dated('sevenDay', WEEK); }
  for (const [lane, l] of t) {
    if (lane === FIVE || lane === WEEK || !newer(lane)) continue;
    const row = (Array.isArray(text.scopedWeekly) ? text.scopedWeekly : []).find((s) => s && lower(s.name) === lower(l.name));
    if (row) { caps.push(hubs(row)); took.push(lane); }
  }
  const named = (s) => caps.some((c) => lower(c.name) === lower(s && s.name));
  if (caps.length) out.scopedWeekly = [...(Array.isArray(held.scopedWeekly) ? held.scopedWeekly : []).filter((s) => !named(s)), ...caps];
  if (took.length && Array.isArray(held.limits)) out.limits = held.limits.filter((l) => !l || !((l.limitId === 'plan' && plan) || (l.scope === 'model' && named(l))));   // the measured ones are read back from the figures above, as in the tool
  if (newerOverage(held, text, now, w)) {   // a second hub's word (above): the field, and its row among the limits
    out.overage = text.overage; took.push('overage'); const row = overRow(text);
    if (Array.isArray(out.limits)) out.limits = [...out.limits.filter((l) => !l || l.scope !== 'overage'), ...(row ? [row] : [])];
  }
  // its bookkeeping, each part by its own time
  const mark = text.windowChangeUnsaid;
  if (isObj(mark) && took.includes(FIVE) && pos(mark.at) > fiveBefore && !(said && same(mark, said))) out.windowChangeUnsaid = mark;
  const beside = text.heldFiveHour;
  if (isObj(beside) && !took.includes(FIVE) && pos(beside.at) > Math.max(fiveBefore, past(held.heldFiveHour && held.heldFiveHour.at, now))) out.heldFiveHour = beside;
  const seen = { ...(isObj(held.fiveHourAbsentWitnesses) ? held.fiveHourAbsentWitnesses : {}) };
  let more = false;
  for (const [who, x] of Object.entries(isObj(text.fiveHourAbsentWitnesses) ? text.fiveHourAbsentWitnesses : {})) if (isObj(x) && pos(x.at) > Math.max(fiveBefore, past(seen[who] && seen[who].at, now))) { seen[who] = x; more = true; }
  if (more) out.fiveHourAbsentWitnesses = seen;
  if (took.some((x) => x !== 'overage')) {
    delete out.corroborated;   // a verdict on another reading
    const open = (b) => (isObj(b) && !(pos(b.resetsAt) && pos(b.resetsAt) * 1000 <= now) ? b : null);
    out.overallStatus = [open(out.fiveHour), open(out.sevenDay)].some((b) => b && (b.status === 'limited' || b.utilization >= 1)) ? 'limited' : 'allowed';
  }
  // the file's own time and the producer it names: the later text's; behind it, moved by one ms where a window moved (the tool's own rule)
  if (past(text.fetchedAt, now) > past(held.fetchedAt, now)) { out.fetchedAt = text.fetchedAt; if (text.source !== undefined) out.source = text.source; } else if (took.some((x) => x !== 'overage') && pos(held.fetchedAt)) out.fetchedAt = Math.min(pos(held.fetchedAt) + 1, Math.max(now, pos(held.fetchedAt)));
  return { obj: out, took };
}

/** ONE TEXT OF ANOTHER WRITER, MET. `held` = what the hub holds (parsed), `text` = what the disk has (parsed), `words` = wordsAfter's, `said` = the last
 *  unsaid change that was said, `waits` = what the hub holds is not in the file yet → { whole: true } it says all the hub holds: take it as it is · { whole: false, obj, took, missing } what the hub holds from now on */
function enter(held, text, opts = {}) {
  if (!isObj(held) || !isObj(text) || !(opts.waits || byStatusLine(held, text))) return { whole: true };
  const missing = missingIn(held, text, opts);
  return missing.length ? { whole: false, missing, ...laidOver(held, text, opts) } : { whole: true };
}

/** A FILE NOBODY HERE HAD READ WHEN THE HUB MADE ITS FIRST READING OF THAT ACCOUNT (a folder that came later, and refused the write before): the file is the BASE,
 *  whole, and the reading that waited is laid over it: every word of the hub's stands, of a window the later of the two (never one the hub took back since) */
function onBase(base, said, { words = null, now = Date.now() } = {}) {
  const b = lanesOf(base), s = lanesOf(said), w = words || new Map(), out = { ...base, ...said };
  const raw = (lanes, o, lane) => (lanes.has(lane) ? pos(lanes.get(lane).at) || pos(o.fetchedAt) : 0);   // a harness whose figures carry no time of their own: its text's
  const atOf = (lanes, o, lane) => (lanes === s ? Math.min(raw(s, o, lane), now) : past(raw(lanes, o, lane), now));   // ahead of the clock: the file's is no word against ours, and ours was measured by now at the latest
  const ended = (lane) => Math.max(past(w.get(lane), now), lane === FIVE ? past(said.fiveHourAbsent, now) : 0);
  const stands = (lane) => b.has(lane) && (!s.has(lane) && !ended(lane) ? true : atOf(b, base, lane) > Math.max(atOf(s, said, lane), ended(lane)));   // what the file alone has stays, whatever its stamp
  const dated = (row, lane) => (pos(row.measuredAt) || pos(row.asOf) || !pos(b.get(lane).at) ? row : { ...row, measuredAt: b.get(lane).at });   // it keeps its own time once the file's moves
  for (const [field, lane] of [['fiveHour', FIVE], ['sevenDay', WEEK]]) if (stands(lane) && isObj(base[field])) out[field] = dated(base[field], lane); else if (!isObj(said[field])) delete out[field];
  // «no five-hour limit» and a five-hour figure: the later of the two
  const none = Math.max(past(base.fiveHourAbsent, now), past(said.fiveHourAbsent, now)), off = none > 0 && none >= (isObj(out.fiveHour) ? Math.max(atOf(s, said, FIVE), stands(FIVE) ? atOf(b, base, FIVE) : 0) : 0);
  if (off) { delete out.fiveHour; out.fiveHourAbsent = none; } else delete out.fiveHourAbsent;
  const caps = (o, keep) => (Array.isArray(o.scopedWeekly) ? o.scopedWeekly : []).map((r) => [r, QM.laneOfBucket(o, 'scoped', r && r.name)]).filter(([r, lane]) => r && keep(lane));
  if (Array.isArray(base.scopedWeekly) || Array.isArray(said.scopedWeekly)) out.scopedWeekly = [...caps(base, stands).map(([r, lane]) => dated(r, lane)), ...caps(said, (lane) => !stands(lane)).map(([r]) => r)];
  // the typed limits, all of them, where the hub wrote both; the status line leaves the measured ones to the figures above
  const byHub = (o) => Array.isArray(o.limits) && !byStatusLine({}, o);
  const typed = byHub(base) && byHub(said) ? [QM.withoutLanes({ limits: base.limits }, [...b.keys()].filter((l) => !stands(l))), { limits: said.limits }] : [{ limits: others(base) }, { limits: others(said) }];
  if (Array.isArray(base.limits) || Array.isArray(said.limits)) { const m = QM.mergeLimitSets(...typed); out.limits = (off ? QM.withoutLanes(m, [FIVE]) : m).limits; }
  for (const k of ['undatedAt', 'fellAt']) if (isObj(base[k]) && isObj(said[k])) out[k] = { ...base[k], ...said[k] };   // by lane, and each ends with its own figure
  if (past(base.fetchedAt, now) > past(said.fetchedAt, now)) { out.fetchedAt = base.fetchedAt; if (base.source !== undefined) out.source = base.source; }
  return out;
}

module.exports = { enter, missingIn, laidOver, wordsAfter, onBase, same, ITS_OWN };
