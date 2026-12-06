'use strict';
/**
 * B-5ab4 unit 3, C2 (lane lg-providers, 主开发 r9316 / r9356) — THE ALL-MAIL WALK's ONE WRITER. PURE: no clock (the caller hands
 * `now`), no store, no adapter, no request — this module names no vendor and builds nothing that reaches one.
 *
 * A PERSON's press on a mail account («Fetch all earlier mail», the owner's own, one account at a time) lists every earlier thread of
 * the mailbox in the background, NAMES each once (its first message's subject, sender and date: one naming read a thread) and LANDS
 * the named ones in the account's cold archive (src/channel-cold-store.js land): up to BATCH_MAX threads a landing, collected across
 * listing pages, and what is held is landed at the walk's pause and at a Stop (r9356 fork 1). A thread already hot or already cold
 * is never named again (no naming read is spent on a known key). The record's check (`archive.next`) and the walk's CURSOR move only
 * after the landing's manifest is durable: a stop between any two writes loses nothing and lands nothing twice.
 *
 * THE STATE is the account record's `coldWalk` (v: 1):
 *   on, by ('owner'), at (the press), phase (running | hold | stopped | done | ended), why (a hold's or an end's word), until,
 *   cursor (the listing's page token where the walk goes on: the page the last landing did not finish, or the next one),
 *   counts { listed, skipped, named, unnamed, landed, landings }, facts (a disk hold's numbers), relistFor (the store's owed answer
 *   this walk listed again for), listedBy (the account's own query the cursor belongs to — r9469), covered (the account's Mailbox
 *   setting as it stood at the walk's latest page — the card's words of what it fetched, r9523; never the cursor's), startedAt, endedAt
 * A record of another shape is HELD in place (`foreign`): nothing is written over it, the doors refuse by name.
 */

const CF = require('./channel-cold-format.js');   // the segment's own size equation (pure)

const V = 1;
const PHASES = Object.freeze(['running', 'hold', 'stopped', 'done', 'ended']);
const LIVE = Object.freeze(['running', 'hold']);
/** r9356 fork 1: up to 2 048 named threads a landing (the format's MAX_ROWS); a listing page is at most PAGE_MAX threads. */
const BATCH_MAX = 2048;
const PAGE_MAX = 100;
/** Naming reads a step (the adapter's META_PER_LIST): the share is judged again between two steps. */
const NAME_STEP = 10;
/** r9356 (3): THE MANIFEST's BYTE BOUND — one entry a landing ({seg, rows, bytes}: at most ENTRY_BYTES as JSON writes it), so the
 *  walk ends BY NAME once the next landing's number reaches SEGS_MAX; nothing is dropped (what landed stays, the card says why). */
const MANIFEST_BYTES_MAX = 1024 * 1024;
const ENTRY_BYTES = 64;
const SEGS_MAX = Math.floor(MANIFEST_BYTES_MAX / ENTRY_BYTES);
/** The END words a walk can carry (said by the card; a new press is a new walk from the first page). */
const END_WHYS = Object.freeze(['owner-unknown', 'held', 'adoptable', 'manifest-full', 'archive-full', 'account-id', 'not-supported', 'vendor-limit', 'failed']);   // account-id: an id the archive's head cannot carry (r9469 (b): a refusal that never clears is an END)
/** The HOLD words (no vendor call; looked at again by the pump). */
const HOLD_WHYS = Object.freeze(['disabled', 'bounds', 'index-held', 'vault-locked', 'sign-in', 'backoff', 'budget', 'share', 'live', 'disk', 'archive-not-ready', 'archive-busy', 'failed']);
/** The walk's OWN PACING — not a pause: the share's minute spent, the account's minute spent, the live work first. A pause (every other
 *  hold) lands what is held (r9356 fork 1); the pacing does not, so a landing still carries up to BATCH_MAX threads. */
const PACING = Object.freeze(['share', 'budget', 'live']);
const FOREIGN_WHY = 'record-unknown';

const num = (x, d = 0) => (x !== null && x !== undefined && x !== '' && Number.isFinite(Number(x)) ? Number(x) : d);
const COUNT_KEYS = Object.freeze(['listed', 'skipped', 'named', 'unnamed', 'landed', 'landings']);
const zero = () => COUNT_KEYS.reduce((o, k) => ((o[k] = 0), o), {});

/** The record's walk, read: null (never pressed), the state, or `{foreign: true}` (a shape this release does not know: held in place). */
function readColdWalk(w) {
  if (w === undefined || w === null) return null;
  if (typeof w !== 'object' || Array.isArray(w) || w.v !== V || !PHASES.includes(w.phase)) return { foreign: true, why: FOREIGN_WHY };
  const counts = zero();
  for (const k of COUNT_KEYS) counts[k] = Math.max(0, Math.floor(num(w.counts && w.counts[k])));
  return {
    v: V, on: w.on === true, by: w.by === 'owner' ? 'owner' : null, at: num(w.at), phase: w.phase,
    why: typeof w.why === 'string' ? w.why : null, until: w.until == null ? null : num(w.until),
    cursor: typeof w.cursor === 'string' && w.cursor ? w.cursor : null, counts, facts: factsOf(w.facts),
    relistFor: typeof w.relistFor === 'string' && w.relistFor.length <= 4096 ? w.relistFor : null,
    listedBy: typeof w.listedBy === 'string' && w.listedBy.length <= 4096 ? w.listedBy : null,
    covered: coveredOf(w.covered),
    startedAt: num(w.startedAt), endedAt: w.endedAt == null ? null : num(w.endedAt),
  };
}
/** a disk hold's facts (the by-itself floor's numbers, or «unread») — numbers only, nothing else kept */
function factsOf(f) {
  if (!f || typeof f !== 'object') return null;
  if (f.unread === true) return { unread: true };
  return Number.isFinite(Number(f.free)) && Number.isFinite(Number(f.floor)) ? { free: Number(f.free), floor: Number(f.floor) } : null;
}
/** The account's Mailbox setting as the walk listed under it (r9523: an ENDED walk names what it fetched): its three plain fields,
 *  bounded — the scope's word, the labels, the query — or null. Words only; never a token, never what the cursor belongs to. */
function coveredOf(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  const str = (x, max) => (typeof x === 'string' && x.length <= max ? x : '');
  return { scope: str(c.scope, 32), labels: str(c.labels, 4096), query: str(c.query, 4096) };
}
/** The PERSON's press: a walk that is on stays as it is; a stopped walk goes ON from its cursor (its counts kept; a walk stopped on
 *  its first page has none: that page again); after an end or a done, a NEW walk from the first page (a second walk names only what
 *  is neither hot nor cold: it adds nothing that stands). */
function begin(s, now) {   // the person's press — named `begin`: the models door's census reads any call named press as its mint
  if (s && s.foreign) return { state: s, said: 'foreign' };
  if (s && s.on && LIVE.includes(s.phase)) return { state: s, said: 'already' };
  const goesOn = !!(s && s.phase === 'stopped');
  const state = { v: V, on: true, by: 'owner', at: now, phase: 'running', why: null, until: null, cursor: goesOn ? s.cursor : null, counts: goesOn ? { ...s.counts } : zero(), facts: null, relistFor: goesOn ? s.relistFor : null, listedBy: goesOn ? s.listedBy : null, covered: goesOn ? s.covered : null, startedAt: goesOn ? s.startedAt : now, endedAt: null };
  return { state, said: goesOn ? 'goes-on' : 'started' };
}
/** The PERSON's stop: nothing more is read; what landed stays; the cursor and the counts are kept (a later press goes on from it). */
function stop(s, now) {
  if (!s || s.foreign || !s.on) return { state: s, said: s && s.foreign ? 'foreign' : 'not-on' };
  return { state: { ...s, on: false, phase: 'stopped', why: null, until: null, facts: null, endedAt: now }, said: 'stopped' };
}
/** A hold (no vendor call, said by its why — a disk hold with its numbers) until `until`. */
const hold = (s, why, until, facts = null) => ({ ...s, phase: 'hold', why: HOLD_WHYS.includes(why) ? why : 'live', until: until == null ? null : num(until), facts: why === 'disk' ? factsOf(facts) : null });
/** Back to running after a hold that cleared. */
const run = (s) => (s.phase === 'hold' ? { ...s, phase: 'running', why: null, until: null, facts: null } : s);
/** The END, by name: the walk is off; what landed stays. */
const end = (s, why, now) => ({ ...s, on: false, phase: 'ended', why: END_WHYS.includes(why) ? why : 'failed', until: null, facts: null, endedAt: now });
/** THE LISTING OWED AGAIN (a torn segment, a lost tail — the store's answer `owed`): once for that answer, from the first page. */
const relist = (s, owed) => ({ ...s, cursor: null, relistFor: String(owed) });
/** The setting a page was listed under (r9523), kept for the card — written with any save, unlike the cursor's own query. */
const coveredAt = (s, c) => ({ ...s, covered: coveredOf(c) });
/** The listing's end reached with nothing held: done. */
const done = (s, now) => ({ ...s, on: false, phase: 'done', why: null, until: null, facts: null, cursor: null, endedAt: now });
/** A page judged: its ids listed, those already hot or cold skipped (no naming read), named, or not named (both reads failed). */
function counted(s, { listed = 0, skipped = 0, named = 0, unnamed = 0 } = {}) {
  const c = { ...s.counts };
  c.listed += Math.max(0, listed); c.skipped += Math.max(0, skipped); c.named += Math.max(0, named); c.unnamed += Math.max(0, unnamed);
  return { ...s, counts: c };
}
/** A landing whose manifest is durable: its rows counted, the cursor moved to where the walk goes on — with the query that cursor
 *  belongs to (`listedBy`: the account's own setting as it stood at that page; r9469 — another query's token is never handed on). */
function landed(s, { rows, cursor, listedBy = undefined, landings = 1 }) {
  const c = { ...s.counts };
  c.landed += Math.max(0, rows); c.landings += Math.max(0, landings);
  return { ...s, counts: c, cursor: typeof cursor === 'string' && cursor ? cursor : null, ...(listedBy !== undefined ? { listedBy: typeof listedBy === 'string' && listedBy ? listedBy : null } : {}) };
}
/** May this named thread land? The segment format's own refusals, judged for ONE thread before it joins a batch (a landing is ONE
 *  build: a thread it would refuse would refuse the whole landing): a well-formed id and title, text people, a whole date, its line
 *  and its names entry inside the format's bounds. A thread that cannot land is counted with those that could not be read. */
const enc8 = new TextEncoder(), loose8 = new TextDecoder('utf-8', { ignoreBOM: true });
const wellFormed = (x) => typeof x === 'string' && loose8.decode(enc8.encode(x)) === x;
function fits(t) {
  if (!t || !wellFormed(t.id) || !t.id || !wellFormed(t.title) || !t.title || !wellFormed(t.participants == null ? '' : t.participants)) return false;
  if (!Number.isSafeInteger(t.lastAt) || t.lastAt < 1) return false;
  const l = { id: t.id, title: t.title, participants: t.participants || '', lastAt: t.lastAt };
  return enc8.encode(JSON.stringify(l) + '\n').length <= CF.MAX_LINE && enc8.encode(CF.namesEntry(l) + '\n').length <= CF.MAX_ENTRY;
}
/** Before a page joins the batch: land what is held first when the two would pass BATCH_MAX (a landing never passes the format's rows). */
const landFirst = (held, page) => held > 0 && held + page > BATCH_MAX;
/** r9356 (3): may the next landing be written? false once its number reaches the manifest's bound. */
const manifestRoom = (next) => num(next) < SEGS_MAX;
/** r9356 (1): THE RATE the first words may say — threads a day at this share, from numbers the hub HOLDS (the share of the account's
 *  minute in units, the units a thread costs). No total: the hub holds no count of a mailbox's threads without a vendor read. */
function threadsPerDay({ shareUnitsPerMin, unitsPerThread }) {
  const u = num(shareUnitsPerMin), t = num(unitsPerThread);
  if (!(u > 0) || !(t > 0)) return 0;
  return Math.floor((u * 60 * 24) / t);
}
/** r9356 (5): A LANDING's BYTES, by the segment format's own size equation («512 + 24·rows + 8 + namesLen + rowsLen», src/channel-cold-
 *  format.js) over the lines this walk lands ({id, title, participants, lastAt}) — the archive's size the removal's sentence says, summed
 *  on the record at each landing (test-channel-allmail-walk pins it equal to the bytes build() makes). */
function segmentBytes(threads) {
  const enc = new TextEncoder();
  let n = CF.HEAD_BYTES + 24 * threads.length + 8;
  for (const t of threads) { const l = { id: t.id, title: t.title, participants: t.participants || '', lastAt: t.lastAt }; n += enc.encode(CF.namesEntry(l) + '\n').length + enc.encode(JSON.stringify(l) + '\n').length; }
  return n;
}
/** The card's view (no cursor: a token is the vendor's, never shown). */
function viewOf(s) {
  if (!s) return null;
  if (s.foreign) return { foreign: true, why: s.why || FOREIGN_WHY };
  return { on: s.on, phase: s.phase, why: s.why, until: s.until, facts: s.facts || null, counts: { ...s.counts }, covered: s.covered || null, startedAt: s.startedAt, endedAt: s.endedAt };
}

module.exports = { V, PHASES, LIVE, PACING, BATCH_MAX, PAGE_MAX, NAME_STEP, MANIFEST_BYTES_MAX, ENTRY_BYTES, SEGS_MAX, END_WHYS, HOLD_WHYS, FOREIGN_WHY, readColdWalk, begin, stop, hold, run, end, done, relist, counted, landed, coveredOf, coveredAt, fits, landFirst, manifestRoom, threadsPerDay, segmentBytes, viewOf };
