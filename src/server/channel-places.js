'use strict';
/**
 * WHERE THE MESSAGES OF A CONVERSATION STAND, READ OFF THE HUB'S LOOP (B-54e3, 主开发 r16155 / r16185).
 *
 * A message is plain, a quote, or in a thread by the messages around it (src/channel-thread.js, the one classifier), so every
 * page, every agent's read, every watcher's place rule and a reply to a message ask one INDEX over the conversation's newest
 * records. It used to be made in the asker's turn of the loop: 5,000 records read, parsed, viewed and indexed at once. Here
 * nobody makes it in a turn of their own: whoever asks WAITS, bounded, for
 *   an ENTRY = the newest records, read by the store off the loop (both files of the conversation), viewed in slices;
 *   an INDEX = made over the entry in slices (Thr.indexPasses), again after a write.
 *
 * THE LINE (one for the whole hub): at most two logs are read at once and one build is in its slices at a time; a person's ask
 * goes before a background one; a build nobody waits for any more, and that has not begun, is not begun. One build a
 * conversation: who asks meanwhile joins it.
 * THE BOUND: who waited `waitMs` is answered `{ unknown: 'late' }` and says so in its own words; the build goes on. `owe` = tell
 * the conversation when it lands (a page drawn without its places, the chips of a changed thread), or that it was given up.
 * A READ THAT DOES NOT COME BACK gives its place in the line up at `waitMs`: the other conversations go on. Its own build stands with it:
 * who asks for that conversation is answered «late» at once, and no second read of it is begun. `out` of them at most stand beside the
 * line (each holds one of the program's file threads, two at its last step); while so many are out, a further one keeps its place.
 * WHAT LANDS MEANWHILE, by the store's own six words (`hear`): an append, a widened place and an older page are folded in; a trim
 * and a rewrite (the owner's «Clear content») drop the entry and the build; a side line is no matter of an index; a word this
 * file does not know drops. Dropped too: a name given, the name field changed, the account signed in again or gone, the row
 * another. Who waited on a dropped build gets one new one; dropped again: `{ unknown: 'moved' }`.
 * An entry is published whole or not at all; a build that failed keeps nothing, and all who joined hear it: `{ unknown: 'unread' }`.
 * An index in the making finishes over its own snapshot; who asked after a later write waits for the next: two at most.
 * THE ASKER'S OWN RECORDS (`own`: an older page, a vendor's page, a batch a watcher judges) are laid over the entry for that one
 * answer and never kept in it.
 * MEMORY: `entries` conversations and `bytes` of log at most, the least used first out, never one somebody waits on (`census`).
 *
 * The engine hands: `standing(a, c)` = what an answer hangs on ({ row, linkedAt }, null = no such conversation) · `viewer(a)` =
 * { view(record), mark, holds(mark) } with the account's own ids and the name field asked ONCE (`mark` = what they were, `holds` = a
 * record viewed with that mark reads the same today) · `note` = a record seen (the message-to-conversation map) · `landed` = the telling · `apart(a)` = its service
 * lists a thread's replies by themselves, so a walk of one may file thousands of old ones at the log's end.
 */
const { walkSliced, WALK_SLICE_MS } = require('../channel-store.js');
const Thr = require('../channel-thread.js');
const { cacheRow } = require('../cache-bounds.js');
const LC = require('./loop-counts.js');

const LIMITS = Object.freeze({
  records: 5000, beside: 5000, tailBytes: 32 * 1024 * 1024, windowBytes: 256 * 1024,   // an entry: its records; replies read beside them where the service lists a thread by itself (one brought late stands at the log's end in one piece); the most of the log read for them; one window (its parse is one stretch)
  entries: 32, bytes: 160 * 1024 * 1024,   // what stands
  reads: 2,        // logs read at once
  out: 6,          // reads past their bound that stand beside the line (with the two: half of the program's 32 file threads at most)
  waitMs: 20000,   // who waits: the house's person bound
  agentMs: 10000,  // …an agent's read, whose command ends at 15 s (src/cli-call.js BUDGETS.read): «could not be read just now» is said while it listens
  pageMs: 5000,    // …a window's page, whose own rows are in hand by then
  sendMs: 5000,    // …a send: every read of the saved messages on its road together (src/server/channels-outbound.js)
  ixMs: 1000,      // …and its ask of an index whose entry stands
  small: 200,      // a list this short is walked in one stretch, without a turn of its own
  gone: 4096,      // conversations whose entry went, and why (the hour's line)
});
const LATE = Object.freeze({ late: true }), STOPPED = Object.freeze({ stopped: true });
const codeOf = (e) => String((e && (e.code || e.name)) || 'error');

/** A line with `n` places: the first person's ask in it goes first, else the first who came. */
function lineOf(n) {
  let busy = 0;
  const q = [];
  const pull = () => { while (busy < n && q.length) { const i = q.findIndex((x) => x.who.person); const [x] = q.splice(i < 0 ? 0 : i, 1); busy++; x.go(); } };
  return { enter: (who) => new Promise((go) => { q.push({ who, go }); pull(); }), leave: () => { busy--; pull(); }, size: () => busy + q.length };
}

function createChannelPlaces({ store, standing, viewer, note = () => {}, landed = () => {}, apart = () => false, log = console, sliceMs = WALK_SLICE_MS, onSlice = null, limits = {}, clock = () => performance.now() } = {}) {
  const L = { ...LIMITS, ...limits };
  const entries = new Map();   // key → the entry that stands, the least used first
  const builds = new Map();    // key → the build in the line or in its work
  const owed = new Map();      // key → { page, keys, again }: told when the entry lands
  const goneWhy = new Map(), failing = new Set(), out = new Set();   // `out`: the builds whose read is past its bound and not back
  const isOut = (k) => { for (const b of out) if (b.k === k) return true; return false; };
  const reads = lineOf(L.reads), slices = lineOf(1), stops = new Set();
  let stopped = false, reading = 0;
  const keyOf = (adapterId, convId) => `${adapterId}/${convId}`;
  const sameStand = (a, b) => !!a && !!b && a.row === b.row && a.linkedAt === b.linkedAt;

  /** Wait for `p` (it never rejects) until the instant, counted among those who wait on `who`. */
  function waitOn(who, p, until, person) {
    return new Promise((done) => {
      let t = null;
      const end = (v) => { if (!stops.delete(end)) return; clearTimeout(t); who.waits--; done(v); };
      who.waits++; if (person) who.person = true;
      stops.add(end);
      if (Number.isFinite(until)) { t = setTimeout(() => end(LATE), Math.max(0, until - clock())); if (t.unref) t.unref(); }
      p.then(end);
    });
  }
  async function walk(items, fn, what, alive) {
    if (items.length <= L.small) { const t0 = clock(); for (const x of items) fn(x); const busyMs = clock() - t0; LC.max('threadSliceMaxMs', busyMs); return { done: true, busyMs }; }
    const w = await walkSliced(items, fn, { sliceMs, onSlice, what, alive });
    LC.max('threadSliceMaxMs', w.maxSliceMs);
    return w;
  }
  /** → { ix, ms } | null (dropped on the way) */
  async function indexOver(records, convId, alive) {
    const m = Thr.indexPasses(records, { convId });
    let ms = 0;
    for (const p of m.passes) { const w = await walk(p.items(), p.step, 'thread-index', alive); if (!w.done) return null; ms += w.busyMs; }
    return { ix: m.done(), ms };
  }

  // ── what stands ──
  function drop(k, why) {
    const b = builds.get(k);
    if (b && b.began) { b.dropped = why; builds.delete(k); }
    if (!entries.delete(k)) return;
    goneWhy.delete(k); goneWhy.set(k, why);
    if (goneWhy.size > L.gone) goneWhy.delete(goneWhy.keys().next().value);
  }
  function dropAccount(adapterId, why) {
    for (const k of new Set([...entries.keys(), ...builds.keys()])) if (k.startsWith(`${adapterId}/`)) drop(k, why);
  }
  function fit(keep) {
    let bytes = 0;
    for (const e of entries.values()) bytes += e.bytes;
    for (const [k, e] of entries) {
      if (entries.size <= L.entries && bytes <= L.bytes) return;
      if (e === keep || e.waits > 0) continue;
      bytes -= e.bytes; drop(k, 'pushed-out');
    }
  }
  function usable(k, at) {
    const e = entries.get(k);
    if (!e) return null;
    if (!sameStand(e.at, at)) { drop(k, 'account-changed'); return null; }
    if (!viewer(e.adapterId).holds(e.mark)) { drop(k, 'name-given'); return null; }
    entries.delete(k); entries.set(k, e);
    return e;
  }
  function put(e, r) { if (r && r.vendorId) { e.recs.set(String(r.vendorId), r); note(e.adapterId, e.convId, String(r.vendorId)); } }
  /** One write of the store's into an entry (a copy it already holds is kept). */
  function fold(e, w, view) {
    const n = e.recs.size;
    let moved = false;
    if (w.kind === 'place') {
      for (const p of w.patched || []) { const r0 = e.recs.get(String(p.vendorId)); if (r0) { e.recs.set(String(p.vendorId), Thr.applyPlace(r0, p)); moved = true; } }
    } else {
      let fresh = (w.fresh || []).filter((r) => r && r.vendorId && !e.recs.has(String(r.vendorId)));
      // an older page: the newest of it, while the entry holds fewer than its records and nothing is missing between the two. A page that lands further down
      // (B-7169: what a catch-up left out) belongs to it though it holds that many already, the newest of it, up to what a read of the log would hold
      if (w.kind === 'prepend' && fresh.length) {
        let low = null; for (const r of e.recs.values()) if (!low || Thr.cmpRecord(r, low) < 0) low = r;
        const most = Math.max(0, L.records + L.beside - n), inside = low && most ? fresh.filter((r) => Thr.cmpRecord(r, low) > 0).sort(Thr.cmpRecord).slice(-most) : [], older = low ? fresh.filter((r) => Thr.cmpRecord(r, low) <= 0) : fresh, room = Math.max(0, L.records - n - inside.length);
        fresh = [...(e.whole && room ? older.sort(Thr.cmpRecord).slice(-room) : []), ...inside];
      }
      for (const r of fresh) put(e, view(r));
    }
    if (e.recs.size > n) { e.bytes += (e.recs.size - n) * e.each; moved = true; }
    if (moved) { e.ver++; e.why = w.kind === 'prepend' ? 'older-page' : w.kind; }
  }
  /** THE STORE'S WRITE HOOK: after its bytes are durable. */
  function hear(adapterId, convId, w) {
    const k = keyOf(adapterId, convId), kind = w && w.kind;
    if (kind === 'side') return;
    if (kind !== 'append' && kind !== 'place' && kind !== 'prepend') { drop(k, kind === 'trim' ? 'trim' : kind === 'rewrite' ? 'cleared' : 'other'); return; }
    const b = builds.get(k), e = entries.get(k);
    if (b && b.began) b.heard.push(w);
    if (e) { fold(e, w, viewer(adapterId).view); fit(e); }
  }

  // ── one build ──
  async function run(b) {
    const { k, adapterId, convId } = b;
    let got = null, seat = true, t = null;
    const leave = () => { if (seat) { seat = false; reads.leave(); } };
    await reads.enter(b);
    try {
      if (stopped) return STOPPED;
      if (!b.waits && !owed.has(k)) return { left: true };
      b.at = standing(adapterId, convId);
      if (!b.at) return { dropped: 'account-changed' };
      b.began = true;   // from here on what lands is heard
      LC.max('threadWarmsMax', ++reading);
      const over = () => { if (out.size < L.out) { out.add(b); leave(); } else wait(); };   // no room beside the line: it asks again
      const wait = () => { t = setTimeout(over, L.waitMs); if (t.unref) t.unref(); };
      wait();
      try { got = await store.readTailSettled(adapterId, convId, { limit: L.records, ...(apart(adapterId) ? { beside: L.beside } : {}), windowBytes: L.windowBytes, maxBytes: L.tailBytes, placed: true }); } finally { reading--; }
    } finally { clearTimeout(t); out.delete(b); leave(); }
    if (got.sidesUnread) return { failed: got.sidesUnread };
    // a log replaced under both reads: by an older page alone the newest records are the same in either file
    if (got.stale && !b.heard.some((w) => w.kind === 'prepend')) return { dropped: b.dropped || 'other' };
    await slices.enter(b);
    try {
      const v = viewer(adapterId), records = got.records || [], bytes = Number(got.bytes) || 0;
      const e = { adapterId, convId, at: b.at, mark: v.mark, recs: new Map(), bytes, each: records.length ? Math.ceil(bytes / records.length) : 1024, whole: got.whole === true || records.length >= L.records, ver: 1, ix: null, ixVer: 0, why: 'entry', making: null, waits: 0, person: false };
      const alive = () => !stopped && !b.dropped;
      const w = alive() ? await walk(records, (r) => put(e, v.view(r)), 'thread-entry', alive) : { done: false };
      if (stopped) return STOPPED;
      if (b.dropped || !w.done) return { dropped: b.dropped || 'other' };
      const v2 = viewer(adapterId);
      if (!sameStand(b.at, standing(adapterId, convId))) return { dropped: 'account-changed' };
      if (!v2.holds(v.mark)) return { dropped: 'name-given' };
      for (const x of b.heard) fold(e, x, v2.view);
      e.why = 'entry';
      builds.delete(k); entries.set(k, e);
      LC.work('threadEntries', { why: goneWhy.get(k) || 'first', by: b.by, ms: w.busyMs });
      goneWhy.delete(k); failing.delete(k); fit(e);
      return { e };
    } finally { slices.leave(); }
  }
  function begin(k, adapterId, convId, by) {
    const b = { k, adapterId, convId, by, person: false, waits: 0, began: false, dropped: null, heard: [], at: null, p: null };
    builds.set(k, b);
    b.p = run(b).catch((err) => ({ failed: codeOf(err) })).then((r) => {
      if (builds.get(k) === b) builds.delete(k);
      if (r.failed && !failing.has(k)) { failing.add(k); log.warn(`[channels] ${k}: where its messages stand could not be read (${r.failed}) — said once until it can`); }
      if (owed.has(k)) settle(k, adapterId, convId, r);
      return r;
    });
    LC.max('threadLineMax', builds.size);
    return b;
  }

  // ── the index over an entry ──
  function make(k, e, by) {
    return (async () => {
      await slices.enter(e);
      try {
        const alive = () => !stopped && entries.get(k) === e;
        if (!alive()) return null;
        const ver = e.ver, why = e.why;   // the snapshot is taken when its turn comes: it holds every write until then
        const x = await indexOver([...e.recs.values()], e.convId, alive);
        if (x && alive()) { e.ix = x.ix; e.ixVer = ver; LC.work('threadIndexes', { why, by, ms: x.ms }); }
        return null;
      } finally { e.making = null; slices.leave(); }
    })().catch((err) => { log.warn(`[channels] ${k}: the index of where its messages stand could not be made: ${(err && (err.code || err.name)) || 'error'}`); return { failed: codeOf(err) }; });
  }
  /** → the index of the entry as it stands now or later; null = the entry went meanwhile; LATE | STOPPED | { failed } */
  async function indexOf(k, e, until, person, by) {
    for (const want = e.ver; e.ixVer < want;) {
      if (entries.get(k) !== e) return null;
      if (!e.making) e.making = make(k, e, by);
      const r = await waitOn(e, e.making, until, person);
      if (r) return r;
    }
    return entries.get(k) === e ? { ix: e.ix } : null;
  }
  /** …with the asker's own records laid over it, for this answer alone. */
  async function laidOver(k, adapterId, convId, e, own, until, person, by) {
    const v = viewer(adapterId), who = { waits: 0, person: false };
    const p = (async () => {
      await slices.enter(who);
      try {
        const x = await indexOver([...(e ? e.recs.values() : []), ...own.map((r) => v.view(r))], convId, () => !stopped && who.waits > 0);
        if (x) LC.work('threadIndexes', { why: 'page', by, ms: x.ms });
        return x ? { ix: x.ix } : STOPPED;
      } finally { slices.leave(); }
    })().catch((err) => ({ failed: codeOf(err) }));
    const r = await waitOn(who, p, until, person);
    return r.ix && e && entries.get(k) !== e ? null : r;
  }

  /** THE ONE QUESTION: where the messages of this conversation stand → { ix } | { unknown: 'late' | 'unread' | 'moved' | 'stopped' }.
   *  After it the asker looks again at whatever its answer hangs on (the row, the account, the grants): it has waited.
   *  `standing: true` = only where the entry stands (a send: it never waits for a read of the log): else { unknown: 'none' }, nothing begun. */
  async function placesFor(adapterId, convId, { by = 'other', own = null, waitMs = L.waitMs, person = true, standing: only = false } = {}) {
    const k = keyOf(adapterId, convId), until = clock() + waitMs, mine = (own || []).filter((r) => r && r.vendorId);
    for (let built = 0; ;) {
      if (stopped) return { unknown: 'stopped' };
      const at = standing(adapterId, convId), e = at ? usable(k, at) : null;
      let r;
      if (at && !e) {
        if (only) return { unknown: 'none' };
        if (built === 2) return { unknown: 'moved' };
        if (isOut(k)) { LC.inc('threadLate'); return { unknown: 'late' }; }   // its read has not come back: nobody waits for it again
        const b = builds.get(k) || begin(k, adapterId, convId, by);
        r = await waitOn(b, b.p, until, person);
        if (!r.left) built++;
        if (r.e || r.dropped || r.left) continue;
      } else {
        const over = e ? mine.filter((x) => !e.recs.has(String(x.vendorId))) : mine;
        r = over.length || !e ? await laidOver(k, adapterId, convId, e, over, until, person, by) : await indexOf(k, e, until, person, by);
        if (r === null) continue;
        if (r.ix) return { ix: r.ix };
      }
      if (r === LATE) { LC.inc('threadLate'); return { unknown: 'late' }; }
      return r === STOPPED ? { unknown: 'stopped' } : { unknown: 'unread', code: r.failed || 'error' };
    }
  }

  // ── told when it lands ──
  const wordOf = (o) => (o.page ? 'redraw' : 'chips');   // who asks, in the hour's line
  /** The conversation is owed a word when its entry lands: a page went out without its places (`page`), a thread's chip was not
   *  told (`keys`). One mark a conversation. */
  function owe(adapterId, convId, { page = false, keys = [] } = {}) {
    if (stopped) return;
    const k = keyOf(adapterId, convId), o = owed.get(k) || { page: false, keys: new Set(), again: false };
    if (page) o.page = true;
    for (const x of keys) o.keys.add(x);
    const e = entries.get(k);
    o.of = e ? { e, ver: e.ver } : null;   // what is owed is in the entry as it stands NOW: an index made before says it wrong
    owed.set(k, o);
    if (builds.has(k) || isOut(k)) return;   // its end tells
    if (e) settle(k, adapterId, convId, { e }); else begin(k, adapterId, convId, wordOf(o));
  }
  async function settle(k, adapterId, convId, r) {
    const o = owed.get(k);
    if (r.stopped) return;
    let x = r.e ? await indexOf(k, r.e, Infinity, false, wordOf(o)) : null;
    if (x === STOPPED || owed.get(k) !== o) return;
    if (x && x.ix && o.of && o.of.e === r.e && r.e.ixVer < o.of.ver) return;   // owed again meanwhile: that ask tells all of it, by the later index
    if (builds.has(k)) return;   // two words were owed and waited together, and the entry went: the other began the build, whose end tells both
    if (!r.failed && !(x && x.failed) && !(x && x.ix) && !o.again) { o.again = true; begin(k, adapterId, convId, wordOf(o)); return; }   // dropped on the way: one more
    owed.delete(k);
    try { landed(adapterId, convId, { page: o.page, keys: [...o.keys], ix: (x && x.ix) || null }); } catch (err) { log.warn(`[channels] ${k}: the word that its places landed could not be told: ${(err && (err.code || err.name)) || 'error'}`); }
  }

  function stop() { stopped = true; owed.clear(); for (const end of [...stops]) end(STOPPED); }
  const standingNow = () => { let records = 0; for (const e of entries.values()) records += e.recs.size; return { entries: entries.size, records }; };
  /** the memory census's row: the bytes of log the standing entries were read from (records folded in since: at the entry's mean) */
  function census() {
    let bytes = 0;
    for (const e of entries.values()) bytes += e.bytes;
    return cacheRow('channel thread places', { bytes, count: entries.size, unit: `conversations (their newest ${L.records} records at most, and the index over them)`, ceiling: L.bytes, enforced: { by: ['src/server/channel-places.js#fit'], when: `at each entry landed and each record folded in: the least used out past ${L.entries} conversations or the ceiling, never one somebody waits on; at most ${L.reads} more in the reading, ${L.tailBytes / 1048576} MB of log each` } });
  }
  return { placesFor, owe, hear, drop, dropAccount, stop, standing: standingNow, census, LIMITS: L };
}

module.exports = { createChannelPlaces, LIMITS };
