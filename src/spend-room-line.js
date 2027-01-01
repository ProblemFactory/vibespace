'use strict';
/**
 * WHAT A TEAM'S LEAD HEARS OF THE ROOM THAT ITS ACCOUNTS HAVE LEFT, WITHOUT ASKING (the owner's word of 2026-12-31 on spending; the design of it, section 3). PURE: two answers of `room` (src/server/team-acts.js) and what was said
 * last → what is new, and the line. Who looks, and when, is src/server/team-room-watch.js.
 *
 *   A LINE IS SAID WHERE SOMETHING CHANGED, and once. A row stands on one step: none · tight · low (tight, and under 15 points left) · gone (nothing serves, for longer than some hours) · paid (its week is used up and it goes on
 *     billed by use). Up a step is news; down is none, but for one that went on billed by use and now serves nobody. A new week begins at the bottom. That an account serves again is news where it was said that it does not.
 *   WHAT IS NOT KNOWN IS NO CHANGE: a row whose pace nobody can tell now, or that is at a limit of some hours, stays on the step it was on.
 *   `stops`: the news asks for an act now (low, paid): somebody has to be put on hold. For such a one alone may the lead be woken. Where nothing serves (gone) nobody uses anything, so a hold frees nothing: that is said, and waits for the lead's next turn.
 *   A MODEL WHOSE OWN WEEK IS GONE while the account serves others is a row of its own here: whoever runs it stands.
 */
const ROOM = require('./spend-room.js');

const STEPS = Object.freeze({ none: 0, tight: 1, low: 2, gone: 3, paid: 4 }), STOPS = Object.freeze(['low', 'paid']);
/** as src/server/spend-room-read.js: the five hours of the shortest limit, with the minutes behind a reset */
const SOME_HOURS = 5 * ROOM.HOUR + ROOM.STEP;
/** what was said of a row that nobody runs on any more, or that names no new week, is forgotten after this long */
const KEPT_MS = 8 * ROOM.DAY;
const list = (v) => (Array.isArray(v) ? v : []), ms = (t) => (t && t.at ? Date.parse(t.at) || 0 : 0), obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** on which step the rows of an answer stand → Map(key → { step, reset, row, model? }); a row that says nothing of its step is not in it */
function standsAt(answer) {
  const out = new Map(), now = Date.parse(answer.at) || 0;
  for (const x of list(answer.rows)) {
    if (x.yours || !x.id || x.state === 'by_use') continue; const w = list(x.weeks)[0] || null, reset = ms(w && w.new) || ms(x.until);
    const step = x.state === 'gone' || x.state === 'paid' ? x.state : x.state === 'tight' ? (w && w.left !== null && w.left < ROOM.RULE.low ? 'low' : 'tight') : x.state === 'wide' ? 'none' : null; if (step) out.set(x.id, { step, reset, row: x });
    if (x.state !== 'gone' && x.state !== 'limit' && x.state !== 'paid') { const stuck = list(x.stuck).filter((s) => s.model); for (const s of stuck) if (!s.until || ms(s.until) - now > SOME_HOURS) out.set(`${x.id}|${s.model}`, { step: 'gone', reset: ms(s.until), row: x, model: s }); if (x.state !== 'unknown') out.set(`${x.id}|`, { stuck: stuck.map((s) => s.model) }); }
  }
  return out;
}

/** what was said (`was`: { key: { step, reset, at } }) against what stands → { news: [{ key, step, had, reset, row, model? }], next: the record that stands from now on, or `was` itself where nothing in it moved } */
function changes(was, answer) {
  const had = obj(was) ? was : {}, now = Date.parse(answer.at) || 0, at = standsAt(answer), next = {}, news = []; let moved = false;
  for (const [key, h] of Object.entries(had)) {
    const s = at.get(key), [id, model] = key.split('|'), over = model !== undefined && at.has(`${id}|`) && !at.get(`${id}|`).stuck.includes(model);   // (a model that stood and is told no more: it serves)
    if (over || (s && s.step === 'none')) { moved = true; if (STEPS[h.step] >= STEPS.gone) news.push({ key, step: 'none', had: h.step, reset: 0, row: (s || at.get(id) || {}).row || null, ...(model ? { model: { model } } : {}) }); continue; }
    if (!s && (h.reset > 0 ? h.reset + ROOM.HOUR < now && now - h.at > ROOM.DAY : now - h.at > KEPT_MS)) { moved = true; continue; }
    next[key] = h;
  }
  for (const [key, s] of at) {
    if (!s.step || s.step === 'none') continue; const h = next[key], anew = !!h && h.reset > 0 && s.reset > 0 && s.reset - h.reset > ROOM.HOUR; if (h && !anew && STEPS[s.step] <= STEPS[h.step] && !(h.step === 'paid' && s.step === 'gone')) continue;   // (it went on billed by use, and does so no more: whoever ran on it stands)
    next[key] = { step: s.step, reset: s.reset, at: now }; moved = true; news.push({ key, step: s.step, had: h ? h.step : null, reset: s.reset, row: s.row, ...(s.model ? { model: s.model } : {}) });
  }
  return { news, next: moved ? next : had };
}

/** WHAT WAS SAID AND NOT READ YET (`open`: the keys of the line that still waits) IS SAID AGAIN WITH THE NEWS, one line an account: the new line takes the place of the old one, and nothing else would ever say it. As it stands NOW, its step too:
 *  one that is over is said no more, and is news again if it comes back, for nobody heard of it; of one whose pace nobody can tell now the last word stands while it serves. «Room again» of what nobody heard was gone is no news
 *  → { all: the news and what is said again, rows: the record that stands from now on } */
function withUnread(news, open, rows, answer) {
  const keys = list(open).filter((k) => obj(rows) && rows[k]), has = new Set(news.map((x) => x.key)), at = standsAt(answer), now = Date.parse(answer.at) || 0, all = news.filter((x) => !(x.step === 'none' && list(open).includes(x.key))), next = { ...rows };
  for (const key of keys) {
    if (has.has(key)) continue; const s = at.get(key), h = rows[key], row = s ? s.row : list(answer.rows).find((x) => x.id === key) || null, step = s ? s.step : row && STEPS[h.step] < STEPS.gone ? h.step : 'none';
    if (step === 'none') { delete next[key]; continue; }
    all.push({ key, step, had: null, reset: s ? s.reset : h.reset, row, ...(s && s.model ? { model: s.model } : {}) }); if (step !== h.step) next[key] = { step, reset: s.reset, at: now };
  }
  return { all, rows: next };
}

/** may somebody still be put on hold for it: one on that row other than the lead, that runs and is held by nobody */
const someoneRuns = (n) => !!n.row && list(n.row.members).some((m) => !m.you && !m.stopped && !m.held);
/** …and is the lead worth a turn for it: it asks for an act, and somebody runs on */
const stops = (n) => STOPS.includes(n.step) && someoneRuns(n);
/** can the lead itself take a turn now: some row serves it. What is not known is no «no» */
function leadServes(answer) {
  for (const x of list(answer.rows)) { if (x.yours) return x.serves !== false; if (!list(x.members).some((m) => m.you)) continue; if (x.state === 'gone' || x.state === 'limit') return false; return !list(x.stuck).some((s) => list(s.on).includes('you')); }
  return true;
}

const q = (s) => `"${s}"`, n = (x) => (x > 0 && x < 1 ? 'under 1' : String(Math.round(x)));
const wordOf = (x) => (x.name ? q(x.name) : x.unknown ? `an account that VibeSpace has no record of (${x.id})` : `${[x.program, x.plan].filter(Boolean).join(' ')}${x.on ? `, the sign-in of ${q(x.on)} itself` : x.own ? ', this computer\'s own sign-in' : ''}`);
const ago = (now, iso) => { const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60e3)); return m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };
const NAMES_MOST = 6;
const some = (l) => `${l.slice(0, NAMES_MOST).join(', ')}${l.length > NAMES_MOST ? ` and ${l.length - NAMES_MOST} more` : ''}`;

/** one row's news in words */
function said(x, now) {
  const r = x.row, w = r ? list(r.weeks)[0] : null, name = r ? wordOf(r) : 'an account', others = r ? list(r.members).filter((m) => !m.you) : [];
  if (x.step === 'none') return x.model ? `Room again: ${name} serves ${x.model.model}.` : `Room again: ${name} ${x.had === 'paid' ? 'goes on by its own week' : 'serves'}.`;
  if (x.model) return `No room for ${x.model.model}: ${name} cannot serve it${x.model.until ? ` until ${x.model.until.said}` : ' now'}.${list(x.model.on).length ? ` On it: ${some(x.model.on.map((m) => (m === 'you' ? m : q(m))))}.` : ''}`;
  const on = others.length ? ` On it: ${some(others.map((m) => `${q(m.name)}${m.held ? ' (on hold)' : m.stopped ? ' (stopped)' : x.step === 'gone' && m.goesOn ? ' (goes on by itself then)' : ''}`))}.` : '';
  if (x.step === 'gone') return `No room: ${name} cannot serve${r.until ? ` until ${r.until.said}` : ' now'}.${on} A hold frees nothing there.`;
  if (x.step === 'paid') return `${name} has used up its own week and goes on BILLED BY USE${r.until ? ` until ${r.until.said}` : ''}.${on}`;
  const by = list(r.by).filter((b) => b.n >= 0.5), unit = r.parts ? ' %' : '', rest = [r.team >= 0.5 && `the rest of the team ${n(r.team)}${unit}`, r.here >= 0.5 && `other conversations here ${n(r.here)}${unit}`, r.elsewhere >= 1 && `elsewhere about ${n(r.elsewhere)}`].filter(Boolean);
  const users = by.length || rest.length ? ` By: ${[by.length ? some(by.map((b) => `${b.you ? 'you' : q(b.name)} ${n(b.n)}${unit}`)) : '', ...rest].filter(Boolean).join('; ')}.` : on, how = x.step === 'low' ? 'nearly gone' : 'tight';
  if (!w || !Number.isFinite(w.left)) return `Room is ${how}, as last known: ${name}. How much of its week is left is not known now.${users}`;   // (said again from what stood there, and its pace is not known by now)
  return `Room is ${how}: ${name} has ${n(w.left)} points of its week${w.model ? ` for ${w.model}` : ''} left${w.new ? ` until ${w.new.said}` : ''}${w.read ? ` (read ${ago(now, w.read)})` : ''}.${w.used !== undefined && w.lasts !== null && w.lasts !== undefined ? ` About ${n(w.used)} a day are used, about ${n(w.lasts)} would last.` : ''}${users}`;
}
/** THE LINE, of all that is new in one look; '' where nothing is */
function lineOf(news, answer) {
  if (!news.length) return ''; const now = Date.parse(answer.at) || 0, act = news.some(stops);
  return [...news.map((x) => said(x, now)), act ? 'Putting somebody on hold frees room at once and loses nothing: vibespace-team hold <member> --why "…" --until reset. Who uses what: vibespace-team room.' : 'Who uses what: vibespace-team room.'].join('\n');
}

module.exports = { STEPS, KEPT_MS, standsAt, changes, withUnread, stops, leadServes, lineOf };
