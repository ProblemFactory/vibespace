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
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();   // THE ONE ASSERTION HELPER (scripts/lib/check.mjs): the condition first, a boolean
const FACT_MS = 20000;
const harness = (what) => ok(false, `the suite waited ${FACT_MS} ms for ${what} — it never came (a harness line, never a leg's verdict)`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** A RED COPY's ABSENCE IS JUDGED ON THE TREE's OWN CLOCK (主开发 r7802: this suite under nine seconds alone): the event a red copy
 *  lacks came in the tree's own leg, in this run, after `ms`; the copy waits five times that, at least 100 ms — never a fixed guess. */
const redBound = (ms) => Math.max(100, 5 * Math.ceil(ms));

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
const STEP = require(path.join(REPO, 'src/walk-step.js'));   // B-5ab4 step 3A (r7394 / r7395): the walk's one writer
const STEP_SRC = fs.readFileSync(path.join(REPO, 'src/walk-step.js'), 'utf-8');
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
        auth: { async state() { return world.authState ? world.authState : world.vaultLocked ? { state: 'vault-locked', expiresAt: null, scopes: ['x'], why: 'vault-locked' } : { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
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
          meter(1);
          if (world.paceGate) { world.atGate = true; await world.paceGate; }   // r7267's readers: a leg holds the request before its pace door
          try { if (deps.pace) await deps.pace(1); } finally { world.paced = (world.paced || 0) + 1; }   // every page passes the engine's pace door, as Lark's and Slack's
          world.older.push({ id, before: before && before.vendorId });
          if (world.lateFail && world.lateFail.has(id)) { await new Promise((z) => setTimeout(z, world.lateFailMs || 80)); throw new CH.ChannelError('transport', 'the request was held past its deadline, then dropped', { retryable: true }); }   // r7509: a flight that fails AFTER its deadline
          const f = world.failNext.shift();
          if (f) throw new CH.ChannelError(f.code, f.words || 'refused', { retryable: f.code !== 'forbidden', detail: f.detail || {} });
          const x = world.convs.get(id); const all = x ? x.recs : [];
          if (world.empty && world.empty.has(id)) return { records: [], exhausted: false };   // r7395: an empty page with a cursor (the vendor says there is more)
          if (world.stuck && world.stuck.has(id)) return { records: all.slice(-limit).map((m) => rec(id, m)), exhausted: false };   // U1's cure (r7111 (2)): pages by whole seconds — the same page again, nothing older
          const olderOnes = before ? all.filter((m) => m.at < before.at || (m.at === before.at && m.vendorId < before.vendorId)) : all;
          const page = olderOnes.slice(-limit);
          return { records: page.map((m) => rec(id, m)), exhausted: page.length === olderOnes.length };
        },
        async fetchAttachment(convId, { attachmentId } = {}) {   // B-5ab4 unit 2's form: a world that serves its files (the fetch by itself asks it)
          if (!world.serveFiles) throw new CH.ChannelError('not-found', 'none');
          meter(1); (world.fetched = world.fetched || []).push(String(attachmentId));
          return { data: Buffer.alloc(10, 7), mime: 'application/pdf', name: 'a.pdf' };
        },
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
async function mkWorld({ spec = [['deep', 260], ['short', 30, 120]], edits = null, dataDir = null, rows = null, keep = true, pollFirst = true, startEngine = false, worldIn = null, headDeadlineMs = null, flightDeadlineMs = null, form = false } = {}) {
  const world = worldIn || worldOf(spec);
  const registry = CH.createChannelRegistry(); registry.register(modFor(world)); registry.register(noWalkMod());
  const dir = dataDir || path.join(ROOT, `w${++seq}`);
  if (!dataDir) { fs.mkdirSync(path.join(dir, 'channels'), { recursive: true }); fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: rows || [row('wk', 'wkf'), row('nw', 'nowalk')] })); }
  let mod = ENG, setup = true;
  if (edits) {
    // an edit marked 'step' goes to a copy of the walk's one writer (src/walk-step.js), which the engine copy requires instead
    let e = ENGINE_SRC, st = STEP_SRC;
    for (const [a, b, where] of edits) {
      if (where === 'step') { if (st.split(a).length !== 2) setup = false; st = st.replace(a, b); }
      else { if (e.split(a).length !== 2) setup = false; e = e.replace(a, b); }
    }
    if (st !== STEP_SRC) {
      const req0 = "require('../walk-step.js')";
      if (e.split(req0).length !== 2) setup = false;
      e = e.replace(req0, `require(${JSON.stringify(MUTE.write('src/walk-step.js', st, `step-${seq}`))})`);
    }
    mod = MUTE.load('src/server/channels-engine.js', e, `walk-${seq}`);
  }
  const SS = { 'channels.retention': keep ? 'keep' : 'bounds' };   // lane lg-rewind's 2b: unset = keep; only «bounds» trims
  let clock = Date.now();
  const looks = [];
  const disk = { now: { free: 100 * GB, total: 1000 * GB }, reads: 0 };   // the placed floor's fact: plenty (the disk leg places its own); `reads` counts the engine's asks
  const eng = mod.create({ dataDir: dir, registry, env: {}, now: () => clock, broadcast: () => {}, serverSetting: (k) => SS[k], liveSessions: () => [], deliver: { async deliverToConversation() { world.delivered = (world.delivered || 0) + 1; return { ok: true, lane: 'message' }; }, stashFor() {} }, log: { log() {}, warn() {}, error() {} }, walkLater: (id, wait, run) => looks.push({ id, wait, run }), diskRead: () => { disk.reads += 1; return disk.now; }, ...(form ? { autoReal: true } : {}), ...(headDeadlineMs ? { walkHeadDeadlineMs: headDeadlineMs } : {}), ...(flightDeadlineMs ? { walkFlightDeadlineMs: flightDeadlineMs } : {}) });
  engines.push(eng);
  if (pollFirst) for (let i = 0; i < 5; i++) { await eng.pass('wk', { force: true }); if (Object.values(eng.store.index.live()).filter((x) => x.adapterId === 'wk').every((x) => x.anchor)) break; }
  if (startEngine) eng.start();
  const rec = () => eng.adapterRecords().adapters.find((r) => r.id === 'wk');
  const walk = () => (rec() && rec().walk ? STEP.viewOf(STEP.readWalk(rec().walk)) : null);   // the record as the card reads it (v: 2)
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
  return { eng, world, SS, looks, drive, settle, rec, walk, disk, reg: registry, tick: (ms) => { clock += ms; }, setup, dir, entry: (c) => eng.store.index.live()[`wk/${c}`] };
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
  const A = await mkWorld({ edits: [['try { w = typeof store.prependRecordsAsync === \'function\' ? await store.prependRecordsAsync(rec.id, convId, r.records || []) : await store.prependRecords(rec.id, convId, r.records || []);', 'try { w = await store.appendRecords(rec.id, convId, r.records || []); if (w.fresh && w.fresh.length) await store.index.update(() => { const en0 = store.index.entry(rec.id, convId, { create: false }); if (en0) countFresh(rec, convId, en0, w.fresh); });'], ['    if (!(Number(en.readAt) > 0)) await store.index.update(', '    if (false) await store.index.update(']] });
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
  const HR = await mkWorld({ rows: [hubRow], startEngine: true, edits: [["      if (!w || w.on !== true || w.by !== 'owner') continue;", '      if (!w || w.on !== true) continue;'], ["    if (!person && (!w || w.on !== true || w.by !== 'owner')) return;", '    if (!person && (!w || w.on !== true)) return;']] });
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
  // U1's cure (r7111 (6)): ALL FOUR doors at run time, an AUTOMATION KEY (vsak_) among the bearers
  const four = [['/api/channels/wk/walk', 'vsak_x'], ['/api/channels/wk/short/walk', 'vsak_x'], ['/api/channels/wk/walk/stop', 'vsak_x'], ['/api/channels/wk/short/walk/stop', 'vsak_x'], ['/api/channels/wk/short/walk/stop', 'jbt_x'], ['/api/channels/wk/short/walk/stop', 'vsst_x']];
  const fourR = []; for (const [p, b] of four) fourR.push(await post(p, b));
  ok(!!(fourR.every((r) => r.status === 403) && !W.walk()), `every bearer that is not the person's own page — an agent's, a job's, an automation key's — is refused at ALL FOUR doors (${fourR.map((r) => r.status).join(' ')}); no record`, fourR.map((r) => [r.status, r.json && r.json.code]));
  const own = await post('/api/channels/wk/short/walk'), stop = await post('/api/channels/wk/short/walk/stop'), acct = await post('/api/channels/wk/walk'), acctStop = await post('/api/channels/wk/walk/stop');
  ok(!!(own.status === 200 && own.json.walk.on === true && stop.status === 200 && acct.status === 200 && acctStop.status === 200 && acctStop.json.walk.on === false), 'the owner\'s page starts and stops a window\'s walk and the account\'s', [own.status, stop.status, acct.status, acctStop.status]);
  server.close();
}

// ── ⑦ U1's CURE (主开发 r7111): every wait says its why; a page that cannot advance ends; no sync read a step; the capability
//    every step; «done» apart from «ended by a failure»; the locked vault's hold; a stop mid-step; a stop and a restart; no clear door
console.log('⑦ the cure (r7111): the waits said, a stuck conversation ended, no sync read a step, the capability every step, done vs failed, the holds and stops');
{
  // (1) EVERY WAIT SAYS ITS WHY — the vendor's limit, an expired sign-in, a locked vault, a changed account: each its own code word
  const waitOf = async (code, edits = null) => {
    const W = await mkWorld({ edits });
    W.world.failNext.push({ code, words: `refused (${code})`, detail: code === 'rate-limited' ? { retryAfterSec: 30 } : {} });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();   // the start pumps at once: its first step is the refused one, and the look it leaves is the wait itself
    return { why: W.walk().waitingWhy, since: W.walk().waitingSince, on: W.walk().on, asked: W.world.older.length, wait: W.looks.length === 1 ? W.looks[0].wait : null, setup: W.setup };
  };
  const got = {};
  for (const c of ['rate-limited', 'auth-expired', 'vault-locked', 'account-changed']) got[c] = await waitOf(c);
  ok(got['rate-limited'].why === 'vendor-limit' && got['auth-expired'].why === 'sign-in' && got['vault-locked'].why === 'vault-locked' && got['account-changed'].why === 'account-changed' && Object.values(got).every((x) => x.on && x.since && x.asked === 1) && got['rate-limited'].wait >= 30e3,
    `each wait of a step says its why on the record: ${Object.entries(got).map(([c, x]) => `${c} ⇒ ${x.why}`).join(' · ')}`, got);
  const rl = await waitOf('rate-limited', [["    if (code === 'rate-limited') return out(s, setWait(s, t, 'vendor-limit', Math.min(Math.max(BOUNDS.holdMs, num(d.retryAfterSec) * 1000), BOUNDS.vendorWaitMaxMs)), true);", "    if (code === 'rate-limited') return out(s, { kind: 'later', ms: Math.min(Math.max(BOUNDS.holdMs, num(d.retryAfterSec) * 1000), BOUNDS.vendorWaitMaxMs) }, true);", 'step']]);
  ok(rl.setup && rl.why === null && rl.on, `RED CONTROL: the tip's step says nothing of the vendor's limit (waitingWhy ${rl.why}) — the leg above would go red`, rl);
  // the live sync's wait: every conversation left is one the poll never walked
  const L = await mkWorld({ pollFirst: false });
  await L.eng.store.index.update(() => { for (const c of ['deep', 'short']) { const en = L.eng.store.index.entry('wk', c); en.title = c; en.lastAt = Date.now(); } });
  await L.eng.walkStart('wk', 'account', { by: 'owner' });
  for (let i = 0; i < 6 && L.walk().waitingWhy !== 'live-sync'; i++) { await L.settle(); const l = L.looks.shift(); if (!l) break; L.tick(l.wait); await l.run(); }
  ok(L.walk().waitingWhy === 'live-sync' && L.world.older.length === 0, `conversations the poll never walked: the walk waits for the live sync — said (${L.walk().waitingWhy}), no page asked`, L.walk());
}
{
  // (2) A PAGE THAT BRINGS NOTHING OLDER ends that conversation after two, said; the walk goes on to the next conversation
  const stuck = async (edits = null) => {
    const W = await mkWorld({ edits });
    W.world.stuck = new Set(['deep']);
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.drive({ max: 14 });
    return { deepAsks: W.world.older.filter((x) => x.id === 'deep').length, end: W.entry('deep').olderEnd || null, shortAsked: W.world.older.some((x) => x.id === 'short'), failed: W.walk().convs && W.walk().convs.failed, setup: W.setup };
  };
  const s1 = await stuck();
  ok(s1.deepAsks === 2 && s1.end && s1.end.code === 'no-progress' && /nothing older/.test(s1.end.words) && s1.shortAsked && s1.failed >= 1, `a conversation whose pages bring nothing older is asked TWICE (${s1.deepAsks}), then ended by name («${s1.end && s1.end.code}»), and the walk goes on to the next (short asked: ${s1.shortAsked})`, s1);
  const s2 = await stuck([["    const moved = appended > 0 && !!ol && (!oldest || num(ol.at) < num(oldest.at) || (num(ol.at) === num(oldest.at) && String(ol.vendorId) < String(oldest.vendorId)));", '    const moved = true;', 'step']]);
  ok(s2.setup && s2.deepAsks > 2 && !s2.end, `RED CONTROL: the tip asks the same place again (${s2.deepAsks} asks of «deep» in 14 looks) — the leg above would go red`, s2);
}
{
  // (3) NO SYNCHRONOUS READ ON THE LOOP AT A STEP: the log's oldest record read off the loop
  const syncReads = async (edits = null) => {
    const W = await mkWorld({ edits });
    const real = W.eng.store.oldestRecord; let n = 0; W.eng.store.oldestRecord = (...a) => { n++; return real(...a); };
    await W.eng.walkStart('wk', { convId: 'short' }, { by: 'owner' });
    await W.drive({ max: 6 });
    W.eng.store.oldestRecord = real;
    return { n, asked: W.world.older.length, setup: W.setup };
  };
  const a = await syncReads();
  ok(a.asked >= 1 && a.n === 0, `the walk's steps asked ${a.asked} page(s) and read the log's oldest synchronously ${a.n} times (off the loop)`, a);
  const b = await syncReads([["Promise.resolve().then(() => store.oldestRecordAsync(adapterId, convId))", 'Promise.resolve({ record: store.oldestRecord(adapterId, convId) })']]);
  ok(b.setup && b.n >= 1, `RED CONTROL: the tip's step reads it on the loop (${b.n} synchronous reads) — the leg above would go red`, b);
}
{
  // (4) THE CAPABILITY AT EVERY STEP: an adapter that stops declaring the walk is never asked
  const capLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    W.reg.get('wkf').caps.walk = null;   // an update removed the adapter's walk
    const n0 = W.world.older.length; const l = W.looks.shift(); W.tick(l.wait); await l.run();
    return { asked: W.world.older.length - n0, why: W.walk().waitingWhy, setup: W.setup };
  };
  const c = await capLeg();
  ok(c.asked === 0 && c.why === 'not-supported', `an adapter that no longer declares the walk is never asked (${c.asked} pages), the hold says why («${c.why}»)`, c);
  const cr = await capLeg([["    if (registry.capsOf(rec.kind).walk !== kind) return { why: 'not-supported', ms: 60e3 };", ''], ["    if (registry.capsOf(rec.kind).walk !== 'older-pager') return false;   // the capability, at every request", '']]);
  ok(cr.setup && cr.asked >= 1, `RED CONTROL: the tip checks it only at the start — ${cr.asked} page(s) asked after the capability went — the leg above would go red`, cr);
}
{
  // (5) «DONE» APART FROM «ENDED BY A FAILURE»: the record counts the conversations a failure or a refusal ended
  const doneLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    W.world.failNext.push({ code: 'forbidden', words: 'slack: not_in_channel', detail: { error: 'not_in_channel' } });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.drive();
    return { doneAt: W.walk().doneAt, convs: W.walk().convs, view: W.eng.walkView ? null : null, setup: W.setup };
  };
  const d = await doneLeg();
  ok(!!d.doneAt && d.convs && d.convs.failed === 1 && d.convs.done === 2, `a walk whose «deep» ended by a refusal completes with its done time AND convs.failed ${d.convs && d.convs.failed} of ${d.convs && d.convs.done} — the card can say it truly`, d);
  const dr = await doneLeg([['    s.counts.done += 1; if (e.code) s.counts.failed += 1;', '    s.counts.done += 1;', 'step'], ['{ done++; if (en.olderEnd.code) failed++; }', '{ done++; }'], ['if (i >= 0) { q.keys.splice(i, 1); q.done++; if (eff.code) q.failed++; }', 'if (i >= 0) { q.keys.splice(i, 1); q.done++; }']]);
  ok(dr.setup && dr.doneAt && !(dr.convs && dr.convs.failed), `RED CONTROL: the tip's record keeps no count of the conversations a failure ended (failed ${dr.convs && dr.convs.failed}) — the leg above would go red`, dr);
}
{
  // (6) THE LOCKED VAULT HOLDS: no page asked while the account's sign-in is held by the vault, said
  const vaultLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    W.world.vaultLocked = true; await W.eng.pass('wk', { force: true });   // the pass reads the account's auth state: vault-locked
    const n0 = W.world.older.length; const l = W.looks.shift(); W.tick(l.wait); await l.run();
    return { asked: W.world.older.length - n0, why: W.walk().waitingWhy, setup: W.setup };
  };
  const v = await vaultLeg();
  ok(v.asked === 0 && v.why === 'vault-locked', `a locked vault HOLDS the walk: ${v.asked} pages asked, said «${v.why}»`, v);
  const vr = await vaultLeg([["    if (st && st.state === 'vault-locked') return { why: 'vault-locked', ms: 60e3 };\n", '']]);
  ok(vr.setup && vr.why !== 'vault-locked', `RED CONTROL: a hold without the vault's line never says it (${vr.why}) — the leg above would go red`, vr);
  // a stop that lands during a step's own waits (placed: the oldest record's read held): no request
  const stopLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    let letGo = null, standing = false; const held = new Promise((z) => { letGo = z; });
    const real = W.eng.store.oldestRecordAsync; W.eng.store.oldestRecordAsync = async (...a) => { standing = true; await held; return real(...a); };
    const n0 = W.world.older.length; const l = W.looks.shift(); W.tick(l.wait); const run = l.run();
    for (let i = 0; i < 2000 && !standing; i++) await new Promise((z) => setImmediate(z));
    await W.eng.walkStop('wk', 'account', { by: 'owner' });
    letGo(); await run;
    W.eng.store.oldestRecordAsync = real;
    return { standing, asked: W.world.older.length - n0, on: W.walk().on, setup: W.setup };
  };
  const st = await stopLeg();
  ok(st.standing && st.asked === 0 && st.on === false, `a stop that lands during a step's own wait is followed by NO request (${st.asked})`, st);
  const sr = await stopLeg([["    s.phase = 'stopped'; s.on = false; s.why = null; s.since = null; s.until = null; s.key = null; s.facts = null; s.endedAt = t;\n    s.step = { convId: null, n: s.step.n + 1 };\n    return out(s, { kind: 'cancel' }, true);", '    return out(s, NONE, true);   // (the mutant: a stop that changes nothing)', 'step']]);
  ok(sr.setup && sr.standing && sr.asked === 1, `RED CONTROL: the tip asks the page the stop meant to end (${sr.asked}) — the leg above would go red`, sr);
}
{
  // a STOP, then a RESTART on the same data folder: no look, no request
  const P = await mkWorld();
  await P.eng.walkStart('wk', 'account', { by: 'owner' });
  await P.settle(); const l = P.looks.shift(); P.tick(l.wait); await l.run();
  await P.eng.walkStop('wk', 'account', { by: 'owner' });
  P.looks.splice(0); P.eng.stop();
  const o0 = P.world.older.length;
  const R = await mkWorld({ dataDir: P.dir, pollFirst: false, startEngine: true, worldIn: P.world });
  for (let i = 0; i < 50; i++) await new Promise((z) => setImmediate(z));
  ok(R.looks.length === 0 && P.world.older.length === o0 && R.walk() && R.walk().on === false, `a walk the person stopped, then a restart on the same data folder: ${R.looks.length} looks, ${P.world.older.length - o0} requests`, R.walk());
  R.eng.stop();
}
{
  // THE STATIC PIN: no adapter that declares the walk is a CLEAR door's (what was cleared stays cleared: a walk never re-fetches it)
  const pinOf = (src) => {
    const ids = new Set(); const re = /rewrite(?:Records(?:Async)?)?\('([a-z0-9-]+)'/g; let m;
    while ((m = re.exec(src))) ids.add(m[1]);
    const walkers = [...ids].filter((id) => { try { const mod = require(path.join(REPO, 'src/channels', `${id}.js`)); return !!(mod && mod.caps && mod.caps.walk); } catch { return false; } });
    return { ids: [...ids], walkers };
  };
  const RC = fs.readFileSync(path.join(REPO, 'src/server/record-clear.js'), 'utf8');
  const p = pinOf(RC);
  ok(p.ids.length >= 1 && p.walkers.length === 0, `the record-clear doors over channel logs (${p.ids.join(', ')}) clear no adapter that declares the walk`, p);
  const planted = pinOf(RC + "\nrewrite('lark', c, ids, () => null);");
  ok(planted.walkers.includes('lark'), 'CONTROL (a planted clear door over Lark, which declares the walk): the pin names it — red', planted);
}

// a ref'd handle while the legs below wait on reads that never answer (their deadlines are unref'd timers, as the product's): without
// it the process would end inside an await (exit 13) — cleared before the report
const keepAlive = setInterval(() => {}, 1000);
// ── ⑦b U1's SECOND CURE (主开发 r7267): «not read» is never «none»; progress is what landed; a second press keeps «ended by a
//    failure»; a Stop stops; the head read's deadline, one read in flight; the disk reader's one read
console.log('⑦b the second cure (r7267): an unread log asks nothing, progress is what landed, the failed count kept, a stop stops, one read in flight');
{
  // (A) UNREAD: the head read answers «not read» (here EIO): the step asks NOTHING of it, marks NOTHING read, waits said; the third ends it
  const unreadLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await unsetRead(W, 'deep');
    const real = W.eng.store.oldestRecordAsync;
    W.eng.store.oldestRecordAsync = async (a, c) => (c === 'deep' ? { unread: 'EIO' } : real(a, c));
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    const first = { why: W.walk().waitingWhy, deepAsks: W.world.older.filter((x) => x.id === 'deep').length };
    await W.drive({ max: 20 });
    W.eng.store.oldestRecordAsync = real;
    return { first, deepAsks: W.world.older.filter((x) => x.id === 'deep').length, end: W.entry('deep').olderEnd || null, shortAsked: W.world.older.some((x) => x.id === 'short'), readAt: W.entry('deep').readAt, failed: W.walk().convs && W.walk().convs.failed, setup: W.setup };
  };
  const u = await unreadLeg();
  ok(u.first.why === 'log-unread' && u.first.deepAsks === 0 && u.deepAsks === 0 && !(Number(u.readAt) > 0) && !!u.end && u.end.code === 'log-unread' && u.shortAsked && u.failed === 1, `a log whose oldest record could not be read: NOTHING asked of it (${u.deepAsks}), nothing marked read, the wait said («${u.first.why}»), the third unread read ends it by its own word («${u.end && u.end.code}»), the walk goes on`, u);
  const ur = await unreadLeg([["answer: !head || head.unread ? { unread: (head && head.unread) || 'unread' } : { record: head.record || null } };", "answer: { record: (head && head.record) || null } };"]]);
  ok(ur.setup && ur.deepAsks >= 1 && Number(ur.readAt) > 0, `RED CONTROL: a step that takes «not read» for «no log» asks the vendor from the newest (${ur.deepAsks} asks) and marks the conversation read — the leg above would go red`, ur);

  // (A) PROGRESS IS WHAT LANDED: the head read says «none» on a log that holds the vendor's newest page: two asks that land nothing, then the end
  const landedLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    const real = W.eng.store.oldestRecordAsync;
    W.eng.store.oldestRecordAsync = async (a, c) => (c === 'deep' ? { record: null } : real(a, c));
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.drive({ max: 14 });
    W.eng.store.oldestRecordAsync = real;
    return { deepAsks: W.world.older.filter((x) => x.id === 'deep').length, end: W.entry('deep').olderEnd || null, setup: W.setup };
  };
  const g = await landedLeg();
  ok(g.deepAsks === 2 && !!g.end && g.end.code === 'no-progress', `pages that LAND nothing older end the conversation after two asks (${g.deepAsks}), whatever the head read said — progress is what landed`, g);
  const gr = await landedLeg([["    const moved = appended > 0 && !!ol && (!oldest || num(ol.at) < num(oldest.at) || (num(ol.at) === num(oldest.at) && String(ol.vendorId) < String(oldest.vendorId)));", '    const moved = oldest ? (appended > 0 && !!ol && num(ol.at) < num(oldest.at)) : true;', 'step']]);
  ok(gr.setup && gr.deepAsks > 2 && !gr.end, `RED CONTROL: the first cure's guard (a non-empty page with no oldest counts as moving) asks the same newest page again (${gr.deepAsks} asks in 14 looks) — the leg above would go red`, gr);

  // the store's head read: ABSENT apart from UNREAD; one long message as the oldest is read whole (the window grows past 64 KB)
  const CS = require(path.join(REPO, 'src/channel-store.js'));
  const SW = await mkWorld();
  const line0 = fs.readFileSync(path.join(SW.dir, 'channels', 'msgs', 'wk', 'deep.ndjson'), 'utf-8').split('\n')[0];
  const rec0 = JSON.parse(line0);
  const headOf = async (mod, tag) => {
    const d = path.join(ROOT, `head-${tag}`), md = path.join(d, 'msgs', 'wk');
    fs.mkdirSync(md, { recursive: true });
    fs.writeFileSync(path.join(md, 'long.ndjson'), JSON.stringify({ ...rec0, vendorId: 'long-1', text: '长'.repeat(40000) }) + '\n' + line0 + '\n');
    fs.writeFileSync(path.join(md, 'huge.ndjson'), JSON.stringify({ ...rec0, vendorId: 'huge-1', text: 'x'.repeat(2200 * 1024) }) + '\n');
    fs.writeFileSync(path.join(md, 'junk.ndjson'), 'not a record\n');
    { const { vendorId, ...noId } = rec0; fs.writeFileSync(path.join(md, 'novid.ndjson'), JSON.stringify(noId) + '\n'); }   // a record without the vendor's id: the cursor by its time
    fs.writeFileSync(path.join(md, 'notrec.ndjson'), '{}\nnull\n');   // JSON that is not a record: never the oldest record, never «no log»
    fs.writeFileSync(path.join(md, 'torn.ndjson'), '{"at":1,"vendo\n' + JSON.stringify({ ...rec0, vendorId: 'long-2', text: '长'.repeat(30000) }) + '\n' + line0 + '\n');   // a torn first line, then one long record
    fs.writeFileSync(path.join(md, 'empty.ndjson'), '');
    fs.mkdirSync(path.join(md, 'dir.ndjson')); fs.writeFileSync(path.join(md, 'dir.ndjson', 'x'), 'x');   // a folder where the log should be: a read that fails
    const st = mod.createChannelStore({ dir: d, log: { log() {}, warn() {}, error() {} } });
    const out = {};
    for (const c of ['long', 'huge', 'junk', 'notrec', 'novid', 'torn', 'empty', 'dir', 'none']) { const r = await st.oldestRecordAsync('wk', c); out[c] = r && r.record ? `record ${r.record.vendorId || '(no id)'}` : r && r.unread ? `unread ${r.unread}` : r && 'record' in r ? 'absent' : String(r); }
    try { st.close(); } catch { }
    return out;
  };
  const hs = await headOf(CS, 'real');
  ok(hs.long === 'record long-1' && hs.huge === 'unread head-past-window' && hs.junk === 'unread head-unparsed' && hs.notrec === 'unread head-not-record' && hs.novid === 'record (no id)' && hs.torn === 'record long-2' && hs.empty === 'absent' && hs.none === 'absent' && /^unread E/.test(hs.dir), `the head read tells ABSENT from UNREAD: ${Object.entries(hs).map(([k, v]) => `${k} ⇒ ${v}`).join(' · ')}`, hs);
  const STSRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf-8');
  const hl = '  const HEAD_LINE_MAX = TAIL_BYTES;\n';
  const CSm = MUTE.load('src/channel-store.js', anchored(STSRC, hl, '  const HEAD_LINE_MAX = 64 * 1024;\n', 'head-64k'), 'head-64k');
  const hr = CSm ? await headOf(CSm, 'red') : null;
  ok(!!(hr && hr.long !== 'record long-1' && hr.torn !== 'record long-2'), `RED CONTROL: a 64 KB head window does not read one long message as the oldest (${hr && hr.long}; after a torn line: ${hr && hr.torn}) — the leg above would go red`, hr);
  const shape = "return x && typeof x === 'object' && !Array.isArray(x) && Number.isFinite(Number(x.at)) && Number(x.at) > 0 ? x : false; };";
  const CSs = MUTE.load('src/channel-store.js', anchored(STSRC, shape, 'return x; };', 'head-any-json'), 'head-any-json');
  const hx = CSs ? await headOf(CSs, 'any') : null;
  ok(!!(hx && hx.notrec !== 'unread head-not-record'), `RED CONTROL: a head read that takes any JSON for the record answers «${hx && hx.notrec}» for a line that is not one — the leg above would go red`, hx);
}
{
  // (B) A SECOND PRESS KEEPS «ENDED BY A FAILURE»: a refusal ends «deep», a second press while the walk is on, then the end
  const pressLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    W.world.failNext.push({ code: 'forbidden', words: 'slack: not_in_channel', detail: { error: 'not_in_channel' } });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    const mid = W.walk().convs && W.walk().convs.failed;
    await W.eng.walkStart('wk', 'account', { by: 'owner' });   // another client, a second window: the same person's press again
    const afterPress = W.walk().convs && W.walk().convs.failed;   // the press's own write (its pump has not written yet)
    await W.drive();
    return { mid, afterPress, doneAt: W.walk().doneAt, convs: W.walk().convs, setup: W.setup };
  };
  const pz = await pressLeg();
  ok(pz.mid === 1 && pz.afterPress === 1 && !!pz.doneAt && !!pz.convs && pz.convs.failed === 1 && pz.convs.done === 2, `a SECOND press while the walk is on keeps «ended by a failure»: at its end failed ${pz.convs && pz.convs.failed} of ${pz.convs && pz.convs.done} done`, pz);
  const pr = await pressLeg([["    if (!conv) s.scope = 'account';", "    s.counts.failed = 0; if (!conv) s.scope = 'account';", 'step']]);
  ok(pr.setup && !(Number(pr.afterPress) > 0), `RED CONTROL: a start that rewrites the record without the failed count says «no conversation ended by a failure» (failed ${pr.afterPress === undefined ? 'absent' : pr.afterPress}) — the leg above would go red`, pr);
}
{
  // (C) A STOP STOPS: two windows walking; ONE stopped while its step is out (placed: its head read held) — not one more request for it
  const partLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', { convId: 'deep' }, { by: 'owner' });
    await W.settle();
    await W.eng.walkStart('wk', { convId: 'short' }, { by: 'owner' });   // a second press keeps the gap: the walk's own next look steps (r7395)
    let letGo = null, standing = false; const held = new Promise((z) => { letGo = z; });
    const real = W.eng.store.oldestRecordAsync;
    W.eng.store.oldestRecordAsync = async (a, c) => { if (c === 'deep' && !standing) { standing = true; await held; } return real(a, c); };
    const l = W.looks.shift(); W.tick(l.wait); const run = l.run();
    for (let i = 0; i < 2000 && !standing; i++) await new Promise((z) => setImmediate(z));
    const n0 = W.world.older.filter((x) => x.id === 'deep').length;
    await W.eng.walkStop('wk', { convId: 'deep' }, { by: 'owner' });
    letGo(); await run;
    await W.drive({ max: 20 });
    W.eng.store.oldestRecordAsync = real;
    return { standing, after: W.world.older.filter((x) => x.id === 'deep').length - n0, shortAsked: W.world.older.some((x) => x.id === 'short'), on: W.walk().on, scope: W.walk().scope, setup: W.setup };
  };
  const c1 = await partLeg();
  ok(c1.standing && c1.after === 0 && c1.shortAsked, `two windows walking, one STOPPED during its step: not one more request for it (${c1.after}); the other goes on`, c1);
  const c2 = await partLeg([['    if (stopped || !w || w.on !== true || !walkScopeHas(w, convId)) return false;', '    if (stopped || !w || w.on !== true) return false;'], ["  if (e.type === 'head') {\n    if (stale(e)) return goOn();", "  if (e.type === 'head') {", 'step']]);
  ok(c2.setup && c2.standing && c2.after >= 1, `RED CONTROL: a re-check that reads only the account's switch asks the stopped conversation's page (${c2.after}) — the leg above would go red`, c2);
}
{
  // (E) THE HEAD READ's DEADLINE, ONE READ IN FLIGHT: a read that never answers — each step's deadline says «not read», no second read
  const hangLeg = async (edits = null) => {
    // 主开发 r13427: the head read never answers and its deadline's timer is unref'd (src/server/channels-engine.js walkHeadRead's
    // `late`): nothing else holds the loop here — the suite holds its own open, as the disk-free leg's `alive` does
    const alive = setInterval(() => {}, 1000);
    const W = await mkWorld({ edits, headDeadlineMs: 30 });
    let calls = 0; const real = W.eng.store.oldestRecordAsync;
    W.eng.store.oldestRecordAsync = (a, c) => { if (c !== 'deep') return real(a, c); calls++; return new Promise(() => {}); };
    const t0 = performance.now();
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    const ms = performance.now() - t0;   // the press to the deadline's look: the clock H3's red copy is judged on
    const why = W.walk().waitingWhy;
    for (let i = 0; i < 2 && W.looks.length; i++) { const l = W.looks.shift(); W.tick(l.wait); await l.run(); }
    clearInterval(alive);
    return { calls, why, asked: W.world.older.filter((x) => x.id === 'deep').length, end: W.entry('deep').olderEnd || null, ms, setup: W.setup };
  };
  const h1 = await hangLeg();
  ok(h1.why === 'log-unread' && h1.calls === 1 && h1.asked === 0 && !!h1.end && h1.end.code === 'log-unread' && /deadline/.test(h1.end.words), `a head read that never answers: ONE read in flight across three steps (${h1.calls}), each step's deadline says «not read» («${h1.why}»), nothing asked, the third ends it`, h1);
  const h2 = await hangLeg([['    let p = walkHeadOut.get(k);', '    let p = null;']]);
  ok(h2.setup && h2.calls === 3, `RED CONTROL: a head read that starts a new read each step leaves ${h2.calls} reads out on a dead mount — the leg above would go red`, h2);
  const H3 = await mkWorld({ headDeadlineMs: 30, edits: [['    try { return await Promise.race([p, late]); } finally { clearTimeout(timer); }', '    try { return await p; } finally { clearTimeout(timer); }']] });
  H3.eng.store.oldestRecordAsync = () => new Promise(() => {});
  await H3.eng.walkStart('wk', 'account', { by: 'owner' });
  await sleep(redBound(h1.ms));   // the tree's look came after h1.ms (its 30 ms deadline); five of those with none is the copy's verdict
  ok(H3.setup && H3.looks.length === 0 && H3.walk().waitingWhy !== 'log-unread', `RED CONTROL: a head read with no deadline holds the walk with nothing said (${H3.looks.length} looks, waiting ${H3.walk().waitingWhy}) — the leg above would go red`, { looks: H3.looks.length, why: H3.walk().waitingWhy });

  // (D) THE DISK READER: ONE read in flight however long it stands — a statfs that never answers, three windows of a minute, one call
  const DF = require(path.join(REPO, 'src/disk-free.js'));
  const oneRead = async (mod, tag) => {
    const realNow = Date.now; let t = realNow(); Date.now = () => t;
    let calls = 0; const statfs = () => { calls++; return new Promise(() => {}); };
    const dir = path.join(ROOT, `df-${tag}`);
    try { for (let i = 0; i < 3; i++) { const v = await mod.diskFree(dir, { deadlineMs: 5, statfs }); if (v !== null) calls += 100; t += mod.MEMO_MS + 1; } } finally { Date.now = realNow; }
    return calls;
  };
  const d1 = await oneRead(DF, 'real');
  ok(d1 === 1, `the disk reader keeps ONE read in flight however long it stands: three windows of a minute, a read that never answers, ${d1} statfs call(s) — null («unread») meanwhile`, d1);
  const DFSRC = fs.readFileSync(path.join(REPO, 'src/disk-free.js'), 'utf-8');
  const a1 = '  if (!m.out) {\n', a2 = '    m.out = p;\n';
  const DFm = MUTE.load('src/disk-free.js', anchored(anchored(DFSRC, a1, '  if (m.out && Date.now() - m.outAt > MEMO_MS) m.out = null;\n' + a1, 'disk-one-read (a new read past a minute)'), a2, '    m.out = p; m.outAt = Date.now();\n', 'disk-one-read (its clock)'), 'disk-one-read');
  const d2 = DFm ? await oneRead(DFm, 'red') : null;
  ok(!!DFm && d2 === 3, `RED CONTROL: the first cure's reader (a new read past a minute) leaves ${d2} reads out on a dead mount — the leg above would go red`, d2);
}

// ── ⑦c THE LANE's OWN READERS before the line (主开发 r7267: every read the walk makes, every writer of its record, every door that
//    stops it): the store's pause and the sign-in held; a throw said; a save that fails is the account's ladder; a slow save said; a
//    stop cuts the request at its pace door; a setting mid-step; no word onto a stopped record; the counts are the conversations' ends
console.log("⑦c the lane's readers (r7267): the pause, the sign-in, a throw, a failed save, a slow save, the pace door, a setting mid-step, the counts");
{
  // one look after the first step, with a leg's placement installed in between
  const afterFirst = async (place, edits = null, opts = {}) => {
    const W = await mkWorld({ edits, ...opts });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    const o0 = W.world.older.length;
    place(W);
    const l = W.looks.shift(); W.tick(l.wait); await l.run();
    return { W, asked: W.world.older.length - o0, why: W.walk().waitingWhy, looks: W.looks.length, setup: W.setup };
  };
  // THE STORE's PAUSE (a family held): the walk holds, said, no page asked
  const ih = await afterFirst((W) => { W.eng.store.heldOf = () => ['channels']; });
  ok(ih.asked === 0 && ih.why === 'index-held', `a store paused (a family held): the walk HOLDS, said («${ih.why}»), ${ih.asked} pages asked`, { asked: ih.asked, why: ih.why });
  const ihr = await afterFirst((W) => { W.eng.store.heldOf = () => ['channels']; }, [['    if (indexHeld()) return { why: \'index-held\', ms: 60e3 };', '']]);
  ok(ihr.setup && ihr.why !== 'index-held', `RED CONTROL: a hold that never reads the store's pause says nothing of it (${ihr.why}) — the leg above would go red`, { why: ihr.why });
  // A THROW IS SAID: a read that throws inside the pump — the record says «error», the next look is armed
  const th = await afterFirst((W) => { W.eng.store.heldOf = () => { throw new Error('a store read that throws'); }; });
  ok(th.why === 'error' && th.looks === 1 && th.asked === 0, `a throw inside the walk's look is SAID («${th.why}») and the walk looks again (${th.looks} look owed) — never a walk that stops unsaid`, { why: th.why, looks: th.looks });
  const thr = await afterFirst((W) => { W.eng.store.heldOf = () => { throw new Error('a store read that throws'); }; }, [["        log.warn(`[channels] ${adapterId}: the earlier-messages walk met an error — it looks again in a minute: ${(err && err.message) || err}`);\n", '        throw err;\n']]);
  ok(thr.setup && thr.why !== 'error' && thr.looks === 0, `RED CONTROL: a pump with no catch ends the walk unsaid (${thr.looks} looks, waiting ${thr.why}) — the leg above would go red`, { why: thr.why, looks: thr.looks });
  // THE SIGN-IN AS THE ADAPTER SAYS IT NOW: needs a new sign-in ⇒ held, no request
  const si = await afterFirst((W) => { W.world.authState = { state: 'needs-reauth', expiresAt: null, scopes: ['x'], why: 'expired' }; });
  ok(si.asked === 0 && si.why === 'sign-in', `an account whose sign-in the adapter calls dead: HELD («${si.why}»), ${si.asked} pages asked`, { asked: si.asked, why: si.why });
  const sir = await afterFirst((W) => { W.world.authState = { state: 'needs-reauth', expiresAt: null, scopes: ['x'], why: 'expired' }; }, [["    if (st && (st.state === 'needs-reauth' || st.state === 'needs-credentials' || (st.state === 'unknown' && st.why === 'never-authenticated'))) return { why: 'sign-in', ms: WalkStep.BOUNDS.signInHoldMs };", '']]);
  ok(sir.setup && sir.asked >= 1, `RED CONTROL: a hold that reads only a cached state asks with a dead sign-in (${sir.asked}) — the leg above would go red`, { asked: sir.asked });
  // A STOP CUTS THE REQUEST AT ITS PACE DOOR: the page's request waits before its pace (placed), the person stops, it is never sent
  const paceLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    let letGo = null; W.world.paceGate = new Promise((z) => { letGo = z; }); W.world.atGate = false;
    const o0 = W.world.older.length, p0 = W.world.paced || 0;
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    { const t0 = Date.now(); while (!W.world.atGate && Date.now() - t0 < FACT_MS) await new Promise((z) => setImmediate(z)); }
    const standing = W.world.atGate;
    await W.eng.walkStop('wk', 'account', { by: 'owner' });
    W.world.paceGate = null; letGo();
    { const t0 = Date.now(); while ((W.world.paced || 0) === p0 && Date.now() - t0 < FACT_MS) await new Promise((z) => setImmediate(z)); }   // the pace door answered
    for (let i = 0; i < 20; i++) await new Promise((z) => setImmediate(z));
    return { standing, asked: W.world.older.length - o0, on: W.walk().on, setup: W.setup };
  };
  const pc = await paceLeg();
  ok(pc.standing && pc.asked === 0 && pc.on === false, `a stop that lands while the step's request waits before its pace door: the request is NEVER sent (${pc.asked})`, pc);
  const pcr = await paceLeg([['    unwantedOrThrow();   // r7267\'s readers (the entry): a walk\'s request the walk no longer wants is never sent, paced or not\n', '']]);
  ok(pcr.setup && pcr.standing && pcr.asked === 1, `RED CONTROL: a pace door that never asks the walk sends the stopped walk's request (${pcr.asked}) — the leg above would go red`, pcr);
  // A SETTING MID-STEP: history set to «bounds» while the step's head read is out — no request (the trim would delete the page)
  const boundsLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    let letGo = null, standing = false; const held = new Promise((z) => { letGo = z; });
    const real = W.eng.store.oldestRecordAsync; W.eng.store.oldestRecordAsync = async (...a) => { standing = true; await held; return real(...a); };
    const o0 = W.world.older.length; const l = W.looks.shift(); W.tick(l.wait); const run = l.run();
    for (let i = 0; i < 2000 && !standing; i++) await new Promise((z) => setImmediate(z));
    W.SS['channels.retention'] = 'bounds';
    letGo(); await run;
    W.eng.store.oldestRecordAsync = real; W.SS['channels.retention'] = 'keep';
    return { standing, asked: W.world.older.length - o0, setup: W.setup };
  };
  const bd = await boundsLeg();
  ok(bd.standing && bd.asked === 0, `history set to «bounds» while a step is out: NO request (${bd.asked})`, bd);
  const bdr = await boundsLeg([['    if (rec.enabled === false || !historyKept() || indexHeld()) return false;', '    if (rec.enabled === false || indexHeld()) return false;']]);
  ok(bdr.setup && bdr.standing && bdr.asked === 1, `RED CONTROL: a step that reads the setting only in its hold asks the page the trim would delete (${bdr.asked}) — the leg above would go red`, bdr);
  // NO WORD ONTO A STOPPED RECORD: the hold's disk read is out when the person stops; its answer writes nothing
  const diskLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    let letGo = null; W.disk.now = new Promise((z) => { letGo = z; });
    const r0 = W.disk.reads;
    const l = W.looks.shift(); W.tick(l.wait); const run = l.run();
    { const t0 = Date.now(); while (W.disk.reads === r0 && Date.now() - t0 < FACT_MS) await new Promise((z) => setImmediate(z)); if (W.disk.reads === r0) harness('the hold\'s disk read'); }   // the read is OUT: a fact
    await W.eng.walkStop('wk', 'account', { by: 'owner' });
    letGo(null); await run;
    return { on: W.walk().on, why: W.walk().waitingWhy, setup: W.setup };
  };
  const dk = await diskLeg();
  ok(dk.on === false && dk.why === null, `a stop while the hold's disk read is out: the stopped record says no wait (${dk.why})`, dk);
  const dkr = await diskLeg([['  if (!isLive(s)) return out(s, NONE);   // ended, stopped, done: no answer moves them\n', '', 'step']]);
  ok(dkr.setup && dkr.why === 'disk', `RED CONTROL: a pump that writes its hold after a stop leaves «${dkr.why}» on a stopped walk — the leg above would go red`, dkr);
}
{
  // A PAGE THAT CAME AND COULD NOT BE SAVED HERE is the ACCOUNT's ladder: at most four pages asked, then the walk ENDS, said
  const saveLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    W.eng.store.prependRecordsAsync = async () => { throw Object.assign(new Error('EROFS: read-only file system'), { code: 'EROFS' }); };
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.drive({ max: 40 });
    return { asked: W.world.older.length, on: W.walk().on, limit: W.walk().limit, why: W.walk().waitingWhy, setup: W.setup };
  };
  const sv = await saveLeg();
  ok(sv.asked === 4 && sv.on === false && !!sv.limit && sv.limit.code === 'not-saved', `pages that come and cannot be saved here: ${sv.asked} asked in all (the account's pauses 1 / 5 / 30 min), then the walk ENDS by its own word («${sv.limit && sv.limit.code}»)`, sv);
  const svr = await saveLeg([["    if (code === 'older-not-saved') return notSaved(s, words);\n", '', 'step']]);
  ok(svr.setup && svr.asked > 4, `RED CONTROL: a failed save on each conversation's own ladder asks ${svr.asked} pages this computer cannot keep — the leg above would go red`, svr);
  // A SLOW SAVE IS SAID: the page's save never answers — the step says «a page is still landing», and no second request leaves
  const slowLeg = async (edits = null, bound = FACT_MS) => {   // the tree's wait ends on its fact (the deadline's look); a red copy's on the bound
    const W = await mkWorld({ edits, flightDeadlineMs: 30 });
    const o0 = W.world.older.length;
    W.eng.store.prependRecordsAsync = () => new Promise(() => {});
    const t1 = performance.now();
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    { const t0 = Date.now(); while (!W.looks.length && Date.now() - t0 < bound) await new Promise((z) => setImmediate(z)); }
    const ms = performance.now() - t1;
    const why1 = W.walk().waitingWhy;
    for (let i = 0; i < 2 && W.looks.length; i++) { const l = W.looks.shift(); W.tick(l.wait); await l.run(); }
    return { asked: W.world.older.length - o0, why1, why: W.walk().waitingWhy, looks: W.looks.length, ms, setup: W.setup };
  };
  const sl = await slowLeg();
  ok(sl.asked === 1 && sl.why1 === 'page-landing' && sl.why === 'page-landing', `a page whose save never answers: the step says «${sl.why1}», the next steps join that one flight (${sl.asked} request)`, sl);
  const slr = await slowLeg([['    try { landedPage = await Promise.race([flight, late]); }', '    try { landedPage = await flight; }']], redBound(sl.ms));
  ok(slr.setup && slr.looks === 0 && slr.why1 !== 'page-landing', `RED CONTROL: a step with no deadline on its save holds the walk with nothing said (${slr.looks} looks, waiting ${slr.why1}) — the leg above would go red`, slr);
  // AN EXPIRED SIGN-IN three times in a row ENDS the walk, said — never a request every 15 s
  const expLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    for (let i = 0; i < 6; i++) W.world.failNext.push({ code: 'auth-expired', words: 'token expired' });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.drive({ max: 20 });
    return { asked: W.world.older.length, on: W.walk().on, limit: W.walk().limit, setup: W.setup };
  };
  const ex = await expLeg();
  ok(ex.asked === 3 && ex.on === false && !!ex.limit && ex.limit.code === 'sign-in', `an expired sign-in three times in a row: ${ex.asked} pages asked, then the walk ENDS by its own word («${ex.limit && ex.limit.code}»)`, ex);
  const exr = await expLeg([['      if (s.signIn >= BOUNDS.signInMax) return end(', '      if (false) return end(', 'step']]);
  ok(exr.setup && exr.asked > 3, `RED CONTROL: a walk that only waits on an expired sign-in asks again and again (${exr.asked}) — the leg above would go red`, exr);
}
{
  // THE COUNTS ARE THE CONVERSATIONS' OWN ENDS: a refusal ended «deep», the record's count was lost (a kill in the paced gap); a press
  // rebuilds the queue and the walk completes with the failed count its rows hold
  const countLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    W.world.failNext.push({ code: 'forbidden', words: 'slack: not_in_channel', detail: { error: 'not_in_channel' } });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    await W.eng.store.adapters.update(() => { W.rec().walk.counts = { ...W.rec().walk.counts, done: 0, all: 0, failed: 0 }; });   // the lost count
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.drive();
    return { doneAt: W.walk().doneAt, convs: W.walk().convs, setup: W.setup };
  };
  const ct = await countLeg();
  ok(!!ct.doneAt && ct.convs.failed === 1 && ct.convs.done === 2 && ct.convs.all === 2, `a lost count is recounted from the conversations' own ends: the walk completes with failed ${ct.convs.failed} of ${ct.convs.done}`, ct);
  const ctr = await countLeg([['{ done++; if (en.olderEnd.code) failed++; }', '{ done++; }']]);
  ok(ctr.setup && !!ctr.doneAt && !ctr.convs.failed, `RED CONTROL: counts carried only in memory complete as if every earlier message were here (failed ${ctr.convs.failed}) — the leg above would go red`, ctr);
  // ONE CONVERSATION STOPPED TWICE: the count is what is left + done, never a decrement a second stop repeats
  const twiceLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', { convId: 'deep' }, { by: 'owner' });
    await W.settle();
    await W.eng.walkStart('wk', { convId: 'short' }, { by: 'owner' });
    await W.eng.walkStop('wk', { convId: 'short' }, { by: 'owner' });
    await W.eng.walkStop('wk', { convId: 'short' }, { by: 'owner' });
    return { convs: W.walk().convs, on: W.walk().on, setup: W.setup };
  };
  const tw = await twiceLeg();
  ok(tw.on === true && tw.convs.all === 1, `one conversation stopped twice while another walks: the count stands at ${tw.convs.all} (what is left + done)`, tw);
  const twr = await twiceLeg([['        if (Number.isFinite(Number(e.left)) && e.left !== null) s.counts.all = num(e.left) + s.counts.done;', '        s.counts.all = Math.max(0, s.counts.all - 1);', 'step']]);
  ok(twr.setup && twr.convs.all === 0, `RED CONTROL: a stop that decrements the count reads «0 of 0» while a conversation walks — the leg above would go red`, twr);
}

// ── ⑦d THE ONE WRITER's ENGINE SIDE (主开发 r7395): a call only after its state LANDED; a restart keeps the vendor's wait; a
//    failure after the page's deadline takes the failure road; a prepend abandoned every time; an empty page with a cursor
console.log("⑦d the one writer (r7395): the call after the landing, the restart that keeps a wait, the late failure, the abandoned prepend, the empty page");
{
  // (1) A CALL LEAVES ONLY AFTER ITS STATE HAS LANDED: the record's write does not land — no request, the save ladder says it
  const landLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    const real = W.eng.store.adapters.update;
    W.eng.store.adapters.update = (fn) => real(fn, { paced: true }).then(() => { throw Object.assign(new Error('adapters.json not written (EIO)'), { code: 'EIO' }); });
    const o0 = W.world.older.length; const l = W.looks.shift(); W.tick(l.wait); await l.run();
    W.eng.store.adapters.update = real;
    return { asked: W.world.older.length - o0, why: W.walk().waitingWhy, setup: W.setup };
  };
  const ld = await landLeg();
  ok(ld.asked === 0 && ld.why === 'not-saved', `the walk's record does not land: NO request leaves (${ld.asked}), the save ladder says it («${ld.why}»)`, ld);
  const ldr = await landLeg([["    if (!landed) return { type: 'saveFailed', words: \"the walk's record could not be written before its request — no request left\" };\n", '']]);
  ok(ldr.setup && ldr.asked === 1, `RED CONTROL: a call made before its state landed leaves (${ldr.asked}) — the leg above would go red`, ldr);
  // (2) A RESTART KEEPS THE VENDOR's WAIT: a 120 s Retry-After on the record, the hub restarts — no request before its end
  const restartLeg = async (edits = null) => {
    const P = await mkWorld();
    await P.eng.walkStart('wk', 'account', { by: 'owner' });
    await P.settle();
    P.world.failNext.push({ code: 'rate-limited', words: 'slow down', detail: { retryAfterSec: 120 } });
    { const l = P.looks.shift(); P.tick(l.wait); await l.run(); }
    const why0 = P.walk().waitingWhy;
    P.eng.stop();
    const o0 = P.world.older.length;
    const R = await mkWorld({ dataDir: P.dir, pollFirst: false, startEngine: true, worldIn: P.world, edits });
    await R.settle();
    return { why0, asked: P.world.older.length - o0, wait: R.looks.length ? R.looks[0].wait : null, why: R.walk().waitingWhy, setup: R.setup };
  };
  const rs = await restartLeg();
  ok(rs.why0 === 'vendor-limit' && rs.asked === 0 && rs.wait >= 100e3 && rs.why === 'vendor-limit', `a restart inside the vendor's 120 s wait: NO request (${rs.asked}); the first look comes at the wait's end (${Math.round(rs.wait / 1000)} s), said («${rs.why}»)`, rs);
  const rsr = await restartLeg([["    until: v2 && phase === 'wait' ? (num(w.until) || null) : null,", '    until: null,', 'step'], ["    if (s.phase === 'wait' && !(num(s.until) > 0)) {", '    if (false) {', 'step']]);   // r7958: an unread end is held at the bound now — the red drops that hold too
  ok(rsr.setup && rsr.asked >= 1, `RED CONTROL: a reader that drops the wait's end asks at once after a restart (${rsr.asked}) — the leg above would go red`, rsr);
  // (3) A FAILURE AFTER THE PAGE's DEADLINE takes the failure road (the save fails 50 ms after a 30 ms deadline: its timer is set after the
  //     deadline's and expires later, so the order is the timers' own)
  const lateLeg = async (edits = null, bound = 5000) => {   // the tree's wait ends on its fact («not-saved»); a red copy's on the bound
    const W = await mkWorld({ edits, flightDeadlineMs: 30 });
    W.eng.store.prependRecordsAsync = () => new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('EROFS: read-only file system'), { code: 'EROFS' })), 50));
    const t1 = performance.now();
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    { const t0 = Date.now(); while (W.walk().waitingWhy !== 'not-saved' && Date.now() - t0 < bound) await sleep(5); }
    return { why: W.walk().waitingWhy, ms: performance.now() - t1, setup: W.setup };
  };
  const lt = await lateLeg();
  ok(lt.why === 'not-saved', `a save that fails after the page's deadline is read by the failure road: the account's save ladder says it («${lt.why}»), never swallowed`, lt);
  const ltr = await lateLeg([["      flight.then(() => {}, (err) => { const ev = walkFailedOf(err, base); if (ev.type === 'failed') walkPump(rec.id, { ...ev, late: true }).catch((e2) => log.warn(`[channels] ${rec.id}: the walk's late failure could not be read: ${(e2 && e2.message) || e2}`)); });\n", '      flight.catch(() => {});\n']], redBound(lt.ms));   // the second cure's form: a late failure swallowed
  ok(ltr.setup && ltr.why === 'page-landing', `RED CONTROL: a step that reads a late failure as stale leaves «${ltr.why}» — the failure swallowed; the leg above would go red`, ltr);
  // (4) A PREPEND ABANDONED EVERY TIME (the log rewritten meanwhile): the account's save ladder — four requests, then the walk ENDS
  const ab = await mkWorld();
  ab.eng.store.prependRecordsAsync = async () => ({ appended: 0, duplicates: 0, widened: [], abandoned: true, why: 'the log changed' });
  await ab.eng.walkStart('wk', 'account', { by: 'owner' });
  await ab.drive({ max: 40 });
  ok(ab.world.older.length === 4 && ab.walk().on === false && ab.walk().limit && ab.walk().limit.code === 'not-saved', `a prepend abandoned every time: ${ab.world.older.length} requests, then the walk ENDS by «${ab.walk().limit && ab.walk().limit.code}»`, ab.walk());
  // (5) AN EMPTY PAGE WITH A CURSOR (the vendor says there is more): two asks, then the conversation ends by no-progress
  const em = await mkWorld();
  em.world.empty = new Set(['deep']);
  await em.eng.walkStart('wk', 'account', { by: 'owner' });
  await em.drive({ max: 20 });
  ok(em.world.older.filter((x) => x.id === 'deep').length === 2 && em.entry('deep').olderEnd && em.entry('deep').olderEnd.code === 'no-progress', `an empty page with a cursor: ${em.world.older.filter((x) => x.id === 'deep').length} asks, then «${em.entry('deep').olderEnd && em.entry('deep').olderEnd.code}» (a page of duplicates: ⑦ (2), the same two)`, em.entry('deep').olderEnd);
}

// ── ⑦e THE ROUND's CURE (主开发 r7509): the late road's ladder, the doors' truth, a record of another shape held, a press on a hold,
//    a count on a paced write, two steps arriving together, a restart with a flight out
console.log("⑦e the round's cure (r7509): the late ladder, the doors' truth, another shape held, a held press, the paced count, two steps at once, the restart mid-flight");
{
  // REQUIRED 2: EVERY FLIGHT FAILS AFTER ITS DEADLINE — at most four asks, then the conversation ENDS by name
  const lateAll = async (edits = null) => {
    const W = await mkWorld({ spec: [['deep', 260]], edits, flightDeadlineMs: 30 });
    W.world.lateFail = new Set(['deep']); W.world.lateFailMs = 45;   // past the 30 ms deadline: its timer is set after the deadline's and expires later
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.drive({ max: 120, stopWhen: () => !!W.entry('deep').olderEnd || W.world.older.length > 6 });   // past six asks the ladder is already broken (a red copy): stop there
    const asks = W.world.older.filter((x) => x.id === 'deep').length;
    return { asks, end: W.entry('deep').olderEnd || null, setup: W.setup };
  };
  const la = await lateAll();
  ok(la.asks === 4 && !!la.end && la.end.code === 'transport', `every flight fails after its deadline: ${la.asks} asks (paused 1, 5, 30 min between), then the conversation ENDS by «${la.end && la.end.code}»`, la);
  const lar = await lateAll([["    if (e.late) {\n", "    if (e.late) { cv.fails += 1; return out(s, NONE, true); }\n    if (false) {\n", 'step']]);
  ok(lar.setup && lar.asks > 4 && !lar.end, `RED CONTROL: a late failure only counted asks again with no pause and no end (${lar.asks} asks, no end) — the leg above would go red`, lar);

  // REQUIRED 4: A DOOR ANSWERS THE TRUTH OF ITS WRITE — a press or a stop whose write did not land answers «not saved», by name
  const doorLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    const real = W.eng.store.adapters.update;
    W.eng.store.adapters.update = (fn) => real(fn, { paced: true }).then(() => { throw Object.assign(new Error('adapters.json not written (EIO)'), { code: 'EIO' }); });
    const a = await W.eng.walkStart('wk', 'account', { by: 'owner' });
    const b = await W.eng.walkStop('wk', 'account', { by: 'owner' });
    W.eng.store.adapters.update = real;
    return { start: a, stop: b, setup: W.setup };
  };
  const dl = await doorLeg();
  ok(dl.start.ok === false && dl.start.code === 'walk-not-saved' && /could not be saved on this computer \(EIO\)/.test(dl.start.error) && dl.stop.ok === false && dl.stop.code === 'walk-not-saved', `a press and a stop whose write did not land answer «${dl.start.code}» / «${dl.stop.code}» — never «ok»: «${dl.start.error}»`, dl);
  const dlr = await doorLeg([["    return walkDoorAnswer(rec, r0, 'nothing is fetched until it can be');\n", "    return { ok: true, walk: walkView(rec) };\n"]]);
  ok(dlr.setup && dlr.start.ok === true, 'RED CONTROL: a press that answers «ok» whatever its write did — the leg above would go red', dlr.start);

  // REQUIRED 3: A RECORD OF ANOTHER SHAPE IS HELD IN PLACE — the doors refuse it by name, no step writes over it, the card says it
  const heldLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    const later = { v: 3, phase: 'paused', on: true, by: 'owner', at: 1, scope: 'account', counts: { done: 1 }, more: { x: 1 } };
    await W.eng.store.adapters.update(() => { W.rec().walk = JSON.parse(JSON.stringify(later)); });
    const a = await W.eng.walkStart('wk', 'account', { by: 'owner' });
    const b = await W.eng.walkStop('wk', 'account', { by: 'owner' });
    await W.settle();
    return { start: a, stop: b, kept: JSON.stringify(W.rec().walk) === JSON.stringify(later), view: a.walk || null, asked: W.world.older.length, setup: W.setup };
  };
  const hl = await heldLeg();
  ok(hl.start.ok === false && hl.start.code === 'record-unknown' && hl.stop.code === 'record-unknown' && hl.kept && hl.asked === 0 && hl.view && hl.view.foreign === true && hl.view.waitingWhy === 'record-unknown', `a later version's record (v 3, «paused»): the press and the stop refused «${hl.start.code}», the record KEPT byte for byte, nothing asked, the card reads it held`, hl);
  const hlr = await heldLeg([['  if (!isObj(w) || !(v2Shape(w) || olderShape(w))) return foreignOf(w);', '  if (!isObj(w)) return null;', 'step']]);
  ok(hlr.setup && hlr.start.ok === true && !hlr.kept, `RED CONTROL: a reader that maps every object writes over the later record at the press (kept: ${hlr.kept}) — the leg above would go red`, { start: hlr.start.ok, kept: hlr.kept });

  // REQUIRED 5: A PRESS ON A HELD WALK LOOKS NOW — the vault unlocked, the press asks at once (never the hold's own timer)
  const holdPress = async (edits = null, bound = 5000) => {   // the tree's wait ends on its fact (the ask); a red copy's on the bound
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    W.world.vaultLocked = true; await W.eng.pass('wk', { force: true });   // the pass reads the account's auth state: vault-locked (as ⑦ (6))
    { const l = W.looks.shift(); W.tick(l.wait); await l.run(); }
    const why0 = W.walk().waitingWhy, phase0 = W.walk().phase;
    W.world.vaultLocked = false; await W.eng.pass('wk', { force: true });   // the person unlocks; the hold's own timer is left in the queue, never run
    const o0 = W.world.older.length;
    const t1 = performance.now();
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    { const t0 = Date.now(); while (W.world.older.length === o0 && Date.now() - t0 < bound) await sleep(5); }
    return { why0, phase0, asked: W.world.older.length - o0, ms: performance.now() - t1, setup: W.setup };
  };
  const hp = await holdPress();
  ok(hp.phase0 === 'hold' && hp.why0 === 'vault-locked' && hp.asked >= 1, `a walk HELD by the locked vault: the person unlocks and presses — it looks NOW and asks (${hp.asked}), never after the hold's own timer`, hp);
  const hpr = await holdPress([["    if (s.phase === 'hold') return out(s, { kind: 'readHold' }, true);   // r7509 REQUIRED 5: a press on a HELD walk looks now (a hold is woken by a fact or a press)\n", '', 'step']], redBound(hp.ms));
  ok(hpr.setup && hpr.asked === 0, `RED CONTROL: a press on a hold that waits for the hold's timer asks nothing (${hpr.asked}) — the leg above would go red`, hpr);

  // REQUIRED 6: A COUNT RIDES A PACED WRITE — the disk is awaited for every call and every change of more than a count, never for a count
  const pacedLeg = async (edits = null) => {
    const W = await mkWorld({ spec: [['deep', 260]], edits });
    let ups = 0, lands = 0;
    const realU = W.eng.store.adapters.update, realL = W.eng.store.adapters.landed;
    W.eng.store.adapters.update = (fn, o) => { ups++; return realU(fn, o); };
    W.eng.store.adapters.landed = () => { lands++; return realL(); };
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.drive({ max: 60 });
    W.eng.store.adapters.update = realU; W.eng.store.adapters.landed = realL;
    return { ups, lands, asks: W.world.older.length, done: W.walk().phase, setup: W.setup };
  };
  const pl = await pacedLeg();
  // awaited: the press (a new walk), each call, the end (done) — and nothing else: every look, hold, queue, page and end of a conversation rode the paced write
  ok(pl.done === 'done' && pl.asks >= 1 && pl.lands >= pl.asks && pl.lands <= pl.asks + 3 && pl.ups >= 3 * pl.asks, `a walk of ${pl.asks} pages: ${pl.ups} writes, ${pl.lands} of them awaited to the disk (the press, every call, the end) — the counts rode the paced write`, pl);
  const plr = await pacedLeg([['  if (!before) return true;\n', '  if (!before || after) return true;\n', 'step']]);
  ok(plr.setup && plr.lands > plr.asks + 3 && plr.lands > pl.lands, `RED CONTROL: a writer that awaits every step awaits ${plr.lands} writes for ${plr.asks} pages (the tree: ${pl.lands}) — the leg above would go red`, plr);

  // W7: TWO STEPS ARRIVING TOGETHER — a timer's look while a call is out changes nothing; its look comes once the call ends
  const twoLeg = async (edits = null, bound = FACT_MS) => {   // the tree's second run returns at once (its fact); a red copy's waits at the gate until the bound
    const W = await mkWorld({ spec: [['deep', 260]], edits });
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.settle();
    let release = null; W.world.paceGate = new Promise((z) => { release = z; }); W.world.atGate = false;
    const l = W.looks.shift(); W.tick(l.wait);
    const first = l.run();
    { const t0 = Date.now(); while (!W.world.atGate && Date.now() - t0 < FACT_MS) await sleep(5); }
    const before = { phase: W.walk().phase, why: W.walk().waitingWhy, looks: W.looks.length };
    const t1 = performance.now();
    let cut = null;
    await Promise.race([l.run(), new Promise((z) => { cut = setTimeout(z, bound); })]);   // the same timer firing again while the call is out (bounded: a red copy's second call would wait at the gate)
    clearTimeout(cut);
    const ms = performance.now() - t1;
    const during = { phase: W.walk().phase, why: W.walk().waitingWhy, looks: W.looks.length };
    W.world.paceGate = null; release();
    await first; await W.settle();
    return { before, during, after: W.looks.map((x) => x.wait), asks: W.world.older.length, ms, setup: W.setup };
  };
  const tw = await twoLeg();
  ok(tw.during.phase === 'running' && tw.during.why === null && tw.during.looks === tw.before.looks && tw.after.filter((w) => w === 0).length === 1, `a timer's look while the call is out changes nothing (${tw.during.phase}, ${tw.during.looks} looks); its look comes ONCE the call ends (the looks owed then: ${tw.after.join(', ')} ms)`, tw);
  const twr = await twoLeg([['          if (!mine) { if (walkBusy.has(adapterId)) { walkKick.add(adapterId); return; } walkBusy.add(adapterId); mine = true; }', '          if (!mine) { walkBusy.add(adapterId); mine = true; }']], redBound(tw.ms));
  ok(twr.setup && (twr.during.phase !== 'running' || twr.during.looks !== twr.before.looks), `RED CONTROL: two chains at once — the second one's steps run while the call is out (${twr.during.phase}/${twr.during.why}) — the leg above would go red`, twr.during);

  // W2: A RESTART WITH A FLIGHT OUT AT THE KILL — the page is asked again exactly once
  const killLeg = async (edits = null, bound = 5000) => {
    const P = await mkWorld({ spec: [['deep', 260]] });
    P.world.paceGate = new Promise(() => {}); P.world.atGate = false;   // the dead hub's flight never comes back
    await P.eng.walkStart('wk', 'account', { by: 'owner' });
    { const t0 = Date.now(); while (!P.world.atGate && Date.now() - t0 < FACT_MS) await sleep(5); }
    P.eng.stop();
    P.world.paceGate = null;
    const o0 = P.world.older.length;
    const t1 = performance.now();
    const R = await mkWorld({ dataDir: P.dir, pollFirst: false, startEngine: true, worldIn: P.world, edits });
    { const t0 = Date.now(); while (P.world.older.length === o0 && Date.now() - t0 < bound) await sleep(5); }
    const ms = performance.now() - t1;   // the restart to the page asked again (the tree's; a red copy's is its bound)
    if (P.world.older.length > o0) await R.settle();   // the page's next look, once it was asked (a red copy that resumes nothing owes no look: never waited out)
    return { asked: P.world.older.length - o0, phase: R.walk().phase, ms, setup: R.setup };
  };
  const kl = await killLeg();
  ok(kl.asked === 1 && kl.phase === 'running', `a restart with a flight out at the kill: the page is asked again EXACTLY once (${kl.asked}) before the walk's next look`, kl);
  const klr = await killLeg([["      if (!w || w.on !== true || w.by !== 'owner') continue;", '      continue;']], redBound(kl.ms));
  ok(klr.setup && klr.asked === 0, `RED CONTROL: a start that resumes nothing never asks it again (${klr.asked}) — the leg above would go red`, klr);
}

// ── ⑦f THE CURE ROUND's SMALLS (主开发 r7581 (4)): a call leaves only while the step that chose it is still the record's
console.log("⑦f the cure round's smalls (r7581): the step that chose a call is still the record's when it leaves");
{
  // THE INTERLEAVE the reader could not rule out, PLACED by a stall: the step waits in its belt (the read mark set below the oldest
  // record) while a late failure of the same conversation is applied by the one writer through the record's own door — the
  // step's number moved on; the call must not leave
  const interLeg = async (edits = null) => {
    const W = await mkWorld({ spec: [['deep', 260]], edits });
    await unsetRead(W, 'deep');   // an unset read mark: the step's belt (an index write) runs before its call
    const realIx = W.eng.store.index.update;
    let release = null, held = false;
    W.eng.store.index.update = (fn, o) => { if (!held) { held = true; return new Promise((z) => { release = z; }).then(() => realIx(fn, o)); } return realIx(fn, o); };
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    { const t0 = Date.now(); while (!held && Date.now() - t0 < FACT_MS) await sleep(5); }
    await W.eng.store.adapters.update(() => { const w0 = STEP.readWalk(W.rec().walk); W.rec().walk = STEP.walkNext(w0, { type: 'failed', at: w0.at, n: w0.step.n, convId: 'deep', code: 'transport', late: true }, { now: Date.now(), gapMs: 0 }).state; });
    const o0 = W.world.older.length;
    release();
    { const t0 = Date.now(); while (!W.looks.length && Date.now() - t0 < FACT_MS) await sleep(5); }   // the chain's own next look: it ended
    W.eng.store.index.update = realIx;
    return { held, asked: W.world.older.length - o0, why: W.walk().waitingWhy, setup: W.setup };
  };
  const il = await interLeg();
  ok(il.held && il.asked === 0 && il.why === 'failed', `a late failure applied while the step waited in its belt: the call never leaves (${il.asked} asked); the conversation's pause is said («${il.why}»)`, il);
  const ilr = await interLeg([["    { const cur = WalkStep.readWalk(rec.walk); if (!cur || cur.foreign || Number(cur.at) !== Number(eff.at) || Number(cur.step && cur.step.n) !== Number(eff.n)) return { type: 'unwanted', ...base }; }\n", ''], ['() => walkWanted(rec, e, convId) && stepStill());', '() => walkWanted(rec, e, convId));']]);   // r7863: the step is read at every pace wait too — the red cuts both reads
  ok(ilr.setup && ilr.asked === 1, `RED CONTROL: a step that does not read the record's step before its call asks beside the failure (${ilr.asked}) — the leg above would go red`, ilr);
}

// ── THE FORM (B-5ab4 unit 2, lane bl-vault; 主开发 r7755 / r7808): THE WALK's CALL — with the channels' wiring's readers (`autoReal`) the
// walk's door is unit 2's: the files of the pages the walk lands are fetched BY THEMSELVES (the files the first sync stored are the live
// road's: told apart by their messages, older than the first sync's oldest)
console.log('⑪ the form: the walk\'s landed files go to the fetch by itself\'s door (unit 2, the channels\' wiring\'s readers)');
{
  // B-7e49 (主开发 r9218, lane bl-ci): the red's absence on the TREE's OWN CLOCK (r7802's `redBound`), never a fixed 3000 ms — the
  // walk's pages LANDED (its drive done: each landing calls the door in its own step) to its first walked file FETCHED, measured in
  // the green leg; the red copy (no door) waits five times that
  const walkCall = async (edits, bound = 3000) => {
    const W = await mkWorld({ spec: [['files', 260]], form: true, edits });
    const stored0 = W.eng.store.readTail('wk', 'files', { limit: 5000 });
    const oldest0 = stored0.length ? String(stored0[0].vendorId) : null;
    W.world.serveFiles = true;
    const r = await W.eng.walkStart('wk', 'account', { by: 'owner' });
    await W.drive({ max: 300 });
    const walkFiles = (W.world.convs.get('files').recs || []).filter((m) => m.files && oldest0 !== null && m.vendorId < oldest0).map((m) => `f-${m.vendorId}`);
    const t0 = Date.now(), t1 = performance.now();
    while (Date.now() - t0 < bound && !walkFiles.some((id) => (W.world.fetched || []).includes(id))) await new Promise((z) => setTimeout(z, 10));
    const ms = performance.now() - t1;   // the pages landed to the first walked file fetched (the tree's; a red copy's is its bound)
    await new Promise((z) => setTimeout(z, 30));
    const fetched = (W.world.fetched || []).slice();
    return { started: !!(r && r.ok), setup: W.setup, older: W.world.older.length, walkFiles: walkFiles.length, byWalk: walkFiles.filter((id) => fetched.includes(id)).length, fetched: fetched.length, ms, bound };
  };
  const own = await walkCall(null);
  ok(own.started && own.older >= 1 && own.walkFiles >= 1 && own.byWalk >= 1, `THE WALK's CALL: the walk landed older pages (${own.older} asked) and the files on them (${own.byWalk} of ${own.walkFiles}) were fetched BY THEMSELVES — unit 2's door, the form's readers`, own);
  const red = await walkCall([['  let attachmentsDoor = autoReal ? attachmentsAuto : null;', '  let attachmentsDoor = null;']], redBound(own.ms));
  ok(red.setup && red.older >= 1 && red.walkFiles >= 1 && red.byWalk === 0, `RED CONTROL (the walk's door left null): the walk lands its pages and none of their files is fetched by itself — the leg above is red on it (its wait: ${red.bound} ms after the pages landed, five times the tree's own ${Math.ceil(own.ms)} ms to its first walked file fetched — r7802's clock)`, red);
}

clearInterval(keepAlive);
// ── ⑧ U2: WHAT A PERSON SEES — the account row's facts and the card's words (channel-caps walkLines, PURE) ────────────────
console.log('⑧ U2: the account row says the walk; the card\'s words for each state — never a percentage; no control where none may be drawn');
{
  const CC = require(path.join(REPO, 'src/channel-caps.js'));
  const W = await mkWorld();
  const row0 = (W.eng.digest().adapters || []).find((a) => a.id === 'wk'), nw = (W.eng.digest().adapters || []).find((a) => a.id === 'nw');
  ok(row0 && row0.walkKind === 'older-pager' && row0.walkBounded === false && row0.walk === null && nw && nw.walkKind === null && nw.walkWhy === null, 'the account row carries the walk\'s facts: its kind, the hub\'s keeping, the record (none yet); an adapter with no walk says none', { wk: row0 && { k: row0.walkKind, b: row0.walkBounded, w: row0.walk }, nw: nw && { k: nw.walkKind, why: nw.walkWhy } });
  await W.eng.walkStart('wk', 'account', { by: 'owner' }); await W.settle();
  const row1 = (W.eng.digest().adapters || []).find((a) => a.id === 'wk');
  ok(row1.walk && row1.walk.on === true && row1.walk.scope === 'account' && row1.walk.fetched === 50, 'after the press the row carries the record: on, the account, the messages fetched so far', row1.walk);
  await W.drive();
  const row2 = (W.eng.digest().adapters || []).find((a) => a.id === 'wk');
  W.SS['channels.retention'] = 'bounds';
  const row3 = (W.eng.digest().adapters || []).find((a) => a.id === 'wk');
  W.SS['channels.retention'] = 'keep';
  const day = (ms) => new Date(ms).toISOString().slice(0, 10), size = (b) => `${Math.round(b / 1048576)} MB`;
  const words = (a) => CC.walkLines(a, { stamp: day, size });
  const base = { walkKind: 'older-pager', walkBounded: false };
  const off = words({ ...base, walk: null });
  const on = words({ ...base, walk: { on: true, scope: 'account', convs: { done: 1, all: 4 }, fetched: 120, oldestAt: Date.UTC(2024, 0, 2), waitingWhy: 'live' } });
  const done = words(row2), bounded = words(row3), limit = words({ ...base, walk: { on: false, limit: { code: 'missing-scope', words: 'slack: missing_scope (needs channels:history)' }, convs: { done: 0, all: 2 }, fetched: 0 } });
  const stopped = words({ ...base, walk: { on: false, endedAt: 1, convs: { done: 1, all: 2 }, fetched: 50 }, walkLogBytes: 3 * 1048576 });
  const made = words({ walkKind: null, walkWhy: 'made-here' }), mail = words({ walkKind: null, walkWhy: 'all-mail-later' }), notYet = words({ walkKind: null, walkWhy: null });
  const disk = words({ ...base, walk: { on: true, scope: 'account', convs: { done: 0, all: 2 }, fetched: 0, waitingWhy: 'disk', waitingFacts: { free: 1 * GB, floor: 5 * GB } } });
  const unread = words({ ...base, walk: { on: true, scope: 'account', convs: { done: 0, all: 2 }, fetched: 0, waitingWhy: 'disk', waitingFacts: { unread: true } } });
  ok(/the disk is nearly full — 1024 MB free, under the floor of 5120 MB$/.test(disk.lines[0].text) && /the disk's free space could not be read$/.test(unread.lines[0].text), 'the by-itself floor\'s pause says BOTH numbers (free, the floor); an unread disk is said as unread', [disk.lines[0].text, unread.lines[0].text]);
  const all = [off, on, done, bounded, limit, stopped, made, notYet].flatMap((x) => x.lines.map((l) => l.text));
  ok(off.verb === 'start' && /only as you scroll up/.test(off.lines[0].text), 'never started: one line, the switch «Fetch all earlier messages»', off);
  ok(on.verb === 'stop' && /^Fetching earlier messages — 1 of 4 conversations done, 120 messages fetched · oldest day reached 2024-01-02 — the live sync first$/.test(on.lines[0].text), 'ON: «fetching earlier messages», the conversations done, the messages fetched, the oldest day, why it waits — and the press to stop', on.lines[0].text);
  ok(done.verb === 'start' && /^All earlier messages are here \(as far as the vendor serves them\) — 2 of 2 conversations done, 210 messages fetched/.test(done.lines[0].text), 'DONE (the real row after the walk): «all earlier messages are here (as far as the vendor serves them)»', done.lines[0] && done.lines[0].text);
  ok(bounded.verb === null && bounded.lines.length === 1 && /Keeping is bounded on this hub/.test(bounded.lines[0].text), 'r6571 (2): the hub keeping history BOUNDED (the real row) — the control NOT drawn, one line says why', bounded);
  ok(limit.lines[0].warn === true && /ended: slack: missing_scope/.test(limit.lines[0].text) && limit.verb === 'start', 'a vendor\'s LIMIT is said by its own words (a warning line)', limit.lines[0].text);
  ok(/^Fetching earlier messages stopped — 1 of 2 conversations done, 50 messages fetched$/.test(stopped.lines[0].text) && /^3 MB of messages kept on this hub for this account$/.test(stopped.lines[1].text), 'STOPPED: its counts kept; the account\'s logs\' size on disk', stopped.lines.map((l) => l.text));
  ok(made.verb === null && made.lines.length === 1 && /made here/.test(made.lines[0].text) && mail.verb === null && mail.lines.length === 1 && /^Fetching all earlier mail is not here yet\.$/.test(mail.lines[0].text) && notYet.lines.length === 0 && notYet.verb === null, 'nothing earlier at a vendor (agents, a webhook): one line, no control; a mail account (r6606): «the whole-mail walk is not here yet», one line, no control; no reason declared: nothing drawn — never a greyed control', { made, mail, notYet });
  const GM = require(path.join(REPO, 'src/channels/gmail.js'));
  const gcaps = (GM.caps || (GM.default && GM.default.caps) || {});
  ok(gcaps.walk === 'all-mail' && gcaps.walkWhy === undefined, 'the mail adapter declares ITS OWN walk by its capability row, never by an id (B-5ab4 unit 3: the all-mail walk, read in test-channel-allmail-walk) — «not here yet» stays the word of an adapter that says it', { walk: gcaps.walk, walkWhy: gcaps.walkWhy });
  ok(all.length >= 9 && !all.some((x) => /%/.test(x)), 'no line words a percentage (r6571)', all);
  let threw = null; try { CH.validateCaps('x', { ...fake.fakePoll.caps, walkWhy: 'made-here' }); } catch (e) { threw = e.message; }
  ok(/caps\.walkWhy/.test(threw || ''), 'the registry refuses a «nothing earlier» reason on an adapter that declares a walk', threw);
  const store = W.eng.store;
  const lb = await store.logBytes('wk');
  ok(lb.files === 2 && lb.bytes > 0 && lb.partial === false, 'the store reads the account\'s logs\' size off the loop (two logs)', lb);
  // U1's CURE's STATES on the card (主开发 r7111 (1) (4) (5)): every why the hold or a step writes on the record has its words, and a walk
  // that FINISHED with conversations ended early never says «all earlier messages are here»
  // since the walk's ONE WRITER (主开发 r7394 / r7395) the whys are written by two hands: the engine's hold (walkHoldOfRecord, walkHold)
  // and the step (src/walk-step.js: its waits, its holds, the account's waits, the head's two words) — plus the pump's own «error»
  const WS = ENGINE_SRC.slice(ENGINE_SRC.indexOf('  function walkHoldOfRecord('), ENGINE_SRC.indexOf('  function walkWanted('));
  const NOTREC = "const code = notRec ? 'log-not-messages' : 'log-unread';";   // the step's two head words, read from this line
  const PUMP_ERR = "answer: { why: 'error', ms: 60e3 }";   // the pump's hold after a throw, read from its line
  const codes = new Set([...WS.matchAll(/why: '([a-z-]+)'/g)].map((m) => m[1])
    .concat([...STEP_SRC.matchAll(/setWait\(s, t, '([a-z-]+)'/g)].map((m) => m[1]), STEP.HOLD_WHYS, STEP.ACCOUNT_WAITS, [STEP.FOREIGN_WHY])
    .concat(STEP_SRC.includes(NOTREC) ? ['log-not-messages', 'log-unread'] : [], ENGINE_SRC.includes(PUMP_ERR) ? ['error'] : [])
    .concat([...STEP_SRC.matchAll(/String\(a\.why \|\| '([a-z-]+)'\)/g)].map((m) => m[1])));   // r7863: the hold's own default (a hold answer with no why) has its words too
  const unworded = (fn) => [...codes].filter((c) => !fn(c, {}));
  ok(WS.length > 500 && STEP_SRC.includes(NOTREC) && ENGINE_SRC.includes(PUMP_ERR) && codes.size >= 22 && codes.has('held') && unworded(CC.walkWaitText).length === 0, `every why the walk writes on its record has its words on the card (${codes.size}: ${[...codes].join(' ')})`, { unworded: unworded(CC.walkWaitText) });
  // the one writer (r7394 (1)): a HOLD is its own phase — «paused» and why, never «fetching»; its own three ends in the person's words
  const held = words({ ...base, walk: { on: true, phase: 'hold', scope: 'account', convs: { done: 0, all: 2 }, fetched: 0, waitingWhy: 'index-held' } });
  const full = words({ ...base, walk: { on: false, phase: 'ended', limit: { code: 'counters-full', words: 'more than 64 conversations carry a pending count at once' }, convs: { done: 3, all: 9 }, fetched: 7 } });
  const foreign = words({ ...base, walk: { on: false, phase: 'hold', foreign: true, waitingWhy: 'record-unknown', convs: { done: 0, all: 0 }, fetched: 0 } });
  ok(foreign.verb === null && foreign.lines.length === 1 && foreign.lines[0].warn === true && /^This account's earlier-messages record is of a kind this version does not read — it is kept as it is, and nothing is fetched\.$/.test(foreign.lines[0].text), 'a record of another shape, HELD in place (r7509): one warning line, no switch', foreign);
  ok(held.verb === 'stop' && /^Fetching earlier messages is paused — 0 of 2 conversations done, 0 messages fetched — the channels are paused on this hub$/.test(held.lines[0].text), 'a HOLD says «paused» and why — never «fetching earlier messages» while nothing is asked', held.lines[0].text);
  ok(full.lines[0].warn === true && /^Fetching earlier messages ended: too many conversations waited at once — fetching again starts anew$/.test(full.lines[0].text) && /ended: slack: missing_scope/.test(limit.lines[0].text), 'the step\'s own end («counters-full») in the person\'s words; a vendor\'s end keeps the vendor\'s', full.lines[0].text);
  const CCSRC = fs.readFileSync(path.join(REPO, 'src/channel-caps.js'), 'utf-8');
  const cutWhy = "    case 'not-supported': return t('this account no longer offers its earlier messages');\n";
  const CCw = MUTE.load('src/channel-caps.js', anchored(CCSRC, cutWhy, '', 'caps-unworded'), 'caps-unworded');
  ok(!!(CCw && unworded(CCw.walkWaitText).join() === 'not-supported'), 'RED CONTROL: a card without the words of one why (not-supported) is found by the leg above', CCw && unworded(CCw.walkWaitText));
  const CCh = MUTE.load('src/channel-caps.js', anchored(CCSRC, "${w.phase === 'hold' || held ? t('Fetching earlier messages is paused') : t('Fetching earlier messages')}", "${t('Fetching earlier messages')}", 'caps-hold-fetching'), 'caps-hold-fetching');
  const heldRed = CCh && CCh.walkLines({ ...base, walk: { on: true, phase: 'hold', scope: 'account', convs: { done: 0, all: 2 }, fetched: 0, waitingWhy: 'index-held' } }, { stamp: day, size });
  ok(!!(heldRed && /^Fetching earlier messages — /.test(heldRed.lines[0].text)), 'RED CONTROL: a card that reads no phase words a hold «fetching earlier messages» — the leg above would go red', heldRed && heldRed.lines[0].text);
  const F = await mkWorld();
  F.world.stuck = new Set(['deep']);
  await F.eng.walkStart('wk', 'account', { by: 'owner' }); await F.drive({ max: 40 });
  const rowF = (F.eng.digest().adapters || []).find((a) => a.id === 'wk');
  const fw = words(rowF), fon = words({ ...base, walk: { on: true, scope: 'account', convs: { done: 2, all: 4, failed: 1 }, fetched: 10 } });
  ok(!!(rowF.walk && rowF.walk.doneAt && rowF.walk.convs.failed === 1 && fw.lines[0].warn === true && /^Fetching earlier messages finished — some conversations ended early — 2 of 2 conversations done \(1 ended early\)/.test(fw.lines[0].text)), 'r7111 (5): a walk that FINISHED with a conversation ended early (its pages brought nothing older) says so — a warning with the count of those ended early, never «all earlier messages are here»', { walk: rowF.walk, line: fw.lines[0] });
  ok(/^Fetching earlier messages — 2 of 4 conversations done \(1 ended early\), 10 messages fetched$/.test(fon.lines[0].text), 'while it runs the count says the conversations ended early apart', fon.lines[0].text);
  const cutDone = CCSRC.split('\n').find((l) => l.startsWith('  else if (w.doneAt && failedOf(w) > 0) lines.push(')) || null;
  const CCd = cutDone ? MUTE.load('src/channel-caps.js', anchored(CCSRC, cutDone + '\n', '', 'caps-all-here'), 'caps-all-here') : null;
  const fwRed = CCd && CCd.walkLines(rowF, { stamp: day, size });
  ok(!!(fwRed && /^All earlier messages are here/.test(fwRed.lines[0].text)), 'RED CONTROL: a card without the «ended early» line words that finished walk «all earlier messages are here» — the leg above would go red', fwRed && fwRed.lines[0].text);
}

// ── ⑧b U2's ROUND (主开发 r7863): the window's item, the press's toast, the size never a part as the whole; the doors' truths ───────
console.log("⑧b U2's round (r7863): the window's item, the press's toast says the card, «at least», the refusal's door, the step at every pace wait, the ended marks");
{
  const CC = require(path.join(REPO, 'src/channel-caps.js'));
  const CCSRC = fs.readFileSync(path.join(REPO, 'src/channel-caps.js'), 'utf-8');
  const day = (ms) => new Date(ms).toISOString().slice(0, 10), size = (b) => `${Math.round(b / 1048576)} MB`;
  // THE WINDOW's ⋯ ITEM (the tests lens: no leg at all; lens two: drawn where it can never work)
  const on = (scope) => ({ on: true, scope, phase: 'running', convs: { done: 0, all: 2 }, fetched: 0 });
  const menuRows = (M) => ({
    none: M.walkMenuOf({ kind: 'older-pager', bounded: false, walk: null, enabled: true }, 'c1'),
    account: M.walkMenuOf({ kind: 'older-pager', bounded: false, walk: on('account'), enabled: true }, 'c1'),
    own: M.walkMenuOf({ kind: 'older-pager', bounded: false, walk: on({ convs: ['c1'] }), enabled: true }, 'c1'),
    other: M.walkMenuOf({ kind: 'older-pager', bounded: false, walk: on({ convs: ['c2'] }), enabled: true }, 'c1'),
    bounded: M.walkMenuOf({ kind: 'older-pager', bounded: true, walk: null, enabled: true }, 'c1'),
    noKind: M.walkMenuOf({ kind: null, bounded: false, walk: null, enabled: true }, 'c1'),
    foreign: M.walkMenuOf({ kind: 'older-pager', bounded: false, walk: { on: false, foreign: true }, enabled: true }, 'c1'),
    off: M.walkMenuOf({ kind: 'older-pager', bounded: false, walk: null, enabled: false }, 'c1'),
    boundedOwn: M.walkMenuOf({ kind: 'older-pager', bounded: true, walk: on({ convs: ['c1'] }), enabled: true }, 'c1'),   // r7958 (2): on, since bounded — its Stop
    offOwn: M.walkMenuOf({ kind: 'older-pager', bounded: false, walk: on({ convs: ['c1'] }), enabled: false }, 'c1'),
  });
  const want = { none: 'fetch', account: null, own: 'stop', other: 'fetch', bounded: null, noKind: null, foreign: null, off: null, boundedOwn: 'stop', offOwn: 'stop' };
  const mr = menuRows(CC);
  ok(JSON.stringify(mr) === JSON.stringify(want), `the window's item: none yet → Fetch; inside the account's walk → none; its own walk → Stop, in EVERY state (a hub since bounded, an account turned off); another conversation's → Fetch; a bounded hub, no walk, a record of another shape, an account turned off → no Fetch`, mr);
  const CCg = MUTE.load('src/channel-caps.js', anchored(CCSRC, "  const c = walkCoversOf(ws, convId);\n  if (c === 'own') return 'stop';", "  if (!ws || !ws.kind || ws.bounded || ws.enabled === false) return null;\n  const c = walkCoversOf(ws, convId);\n  if (c === 'own') return 'stop';", 'menu-gates-first'), 'menu-gates-first');
  const mg = menuRows(CCg);
  ok(mg.boundedOwn === null && mg.offOwn === null, `RED CONTROL: the cure's first form (the gates before the Stop) leaves a walk that is on with NO Stop on a hub since bounded (${mg.boundedOwn}) or an account turned off (${mg.offOwn}) — the leg above would go red`, mg);
  const CCm = MUTE.load('src/channel-caps.js', anchored(CCSRC, "  if (!ws || !ws.kind || ws.bounded || ws.enabled === false || (ws.walk && ws.walk.foreign)) return null;", "  if (!ws || !ws.kind || ws.bounded) return null;", 'menu-anywhere'), 'menu-anywhere');
  const mrr = menuRows(CCm);
  ok(mrr.foreign === 'fetch' && mrr.off === 'fetch', `RED CONTROL: the round's form offers «Fetch» on a record of another shape (${mrr.foreign}) and on an account turned off (${mrr.off}) — controls that can never work; the leg above would go red`, mrr);
  // THE PRESS's TOAST SAYS WHAT THE CARD SAYS (r7863 (4)); a refusal is said as itself (the tests lens: no leg pressed a refusal)
  const row = { walkKind: 'older-pager', walkBounded: false };
  const held = { ok: true, walk: { on: true, phase: 'hold', scope: 'account', convs: { done: 0, all: 2 }, fetched: 0, waitingWhy: 'vault-locked' } };
  const toasts = (M) => ({
    held: M.walkPressToast(held, { row, stamp: day, size }),
    stopped: M.walkPressToast({ ok: true, walk: { on: false, phase: 'stopped', endedAt: 1, scope: 'account', convs: { done: 1, all: 2 }, fetched: 50 } }, { row, stamp: day, size }),
    refused: M.walkPressToast({ ok: false, code: 'walk-not-saved', error: 'the record could not be saved' }, { row, errorText: (x) => `refused: ${x.code}` }),
  });
  const ts = toasts(CC);
  ok(ts.held.type === 'info' && ts.held.text === CC.walkLines({ ...row, walk: held.walk }, { stamp: day, size }).lines[0].text && /^Fetching earlier messages is paused — /.test(ts.held.text) && /^Fetching earlier messages stopped — /.test(ts.stopped.text) && ts.refused.type === 'error' && ts.refused.text === 'refused: walk-not-saved',
    `the press's toast is the card's own first line («${ts.held.text}»), never «fetching» over a paused card; a stop says stopped; a refusal is said as itself («${ts.refused.text}»)`, ts);
  const CCt = MUTE.load('src/channel-caps.js', anchored(CCSRC, "  const wl = walkLines({ ...row, walk: r.walk }, { t, ...(stamp ? { stamp } : {}), ...(size ? { size } : {}) });", "  return { type: 'info', text: r.walk.on ? t('Fetching earlier messages') : t('Fetching earlier messages stopped') };\n  const wl = walkLines({ ...row, walk: r.walk }, { t, ...(stamp ? { stamp } : {}), ...(size ? { size } : {}) });", 'toast-fetching'), 'toast-fetching');
  const tsr = toasts(CCt);
  ok(tsr.held.text === 'Fetching earlier messages', `RED CONTROL: the round's toast («${tsr.held.text}») over a card that says paused — the leg above would go red`, tsr.held);
  // r7958 (2): THE CARD — a walk that is on, on a hub since bounded: its line and its Stop; r7958: the cause in the card's own word
  const hold = (why, extra = {}) => ({ on: true, phase: 'hold', scope: 'account', convs: { done: 3, all: 12 }, fetched: 420, waitingWhy: why, ...extra });
  const bo = CC.walkLines({ ...row, walkBounded: true, walk: hold('bounds') }, { stamp: day, size });
  const vaultCard = CC.walkLines({ ...row, auth: { state: 'vault-locked' }, walk: hold('vault-locked') }, { stamp: day, size }).lines[0].text;
  const offCard = CC.walkLines({ ...row, enabled: false, walk: hold('disabled') }, { stamp: day, size }).lines[0].text;
  const vaultToast = CC.walkLines({ ...row, walk: hold('vault-locked') }, { stamp: day, size }).lines[0].text;
  const heldCause = CC.walkLines({ ...row, walk: { on: true, phase: 'wait', scope: 'account', convs: { done: 3, all: 12 }, fetched: 420, waitingWhy: 'vendor-limit', waitingFacts: { held: 'disabled' } } }, { stamp: day, size }).lines[0].text;
  ok(bo.verb === 'stop' && /^Fetching earlier messages is paused — .* — keeping is bounded on this hub$/.test(bo.lines[0].text) && /— the vault is locked$/.test(vaultCard) && /— disabled$/.test(offCard) && /For you names what waits on it; Unlock… there$/.test(vaultToast) && /^Fetching earlier messages is paused — .* — the account is turned off$/.test(heldCause),
    `a walk that is on, on a hub since bounded: its line and its Stop («${bo.lines[0].text}»); on the vault's card the cause alone («…${vaultCard.slice(-20)}»), on an account turned off the card's own word («…${offCard.slice(-10)}»); off the card the way stays said; a hold under the vendor's wait says its own cause («…${heldCause.slice(-26)}»)`, { bo, vaultCard, offCard, heldCause });
  const CCb = MUTE.load('src/channel-caps.js', anchored(CCSRC, '  if (x.walkBounded && !(x.walk && x.walk.on)) return', '  if (x.walkBounded) return', 'bounded-no-stop'), 'bounded-no-stop');
  const CCc = MUTE.load('src/channel-caps.js', anchored(CCSRC, '    const ww = onCard || walkWaitText(', '    const ww = walkWaitText(', 'cause-twice'), 'cause-twice');
  const boR = CCb.walkLines({ ...row, walkBounded: true, walk: hold('bounds') }, { stamp: day, size });
  const vaultR = CCc.walkLines({ ...row, auth: { state: 'vault-locked' }, walk: hold('vault-locked') }, { stamp: day, size }).lines[0].text;
  ok(boR.verb === null && /Unlock… there$/.test(vaultR), `RED CONTROL: the round's card draws no Stop for that walk (${boR.verb}) and says the vault's way twice («…${vaultR.slice(-24)}») — the leg above would go red`, { verb: boR.verb, vaultR });
  // THE SIZE IS NEVER A PART STATED AS THE WHOLE (r7863 (3))
  const sz = (M, partial) => M.walkLines({ ...row, walk: { on: false, endedAt: 1, scope: 'account', convs: { done: 1, all: 2 }, fetched: 50 }, walkLogBytes: 3 * 1048576, walkLogPartial: partial }, { stamp: day, size }).lines[1].text;
  const CCz = MUTE.load('src/channel-caps.js', anchored(CCSRC, "x.walkLogPartial ? t('At least {size} of messages kept on this hub for this account', { size: size(Number(x.walkLogBytes)) }) : ", '', 'size-whole'), 'size-whole');
  ok(sz(CC, true) === 'At least 3 MB of messages kept on this hub for this account' && sz(CC, false) === '3 MB of messages kept on this hub for this account' && sz(CCz, true) === '3 MB of messages kept on this hub for this account',
    `a listing cut or a log not read says «${sz(CC, true)}»; a whole read says «${sz(CC, false)}»; RED CONTROL: the round's line states the part as the whole («${sz(CCz, true)}»)`);
  const L = await mkWorld();
  const realStat = fs.promises.stat;
  fs.promises.stat = async function (p, ...a) { if (String(p).endsWith('.ndjson') && String(p).includes(L.dir)) { const e = new Error('EIO: i/o error, stat'); e.code = 'EIO'; throw e; } return realStat.call(this, p, ...a); };
  let lb; try { lb = await L.eng.store.logBytes('wk'); } finally { fs.promises.stat = realStat; }
  ok(lb.partial === true && lb.unread === 2 && lb.files === 2, `a log that could not be stat'ed makes the store's sum a part (partial, ${lb.unread} unread of ${lb.files}) — never skipped silently`, lb);
  // THE REFUSAL OF AN ACCOUNT TURNED OFF CARRIES ITS ACCOUNT: the panel's Enable door, as the other road's (r7863 (4))
  const offLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.store.adapters.update(() => { W.rec().enabled = false; });
    return { r: await W.eng.walkStart('wk', 'account', { by: 'owner' }), setup: W.setup };
  };
  const of = await offLeg();
  ok(of.r.ok === false && of.r.code === 'disabled' && of.r.account === 'wk', `a press on an account turned off is refused by name WITH its account («${of.r.code}», ${of.r.account}): the panel's toast offers «Enable this account», as the other road's`, of.r);
  const ofr = await offLeg([["    if (rec.enabled === false) return { ok: false, code: 'disabled', account: rec.id, error: 'this account is turned off — turn it on to fetch its earlier messages' };", "    if (rec.enabled === false) return { ok: false, code: 'disabled', error: 'this account is turned off — turn it on to fetch its earlier messages' };"]]);
  ok(ofr.setup && ofr.r.code === 'disabled' && ofr.r.account === undefined, 'RED CONTROL: the round\'s refusal names no account — no Enable door; the leg above would go red', ofr.r);
  // THE DOOR ANSWERS ONCE THE PRESS's FIRST LOOK IS APPLIED: a press on an account whose vault is locked answers «paused» (the card's), never «fetching»
  const doorLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    W.world.vaultLocked = true;
    const r = await W.eng.walkStart('wk', 'account', { by: 'owner' });
    const tt = CC.walkPressToast(r, { row, stamp: day, size });
    return { phase: r.walk && r.walk.phase, why: r.walk && r.walk.waitingWhy, toast: tt && tt.text, setup: W.setup };
  };
  const dl = await doorLeg();
  ok(dl.phase === 'hold' && dl.why === 'vault-locked' && /^Fetching earlier messages is paused — .* — the vault is locked/.test(dl.toast || ''), `a press on a locked vault: the door answers after its first look — «${dl.phase}» («${dl.why}»), the toast «${dl.toast}»`, dl);
  const dlr = await doorLeg([["    if (r0 && r0.first) { let h = null; await Promise.race([r0.first, new Promise((z) => { h = setTimeout(z, WALK_DOOR_LOOK_MS); if (h.unref) h.unref(); })]); clearTimeout(h); }\n", '']]);
  ok(dlr.setup && dlr.phase === 'running' && /^Fetching earlier messages — /.test(dlr.toast || ''), `RED CONTROL: a door that answers at the press's own write says «${dlr.toast}» over a card that turns paused — the leg above would go red`, dlr);
  // THE STEP AT EVERY PACE WAIT (lens one): a late failure applied while the request waits before its pace door — it is never sent
  const paceStep = async (edits = null, late = { code: 'transport' }) => {
    const W = await mkWorld({ spec: [['deep', 260]], edits });
    let letGo = null; W.world.paceGate = new Promise((z) => { letGo = z; }); W.world.atGate = false;
    await W.eng.walkStart('wk', 'account', { by: 'owner' });
    { const t0 = Date.now(); while (!W.world.atGate && Date.now() - t0 < FACT_MS) await sleep(5); if (!W.world.atGate) harness('the request at its pace door'); }
    await W.eng.store.adapters.update(() => { const w0 = STEP.readWalk(W.rec().walk); W.rec().walk = STEP.walkNext(w0, { type: 'failed', at: w0.at, n: w0.step.n, convId: 'deep', ...late, late: true }, { now: Date.now(), gapMs: 0 }).state; });
    const o0 = W.world.older.length, p0 = W.world.paced || 0;
    W.world.paceGate = null; letGo();
    { const t0 = Date.now(); while ((W.world.paced || 0) === p0 && Date.now() - t0 < FACT_MS) await sleep(5); }   // the pace door answered
    for (let i = 0; i < 20; i++) await new Promise((z) => setImmediate(z));
    return { asked: W.world.older.length - o0, setup: W.setup };
  };
  const ps = await paceStep();
  ok(ps.asked === 0, `a late failure that moved the step while the request waited before its pace door: the request is never sent (${ps.asked})`, ps);
  const psr = await paceStep([['() => walkWanted(rec, e, convId) && stepStill());', '() => walkWanted(rec, e, convId));']]);
  ok(psr.setup && psr.asked === 1, `RED CONTROL: a pace wait that reads only the walk's on, not its step, sends it (${psr.asked}) — the leg above would go red`, psr);
  // r7958 (1): THE FIFTH ROAD — a late limit of the vendor (it does not move the step) lands while another conversation's request waits
  // before its pace door: a call leaves only if no account wait is ahead AT THE MOMENT IT LEAVES
  const LIMIT = { code: 'rate-limited', detail: { retryAfterSec: 3600 } };
  const pl = await paceStep(null, LIMIT);
  ok(pl.asked === 0, `a late limit of the vendor (its hour) while the request waited before its pace door: the request is never sent (${pl.asked})`, pl);
  const plr = await paceStep([['&& Number(cur.step && cur.step.n) === Number(eff.n) && !WalkStep.accountWaitAhead(cur, now()); };', '&& Number(cur.step && cur.step.n) === Number(eff.n); };']], LIMIT);
  ok(plr.setup && plr.asked === 1, `RED CONTROL: a pace wait that reads the step but not the account's wait sends it inside the vendor's hour (${plr.asked}) — the leg above would go red`, plr);
  // A MARKED COUNTER WHOSE END THE INDEX SHOWS GOES AT THE QUEUE (r7863 (2)): a kill between the end's index write and endWritten
  const endLeg = async (edits = null) => {
    const W = await mkWorld({ edits });
    await W.eng.walkStart('wk', 'account', { by: 'owner' }); await W.settle();
    const at = Number(W.walk().at);
    await W.eng.store.index.update(() => { const en = W.eng.store.index.entry('wk', 'short', { create: false }); if (en) en.olderEnd = { at, code: 'transport', words: 'w' }; });
    await W.eng.store.adapters.update(() => { const w0 = W.rec().walk; w0.convs = { ...(w0.convs || {}), short: { still: 0, unread: 0, fails: 4, end: { code: 'transport', words: 'w' } } }; });
    const marked0 = !!(W.rec().walk.convs && W.rec().walk.convs.short);
    const l = W.looks.shift(); W.tick(l.wait); await l.run();
    return { marked0, kept: !!(W.rec().walk.convs && W.rec().walk.convs.short), setup: W.setup };
  };
  const el = await endLeg();
  ok(el.marked0 && !el.kept, `after a kill, the next queue drops the marked counter whose end the index shows (kept: ${el.kept}) — never a slot held until the walk ends`, el);
  const elr = await endLeg([['failed: q.failed, ended };', 'failed: q.failed };']]);
  ok(elr.setup && elr.marked0 && elr.kept, `RED CONTROL: a queue that names no ended conversation keeps the mark for good (kept: ${elr.kept}) — the leg above would go red`, elr);
}

for (const e of engines) { try { e.stop(); } catch { } }
report();
