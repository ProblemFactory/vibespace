'use strict';
// B-f37d C3 (lane hub-loop-stalls, 主开发 r8138 / r8393 / r8399): THE PROMOTE DOORS — every road where a conversation's NAME arrives
// from outside and the row it needs may be a COLD thread of the account's archive (src/channel-cold-store.js, C1b).
// AN ACCOUNT HAS AN ARCHIVE only when its RECORD says so (rec.archive.next above zero — the walk's own record write) AND the store is
// started (a person's act: that file's head). Otherwise every door here answers in the same turn as the release does: no await, no read, one lookup.
// THE PROMOTE (memo F5; D1 «no tombstone»): ONE journaled birth of the release's row — entry() plus the cold line's facts, readAt the
// LIVE record's linkedAt, no listedAt, app only when true, tracked deleted (admitListed's own fill) — inside ONE index update that writes
// NOTHING when the key is already hot. The cold copy is never written.
// THE SHADOW IS DERIVED (must 1): after EACH good ready of an account this module walks the account's hot keys in slices of 5 000 (the
// unlisted ones too) and tells the store; the net (src/channel-store.js entry()) tells it of every later birth in the birth's own turn.
// THE GATE IS A FACT OF THE KEY (D2): a key whose promote is in flight stays in `inflight` until store.index.landed(key). Every door asks
// that table FIRST, so a second request during the first one's durable wait waits too. ONE rule for every route that needs a row.
// AN ARCHIVE NOT READ (must 4, 主开发 r8399): PENDING holds — named() answers «cannot say» (true) for a key that is not hot, a background
// pass waits a bounded time. FAILED runs hot-only AS TODAY — a key that is not hot is fresh and born by the net, counted «born while the
// archive was not read» and said once on the card; the pass after the next good ready hides any cold copy under such a row.
// «Skipped, stays cold» is the rule only where the archive IS read and one line of it could not be.
// A REFUSAL IS NAMED (the code table): never «No such conversation» for a thread on disk.
const crypto = require('crypto');

const SLICE = 5000;          // hot keys told to the store a turn (m4: a slice under 7 ms on the quiet machine)
const PERSON_MS = 20000;     // a person's door: its own deadline, under the store's (ready 30 s, a read 30 s) and the journal's 60 s
const AGENT_READ_MS = 10000; // an agent's reading verb: under the CLI's own 15 s
const AGENT_WRITE_MS = 25000;
const PASS_WAIT_MS = 10000;  // a background pass waits this long for a PENDING ready, then holds (never for a failed one)
const HELD_MAX = 2000;       // r8434: ids a background road HOLDS for an account (the adapter's own kept changed set is as long) — past it the walk offers them again
const RETRY_MS = 60000;      // a FAILED ready is asked again by a background pass no sooner than this (a person's door asks at each need)

/** THE CODE TABLE: every refusal a door can meet → its status and the words a person reads (never «No such conversation») */
const WORDS = Object.freeze({
  'cold-not-ready': [503, 'The older mail of this account is still being read — try again in a moment'],
  'archive-not-ready': [503, 'The older mail of this account is still being read — try again in a moment'],
  'archive-unreadable': [503, 'The older mail of this account cannot be read now'],
  'cold-reader-ended': [503, 'The older mail of this account cannot be read now — try again'],
  'archive-over-ceiling': [507, 'Too much older mail is held in memory now: this account\'s older mail is not read'],
  'cold-gone': [410, 'This account is being removed'],
  'cold-held': [503, 'This account\'s older mail is held'],
  'cold-adoptable': [503, 'This account\'s older mail waits until older mail is switched on for it'],
  'cold-lost': [503, 'Part of this account\'s older mail could not be found'],
  'cold-torn': [503, 'Part of this account\'s older mail could not be read'],
  'cold-listing-owed': [503, 'This account\'s older mail is being listed again'],
  'row-not-landed': [503, 'This conversation is not on disk yet; nothing was sent or changed'],   // r8434 (iii): a row a background road bore — never «this older thread»
  'cold-not-landed': [503, 'This older thread could not be opened now; nothing was sent or changed'],   // its OWN code (r8418 must 3): never the index's «Saved, but not on disk yet»
  'cold-pending': [503, 'This older thread is still being opened; nothing was sent or changed'],
});
const refusal = (code, extra = {}) => { const w = WORDS[code] || WORDS['archive-unreadable']; return { ok: false, status: w[0], code: WORDS[code] ? code : 'archive-unreadable', error: extra.why ? `${w[1]} (${extra.why})` : w[1], retryAfterSec: w[0] === 503 ? 5 : null }; };

/** the archive's OWNER: 16 hex of sha1 over the record's mailbox identity (its keys sorted), or null when the record holds none */
function ownerOf(rec) {
  const id = rec && rec.identity;
  if (!id || typeof id !== 'object') return null;
  const parts = Object.keys(id).sort().filter((k) => id[k] != null && String(id[k]) !== '').map((k) => `${k}=${String(id[k])}`);
  return parts.length ? crypto.createHash('sha1').update(parts.join('\n')).digest('hex').slice(0, 16) : null;
}
/** B-5ab4 (主开发 r13975): the EARLIER link's time a record took its archive back from (its record says so at its link), else null */
const takenFromOf = (rec) => { const a = rec && rec.archive; return a && Number.isSafeInteger(a.takenFrom) ? a.takenFrom : null; };
/** does the RECORD say an archive exists (its check: next above zero) — read from memory; a record with none is the release's */
const archiveOf = (rec) => { const a = rec && rec.archive; return !!(a && typeof a === 'object' && Number.isSafeInteger(a.next) && a.next > 0); };
const AGENT_BEARER = /^Bearer\s+(vsst_|jbt_)/i;
const TAKEBACK_WAIT_MS = 4000;   // 主开发 r13977 K5: a link waits this long at most for the listing of earlier archives (a miss: nothing taken, said)

function create(ctx) {
  const { store, adapterRecords, log = console, notify } = ctx;
  const clock = typeof ctx.now === 'function' ? ctx.now : Date.now;   // B-f37d C5 unit C's second follow (r9879 (2)): the retry time's clock
  const cold = store && store.cold;
  const inflight = new Map();   // key → its promote's promise; left only once store.index.landed(key)
  // r8434 THE LAW: AN ID A BACKGROUND ROAD HOLDS IS NEVER LOST — every hold kept HERE, per account (bounded), with the road that
  // offers it again: the account's next pass on the SAME road once the archive is no longer pending (the listing's page, the feed's
  // births, the changed ids / hints); past HELD_MAX the account's listing walk offers it again (discoverSoon). No vendor call is added.
  const held = new Map();      // account id → Map(id → { road, c (a listed / born conversation's facts) | null, at, passes })
  const leaving = new WeakSet(); // r8418 must 1: the RECORDS whose removal has begun — marked at its START, before its rows are deleted
  const acc = new Map();        // account id → { state: 'pending'|'ready'|'failed', p, owner, linkedAt, verdict, code, at, passed, bornWhileNotRead }
  const said = new Set();
  const warn = (line) => { try { (log.warn || log.log || console.warn).call(log, line); } catch { } };
  const sayOnce = (k, line) => { if (said.has(k)) return; said.add(k); warn(line); };
  const turn = () => new Promise((z) => setImmediate(z));
  // C4a (主开发 r8567 line 6): ONE WHOLE PUSH at every change of an archive's state — ready, failed, failed to ready, a landed
  // segment's swap, a torn mark, a removal: the first read's shape (a bare notify — the client marks its loaded lists stale and
  // reads the range on screen again; an account card is re-armed by its new total), ONE a wave however many accounts settle
  let wave = null;
  function pushWhole() { if (wave || typeof notify !== 'function') return; wave = setImmediate(() => { wave = null; try { notify(); } catch (e) { warn(`[channels] the push after an archive's change failed: ${(e && e.message) || e}`); } }); }
  if (cold && typeof cold.onChange === 'function') cold.onChange((acctId) => { const r = recOf(acctId); if (r && stateOf(r) === 'ready') refreshHeads(acctId, true); });
  /** C4a (line 8): the account's kept heads filled again, then ONE whole push (always after a change of the live set; after a
   *  short-heads refill only when the kept rows changed) */
  function refreshHeads(acctId, always = false) {
    if (!cold || typeof cold.fillHeads !== 'function') { if (always) pushWhole(); return; }
    const was = JSON.stringify((cold.heads(acctId) || []).map((x) => x.key));
    cold.fillHeads(acctId).then(() => { if (always || JSON.stringify((cold.heads(acctId) || []).map((x) => x.key)) !== was) pushWhole(); }, () => { if (always) pushWhole(); });
  }
  const started = () => { if (!cold) return false; const s = cold.stats(); return !!(s.started && !s.stopped); };
  const recOf = (id) => adapterRecords().adapters.find((r) => r.id === id) || null;
  /** an archive stands behind this account's doors: the RECORD says so and the store is started (never the store's state alone) */
  const has = (rec) => !!rec && archiveOf(rec) && started() && !leaving.has(rec) && !leaving.has(recOf(rec.id) || rec);
  const isLeaving = (rec) => !!rec && (leaving.has(rec) || leaving.has(recOf(rec.id) || rec) || !recOf(rec.id));
  const keyOf = (acct, id) => `${acct}/${id}`;
  /** (d): a HELD index family answers in its own words (today's paused words), never «the older mail cannot be read» */
  const heldIndex = () => { const b = store.index && typeof store.index.blocked === 'function' ? store.index.blocked() : null; return b ? { ok: false, status: 503, code: 'store-blocked', error: String(b), retryAfterSec: null } : null; };

  // ── THE READY OF AN ACCOUNT, and its shadow pass ──
  async function shadowPass(acct) {
    const keys = store.index.keysOf(acct), live = store.index.live();
    for (let i = 0; i < keys.length; i += SLICE) {
      for (const k of keys.slice(i, i + SLICE)) { const en = live[k]; if (en && en.adapterId === acct) cold.shadow(acct, String(en.id), { pass: true }); }
      if (i + SLICE < keys.length) await turn();
    }
  }
  /** kick the account's ready with the RECORD's three facts (never bare), then its shadow pass — a promise that NEVER rejects */
  function coldReady(rec, { retry = false } = {}) {
    if (isLeaving(rec)) return Promise.resolve({ state: 'gone' });   // r8418 must 1: an account being removed is read no more
    const owner = ownerOf(rec), linkedAt = Number(rec.linkedAt) || 0;
    let a = acc.get(rec.id);
    const same = a && a.owner === owner && a.linkedAt === linkedAt;
    if (a && same && (a.state === 'pending' || a.state === 'ready')) return a.p;
    if (a && same && a.state === 'failed' && !retry && clock() - a.at < RETRY_MS) return a.p;
    const prev = a;
    // r10096: «the record before» is only the SAME owner's and link's — a failed record of another link is no change of state's witness
    const prevSame = !!prev && prev.owner === owner && prev.linkedAt === linkedAt;
    a = { state: 'pending', p: null, owner, linkedAt, verdict: null, code: null, at: clock(), passed: false, bornWhileNotRead: prev ? prev.bornWhileNotRead : 0 };
    acc.set(rec.id, a);
    const mine = a;
    a.p = (async () => {
      try {
        if (typeof ctx.ensureLinked === 'function') await ctx.ensureLinked(rec);
        const v = await cold.ready(rec.id, { check: { next: (rec.archive && rec.archive.next) || 0 }, owner, linkedAt: Number(rec.linkedAt) || 0, takenFrom: takenFromOf(rec) });
        await shadowPass(rec.id);
        if (acc.get(rec.id) !== mine) return { state: 'gone' };
        if (typeof cold.fillHeads === 'function') { try { await cold.fillHeads(rec.id); } catch { } }   // C4a: the first screen's heads BEFORE the push (their own state)
        if (acc.get(rec.id) !== mine) return { state: 'gone' };
        mine.verdict = v && v.verdict ? v.verdict : null; mine.passed = true; mine.state = 'ready';
        pushWhole();   // C4a: the lists read again, the counts move — after the shadow pass and the heads
        return { state: 'ready', verdict: mine.verdict };
      } catch (e) {
        if (acc.get(rec.id) !== mine) return { state: 'gone' };
        mine.state = 'failed'; mine.code = (e && e.code) || 'archive-unreadable'; mine.at = clock();
        if (!prevSame || prev.state !== 'failed' || mine.told) pushWhole();   // C4a: a change of state; r10017: or a read some client was told is pending
        sayOnce(`failed:${rec.id}:${mine.code}`, `[channels] ${rec.id}: its older mail could not be read (${mine.code}) — the account runs as before it had an archive until it can (C3)`);
        return { state: 'failed', code: mine.code };
      }
    })();
    return a.p;
  }
  const bounded = (p, ms, onLate) => { let t = null; const late = new Promise((z) => { t = setTimeout(() => z(onLate), ms); if (t.unref) t.unref(); }); return Promise.race([p, late]).finally(() => clearTimeout(t)); };
  const stateOf = (rec) => { const a = acc.get(rec.id); return a && a.owner === ownerOf(rec) && a.linkedAt === (Number(rec.linkedAt) || 0) ? a.state : null; };
  /** C4a (主开发 r8567): the account's archive state FROM MEMORY — 'none' (no archive behind its doors), 'unread' (one stands, its read not
   *  asked yet), 'pending', 'ready' (its shadow pass ended), 'failed' (with its code) — the lists and the counts read it, never await it */
  function coldState(rec) {
    if (!has(rec)) return { state: 'none' };
    const st = stateOf(rec), a = acc.get(rec.id);
    if (!st) return { state: 'unread' };
    // B-f37d C5 unit C's third follow (主开发 r10017): this read was SAID to be pending (a list, a door or a digest read it so) — its
    // failure is pushed even when the record before it had failed already (one push a read at most; the list doors start a read no
    // sooner than RETRY_MS, so no storm)
    if (st === 'pending' && a) a.told = true;
    return st === 'failed' ? { state: 'failed', code: a.code } : st === 'ready' ? { state: 'ready', verdict: a.verdict ? { ...a.verdict } : null } : { state: st };
  }

  // ── THE PROMOTE ──
  /** INSIDE an index update: the release's birth with the cold line's facts — nothing when the key is already hot → was it born */
  function fill(rec, id, row) {
    const key = keyOf(rec.id, id);
    if (store.index.has(key)) return false;
    if (isLeaving(rec)) return false;   // r8418 must 1: the removal BEGAN (marked at its start) or the record is gone — no birth
    cold.promoting(rec.id, id, true);
    let en;
    try { en = store.index.entry(rec.id, id); } finally { cold.promoting(rec.id, id, false); }
    en.vendorId = row.vendorId; en.kind = row.kind; en.title = row.title; en.participants = row.participants; en.named = true;
    if (row.app === true) en.app = true; else if (en.app) delete en.app;
    if (row.lastAt && (!en.lastAt || row.lastAt > en.lastAt)) en.lastAt = row.lastAt;
    en.readAt = Number(rec.linkedAt) || 0;   // (c): the LIVE record's, never the store's
    if (en.unlistedAt) delete en.unlistedAt;
    if ('tracked' in en) delete en.tracked;
    return true;
  }
  /** a key proved not hot → its cold row read and born, DURABLE → {ok} | a refusal; joined by key; the key leaves `inflight` once landed */
  function promote(rec, id, given = null) {
    const key = keyOf(rec.id, id);
    const had = inflight.get(key);
    if (had) return had;
    const p = (async () => {
      const row = given || await cold.lookup(rec.id, id, { notHot: true });   // (j): a row the caller already read is not read again
      if (!row) return { ok: false, code: 'not-cold' };
      if (typeof ctx.ensureLinked === 'function') await ctx.ensureLinked(rec);
      let born = false;
      await store.index.update(() => { born = fill(rec, id, row); });
      if (isLeaving(rec)) return refusal('cold-gone');
      if (!(await store.index.durable())) return refusal('cold-not-landed');
      if (born) notify([key], { full: false });   // (e): the open pages are told, once, by the key
      return { ok: true, born };
    })().catch((e) => (e && e.code === 'not-cold' ? { ok: false, code: 'not-cold' } : refusal(e && e.code ? String(e.code) : 'archive-unreadable')));
    inflight.set(key, p);
    p.then(() => { if (store.index.landed(key) || !store.index.has(key)) inflight.delete(key); });
    return p;
  }
  /** the door's FIRST question: a promote of this key in flight → its answer once its line is on disk */
  async function inFlight(key) {
    const p = inflight.get(key);
    if (!p) return null;
    const r = await p;
    if (store.index.landed(key)) { inflight.delete(key); return { ok: true }; }
    if (r && r.ok === false && r.code !== 'not-cold' && r.code !== 'cold-not-landed') return r;   // (c): «did not land» is ASKED AGAIN below, never replayed
    if (!store.index.has(key)) { inflight.delete(key); return null; }
    return (await store.index.durable()) && store.index.landed(key) ? (inflight.delete(key), { ok: true }) : refusal('cold-not-landed');
  }
  /** a key that is not hot, behind a door that needs its row → {ok} (born durable, or unknown: the handler answers as today) | refusal */
  async function gate(rec, id) {
    const key = keyOf(rec.id, id);
    const hi = heldIndex();
    if (hi) return hi;
    const f = await inFlight(key);
    if (f) return f;
    if (store.index.has(key)) return (await landedNow(key)) ? { ok: true } : refusal('row-not-landed');   // (b) / r8434 (iii): a row a background road bore, not on disk yet
    if (isLeaving(rec)) return refusal('cold-gone');
    const st = await coldReady(rec, { retry: true });
    if (st.state === 'gone') return refusal('cold-gone');
    if (st.state === 'failed') return refusal(st.code);
    if (st.state !== 'ready') return refusal('cold-pending');
    const r = await promote(rec, id);
    if (r.ok) return { ok: true };
    if (r.code !== 'not-cold') return r;
    // UNKNOWN: no cold copy — a standing verdict of the store is said by name; with none it is today's unknown (the handler's 404)
    const v = cold.verdictOf(rec.id);
    if (v && v.verdict) return refusal(`cold-${v.verdict.kind}`, { why: v.verdict.why });   // the store's verdicts, each a code of the door's own family
    if (v && v.torn && v.torn.length) return refusal('cold-torn');
    if (v && v.listingOwed) return refusal('cold-listing-owed');
    return { ok: true, unknown: true };
  }

  /** (b): a hot key's line on disk — asked of the journal once if not (one awaited write), never a promise of another door */
  async function landedNow(key) { if (store.index.landed(key)) return true; return (await store.index.durable()) && store.index.landed(key); }
  /** (e) THE DARK ROAD IN THE SAME TURN: true = the door passes now (no archive, or a hot key whose line is on disk, nothing in flight) */
  function quickPass(adapterId, convId) {
    const key = keyOf(adapterId, String(convId));
    if (inflight.has(key)) return false;
    const rec = recOf(adapterId);
    if (!has(rec)) return true;
    return store.index.has(key) && store.index.landed(key);
  }

  // ── THE PERSON's DOOR (must 3: 27 routes carry it; touches and around need no row) ──
  /** express middleware, a plain function: every road ends with next() or its own answer; it catches everything */
  function needsRow(req, res, next) {
    let key = null;
    try {
      const adapterId = req.params && req.params.adapterId, convId = req.params && req.params.convId;
      if (!adapterId || !convId) return next();
      const auth = String((req.headers && req.headers.authorization) || '');
      if (AGENT_BEARER.test(auth)) return next();   // a bearer: its handler answers as today (the route's own wrapper passes a press bearer first)
      key = keyOf(adapterId, convId);
      if (quickPass(adapterId, convId)) return next();   // (e): no archive, or hot and landed with nothing in flight — the same turn
      const rec = recOf(adapterId);
      bounded(gate(rec || { id: adapterId }, String(convId)), PERSON_MS, refusal('cold-pending')).then((r) => {
        if (res.headersSent) return;
        if (r && r.ok) return next();
        if (r.retryAfterSec) res.setHeader('Retry-After', String(r.retryAfterSec));
        res.status(r.status || 503).json({ error: r.error, code: r.code });
      }, () => { if (!res.headersSent) res.status(503).json(refusal('archive-unreadable')); });
    } catch (e) { next(); }
  }

  // ── THE AGENTS' RESOLVER (f): reach first, no wait and no read for an agent the account cannot reach ──
  /** before an agent verb's engine call on (adapterId, convId) → {ok} | {ok:false, status, code, error} (the uniform not-found: code
   *  'not_found', as the release's convFor road answers) */
  async function forAgent(actx, adapterId, convId, { write = false } = {}) {
    try {
      const key = keyOf(adapterId, convId);
      if (quickPass(adapterId, convId)) return { ok: true };
      const rec = recOf(adapterId);
      if (!has(rec) && !inflight.has(key)) return { ok: true };
      // what needs no line: no account reach, no rule on the account, no grant by this key → the uniform not-found AT ONCE
      if (typeof ctx.coldMayReach === 'function' && !ctx.coldMayReach(actx, rec, key)) return { ok: true, unknown: true };
      const budget = write ? AGENT_WRITE_MS : AGENT_READ_MS;
      return await bounded((async () => {
        const hi = heldIndex();
        if (hi) return hi;
        const f = await inFlight(key);
        if (f) return f;
        if (store.index.has(key)) return (await landedNow(key)) ? { ok: true } : refusal('row-not-landed');
        const st = await coldReady(rec, { retry: true });
        if (st.state === 'gone') return refusal('cold-gone');
        if (st.state === 'failed') return refusal(st.code);
        if (st.state !== 'ready') return refusal('cold-pending');
        const row = await cold.lookup(rec.id, String(convId), { notHot: true });
        if (!row) return { ok: true, unknown: true };   // the engine's own uniform not-found follows
        // reach judged on the COLD LINE (account grain, rule grain over its title and participants, the grants asked by key)
        if (typeof ctx.coldReachOf === 'function' && !ctx.coldReachOf(actx, rec, key, String(convId), row)) return { ok: true, unknown: true };
        const r = await promote(rec, String(convId), row);   // (j): the line already read
        return r.ok ? { ok: true } : (r.code === 'not-cold' ? { ok: true, unknown: true } : r);
      })(), budget, refusal('cold-pending'));
    } catch (e) { return refusal('archive-unreadable'); }
  }

  // ── THE BACKGROUND ROADS (must 4) ──
  /** is it named (a): the hot row answers by its own mark (the engine asks it first); here only a key with NO hot row — PENDING:
   *  «cannot say» (true: the id stays in the adapter's changed set); FAILED or no archive: false (as today); READ: a live cold copy */
  function namedCold(rec, id) {
    if (!has(rec)) return false;
    const st = stateOf(rec);
    if (st === null) { coldReady(rec); return true; }   // kicked now: pending
    if (st === 'pending') return true;
    if (st === 'failed') return false;
    const pr = cold.probe(rec.id, String(id));
    return !!(pr && pr.live);
  }
  /** a background pass's view of the account: 'none' (no archive), 'failed' (hot-only), 'pending' (hold), 'ready' */
  async function passState(rec) {
    if (!has(rec)) return 'none';
    const st = await bounded(coldReady(rec), Number(ctx.coldPassWaitMs) > 0 ? Number(ctx.coldPassWaitMs) : PASS_WAIT_MS, { state: 'pending' });
    return st.state === 'gone' ? 'none' : st.state;
  }
  /** listed or feed-born conversations not hot → {rows: Map(id → cold row) to be born first, skipped: Set (a live cold copy whose line
   *  could not be read: stays cold, never born bare), notRead: the account's archive not read (hot-only: counted, said)} */
  async function coldSplit(rec, convs, { road = 'listing' } = {}) {
    const out = { rows: new Map(), skipped: new Set(), state: 'none', extra: [], walk: false };
    let ids = convs.map((c) => String(c.id)).filter((id) => !store.index.has(keyOf(rec.id, id)));
    const kept = held.get(rec.id);
    if (!ids.length && !(kept && [...kept.values()].some((h) => h.road === road))) return out;
    out.state = await passState(rec);
    if (out.state === 'pending') {   // r8418 must 2 / r8434: HELD — kept, never born bare, offered again by this road's next pass
      for (const c of convs) { const id = String(c.id); if (!store.index.has(keyOf(rec.id, id))) { out.skipped.add(id); if (!hold(rec, id, road, c)) out.walk = true; } }
      notePending(rec, ids.length); return out;
    }
    // the archive no longer pending: this road's kept holds are OFFERED AGAIN now (born from a line, bare when failed, or held again)
    for (const h of take(rec, road)) if (h.c && !convs.some((c) => String(c.id) === h.id) && !store.index.has(keyOf(rec.id, h.id))) { out.extra.push(h.c); ids.push(h.id); }
    if (out.state === 'failed') { noteNotRead(rec, ids.length); return out; }
    if (out.state !== 'ready') return out;
    const live = ids.filter((id) => { const pr = cold.probe(rec.id, id); return !!(pr && pr.live); });
    if (!live.length) return out;
    let rows = new Map();
    try { rows = await cold.lookupMany(rec.id, live); } catch { rows = new Map(); }
    // a live copy whose line could not be read: SKIPPED (never born bare) and HELD on this road — offered again at its next pass (r8434)
    const all = convs.concat(out.extra);
    for (const id of live) { if (rows.has(id)) out.rows.set(id, rows.get(id)); else { out.skipped.add(id); if (!hold(rec, id, road, all.find((c) => String(c.id) === id) || null)) out.walk = true; } }
    return out;
  }
  /** keep a held id (r8434) → false past HELD_MAX (the caller asks the listing's walk instead) */
  function hold(rec, id, road, c) {
    let m = held.get(rec.id); if (!m) held.set(rec.id, (m = new Map()));
    const had = m.get(id);
    if (had) { had.passes++; if (c && !had.c) had.c = c; return true; }
    if (m.size >= HELD_MAX) { sayOnce(`held-max:${rec.id}`, `[channels] ${rec.id}: more than ${HELD_MAX} conversations wait for its older mail to be read — the rest are offered again by its listing walk`); return false; }
    m.set(id, { id, road, c: c || null, at: Date.now(), passes: 1 });
    return true;
  }
  /** this road's kept holds of the account, taken out to be offered again */
  function take(rec, road) { const m = held.get(rec.id); if (!m) return []; const out = []; for (const [id, h] of m) if (h.road === road) { out.push(h); m.delete(id); } if (!m.size) held.delete(rec.id); return out; }
  /** does the account keep holds on this road (its next pass offers them again even with nothing new) */
  const holdsOn = (rec, road) => { const m = held.get(rec.id); return !!m && [...m.values()].some((h) => h.road === road); };
  function notePending(rec, n) {
    const a = acc.get(rec.id); if (a) a.heldWhilePending = (a.heldWhilePending || 0) + n;
    sayOnce(`pending:${rec.id}`, `[channels] ${rec.id}: listed conversations wait for the next pass while its older mail is still being read (C3)`);
  }
  function noteNotRead(rec, n) {
    const a = acc.get(rec.id); if (a) a.bornWhileNotRead += n;
    sayOnce(`notread:${rec.id}`, `[channels] ${rec.id}: conversations were born while its older mail could not be read — each is one row once the archive reads again (C3)`);
  }
  /** the changed ids with no hot row → {promoted: ids born durable (due now), held: ids left in the adapter's set (neither due nor dropped)} */
  async function changedCold(rec, ids, { road = 'changed' } = {}) {
    const out = { promoted: [], held: [], walk: false };
    const cand = ids.map(String).filter((id) => !store.index.has(keyOf(rec.id, id)));
    const kept = held.get(rec.id);
    if ((!cand.length && !(kept && [...kept.values()].some((h) => h.road === road))) || !has(rec)) return out;   // has(): an account being removed is no archive (r8418 must 1)
    const st = await passState(rec);
    if (st === 'pending') { for (const id of cand) { out.held.push(id); if (!hold(rec, id, road, null)) out.walk = true; } return out; }   // r8434: kept, offered again
    for (const h of take(rec, road)) if (!cand.includes(h.id) && !store.index.has(keyOf(rec.id, h.id))) cand.push(h.id);   // this road's holds offered again
    if (st !== 'ready') return out;   // failed: as today (a changed id with no row is not due)
    const live = cand.filter((id) => { const pr = cold.probe(rec.id, id); return !!(pr && pr.live); });
    if (!live.length) return out;
    let rows = new Map();
    try { rows = await cold.lookupMany(rec.id, live); } catch { rows = new Map(); }
    const born = [];
    await store.index.update(() => { for (const id of live) if (rows.has(id) && fill(rec, id, rows.get(id))) born.push(id); });
    if (born.length && !(await store.index.durable())) { for (const id of live) { out.held.push(id); if (!store.index.has(keyOf(rec.id, id)) && !hold(rec, id, road, null)) out.walk = true; } return out; }   // roads 5-6: on disk before due
    for (const id of live) { if (rows.has(id) || store.index.has(keyOf(rec.id, id))) out.promoted.push(id); else { out.held.push(id); if (!hold(rec, id, road, null)) out.walk = true; } }   // a line not read: HELD on this road (r8434)
    if (born.length) notify(born.map((id) => keyOf(rec.id, id)), { full: false });
    return out;
  }

  /** (b): a key whose cold copy stands (shadowed or not) — listed by the account's own walk (the send row's polite lookup reads it) */
  function coldListed(acct, id) { if (!cold || !cold.holds(acct)) return false; const pr = cold.probe(acct, String(id)); return !!(pr && pr.any); }

  // ── THE REMOVAL (must 2) ──
  /** an account removed (every kind): the store's memory of it and this module's state dropped — nothing on disk */
  /** r8418 must 1: the removal BEGINS — marked before its rows are deleted: the fill, the door's «has» and the ready refuse it */
  function removing(acctId) { const rec = recOf(acctId); if (rec) leaving.add(rec); }
  /** a removal that FAILED half way, its record still standing: the mark lifted — the account's doors read its archive again */
  function removingFailed(acctId) { const rec = recOf(acctId); if (rec) leaving.delete(rec); acc.delete(acctId); }
  function removed(acctId) {
    acc.delete(acctId); held.delete(acctId);
    for (const k of [...inflight.keys()]) if (k.startsWith(`${acctId}/`)) inflight.delete(k);
    if (cold && typeof cold.forgetMemory === 'function') return cold.forgetMemory(acctId);
    return Promise.resolve({ forgotten: true });
  }
  /** the index family read after being held: every account read again by the pass (its hot keys told once more). In this tree the
   *  index is a BIG family: a lift is never swapped under the running engine (channel-store.js liftFamily) — it is read at the next
   *  start, whose ready and pass cover it; this stays for a family that one day reads again in place */
  async function reshadow() { for (const [id, a] of acc) if (a.state === 'ready') { try { await shadowPass(id); } catch { } } }

  const coldStats = () => ({ accounts: acc.size, inflight: inflight.size, states: [...acc].map(([id, a]) => ({ id, state: a.state, code: a.code, bornWhileNotRead: a.bornWhileNotRead, heldWhilePending: a.heldWhilePending || 0, passed: a.passed })),
    held: [...held].map(([id, m]) => ({ id, n: m.size, roads: [...new Set([...m.values()].map((h) => h.road))] })) });
  /** B-5ab4 (主开发 r13975, r13977): THE ARCHIVES a new link of `kind` meets — asked with the identity the vendor stated at THIS consent
   *  (its owner mark computed here, the store's own rule), never a stamp. ONE listing through the worker: {orphans (the ones it may take,
   *  the most threads first), ids (every id of the kind whose folder holds an archive — a plain mint skips them), unread (the bound passed:
   *  nothing is taken, the archive stays held, and the miss is said)}. r9356 (4)'s rule: a link of a kind that takes back IS a person's
   *  act, so it starts the store for this one listing; K5: THE WHOLE WAIT IS BOUNDED (the listing may queue behind another account's
   *  build), and a reader this link started alone ends after it when no account needs it. Never throws */
  async function orphanFor(kind, identity, liveIds) {
    const none = { orphans: [], ids: [], unread: false };
    if (!cold || typeof cold.archivesOf !== 'function') return none;
    const owner = ownerOf({ identity });
    let startedHere = false;
    try { if (typeof cold.stats === 'function' && typeof cold.start === 'function') { const st = cold.stats(); if (!st.started && !st.stopped) { cold.start(); startedHere = true; } } } catch { }
    const bound = Number(ctx.takeBackWaitMs) > 0 ? Number(ctx.takeBackWaitMs) : TAKEBACK_WAIT_MS;
    let timer = null;
    const late = new Promise((z) => { timer = setTimeout(() => z(null), bound); if (timer && typeof timer.unref === 'function') timer.unref(); });
    const asked = cold.archivesOf(String(kind), { owner, liveIds: Array.isArray(liveIds) ? liveIds : [] }).catch(() => null);
    let r = null;
    try { r = await Promise.race([asked, late]); } finally { clearTimeout(timer); }
    // the reader this link started alone ends once ITS listing has ended (now, or late) — never while an account needs it (release judges)
    if (startedHere && typeof cold.release === 'function') asked.then(() => { try { cold.release(); } catch { } });
    if (r === null) return { ...none, unread: true };
    return { orphans: Array.isArray(r.orphans) ? r.orphans : [], ids: Array.isArray(r.ids) ? r.ids : [], unread: r.unread === true };   // r14105 W1: the store's «not read» (a rejected call, a failed listing, a store stopped) carried on, never «nothing found»
  }
  return { coldDoors: { orphanFor, has, ownerOf, coldReady, coldState, refreshHeads, gate, promote, needsRow, forAgent, namedCold, passState, coldSplit, changedCold, fill, coldListed, removing, removingFailed, removed, reshadow, quickPass, holdsOn, heldIds: (acct) => [...((held.get(acct) || new Map()).keys())], stats: coldStats } };
}

module.exports = { create, ownerOf, archiveOf, WORDS, refusal, SLICE, PERSON_MS, AGENT_READ_MS, AGENT_WRITE_MS, PASS_WAIT_MS };
