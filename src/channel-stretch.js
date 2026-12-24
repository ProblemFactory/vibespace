'use strict';
/**
 * WHAT A CATCH-UP LEFT OUT (row B-7169) — PURE: the rules of a conversation's STRETCHES, and their words.
 *
 * A service that lists the newest message first gives a catch-up 200 messages at most: a walk back to the old place ends there, and the place moves to the
 * newest. What was said between the two places was asked by nobody and told to nobody. Such a walk leaves a STRETCH on the conversation's row
 * (`en.stretches`), and src/server/channels-stretch.js brings it, a page at a time, behind everything else:
 *
 *   { from: {at, id}, to: {at, id}, top: {at, id}, n, you?, held?, back?, quiet?, state?: 'done' | 'ended', code?, tries?, breaks?, again?, joined? }
 *
 * `from` = the last message held before the missing ones (`id` null: only its time is known); `to` = the first one held after them. It moves down as pages
 * land, so what is missing always lies between the two, and `to` is a message that is held: THE SPOT is right before it, in the window and in an agent's
 * read. `top` = where `to` stood when the walk ended, `n` = how many messages were brought, `you` = how many of them name the person. 'done' = nothing is
 * missing any more: the row keeps the words until a Mark read that follows the first time a person saw them (`markedRead`). 'ended' = the service gives them no more (`code` says why): the spot stays named. `again` = after a fault, when it is asked
 * once more: that stretch waits, no other one does.
 *
 * WHAT WAS NEVER MISSING IS NOT COUNTED (主开发 r17365). Where push carries the messages, the old place is up to a quarter of an hour old: what came by itself since
 * lies inside the stretch. `held` = how many of those there were when it was filed: so many of the ones found in the log already (`back` of them so far) are taken
 * off the count.
 * `quiet` = the oldest message that the walk brought had come by itself: maybe nothing is missing at all, and nothing is said before something came.
 *
 * AT MOST `MAX` stand on a row. Past it the oldest finished one goes, then the two oldest become one: from the older one's `from` to the later one's `to`.
 * What is held between them is asked for once more and known by its id: nothing is written twice.
 */
const MAX = 8;
/** What is held in memory before it is written in one go: a landing rewrites that log once. */
const PAGES_A_LANDING = 4;
/** A fault that may pass: how long until it is asked again; past the last one the stretch ends by its name. */
const TRIES_MS = Object.freeze([60e3, 5 * 60e3, 30 * 60e3, 2 * 3600e3, 12 * 3600e3, 24 * 3600e3]);
/** A line that breaks (no answer came: this computer may be without a network for days) is no word of the service's: it ends nothing, counts for nothing, and waits no longer than this. */
const LINE_MS = 2 * 3600e3;
/** «Too many» this often on one day ends that day for the account. */
const SLOW_A_DAY = 3;

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
/** The store's own order, `(at, id)` (src/channel-store.js cmpRecord). A place without an id stands before every message of its instant. */
function cmp(a, b) {
  const d = num(a && a.at) - num(b && b.at);
  if (d) return d;
  const x = String((a && a.id) || ''), y = String((b && b.id) || '');
  return x < y ? -1 : x > y ? 1 : 0;
}
const placeOf = (r) => ({ at: num(r && r.at), id: r && r.vendorId ? String(r.vendorId) : null });
/** The oldest of some records, as a place (null: none has a time). */
const oldestOf = (records) => (Array.isArray(records) ? records : []).filter((r) => r && num(r.at) > 0).map(placeOf).reduce((o, p) => (!o || cmp(p, o) < 0 ? p : o), null);
/** A row's stretches, as far as they are readable: what a hand or an older program wrote otherwise is no stretch. */
const read = (en) => (Array.isArray(en && en.stretches) ? en.stretches : []).filter((s) => s && typeof s === 'object' && s.from && s.to && num(s.from.at) > 0 && num(s.to.at) > 0 && s.to.id);
const isOpen = (s) => !s.state;

/** At most MAX, oldest first. */
function bounded(list) {
  const out = list.slice().sort((a, b) => cmp(a.to, b.to));
  while (out.length > MAX) {
    const i = out.findIndex((s) => s.state === 'done');
    if (i >= 0) { out.splice(i, 1); continue; }
    const [a, b] = out;
    const { state, code, tries, breaks, again, held, back, quiet, you, ...later } = b, named = num(a.you) + num(you);
    const open = isOpen(a) || isOpen(b);
    out.splice(0, 2, { ...later, from: a.from, n: num(a.n) + num(b.n), ...(named ? { you: named } : {}), joined: true, ...(quiet && a.quiet ? { quiet: true } : {}), ...(open ? {} : { state: 'ended', code: code || a.code }) });
  }
  return out;
}
/** A walk ended by its count: `from` = the old place, `to` = the oldest message it brought (`held`, `quiet`: above). Nothing lies between them → the list as it was. */
function filed(list, { from, to, held = 0, quiet = false }) {
  if (!from || !to || !to.id || !(num(from.at) > 0) || cmp(from, to) >= 0) return list;
  return bounded([...list, { from: { at: num(from.at), id: from.id || null }, to: { at: num(to.at), id: String(to.id) }, top: { at: num(to.at), id: String(to.id) }, n: 0, ...(num(held) > 0 ? { held: num(held) } : {}), ...(quiet ? { quiet: true } : {}) }]);
}
/** The one to bring first: the newest that is still open (what was said last is asked for first); with `now`, one that does not wait after a fault. */
const nextOf = (list, now = null) => list.filter((s) => isOpen(s) && (now === null || num(s.again) <= now)).reduce((m, s) => (!m || cmp(s.to, m.to) > 0 ? s : m), null);
/** Where all that are open wait: how long the shortest of them does (null: none is open). */
const restOf = (list, now) => list.filter(isOpen).reduce((ms, s) => { const w = Math.max(0, num(s.again) - now); return ms === null || w < ms ? w : ms; }, null);

/**
 * ONE PAGE OLDER THAN `below`, JUDGED. → { keep, below, whole }: `keep` = its messages of the stretch, `below` = where the next page is asked from, `whole` =
 * nothing of it is missing any more. THE END IS JUDGED BY THE TIME, never by the old place's id: that message may be gone. A message the service names as
 * withdrawn is not brought. A page that moved nothing down goes on from the second before, so that a walk always ends.
 */
function judged(from, below, records, { exhausted = false } = {}) {
  const list = (Array.isArray(records) ? records : []).filter((r) => r && r.vendorId && num(r.at) > 0 && cmp(placeOf(r), below) < 0);
  const past = (r) => num(r.at) < num(from.at) || (from.id && String(r.vendorId) === String(from.id));
  const keep = list.filter((r) => !past(r) && !withdrawn(r));
  const low = oldestOf(list);
  const whole = exhausted || list.some(past);
  const next = low || { at: Math.floor(num(below.at) / 1000) * 1000 - 1, id: null };
  return { keep, below: next, whole: whole || cmp(next, from) <= 0 };
}
const withdrawn = (r) => Array.isArray(r && r.facts) && r.facts.some((f) => f && f.k === 'recalled' && f.v === true);

/**
 * WHAT LANDED, written into the list. `start` = the `to` it was asked from, `to` = the oldest message that is held now, `n` = how many were new, `known` = how
 * many stood in the log already: written by a landing whose row was not, or by another road since. They were missing too, so they count, but for those that were
 * held when the stretch was filed (`held`); in two that became one, where what lay between them was held all along, none does. `you`, `youKnown` = how many of each name
 * the person. `from` = where it was asked down to: later than the old place where the keeping's bound cut the rest away,
 * and then the finished words begin there. The stretch may have become part of another meanwhile (MAX): then the count goes there and that one asks again.
 */
function landed(list, { start, to = null, n = 0, known = 0, you = 0, youKnown = 0, whole = false, from = null }) {
  const same = list.find((s) => isOpen(s) && cmp(s.to, start) === 0) || null;
  const s = same || list.find((x) => isOpen(x) && cmp(x.from, start) < 0 && cmp(start, x.to) <= 0);
  if (!s) return list;
  const { tries, breaks, again, quiet, you: _named, ...rest } = s, held = num(s.held), stood = Math.min(held - num(s.back), known), came = n + (s.joined ? 0 : known - stood), named = num(s.you) + num(you) + (s.joined || held ? 0 : num(youKnown));
  const now = { ...rest, n: num(s.n) + came, ...(stood ? { back: num(s.back) + stood } : {}), ...(quiet && !came ? { quiet: true } : {}), ...(named ? { you: named } : {}), ...(same && to ? { to } : {}), ...(same && whole ? { state: 'done', ...(from && cmp(from, s.from) > 0 ? { from: { at: num(from.at), id: from.id || null } } : {}) } : {}) };
  return list.map((x) => (x === s ? now : x)).filter((x) => !(x.state === 'done' && !num(x.n)));   // nothing was missing after all: nothing to say
}
/** A fault. `code` = the service's own word where it stays ('forbidden', 'not-found', …): every open stretch of the conversation ends. Else one more try is
 *  counted, and the last one ends it. `line` = no answer came at all: counted apart (`breaks`), and ends nothing. → { list, wait } */
function failed(list, { start, code = null, stays = false, line = false, now = 0 }) {
  const ended = (s) => (s.quiet ? null : { ...s, state: 'ended', code: code || 'vendor-error' });   // of a quiet one nobody knows that anything is missing
  if (stays) return { list: list.map((s) => (isOpen(s) ? ended(s) : s)).filter(Boolean), wait: 0 };
  const s = list.find((x) => isOpen(x) && cmp(x.to, start) === 0);
  if (!s) return { list, wait: TRIES_MS[0] };
  const n = Math.min(num(line ? s.breaks : s.tries) + 1, TRIES_MS.length + 1), last = !line && n > TRIES_MS.length;
  const wait = last ? 0 : line ? Math.min(LINE_MS, TRIES_MS[Math.min(n, TRIES_MS.length) - 1]) : TRIES_MS[n - 1];
  return { list: list.map((x) => (x !== s ? x : last ? ended(x) : { ...x, [line ? 'breaks' : 'tries']: n, again: now + wait })).filter(Boolean), wait };
}
const keyOf = (s) => String((s.top || s.to).id);
/** A Mark read: what was brought was told, where its line stood before the person's eyes before that (`seen` = the keys of such lines; 主开发 r17365): who opens a busy
 *  chat marks it read at once, and what lands minutes later is counted nowhere else. What is still missing, and what cannot be had, stays named. */
const markedRead = (list, seen = []) => list.filter((s) => s.state !== 'done' || !seen.includes(keyOf(s)));
/** Only what lies past `floor` is asked for: older messages would be cut away again by the keeping's own bound. */
const above = (s, floor) => (num(floor) > num(s.from.at) ? { at: num(floor), id: null } : s.from);

/** THE SPOTS as the window and an agent's read are handed them: `before` = the message it stands right before, `key` = the same one from its first page to its
 *  last. `on` = the hub reads this conversation by itself; where it does not (paused, its account off), what is missing is not being brought: 'waits'. A quiet one is said nowhere. */
const spots = (en, { on = true } = {}) => read(en).filter((s) => !s.quiet).map((s) => ({ key: keyOf(s), before: String(s.to.id), at: num(s.to.at), from: num(s.from.at), to: s.state === 'done' ? num((s.top || s.to).at) : num(s.to.at), n: num(s.n), ...(num(s.you) ? { you: num(s.you) } : {}), state: s.state || (on ? 'open' : 'waits'), ...(s.code ? { code: String(s.code).slice(0, 40) } : {}) }));
/** …and a THREAD's, in the same shape: `cut` = a walk from its newest reply back that has not come to its stop yet ({stopTime, low, ended?}): missing before the
 *  oldest reply it brought. `place` = one whose service lists it from the first reply on (B-24f6; {more, ended?}): the later replies are missing, at its end. `refused` = the
 *  service refuses the whole conversation now; `on` as above. */
function threadSpots(cut, place, { refused = null, on = true } = {}) {
  const end = (x) => (x.ended || refused ? { state: 'ended', code: String(x.ended || refused).slice(0, 40) } : { state: on ? 'open' : 'waits' });
  if (cut && cut.low && cut.low.id && num(cut.stopTime) > 0) return [{ before: String(cut.low.id), at: num(cut.low.at), from: num(cut.stopTime), to: num(cut.low.at), n: 0, ...end(cut) }];
  return place && place.more ? [{ later: true, ...end(place) }] : [];
}
/**
 * WHERE A SPOT IS DRAWN among rows that stand (`rows` = [{at, id}], oldest first): before the first row that is not older than it. → { i, behind } or null (it
 * lies further up than what is drawn). `behind` = messages of it were brought since these rows were drawn: they are held and not shown.
 */
function spotIn(rows, spot) {
  const at = { at: spot.at, id: spot.before };
  const i = rows.findIndex((r) => cmp(r, at) >= 0);
  if (i < 0) return null;
  const exact = String(rows[i].id) === String(spot.before);
  return i === 0 && !exact ? null : { i, behind: !exact };
}

/** A PAGE READ BACK for rows that stand: what of it belongs among them. None that is drawn (`drawn` = their ids), and none from before the first row (`first` =
 *  {at, id}; null: any): a page of fifty goes past a short piece that was missing, and past the list's own beginning. */
const among = (records, drawn, first = null) => (Array.isArray(records) ? records : []).filter((r) => r && r.vendorId && !drawn.has(r.vendorId) && !(first && cmp(placeOf(r), first) < 0));

/** THE SPOT A PAGE ENDS IN: what is missing begins behind its last message (`last`) and the page goes no further (`next` = the message that follows it, null:
 *  none was read), so the words have no message there to stand before. */
const spotAfter = (list, last) => (last ? list.find((s) => !s.later && num(s.from) <= num(last.at) && cmp(last, { at: s.at, id: s.before }) < 0 && s.state !== 'done') || null : null);

/** A time as the messages beside it are printed (data/bin/vibespace-channels `when`). */
const stamp = (ms) => `${new Date(num(ms)).toISOString().replace('T', ' ').slice(0, 16)}Z`;
/** THE HUB'S OWN WORD, not the service's: a topic whose listing it stopped going through (`settleThreadCut`). */
const gaveUp = (spot) => spot.code === 'too-far';
/** The spot's line for an agent (English; times only, no names). */
function agentLine(spot) {
  const why = gaveUp(spot) ? 'the hub stopped asking for them' : 'the service does not give them';
  const waits = 'this conversation is not being read now, they come once it is';
  if (spot.later) return spot.state === 'ended' ? `(later replies of this thread are missing: ${why} [${spot.code || 'vendor-error'}])` : spot.state === 'waits' ? `(later replies of this thread are missing: ${waits})` : '(later replies of this thread are still being brought: the hub goes on by itself)';
  const span = `messages from ${stamp(spot.from)} to ${stamp(spot.to)}`;
  if (spot.state === 'done') return `(${spot.n} ${span} were brought later)`;
  if (spot.state === 'ended') return `(${span} are missing: ${why} [${spot.code || 'vendor-error'}])`;
  return spot.state === 'waits' ? `(${span} are missing: ${waits})` : `(${span} are still being brought: the hub goes on by itself)`;
}
/** The one line of an agent that follows the conversation, once the stretch is whole. `m` = how many match its rule (`most`: some of them may have come by themselves
 *  before, and which is not known); `of` = only so many, the newest, were asked (0: all of them); `part` = the rule has parts nobody
 *  asked; `when` = how a time is told (the owner's zone, named). */
function newsLine({ n, from, to, where = '', m = null, of = 0, most = false, part = false, when = stamp }) {
  const match = m === null ? '' : `; ${most && m ? 'up to ' : ''}${m}${of ? ` of the newest ${of}` : ''} match${m === 1 ? 'es' : ''} your rule${part ? ' (only its parts that need no judge and no place were asked)' : ''}`;
  return `${n} earlier message${n === 1 ? '' : 's'}${where ? ` in ${where}` : ''}, said from ${when(from)} to ${when(to)} while this computer was not reading, ${n === 1 ? 'was' : 'were'} brought${match}.`;
}

module.exports = { MAX, PAGES_A_LANDING, TRIES_MS, LINE_MS, SLOW_A_DAY, cmp, placeOf, oldestOf, read, isOpen, bounded, filed, nextOf, restOf, judged, withdrawn, landed, failed, markedRead, above, spots, threadSpots, spotIn, among, spotAfter, gaveUp, agentLine, newsLine };
