#!/usr/bin/env node
// test-channel-push-trim — B-0248 row 8 (主开发 r3322; lane bl-loop-b's page, its ranking's row 8): THE PUSH ROAD's RETENTION TRIM.
// The push road trimmed every changed conversation at EVERY push batch, with no gate (the poll road gates the same trim to once in
// TRIM_EVERY_MS), and each trim READ THE WHOLE LOG synchronously on the hub's loop, even under its bounds. Now the push road is
// gated as the poll road is, and both roads ask the store's trimAsync: the log is read on the thread pool, and the rewrite (past a
// bound, or a place patch to fold) runs off the loop too since row B-5ab4 unit 2a (lane lg-rewind, 主开发 r6567: the log read window by
// window through a FileHandle, rewritten through the shared synced door's streamed form — test-channel-log-rewrites). In-process: a real engine with its webhook path (the push door, as
// test-channels-engine drives it); each push is its own batch through the engine's own debounce timer (its delay shortened in the
// leg, the timer kept). Made-up values only.
//   ① A HUNDRED PUSH BATCHES for one conversation, inside TRIM_EVERY_MS: ONE trim. RED: a push road with no gate (100).
//   ② A PLACED SLOW READ of the conversation's log, the tree's own hold (src/loop-hold.js HOLD_MS) on both the loop's read and the
//      thread pool's: a batch's trim keeps the loop turning, its longest gap under HOLD_MS. RED: a trim that reads the log on the
//      loop holds it at least that long.
//   ③ THE DOOR: under both bounds nothing is rewritten (the log byte for byte, every record kept); past the count bound the oldest
//      go, as trim drops them. RED: a door that never rewrites (nothing dropped past the bound).
//   ④ THE PACE (B-574d, 主开发 r5834 (1)): three conversations due inside one second — ONE synced trim, the other two OWED (their stamp
//      not written), one more each next second. RED: the push road unpaced (three in a row).
//   ⑤ THE SETTING (row B-5ab4 unit 2b, 主开发 r6567; the poll road's pin: its cure, r6814): channels.retention, read at EACH trim — unset (the default «keep»): the trim
//      reads NOTHING of the log and a record 120 days old stays; «bounds»: the release's trim, the record gone. RED: an engine that
//      never reads the setting (the release's bounds always) loses the record under «keep». ② runs under «bounds» (the read it holds).
// Run: node scripts/test-channel-push-trim.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113's order: the first import after node's own
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const CS = require(path.join(REPO, 'src/channel-store.js'));   // ③ the door, on its own store
const WH = require(path.join(REPO, 'src/channels/webhook.js'));
const WR = require(path.join(REPO, 'src/webhook-record.js'));
const LH = require(path.join(REPO, 'src/loop-hold.js'));
const ESRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
const SSRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');   // the door's red control
const M = mutantCopies('push-trim', REPO);
const { ok, report } = checker();
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'push-trim-'));
let n = 0;
const tmp = (tag) => { const d = path.join(ROOT, `${tag}-${n++}`); fs.mkdirSync(d, { recursive: true }); return d; };
const turns = (ms) => new Promise((z) => setTimeout(z, ms));
// A BATCH'S TRIM IS ASKED IN THE TURN ITS STAMPS LAND (its first batch counts its row off the loop before it: `trimmed` and ④'s push wait for that one),
// so the next turn of the loop is the fact — never a few milliseconds (主开发 r18260)
const turn = () => new Promise((z) => setImmediate(z));
// EVERY WAIT IS FOR THE THING ITSELF, bounded: the batch's stamps land first, its trim is asked only after the page was told and, at a conversation's first batch, its row counted from the log off the loop (B-54e3), so a few ms after the stamps were too few on a slow machine (④'s red counted two of three, once)
const until = async (yes) => { for (const end = Date.now() + 10000; !yes() && Date.now() < end;) await turns(2); };
const redOf = (src, from, run) => (src.includes(from) ? run() : (ok(false, `RED CONTROL: its anchor is not in this tree (${from.slice(0, 60)}…)`), null));
const T0 = Date.parse('2026-11-24T10:00:00Z');
// THE BOUNDS ARE THE MECHANISM'S OWN (scripts/wall-clock-census.mjs): the tree's hold (HOLD_MS), placed as the slow read and judged
// against; the engine's own debounce (PUSH_NOTIFY_DEBOUNCE_MS) is the one delay the leg shortens
const HOLD = LH.HOLD_MS;
// the engine's debounce timer, fired at once (the timer kept: each push is still its own batch through flushPushBatch)
function quickDebounce(ms) {
  const T = globalThis.setTimeout;
  globalThis.setTimeout = function (fn, d, ...a) { return T.call(this, fn, d === ms ? 0 : d, ...a); };
  return () => { globalThis.setTimeout = T; };
}
// the loop's turns while `fn` runs: the longest gap between two 5 ms ticks (test-jobs-gc-off-loop's probe)
async function loopGap(fn) {
  let last = Date.now(), max = 0;
  const t = setInterval(() => { const x = Date.now(); max = Math.max(max, x - last); last = x; }, 5);
  try { await fn(); } finally { clearInterval(t); }
  max = Math.max(max, Date.now() - last);
  return max;
}
// THE PLACED SLOW READ of one file (`hold` 0: its reads counted, none held — ⑤ asks only how many there were): the loop's read waits HOLD on the thread (Atomics.wait: asleep, no spin), the pool's read answers
// HOLD later — the tree's own hold on either road; the pool's road is a whole-file read OR (row B-5ab4 unit 2a) a FileHandle opened
// to read the log window by window — its open answers HOLD later
function slowRead(file, hold = HOLD) {
  const R0 = fs.readFileSync, P0 = fs.promises.readFile, O0 = fs.promises.open, I = new Int32Array(new SharedArrayBuffer(4));
  let sync = 0, pool = 0;
  fs.readFileSync = function (q, ...x) { if (path.resolve(String(q)) === file) { sync++; if (hold) Atomics.wait(I, 0, 0, hold); } return R0.call(this, q, ...x); };
  fs.promises.readFile = async function (q, ...x) { if (path.resolve(String(q)) === file) { pool++; if (hold) await turns(hold); } return P0.call(this, q, ...x); };
  fs.promises.open = async function (q, ...x) { if (path.resolve(String(q)) === file && !/^a/.test(String(x[0]))) {   /* an append's own handle (B-574d) is no read of the log */ pool++; if (hold) await turns(hold); } return O0.call(this, q, ...x); };
  return { counts: () => ({ sync, pool }), restore: () => { fs.readFileSync = R0; fs.promises.readFile = P0; fs.promises.open = O0; } };
}

// a real engine with its webhook path «ci» and one caller (test-channels-engine's road); every push its own batch
async function world(EM, tag, { retention } = {}) {   // retention: channels.retention as the owner set it (unset = the default «keep»)
  const dataDir = tmp(tag);
  let clock = T0;
  const e = EM.create({ dataDir, env: {}, broadcast: () => {}, log: quiet, deliver: { deliverToConversation: async () => ({ ok: true, lane: 'message' }), stashFor() {} }, serverSetting: (k) => (k === 'channels.retention' ? retention : undefined), liveSessions: () => [], now: () => clock, httpInbound: true });
  const st = WH.callersStore(path.join(dataDir, 'channels', 'webhook'), { secrets: e.secrets, now: () => clock });
  await st.putPath('ci', { title: 'CI' });
  await e.store.index.update(() => { const en = e.store.index.entry('webhook', 'ci'); en.title = 'CI'; en.kind = 'dm'; en.readAt = clock; });
  const c = (await st.register('ci', { name: 'deploy-bot', auth: 'bearer', delivery: { mode: 'poll' } })).caller;
  const calls = { trim: 0, trimAsync: 0 };
  for (const k of Object.keys(calls)) { const f = e.store[k]; if (typeof f === 'function') e.store[k] = function (...a) { calls[k]++; const p = f.apply(this, a); if (k === 'trimAsync') calls.pending = p; return p; }; }
  let k = 0;
  const lastPush = () => Number(((e.store.index.peek('webhook/ci') || {}).lane || {}).lastPushAt) || 0;
  // one push = one batch: the record stored, the batch flushed (its index half landed at this clock); its trim (if any) is `trimmed`'s to wait for
  const push = async () => {
    clock += 1000; k++;
    const rec = WR.toRecord({ adapterId: 'webhook', slug: 'ci', caller: { id: c.id, name: c.name }, value: { text: `deploy ${k}` }, bodyText: JSON.stringify({ text: `deploy ${k}` }), eventId: `${c.id}:k${k}`, at: clock, mapping: { textPath: 'text' } });
    const r = await e.pushInbound('webhook', { kind: 'record', convId: 'ci', eventId: rec.vendorId, record: rec });
    await until(() => lastPush() === clock);
    await turn();
    return r;
  };
  // the conversation's message log (the store's own path: the one log in its account's folder once a record landed)
  const logFile = () => { const d = path.join(dataDir, 'channels', 'msgs', 'webhook'); const l = fs.readdirSync(d).filter((x) => x.endsWith('.ndjson')); return l.length === 1 ? path.join(d, l[0]) : null; };
  return { e, push, calls, logFile, stop: () => { try { e.stop(); } catch { } } };
}

/** a batch's `n`-th trim was asked and is over: a first batch counts its row off the loop before it trims (B-54e3) */
const trimmed = async (w, n) => { await until(() => w.calls.trim + w.calls.trimAsync >= n); if (w.calls.pending) await w.calls.pending; };

// ═══ ① A HUNDRED PUSH BATCHES ═══
console.log('① a hundred push batches for one conversation inside TRIM_EVERY_MS: one trim');
async function batchesLeg(EM, tag, due) {   // due = the trims this engine owes: the last one may still be on its way
  const w = await world(EM, tag);
  const off = quickDebounce(w.e.PUSH_NOTIFY_DEBOUNCE_MS);
  let r;
  try {
    let stored = 0;
    for (let i = 0; i < 100; i++) { const p = await w.push(); if (p && p.persisted) stored++; }
    await trimmed(w, due); await turn();
    r = { stored, trims: w.calls.trim + w.calls.trimAsync, calls: { ...w.calls }, records: w.e.store.readTail('webhook', 'ci', { limit: 500 }).length };
  } finally { off(); w.stop(); }
  return r;
}
{
  const r = await batchesLeg(ENG, 'batches', 1);
  ok(r.stored === 100 && r.records === 100 && r.trims === 1, `① a hundred push batches for one conversation (${r.stored} stored, ${r.records} in its log): ${r.trims} trim (the gate: once in TRIM_EVERY_MS, as the poll road)`, r);
  const GATE = "        if (b.appended && (!en.trimmedAt || now() - en.trimmedAt >= TRIM_EVERY_MS) && (typeof store.rewriteTake !== 'function' || store.rewriteTake())) { en.trimmedAt = now(); trims.push(convId); }   // r5834 (1): the store's one pace — put off, owed";   // B-574d (r5834): the gate as it stands
  await redOf(ESRC, GATE, async () => {
    const rn = await batchesLeg(M.load('src/server/channels-engine.js', anchored(ESRC, GATE, '        trims.push(convId);', 'a push road with no gate (the release\'s)'), 'no-gate'), 'batches-red', 100);
    ok(rn.trims === 100, `① RED CONTROL: a push road with no gate — ${rn.trims} trims for a hundred batches, a whole read of the log each — the leg above would go red`, rn);
  });
}

// ═══ ② A PLACED SLOW READ ═══
console.log('② a placed slow read of the log (the tree\'s hold): the batch\'s trim keeps the loop turning');
async function slowLeg(EM, tag) {
  const w = await world(EM, tag, { retention: 'bounds' });   // row B-5ab4 unit 2b: the road that READS the log (under «keep» nothing is read)
  const off = quickDebounce(w.e.PUSH_NOTIFY_DEBOUNCE_MS);
  let r;
  try {
    await w.push(); await trimmed(w, 1);   // the log exists (its first batch trimmed it once, at local speed)
    await w.e.store.index.update(() => { const en = w.e.store.index.entry('webhook', 'ci', { create: false }); if (en) en.trimmedAt = 0; });   // its gate open again
    const file = w.logFile();
    const slow = slowRead(file);
    let gap;
    try { gap = await loopGap(async () => { w.calls.pending = null; await w.push(); await trimmed(w, 2); }); } finally { slow.restore(); }
    r = { file: !!file, gap, reads: slow.counts(), trims: w.calls.trim + w.calls.trimAsync };
  } finally { off(); w.stop(); }
  return r;
}
{
  if (typeof ENG.create !== 'function') ok(false, 'the engine has no create');
  const r = await slowLeg(ENG, 'slow');
  ok(r.file && r.reads.pool >= 1 && r.reads.sync === 0 && r.trims === 2 && r.gap < HOLD, `② the log's read placed slow by the tree's hold (${HOLD} ms): the batch's trim read it on the thread pool (pool ${r.reads.pool}, loop ${r.reads.sync}) and the loop kept turning — its longest gap ${r.gap} ms, under the hold`, r);
  const ROAD = "    for (const c of trims) { if (stopped) break; try { await store.trimAsync(rec.id, c, retentionOpts()); } catch (err) { console.warn('[channels] trim failed:', err && err.message); } }   // one read at a time, off the loop; row B-5ab4 unit 2b: the setting read at each trim";
  await redOf(ESRC, ROAD, async () => {
    const rn = await slowLeg(M.load('src/server/channels-engine.js', anchored(ESRC, ROAD, "    for (const c of trims) { try { store.trim(rec.id, c); } catch (err) { console.warn('[channels] trim failed:', err && err.message); } }", 'the trim read on the loop (the release\'s)'), 'read-on-loop'), 'slow-red');
    ok(rn.reads.sync === 1 && rn.gap >= HOLD * 0.8 && rn.gap > r.gap, `② RED CONTROL: a push road whose trim reads the log on the loop — the loop held ${rn.gap} ms by the same placed read (this tree's: ${r.gap} ms) — the leg above would go red`, rn);
  });
}

// ═══ ③ THE DOOR ═══
console.log('③ the door: under the bounds the log is not rewritten; past the count bound the oldest go, as trim drops them');
const DAY = 86400e3;
const rec = (i, at) => ({ id: `a:c:v${i}`, adapterId: 'a', convId: 'c', vendorId: `v${i}`, at, author: { id: 'u', name: 'U', isSelf: false, isBot: false }, text: `m${i}`, mentions: [], attachments: [], replyTo: null, threadKey: null, raw: {} });
async function doorLeg(SM, tag) {
  const dir = tmp(tag);
  const st = SM.createChannelStore({ dir, log: quiet, now: () => T0 });
  let r;
  try {
    await st.appendRecords('a', 'c', Array.from({ length: 10 }, (_, i) => rec(i, T0 - (30 - i) * DAY)));
    const md = path.join(dir, 'msgs', 'a'), fl = fs.readdirSync(md).filter((x) => x.endsWith('.ndjson'));
    const fp = path.join(md, fl[0]);
    const before = fs.readFileSync(fp, 'utf8');
    const under = await st.trimAsync('a', 'c', { maxRecords: 20, floorDays: 0 });
    const same = fs.readFileSync(fp, 'utf8') === before;
    const past = await st.trimAsync('a', 'c', { maxRecords: 4, floorDays: 0 });
    const left = st.readTail('a', 'c', { limit: 50 }).map((x) => x.vendorId).join(',');
    r = { logs: fl.length, under: under && under.removed, same, past: past && past.removed, left };
  } finally { try { st.close(); } catch { } }
  return r;
}
{
  const r = await doorLeg(CS, 'door');
  ok(r.logs === 1 && r.under === 0 && r.same && r.past === 6 && r.left === 'v6,v7,v8,v9', `③ under both bounds nothing is rewritten (the log byte for byte: ${r.same}); past the count bound (4 of 10) the six oldest go (${r.past} removed, left ${r.left}), as trim drops them`, r);
  const HAND = '    if (!pm.size && !ats.some((a) => a < cutoff)) {   // a torn line asks no trim (kept by it)';   // B-f276 s1126: the ask reads recAtKept (a line that does not parse asks no trim); row B-5ab4 unit 2a: the rewrite off the loop (rewriteLog), no longer trim's
  await redOf(SSRC, HAND, async () => {
    const rn = await doorLeg(M.load('src/channel-store.js', anchored(SSRC, HAND, '    if (true) {   // (the red: never rewritten)', 'a door that never rewrites'), 'no-handoff'), 'door-red');
    ok(rn.past === 0 && rn.left.split(',').length === 10, `③ RED CONTROL: a door that never rewrites — past the count bound nothing dropped (${rn.left.split(',').length} left) — the leg above would go red`, rn);
  });
}

// ═══ ④ THE PACE (B-574d, 主开发 r5834 (1)) ═══
console.log('④ the pace: three conversations due inside one second — ONE trim, the other two OWED (no stamp written); one more each next second');
async function paceLeg(EM, tag) {
  const dataDir = tmp(tag);
  let clock = T0;
  const e = EM.create({ dataDir, env: {}, broadcast: () => {}, log: quiet, deliver: { deliverToConversation: async () => ({ ok: true, lane: 'message' }), stashFor() {} }, serverSetting: () => undefined, liveSessions: () => [], now: () => clock, httpInbound: true });
  const st = WH.callersStore(path.join(dataDir, 'channels', 'webhook'), { secrets: e.secrets, now: () => clock });
  const convs = ['p1', 'p2', 'p3'], callers = {};
  for (const id of convs) {
    await st.putPath(id, { title: id });
    await e.store.index.update(() => { const en = e.store.index.entry('webhook', id); en.title = id; en.kind = 'dm'; en.readAt = clock; });
    callers[id] = (await st.register(id, { name: `bot-${id}`, auth: 'bearer', delivery: { mode: 'poll' } })).caller;
  }
  const trimmed = [];
  const f = e.store.trimAsync; e.store.trimAsync = function (a, c, ...x) { trimmed.push(c); return f.call(this, a, c, ...x); };
  const stamp = (id) => Number((e.store.index.peek(`webhook/${id}`) || {}).trimmedAt) || 0;
  const lastPush = (id) => Number(((e.store.index.peek(`webhook/${id}`) || {}).lane || {}).lastPushAt) || 0;
  let k = 0;
  const push = async (id) => {
    k++;
    const c = callers[id], asked = trimmed.length;
    const rec = WR.toRecord({ adapterId: 'webhook', slug: id, caller: { id: c.id, name: c.name }, value: { text: `deploy ${k}` }, bodyText: JSON.stringify({ text: `deploy ${k}` }), eventId: `${c.id}:k${k}`, at: clock, mapping: { textPath: 'text' } });
    const r = await e.pushInbound('webhook', { kind: 'record', convId: id, eventId: rec.vendorId, record: rec });
    await until(() => lastPush(id) === clock && (stamp(id) !== clock || trimmed.slice(asked).includes(id)));   // the batch landed, and where it wrote the stamp, that trim was asked
    await turn();
    return r;
  };
  const off = quickDebounce(e.PUSH_NOTIFY_DEBOUNCE_MS);
  const snap = () => ({ trimmed: trimmed.slice(), stamps: Object.fromEntries(convs.map((id) => [id, stamp(id)])) });
  let r;
  try {
    clock += 1000; const t1 = clock;
    for (const id of convs) await push(id);   // a burst: three conversations due (never trimmed), one instant
    const first = snap();
    clock += 1000; const t2 = clock; await push('p2'); await push('p3');   // the next second: one of the owed two
    const second = snap();
    clock += 1000; const t3 = clock; await push('p3');
    const third = snap();
    r = { t1, t2, t3, first, second, third };
  } finally { off(); try { e.stop(); } catch { } }
  return r;
}
{
  const r = await paceLeg(ENG, 'pace');
  ok(r.first.trimmed.length === 1 && r.first.trimmed[0] === 'p1' && r.first.stamps.p1 === r.t1 && r.first.stamps.p2 === 0 && r.first.stamps.p3 === 0, `④ three conversations due inside one second: ONE trim (${r.first.trimmed.join(', ')}), the other two OWED — their stamp not written`, r.first);
  ok(r.second.trimmed.length === 2 && r.second.stamps.p2 === r.t2 && r.second.stamps.p3 === 0 && r.third.trimmed.length === 3 && r.third.stamps.p3 === r.t3, '④ …the next second one more takes the pace (p2), the last waits again, and the second after it takes its turn (p3): never two in a row', { second: r.second, third: r.third });
  const GATE2 = "        if (b.appended && (!en.trimmedAt || now() - en.trimmedAt >= TRIM_EVERY_MS) && (typeof store.rewriteTake !== 'function' || store.rewriteTake())) { en.trimmedAt = now(); trims.push(convId); }";
  await redOf(ESRC, GATE2, async () => {
    const rn = await paceLeg(M.load('src/server/channels-engine.js', anchored(ESRC, GATE2, '        if (b.appended && (!en.trimmedAt || now() - en.trimmedAt >= TRIM_EVERY_MS)) { en.trimmedAt = now(); trims.push(convId); }', 'the push road\'s gate unpaced (the release\'s)'), 'pace-red'), 'pace-red');
    ok(rn.first.trimmed.length === 3, `④ RED CONTROL: the push road unpaced — ${rn.first.trimmed.length} synced trims in one second, a catch-up's burst: the leg above would go red`, rn.first);
  });
  // the poll road takes the SAME pace (its gate's own text: one road a pass, the same token)
  ok(ESRC.includes("      if (appended && (!en.trimmedAt || now() - en.trimmedAt >= TRIM_EVERY_MS) && (typeof store.rewriteTake !== 'function' || store.rewriteTake())) { en.trimmedAt = now(); trimNow = true; }"), '④ the poll road\'s gate takes the store\'s same pace before it stamps (a trim put off stays owed on both roads)');
}

// ═══ ⑤ THE SETTING (row B-5ab4 unit 2b) ═══
console.log('⑤ channels.retention, read at each trim: unset («keep», the default) reads nothing and keeps a record past the bounds; «bounds» trims it');
const oldRec = (i) => ({ id: `webhook:ci:old${i}`, adapterId: 'webhook', convId: 'ci', vendorId: `old${i}`, at: T0 - 120 * DAY + i * 1000, author: { id: 'u', name: 'U', isSelf: false, isBot: false }, text: `old ${i}`, mentions: [], attachments: [], replyTo: null, threadKey: null, raw: {} });
async function settingLeg(EM, tag, retention) {
  const w = await world(EM, tag, { retention });
  const off = quickDebounce(w.e.PUSH_NOTIFY_DEBOUNCE_MS);
  let r;
  try {
    await w.push(); await trimmed(w, 1);   // the first batch since the start counts its row from the log, then trims it (B-54e3): not in the scene
    await w.e.store.appendRecords('webhook', 'ci', Array.from({ length: 6 }, (_, i) => oldRec(i)));   // 120 days old: past the 90 days and the 7-day floor
    await w.e.store.index.update(() => { w.e.store.index.entry('webhook', 'ci', { create: false }).trimmedAt = 0; }); w.calls.trimAsync = 0;   // its gate open again
    const file = w.logFile();
    const slow = slowRead(file, 0);   // every read of the log counted, the loop's and the pool's, none held
    try { w.calls.pending = null; await w.push(); await trimmed(w, 1); } finally { slow.restore(); }
    const left = w.e.store.readTail('webhook', 'ci', { limit: 50 });
    r = { file: !!file, trims: w.calls.trimAsync, reads: slow.counts(), old: left.filter((x) => String(x.vendorId).startsWith('old')).length, total: left.length };
  } finally { off(); w.stop(); }
  return r;
}
{
  const keep = await settingLeg(ENG, 'keep', undefined), bounds = await settingLeg(ENG, 'bounds', 'bounds');
  ok(keep.file && keep.trims === 1 && keep.old === 6 && keep.total === 8 && keep.reads.pool === 0 && keep.reads.sync === 0,
    `⑤ channels.retention unset (the default «keep»): the batch's trim ran (${keep.trims}), read NOTHING of the log (pool ${keep.reads.pool}, loop ${keep.reads.sync}) and the six records 120 days old stay (${keep.old} of ${keep.total})`, keep);
  ok(bounds.file && bounds.trims === 1 && bounds.old === 0 && bounds.total === 2 && bounds.reads.pool >= 1 && bounds.reads.sync === 0,
    `⑤ channels.retention «bounds»: the release's trim — the log read off the loop (pool ${bounds.reads.pool}) and the six records past 90 days gone (${bounds.old} left of ${bounds.total})`, bounds);
  const RO = "  const retentionOpts = () => { let v; try { v = serverSetting('channels.retention'); } catch { v = undefined; } return v === 'bounds' ? {} : { keep: true }; };";
  await redOf(ESRC, RO, async () => {
    const rn = await settingLeg(M.load('src/server/channels-engine.js', anchored(ESRC, RO, '  const retentionOpts = () => ({});   // RED: the setting never read — the bounds always', 'the setting never read (the release\'s bounds always)'), 'no-setting'), 'keep-red', undefined);
    ok(rn.old === 0, `⑤ RED CONTROL: an engine that never reads the setting trims by the bounds under «keep» — the six old records gone (${rn.old} left): the leg above would go red`, rn);
  });
  // 主开发 r6814 (the round's should): THE POLL ROAD (the main ingest of a polled account) asks the same reader — a pin of its one trim
  // line in the engine (this suite drives the push batch only); its red: the line with the setting dropped is not found
  const POLL = /if \(trimNow\) \{ try \{ await store\.trimAsync\(rec\.id, convId, retentionOpts\(\)\); \}/;
  const pollLines = ESRC.split('\n').filter((l) => /\bstore\.trimAsync\(rec\.id, convId\b/.test(l));
  ok(pollLines.length === 1 && POLL.test(pollLines[0]), '⑤ the poll road\'s one trim asks channels.retention too (retentionOpts) — the same reader as the push batch', pollLines);
  const dropped = pollLines.map((l) => l.replace('retentionOpts()', '')).join('\n');
  ok(pollLines.length === 1 && !POLL.test(dropped), '⑤ RED CONTROL: the poll road\'s trim with the setting dropped (the store\'s own default, the bounds) fails the pin above');
}

fs.rmSync(ROOT, { recursive: true, force: true });
report();
