'use strict';
/**
 * WHAT A CATCH-UP LEFT OUT (row B-7169) — PURE: the rules of a conversation's STRETCHES, and their words.
 *
 * A service that lists the newest message first gives a catch-up 200 messages at most: a walk back to the old place ends there, and the place moves to the
 * newest. What was said between the two places was asked by nobody and told to nobody. Such a walk leaves a STRETCH on the conversation's row
 * (`en.stretches`), and src/server/channels-stretch.js brings it, a page at a time, behind everything else:
 *
 *   { from: {at, id}, to: {at, id}, top: {at, id}, n, you?, named?, held?, back?, quiet?, state?: 'done' | 'ended', code?, tries?, breaks?, again?, joined? }
 *
 * `from` = the last message held before the missing ones (`id` null: only its time is known); `to` = the first one held after them. It moves down as pages
 * land, so what is missing always lies between the two, and `to` is a message that is held: THE SPOT is right before it, in the window and in an agent's
 * read. `top` = where `to` stood when the walk ended, `n` = how many messages were brought, `you` = how many of them name the person. `named` = when those were said (the newest `NAMED_MAX`). 'done' = nothing is
 * missing any more: the row keeps the words until a Mark read that follows the first time a person saw them (`markedRead`). 'ended' (when: `ended`) = the service gives them no more (`code` says why): the spot stays named. `again` = after a fault, when it is asked
 * once more: that stretch waits, no other one does.
 *
 * WHAT WAS NEVER MISSING IS NOT COUNTED (主开发 r17365). Where push carries the messages, the old place is up to a quarter of an hour old: what came by itself since
 * lies inside the stretch. `held` = how many of those there were when it was filed: so many of the ones found in the log already (`back` of them so far) are taken
 * off the count.
 * `quiet` = the oldest message that the walk brought had come by itself: maybe nothing is missing at all, and nothing is said before something came.
 *
 * AT MOST `MAX` stand on a row. Past it the oldest finished one goes (one that names nobody first), then the two oldest become one: from the older one's `from` to the later one's `to`.
 * What is held between them is asked for once more and known by its id: nothing is written twice.
 *
 * THE GAPS THAT ARE THERE ALREADY (`old: true`). Until 2.369.457 nothing was left on the row; the log itself tells most of them (`traces`), and one look at
 * each log files them. Where the log cannot tell, the stretch is `quiet`: what is held of it is asked for once more, by id, and nothing is said of it before
 * something came. An old one waits behind every other, and a day has so many calls for them (`OLD_A_DAY`).
 */
const MAX = 8;
/** The most old ones the look files on a row: there is room for new ones beside them. */
const OLD_MAX = 5;
/** Calls a day an account for what was left out before (主开发 r17285). */
const OLD_A_DAY = 480;
/** What a catch-up asked at most (the engine's FIRST_INGEST_MAX): a walk of so many messages ended by its count. */
const WALK_MAX = 200;
/** What is held in memory before it is written in one go: a landing rewrites that log once. */
const PAGES_A_LANDING = 4;
/** A fault that may pass: how long until it is asked again; past the last one the stretch ends by its name. */
const TRIES_MS = Object.freeze([60e3, 5 * 60e3, 30 * 60e3, 2 * 3600e3, 12 * 3600e3, 24 * 3600e3]);
/** A line that breaks (no answer came: this computer may be without a network for days) is no word of the service's: it ends nothing, counts for nothing, and waits no longer than this. */
const LINE_MS = 2 * 3600e3;
/** «Too many» this often on one day ends that day for the account. */
const SLOW_A_DAY = 3;
/** The refusals that a right given later lifts: what ended by one of them is asked for once more (`reopened`). */
const LIFTED = new Set(['forbidden', 'not-found']);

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
/** So many of the messages that name the person are known by their time: as many as a row keeps (channel-focus.js AT_YOU_MAX). */
const NAMED_MAX = 50;
const times = (...lists) => [...new Set(lists.flatMap((l) => (Array.isArray(l) ? l : [])).map(num).filter((x) => x > 0))].sort((a, b) => a - b).slice(-NAMED_MAX);
/** THE ONE WRITER OF A ROW'S STRETCHES. Beside them stands what the row itself says of them (B-321f): `atYouLate` = when those messages were said that name the person and
 *  were brought later. The chat may have been marked read past them before they came, and then no other count holds them; they go with the line that tells of them. */
function put(en, list) {
  if (list.length) en.stretches = list; else delete en.stretches;
  const late = times(...list.map((s) => s.named));
  if (late.length) en.atYouLate = late; else delete en.atYouLate;
}

/** At most MAX, oldest first. */
function bounded(list) {
  const out = list.slice().sort((a, b) => cmp(a.to, b.to));
  while (out.length > MAX) {
    const over = out.filter((s) => s.state === 'done' || (s.state && s.quiet)), first = over.find((s) => !times(s.named).length) || over[0];   // one that names the person goes last: its line was not seen yet. A quiet one that was refused is said nowhere
    if (first) { out.splice(out.indexOf(first), 1); continue; }
    const kind = out.filter((s) => s.old).length > 1, [a, b] = out.filter((s) => !s.old === !kind);   // two of one kind: a day's calls for the old ones are not taken by a new one, nor does a new one wait for them
    const { state, code, ended, tries, breaks, again, held, back, quiet, you, named: _when, calls, ...later } = b, named = num(a.you) + num(you), when = times(a.named, b.named);
    const open = isOpen(a) || isOpen(b);
    out.splice(out.indexOf(a), 1);
    out.splice(out.indexOf(b), 1, { ...later, from: a.from, n: num(a.n) + num(b.n), ...(named ? { you: named } : {}), ...(when.length ? { named: when } : {}), ...(num(calls) || num(a.calls) ? { calls: num(calls) + num(a.calls) } : {}), joined: true, ...(quiet && a.quiet ? { quiet: true } : {}), ...(open ? {} : { state: 'ended', code: code || a.code, ended: Math.max(num(ended), num(a.ended)) }) });
  }
  return out;
}
/** A walk ended by its count: `from` = the old place, `to` = the oldest message it brought (`held`, `quiet`: above). Nothing lies between them → the list as it was. */
function filed(list, { from, to, held = 0, quiet = false }) {
  if (!from || !to || !to.id || !(num(from.at) > 0) || cmp(from, to) >= 0) return list;
  return bounded([...list, { from: { at: num(from.at), id: from.id || null }, to: { at: num(to.at), id: String(to.id) }, top: { at: num(to.at), id: String(to.id) }, n: 0, ...(num(held) > 0 ? { held: num(held) } : {}), ...(quiet ? { quiet: true } : {}) }]);
}
/**
 * WHAT A LOG TELLS OF THE CATCH-UPS THAT WROTE IT. They wrote each page as it came, the newest page first and the oldest message of a page first: the first
 * page stands in the log's order, each later one as a block older than the block before it. A walk of `WALK_MAX` messages that ended by its count is so many
 * pages; fewer met the old place. `feed` = every message of the log in its own order; `told()`:
 *   gaps  = [{from, to, quiet?}] oldest first: `from` = the newest message that was held when that page came, `to` = the oldest of the last page. `quiet`: a page is
 *           not full (what had come by itself is left out of it), so the walk may have met its place;
 *   blind = {from, to}: the log is in order from its first message on and longer than one walk: nothing was missed there, or it was sorted since (a scroll
 *           upwards did that until 2026-11-30), and only the service knows. A page of `WALK_MAX` leaves no trace either: then the whole log is blind;
 *   pages = how many pages the log holds of a millisecond where nothing is missing: what a stretch may cost, about.
 * HOW LONG A PAGE WAS then, nobody wrote down: the setting's length now (`page`), the setting's own first one, what Slack gives an app of a stranger (`PAGES`), or
 * the longest page of that walk, which is said of none (`quiet`). ONE INSTANT may hold two messages, in the service's own order: a page is told by the times alone.
 * `apart` = the service lists the replies of a topic by themselves: they come by walks of their own and tell nothing here (`listed`).
 */
const PAGES = Object.freeze([50, 15]);
/** What a chat's own listing holds, where the replies of a topic are not in it: a quote is (it names its first message where a reply names its topic; `quotes` = the
 *  service has them), and so is a reply that was shown in the chat too. */
const listed = (r, quotes = false) => !(r && r.threadKey && (r.root || r.replyTo)) || (quotes && String(r.threadKey) === String(r.root)) || !!(r.raw && r.raw.subtype === 'thread_broadcast');
function traces({ page = 50, apart = false, quotes = false } = {}) {
  const size = Math.max(1, Math.floor(num(page)) || 50), traceless = size >= WALK_MAX, KEEP = 4 * WALK_MAX;
  const gaps = [];
  let front = [];   // the messages newer than all before them, the last KEEP at least: a first page stands there
  let top = null, first = null, low = null, end = null, inOrder = 0, count = 0, straight = true, run = null;
  const newer = (p) => { let i = 0, j = front.length; while (i < j) { const m = (i + j) >> 1; if (front[m].at > p.at) j = m; else i = m + 1; } return i; };   // the first of them that is newer than this one
  const held = (p) => { const i = newer(p); return i > 0 ? front[i - 1] : null; };   // what was held already, right before it
  const over = () => {
    const r = run; run = null;
    if (!r) return;
    const { low: to, was: from } = r.blocks.at(-1), longest = r.blocks.reduce((n, b) => Math.max(n, b.n), 0);
    let whole = false, may = false;
    for (const s of new Set([size, ...PAGES, longest])) {
      const steps = Math.ceil(WALK_MAX / s) - 1, full = r.blocks.slice(-steps), lead = r.blocks.slice(0, -steps);   // the first page stands in the log's order, before all of them
      if (steps < 1 || s < longest || s > 2 * longest || full.length < steps) continue;
      may = true;
      whole = whole || ((s === size || PAGES.includes(s)) && lead.length < 2 && full.every((b) => b.n === s) && r.n + lead.reduce((n, b) => n + b.n, 0) >= s);
    }
    if (may && from) gaps.push({ from, to, ...(whole ? {} : { quiet: true }) });
  };
  return {
    feed(r) {
      const p = placeOf(r);
      if (!p.at || !p.id || (apart && !listed(r, quotes))) return;
      count++;
      if (!first) first = p;
      if (!low || cmp(p, low) < 0) low = p;
      if (!top || p.at >= top.at) {
        if (top && p.at === top.at && p.id === top.id) return;
        top = p; front.push(p);
        if (front.length > KEEP * 2) front = front.slice(-KEEP);
        if (straight) { inOrder++; end = p; }
        return;   // it may have come by itself between two pages: the walk goes on
      }
      const b = run && run.blocks.at(-1);
      if (b && p.at >= b.high.at && p.at <= (run.blocks.length > 1 ? run.blocks.at(-2).low : run.top).at) { b.high = p; b.n++; if (cmp(p, b.low) < 0) b.low = p; return; }   // a page rises, below the one before it
      if (b && p.at <= b.low.at && p.at >= num(b.was && b.was.at)) { run.blocks.push({ low: p, high: p, n: 1, was: held(p) }); return; }   // …and the next page is older, down to what was held
      over();
      const i = newer(p);
      run = { top, n: front.length - i, blocks: [{ low: p, high: p, n: 1, was: held(p) }] };   // `was`: asked now, for the messages that are held run on without an end
      if (straight) { straight = false; if (run.n <= WALK_MAX) { end = held(p); inOrder -= run.n; } }   // in order up to where that walk began (one old message by itself behind more than a walk began none)
    },
    told() {
      over();
      const span = traceless ? { from: low, to: top } : inOrder > WALK_MAX ? { from: first, to: end } : null;
      const ms = top ? top.at - low.at - gaps.reduce((n, g) => n + (g.quiet ? 0 : g.to.at - g.from.at), 0) : 0;
      return { gaps: traceless ? [] : gaps, blind: span && span.from && span.to && cmp(span.from, span.to) < 0 ? span : null, pages: ms > 0 ? count / size / ms : 0 };
    },
  };
}
/** What the look files on a row: the old gaps of a log beside what stands there (`list`), at most OLD_MAX, the blind piece among them: past it the two oldest of those
 *  that the log told become one, and what lies between the two is known by its id. A blind piece stays by itself: nothing is said of it, and all is said of them.
 *  `since` = when the account was linked: what is older was not missed. A blind piece ends where the first gap begins. `calls` = about how many it takes. */
function filedOld(list, { gaps = [], blind = null, pages = 0, since = 0 } = {}) {
  let olds = gaps.map((g) => ({ ...g }));
  if (blind) olds.unshift({ ...blind, quiet: true, blind: true });
  for (const s of list) olds = olds.map((g) => (cmp(g.from, s.from) < 0 && cmp(s.from, g.to) < 0 ? { ...g, to: s.from } : g)).filter((g) => cmp(s.from, g.to) >= 0 || cmp(g.from, s.to) >= 0);   // what a walk of now left is brought by that
  olds = olds.map((g) => (num(g.from.at) < num(since) ? { ...g, from: { at: num(since), id: null } } : g)).filter((g) => g.to.id && cmp(g.from, g.to) < 0);
  olds.sort((a, b) => cmp(a.to, b.to));
  while (olds.length > OLD_MAX) {
    const a = olds.findIndex((g) => !g.blind), b = olds.findIndex((g, i) => i > a && !g.blind), one = { from: cmp(olds[a].from, olds[b].from) < 0 ? olds[a].from : olds[b].from, to: olds[b].to, joined: true, ...(olds[a].quiet && olds[b].quiet ? { quiet: true } : {}) };
    olds = [...olds.filter((_, i) => i !== a && i !== b), one].sort((x, y) => cmp(x.to, y.to));
  }
  return bounded([...list, ...olds.map((g) => ({ from: g.from, to: g.to, top: g.to, n: 0, old: true, calls: Math.max(1, Math.ceil((num(g.to.at) - num(g.from.at)) * num(pages))), ...(g.quiet ? { quiet: true } : {}), ...(g.quiet || g.joined ? { joined: true } : {}) }))]);
}
/** The one to bring first: the newest that is still open (what was said last is asked for first), an old one behind every other, and among the old ones what the log told before what it
 *  could not tell (`behind`: a chat that is only looked through may take thousands of calls); with `now`, one that does not wait after a fault. `old: false` = none of those that were left
 *  out before (their calls of this day are spent). */
const behind = (s) => (!s.old ? 0 : s.quiet ? 2 : 1);
const nextOf = (list, now = null, { old = true } = {}) => list.filter((s) => isOpen(s) && (old || !s.old) && (now === null || num(s.again) <= now)).reduce((m, s) => (!m || (behind(s) === behind(m) ? cmp(s.to, m.to) > 0 : behind(s) < behind(m)) ? s : m), null);
/** About how many calls an open old one still takes: its part that is not walked yet. */
const callsLeft = (s) => Math.max(1, Math.ceil(num(s.calls) * Math.min(1, (num(s.to.at) - num(s.from.at)) / Math.max(1, num((s.top || s.to).at) - num(s.from.at)))));
/** Where all that are open wait: how long the shortest of them does (null: none is open). `day` = how long until the old ones have calls again (0: they have some). */
const restOf = (list, now, day = 0) => list.filter(isOpen).reduce((ms, s) => { const w = Math.max(0, num(s.again) - now, s.old ? day : 0); return ms === null || w < ms ? w : ms; }, null);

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
 * held when the stretch was filed (`held`); in two that became one, where what lay between them was held all along, none does. `you`, `youKnown` = when those of each were
 * said that name the person. `from` = where it was asked down to: later than the old place where the keeping's bound cut the rest away,
 * and then the finished words begin there. The stretch may have become part of another meanwhile (MAX): then the count goes there and that one asks again.
 */
function landed(list, { start, to = null, n = 0, known = 0, you = [], youKnown = [], whole = false, from = null }) {
  const same = list.find((s) => isOpen(s) && cmp(s.to, start) === 0) || null;
  const s = same || list.find((x) => isOpen(x) && cmp(x.from, start) < 0 && cmp(start, x.to) <= 0);
  if (!s) return list;
  const { tries, breaks, again, quiet, you: _named, ...rest } = s, held = num(s.held), stood = Math.min(held - num(s.back), known), came = n + (s.joined ? 0 : known - stood), theirs = [...you, ...(s.joined || held ? [] : youKnown)], named = num(s.you) + theirs.length, when = times(s.named, theirs);
  const now = { ...rest, n: num(s.n) + came, ...(stood ? { back: num(s.back) + stood } : {}), ...(quiet && !came ? { quiet: true } : {}), ...(named ? { you: named } : {}), ...(when.length ? { named: when } : {}), ...(same && to ? { to } : {}), ...(same && whole ? { state: 'done', ...(from && cmp(from, s.from) > 0 ? { from: { at: num(from.at), id: from.id || null } } : {}) } : {}) };
  return list.map((x) => (x === s ? now : x)).filter((x) => !(x.state === 'done' && !num(x.n)));   // nothing was missing after all: nothing to say
}
/** A fault. `code` = the service's own word where it stays ('forbidden', 'not-found', …): every open stretch of the conversation ends. Else one more try is
 *  counted, and the last one ends it. `line` = no answer came at all: counted apart (`breaks`), and ends nothing. → { list, wait } */
function failed(list, { start, code = null, stays = false, line = false, now = 0 }) {
  const ended = (s) => (s.quiet && !LIFTED.has(code) ? null : { ...s, state: 'ended', code: code || 'vendor-error', ended: num(now) });   // of a quiet one nobody knows that anything is missing: it stands, said nowhere, only where a right may still come back
  if (stays) return { list: list.map((s) => (isOpen(s) ? ended(s) : s)).filter(Boolean), wait: 0 };
  const s = list.find((x) => isOpen(x) && cmp(x.to, start) === 0);
  if (!s) return { list, wait: TRIES_MS[0] };
  const n = Math.min(num(line ? s.breaks : s.tries) + 1, TRIES_MS.length + 1), last = !line && n > TRIES_MS.length;
  const wait = last ? 0 : line ? Math.min(LINE_MS, TRIES_MS[Math.min(n, TRIES_MS.length) - 1]) : TRIES_MS[n - 1];
  return { list: list.map((x) => (x !== s ? x : last ? ended(x) : { ...x, [line ? 'breaks' : 'tries']: n, again: now + wait })).filter(Boolean), wait };
}
/** THE RIGHT TO READ IT CAME BACK (`since` = when): a stretch that ended before by such a refusal (`LIFTED`), a quiet one too, is asked for again, once → the list, or null: none of it ended so */
function reopened(list, { since }) {
  const again = (s) => s.state === 'ended' && LIFTED.has(s.code) && num(s.ended) < num(since);
  if (!list.some(again)) return null;
  return list.map((s) => { if (!again(s)) return s; const { state, code, ended, tries, breaks, again: _due, ...open } = s; return open; });
}
const keyOf = (s) => String((s.top || s.to).id);
/** WHAT A PERSON SAW who saw a spot's line ({key, state, you}): of a finished one, its key; of another one that says how many name the person, the key with that number (null: it tells nothing yet). */
const sightOf = (x) => (x.state === 'done' ? String(x.key) : num(x.you) ? `${x.key}@${num(x.you)}` : null);
/** A Mark read: what was brought was told, where its line stood before the person's eyes before that (`seen` = the sights of such lines; 主开发 r17365): who opens a busy
 *  chat marks it read at once, and what lands minutes later is counted nowhere else. What is still missing, and what cannot be had, stays named; of such a one the mark on the row
 *  goes (`named`) where the line told of all that it stands for. Nothing seen here: the same list. */
function markedRead(list, seen = []) {
  const saw = (s) => seen.includes(sightOf({ key: keyOf(s), state: s.state, you: s.you })) && (s.state === 'done' || !!s.named);
  if (!list.some(saw)) return list;
  return list.filter((s) => s.state !== 'done' || !saw(s)).map((s) => { if (!saw(s)) return s; const { named, ...rest } = s; return rest; });
}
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
/** …and of A FOUND MESSAGE READ WHERE IT STANDS (row B-d9d2), again in that shape: a long thread's page there is its first message and then the found reply. `gap` = {from, to}, the two
 *  messages of that page between which others were said (src/channels/slack.js `around`): the hub did not ask for them. Kept nowhere, as nothing of that page is. */
const foundSpots = (gap) => (gap ? [{ before: String(gap.to.id), at: num(gap.to.at), from: num(gap.from.at), to: num(gap.to.at), n: 0, state: 'ended', code: 'too-far' }] : []);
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
/** THE HUB'S OWN WORD, not the service's: a topic whose listing it stopped going through (`settleThreadCut`), or a found message's thread (`foundSpots`). */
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
function newsLine({ n, from, to, where = '', m = null, of = 0, most = false, part = false, old = false, when = stamp }) {
  const match = m === null ? '' : `; ${most && m ? 'up to ' : ''}${m}${of ? ` of the newest ${of}` : ''} match${m === 1 ? 'es' : ''} your rule${part ? ' (only its parts that need no judge and no place were asked)' : ''}`;
  return `${n} earlier message${n === 1 ? '' : 's'}${where ? ` in ${where}` : ''}, ${old ? `missed between ${when(from)} and ${when(to)}` : `said from ${when(from)} to ${when(to)} while this computer was not reading`}, ${n === 1 ? 'was' : 'were'} brought${match}.`;
}
/** An agent has ONE entry for all that was left out before (主开发 r17456): a line for each such stretch, the last NEWS_MAX of them; of the others it says how many messages they were. `was` = what
 *  the entry that waits holds ({olds, more}), `one` = {key, id, n, line} → { olds, more, text }. Five: the entry carries them beside its text, and has 8 KB for that (conversation-deliver.js ABOUT_MAX_BYTES) */
const NEWS_MAX = 5;
function oldNews(was, one) {
  const all = [...((was && was.olds) || []), one], olds = all.slice(-NEWS_MAX), more = num(was && was.more) + all.slice(0, -NEWS_MAX).reduce((n, x) => n + num(x.n), 0);
  return { olds, more, text: [...(more ? [`${more} more earlier messages were brought before these.`] : []), ...olds.map((x) => x.line)].join('\n') };
}

module.exports = { MAX, OLD_MAX, OLD_A_DAY, WALK_MAX, listed, traces, filedOld, PAGES_A_LANDING, TRIES_MS, LINE_MS, SLOW_A_DAY, cmp, placeOf, oldestOf, read, put, isOpen, bounded, filed, nextOf, restOf, callsLeft, judged, withdrawn, landed, failed, reopened, sightOf, markedRead, above, spots, threadSpots, foundSpots, spotIn, among, spotAfter, gaveUp, agentLine, newsLine, oldNews };
