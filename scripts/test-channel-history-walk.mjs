#!/usr/bin/env node
// test-channel-history-walk — B-5ab4 step 3 part A, U1 (lane lg-providers, 主开发 r6564 / r6571): THE EARLIER-MESSAGES WALK.
// A person's function («fetch all earlier messages» of an account or one conversation): started ONLY by the person's press,
// resumed after a restart ONLY where a person wrote the record, paging each conversation older through loadOlder's own
// vendor part from the log's OWN oldest record, ONE conversation at a time, inside its share of the account's minute, BEHIND
// the live work, and reaching NONE of the append road's consumers. FAST, in-process: the REAL channels engine (and the real
// routes for the doors' leg) over a STAND-IN adapter — no real account, no vendor call, no network. The engine's next look
// is injected (`walkLater`): the suite advances the engine's clock by the look's wait and awaits it, so a walk of many pages
// runs at once and in order. Every wait ends on its FACT under FACT_MS, whose expiry is a NAMED harness line.
// RED CONTROLS (patched copies of the engine, written outside the tree): the page landed through appendRecords; the readAt
// belt removed; the resume that drops the person's mark.
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();   // THE ONE ASSERTION HELPER (scripts/lib/check.mjs): the condition first, a boolean
const FACT_MS = 20000;
const harness = (what) => ok(false, `the suite waited ${FACT_MS} ms for ${what} — it never came (a harness line, never a leg's verdict)`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const fake = require(path.join(REPO, 'src/channels/fake.js'));
const routes = require(path.join(REPO, 'src/routes/channels.js'));
const { makeRecord, makeConversation } = require(path.join(REPO, 'src/channel-record.js'));
const ROOT = scratch('chan-history-walk');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
fs.rmSync(ROOT, { recursive: true, force: true });
const MUTE = mutantCopies('chan-history-walk', REPO);
const ENGINE_SRC = engineSource(REPO);
const GB = 1024 * 1024 * 1024;

/** THE STAND-IN VENDOR: conversations of `count` messages a minute apart (the newest an hour ago); older() pages strictly older than `before`. */
function worldOf(spec) {
  const at0 = Date.now() - 3600e3;
  const convs = new Map();
  for (const [id, count, lastOffsetMin = 0] of spec) {
    const recs = [];
    for (let i = 0; i < count; i++) recs.push({ vendorId: `${id}-m${String(i).padStart(5, '0')}`, at: at0 - lastOffsetMin * 60e3 - (count - 1 - i) * 60e3, text: `${id} message ${i}`, files: id === 'files' && i % 10 === 0 });
    convs.set(id, { id, recs });
  }
  return { convs, older: [], hist: 0, histGate: null, failNext: [] };
}
function modFor(world, kind = 'wkf') {
  return {
    kind,
    caps: { ...fake.fakePoll.caps, receive: 'poll', attachments: 'fetch', olderHistory: 'page', walk: 'older-pager', budget: { unit: 'request', default: 600, settingKey: null, metered: true } },
    create(record, deps) {
      const adapterId = record.id; const meter = deps.meter || (() => {});
      const rec = (id, m) => makeRecord({ adapterId, convId: id, vendorId: m.vendorId, at: m.at, author: { id: 'ada', name: 'Ada', isSelf: false, isBot: false }, text: m.text, mentions: [], attachments: m.files ? [{ id: `f-${m.vendorId}`, name: 'a.pdf', mime: 'application/pdf', bytes: 10 }] : [], replyTo: null, threadKey: id, raw: {} });
      return {
        auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { meter(1); return { conversations: [...world.convs.values()].map((x) => makeConversation({ id: x.id, vendorId: x.id, title: x.id, kind: 'group', participants: 'Ada', lastAt: x.recs[x.recs.length - 1].at })), cursor: null, complete: true }; },
        async convCaps() { meter(1); return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        async history(id, { anchor = null, limit = 50, initialMax = null } = {}) {
          meter(1); world.hist++;
          if (world.histGate) await world.histGate;
          const x = world.convs.get(id); if (!x) return { records: [], anchor, reachedAnchor: true, complete: true };
          let idx = 0;
          if (anchor) { const at = x.recs.findIndex((m) => m.vendorId === anchor); idx = at >= 0 ? at + 1 : 0; } else if (Number(initialMax) > 0) idx = Math.max(0, x.recs.length - Number(initialMax));
          const pending = x.recs.slice(idx); const page = pending.slice(0, limit); const drained = page.length === pending.length;
          return { records: page.map((m) => rec(id, m)), anchor: page.length ? page[page.length - 1].vendorId : anchor, reachedAnchor: drained, complete: drained };
        },
        async older(id, { before = null, limit = 50 } = {}) {
          meter(1); world.older.push({ id, before: before && before.vendorId });
          const f = world.failNext.shift();
          if (f) throw new CH.ChannelError(f.code, f.words || 'refused', { retryable: f.code !== 'forbidden', detail: f.detail || {} });
          const x = world.convs.get(id); const all = x ? x.recs : [];
          const olderOnes = before ? all.filter((m) => m.at < before.at || (m.at === before.at && m.vendorId < before.vendorId)) : all;
          const page = olderOnes.slice(-limit);
          return { records: page.map((m) => rec(id, m)), exhausted: page.length === olderOnes.length };
        },
        async fetchAttachment() { throw new CH.ChannelError('not-found', 'none'); },
      };
    },
  };
}
/** An adapter with NO earlier history at its vendor (no `older`, no walk declared). */
function noWalkMod() {
  return { kind: 'nowalk', caps: { receive: 'poll', history: 'page', pollInterval: { hot: 30, cold: 300, floor: 10 }, listConversations: true, sendAs: [], identityMarking: 'none', identityMarkingWhere: null, identityMarkingText: null, tosRisk: 'none', idempotency: 'key', threading: 'thread-id', editSent: false, readReceipts: false, attachments: 'none', olderHistory: 'none', budget: { unit: 'request', default: 600, settingKey: null, metered: true } },
    create(record, deps) { const meter = deps.meter || (() => {}); return { auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } }, async listConversations() { meter(1); return { conversations: [], cursor: null, complete: true }; }, async convCaps() { return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; }, async history() { return { records: [], anchor: null, reachedAnchor: true, complete: true }; } }; } };
}
const row = (id, kind, extra = {}) => ({ id, kind, label: id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null, ...extra });
let seq = 0;
const engines = [];
/** A world: the stand-in vendor, the real engine (or a patched copy), settings `SS`, the injected next looks. */
async function mkWorld({ spec = [['deep', 260], ['short', 30, 120]], edits = null, dataDir = null, rows = null, keep = true, pollFirst = true, startEngine = false, worldIn = null } = {}) {
  const world = worldIn || worldOf(spec);
  const registry = CH.createChannelRegistry(); registry.register(modFor(world)); registry.register(noWalkMod());
  const dir = dataDir || path.join(ROOT, `w${++seq}`);
  if (!dataDir) { fs.mkdirSync(path.join(dir, 'channels'), { recursive: true }); fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: rows || [row('wk', 'wkf'), row('nw', 'nowalk')] })); }
  let mod = ENG, setup = true;
  if (edits) {
    let e = ENGINE_SRC;
    for (const [a, b] of edits) { if (e.split(a).length !== 2) setup = false; e = e.replace(a, b); }
    mod = MUTE.load('src/server/channels-engine.js', e, `walk-${seq}`);
  }
  const SS = { 'channels.retention': keep ? 'keep' : 'bounds' };   // lane lg-rewind's 2b: unset = keep; only «bounds» trims
  let clock = Date.now();
  const looks = [];
  const disk = { now: { free: 100 * GB, total: 1000 * GB } };   // the placed floor's fact: plenty (the disk leg places its own)
  const eng = mod.create({ dataDir: dir, registry, env: {}, now: () => clock, broadcast: () => {}, serverSetting: (k) => SS[k], liveSessions: () => [], deliver: { async deliverToConversation() { world.delivered = (world.delivered || 0) + 1; return { ok: true, lane: 'message' }; }, stashFor() {} }, log: { log() {}, warn() {}, error() {} }, walkLater: (id, wait, run) => looks.push({ id, wait, run }), diskRead: () => disk.now });
  engines.push(eng);
  if (pollFirst) for (let i = 0; i < 5; i++) { await eng.pass('wk', { force: true }); if (Object.values(eng.store.index.live()).filter((x) => x.adapterId === 'wk').every((x) => x.anchor)) break; }
  if (startEngine) eng.start();
  const rec = () => eng.adapterRecords().adapters.find((r) => r.id === 'wk');
  const walk = () => (rec() && rec().walk) || null;
  /** Run the looks: each advances the clock by its wait (`step` may shorten it) and is awaited; ends when no look is owed. */
  async function drive({ max = 200, step = (w) => w, stopWhen = null } = {}) {
    let n = 0;
    for (; n < max; n++) {
      const t0 = Date.now();
      while (!looks.length && walk() && walk().on && Date.now() - t0 < FACT_MS) await new Promise((r) => setImmediate(r));
      if (!looks.length) { if (walk() && walk().on) harness('the walk\'s next look'); break; }
      if (stopWhen && stopWhen()) break;
      const l = looks.shift();
      clock += step(l.wait);
      await l.run();
    }
    return n;
  }
  const settle = async () => { const t0 = Date.now(); while (!looks.length && walk() && walk().on && Date.now() - t0 < FACT_MS) await new Promise((r) => setImmediate(r)); };
  return { eng, world, SS, looks, drive, settle, rec, walk, disk, tick: (ms) => { clock += ms; }, setup, dir, entry: (c) => eng.store.index.live()[`wk/${c}`] };
}
/** A row whose read mark is UNSET — as one born where its account has no linkedAt (the record roads: readAt = linkedAt || 0);
 *  the poll's discovery marks a listed row read at its listing, so the belt's fixture plants the unset mark itself. */
const unsetRead = (W, c) => W.eng.store.index.update(() => { const en = W.eng.store.index.entry('wk', c, { create: false }); if (en) { en.readAt = 0; en.unread = 0; } });
const facts = (W, c) => { const en = W.entry(c); return { unread: en.unread, lastAt: en.lastAt, lastText: en.lastText, msgs7d: en.stats && en.stats.msgs7d, newest: (W.eng.store.readTail('wk', c, { limit: 1 })[0] || {}).vendorId }; };

// ── ① WHO STARTS IT ─────────────────────────────────────────────────────────────────────────────────────────────────
console.log('① the start: a person\'s press only; never under the old bounds; never on an adapter with no earlier history');
{
  const W = await mkWorld({ keep: false });
  ok(!!(W.entry('deep').anchor && W.eng.store.readTail('wk', 'deep', { limit: 1000 }).length === 50 && W.eng.store.readTail('wk', 'short', { limit: 1000 }).length === 30 && W.world.older.length === 0), 'FIXTURE: the poll\'s first walk holds the newest 50 of deep\'s 260 and all 30 of short\'s; the vendor\'s older() untouched');
  const hub = await W.eng.walkStart('wk', 'account', { by: 'hub' });
  const none = await W.eng.walkStart('wk', 'account', {});
  ok(!!(hub.ok === false && hub.code === 'forbidden' && none.ok === false && !W.walk() && W.looks.length === 0), 'a start that is not the person\'s press (by: hub, by: nobody) is refused by name — no record, no look', { hub, none });
  const bounded = await W.eng.walkStart('wk', 'account', { by: 'owner' });
  ok(!!(bounded.ok === false && bounded.code === 'history-bounded' && /keeping is bounded on this hub/.test(bounded.error) && !W.walk() && W.world.older.length === 0), 'r6571 (2): where the hub keeps history BOUNDED (`channels.retention: bounds`, lane lg-rewind\'s 2b) the walk is refused by name — a walk never fetches what the next trim deletes', bounded);
  const nw = await W.eng.walkStart('nw', 'account', { by: 'owner' });
  ok(!!(nw.ok === false && nw.code === 'not-supported' && /nothing earlier exists at this vendor/.test(nw.error)), 'an adapter with no earlier history (olderHistory none, no walk declared) is refused by name', nw);
  let threw = null; try { CH.validateCaps('x', { ...fake.fakePoll.caps, olderHistory: 'none', walk: 'older-pager' }); } catch (e) { threw = e.message; }
  ok(!!(/caps\.walk 'older-pager' loops the older pager/.test(threw || '')), 'the registry refuses a walk declared on an adapter that cannot page back', threw);
  W.SS['channels.retention'] = 'keep';
  const s = await W.eng.walkStart('wk', 'account', { by: 'owner' });
  ok(!!(s.ok && s.walk.on === true && s.walk.by === 'owner' && s.walk.scope === 'account'), 'the person\'s press with history kept: the RECORD of that act on the account\'s row (on, by owner, the account)', s.walk);
  await W.eng.walkStop('wk', 'account', { by: 'owner' });
}

// ── ② THE WALK, ONE CONVERSATION AT A TIME, FROM THE LOG'S OWN OLDEST — AND NO CONSUMER REACHED ─────────────────────
console.log('② the walk pages each conversation older, one at a time, from its own oldest; no consumer of the append road is reached');
{
  const W = await mkWorld();
  await unsetRead(W, 'deep');
  const before = { deep: facts(W, 'deep'), short: facts(W, 'short') }, readAt0 = W.entry('deep').readAt;
  const s = await W.eng.walkStart('wk', 'account', { by: 'owner' });
  await W.drive();
  const w = W.walk();
  const order = W.world.older.map((x) => x.id).join(',');
  ok(!!(s.ok && w && w.on === false && w.doneAt && w.convs.done === 2 && w.convs.all === 2 && w.fetched === 210), 'the walk COMPLETES: both conversations done, 210 earlier messages fetched, the record says so', w);
  ok(!!(order === 'deep,deep,deep,deep,deep,short' && W.world.older[0].before === 'deep-m00210' && W.world.older[1].before === 'deep-m00160'), 'ONE conversation at a time (the newest conversation first, every page of it before the next), each page asked from the log\'s OWN oldest record', order);
  ok(!!(W.eng.store.readTail('wk', 'deep', { limit: 1000 }).length === 260 && W.entry('deep').olderEnd && W.entry('short').olderEnd), 'the log holds all 260 of deep, in order; each conversation\'s end is kept on its row (the vendor has nothing older)');
  const after = { deep: facts(W, 'deep'), short: facts(W, 'short') };
  ok(!!(JSON.stringify(after) === JSON.stringify(before) && !W.world.delivered), 'NO CONSUMER of the append road is reached: unread, the order (lastAt), the preview (lastText), the 7-day count and the window\'s newest message unchanged; nothing woke, nothing was delivered', { before, after });
  ok(!!(readAt0 === 0 && W.entry('deep').readAt === Number(W.world.convs.get('deep').recs[210].at) - 1 && W.eng.store.countSince('wk', 'deep', W.entry('deep').readAt) === 50), 'THE BELT: an unset readAt is set below the oldest HELD record before the first walked page — a recount counts the 50 it counted before, never the 210 fetched', { readAt: W.entry('deep').readAt });
  ok(!!(W.looks.length === 0), 'a complete walk owes no look (nothing runs after it)');
}
// RED CONTROLS of ②: the page landed through the append road; the belt removed
{
  // the append road as the poll takes it: appendRecords, then its first consumer (countFresh: the unread count) — the belt left out
  const A = await mkWorld({ edits: [['try { w = typeof store.prependRecordsAsync === \'function\' ? await store.prependRecordsAsync(rec.id, convId, r.records || []) : store.prependRecords(rec.id, convId, r.records || []); }', 'try { w = store.appendRecords(rec.id, convId, r.records || []); if (w.fresh && w.fresh.length) await store.index.update(() => { const en0 = store.index.entry(rec.id, convId, { create: false }); if (en0) countFresh(rec, convId, en0, w.fresh); }); }'], ['    if (!(Number(en.readAt) > 0)) await store.index.update(', '    if (false) await store.index.update(']] });
  await unsetRead(A, 'deep');
  const u0 = A.entry('deep').unread;
  await A.eng.walkStart('wk', 'account', { by: 'owner' }); await A.drive();
  ok(!!(A.setup && A.entry('deep').unread > u0), 'RED CONTROL: a copy that lands the walk\'s page through the APPEND road (appendRecords + its unread count) counts fetched history as unread — the prepend reaches no such consumer', { setup: A.setup, before: u0, after: A.entry('deep').unread });
  const B = await mkWorld({ edits: [['    if (!(Number(en.readAt) > 0)) await store.index.update(', '    if (false) await store.index.update(']] });
  await unsetRead(B, 'deep');
  await B.eng.walkStart('wk', 'account', { by: 'owner' }); await B.drive();
  ok(!!(B.setup && B.eng.store.countSince('wk', 'deep', B.entry('deep').readAt) === 260), 'RED CONTROL: without the belt a recount from the unset readAt counts all 260 — the fetched history as unread', { setup: B.setup, n: B.eng.store.countSince('wk', 'deep', B.entry('deep').readAt) });
}

// ── ③ THE SHARE, THE HOLDS ────────────────────────────────────────────────────────────────────────────────────────────
console.log('③ the share of the minute; the holds: the live work, the vendor\'s wait, the floor, the bounds');
{
  const W = await mkWorld({ spec: [['long', 3000]] });
  W.SS['channels.walkBudgetSharePct'] = 5;   // 5 % of 600 = 30 pages a minute
  await W.eng.walkStart('wk', 'account', { by: 'owner' });
  await W.settle();
  const STEP = 1600;   // past the older floor (1.5 s) between looks — 30 looks inside one minute
  await W.drive({ step: (w) => Math.min(w, STEP), stopWhen: () => W.walk().waitingWhy === 'share' });   // each look past the floor (1.5 s), 30 inside one minute
  const called = W.world.older.length;
  ok(!!(called === 30 && W.walk().waitingWhy === 'share' && W.looks.length === 1 && W.looks[0].wait > STEP), 'THE SHARE: inside one minute the walk asks 30 pages (5 % of 600) and HOLDS «waiting for the vendor\'s budget» — the rest of the minute is the live work\'s and the person\'s', { called, why: W.walk().waitingWhy });
  W.tick(STEP);
  const own = await W.eng.loadOlder('wk', 'long', { before: W.eng.store.oldestRecord('wk', 'long').at, beforeId: W.eng.store.oldestRecord('wk', 'long').vendorId });
  ok(!!(own.ok && own.source === 'vendor' && !own.refused), 'the person\'s own scroll in that minute is served (the walk spent only its share)', { source: own.source, refused: own.refused });
  W.looks.shift(); W.tick(61e3);
  await W.eng.walkStop('wk', 'account', { by: 'owner' });
}
{
  // THE LIVE WORK FIRST: a pass in flight (its history() held at a gate) — the walk's look holds, no vendor call
  const W = await mkWorld();
  await W.eng.walkStart('wk', 'account', { by: 'owner' });
  await W.settle();
  let open; W.world.histGate = new Promise((r) => { open = r; });
  const h0 = W.world.hist;
  const p = W.eng.pass('wk', { force: true });
  { const t0 = Date.now(); while (W.world.hist === h0 && Date.now() - t0 < FACT_MS) await sleep(2); if (W.world.hist === h0) harness('the pass to reach the vendor'); }
  const o0 = W.world.older.length;
  const l = W.looks.shift(); W.tick(l.wait); await l.run();
  ok(!!(W.world.older.length === o0 && W.walk().waitingWhy === 'live' && W.looks.length === 1), 'THE LIVE WORK FIRST: while the account\'s pass runs the walk HOLDS «the live sync first» — no vendor call', { why: W.walk().waitingWhy, calls: W.world.older.length - o0 });
  W.world.histGate = null; open(); await p;
  const l2 = W.looks.shift(); W.tick(l2.wait); await l2.run();
  ok(!!(W.world.older.length === o0 + 1 && W.walk().waitingWhy === null), 'the pass ended: the next look asks its page', { calls: W.world.older.length - o0 });
  // THE VENDOR'S OWN WAIT: a rate limit with Retry-After 120 s — the next look is no sooner, nothing in between
  const RA_SEC = 120;   // the vendor's Retry-After the scene plants
  W.world.failNext.push({ code: 'rate-limited', words: 'slow down', detail: { retryAfterSec: RA_SEC } });
  const l3 = W.looks.shift(); W.tick(l3.wait); await l3.run();
  ok(!!(W.looks.length === 1 && W.looks[0].wait >= RA_SEC * 1000), 'a rate limit\'s Retry-After (120 s) is honoured: the next look waits it, never a loop', { wait: W.looks[0] && W.looks[0].wait });
  // THE BY-ITSELF FLOOR (r6571 (1), r6592: min(5 GiB, a tenth of the disk)): 1 GB free of 100 GB holds (floor 5 GB), with both
  // numbers on the record; an unread disk holds too (never read as enough); 3 GB free of a 20 GB disk does NOT (its floor is 2 GB)
  W.disk.now = { free: 1 * GB, total: 100 * GB };
  const o1 = W.world.older.length; const l4 = W.looks.shift(); W.tick(l4.wait); await l4.run();
  const why1 = W.walk().waitingWhy, facts1 = W.walk().waitingFacts;
  W.disk.now = null;
  const l5 = W.looks.shift(); W.tick(l5.wait); await l5.run();
  ok(!!(W.world.older.length === o1 && why1 === 'disk' && facts1 && facts1.free === 1 * GB && facts1.floor === 5 * GB && W.walk().waitingWhy === 'disk' && W.walk().waitingFacts.unread === true), 'THE BY-ITSELF FLOOR: 1 GB free of 100 GB holds «the disk is nearly full» with both numbers (free, the floor min(5 GB, a tenth)); an unread disk holds too, never read as enough', { why1, facts1, facts2: W.walk().waitingFacts });
  W.disk.now = { free: 3 * GB, total: 20 * GB };
  const l5b = W.looks.shift(); W.tick(l5b.wait); await l5b.run();
  ok(!!(W.world.older.length === o1 + 1 && W.walk().waitingWhy === null), 'a small disk\'s floor is its tenth: 3 GB free of 20 GB (floor 2 GB) walks on', { calls: W.world.older.length - o1, why: W.walk().waitingWhy });
  W.disk.now = { free: 100 * GB, total: 1000 * GB };
  const o1b = W.world.older.length;
  // THE BOUNDS, while it runs: the setting back at bounds holds the walk
  W.SS['channels.retention'] = 'bounds';
  const l6 = W.looks.shift(); W.tick(l6.wait); await l6.run();
  ok(!!(W.world.older.length === o1b && W.walk().waitingWhy === 'bounds'), 'the hub turned back to bounded keeping: the running walk holds «keeping is bounded on this hub» — no page', W.walk().waitingWhy);
  W.SS['channels.retention'] = 'keep';
  const realRead = await require(path.join(REPO, 'src/disk-free.js')).diskFree(W.dir);
  ok(!!(realRead === null || (realRead.free > 0 && realRead.total >= realRead.free)), 'the module\'s own disk read (statfs off the loop) of the data folder answers {free, total} or null', realRead);
}

// ── ③b THE BY-ITSELF FLOOR's ONE MODULE (src/disk-free.js, 主开发 r6592): the rule, the hold, one read in flight ─────────
console.log('③b the by-itself floor: min(5 GiB, a tenth of the disk); an unread disk holds; ONE read in flight a folder');
{
  const DF = require(path.join(REPO, 'src/disk-free.js'));
  ok(DF.byItselfFloor(100 * GB) === 5 * GB && DF.byItselfFloor(20 * GB) === 2 * GB && DF.openFloor(100 * GB) === 1 * GB && DF.openFloor(20 * GB) === 20 * GB / 50, 'the floors: what runs by itself pauses under min(5 GiB, a tenth of the disk); a person\'s open under min(1 GiB, a fiftieth)');
  ok(DF.byItselfHold(null).why === 'unread' && DF.byItselfHold({ free: 1 * GB, total: 100 * GB }).why === 'low' && DF.byItselfHold({ free: 1 * GB, total: 100 * GB }).floor === 5 * GB && DF.byItselfHold({ free: 3 * GB, total: 20 * GB }) === null, 'the hold: an unread disk holds; 1 GB of 100 GB holds with both numbers; 3 GB of 20 GB runs');
  let calls = 0;
  const never = () => { calls++; return new Promise(() => {}); };   // a dead mount: the read never answers
  const dir = path.join(ROOT, 'df-never');
  const alive = setInterval(() => {}, 1000);   // the read never answers and the bounds' timers are unref'd: the suite holds its own loop open
  const [a, b] = await Promise.all([DF.diskFree(dir, { deadlineMs: 20, statfs: never }), DF.diskFree(dir, { deadlineMs: 20, statfs: never })]);
  const c = await DF.diskFree(dir, { deadlineMs: 20, statfs: never });
  clearInterval(alive);
  ok(a === null && b === null && c === null && calls === 1, 'ONE read in flight a folder: a read that never answers is made ONCE — three callers each answer null (unread: it holds) at their own bound, no second read while it is out', { calls });
  const seen = [];
  const enoentOnce = (d) => { seen.push(d); if (seen.length === 1) { const e = new Error('not made'); e.code = 'ENOENT'; return Promise.reject(e); } return Promise.resolve({ bavail: 10, bsize: 1024, blocks: 100 }); };
  const v = await DF.diskFree(path.join(ROOT, 'df-not-made', 'x'), { statfs: enoentOnce });
  ok(!!v && v.free === 10240 && v.total === 102400 && seen.length === 2 && seen[1] === path.join(ROOT, 'df-not-made'), 'a folder not made yet is read at its nearest existing ancestor', { v, seen });
}

// ── ④ A VENDOR'S OWN LIMIT, BY NAME; A FAILURE PAUSES, NEVER LOOPS ─────────────────────────────────────────────────────
console.log('④ a vendor\'s limit is said by name and ends the walk there; a transient failure pauses 1, 5, 30 min, then ends');
{
  const W = await mkWorld();
  W.world.failNext.push({ code: 'forbidden', words: 'slack: not_in_channel', detail: { error: 'not_in_channel' } });
  await W.eng.walkStart('wk', 'account', { by: 'owner' });
  await W.drive();
  ok(!!(W.entry('deep').olderEnd && W.entry('deep').olderEnd.code === 'forbidden' && /not_in_channel/.test(W.entry('deep').olderEnd.words) && W.walk().doneAt && W.world.older.filter((x) => x.id === 'deep').length === 1), 'a CONVERSATION\'s limit (not a member) ends that conversation, said by name on its row; the walk goes on to the next and completes', W.entry('deep').olderEnd);
  const S = await mkWorld();
  S.world.failNext.push({ code: 'forbidden', words: 'slack: missing_scope (needs channels:history)', detail: { error: 'missing_scope', requiredScopes: ['channels:history'] } });
  await S.eng.walkStart('wk', 'account', { by: 'owner' });
  await S.drive();
  ok(!!(S.walk().on === false && S.walk().limit && S.walk().limit.code === 'missing-scope' && /missing_scope/.test(S.walk().limit.words) && S.world.older.length === 1 && S.looks.length === 0), 'the ACCOUNT\'s limit (a missing scope) ENDS the walk, said by name on the account\'s row — one call, no look after it', S.walk().limit);
  const T = await mkWorld();
  for (let i = 0; i < 4; i++) T.world.failNext.push({ code: 'transport', words: 'HTTP 503' });
  await T.eng.walkStart('wk', 'account', { by: 'owner' });
  await T.settle();
  const waits = [];
  for (let i = 0; i < 4; i++) { const l = T.looks.shift(); if (!l) break; waits.push(l.wait); T.tick(l.wait); await l.run(); }
  ok(!!(JSON.stringify(waits.slice(0, 3)) === JSON.stringify([60e3, 300e3, 1800e3]) && T.entry('deep').olderEnd && T.entry('deep').olderEnd.code === 'transport' && T.world.older.filter((x) => x.id === 'deep').length === 4), 'a transient failure PAUSES 1 min, 5 min, 30 min, then ends that conversation by its code — four calls, never a loop', { waits, end: T.entry('deep').olderEnd });
}

// ── ⑤ THE STOP; THE WINDOW'S SCOPE; THE RESUME OF A PERSON'S RECORD ONLY ──────────────────────────────────────────────
console.log('⑤ the stop; one conversation\'s walk; after a restart only a person\'s record resumes');
{
  const W = await mkWorld();
  await W.eng.walkStart('wk', 'account', { by: 'owner' });
  await W.settle();
  const l = W.looks.shift(); W.tick(l.wait); await l.run();
  const n0 = W.world.older.length;
  const st = await W.eng.walkStop('wk', 'account', { by: 'owner' });
  const left = W.looks.splice(0); for (const x of left) { W.tick(x.wait); await x.run(); }
  ok(!!(st.ok && W.walk().on === false && W.walk().endedAt && W.walk().fetched > 0 && W.world.older.length === n0), 'THE STOP: the person\'s press ends it — the counts kept, a look already owed asks nothing', W.walk());
  const C = await mkWorld();
  const one = await C.eng.walkStart('wk', { convId: 'short' }, { by: 'owner' });
  await C.drive();
  ok(!!(one.ok && JSON.stringify(one.walk.scope) === '{"convs":["short"]}' && C.world.older.every((x) => x.id === 'short') && C.walk().on === false && !C.entry('deep').olderEnd), 'the WINDOW\'s switch walks that conversation only (the account\'s other conversations untouched)', C.world.older);
  const D = await mkWorld();
  await D.eng.walkStart('wk', 'account', { by: 'owner' });
  const refused = await D.eng.walkStop('wk', { convId: 'deep' }, { by: 'owner' });
  ok(!!(refused.ok === false && refused.code === 'account-walk' && D.walk().on === true), 'a window\'s stop inside the ACCOUNT\'s walk is refused by name (the account\'s own switch stops it)', refused);
  await D.eng.walkStop('wk', 'account', { by: 'owner' });
}
{
  // a restart: the PERSON's record resumes, the hub's does not (and its RED: a resume that drops the person's mark)
  const P = await mkWorld({ dataDir: null });
  await P.eng.walkStart('wk', 'account', { by: 'owner' });
  await P.settle();
  P.eng.stop();
  const R = await mkWorld({ dataDir: P.dir, pollFirst: false, startEngine: true, worldIn: P.world });
  await R.settle();
  const o0 = P.world.older.length;
  await R.drive({ max: 1 });
  ok(!!(R.walk().on === true && P.world.older.length === o0 + 1), 'after a restart the walk a PERSON turned on continues (the start resumes it; its next page asked)', { on: R.walk().on, calls: P.world.older.length - o0 });
  R.eng.stop();
  const hubRow = row('wk', 'wkf', { walk: { on: true, by: 'hub', at: Date.now(), scope: 'account', convs: { done: 0, all: 0 }, oldestAt: null, fetched: 0, waitingSince: null, waitingWhy: null, limit: null } });
  const H = await mkWorld({ rows: [hubRow], startEngine: true });
  await sleep(0);
  ok(!!(H.looks.length === 0 && H.world.older.length === 0), 'a record the HUB wrote (by: hub) is never resumed — no look, no vendor call');
  H.eng.stop();
  const HR = await mkWorld({ rows: [hubRow], startEngine: true, edits: [["      if (!w || w.on !== true || w.by !== 'owner') continue;", '      if (!w || w.on !== true) continue;'], ["    if (!w || w.on !== true || w.by !== 'owner') return;", '    if (!w || w.on !== true) return;']] });
  { const t0 = Date.now(); while (!HR.world.older.length && !HR.looks.length && Date.now() - t0 < FACT_MS) await sleep(2); }
  ok(!!(HR.setup && (HR.world.older.length >= 1 || HR.looks.length >= 1)), 'RED CONTROL: a resume that drops the person\'s mark walks the hub\'s record — a pump nobody asked for (its vendor call or its next look)', { setup: HR.setup, calls: HR.world.older.length, looks: HR.looks.length });
  HR.eng.stop();
}

// ── ⑥ THE DOORS: the person's routes only — every bearer refused by name ───────────────────────────────────────────
console.log('⑥ the doors: the four routes, every bearer refused');
{
  const W = await mkWorld();
  const express = require(path.join(REPO, 'node_modules/express'));
  const app = express(); app.use(express.json()); routes.setup({ getEngine: () => W.eng }); app.use(routes.router);
  const server = await new Promise((resolve) => { const s0 = app.listen(0, '127.0.0.1', () => resolve(s0)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = async (p, bearer) => { const r = await fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) }, body: '{}' }); return { status: r.status, json: await r.json() }; };
  const agent = await post('/api/channels/wk/walk', 'vsst_x'), job = await post('/api/channels/wk/short/walk', 'jbt_x'), stopA = await post('/api/channels/wk/walk/stop', 'vsst_x');
  ok(!!([agent, job, stopA].every((r) => r.status === 403 && r.json.code === 'agent-forbidden') && !W.walk()), 'an agent\'s / a job\'s bearer is refused by name at every walk door — no record', [agent.status, job.status, stopA.status]);
  const own = await post('/api/channels/wk/short/walk'), stop = await post('/api/channels/wk/short/walk/stop'), acct = await post('/api/channels/wk/walk'), acctStop = await post('/api/channels/wk/walk/stop');
  ok(!!(own.status === 200 && own.json.walk.on === true && stop.status === 200 && acct.status === 200 && acctStop.status === 200 && acctStop.json.walk.on === false), 'the owner\'s page starts and stops a window\'s walk and the account\'s', [own.status, stop.status, acct.status, acctStop.status]);
  server.close();
}

for (const e of engines) { try { e.stop(); } catch { } }
report();
