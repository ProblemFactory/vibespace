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
 * A REMOVAL AND A LOWERING BY THE HUB ARE WORDS TOO (`wordsAfter`): a wall that was taken back does not return with an older text.
 */
const QM = require('./quota-model.js');

const pos = (v) => (Number(v) > 0 ? Number(v) : 0);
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

/** THE HUB'S WORDS THAT A TEXT DOES NOT SHOW → lane → the instant of its last removal or lowering, after the hub put `next` in the place of `prev` */
function wordsAfter(words, prev, next, now) {
  const a = lanesOf(prev), b = lanesOf(next), out = new Map(words || []);
  for (const [lane, l] of a) { const n = b.get(lane); if (!n || pos(n.at) < pos(l.at)) out.set(lane, now); }
  for (const [lane, l] of b) if (out.has(lane) && pos(l.at) > out.get(lane)) out.delete(lane);   // a newer figure is the word now
  return out;
}

/** what the hub holds and `text` does not say → the names of it, [] = `text` says it all */
function missingIn(held, text, { words = null, said = null } = {}) {
  const out = [], h = lanesOf(held), t = lanesOf(text), w = words || new Map();
  for (const k of new Set([...Object.keys(held), ...Object.keys(text)])) if (!ITS_OWN.has(k) && !same(held[k], text[k])) out.push(k);
  const ho = others(held), to = others(text);
  if (ho.length !== to.length || !ho.every((l) => to.some((x) => x.limitId === l.limitId && same(x, l)))) out.push('limits');
  const absentT = pos(text.fiveHourAbsent), absentH = pos(held.fiveHourAbsent), lastFive = Math.max(pos(h.get(FIVE) && h.get(FIVE).at), pos(w.get(FIVE)), absentH);
  for (const [lane, l] of h) {
    const x = t.get(lane);
    if (!x) { if (!(lane === FIVE && absentT > lastFive)) out.push(lane); } else if (pos(x.at) < pos(l.at) || (pos(x.at) === pos(l.at) && !sameFigure(x, l))) out.push(lane);
  }
  for (const [lane, x] of t) if (pos(w.get(lane)) >= pos(x.at) || (lane === FIVE && absentH && absentH >= pos(x.at))) out.push(lane);   // taken back since, or known to have no such window
  if (absentH && !absentT && !(t.has(FIVE) && pos(t.get(FIVE).at) > absentH)) out.push('fiveHourAbsent');
  if (pos(held.fetchedAt) > pos(text.fetchedAt)) out.push('fetchedAt');
  if (isObj(text.windowChangeUnsaid) && said && same(text.windowChangeUnsaid, said)) out.push('windowChangeUnsaid');
  if (isObj(held.heldFiveHour) && !isObj(text.heldFiveHour) && !(t.has(FIVE) && pos(t.get(FIVE).at) > lastFive)) out.push('heldFiveHour');   // a figure of the account's own ends the one held beside it
  if (!same(held.startedAgain, text.startedAgain)) out.push('startedAgain');
  return [...new Set(out)];
}

/** the text the status line would have written had it read what the hub holds */
function laidOver(held, text, { words = null, said = null, now = Date.now() } = {}) {
  const h = lanesOf(held), t = lanesOf(text), w = words || new Map(), out = { ...held }, took = [];
  const lastWord = (lane) => Math.max(pos(h.get(lane) && h.get(lane).at), pos(w.get(lane)), lane === FIVE ? pos(held.fiveHourAbsent) : 0);
  const newer = (lane) => { const x = t.get(lane), at = pos(x && x.at); return at > lastWord(lane) && at <= now; };   // a stamp ahead of the clock is no word
  const dated = (field, lane) => { const b = out[field], l = h.get(lane); if (isObj(b) && !pos(b.measuredAt) && !pos(b.asOf) && pos(l && l.at)) out[field] = { ...b, measuredAt: l.at }; };   // a figure that is carried keeps its own time once the file's moves
  const fiveBefore = lastWord(FIVE), gone = pos(text.fiveHourAbsent) > fiveBefore && pos(text.fiveHourAbsent) <= now;
  if (newer(FIVE) && isObj(text.fiveHour)) { out.fiveHour = text.fiveHour; delete out.fiveHourAbsent; delete out.heldFiveHour; took.push(FIVE); } else if (gone) { delete out.fiveHour; out.fiveHourAbsent = text.fiveHourAbsent; took.push(FIVE); }
  if (newer(WEEK) && isObj(text.sevenDay)) { out.sevenDay = text.sevenDay; took.push(WEEK); }
  const plan = took.length > 0, caps = [];
  if (plan) { if (!took.includes(FIVE)) dated('fiveHour', FIVE); if (!took.includes(WEEK)) dated('sevenDay', WEEK); }
  for (const [lane, l] of t) {
    if (lane === FIVE || lane === WEEK || !newer(lane)) continue;
    const row = (Array.isArray(text.scopedWeekly) ? text.scopedWeekly : []).find((s) => s && lower(s.name) === lower(l.name));
    if (row) { caps.push(row); took.push(lane); }
  }
  const named = (s) => caps.some((c) => lower(c.name) === lower(s && s.name));
  if (caps.length) out.scopedWeekly = [...(Array.isArray(held.scopedWeekly) ? held.scopedWeekly : []).filter((s) => !named(s)), ...caps];
  if (took.length && Array.isArray(held.limits)) out.limits = held.limits.filter((l) => !l || !((l.limitId === 'plan' && plan) || (l.scope === 'model' && named(l))));   // the measured ones are read back from the figures above, as in the tool
  // its bookkeeping, each part by its own time
  const mark = text.windowChangeUnsaid;
  if (isObj(mark) && took.includes(FIVE) && pos(mark.at) > fiveBefore && !(said && same(mark, said))) out.windowChangeUnsaid = mark;
  const beside = text.heldFiveHour;
  if (isObj(beside) && !took.includes(FIVE) && pos(beside.at) > Math.max(fiveBefore, pos(held.heldFiveHour && held.heldFiveHour.at))) out.heldFiveHour = beside;
  const seen = { ...(isObj(held.fiveHourAbsentWitnesses) ? held.fiveHourAbsentWitnesses : {}) };
  let more = false;
  for (const [who, x] of Object.entries(isObj(text.fiveHourAbsentWitnesses) ? text.fiveHourAbsentWitnesses : {})) if (isObj(x) && pos(x.at) > Math.max(fiveBefore, pos(seen[who] && seen[who].at))) { seen[who] = x; more = true; }
  if (more) out.fiveHourAbsentWitnesses = seen;
  if (took.length) {
    delete out.corroborated;   // a verdict on another reading
    const open = (b) => (isObj(b) && !(pos(b.resetsAt) && pos(b.resetsAt) * 1000 <= now) ? b : null);
    out.overallStatus = [open(out.fiveHour), open(out.sevenDay)].some((b) => b && (b.status === 'limited' || b.utilization >= 1)) ? 'limited' : 'allowed';
  }
  // the file's own time and the producer it names: the later text's; behind it, moved by one ms where a window moved (the tool's own rule)
  if (pos(text.fetchedAt) > pos(held.fetchedAt)) { out.fetchedAt = text.fetchedAt; if (text.source !== undefined) out.source = text.source; } else if (took.length && pos(held.fetchedAt)) out.fetchedAt = Math.min(pos(held.fetchedAt) + 1, Math.max(now, pos(held.fetchedAt)));
  return { obj: out, took };
}

/** ONE TEXT OF ANOTHER WRITER, MET. `held` = what the hub holds (parsed), `text` = what the disk has (parsed), `words` = wordsAfter's, `said` = the last
 *  unsaid change that was said → { whole: true } it says all the hub holds: take it as it is · { whole: false, obj, took, missing } what the hub holds from now on */
function enter(held, text, opts = {}) {
  if (!isObj(held) || !isObj(text)) return { whole: true };
  const missing = missingIn(held, text, opts);
  return missing.length ? { whole: false, missing, ...laidOver(held, text, opts) } : { whole: true };
}

module.exports = { enter, missingIn, laidOver, wordsAfter, same, ITS_OWN };
