'use strict';
/**
 * WHAT A CATCH-UP LEFT OUT IS BROUGHT (row B-7169, 主开发 r17271 / r17285) — ORCH over PURE src/channel-stretch.js; `create(engineCtx)` like the engine's
 * other parts. A walk that ended by its count leaves a stretch on the conversation's row (the ingest files it, in the update that moves the place); here one
 * look at a time an account brings it: a page older than the last, through the adapter's own `older`, as a scroll upwards asks it.
 *
 * WHEN: behind everything else. It spends in the ONE background share (`walk`) and holds by the walk's own doors (channels-engine walkHold: switched off,
 * the vault, a sign-in, a back-off, the minute, the share, live work owed, the disk's floor). It holds back where history is bounded too, but only for what
 * the bound would cut away again (`upFrom`).
 * WHAT IS WRITTEN: at most four pages are in hand, then they go into the log in one rewrite, each message at its own place (prependRecordsAsync); the row
 * follows, durable; one that is refused is written alone at the next look. A stop between the two costs those pages asked once more: their ids are known, so nothing is written twice, and what is known is told and
 * marked as if it had just come, the count being made anew from the log.
 * WHAT WAS LEFT OUT BEFORE (`old`, 主开发 r17285): ONE LOOK at each log of an account whose service lists the newest message first (`lookBack`, a read, no call),
 * once: the row says that it was looked at (`looked`). What the log tells is filed as a stretch beside the others and brought by the same road, behind every new
 * one and with so many calls a day (`OLD_A_DAY`, counted on the account's record). A quiet one is compared by id first: only what is missing is written; it waits for those that the log told.
 * WHO HEARS OF IT: the unread count and the marks of a message that names the person (countFresh: each at its own time), their files by the door that takes
 * a walked page's. NOBODY IS WOKEN: this never reaches the funnel (onFresh), so no rule is judged and no turn begins. An agent that follows the conversation
 * gets one line with its next turn, free, once a stretch is whole; of those left out before all lines are one entry (`tellOld`).
 */
const Stretch = require('../channel-stretch.js');
const { credentialChangedAt } = require('../channel-caps.js');
const OF = require('./owner-facts.js');   // a time an agent is told stands in the owner's zone, named
const { ChannelError, threadsOf: threadsRow } = require('../channels/index.js');

/** The service's own word that stays: asking again gets the same answer. */
const STAYS = new Set(['forbidden', 'not-found', 'not-supported']);
/** Between two logs of the one look, and so many rows are written in one go. */
const LOOK_GAP_MS = 20, LOOK_ROWS = 50;
const HOLD_MS = 60e3, SAVE_MS = 5 * 60e3, DAY = 86400e3, BOUNDED = Object.freeze({ bounded: true });
/** A page asks for so many at least, whatever a window's page is set to: with ten, a burst of ten in one second at a page's edge hid the rest of that second. */
const PAGE_MIN = 50;
/** What an agent's line counts its rule against: the newest so many of a stretch. */
const COUNT_MAX = 5000;
/** The agent's one entry for what was left out before, and how many others its list holds (conversation-deliver.js STASH_CAP). */
const OLD_SLOT = 'earlier-messages', LIST_MAX = 30;

function create(engineCtx) {
  const { store, now, log, adapterRecords, adapterFor, vendor, outlived, track, deliver, agentId, countFresh, countOwed, marksOf, mergeAuthors, selfAtOf, selfIdOf, notify, spendAs, walkHoldOfRecord, walkHold, walkGapMs, stretchWanted,
    retentionOpts, historyPageSize, registry, saveAdapters, filesOf, laterImpl, nameFieldOf, viewOf, rawFactsOf, conversationWords, indexHeld, F, FO, inertFrames } = engineCtx;
  const queues = new Map();   // account → the conversations with a stretch to bring
  const hands = new Map();    // account → { convId, start, from, below, records, pages, whole, at, wrote }: what is asked for now and not written yet (`wrote`: it stands in the log, and its row was refused)
  const timers = new Map();   // account → { h, at }: its next look (one an account)
  const busy = new Set();
  const slow = new Map();     // account → { from, n, until }: the service's «too many» of this day (memory: a restart counts anew)

  const keyOf = (adapterId, convId) => `${adapterId}/${convId}`;
  /** when this account was last signed in: `lastAuthAt` is written at the end of one that failed too */
  const signedInAt = (rec) => credentialChangedAt(rec.lastAuthError ? { auth: rec.auth } : rec);
  const accountOf = (adapterId) => adapterRecords().adapters.find((r) => r.id === adapterId) || null;

  /** THE STRETCH A WALK LEAVES: from the old place to the oldest message it brought. The old place is an id; its time is the stored message's own. Not held
   *  any more: the newest message held before the walk's; none either: when the last whole walk began. */
  async function leftBy(rec, convId, before, to, { quiet = false } = {}) {
    const known = before.anchor ? (await store.lookUpRecord(rec.id, convId, before.anchor)).record : null;
    const { apart, quotes } = listing(registry.capsOf(rec.kind));
    if (known) { const from = Stretch.placeOf(known); return { from, to, quiet, held: (await spanOf(rec, convId, { top: to, from })).filter((r) => !apart || Stretch.listed(r, quotes)).length }; }   // what came by itself since the old place lies between the two; a reply that no page of the chat lists is not met again
    const held = await store.readTailAsync(rec.id, convId, { limit: 1, before: to.at, beforeId: to.id }).then((r) => r.records[0] || null, () => null);
    const walked = Number(store.stamps.lane(before).walkStartedAt) || Number(before.walkedAt) || 0;
    const from = held ? Stretch.placeOf(held) : walked > 0 ? { at: walked, id: null } : null;
    return from ? { from, to } : null;
  }

  /** THIS CONVERSATION WAS READ just now, inside the update of its row (`en`): what the service refused before is asked for again where it had refused the whole conversation until now (`was`), or
   *  the account was signed in anew since → whether there is anything to ask */
  function readAgain(rec, en, was) {
    if (!en.stretches) return false;
    const list = Stretch.reopened(Stretch.read(en), { since: was ? now() + 1 : signedInAt(rec) });
    if (list) Stretch.put(en, list);
    return !!list;
  }

  /** Only what the bounded keeping would keep is asked for: from the stretch's old place on, or from the trim's own cutoff; under «keep» there is none. */
  const upFrom = async (rec, convId, from) => (retentionOpts().keep ? from : Stretch.above({ from }, await store.keptFromAsync(rec.id, convId)));

  function forget(adapterId) {
    const x = timers.get(adapterId); if (x) clearTimeout(x.h);
    for (const m of [timers, queues, hands, slow]) m.delete(adapterId);
  }
  function stop() { for (const x of timers.values()) clearTimeout(x.h); timers.clear(); hands.clear(); }
  function later(adapterId, ms) {
    if (engineCtx.stopped) return;
    const was = timers.get(adapterId); if (was) clearTimeout(was.h);
    const run = () => { timers.delete(adapterId); return look(adapterId); }, wait = Math.max(0, Math.round(ms)), at = now() + wait;
    if (laterImpl) { timers.set(adapterId, { h: null, at }); laterImpl(`stretch:${adapterId}`, wait, run); return; }
    const h = setTimeout(run, wait); if (h.unref) h.unref();
    timers.set(adapterId, { h, at });
  }
  /** …and once more after a while, what is no look of a stretch */
  const after = (key, ms, run) => { if (laterImpl) { laterImpl(key, ms, run); return; } const h = setTimeout(run, ms); if (h.unref) h.unref(); };
  /** a conversation has a stretch to bring; it does not stand behind another one that waits after a fault */
  function want(adapterId, convId) {
    if (!queues.has(adapterId)) queues.set(adapterId, new Set());
    queues.get(adapterId).add(String(convId));
    if (busy.has(adapterId)) return;
    const gap = walkGapMs(accountOf(adapterId)), due = timers.get(adapterId);
    if (!due || due.at > now() + gap) later(adapterId, gap);
  }
  /** at the start: what the rows still name */
  async function resume() {
    for (const rec of adapterRecords().adapters.slice()) {
      const keys = store.index.keysOf(rec.id).slice(), rows = store.index.live();
      for (let i = 0; i < keys.length && !engineCtx.stopped; i++) {
        if (i && i % 2000 === 0) await new Promise((r) => setImmediate(r));
        const en = rows[keys[i]];
        if (en && en.stretches && Stretch.nextOf(Stretch.read(en))) want(rec.id, en.id);
      }
    }
    for (const rec of adapterRecords().adapters.slice()) await lookAt(rec.id);
  }
  /** …one account's: a row that cannot be written ends its look for this time, never that of the accounts after it. It goes on by itself, at the first log whose row is not marked. */
  async function lookAt(adapterId, said = false) {
    if (engineCtx.stopped) return;
    try { if (indexHeld()) throw Object.assign(new Error('paused'), { code: 'store-blocked' }); await lookBack(adapterId); }   // no log is read for a row that nobody may write now
    catch (err) {
      if (!said) log.warn(`[channels] ${adapterId}: what its logs tell of messages missed before could not be written down (${(err && (err.code || err.name)) || 'error'}) — looked at again every ${SAVE_MS / 60e3} min until it is`);
      after(`look:${adapterId}`, SAVE_MS, () => track(lookAt(adapterId, true)));
    }
  }
  /** What the chat's own listing holds of what its service has (`Stretch.listed`). */
  const listing = (caps) => { const th = threadsRow(caps); return { apart: th.listing === 'separate', quotes: (th.placements || []).includes('quote') }; };
  /** THE ONE LOOK at each log of an account: what the catch-ups of before left out, told by the log itself. */
  async function lookBack(adapterId) {
    const rec = accountOf(adapterId), caps = rec && registry.capsOf(rec.kind);
    if (!caps || caps.walk !== 'older-pager') return;   // the road that brings it
    const keys = store.index.keysOf(adapterId).slice(), since = Number(rec.linkedAt) || 0;
    const how = { page: Math.min(historyPageSize(), caps.historyPageMax || Infinity), ...listing(caps) };
    let seen = [];
    const file = async () => {
      const got = seen; seen = [];
      if (!got.length || engineCtx.stopped || !accountOf(adapterId)) return;
      const wanted = [];
      await store.index.update(() => {
        for (const { convId, told } of got) {
          const en = store.index.entry(adapterId, convId, { create: false });
          if (!en) continue;
          const was = Stretch.read(en), list = Stretch.filedOld(was, { ...told, since });
          en.looked = 1;
          if (list.some((s) => s.old)) { Stretch.put(en, list); wanted.push(convId); }
        }
      });
      for (const convId of wanted) want(adapterId, convId);
      if (wanted.length) notify(wanted.map((convId) => keyOf(adapterId, convId)));
    };
    for (let i = 0; i < keys.length; i++) {
      if (engineCtx.stopped || !accountOf(adapterId)) return;
      const en = store.index.live()[keys[i]];
      if (!en || en.looked) { if (i % 2000 === 1999) await new Promise((r) => setImmediate(r)); continue; }
      const tell = Stretch.traces(how);
      let read = false;
      try { read = await store.tracesAsync(adapterId, en.id, tell); }
      catch (err) { log.warn(`[channels] ${keys[i]}: its messages could not be looked through for what was missed before (${(err && (err.code || err.name)) || 'error'}) — looked at again at the next start`); }
      if (read) seen.push({ convId: en.id, told: tell.told() });
      if (seen.length >= LOOK_ROWS) await file();
      await new Promise((r) => { const h = setTimeout(r, LOOK_GAP_MS); if (h.unref) h.unref(); });
    }
    await file();
  }
  /** What is left of the old ones, for the account's line: about how many days that takes. Memory alone: the rows that are to be brought; one
   *  that its person paused, or that is off the list, is not waited for. `checking`: of none of them is it known that anything is missing. */
  function oldLeft(adapterId) {
    const rec = accountOf(adapterId), rows = store.index.live(); let calls = 0, checking = true;
    for (const convId of (rec && queues.get(adapterId)) || []) {
      const en = rows[keyOf(adapterId, convId)];
      if (en && en.stretches && !en.unlistedAt && !(en.refresh && en.refresh.every === 'paused')) for (const s of Stretch.read(en)) if (s.old && Stretch.isOpen(s)) { calls += Stretch.callsLeft(s); if (!s.quiet) checking = false; }
    }
    if (!calls) return null;
    return { days: Math.ceil(calls / Stretch.OLD_A_DAY), perDay: Stretch.OLD_A_DAY, ...(checking ? { checking: true } : {}) };
  }
  /** The calls of this day for the old ones: counted on the account's record, so that a start does not begin the day anew, nor a clock that is set back by less than
   *  one. → how many are left, how long until more are */
  const dayOf = (rec) => { const d = rec.oldAsked; return d && Math.abs(now() - Number(d.from)) < DAY ? d : null; };
  function oldDay(rec) { const d = dayOf(rec); return { left: Math.max(0, Stretch.OLD_A_DAY - (d ? Number(d.n) || 0 : 0)), ms: d ? Math.min(DAY, Number(d.from) + DAY - now()) : 0 }; }
  function oldSpent(rec) { const d = dayOf(rec); rec.oldAsked = d ? { from: d.from, n: (Number(d.n) || 0) + 1 } : { from: now(), n: 1 }; }
  async function look(adapterId) {
    if (engineCtx.stopped || busy.has(adapterId)) return;
    busy.add(adapterId);
    let wait = null;
    try { wait = await step(adapterId); }
    catch (err) { log.warn(`[channels] ${adapterId}: what a catch-up left out could not be brought just now (${(err && (err.code || err.name)) || 'error'})`); wait = SAVE_MS; }
    finally { busy.delete(adapterId); }
    if (wait === null && (queues.get(adapterId) || { size: 0 }).size) wait = HOLD_MS;   // one asked for while this look ended
    if (wait !== null) later(adapterId, wait);
  }

  async function handWith(rec, convId, s) { const from = await upFrom(rec, convId, s.from); return { convId, start: s.to, from, below: s.to, records: [], pages: 0, whole: Stretch.cmp(s.to, from) <= 0, at: now(), ...(s.old ? { old: true } : {}), ...(s.old && s.quiet ? { unsure: true } : {}), ...(s.quiet || (s.old && s.joined) ? { quiet: true } : {}) }; }   // `quiet`, in a hand: what is held of it is known by its id before anything is written, and not counted
  /** The next hand: the conversation asked for last first, its newest stretch first → { hand, rest }: with none, how long until one that waits is due (null:
   *  nothing is left to bring). */
  async function handOf(rec, q) {
    let rest = null, late = null;
    const day = oldDay(rec), ids = [...q].reverse();
    for (const convId of ids) {
      const en = store.index.live()[keyOf(rec.id, convId)], list = Stretch.read(en), s = Stretch.nextOf(list, now(), { old: day.left > 0 });   // read, never kept: a thousand of them may wait
      if (s && !engineCtx.readsItself(rec, en)) { rest = rest === null ? SAVE_MS : Math.min(rest, SAVE_MS); continue; }   // paused by its person, or off the list: nothing is asked of it by itself
      if (s && s.old) { if (!late || (late.s.quiet && !s.quiet)) late = { convId, s }; continue; }   // what was left out before waits for every new one, and what no log could tell for what one told (主开发 r17456)
      if (!s) { const ms = Stretch.restOf(list, now(), day.left > 0 ? 0 : Math.max(1000, day.ms)); if (ms === null) q.delete(convId); else rest = rest === null ? ms : Math.min(rest, ms); continue; }
      return { hand: await handWith(rec, convId, s), rest: null };
    }
    return late ? { hand: await handWith(rec, late.convId, late.s), rest: null } : { hand: null, rest };
  }
  /** ONE LOOK of an account → how long until the next (null: nothing to bring). */
  async function step(adapterId) {
    const rec = accountOf(adapterId), q = queues.get(adapterId);
    if (!rec) { forget(adapterId); return null; }
    if (!q || !q.size) return null;
    if ((hands.get(adapterId) || {}).wrote) return land(rec, hands.get(adapterId));   // the row alone: nothing is asked for that
    const t = now(), day = slow.get(adapterId), shut = walkHoldOfRecord(rec, 'older-pager', BOUNDED), e = shut ? null : adapterFor(rec);   // the record's doors first: no live entry is built for a refused account
    const hold = shut || (day && day.until > t ? { why: 'slow', ms: day.until - t } : await walkHold(rec, e, 'older-pager', BOUNDED));
    let hand = hands.get(adapterId);
    if (hold) {
      if (hand && hand.pages && (hold.ms >= HOLD_MS || now() - hand.at >= HOLD_MS) && !['index-held', 'disk', 'disabled'].includes(hold.why)) return land(rec, hand);   // a long wait: what is in hand is not kept from the reader
      return Math.max(1000, hold.ms);
    }
    if (hand && !engineCtx.readsItself(rec, store.index.peek(keyOf(rec.id, hand.convId)))) { await putDown(rec, hand); hands.delete(rec.id); return walkGapMs(rec); }   // paused between two pages: what came is written
    if (!hand) { const got = await handOf(rec, q); if (!got.hand) return got.rest; hand = got.hand; hands.set(adapterId, hand); }
    else if (hand.old && !hand.pages) { const got = await handOf(rec, q); if (got.hand && (!got.hand.old || (hand.unsure && !got.hand.unsure))) { hand = got.hand; hands.set(adapterId, hand); } }   // between two of its landings a new one goes first, or one that the log told
    if (hand.whole || hand.pages >= Stretch.PAGES_A_LANDING || hand.records.length >= 200) return land(rec, hand);
    if (hand.old) { const day = oldDay(rec); if (!day.left) { await putDown(rec, hand); hands.delete(rec.id); return walkGapMs(rec); } oldSpent(rec); }   // its day is spent: what came is written, a new one may be next
    let r;
    try { r = await spendAs('walk', () => vendor(rec, e, () => e.adapter.older(hand.convId, { before: { at: hand.below.at, vendorId: hand.below.id }, limit: Math.max(PAGE_MIN, historyPageSize()) })), () => stretchWanted(rec, e)); }
    catch (err) { return fault(rec, hand, err); }
    if (outlived(rec, e)) { hands.delete(adapterId); return HOLD_MS; }
    const page = Stretch.judged(hand.from, hand.below, r.records, { exhausted: !!r.exhausted });
    hand.records.push(...page.keep); hand.below = page.below; hand.whole = page.whole; hand.pages++;
    return hand.whole || hand.pages >= Stretch.PAGES_A_LANDING || hand.records.length >= 200 ? 0 : walkGapMs(rec);
  }

  /** When those of these were said that name the person. */
  const namingThem = (rec, list) => list.filter((r) => FO.mentionsSelf(r, selfIdOf(rec))).map((r) => Number(r.at));
  /** WHAT IS IN HAND IS WRITTEN: the log first, the row second. */
  async function land(rec, hand) {
    const { convId } = hand, key = keyOf(rec.id, convId);
    const late = !!hand.wrote; let w = hand.wrote || { appended: 0, fresh: [] };
    if (hand.old && !late) saveAdapters().catch((err) => log.warn(`[channels] ${rec.id}: the count of its calls for older messages was not saved (${(err && (err.code || err.name)) || 'error'})`));
    if (hand.records.length && !late) {
      try { const put = hand.quiet ? await store.notHeldAsync(rec.id, convId, hand.records) : hand.records; if (put.length) w = await store.prependRecordsAsync(rec.id, convId, put); }
      catch (err) { log.warn(`[channels] ${key}: messages a catch-up had left out came, and could not be saved (${(err && (err.code || err.name)) || 'error'}) — tried again`); return SAVE_MS; }
      if (w.gone) { hands.delete(rec.id); return HOLD_MS; }
      if (w.abandoned) return HOLD_MS;   // the log changed under it: what is in hand is laid once more
    }
    const fresh = Array.isArray(w.fresh) ? w.fresh : [], came = new Set(fresh.map((r) => String(r.vendorId))), to = Stretch.oldestOf(hand.records);
    const known = hand.quiet ? [] : hand.records.filter((r) => !came.has(String(r.vendorId)) && Number(r.at) > hand.from.at), all = [...fresh, ...known];   // `known` stood in the log: a landing whose row was not written (the program ended there), or another road since
    let told = null, gone = false;
    const you = namingThem(rec, fresh), youKnown = namingThem(rec, known);
    try {
      await store.index.update(() => {
        const en = store.index.entry(rec.id, convId, { create: false });
        if (!en) { gone = true; return; }
        const was = Stretch.read(en), list = Stretch.landed(was, { start: hand.start, to, n: fresh.length, known: known.length, you, youKnown, whole: hand.whole, from: hand.from });
        if (hand.whole) told = list.find((s) => s.state === 'done' && !was.some((x) => x.state === 'done' && Stretch.cmp(x.to, s.to) === 0)) || null;
        Stretch.put(en, list);
        if (!all.length) return;
        if (fresh.length && !late) countFresh(rec, convId, en, fresh);
        if (known.length || late) marksOf(rec, en, late ? all : known);
        en.authors = mergeAuthors(en.authors, all, selfIdOf(rec), { behind: true });   // who spoke since stays in front of who spoke then
        const own = selfAtOf(all, selfIdOf(rec)); if (own > (Number(en.selfAt) || 0)) en.selfAt = own;
      }, { durable: true });
    } catch (err) {
      if (!(err && err.code === 'not-durable' && err.applied)) { hand.wrote = w; countOwed(rec, convId); throw err; }   // they stand in the log: the row's count is made anew from it, and the row is written at the next look. Asked once more, those of a quiet one would be known by their ids, and nobody would hear of them
    }
    hands.delete(rec.id);
    if ((known.length || late) && !gone) countOwed(rec, convId);
    if (gone) { const q = queues.get(rec.id); if (q) q.delete(convId); return 0; }
    if (!hand.whole) { const from = await upFrom(rec, convId, hand.from); hands.set(rec.id, { ...hand, from, whole: Stretch.cmp(hand.below, from) <= 0, start: to || hand.start, records: [], pages: 0, at: now(), wrote: null }); }
    if (all.length) filesOf(rec, convId, all);
    if (all.length || hand.whole) notify([key]);
    if (told) track(tell(rec, convId, told));
    return walkGapMs(rec);
  }

  /** No wait keeps from the reader what came before it. */
  async function putDown(rec, hand) { if (hand.records.length) { hand.whole = false; await land(rec, hand); } }
  /** A FAULT: what is in hand is written, then the stretch waits, or ends by the service's name. */
  async function fault(rec, hand, err) {
    const d = (err && err.detail) || {}, own = err instanceof ChannelError ? err.code : 'vendor-error';
    if (d.walkUnwanted || d.paceAborted || d.undeclaredCode === 'account-changed') { hands.delete(rec.id); return HOLD_MS; }
    if (own === 'auth-expired') { await putDown(rec, hand); return SAVE_MS; }
    const waits = Math.max(HOLD_MS, (Number(d.retryAfterSec) || 0) * 1000);
    if (own === 'rate-limited' && d.bucket) { await putDown(rec, hand); return waits; }   // refused before it was sent: the hub's own measure, or the service's «too many» that a live ask met. Waited for, and no word of the service's to this one
    if (own === 'rate-limited') {
      const t = now(), day = slow.get(rec.id), s = day && t - day.from < DAY ? { ...day, n: day.n + 1 } : { from: t, n: 1, until: 0 };
      s.until = Math.max(t + waits, s.n >= Stretch.SLOW_A_DAY ? s.from + DAY : 0);   // waited out whole; three on one day end that day
      slow.set(rec.id, s);
      await putDown(rec, hand);
      return Math.max(1000, s.until - now());
    }
    const scope = (Array.isArray(d.requiredScopes) && d.requiredScopes.length) || d.error === 'missing_scope' || d.why === 'scope';   // a right that a new sign-in may bring: asked again
    await putDown(rec, hand);
    const start = (hands.get(rec.id) || hand).start;
    hands.delete(rec.id);
    let wait = 0;
    await store.index.update(() => {
      const en = store.index.entry(rec.id, hand.convId, { create: false });
      if (!en) return;
      const r = Stretch.failed(Stretch.read(en), { start, code: own, stays: STAYS.has(own) && !scope, line: own === 'transport' && !(Number(d.status) > 0), now: now() });   // a status = the service (or what stands before it) answered
      Stretch.put(en, r.list); wait = r.wait;
    });
    log.log(`[channels] ${keyOf(rec.id, hand.convId)}: what a catch-up left out is ${wait ? `asked again in ${Math.round(wait / 60e3)} min` : 'not to be had'} (${own})`);
    if (!wait) notify([keyOf(rec.id, hand.convId)]);
    return walkGapMs(rec);   // this one waits by its own time (`again`); the account goes on with the next
  }

  /** ONE LINE TO EACH AGENT THAT FOLLOWS IT, free, with its next turn: how many came, and how many match its rule. Asked of the rule's plain parts alone — a
   *  judged part would be a paid question, a place part the thread index of the whole log. */
  async function tell(rec, convId, s) {
    const key = keyOf(rec.id, convId), en = store.index.peek(key), eff = en ? engineCtx.wakeEffOf(en) : null;
    if (!eff || !eff.watchers.length || !deliver || typeof deliver.stashFor !== 'function') return;
    const rules = eff.watchers.filter((x) => x.watcher.mode === 'filtered').map((x) => engineCtx.filterFor(x.watcher.filterId));
    const list = rules.some(Boolean) && !s.joined ? await spanOf(rec, convId, s) : null;
    if (engineCtx.stopped) return;
    const field = nameFieldOf(rec.kind), recs = list && list.map((r) => viewOf(rec, r, field)), got = new Set();
    for (const item of eff.watchers) {
      const w = item.watcher, filter = w.mode === 'filtered' ? engineCtx.filterFor(w.filterId) : null;
      if (w.mode === 'filtered' && !filter) continue;
      const target = engineCtx.resolveTarget(w, null, null, engineCtx.wakeAdmitOf(en, item, { rec }));
      if (!target.cid || got.has(target.cid)) continue;
      const judged = filter ? new Set([...F.decisionRulesOf(filter), ...filter.rules.filter((x) => x && F.PLACE_RULE_KINDS.includes(x.kind))]) : null;
      const plain = filter ? { ...filter, rules: filter.match === 'every' && judged.size ? [] : filter.rules.filter((x) => !judged.has(x)) } : null;   // where every part must hold, one that was not asked leaves nothing to count
      let m = null;
      if (recs && plain && plain.rules.length) {
        m = 0;
        for (let i = 0; i < recs.length; i++) {
          if (i && i % 200 === 0) { await new Promise((ok) => setImmediate(ok)); if (engineCtx.stopped) return; }   // a turn of the loop after so many
          const r = recs[i];
          if (!FO.selfRead(r, selfIdOf(rec)) && !FO.systemRead(r) && F.matchRecord(plain, r, { subjectOf: (x) => rawFactsOf(rec, x).subject }).hit) m++;
        }
        m = Math.min(s.n, m);
      }
      const cut = recs && recs.length >= COUNT_MAX;   // older ones were not asked
      if (s.old && filter && m === null) continue;   // its rule cannot be asked about this one (what was held between lies in it too, or every part is judged): no line that says less than the rule asks (主开发 r17456)
      if (m === 0 && !judged.size && !cut) continue;   // the whole rule was asked, and none of them matches it: no line, and no place of a waiting list taken
      got.add(target.cid);
      const text = `${Stretch.newsLine({ n: s.n, old: s.old === true, from: s.from.at, to: s.top.at, where: conversationWords(rec, en), m, of: cut ? recs.length : 0, most: s.held > 0, part: !!judged && judged.size > 0, when: OF.when })} Read them: vibespace-channels read ${agentId(key)} --before-at ${s.top.at}`;
      if (s.old) { tellOld(target.cid, { key, id: `${key} ${s.top.id} ${s.n}`, n: s.n, line: inertFrames(text) }); continue; }
      try { deliver.stashFor(target.cid, { source: 'channel', kind: 'notification', fromName: 'Channels · earlier messages', text: inertFrames(text), about: engineCtx.stashAbout({ keys: [key], cid: target.cid }) }); }
      catch (err) { log.warn(`[channels] ${key}: the line about its earlier messages was not kept for an agent (${(err && (err.code || err.name)) || 'error'})`); }
    }
  }
  /** WHAT WAS LEFT OUT BEFORE IS ONE ENTRY IN AN AGENT'S LIST (主开发 r17456): dozens of such stretches may come to their end on one day, and the list keeps thirty. The entry is renewed where it
   *  stands, and counts for none of the thirty (`stashSlot`), so it pushes nothing out; where the thirty stand already it is not made. One that is just being handed over is waited for. */
  function tellOld(cid, one) {
    if (engineCtx.stopped || typeof deliver.stashSlot !== 'function') return;
    try {
      const held = deliver.stashPeek(cid, { memory: true }) || [], mine = held.find((x) => x && x.slot === OLD_SLOT);
      if (mine && mine.ho) { after(`told:${cid}`, HOLD_MS, () => tellOld(cid, one)); return; }
      if (!mine && held.filter((x) => x && !x.ho && !x.slot).length >= LIST_MAX) { log.log(`[channels] ${one.key}: the line about its earlier messages was not kept for an agent — its list is full`); return; }
      const all = Stretch.oldNews(mine && mine.about && mine.about.olds, one), olds = { olds: all.olds, more: all.more };
      deliver.stashSlot(cid, OLD_SLOT, { source: 'channel', fromName: 'Channels · earlier messages', text: all.text, about: { ...engineCtx.stashAbout({ keys: all.olds.map((x) => x.key), cid }), olds } }, { set: all.olds.map((x) => x.id) });
    } catch (err) { log.warn(`[channels] ${one.key}: the line about its earlier messages was not kept for an agent (${(err && (err.code || err.name)) || 'error'})`); }
  }
  /** the messages of a whole stretch as they stand in the log, the newest COUNT_MAX */
  async function spanOf(rec, convId, s) {
    const out = [];
    for (let at = s.top; out.length < COUNT_MAX && !engineCtx.stopped;) {
      const { records } = await store.readTailAsync(rec.id, convId, engineCtx.askedApart(rec.id, convId, { limit: 200, before: at.at, beforeId: at.id }));   // by the time said: a long thread's old replies may stand at the log's end
      const own = records.filter((r) => Stretch.cmp(Stretch.placeOf(r), s.from) > 0);
      out.push(...own);
      if (own.length < records.length || records.length < 200) return out;
      at = Stretch.placeOf(records[0]);
    }
    return out;
  }
  return { stretches: { readAgain, leftBy, want, resume, forget, stop, oldLeft } };
}
module.exports = { create };
