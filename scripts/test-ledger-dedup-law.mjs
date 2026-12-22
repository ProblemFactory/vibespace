#!/usr/bin/env node
// lane ledger-dedup-law (B-7f9e, a fleet instance measured 2026-10-26) — THE LEDGER LAWS, each leg beside the RED it
// answers (every assertion below fails on the base 6428c67e):
//   ① F1 the ledger law — a re-emission costs zero bytes: the same 1000-event batch twice ⇒ the shard unchanged; a big
//     shard's rid index loads in steps while its batch waits (nothing appended blind)
//   ② F2 the harvest law — a cursor nobody approved never re-reads a window: the device commit refused (the base appended
//     the whole window again on every run) ⇒ the hub keeps the cursor and the second run brings 0 events; an old daemon
//     re-reads, the ledger keeps none of it twice, `since-unsupported` said once
//   ③ F3 the ask flood — 20 refusals of a background subject ⇒ ONE standing item (20 cards on the base); the For-you cap
//     evicts the expired first and never an open item
//   ④ F4 the growth alarm — a 3 GiB sparse shard ⇒ its machine's ingest PAUSED + the named notice (the base appends)
//   ⑤ F5 the memory notice names the stranger — pid, command-line head, «an exec from outside the container»
//   ⑥ the latent twin — a 300 MiB sparse tail ⇒ the reader's peak allocation ≤ the step; a sync reader never takes a big
//     warm over
//   ⑦ M the one-shot migration — a 3× fixture ⇒ ⅓ the size, the same totals before and after; a restart mid-way resumes
//   ⑧ (r11) the usage fold worker requires only what it folds — never the hold road (src/usage-hold-road.js) nor the dedup
//   ⑨ B-6ed4 (r18): a set's mark whose unlink FAILS stays known (this process's — never «twice») and is removed again; the
//     next start finds no leftover; CONTROL the release's _unmark (memory first, the failure dropped) ⇒ RED
//   ⑩ (r611) ONE OWNER, ONE CLOSE — the count: around dedupSteps on its three roads (rename, nothing repeated, split with a
//     small id bound and an archive copy) every descriptor opened is closed EXACTLY once and no number is closed that is not
//     open; CONTROL the release's close planted back ⇒ RED on the rename and the split roads
//   ⑪ (r611) THE THEFT, placed by a stall (never by load): a helper thread opens a file while the rename runs and receives the
//     number the tmp writer's close freed; afterwards its descriptor is still ITS file; CONTROL the release's close ⇒ closed
//     under the helper (r797: the helper closes only its own number; every wait on it has a bound and an error road)
//   ⑫ (r797) A FAILED CLOSE, placed once on each road: the rename road (the run throws it named; the shard whole, the tmp gone,
//     every descriptor closed once, the archive untouched — the writer is closed BEFORE the append; CONTROL the release's order ⇒
//     the archive already holds the copies), the line reader's handle (alone: thrown named; after a read error: its closeError),
//     an archive append whose destination cannot open (the source closed, nothing leaks)
//   ⑬ (r7308) THE SHORT-READ LAW: a shard read short is «not read» — the unfinished row's read for the rename, the pass, the line
//      reader and the archive's append each throw it by name; the shard byte for byte, the tmps gone, the archive as it was. REDS:
//      the release's four lines (zeros renamed in; a short count stepped over as a hole; the start answered as the end; copies lost)
//   ⑮ B-574d (主开发 r15199 (3)): A MACHINE's ROWS APPENDED OFF THE LOOP, IN THEIR SHARD's LANE — answered once written and synced; two batches at
//     once, a kill in the middle, a dedup, a repair's rewrite, a disk that does not answer, a reader meanwhile: every request once, never
//     acked before it is on disk; each beside a copy with its line cut
// Sparse files only (fs.truncateSync — no disk, no load).
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); if (d !== undefined) console.error('    ' + JSON.stringify(d).slice(0, 600)); } };
const legMs = [];
const leg = async (name, fn) => { const t0 = performance.now(); try { await fn(); } catch (e) { fail++; console.error(`  ✗ ${name} — threw: ${String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')}`); } legMs.push(`${name} ${Math.round(performance.now() - t0)} ms`); };
const tick = () => new Promise((r) => setImmediate(r));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ldl-'));
const MiB = 1024 * 1024, GiB = 1024 * MiB;
// r8: an ingest that goes to a hold answers once its hold's ASYNC road did (a promise) — quiet() awaits it and settles every
// UsageHistory's road (holdsSettled; absent on a tree whose hold is synchronous — then nothing)
const quiet = async (fn) => { const w = console.warn, l = console.log, said = []; console.warn = (...a) => said.push(a.join(' ')); console.log = (...a) => said.push(a.join(' ')); try { const v = await fn(); await settle(); return [v, said]; } finally { console.warn = w; console.log = l; } };
const quietAsync = async (fn) => { const w = console.warn, l = console.log, said = []; console.warn = (...a) => said.push(a.join(' ')); console.log = (...a) => said.push(a.join(' ')); try { return [await fn(), said]; } finally { console.warn = w; console.log = l; } };

const { UsageHistory: UsageHistory0 } = require(REPO + '/src/usage-history.js');
const ALL_UH = []; // r8: every UsageHistory a leg builds — settle() waits for its hold road
class UsageHistory extends UsageHistory0 { constructor(...a) { super(...a); ALL_UH.push(this); } }
const settle = async () => { for (const u of ALL_UH) if (typeof u.holdsSettled === 'function') await u.holdsSettled(); };
// THE FIXTURE'S TIME, FROM THE CLOCK AT THE RUN (主开发 r9570, lane bl-ci): the harvest window's rows must stand inside the ledger's
// hot window (src/cache-bounds.js LEDGER_WINDOW_DAYS) whatever the date — the constant 2026-10-22 23:00 UTC left it on 2026-12-06
// 23:00 UTC and leg ⑥ read 0 rows. T0 = the run's now less five days, the fixture's own millisecond part (.195) kept, placed so the
// fixture's whole span (FIXTURE_SPAN_MS: every row is T0 + i s, i < 259200) stays in ONE UTC month — the ledger's shard is the UTC
// month of a row's time (src/usage-history.js _shardFor), so the shard's name and the held month's words follow T0
const NOW = Date.now(), FIXTURE_DAY_MS = 86400e3, FIXTURE_SPAN_MS = 3 * FIXTURE_DAY_MS;
const T0 = (() => { let t = NOW - 5 * FIXTURE_DAY_MS; const d = new Date(t), next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); if (t + FIXTURE_SPAN_MS >= next) t = next - FIXTURE_SPAN_MS - 3600e3; return Math.floor(t / 1000) * 1000 + 195; })(); // the window every harvest re-sent
const MONTH = new Date(T0).toISOString().slice(0, 7);
const SHARD = `events-${MONTH}.ndjson`;
const dirOf = (name) => { const d = path.join(tmp, name); fs.mkdirSync(path.join(d, 'usage-history'), { recursive: true }); return d; };
const shardOf = (dataDir) => path.join(dataDir, 'usage-history', SHARD);
const size = (f) => { try { return fs.statSync(f).size; } catch { return -1; } };
// a remote event as the device walker emits it
const remote = (i) => JSON.stringify({ rid: 'req_' + String(i).padStart(8, '0'), ts: T0 + i * 1000, sid: 'sid-' + (i % 7), model: 'claude-opus-5-5', cwd: '/srv/work/app', origin: 'main', i: 10 + (i % 5), cw5: 1, cw1: 0, cr: 5000, o: 300, tier: null });
const batchOf = (from, n) => Array.from({ length: n }, (_, k) => remote(from + k)).join('\n') + '\n';
// a ledger row the way the hub wrote it (rid, ts, model, be, mode, i/o/cr/cw5/cw1, atype, aname, cwd — the real rows' shape)
const row = (i, host = 'host-m') => JSON.stringify(host
  ? { rid: `h:${host}:req_${String(i).padStart(8, '0')}`, ts: T0 + i * 1000, sid: 'sid-' + (i % 7), be: 'claude', model: 'claude-opus-5-5', acct: host, atype: 'host', aname: 'M', mode: null, host, cwd: '/srv/work/app', origin: 'main', i: 10 + (i % 5), cw5: 1, cw1: 0, cr: 5000, o: 300, tier: null }
  : { rid: `req_local_${String(i).padStart(8, '0')}`, ts: T0 + i * 1000, sid: 'sid-local', be: 'claude', model: 'claude-fable-5-1', acct: null, atype: 'unknown', aname: null, mode: 'chat', cwd: '/srv/work/hub', origin: 'main', i: 7, cw5: 0, cw1: 2, cr: 900, o: 120, tier: null });
const newUh = (dataDir) => new UsageHistory({ dataDir, homeDir: path.join(dataDir, 'home') });

// THE FIXTURE'S DISTANCE TO EVERY PRODUCT WINDOW IT STANDS IN (主开发 r9570): printed each run; under seven days it is a red BY
// NAME — the fixture is about to leave the window, read a week ahead in plain words. The one window: the ledger's hot window (the
// harvest rows of legs ①–⑦ and the scan's records are T0 + i s). In none: FDC_T0's rows (⑩–⑬ hand a file to dedupSteps, whose
// clock only stamps its result's «at», src/usage-ledger-dedup.js) and the held marks' names (⑨: a name, never read against a clock)
{
  const CBW = require(REPO + '/src/cache-bounds.js');
  const WINDOWS = [{ name: "the ledger's hot window (src/cache-bounds.js LEDGER_WINDOW_DAYS)", ms: CBW.LEDGER_WINDOW_DAYS * CBW.DAY_MS }];
  const lastMonth = new Date(T0 + FIXTURE_SPAN_MS).toISOString().slice(0, 7);
  console.log(`THE FIXTURE'S CLOCK: T0 ${new Date(T0).toISOString()} (the run's now ${new Date(NOW).toISOString()} less ${((NOW - T0) / FIXTURE_DAY_MS).toFixed(2)} days), its span to ${new Date(T0 + FIXTURE_SPAN_MS).toISOString()} in one UTC month (${MONTH})`);
  ok(lastMonth === MONTH && T0 + FIXTURE_SPAN_MS < NOW, `the fixture's span lies in ONE UTC month (${MONTH} … ${lastMonth}) and wholly in the past — one shard, the held month's words true`);
  const daysInside = (t0, w) => (t0 - (NOW - w.ms)) / FIXTURE_DAY_MS;   // the oldest row is T0 itself
  // THE GUARD'S OWN NUMBERS, named (主开发 r9595): DAYS inside a window, never a clock's bound — the days a fixture must keep inside
  // each window, the red control's distance from the window's edge, and the control's rounding room
  const GUARD = Object.freeze({ keepDays: 7, controlEdgeDays: 5, toleranceDays: 0.01 });
  for (const w of WINDOWS) {
    const left = daysInside(T0, w);
    console.log(`  · the fixture stands ${left.toFixed(2)} days inside ${w.name}`);
    ok(left >= GUARD.keepDays, `the fixture stands ${left.toFixed(2)} days inside ${w.name} — seven or more (主开发 r9570: under seven it is about to leave the window; move the fixture's time, never a date)`, { T0, NOW, windowMs: w.ms });
    // RED CONTROLS of the guard itself: the release's constant date, and a fixture five days from the window's edge — each reads under seven
    const was = daysInside(Date.UTC(2026, 9, 22, 23, 0, 0, 195), w), edge = daysInside(NOW - w.ms + GUARD.controlEdgeDays * FIXTURE_DAY_MS, w);
    ok(was < GUARD.keepDays && edge < GUARD.keepDays && edge > GUARD.controlEdgeDays - GUARD.toleranceDays, `CONTROL — the guard goes red on the release's constant (2026-10-22 23:00 UTC stands ${was.toFixed(2)} days inside ${w.name}) and on a fixture five days from its edge (${edge.toFixed(2)})`, { was, edge });
  }
}

console.log('① F1 THE LEDGER LAW — a re-emission costs zero bytes');
await leg('①', async () => {
  const d = dirOf('f1'), uh = newUh(d), text = batchOf(0, 1000);
  const r1 = await uh.ingestRemoteEvents('host-m', 'M', text), s1 = size(shardOf(d));
  const r2 = await uh.ingestRemoteEvents('host-m', 'M', text), s2 = size(shardOf(d));
  ok(s1 > 0 && s2 === s1 && r1.appended === 1000 && r1.duplicates === 0 && r2.appended === 0 && r2.duplicates === 1000,
    `① the same 1000-event batch ingested twice ⇒ the shard ${s1} → ${s2} B (2nd: appended ${r2.appended}, duplicates ${r2.duplicates}; the base doubled it)`, { r1, r2, s1, s2 });
  ok(r1.added === 1000 && r2.added === 0, '① `added` (the callers\' old field) is what was appended');
  const uh2 = newUh(d); // a FRESH process: the index is read from the shard, not memory
  const r3 = await uh2.ingestRemoteEvents('host-m', 'M', batchOf(990, 20) + remote(1005) + '\n');
  ok(r3.appended === 10 && r3.duplicates === 11 && size(shardOf(d)) > s2, `① a fresh ledger reads its rid index from the shard: 20 events of which 10 known + 1 repeated inside the batch ⇒ appended ${r3.appended}, duplicates ${r3.duplicates}`, r3);
  // a big shard (> 8 MiB unread): its index loads a step per turn; the batch meanwhile is DEFERRED — never appended blind
  const db = dirOf('f1-big'), lines = [];
  for (let i = 0, b = 0; b < 2 * MiB; i++) { lines.push(row(i)); b += lines[i].length + 1; }
  fs.writeFileSync(shardOf(db), lines.join('\n') + '\n');
  const ub = newUh(db), sb = size(shardOf(db));
  ub.ingestIndexInlineBytes = MiB; // the product's 8 MiB, scaled with the fixture
  const known = Array.from({ length: 10 }, (_, k) => remote(k)).join('\n'), fresh = Array.from({ length: 5 }, (_, k) => remote(lines.length + 100 + k)).join('\n');
  const rb1 = await ub.ingestRemoteEvents('host-m', 'M', known + '\n' + fresh + '\n');
  ok(rb1.deferred === 'ledger-index-loading' && rb1.appended === 0 && size(shardOf(db)) === sb, `① a ${(sb / MiB).toFixed(1)} MiB shard past the inline bound: the first batch waits while its rid index loads in steps (deferred, nothing appended)`, rb1);
  await ub.ingestIndexSettled?.();
  const rb2 = await ub.ingestRemoteEvents('host-m', 'M', known + '\n' + fresh + '\n');
  ok(rb2.appended === 5 && rb2.duplicates === 10, `① …then the same batch: the 10 rows the shard holds are duplicates, the 5 new appended (${rb2.appended}/${rb2.duplicates})`, rb2);
});

console.log('② F2 THE HARVEST LAW — a cursor that cannot be committed never re-reads a window');
const { runUsageWalk } = require(REPO + '/src/usage-walker.js');
const { HostManager } = require(REPO + '/src/hosts.js');
/** A device home with claude transcripts: n assistant records, each one API request. */
function deviceHome(name, n) {
  const home = path.join(tmp, name); const proj = path.join(home, '.claude', 'projects', '-srv-work-app');
  fs.mkdirSync(proj, { recursive: true });
  let k = 0;
  const rec = () => JSON.stringify({ type: 'assistant', requestId: 'req_' + name + '_' + (++k), timestamp: new Date(T0 + k * 1000).toISOString(), cwd: '/srv/work/app', sessionId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', message: { id: 'msg_' + name + '_' + k, model: 'claude-opus-5-5', usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 5, cache_creation: { ephemeral_5m_input_tokens: 7 } } } }) + '\n';
  const file = path.join(proj, 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.jsonl');
  fs.writeFileSync(file, Array.from({ length: n }, rec).join(''));
  return { home, add: (m) => fs.appendFileSync(file, Array.from({ length: m }, rec).join('')) };
}
/** The device link: its usage scan runs the REAL walker over the device home; every write is REFUSED the way the hub-act
 *  gate refuses an unanswered ask (the base committed the cursor with fsWrite + fsRename). */
function fakeDevice({ home, hubCap = true }) {
  const deviceCursor = path.join(home, '.vibespace', 'usage-cursor.json');
  const calls = { fsWrite: 0, fsRename: 0, scans: [] };
  const refuse = () => Object.assign(new Error('nobody answered within 60 s — VibeSpace did not change files on "M", nothing was done'), { code: 'ask_expired' });
  const dm = {
    async usageScan({ hubCursor = null } = {}) {
      const useHub = !!(hubCursor && hubCap);
      const r = runUsageWalk({ home, cursorFile: deviceCursor, ...(useHub ? { cursors: JSON.parse(JSON.stringify(hubCursor)) } : {}) });
      calls.scans.push({ useHub, events: r.events.length });
      return { ndjson: r.events.length ? r.events.join('\n') + '\n' : '', cursors: r.cursors, cursorFile: deviceCursor, since: useHub ? 'hub' : hubCursor ? 'unsupported' : 'device' };
    },
    async fsWrite() { calls.fsWrite++; throw refuse(); },
    async fsRename() { calls.fsRename++; throw refuse(); },
  };
  return { dm, calls, deviceCursor };
}
function hubWith(name, dev) {
  const d = dirOf(name);
  const hosts = new HostManager({ dataDir: d });
  hosts.setDialToken('m1', 'x'.repeat(64));
  const hid = hosts.findByDeviceId('m1').id;
  hosts.deviceBounded = async () => dev.dm;
  const uh = newUh(d);
  const harvest = async () => {
    const [r, said] = await quietAsync(() => hosts.harvestUsage(hid, { force: true, scannerPath: path.join(REPO, 'data/bin/vibespace-usage-scan'), ledger: uh }));
    return { res: typeof r === 'string' ? await uh.ingestRemoteEvents(hid, 'M', r) : r, said }; // the base answers the text; its callers ingested it
  };
  return { d, hosts, hid, uh, harvest };
}
await leg('②', async () => {
  const H = deviceHome('dev-a', 40), dev = fakeDevice({ home: H.home }), w = hubWith('f2', dev);
  const h1 = await w.harvest(), s1 = size(shardOf(w.d));
  const h2 = await w.harvest(), s2 = size(shardOf(w.d));
  ok(dev.calls.scans[0].events === 40 && h1.res.appended === 40, `② run 1: the device walks from its own cursor (none yet) — 40 events, all appended`, { scans: dev.calls.scans, res: h1.res });
  ok(dev.calls.scans[1].events === 0 && dev.calls.scans[1].useHub === true && s2 === s1, `② run 2 with the device commit REFUSED: the hub's cursor was walked from — ${dev.calls.scans[1].events} events, the shard ${s1} → ${s2} B (the base re-read the whole window and appended it again)`, { scans: dev.calls.scans, s1, s2 });
  ok(dev.calls.fsWrite === 0 && dev.calls.fsRename === 0 && !fs.existsSync(dev.deviceCursor), `② no device-side cursor write at all — nothing went to the hub-act gate (fsWrite ${dev.calls.fsWrite}, fsRename ${dev.calls.fsRename})`);
  const hc = w.uh.hostCursorOf?.(w.hid); await w.uh.whenHostCursorWritten(w.hid);   // B-0248 unit 4: the cursor file is the store writer's — on disk once its write lands
  ok(gateOf(hc) && hc.v === 1 && gateOf(hc.cursors) && Object.keys(hc.cursors).length === 1 && verdictOf(fs.existsSync(path.join(w.d, 'usage-history', '_host-cursors', w.hid + '.json'))), '② the hub keeps the cursor beside the ledger (_host-cursors/<host>.json — the walker\'s own cursor map + the newest ts / rid)', hc && { since: hc.since, lastTs: hc.lastTs });
  H.add(3);
  const h3 = await w.harvest();
  ok(dev.calls.scans[2].events === 3 && h3.res.appended === 3, `② new transcript records: the next run brings exactly them (${dev.calls.scans[2].events})`, h3.res);
  // an OLDER daemon (no usage-scan-hub-cursor): it walks from its own (never-committed) cursor, the ledger drops the repeats
  const H2 = deviceHome('dev-b', 25), old = fakeDevice({ home: H2.home, hubCap: false }), w2 = hubWith('f2-old', old);
  await w2.harvest(); const so = size(shardOf(w2.d));
  const o2 = await w2.harvest(), o3 = await w2.harvest();
  const saidUnsupported = [...o2.said, ...o3.said].filter((l) => /since-unsupported/.test(l)).length;
  ok(old.calls.scans[1].events === 25 && o2.res.appended === 0 && o2.res.duplicates === 25 && size(shardOf(w2.d)) === so, `② an old daemon re-reads its window (${old.calls.scans[1].events} events) — the ledger keeps none of it twice (appended ${o2.res.appended}, duplicates ${o2.res.duplicates})`, o2.res);
  ok(saidUnsupported === 1 && o2.res.since === 'unsupported', `② …and the hub says since-unsupported ONCE for that machine (${saidUnsupported} lines over two runs)`);
});

console.log('③ F3 THE ASK FLOOD — a refused background subject is ONE standing item');
const ASK = require(REPO + '/src/server/hub-act-ask.js');
const P = require(REPO + '/src/hub-act-policy.js');
const { UserTodoManager } = require(REPO + '/src/user-todos.js');
function asker(name, { userTodos = null } = {}) {
  const d = dirOf(name);
  const hosts = new HostManager({ dataDir: d });
  hosts.setDialToken('mac1', 'x'.repeat(64));
  const hid = hosts.findByDeviceId('mac1').id;
  const clock = { t: 1_800_000_000_000 };
  const todos = userTodos || new UserTodoManager({ dataDir: d, expirySweepMs: 0, now: () => clock.t });
  const timers = [];
  const a = ASK.create({ hosts, userTodos: todos, log: () => { }, now: () => clock.t, instanceKind: 'cluster', settingOf: () => undefined, timers: { set: (fn, ms) => { const h = { fn, ms, live: true }; timers.push(h); return h; }, clear: (h) => { if (h) h.live = false; } } });
  const fire = () => { for (const h of timers.splice(0)) if (h.live) { h.live = false; h.fn(); } };
  const hubItems = () => todos._state.items.filter((i) => i.action && (i.action.type === 'hub-act-ask' || i.action.type === 'hub-act-standing')); // r8: a standing item has its own type
  return { d, hosts, hid, clock, todos, asker: a, fire, hubItems };
}
const HARVEST_WRITE = { op: 'fs-op', action: 'write', path: '/home/u/.vibespace/usage-cursor.json.tmp', size: 1785031, by: 'system:usage-harvest' };
await leg('③', async () => {
  const w = asker('f3');
  const codes = [];
  for (let i = 0; i < 20; i++) {
    const p = w.asker.check(w.hid, HARVEST_WRITE);
    await tick(); w.clock.t += 61000; w.fire();
    const g = await p; codes.push(g && g.code);
    w.clock.t += P.QUIET_MS; // past the quiet window every time: the base files a new card
  }
  const items = w.hubItems();
  ok(items.length === 1 && items[0].status === 'open' && items[0].action.standing === true && items[0].action.count === 20, `③ 20 refusals of the usage harvest ⇒ ${items.length} item(s) (the base: 20 cards) — ONE standing item, open, its count in place (${items[0] && items[0].action.count})`, items.map((i) => ({ s: i.status, a: i.action })));
  ok(codes[0] === 'ask_expired' && verdictOf(codes.slice(1).every((c) => c === 'ask_standing')), '③ its first act was held the 60 s and expired; every later one refused AT ONCE (ask_standing) — none held', codes);
  ok(gateOf(items[0]) && gateOf(/^Usage of mac1 is not being recorded/.test(items[0].text)) && !items[0].expiresAt && verdictOf(/Refused 20 time\(s\)/.test(items[0].detail)), '③ the item names the consequence («Usage of mac1 is not being recorded»), never expires, says how often and when last', items[0] && [items[0].text, items[0].detail]);
  // Allow once ⇒ the NEXT act goes; the one after asks again — on the SAME item (reopened), never a second
  await w.asker.answer(items[0].action.askId, { answer: 'once', by: 'user', answeredBy: 'human:0123456789ab' });
  const g1 = await w.asker.check(w.hid, HARVEST_WRITE);
  const p2 = w.asker.check(w.hid, HARVEST_WRITE); await tick(); w.clock.t += 61000; w.fire(); await p2;
  ok(gateOf(g1) && g1.ok === true && w.hubItems().length === 1 && w.hubItems()[0].status === 'open', '③ Allow once ⇒ the next act goes; the one after stands again on the SAME item (reopened), never a second', { g1, n: w.hubItems().length });
  // a restart: the open standing item keeps standing — no new card for the next life (a crash loop is not a card per life)
  const a2 = ASK.create({ hosts: w.hosts, userTodos: w.todos, log: () => { }, now: () => w.clock.t, instanceKind: 'cluster', settingOf: () => undefined, timers: { set: () => ({}), clear: () => { } } });
  a2.reconcile();
  const g3 = await a2.check(w.hid, HARVEST_WRITE);
  ok(gateOf(g3) && g3.code === 'ask_standing' && w.hubItems().length === 1 && w.hubItems()[0].status === 'open', '③ after a restart the standing item still stands: the next act is refused at once, no new card', g3);
});
await leg('③ the cap', async () => {
  // the For-you cap: the expired go first, the open stay, a person's answered item outlives newer expired ones
  const cap = (name, maxItems, nExpired) => {
    const d = dirOf(name), clock = { t: 1_800_000_000_000 };
    const s = new UserTodoManager({ dataDir: d, expirySweepMs: 0, now: () => clock.t, maxItems });
    const u = s.add('k-user', { text: 'answered by the owner', origin: 'agent' }); s.setStatus(u.id, 'done', 'user');
    const ex = [];
    for (let i = 0; i < nExpired; i++) { clock.t += 1000; ex.push(s.add('k-e' + i, { text: 'an ask nobody answered ' + i, origin: 'machines', expiresAt: clock.t + 500 }).id); }
    clock.t += 1000; s.expireDue();
    const open = [s.add('k-o1', { text: 'open one', origin: 'agent' }).id, s.add('k-o2', { text: 'open two', origin: 'agent' }).id];
    const ids = new Set(s._state.items.map((i) => i.id));
    s.stop();
    return { u: u.id, ex, open, ids };
  };
  const c5 = cap('f3-cap5', 5, 4);
  ok(c5.ids.size === 5 && !c5.ids.has(c5.ex[0]) && !c5.ids.has(c5.ex[1]) && gateOf(c5.ids.has(c5.u)) && verdictOf(c5.open.every((id) => c5.ids.has(id))), `③ a cap of 5 with 1 answered + 4 expired + 2 open ⇒ the two oldest EXPIRED go; the open and the owner's answered item stay`, [...c5.ids]);
  const c1000 = cap('f3-cap1000', undefined, 998);
  ok(c1000.ids.size === 1000 && gateOf(c1000.ids.has(c1000.u)) && !c1000.ids.has(c1000.ex[0]) && verdictOf(c1000.open.every((id) => c1000.ids.has(id))), '③ the real 1000 cap: 998 expired asks + 2 open never evict the owner\'s older answered item (base: it went first — oldest resolved)');
});

console.log('④ F4 THE GROWTH ALARM — a shard out of shape pauses its machine and is said');
const LSN = (() => { try { return require(REPO + '/src/server/ledger-shape-notice.js'); } catch { return null; } })();
await leg('④', async () => {
  const d = dirOf('f4'), sh = shardOf(d);
  fs.writeFileSync(sh, [row(0), row(1), row(2)].join('\n') + '\n');
  const small = size(sh);
  fs.truncateSync(sh, 3 * GiB); // SPARSE: 3 GiB of nothing on disk
  const uh = newUh(d), said = []; let remedy = null;
  uh.onShape = (e) => said.push(e);
  uh.dedupShard = (f, o) => { remedy = { f: path.basename(f), why: o && o.why }; const p = new Promise(() => { }); if (uh._dedupJobs) uh._dedupJobs.set(f, p); return p; }; // the remedy is asked (in flight, as the real one registers); its 3 GiB pass is ⑦'s to prove
  const [r] = await quiet(() => uh.ingestRemoteEvents('host-m', 'M', batchOf(0, 50)));
  ok(gateOf(r.paused) && r.appended === 0 && size(sh) === 3 * GiB, `④ a 3 GiB shard: ${size(sh) - 3 * GiB} B appended, the machine's ingest PAUSED (the base appended the batch)`, r);
  const pz = (uh.ingestPaused?.() || [])[0];
  ok(said.length === 1 && said[0].kind === 'paused' && gateOf(pz) && pz.host === 'host-m' && pz.shard === SHARD && pz.why === 'size' && gateOf(remedy) && remedy.f === SHARD, '④ said ONCE (onShape: paused — what, how big, which machine) + the remedy started (the shard\'s streaming dedup)', { said, pz, remedy });
  const w = LSN && LSN.noticeOf(said[0] || {});
  // r4 (a pause is ONE month's, its rows HELD at the hub): the words name the month held, and how many of its events
  ok(gateOf(w) && gateOf(w.text.includes(`Usage of M for ${MONTH} is held`)) && gateOf(/3\.00 GiB/.test(w.detail)) && gateOf(w.detail.includes(`events-${MONTH}`)) && gateOf(/Which machine: M/.test(w.detail)) && gateOf(w.detail.includes(`50 events of ${MONTH} held`)) && verdictOf(/What to do/.test(w.detail)), `④ the notice names what (the file), how big, which machine, what is held (50 events of ${MONTH}), what happens now and what to do`, w && [w.text, w.detail]);
  const [r2] = await quiet(() => uh.ingestRemoteEvents('host-m', 'M', batchOf(0, 50)));
  // r4 re-derived: it PINNED «held 100 events on the device» (the same 50 refused twice); it PINS NOW the same 50 held ONCE
  // at the hub (the re-send is 50 duplicates), so nothing new to say
  ok(gateOf(r2.paused) && r2.paused.held === 50 && r2.duplicates === 50 && said.length === 1, '④ a second batch (the same 50 re-sent): still paused, held ONCE at the hub (50 held, 50 duplicates), not said again');
  fs.truncateSync(sh, small); // back in shape (what the dedup leaves)
  const [r3] = await quiet(() => uh.ingestRemoteEvents('host-m', 'M', batchOf(100, 50)));
  // r8: the drain runs on the hold's async road — the batch is queued in the hold behind it (held 50, acked) and recorded in
  // order once it ends (the tail below); r7 drained a small hold inline and appended the batch after it (appended 50)
  ok((r3.appended === 50 || (r3.held === 50 && gateOf(r3.ack))) && said.length === 2 && said[1].kind === 'resumed' && !(uh.ingestPaused?.() || []).length, `④ back in shape ⇒ recorded again (${r3.appended ? `${r3.appended} appended` : `${r3.held} held behind the drain, acked`}), said (resumed), the pause gone from the Usage window's state`, { r3, said: said.map((e) => e.kind) });
  const tail = fs.readFileSync(sh, 'utf-8').split('\n').filter(Boolean).slice(3).map((l) => JSON.parse(l).rid);
  const want = [...Array.from({ length: 47 }, (_, k) => 3 + k), ...Array.from({ length: 50 }, (_, k) => 100 + k)].map((i) => 'h:host-m:req_' + String(i).padStart(8, '0'));
  ok(tail.join() === want.join(), `④ r4: the 50 events held while paused are in the ledger first, in order — the 3 it already held (req 0–2) cost 0 bytes, the ledger law — then the batch that found it in shape (${tail.length} rows after the 3)`, tail.slice(0, 2).concat(tail.slice(45, 49)));
  // the ratio rule (from 64 MiB in the product — a seam here): a shard ~3× its distinct rows ⇒ paused, why 'ratio'
  const d2 = dirOf('f4-ratio'), rows = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 400; i++) rows.push(row(i));
  fs.writeFileSync(shardOf(d2), rows.join('\n') + '\n');
  const u2 = newUh(d2); u2.shapeRatioMinBytes = 0; u2.dedupShard = () => new Promise(() => { });
  const [r4] = await quiet(() => u2.ingestRemoteEvents('host-m', 'M', batchOf(5000, 5)));
  ok(gateOf(r4.paused) && r4.paused.why === 'ratio' && r4.paused.ratio >= 2.9, `④ a shard ~3× its distinct rows ⇒ paused (why ratio, ${r4.paused && r4.paused.ratio}×)`, r4);
});

console.log('⑤ F5 THE MEMORY NOTICE NAMES THE STRANGER');
const MP = require(REPO + '/src/memory-pressure.js');
const SI = require(REPO + '/src/sysinfo.js');
await leg('⑤', async () => {
  const B64 = 'Y29uc3QgZnMgPSByZXF1aXJlKCdmcycpOyBmb3IgKGNvbnN0IGYgb2YgZnMucmVhZGRpclN5bmMoJ2RhdGEvdXNhZ2UtaGlzdG9yeScpKSA'.repeat(40);
  const procs = [ // a fleet container: init, the hub, a job — and the admin's probe exec'd in from outside (ppid 0)
    { pid: 1, ppid: 0, pss: 4 * MiB, comm: 'tini', args: 'tini -- node server.js' },
    { pid: 7, ppid: 1, pss: 420 * MiB, comm: 'node', args: 'node server.js' },
    { pid: 185, ppid: 1, pss: 57 * MiB, comm: 'node', args: 'node server.mjs' },
    { pid: 339, ppid: 0, pss: 3 * MiB, comm: 'runuser', args: 'runuser -u userq -- bash -lc ...' },
    { pid: 340, ppid: 339, pss: 4 * MiB, comm: 'bash', args: 'bash -lc ...' },
    { pid: 346, ppid: 340, pss: 18 * GiB, comm: 'node', args: 'node' },
  ];
  const groups = MP.attribute(procs, { sessions: [], jobs: [{ pid: 185, name: 'asset-planner' }], apps: [], keepers: {} });
  const g = groups[0];
  // what the watch hands in: sysinfo's ONE reader over each /proc/<pid>/cmdline (here: the fixture bytes)
  if (typeof SI.cmdlineHeadOf === 'function') { g.topCmd = SI.cmdlineHeadOf(Buffer.from('node\0')); g.rootCmd = SI.cmdlineHeadOf(Buffer.from(`runuser\0-u\0userq\0--\0bash\0-lc\0cd ~/vibespace && echo ${B64} | base64 -d | node\0`)); }
  const it = MP.pressureItem({ pct: 96, used: 30.1 * GiB, limit: 32 * GiB, groups });
  ok(g.kind === 'unknown' && g.topPid === 346 && g.rootPid === 339 && g.outside === true, `⑤ the stranger's group: its largest process pid ${g.topPid}, its tree's root pid ${g.rootPid} with no parent in the container (outside: ${g.outside})`, { kind: g.kind, topPid: g.topPid, rootPid: g.rootPid, outside: g.outside });
  ok(verdictOf(/held by pid 346 \(node\) — not started by VibeSpace, an exec from outside the container/.test(it.text)), `⑤ the item names it: pid, command line, «not started by VibeSpace — an exec from outside the container» (here: «${it.text.split('— the most is held by ')[1] || it.text}»; the base: «a process VibeSpace did not start: runuser (339)»)`, it.text);
  ok(gateOf(/pid 346 was started under pid 339: runuser -u userq -- bash -lc cd ~\/vibespace && echo /.test(it.detail)) && gateOf(it.detail.split('\n').every((l) => l.length <= 400)) && !it.detail.includes(B64), '⑤ …and who started it: the root\'s command-line head, cut at 120 chars (the base64 payload never whole)', it.detail);
  const tok = ['sk', '-an', 't-0123456789abcdefghijklmnop'].join(''); // a key SHAPE built at runtime (never a literal in the tree — push protection)
  const secret = SI.cmdlineHeadOf && SI.cmdlineHeadOf(Buffer.from(`curl\0-H\0Authorization: Bearer ${tok}\0https://x\0`));
  ok(typeof secret === 'string' && !secret.includes(tok.slice(0, 16)) && verdictOf(/«redacted»/.test(secret)), '⑤ a secret on a command line is redacted (secret-shapes, the one rule)', secret);
  const own = await (SI.cmdlineHead ? SI.cmdlineHead(process.pid) : Promise.resolve(null));
  // r10 (int361's train fact): /proc/<pid>/cmdline starts with argv[0] AS THE SPAWNER PASSED IT — `process.argv0`, a bare `node` or
  // the full path ci.mjs spawns (process.execPath); r1–r9 compared its basename, red under ci.mjs (green by hand)
  ok(typeof own === 'string' && gateOf(own.startsWith(String(process.argv0).slice(0, 100))) && own.length <= 120, '⑤ the shared reader on a live process: /proc/<pid>/cmdline, ≤ 120 chars', own);
  const watch = fs.readFileSync(path.join(REPO, 'src/server/memory-pressure-watch.js'), 'utf8');
  ok(gateOf(/SI\.cmdlineHead\(g\.topPid\)/.test(watch)) && !/['"`]\/cmdline/.test(watch.replace(/\/\/.*$/gm, '')), '⑤ the watch names strangers through sysinfo\'s reader (the shared module) — no /proc cmdline reader of its own');
});

console.log('⑥ THE LATENT TWIN — the tail reader is bounded');
await leg('⑥', async () => {
  const d = dirOf('f6'), sh = shardOf(d);
  fs.writeFileSync(sh, [0, 1, 2, 3, 4].map((i) => row(i)).join('\n') + '\n');
  fs.truncateSync(sh, size(sh) + 300 * MiB); // a 300 MiB SPARSE tail with no row in it
  const real = Buffer.alloc; let peak = 0;
  Buffer.alloc = function (n, ...a) { if (n > peak) peak = n; return real.call(this, n, ...a); };
  let n1 = -1;
  const uh = newUh(d);
  try { [n1] = await quiet(() => uh._loadEvents().length); } finally { Buffer.alloc = real; }
  ok(n1 === 5 && peak <= MiB, `⑥ a 300 MiB sparse tail: the sync load reads it a step at a time — peak allocation ${(peak / MiB).toFixed(2)} MiB ≤ the 1 MiB step (the base: one 300 MiB allocation), ${n1} rows loaded`, { n1, peak });
  fs.appendFileSync(sh, row(5) + '\n'); uh._evCache.checkedAt = 0;
  const [n2] = await quiet(() => uh._loadEvents().length);
  ok(n2 === 6, `⑥ a row appended past the zeros is read (the zero run glued to its start is stripped): ${n2} rows`);
  // a sync reader never takes a BIG warm over: it answers from the rows loaded so far and says so; an async one waits
  const d2 = dirOf('f6-warm'), lines = [];
  for (let i = 0, b = 0; b < 3 * MiB; i++) { lines.push(row(i)); b += lines[i].length + 1; }
  fs.writeFileSync(shardOf(d2), lines.join('\n') + '\n');
  const u2 = newUh(d2), q = [];
  u2.takeoverMaxBytes = MiB; // the product's 8 MiB (≈ 8 steps), scaled with the fixture
  const warm = u2.warmStepped({ next: (fn) => q.push(fn) });
  const t0 = performance.now(); u2.sourceWatermarks(); const held = performance.now() - t0;
  const loaded = u2._evCache.events.length + u2._evCache.cold.n;
  ok(loaded < lines.length && gateOf(u2._evCache.pending) && gateOf(u2.ledgerLoading?.()) && u2.ledgerLoading().bytesLeft > MiB, `⑥ a sync reader during a ${(size(shardOf(d2)) / MiB).toFixed(0)} MiB warm (past the takeover bound) does not take it over (${loaded} of ${lines.length} rows loaded, ${held.toFixed(0)} ms) and ledgerLoading() says what is left (base: the reader parses the whole rest in its own tick)`, { loaded, total: lines.length, held });
  let aDone = false;
  const ap = u2.aggregateAsync({}).then((a) => { aDone = true; return a; });
  await tick(); await tick();
  const waited = !aDone;
  while (q.length) q.shift()();
  await warm; const a = await ap;
  ok(gateOf(waited) && gateOf(a) && gateOf(a.totals) && a.totals.requests === lines.length, `⑥ an async reader waits for the warm and then answers from the whole ledger (${a && a.totals && a.totals.requests} requests)`, a && a.totals);
});

console.log('⑦ M THE ONE-SHOT MIGRATION — a 3× shard to ⅓, the same totals');
const LD = (() => { try { return require(REPO + '/src/usage-ledger-dedup.js'); } catch { return null; } })();
await leg('⑦', async () => {
  const root = path.join(tmp, 'm7'), d = path.join(root, 'data'); fs.mkdirSync(path.join(d, 'usage-history'), { recursive: true });
  const sh = shardOf(d), N = 1500, windows = [];
  // the incident's shape: every harvest re-sent the window since the floor — windows [0, k·N/3) appended one after another
  for (let k = 1; k <= 3; k++) for (let i = 0; i < N; i++) windows.push(i % 10 === 0 ? row(i, null) : row(i));
  fs.writeFileSync(sh, windows.join('\n') + '\n');
  const uniqueBytes = Array.from({ length: N }, (_, i) => (i % 10 === 0 ? row(i, null) : row(i)).length + 1).reduce((a, b) => a + b, 0);
  const before = size(sh), tot0 = newUh(d).aggregate().totals;
  const M = require(REPO + '/src/server/migrations.js').create({ rootDir: root });
  const m = M.MIGRATIONS.find((x) => x.id === '2026-10-usage-ledger-dedup');
  ok(!!m, '⑦ the registry row 2026-10-usage-ledger-dedup exists (src/server/migrations.js, through the shared runner)');
  const r0 = process.resourceUsage().maxRSS;
  const [rep] = await quietAsync(async () => (m ? m.run() : null));
  const rss = process.resourceUsage().maxRSS;
  const after = size(sh), tot1 = newUh(d).aggregate().totals;
  const line = rep && rep.journal && rep.journal[0];
  ok(gateOf(rep) && after === uniqueBytes && Math.abs(after * 3 - before) <= 3 && gateOf(line) && line.shard === SHARD && line.before === before && line.after === after && line.removed === 2 * N, `⑦ the 3× shard: ${before} → ${after} B (⅓), journal {shard, before, after, removed: ${line && line.removed}} — peak RSS ${(rss / 1024).toFixed(0)} MiB (+${((rss - r0) / 1024).toFixed(0)})`, { rep, after, uniqueBytes });
  ok(JSON.stringify(tot0) === JSON.stringify(tot1) && tot0.requests === N, `⑦ the totals from a fresh ledger read are the SAME before and after (${tot0.requests} requests, $${(tot0.cost || 0).toFixed ? tot0.cost.toFixed(4) : tot0.cost})`, { tot0, tot1 });
  const [rep2] = await quietAsync(async () => (m ? m.run() : null));
  ok(gateOf(rep2) && rep2.deduped === 0 && size(sh) === after, '⑦ run again: nothing repeated is left (the shard sampled in shape, untouched)');
  // a restart MID-WAY: the pass leaves its tmp; the next run discards it and resumes from the shard's start
  fs.writeFileSync(sh, windows.join('\n') + '\n');
  const gen = LD.dedupSteps(sh, { step: 64 * 1024 });
  for (let i = 0; i < 5; i++) gen.next(); // … and the process dies here (no return, no finally)
  const tmpLeft = fs.existsSync(sh + LD.TMP_SUFFIX);
  const res = LD.runNow(LD.dedupSteps(sh, { step: 64 * 1024 }));
  ok(gateOf(tmpLeft) && gateOf(res.renamed) && size(sh) === uniqueBytes && !fs.existsSync(sh + LD.TMP_SUFFIX), '⑦ a restart mid-way: the stale tmp is discarded, the run resumes and ends at the same ⅓');
  // the boot law: stepped on the loop. ALSO CURED (r611's unit A): a literal wall-clock bound (`maxStepMs < 250`) judged the
  // MACHINE — the wall-clock census saw it once this suite named src/usage-ledger-dedup.js as a string (⑩'s copy). Judged now by
  // a CENSUS OF THE WORK: each step reads at most one step's bytes, so the run takes at least ⌈the shard's bytes / the step⌉
  // steps; the longest step's time is printed, judged by nothing
  fs.writeFileSync(sh, windows.join('\n') + '\n');
  const STEP7 = 64 * 1024, minSteps7 = Math.ceil(size(sh) / STEP7);
  const r2 = await LD.runStepped(LD.dedupSteps(sh, { step: STEP7 }), { sliceMs: 40 });
  ok(gateOf(r2.drive) && r2.drive.steps > 10 && r2.drive.steps >= minSteps7, `⑦ stepped: ${r2.drive && r2.drive.steps} steps for ${size(sh)} B read ${STEP7} B at a time — at least ⌈bytes / step⌉ = ${minSteps7} (the work is cut by bytes; the longest step took ${r2.drive && r2.drive.maxStepMs} ms, printed, judged by nothing)`, r2.drive);
  // through the runner: the boot goes on at once ("started"), the ledger records it when it ENDS
  fs.writeFileSync(sh, windows.join('\n') + '\n');
  const [res3] = await quiet(() => M.runLocalMigrations({ only: ['2026-10-usage-ledger-dedup'] }));
  const st0 = res3 && res3[0] && res3[0].status;
  const ledger = () => { try { return JSON.parse(fs.readFileSync(path.join(d, 'migrations.json'), 'utf8')); } catch { return {}; } };
  const at0 = !!(ledger().applied || {})['2026-10-usage-ledger-dedup'];
  for (let i = 0; i < 2000 && !(ledger().applied || {})['2026-10-usage-ledger-dedup']; i++) await new Promise((r) => setTimeout(r, 5));
  const rec = ledger();
  ok(st0 === 'started' && !at0 && gateOf(rec.applied) && gateOf(rec.applied['2026-10-usage-ledger-dedup']) && rec.reports['2026-10-usage-ledger-dedup'].deduped === 1 && size(sh) === uniqueBytes, `⑦ through the runner: the boot goes on at once (${st0}), recorded only when it ends (ledger: applied + its report)`, { st0, at0, report: rec.reports && rec.reports['2026-10-usage-ledger-dedup'] });
});

// ── ⑧ (r11 — test-cache-bounds §30 red 13 of 34 at 3c8c0501: the usage fold worker requires usage-history.js, which had grown
// to 3 006 lines with the hold road and required the dedup; its baseline heap +0.32 MB against §30's 30 MB soft cap):
// THE FOLD WORKER REQUIRES ONLY WHAT IT FOLDS — the hold road (src/usage-hold-road.js) and the dedup are loaded by the first
// UsageHistory constructed, never by the worker; the two files define no method twice; nothing the worker reaches is the road's ──
await leg('⑧', async () => {
  const { Worker } = require('node:worker_threads');
  const H = fs.readFileSync(path.join(REPO, 'src/usage-history.js'), 'utf8'), roadFile = path.join(REPO, 'src/usage-hold-road.js');
  const R = fs.existsSync(roadFile) ? fs.readFileSync(roadFile, 'utf8') : '';
  const methods = (text) => { const out = new Map(), heads = [...text.matchAll(/^  (?:async )?([A-Za-z_$][\w$]*)\s*\(.*\)\s*\{/gm)].filter((m) => !/^(if|for|while|switch|catch|function|return)$/.test(m[1])); /* r12: a keyword is no method */ heads.forEach((m, i) => out.set(m[1], text.slice(m.index, i + 1 < heads.length ? heads[i + 1].index : text.length))); return out; };
  const hm = methods(H), rm = methods(R);
  const both = [...rm.keys()].filter((n) => hm.has(n) && n !== 'constructor');
  // 主开发 r10917 M2 (lane hub-loop-stalls): ONE INSTANCE, ONE MEANING A FIELD — the two files run on ONE instance (the road's methods join
  // the prototype), so every instance field BOTH files assign is a NAMED shared field with its one meaning — the class sets the road's
  // state up at construction and the road owns it — or red (acd13ef5c: the commit's number and the road's table under one name)
  const SHARED_FIELDS = {
    _heldList: 'the hold road\'s listing of its set files — null at construction, filled by the road\'s listing (_listHeld / _listHeldNow)',
    _listFail: 'the hold road\'s failed listing as a state (its code, tries, retry timer) — null at construction, kept by the road',
    _listing: 'the hold road\'s listing in flight (its promise) — null at construction, kept by the road',
  };
  const fieldCensus = (hText, rText) => {
    const assigned = (text) => { const out = new Map(); for (const m of text.matchAll(/(?<![\w$.])this\.(_[\w$]+)\s*(?:=(?!=)|\|\|=|\?\?=|&&=|\+\+|--|\+=|-=)/g)) { if (!out.has(m[1])) out.set(m[1], []); out.get(m[1]).push(m.index); } return out; };
    const ha = assigned(hText), ra = assigned(rText), c0 = hText.indexOf('\n  constructor('), c1 = c0 < 0 ? -1 : hText.indexOf('\n  }\n', c0);
    const shared = [...ha.keys()].filter((n) => ra.has(n)).sort();
    return { shared, unnamed: shared.filter((n) => !SHARED_FIELDS[n]), stale: Object.keys(SHARED_FIELDS).filter((n) => !shared.includes(n)), outsideCtor: shared.filter((n) => SHARED_FIELDS[n] && ha.get(n).some((i) => !(i > c0 && i < c1))) };
  };
  const FC = fieldCensus(H, R), PLANTED = H.replace('gen = this._commitMarkGen = (this._commitMarkGen || 0) + 1', 'gen = this._markGen = (this._markGen || 0) + 1'), FR = fieldCensus(PLANTED, R);
  const seen = new Set(), todo = ['_aggBegin', '_aggRow', '_aggEnd', '_packWhole'];
  while (todo.length) { const n = todo.pop(); if (seen.has(n) || !hm.has(n)) { if (rm.has(n)) seen.add(n); continue; } seen.add(n); for (const m of hm.get(n).matchAll(/this\.([A-Za-z_$][\w$]*)/g)) todo.push(m[1]); }
  const reachedRoad = [...seen].filter((n) => rm.has(n));
  // the worker, as usage-history.js starts it — every module it loads recorded; a rebuild and a fold asked of it
  const d = path.join(tmp, 'w8'); fs.mkdirSync(d, { recursive: true });
  const src = `const M = require('module'), { parentPort } = require('worker_threads'), seen = new Set(), o = M._load;
M._load = function (r, p, ...x) { try { seen.add(M._resolveFilename(r, p)); } catch { } return o.call(this, r, p, ...x); };
parentPort.on('message', (m) => { if (m && m.op === 'loaded?') parentPort.postMessage({ ev: 'loaded', files: [...seen] }); });
require(${JSON.stringify(path.join(REPO, 'src/usage-cold-worker.js'))});`;
  const w = new Worker(src, { eval: true });
  const ask = (msg, ev) => new Promise((res) => { const t = setTimeout(() => res({ ev: 'timeout' }), 10000); const on = (m) => { if (m && (m.id === msg.id || (ev && m.ev === ev))) { clearTimeout(t); w.off('message', on); res(m); } }; w.on('message', on); w.postMessage(msg); });
  let rb, fold, files = [];
  try {
    rb = await ask({ op: 'rebuild', id: 1, dir: d, windowMs: 40 * 864e5, hotMaxBytes: MiB, coldMaxBytes: MiB });
    fold = await ask({ op: 'fold', id: 2, query: { from: 0, to: Date.now() }, walk: { dir: d, shards: [], groups: [] }, hot: { tss: new Float64Array(0), locs: new Float64Array(0), rh: new Uint32Array(0) }, pricing: {}, rowBudget: 1000, capMb: 0 });
    ({ files = [] } = await ask({ op: 'loaded?' }, 'loaded'));
  } finally { await w.terminate(); }
  const rel = files.map((f) => path.relative(REPO, f)).filter((f) => f.startsWith('src/'));
  const loadedRoad = rel.filter((f) => f === 'src/usage-hold-road.js' || f === 'src/usage-ledger-dedup.js');
  ok(gateOf(R) && rm.size > 50 && !both.length && !reachedRoad.length && gateOf(rb) && rb.ev === 'done' && gateOf(fold) && fold.ev === 'done' && gateOf(rel.includes('src/usage-history.js')) && !loadedRoad.length,
    `⑧ the usage fold worker (a rebuild ${rb && rb.ev}, a fold ${fold && fold.ev}) loads ${rel.length} src modules — usage-history.js, ${loadedRoad.length ? 'AND ' + loadedRoad.join(' + ') : 'not the hold road (' + rm.size + ' methods) nor the dedup'}; the two files define ${both.length} method(s) twice; the worker's reach (${seen.size} methods) holds ${reachedRoad.length} of the road's (3c8c0501: no road — the worker loads usage-ledger-dedup.js with the 3 006-line usage-history.js)`,
    { both, reachedRoad, rel, rb: rb && rb.ev, fold: fold && (fold.error || fold.ev) });
  ok(FC.shared.length === 3 && !FC.unnamed.length && !FC.stale.length && !FC.outsideCtor.length,
    `⑧ r10917 M2: the fields BOTH files assign on their one instance — ${FC.shared.join(', ')} — each a named shared field with its one meaning, set up by the class at construction (none unnamed, none assigned by usage-history.js outside its constructor, no row stale)`, FC);
  ok(PLANTED !== H && FR.unnamed.includes('_markGen'), `⑧ RED (a second meaning planted: the commit's generation under the hold road's own table's name, as at acd13ef5c): ${FR.unnamed.join(', ') || 'nothing'} named by no row`, FR);
});

console.log('⑨ B-6ed4 — a set\'s mark whose unlink FAILS is kept and removed again (ledger-dedup-law r18)');
await leg('⑨ B-6ed4', async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const EIO = () => Object.assign(new Error('EIO: injected'), { code: 'EIO' });
  // the release's _unmark, planted back on one instance: memory first, the unlink's failure dropped
  const RELEASE = async function (df) { if (!this._marked(df)) return; if (this._unreadMarks) this._unreadMarks.delete(df); if (this._marksMade) this._marksMade.delete(df); await this._heldUnlink(df + '.unread'); };
  const scene = async (name, plant) => {
    const d = dirOf(name), uh = newUh(d);
    uh.holdListRetryMs = 30; uh.holdListRetryMaxMs = 60;
    if (plant) uh._unmark = plant;
    fs.mkdirSync(uh.heldDir, { recursive: true });
    const df = uh._dropFile('events-2026-10~host-x', 1);
    fs.writeFileSync(df, JSON.stringify({ gone: [] }) + '\n'); fs.writeFileSync(df + '.unread', JSON.stringify({ unread: 'EIO' }) + '\n');
    uh._unreadMarks = new Set([df]);   // an earlier start's mark, as the boot listing reads it
    const real = fs.promises.unlink; let deny = true, hits = 0;
    fs.promises.unlink = function (f, ...a) { if (deny && String(f) === df + '.unread') { hits++; return Promise.reject(EIO()); } return real.call(this, f, ...a); };
    let during, after, said;
    try {
      [, said] = await quietAsync(() => uh._unmark(df));   // the set READ: its mark goes — and the unlink fails
      during = { disk: fs.existsSync(df + '.unread'), marked: uh._marked(df), earlier: !!(uh._unreadMarks && uh._unreadMarks.has(df)), twice: uh._setVerdict(df, EIO()).twice };
      deny = false; await sleep(150); await settle();   // the disk settles: the retry runs
      after = { disk: fs.existsSync(df + '.unread'), marked: uh._marked(df) };
    } finally { fs.promises.unlink = real; }
    const next = newUh(d); next._listHeldNow();   // the NEXT start's listing
    return { during, after, hits, said: said.filter((l) => /could not be removed/.test(l)).length, nextEarlier: !!(next._unreadMarks && next._unreadMarks.has(df)) };
  };
  const g = await scene('b6ed4');
  ok(gateOf(g.during.disk) && gateOf(g.during.marked) && !g.during.earlier && !g.during.twice && g.hits === 1 && g.said === 1 && !g.after.disk && !g.after.marked && !g.nextEarlier,
    '⑨ the mark\'s unlink fails ⇒ kept and known (this process\'s: an EIO now is no «twice»), said once, removed again once the disk lets it; the next start finds nothing to take for its own', g);
  const c = await scene('b6ed4-release', RELEASE);
  ok(gateOf(c.after.disk) && !c.after.marked && verdictOf(c.nextEarlier), '⑨ CONTROL RED: the release\'s _unmark — memory forgets first, nobody removes it again, the next start takes the leftover for an earlier start\'s (its first EIO is «the disk\'s answer»)', c);
  // r1 (the lane's read): the unlink refused for the start's WHOLE life — the start ends with the mark on disk; its READ NOTE
  // tells the next start by name that the set read since (accept-r17's legA A1/A2 scene)
  const life = async (name, dropNote) => {
    const d = dirOf(name), uh = newUh(d);
    uh.holdListRetryMs = 30; uh.holdListRetryMaxMs = 60;
    fs.mkdirSync(uh.heldDir, { recursive: true });
    const df = uh._dropFile('events-2026-10~host-x', 1);
    fs.writeFileSync(df, JSON.stringify({ gone: [] }) + '\n'); fs.writeFileSync(df + '.unread', JSON.stringify({ unread: 'EIO' }) + '\n');
    uh._unreadMarks = new Set([df]);
    const real = fs.promises.unlink;
    fs.promises.unlink = function (f, ...a) { if (String(f) === df + '.unread') return Promise.reject(EIO()); return real.call(this, f, ...a); };
    try { await quietAsync(() => uh._unmark(df)); await sleep(120); } finally { fs.promises.unlink = real; for (const r of (uh._unmarkRetry || new Map()).values()) if (r.timer) clearTimeout(r.timer); uh._unmarkRetry = new Map(); }   // the start ENDS: its retries die with it
    const left = { mark: fs.existsSync(df + '.unread'), note: fs.existsSync(df + '.unread.read') };
    if (dropNote) fs.rmSync(df + '.unread.read', { force: true });   // CONTROL: the same leftover without its note
    const next = newUh(d); next._listHeldNow(); await sleep(30); await settle();
    return { left, nextEarlier: !!(next._unreadMarks && next._unreadMarks.has(df)), twice: next._setVerdict(df, EIO()).twice, swept: !fs.existsSync(df + '.unread') && !fs.existsSync(df + '.unread.read') };
  };
  const L1 = await life('b6ed4-life', false), L0 = await life('b6ed4-life-nonote', true);
  ok(gateOf(L1.left.mark) && gateOf(L1.left.note) && !L1.nextEarlier && !L1.twice && verdictOf(L1.swept), '⑨ r1: the unlink refused for the start\'s whole life ⇒ the mark stays WITH its read note; the next start reads the note by name — no «twice», both swept', L1);
  ok(gateOf(L0.nextEarlier) && verdictOf(L0.twice), '⑨ r1 CONTROL RED: the same leftover WITHOUT its note ⇒ the next start takes it for an earlier start\'s — the set\'s first EIO is «the disk\'s answer»', L0);
  // r1: a retry IN FLIGHT when the set fails again never takes that failure's mark
  {
    const d = dirOf('b6ed4-race'), uh = newUh(d);
    uh.holdListRetryMs = 30; uh.holdListRetryMaxMs = 60;
    fs.mkdirSync(uh.heldDir, { recursive: true });
    const df = uh._dropFile('events-2026-10~host-x', 1);
    fs.writeFileSync(df, JSON.stringify({ gone: [] }) + '\n'); fs.writeFileSync(df + '.unread', JSON.stringify({ unread: 'EIO' }) + '\n');
    uh._unreadMarks = new Set([df]);
    const real = fs.promises.unlink; let release = null;
    fs.promises.unlink = function (f, ...a) { if (String(f) === df + '.unread') return new Promise((res, rej) => { release = () => real.call(fs.promises, f, ...a).then(res, rej); }); return real.call(this, f, ...a); };
    let after;
    try {
      const p = quietAsync(() => uh._unmark(df));
      for (let i = 0; i < 50 && !release; i++) await sleep(5);
      await quietAsync(() => uh._setUnread(df, EIO()));   // the set fails AGAIN while the unlink is in flight
      release(); await p; await settle();
      after = { disk: fs.existsSync(df + '.unread'), marked: uh._marked(df) };
    } finally { fs.promises.unlink = real; }
    ok(gateOf(after.disk) && verdictOf(after.marked), '⑨ r1: a retry in flight when the set fails again ⇒ that failure\'s mark stays (on disk and known) — the unlink that took it wrote it back', after);
  }
});

// ⑩ ⑪ ONE OWNER, ONE CLOSE (主开发 r611, 2026-11-20 — placed by the coordinator's readers): dedupSteps closed its tmp writer's descriptor
// TWICE on the rename road (before the rename, then in the finally) and both writers twice on the split road, the second close
// under an empty catch. With another thread the number freed by the first close is that thread's next open, and the second close
// closes ITS file (the store writer's thread lost its entry script that way; Node aborted). The release's close is planted back on
// a copy (its writer kept the number for ever and swallowed the error) as each leg's RED CONTROL.
const DEDUP_SRC = fs.readFileSync(REPO + '/src/usage-ledger-dedup.js', 'utf8');
const ONE_CLOSE = "    close() { if (fd === null) return; const mine = fd; fd = null; try { fs.closeSync(mine); } catch (e) { if (e && typeof e === 'object' && !e.path) e.path = file; throw e; } },";
const RELEASE_CLOSE = '    close() { try { fs.closeSync(fd); } catch { } },';   // stale-pins: kept — the release's close, planted back as the RED CONTROL
const releaseCopy = async () => {
  const { mutantCopies } = await import('./mutant-copy.mjs'), { anchored } = await import('./scratch.mjs');
  return mutantCopies('ldl-one-close', REPO).load('src/usage-ledger-dedup.js', anchored(DEDUP_SRC, ONE_CLOSE, RELEASE_CLOSE, 'test-ledger-dedup-law ⑩ the release close'), 'release-close');
};
const shardRows = (dir, rows) => { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, 'usage-ledger-2026-10~fdc.ndjson'); fs.writeFileSync(f, rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); return f; };
const FDC_T0 = Date.UTC(2026, 9, 1);   // this pair's rows (the suite's T0 is the harvest window)
const ROADS = {
  rename: (d) => ({ file: shardRows(d, [1, 2, 3, 2, 4, 5, 3].map((i) => ({ rid: `r${i}`, ts: FDC_T0 + i, n: 1 }))), opts: {} }),
  'nothing repeated': (d) => ({ file: shardRows(d, [1, 2, 3, 4, 5].map((i) => ({ rid: `r${i}`, ts: FDC_T0 + i, n: 1 }))), opts: {} }),
  'split + an archive copy': (d) => ({ file: shardRows(d, [...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ rid: `r${i}`, ts: FDC_T0 + i * 1000, n: 1 })), { rid: 'r2', ts: FDC_T0 + 2000, n: 2 }]), opts: { maxIds: 3, archiveDir: path.join(d, 'arch') } }),
};
// every descriptor number the module opens by hand is closed EXACTLY once, and no number is closed that is not open
const fdCount = (fn) => {
  const ro = fs.openSync, rc = fs.closeSync, open = new Map(), bad = [];
  let opens = 0, closes = 0;
  fs.openSync = function (...a) { const fd = ro.apply(this, a); opens++; if (open.has(fd)) bad.push(`fd ${fd} opened again while open (${open.get(fd)})`); open.set(fd, path.basename(String(a[0]))); return fd; };
  fs.closeSync = function (fd, ...a) { closes++; if (!open.has(fd)) bad.push(`fd ${fd} closed while not open`); else open.delete(fd); return rc.call(this, fd, ...a); };
  let res, threw = null;
  try { res = fn(); } catch (e) { threw = e; } finally { fs.openSync = ro; fs.closeSync = rc; }
  for (const [fd, f] of open) bad.push(`fd ${fd} (${f}) never closed`);
  return { res, threw, opens, closes, bad };
};
await leg('⑩ one close', async () => {
  const counts = async (L, tag) => Object.fromEntries(Object.entries(ROADS).map(([road, mk]) => { const { file, opts } = mk(path.join(tmp, `fdc-${tag}-${road.replace(/\W+/g, '-')}`)); return [road, fdCount(() => L.runNow(L.dedupSteps(file, opts)))]; }));
  const now = await counts(LD, 'tree');
  const say = (c) => Object.entries(c).map(([road, x]) => `${road}: ${x.opens} opened / ${x.closes} closed${x.res ? `, renamed ${x.res.renamed}, removed ${x.res.removed}, passes ${x.res.passes}, archived ${x.res.archived}` : ''}${x.threw ? ', THREW ' + x.threw.message : ''}${x.bad.length ? ' — ' + x.bad.join('; ') : ''}`).join(' | ');
  ok(gateOf(Object.values(now).every((x) => !x.threw && x.bad.length === 0 && x.opens > 0 && x.opens === x.closes)) && gateOf(now.rename.res.renamed) && now.rename.res.removed === 2 && !now['nothing repeated'].res.renamed && now['split + an archive copy'].res.passes > 1 && now['split + an archive copy'].res.archived >= 1,
    `⑩ every descriptor dedupSteps opens is closed EXACTLY once, on its three roads — ${say(now)}`);
  const rel = await counts(await releaseCopy(), 'release');
  ok(gateOf(rel.rename.bad.some((b) => /closed while not open/.test(b))) && gateOf(rel['split + an archive copy'].bad.some((b) => /closed while not open/.test(b))) && rel['nothing repeated'].bad.length === 0,
    `⑩ RED CONTROL: the release's close planted back closes a number that is no longer open on the rename road and on the split road (the second close of the SAME number); the road that renames nothing closes once — ${say(rel)}`);
});
await leg('⑪ the theft', async () => {
  // THE THEFT, PLACED BY A STALL (never by load): a helper thread idles; for ONE run the rename is a stand-in that, called for
  // the tmp file, lets the helper open a file of its own and waits (bounded) for its number — the lowest free one: the number the
  // writer's close just freed — then renames for real. Afterwards the helper's descriptor must still be ITS file.
  const { Worker } = await import('node:worker_threads');
  const scene = async (L, tag) => {
    const d = path.join(tmp, `theft-${tag}`), { file } = ROADS.rename(d), mine = path.join(d, 'the-helper-file.txt');
    fs.writeFileSync(mine, "the helper's own file\n");
    const cell = new Int32Array(new SharedArrayBuffer(8));   // [0] 0 = waiting, 1 = opened; [1] the helper's number
    const helper = new Worker(`const { parentPort, workerData } = require('node:worker_threads'); const fs = require('node:fs');
      const cell = new Int32Array(workerData.sab); let fd = -1;
      parentPort.on('message', (m) => {
        if (m === 'open') { fd = fs.openSync(workerData.mine, 'r'); Atomics.store(cell, 1, fd); Atomics.store(cell, 0, 1); Atomics.notify(cell, 0); }
        // r797 (1): the helper closes its number ONLY while it is still its own file — in the red control it was closed under it and
        // may be another open's by now: closing it then would repeat the fault this leg shows
        if (m === 'check') { let st = null; try { st = fs.fstatSync(fd); } catch { st = null; } const ino = fs.statSync(workerData.mine).ino, mine = !!st && st.ino === ino; parentPort.postMessage({ fd, open: !!st, mine }); if (mine) fs.closeSync(fd); }
      });`, { eval: true, workerData: { sab: cell.buffer, mine } });
    const answer = (ev, ask) => new Promise((r, j) => {   // r797 (1): every wait on the helper has an error road and a bound
      const bound = setTimeout(() => j(new Error(`⑪ the helper never answered «${ask || ev}» in 5 s`)), 5000);
      helper.once(ev, (m) => { clearTimeout(bound); r(m); }); helper.once('error', (e) => { clearTimeout(bound); j(e); });
      if (ask) helper.postMessage(ask);
    });
    await answer('online');
    const realRename = fs.renameSync, realOpen = fs.openSync;
    let stalled = null, tmpFd = null;
    fs.openSync = function (f, ...a) { const fd = realOpen.call(this, f, ...a); if (String(f) === file + L.TMP_SUFFIX) tmpFd = fd; return fd; };   // the tmp writer's number
    fs.renameSync = function (from, to, ...a) {
      if (!stalled && String(from) === file + L.TMP_SUFFIX) { helper.postMessage('open'); stalled = Atomics.wait(cell, 0, 0, 5000); }
      return realRename.call(this, from, to, ...a);
    };
    let res = null, threw = null;
    try { res = L.runNow(L.dedupSteps(file, {})); } catch (e) { threw = e; } finally { fs.renameSync = realRename; fs.openSync = realOpen; }
    const seen = await answer('message', 'check');
    await helper.terminate();
    return { res, threw, stalled, tmpFd, opened: Atomics.load(cell, 0) === 1, ...seen };
  };
  const now = await scene(LD, 'tree'), rel = await scene(await releaseCopy(), 'release');
  const say = (x) => `the tmp writer held fd ${x.tmpFd}; the helper opened fd ${x.fd} during the rename (${x.opened ? 'opened' : 'NEVER opened'}, the stall ${x.stalled}: ${x.fd === x.tmpFd ? 'the number the writer\'s close freed' : 'ANOTHER number'}); after the run: ${x.open ? (x.mine ? 'still open, still its file' : 'open but ANOTHER file') : 'CLOSED under it'}; renamed ${x.res && x.res.renamed}${x.threw ? ', threw ' + x.threw.message : ''}`;
  ok(gateOf(now.opened) && now.fd === now.tmpFd && gateOf(now.open) && gateOf(now.mine) && gateOf(now.res) && gateOf(now.res.renamed) && !now.threw, `⑪ another thread's descriptor survives the rewrite — ${say(now)}`);
  ok(gateOf(rel.opened) && rel.fd === rel.tmpFd && !(rel.open && rel.mine), `⑪ RED CONTROL: with the release's close the number the writer's close freed is closed AGAIN — under the helper, which had just been given it — ${say(rel)}`);
});

await leg('⑫ a failed close', async () => {
  // r797 (3): a close that FAILS, placed once on each road (Linux releases the number even when close reports an error, so each
  // stand-in closes for real and THEN throws EIO): the run says it by name, the shard stays whole, the tmp file goes, every
  // descriptor is still closed exactly once, and the archive is untouched (r797 (2): the writer is closed BEFORE the append)
  const EIO = (f) => Object.assign(new Error(`EIO: i/o error, close (placed) ${path.basename(String(f))}`), { code: 'EIO' });
  const archRoad = (d) => ({ file: shardRows(d, [...[1, 2, 3, 4, 5].map((i) => ({ rid: `r${i}`, ts: FDC_T0 + i, n: 1 })), { rid: 'r3', ts: FDC_T0 + 3, n: 2 }, { rid: 'r2', ts: FDC_T0 + 2, n: 1 }]), opts: { archiveDir: path.join(d, 'arch') } });
  const archOf = (file, opts) => path.join(opts.archiveDir, `usage-ledger-dedup-${path.basename(file).replace(/\.ndjson$/, '')}.ndjson`);
  const failTmpClose = (L, d) => {
    const { file, opts } = archRoad(d), before = fs.readFileSync(file);
    const ro = fs.openSync, rc = fs.closeSync; let tmpFd = null, placed = 0;
    fs.openSync = function (f, ...a) { const fd = ro.call(this, f, ...a); if (String(f) === file + L.TMP_SUFFIX) tmpFd = fd; return fd; };
    fs.closeSync = function (fd, ...a) { const r = rc.call(this, fd, ...a); if (fd === tmpFd && !placed++) throw EIO(file + L.TMP_SUFFIX); return r; };
    let c;
    try { c = fdCount(() => L.runNow(L.dedupSteps(file, opts))); } finally { fs.openSync = ro; fs.closeSync = rc; }
    return { ...c, placed, tmpPath: file + L.TMP_SUFFIX, whole: fs.readFileSync(file).equals(before), tmpGone: !fs.existsSync(file + L.TMP_SUFFIX), archived: fs.existsSync(archOf(file, opts)) ? fs.readFileSync(archOf(file, opts), 'utf8').split('\n').filter(Boolean).length : 0 };
  };
  const a1 = failTmpClose(LD, path.join(tmp, 'fail-rename'));
  ok(a1.placed === 1 && !!a1.threw && a1.threw.code === 'EIO' && a1.threw.path === a1.tmpPath,
    `⑫ the rename road: the tmp writer's close fails — the run THROWS it, said by name («${a1.threw && a1.threw.message}», path ${a1.threw && a1.threw.path})`);
  ok(gateOf(a1.whole) && gateOf(a1.tmpGone) && a1.archived === 0 && a1.bad.length === 0 && a1.opens === a1.closes,
    `⑫ …the shard stays whole (${a1.whole}), the tmp file is gone (${a1.tmpGone}), the archive is untouched (${a1.archived} copies), and every descriptor is closed exactly once (${a1.opens} opened / ${a1.closes} closed${a1.bad.length ? ' — ' + a1.bad.join('; ') : ''})`);
  // RED CONTROL (r797 (2)): the release's order planted back on a copy — the archive appended BEFORE the writer's close
  const { anchored } = await import('./scratch.mjs'), { mutantCopies } = await import('./mutant-copy.mjs');
  const NOW_ORDER = "        w.close();   // r797 (2): the writer is closed BEFORE the archive append — a close that now throws ends the run with the archive untouched (else the next run appended the same copies again)\n        if (arch) { arch.flush(); fs.fsyncSync(arch.fd); arch.close(); arch = null; appendFile(archFile, archTmp, step); try { fs.unlinkSync(archTmp); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } } // the differing copies are kept BEFORE the rewrite\n";
  const OLD_ORDER = "        if (arch) { arch.flush(); fs.fsyncSync(arch.fd); arch.close(); arch = null; appendFile(archFile, archTmp, step); try { fs.unlinkSync(archTmp); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } } // the differing copies are kept BEFORE the rewrite\n        w.close();\n";   // stale-pins: kept — the release's order, planted back as the RED CONTROL
  const oldOrder = mutantCopies('ldl-close-order', REPO).load('src/usage-ledger-dedup.js', anchored(DEDUP_SRC, NOW_ORDER, OLD_ORDER, 'test-ledger-dedup-law ⑫ the release order'), 'release-order');
  const a1r = failTmpClose(oldOrder, path.join(tmp, 'fail-rename-old'));
  ok(gateOf(a1r.threw) && gateOf(a1r.whole) && a1r.archived > 0, `⑫ RED CONTROL: with the release's order the same failed close leaves the shard whole but the archive already holds ${a1r.archived} copies — the next run appends them again`);
  // the line reader's handle (eachLineAsync): its close fails alone ⇒ the read throws it by name; it fails AFTER a read error ⇒
  // it rides that error as closeError (the read's error is the one thrown)
  const lr = path.join(tmp, 'fail-reader.ndjson'); fs.writeFileSync(lr, '{"rid":"a","ts":1}\n{"rid":"b","ts":2}\n');
  // a FileHandle's close is an OWN property of each handle (Node defines it per instance), so the placed failure is put on the
  // handle eachLineAsync opens — through fs.promises.open, the door it opens by; its read is placed the same way
  const realOpenP = fs.promises.open;
  const readWith = async ({ readFails }) => {
    let placed = 0, lines = 0, err = null;
    fs.promises.open = async function (f, ...a) {
      const fh = await realOpenP.call(this, f, ...a);
      if (String(f) === lr) {
        const close = fh.close.bind(fh), read = fh.read.bind(fh);
        fh.close = async (...c) => { await close(...c); if (!placed++) throw EIO(lr); };
        if (readFails) { let once = true; fh.read = async (...r) => { if (once) { once = false; throw Object.assign(new Error('EIO: i/o error, read (placed)'), { code: 'EIO' }); } return read(...r); }; }
      }
      return fh;
    };
    try { await LD.eachLineAsync(lr, 0, () => { lines++; }); } catch (e) { err = e; } finally { fs.promises.open = realOpenP; }
    return { placed, lines, err };
  };
  const b1 = await readWith({ readFails: false }), b2 = await readWith({ readFails: true });
  ok(b1.placed === 1 && b1.lines === 2 && gateOf(b1.err) && b1.err.code === 'EIO' && b1.err.path === lr && verdictOf(/close/.test(b1.err.message)),
    `⑫ the line reader's handle: its close fails after a whole read — the read THROWS it, named (${b1.err && `«${b1.err.message}», path ${path.basename(String(b1.err.path))}`}; ${b1.lines} lines read)`);
  ok(b2.placed === 1 && gateOf(b2.err) && gateOf(/read \(placed\)/.test(b2.err.message)) && gateOf(b2.err.closeError) && b2.err.closeError.code === 'EIO',
    `⑫ …and after a READ error the failed close rides it as closeError: the read's own error is the one thrown («${b2.err && b2.err.message}», closeError «${b2.err && b2.err.closeError && b2.err.closeError.message}»)`);
  // the append whose destination cannot open (the archive's file is a folder): the run throws, the source is closed, nothing leaks
  const d3 = path.join(tmp, 'fail-append'), { file: f3, opts: o3 } = archRoad(d3), before3 = fs.readFileSync(f3);
  fs.mkdirSync(archOf(f3, o3), { recursive: true });
  const c3 = fdCount(() => LD.runNow(LD.dedupSteps(f3, o3)));
  ok(gateOf(c3.threw) && gateOf(/EISDIR|EPERM|EACCES/.test(String(c3.threw.code))) && c3.bad.length === 0 && c3.opens === c3.closes && gateOf(fs.readFileSync(f3).equals(before3)) && !fs.existsSync(f3 + LD.TMP_SUFFIX),
    `⑫ the archive append whose destination cannot open: the run throws (${c3.threw && c3.threw.code}), its source is closed — every descriptor closed exactly once (${c3.opens} / ${c3.closes}${c3.bad.length ? ' — ' + c3.bad.join('; ') : ''}) — and the shard stays whole`);
});

// ⑬ THE SHORT-READ LAW (主开发 r7297 / r7308 / r7322, lane card-door-in-chat): a positional read of a shard that answers short is
// «not read». The run throws it by name, the shard stays byte for byte, the tmp files go and the archive is untouched: never a row
// judged, copied or renamed from an unread part of a buffer, never a hole stepped over for a short count. Placed by a stand-in
// fs.readSync on the descriptors of ONE file: a planted count reads that many bytes for real, a 0 reads none. Each RED CONTROL is
// the release's line planted back on a copy.
const plantReads = (target, plan, fn) => {
  const ro = fs.openSync, rr = fs.readSync, fds = new Set(); let k = 0;
  fs.openSync = function (f, ...a) { const fd = ro.call(this, f, ...a); if (String(f) === target) fds.add(fd); return fd; };
  fs.readSync = function (fd, buf, off, len, pos, ...a) {
    if (fds.has(fd)) { const p = plan(k++, pos, len); if (p !== undefined) return p > 0 ? rr.call(this, fd, buf, off, Math.min(p, len), pos) : 0; }
    return rr.call(this, fd, buf, off, len, pos, ...a);
  };
  try { return fn(); } finally { fs.openSync = ro; fs.readSync = rr; }
};
await leg('⑬ a short read', async () => {
  const { anchored } = await import('./scratch.mjs'), { mutantCopies } = await import('./mutant-copy.mjs');
  const MC = mutantCopies('ldl-short-read', REPO);
  const red = (tag, pairs) => MC.load('src/usage-ledger-dedup.js', pairs.reduce((t, [a, b]) => anchored(t, a, b, `test-ledger-dedup-law ⑬ ${tag}`), DEDUP_SRC), tag);
  const REST = ['readExact(fd, rest, rest.length, end, file);', 'fs.readSync(fd, rest, 0, rest.length, end);'];   // stale-pins: kept — the release's line, planted back
  const PASS = ['            const got = readExact(fd, buf, Math.min(buf.length, end - pos), pos, file);   // r7308: a short count throws — only a FULL slice with no newline is a hole\n',
    '            const got = fs.readSync(fd, buf, 0, Math.min(buf.length, end - pos), pos);\n            if (got <= 0) { end = pos; break; }\n'];   // stale-pins: kept
  const EACH = ['      const got = readExact(fd, buf, want, pos, file);   // r7308: a short count is «not read» (it threw), never a hole stepped over\n',
    '      const got = fs.readSync(fd, buf, 0, want, pos);\n      if (got <= 0) break;\n'];   // stale-pins: kept
  const APPEND = ['try { const size = fs.fstatSync(src).size; for (let pos = 0; pos < size;) { const n = readExact(src, buf, Math.min(buf.length, size - pos), pos, from); fs.writeSync(dst, buf, 0, n); pos += n; } }',
    'try { for (let pos = 0; ;) { const n = fs.readSync(src, buf, 0, buf.length, pos); if (n <= 0) break; fs.writeSync(dst, buf, 0, n); pos += n; } }'];   // r7436: the sync now follows the copy or its cut-back   // stale-pins: kept
  const run = (L, file, opts, target, plan) => { let res = null, threw = null; try { res = plantReads(target || file, plan, () => L.runNow(L.dedupSteps(file, opts))); } catch (e) { threw = e; } return { res, threw }; };
  const shardIn = (d, text) => { fs.mkdirSync(d, { recursive: true }); const f = path.join(d, 'usage-ledger-2026-10~sr.ndjson'); fs.writeFileSync(f, text); return f; };
  const rowsOf = (ids) => ids.map((i) => JSON.stringify({ rid: `r${i}`, ts: FDC_T0 + i, n: 1 })).join('\n') + '\n';
  // (1) THE UNFINISHED LAST ROW: the bytes of a row whose newline is not written yet ride over verbatim — read the third time at
  // its place (the pass, the catch-up's line reader, then the rename's own read), and that read answers 0
  const torn = '{"rid":"r9","ts":' + (FDC_T0 + 9), body = rowsOf([1, 2, 3, 2, 4]);
  const atRest = () => { let m = 0; return (k, pos, len) => (pos === body.length && len === torn.length && ++m === 3 ? 0 : undefined); };
  const one = (L, tag) => { const f = shardIn(path.join(tmp, `sr-rest-${tag}`), body + torn), before = fs.readFileSync(f); const r = run(L, f, {}, null, atRest()); return { ...r, whole: fs.readFileSync(f).equals(before), nul: fs.readFileSync(f).includes(0), tmpGone: !fs.existsSync(f + L.TMP_SUFFIX), file: f }; };
  const a = one(LD, 'tree');
  ok(a.threw && a.threw.code === 'ESHORTREAD' && a.threw.path === a.file && a.whole && a.tmpGone,
    `⑬ the unfinished last row read short for the rename: «not read» — the run THROWS it by name («${a.threw && a.threw.message}»), the shard byte for byte (${a.whole}), the tmp gone (${a.tmpGone})`);
  const a2 = run(LD, a.file, {}, null, () => undefined);
  ok(a2.res && a2.res.renamed && a2.res.removed === 1 && fs.readFileSync(a.file, 'utf8').endsWith(torn), `⑬ …the next run (nothing planted) dedups and keeps the unfinished row verbatim (renamed ${a2.res && a2.res.renamed}, removed ${a2.res && a2.res.removed})`);
  const ar = one(red('release-rest', [REST]), 'release');
  ok(ar.res && ar.res.renamed && ar.nul, `⑬ RED CONTROL: the release's read (its count unread) renames the shard with NUL bytes where the unfinished row was (renamed ${ar.res && ar.res.renamed}, NUL ${ar.nul})`);
  // (2) THE PASS: its first read answers 10 bytes (no newline in them), the next 0 — a short count, never «a MiB with no newline»
  const pass = (L, tag) => { const f = shardIn(path.join(tmp, `sr-pass-${tag}`), rowsOf([1, 2, 3, 4, 5])), before = fs.readFileSync(f); const r = run(L, f, {}, null, (k) => (k === 0 ? 10 : k === 1 ? 0 : undefined)); return { ...r, whole: fs.readFileSync(f).equals(before), r1: fs.readFileSync(f, 'utf8').includes('"rid":"r1"') }; };
  const b = pass(LD, 'tree');
  ok(b.threw && b.threw.code === 'ESHORTREAD' && b.whole, `⑬ the pass read 10 bytes, then 0: «not read» — thrown by name, the shard byte for byte (${b.whole}); no hole stepped over`);
  const br = pass(red('release-pass', [PASS]), 'release');
  ok(br.res && br.res.renamed && br.res.skipped === 10 && !br.r1, `⑬ RED CONTROL: the release's pass steps the short count over as a hole — «skipped» ${br.res && br.res.skipped} alone renames a shard with NO repeat, and row r1 is torn away (r1 kept: ${br.r1})`);
  // (3) THE LINE READER (the catch-up's and the hold road's): a zero count before its end throws, never «the end»
  const lf = shardIn(path.join(tmp, 'sr-each'), rowsOf([1, 2, 3])), lsz = fs.statSync(lf).size;
  const each = (L) => { let lines = 0, out = null, threw = null; try { out = plantReads(lf, (k) => (k === 0 ? 0 : undefined), () => L.eachLine(lf, 0, lsz, () => { lines++; })); } catch (e) { threw = e; } return { out, threw, lines }; };
  const c = each(LD), cr = each(red('release-each', [EACH]));
  ok(c.threw && c.threw.code === 'ESHORTREAD' && c.lines === 0, `⑬ eachLine: a zero count before the end it was asked for throws by name (${c.threw && c.threw.code}), no line handed on`);
  ok(!cr.threw && cr.out === 0 && cr.lines === 0, `⑬ RED CONTROL: the release's eachLine answers the place it started (${cr.out}) as «the last whole line» — its caller takes the unread rows for an unfinished tail`);
  // (4) THE ARCHIVE's APPEND: the differing copies are appended WHOLE before the rewrite, or nothing is rewritten
  const arch = (L, tag, { step = undefined, plan = (k) => (k === 0 ? 0 : undefined) } = {}) => {
    const d = path.join(tmp, `sr-arch-${tag}`), f = shardIn(d, rowsOf([1, 2, 3, 4, 5]) + JSON.stringify({ rid: 'r3', ts: FDC_T0 + 3, n: 2 }) + '\n' + JSON.stringify({ rid: 'r2', ts: FDC_T0 + 2, n: 1 }) + '\n');
    const opts = { archiveDir: path.join(d, 'arch'), ...(step ? { step } : {}) }, af = path.join(opts.archiveDir, `usage-ledger-dedup-${path.basename(f).replace(/\.ndjson$/, '')}.ndjson`);
    fs.mkdirSync(opts.archiveDir, { recursive: true }); fs.writeFileSync(af, '{"rid":"r0","ts":1,"n":9}\n');   // an archive that exists: the copies are APPENDED to it (read back from its .part)
    const before = fs.readFileSync(f), r = run(L, f, opts, af + '.part', plan);
    const archived = fs.readFileSync(af, 'utf8'), now = fs.readFileSync(f, 'utf8');
    return { ...r, whole: fs.readFileSync(f).equals(before), archUnchanged: archived === '{"rid":"r0","ts":1,"n":9}\n', partial: archived !== '{"rid":"r0","ts":1,"n":9}\n' && archived.startsWith('{"rid":"r0","ts":1,"n":9}\n'), copyLost: !now.includes('"n":2') && !archived.includes('"n":2'), partGone: !fs.existsSync(af + '.part') };
  };
  const e = arch(LD, 'tree');
  ok(e.threw && e.threw.code === 'ESHORTREAD' && e.whole && e.archUnchanged && e.partGone, `⑬ the archive's copies read back short for their append: thrown by name, the shard byte for byte (${e.whole}), the archive as it was (${e.archUnchanged}), its .part gone`);
  const er = arch(red('release-append', [APPEND]), 'release');
  ok(er.res && er.res.renamed && er.copyLost, `⑬ RED CONTROL: the release's append stops at the zero count, removes the .part and renames — the differing copy is in neither the shard nor the archive (lost: ${er.copyLost})`);
  // (4b) r7436 (1): THE COPY WHOLE OR NOT AT ALL — its append in 16-byte steps, the SECOND read answering nought: the archive cut back to
  // where this copy began (never a partial block, nor a torn line the next run appends again)
  const two = { step: 16, plan: (k) => (k === 1 ? 0 : undefined) };
  const e2 = arch(LD, 'second-tree', two);
  ok(e2.threw && e2.threw.code === 'ESHORTREAD' && e2.whole && e2.archUnchanged && e2.partGone, `⑬ the archive's copies read short at their SECOND step (16-byte steps): thrown by name, the shard byte for byte (${e2.whole}), the archive CUT BACK to its bytes before the copy (${e2.archUnchanged})`);
  const CUTBACK = ['      catch (e) { cut = e; try { fs.ftruncateSync(dst, at); } catch (te) { e.cutBackFailed = (te && te.code) || String(te); } }', '      catch (e) { cut = e; }'];
  const e2r = arch(red('no-cut-back', [CUTBACK]), 'second-red', two);
  ok(e2r.threw && e2r.partial, `⑬ RED CONTROL: an append with no cut-back leaves its first step in the archive — a partial block the next run appends again (partial: ${e2r.partial})`);
  // (5) r7436 (3): THE HOLD ROAD's INLINE INDEX read short: the index dropped and the batch DEFERRED, nothing appended, nothing thrown;
  // the next ingest reads the index whole and appends the batch once
  const holdLeg = async (patch, tag) => {
    const d = path.join(tmp, `sr-hold-${tag}`); fs.mkdirSync(path.join(d, 'usage-history'), { recursive: true });
    fs.writeFileSync(shardOf(d), [1, 2, 3, 4, 5].map((i) => row(i)).join('\n') + '\n');
    const uh = newUh(d), before = fs.readFileSync(shardOf(d));
    if (patch) uh._ingestIndex = patch;
    const warns = [], wo = console.warn; console.warn = (...a) => warns.push(a.join(' '));
    let r1 = null, threw = null;
    try { r1 = plantReads(shardOf(d), (k) => (k === 0 ? 0 : undefined), () => uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 3))); } catch (e) { threw = (e && e.code) || String(e); } finally { console.warn = wo; }
    const mid = fs.readFileSync(shardOf(d)).equals(before);
    const r2 = threw ? null : await uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 3));
    return { r1, threw, mid, r2, said: warns.filter((l) => /ingest index/.test(l)).length };
  };
  const h = await holdLeg(null, 'tree');
  ok(!h.threw && h.r1 && h.r1.deferred === 'ledger-index-loading' && h.r1.appended === 0 && h.mid && h.said === 1 && h.r2 && h.r2.appended === 3,
    `⑬ the hold road's inline index read short: the index DROPPED, the batch DEFERRED (${h.r1 && h.r1.deferred}), nothing appended, said once; the next ingest appends the three (${h.r2 && h.r2.appended})`, h);
  const HOLD_SRC = fs.readFileSync(path.join(REPO, 'src/usage-hold-road.js'), 'utf8');
  const holdRed = MC.load('src/usage-hold-road.js', anchored(HOLD_SRC, /      try \{ ix\.size = this\._readRids\(shard, ix, ix\.size, st\.size\); \} catch \(e\) \{ [^\n]*\n/, '      ix.size = this._readRids(shard, ix, ix.size, st.size);\n', 'test-ledger-dedup-law ⑬ hold road with no catch'), 'hold-no-catch');
  const hr = await holdLeg(holdRed.UsageHoldRoad.prototype._ingestIndex, 'red');
  ok(hr.threw === 'ESHORTREAD', `⑬ RED CONTROL: an inline index read with no catch throws the short read out of the ingest (${hr.threw}) — no defer, the batch's caller gets the throw`, hr);
});

fs.rmSync(tmp, { recursive: true, force: true });   // r7436 (4): after ⑬ too — its legs make their folders under it
console.log('  · ' + legMs.join(' · '));
// ⑭ 主开发 r10917 S1 (lane hub-loop-stalls): R2's LAW ON THE OTHER WRITER — the remote rows' append (the ingest's, and the hold drain's:
// _drainStep appends through _appendRemote) after a torn last line (a kill inside an append) begins with a line end: the fragment stands
// alone, every remote row of the batch is its own line. RED the release's append, straight after the fragment: the first row glued to it
console.log('⑭ r10917 S1 — the remote rows\' append after a torn last line');
await leg('⑭', async () => {
  const { mutantCopies } = await import('./mutant-copy.mjs'), { anchored } = await import('./scratch.mjs');
  const UH_SRC = fs.readFileSync(REPO + '/src/usage-history.js', 'utf8');
  const GLUE = mutantCopies('ldl-remote-glue', REPO).load('src/usage-history.js', anchored(UH_SRC, '      const torn = Number.isFinite(ix.fileSize) && ix.fileSize > ix.size;\n', '      const torn = false;   // RED: the release\'s append, straight after a torn last line\n', 'test-ledger-dedup-law ⑭ the release append'), 'remote-glue').UsageHistory;
  const ROAD = fs.readFileSync(REPO + '/src/usage-hold-road.js', 'utf8');
  const run = async (K, name) => {
    const d = dirOf(name), sh = shardOf(d);
    fs.writeFileSync(sh, Array.from({ length: 10 }, (_, i) => row(i)).join('\n') + '\n' + row(100).slice(0, 40));   // ten rows, then a kill inside an append: its first bytes, no line end
    const uh = new K({ dataDir: d, homeDir: path.join(d, 'home') });
    const [r] = await quiet(() => uh.ingestRemoteEvents('host-m', 'M', batchOf(200, 5)));
    const lines = fs.readFileSync(sh, 'utf8').split('\n'), rids = lines.map((l) => { try { return JSON.parse(l).rid; } catch { return null; } }).filter(Boolean);
    return { appended: r && r.appended, mine: rids.filter((x) => /req_0000020[0-4]$/.test(x)).length, rows: rids.length, unparsed: lines.filter((l) => l && (() => { try { JSON.parse(l); return false; } catch { return true; } })()).length };
  };
  const g = await run(UsageHistory, 'r10917-s1'), x = await run(GLUE, 'r10917-s1-red');
  ok(g.appended === 5 && g.mine === 5 && g.rows === 15 && g.unparsed === 1 && /this\._appendRemote\(\{ \[shard\]: rows \}, \[shard\]\)/.test(ROAD),
    `⑭ a batch of 5 after a torn last line: every one its own line (${g.mine} of 5; the fragment alone, ${g.unparsed} line that does not parse) — the hold drain appends through the same writer`, g);
  ok(x.mine < 5, `⑭ RED (the release's append, straight after the fragment): ${5 - x.mine} remote row(s) glued to it and lost to every reader`, x);
});

// ⑮ B-574d (主开发 r15199 (3), lane bl-accounts): A MACHINE's ROWS ARE APPENDED OFF THE LOOP, IN THEIR SHARD's LANE (src/usage-ledger-dedup.js
// ShardLanes), ANSWERED ONCE LANDED, AND NEVER COUNTED TWICE: (a) no append on the loop, the answer after the sync; (b) two batches of the
// same rows at once; (c) a kill in the middle of an append; (d) a dedup beside an append; (e) a repair's rewrite under an append; (f) a disk
// that does not answer; (g) a reader meanwhile; round 429: (h) one push of 20 chunks; (i) a landing that fails after a hold's read-back; (j) two
// failed appends in a row; (k) rows written whose sync failed; (m) a window sent again in the middle of a drain. Each beside its RED, one line of a copy
console.log('⑮ B-574d — a machine\'s rows appended off the loop, in the shard\'s lane, answered once landed, never twice');
await leg('⑮', async () => {
  const { mutantCopies } = await import('./mutant-copy.mjs'), { anchored } = await import('./scratch.mjs'), { onShardAppend } = await import('./lib/shard-append.mjs');
  const MK = mutantCopies('ldl-append-lanes', REPO), text = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  const LD_SRC = text('src/usage-ledger-dedup.js'), ROAD = text('src/usage-hold-road.js'), UH_SRC = text('src/usage-history.js');
  const lanes = (from, to, tag) => MK.load('src/usage-ledger-dedup.js', anchored(LD_SRC, from, to, tag), tag).ShardLanes;
  const road = (from, to, tag) => MK.load('src/usage-hold-road.js', anchored(ROAD, from, to, tag), tag).UsageHoldRoad.prototype;
  const world = (name, rows = 20) => { const d = dirOf('b574d-' + name), sh = shardOf(d); fs.writeFileSync(sh, Array.from({ length: rows }, (_, i) => row(i)).join('\n') + '\n'); return { d, sh, uh: new UsageHistory0({ dataDir: d, homeDir: path.join(d, 'home') }) }; };   // its own road: an append held for ever is nobody's to settle
  const inFile = (f) => { const ids = []; let torn = 0; for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l) continue; try { ids.push(JSON.parse(l).rid); } catch { torn++; } } return { rows: ids.length, ids: new Set(ids).size, torn }; };
  const gate = () => { const g = {}; g.shut = new Promise((r) => { g.open = r; }); g.here = new Promise((r) => { g.came = r; }); return g; };
  const turns = async (n) => { for (let i = 0; i < n; i++) await tick(); };
  const said = console.warn, log = console.log, heard = []; console.warn = (...a) => heard.push(a.join(' '));
  const mute = async (fn) => { console.log = () => { }; try { return await fn(); } finally { console.log = log; } };
  try {
    // (a) nothing appended on the loop; the answer comes after the rows are written AND synced
    const order = async (Lanes, tag) => {
      const { sh, uh } = world('order-' + tag), seen = []; if (Lanes) uh._lanes = new Lanes();
      const O = fs.promises.open, A = fs.appendFileSync; let onLoop = 0;
      fs.appendFileSync = function (f, ...a) { if (String(f) === sh) onLoop++; return A.call(this, f, ...a); };
      fs.promises.open = async function (f, flags, ...x) { const fh = await O.call(this, f, flags, ...x); if (String(f) === sh && flags === 'a') { const w = fh.appendFile.bind(fh), s = fh.datasync.bind(fh); fh.appendFile = async (t) => { await w(t); seen.push('written'); }; fh.datasync = async () => { await s(); seen.push('synced'); }; } return fh; };
      let r; try { const p = uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); seen.push(p && typeof p.then === 'function' ? 'a promise' : 'an answer'); r = await p; seen.push('answered'); } finally { fs.promises.open = O; fs.appendFileSync = A; }
      return { seen: seen.join(' · '), onLoop, r: r && { appended: r.appended, ack: r.ack }, file: inFile(sh) };
    };
    const NOSYNC = lanes("      await fh.appendFile(cut && cut.at !== st.size && !text.startsWith('\\n') ? '\\n' + text : text);\n      try { await fh.datasync(); } catch (e) {", "      await fh.appendFile(cut && cut.at !== st.size && !text.startsWith('\\n') ? '\\n' + text : text);\n      try { /* RED: written, not synced */ } catch (e) {", 'no-sync');
    const a = await order(null, 'tree'), ar = await order(NOSYNC, 'red');
    ok(a.seen === 'a promise · written · synced · answered' && a.onLoop === 0 && a.r.appended === 5 && a.r.ack === true && a.file.rows === 25, `⑮ (a) 5 rows: «${a.seen}», ${a.onLoop} appends made on the loop`, a);
    ok(ar.seen === 'a promise · written · answered', `⑮ (a) RED (a copy without the sync): «${ar.seen}» — acked before the disk has them`, ar);

    // (b) the same rows in two batches at once, the first one's bytes on disk before it is told: once in the file, once in the index
    const twice = async (P, tag) => {
      const { sh, uh } = world('twice-' + tag), g = gate(); if (P) uh._ingestIndex = P._ingestIndex;
      const undo = onShardAppend(async (f, t, write) => { await write(t); g.came(); await g.shut; });
      let x, y; try { const p = uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); await g.here; const q = uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); await turns(5); g.open(); [x, y] = await Promise.all([p, q]); } finally { undo(); }
      const ix = uh._ingestIx.get(sh);
      return { first: [x.appended, x.duplicates], second: [y.appended, y.duplicates], file: inFile(sh), index: [ix.rows, ix.rids.size] };
    };
    const EAGER = road("    if (ix.appending) return true;", "    // RED: the index read while its own rows are on their way\n    if (false) return true;", 'index-read-in-flight');
    const b = await twice(null, 'tree'), br = await twice(EAGER, 'red');
    ok(b.first.join() === '5,0' && b.second.join() === '0,5' && b.file.rows === 25 && b.file.ids === 25 && b.index.join() === '25,25', `⑮ (b) two batches of the same 5 rows at once: ${b.file.rows} rows of ${b.file.ids} requests in the file, the second batch's ${b.second[1]} are duplicates, the index counts ${b.index[0]} rows for ${b.index[1]} ids`, b);
    ok(br.index[0] > br.index[1] && br.file.rows === 25, `⑮ (b) RED (a copy that reads the index while its rows are on their way): ${br.index[0]} rows counted for ${br.index[1]} ids — a month that can pause «ratio» when it is not`, br);

    // (c) a kill in the middle of an append: the next life takes the batch again — every request once, the half row alone
    {
      const { d, sh, uh } = world('kill'), g = gate();
      const undo = onShardAppend(async (f, t, write) => { await write(t.slice(0, Math.floor(t.length / 2))); g.came(); return new Promise(() => { }); });
      let answered = false; try { Promise.resolve(uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5))).then(() => { answered = true; }, () => { answered = true; }); await g.here; await turns(5); } finally { undo(); }
      const cut = inFile(sh), next = new UsageHistory0({ dataDir: d, homeDir: path.join(d, 'home') }), r = await next.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)), after = inFile(sh);
      ok(!answered && cut.torn === 1 && cut.rows === 22 && r.duplicates === 2 && r.appended === 3 && after.rows === 25 && after.ids === 25 && after.torn === 1, `⑮ (c) a kill with 2 rows and a half of 5 on disk (never answered): the next life appends the ${r.appended} that are missing, the ${r.duplicates} there are duplicates — ${after.rows} rows of ${after.ids} requests, the half row alone`, { cut, r, after });
    }

    // (d) the dedup's last step waits for the append in flight: it finds the rows, and renames nothing away from them
    const beside = async (Lanes, turn, tag) => {
      const { sh, uh } = world('beside-' + tag), g = gate(); if (Lanes) uh._lanes = new Lanes(); let writes = 0;
      fs.appendFileSync(sh, Array.from({ length: 20 }, (_, i) => row(i)).join('\n') + '\n');   // every row twice: something to remove
      if (!turn) uh.dedupShard = road(', turn: () => this._lanes.turn(file) })', ' })', 'no-turn-' + tag).dedupShard;
      const ino = fs.statSync(sh).ino, undo = onShardAppend(async (f, t, write) => { if (writes++ === 0) { g.came(); await g.shut; } return write(t); });
      let r, dd, moved; try {
        const p = uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); await g.here;
        const j = mute(() => uh.dedupShard(sh)); for (let i = 0, end = Date.now() + 5000; fs.statSync(sh).ino === ino && (turn ? i < 300 : Date.now() < end); i++) await tick();
        moved = fs.statSync(sh).ino !== ino; g.open(); [r, dd] = await Promise.all([p, j]);
      } finally { undo(); }
      return { moved, writes, r: [r.appended, r.duplicates], removed: dd.removed, renamed: dd.renamed, file: inFile(sh) };
    };
    const BLIND = lanes("      if (!at || at.ino !== st.ino) throw ", "      if (!at) throw ", 'no-inode-look');
    const dn = await beside(null, true, 'tree'), dr = await beside(BLIND, false, 'red');
    ok(!dn.moved && dn.writes === 1 && dn.r.join() === '5,0' && dn.renamed && dn.removed === 20 && dn.file.rows === 25 && dn.file.ids === 25, `⑮ (d) a dedup asked for while an append is in flight waits for it: its rename after the rows (${dn.removed} copies removed, ${dn.file.rows} rows of ${dn.file.ids} requests left)`, dn);
    ok(dr.moved && dr.file.ids === 20, `⑮ (d) RED (a dedup with no turn in the lane, and the append's look at the file's inode cut): renamed under the append — its 5 rows went with the old file (${dr.file.ids} requests left), and they were acked`, dr);

    // (e) a repair renames its rewrite in while an append is in flight (each reads and renames in one step of its own): the rows are judged
    // again against the new file — the two it already holds stay once, the three others land
    const under = async (Lanes, tag) => {
      const { sh, uh } = world('under-' + tag); if (Lanes) uh._lanes = new Lanes(); let writes = 0;
      const undo = onShardAppend(async (f, t, write) => { if (writes++ === 0) { fs.writeFileSync(sh + '.new', fs.readFileSync(sh, 'utf8') + t.split('\n').slice(0, 2).join('\n') + '\n'); fs.renameSync(sh + '.new', sh); } return write(t); });
      let r; try { r = await uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); } finally { undo(); }
      return { writes, r: [r.appended, r.duplicates], file: inFile(sh) };
    };
    const e = await under(null, 'tree'), er = await under(BLIND, 'red');
    ok(e.writes === 2 && e.r.join() === '3,2' && e.file.rows === 25 && e.file.ids === 25, `⑮ (e) a rewrite renamed in under an append: judged again against the new file — ${e.r[0]} appended, ${e.r[1]} there already, ${e.file.rows} rows of ${e.file.ids} requests`, e);
    ok(er.file.ids === 22, `⑮ (e) RED (the append's look at the file's inode cut): ${25 - er.file.ids} rows acked and in no file`, er);

    // (f) the ledger's file does not answer: the batch is answered in its bound, unacked, by name; past the queue's bound the next at once;
    // when it answers, the batches sent again are duplicates
    const hung = async (P, tag, ms = 5000) => {
      const { sh, uh } = world('hung-' + tag), g = gate(); uh.holdAnswerMs = 60; uh.holdSlowMs = 20; uh.holdQueueMax = 2; if (P) { uh._landMonths = P._landMonths; uh._ledgerLate = P._ledgerLate; }
      const undo = onShardAppend(async (f, t, write) => { await g.shut; return write(t); }), out = {};
      const within = (p, ms) => Promise.race([p, new Promise((res) => setTimeout(() => res(null), ms))]), noted = () => uh.ingestWaiting().map((w) => `${w.month === MONTH}/${w.why}`).join();
      try {
        const p1 = uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)), p2 = uh.ingestRemoteEvents('host-m', 'M', batchOf(1100, 5));
        await new Promise((res) => setTimeout(res, 40));   // the append at the lane's head has waited past holdSlowMs
        const third = await within(Promise.resolve(uh.ingestRemoteEvents('host-m', 'M', batchOf(1200, 5))), 40), [r1, r2] = await Promise.all([within(p1, ms), within(p2, ms)]), errOf = (r) => (r ? [r.ack, (r.holdFailed || []).map((x) => x.error).join(), r.retryAfter > 0].join('/') : 'no answer');
        Object.assign(out, { first: errOf(r1), second: errOf(r2), third: errOf(third), depth: uh._lanes.depth(sh), waited: inFile(sh).rows, noted: noted() });
        g.open(); await Promise.all([p1, p2]); for (const end = Date.now() + 5000; uh._lanes.depth(sh) && Date.now() < end;) await tick();
        await turns(2); out.landed = noted();   // the first two are in; the refused batch's rows are still to come
        const again = await uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5) + batchOf(1100, 5)); Object.assign(out, { taken: noted(), again: [again.ack, again.appended, again.duplicates].join('/'), file: inFile(sh) });
      } finally { g.open(); undo(); }
      return out;
    };
    const h0 = heard.length, f = await hung(null, 'tree'), late = heard.slice(h0).filter((l) => /are not recorded yet \(ledger-/.test(l)).length;
    ok(f.first === 'false/ledger-slow/true' && f.second === 'false/ledger-slow/true' && f.third === 'false/ledger-busy/true' && f.depth === 2 && f.waited === 20 && late === 2, `⑮ (f) a disk that does not answer: the batch is answered in its bound, unacked (${f.first}); with ${f.depth} appends in the lane and the first of them waiting too long the next is refused at once (${f.third}); each said once (${late})`, { f, late });
    ok(f.again === 'true/0/10' && f.file.rows === 30 && f.file.ids === 30, `⑮ (f) …when it answers, the rows land, and the two batches sent again are ${f.again.split('/')[2]} duplicates — ${f.file.rows} rows of ${f.file.ids} requests`, f);
    ok(f.noted === 'true/disk' && f.landed === 'true/disk' && f.taken === '', `⑮ (f) round 429 e: the Usage window says the month waits for the disk («${f.noted}») — and still does when the first two are in, for the refused rows are not («${f.landed}»); no more once the machine's next batch is («${f.taken}»)`, f);
    const fm = await hung(road("    this._waitNote(b.hostId, b.hostName, shard, 'disk', code);", '    // RED: no word to the window', 'no-note'), 'mute');
    ok(fm.noted === '' && fm.third === 'false/ledger-busy/true', '⑮ (f) RED (no word where the month is refused): the window shows a smaller number and says nothing', fm);
    const fr = await hung(road('    return Promise.race([land, late]).finally(() => clearTimeout(t));', '    return land.finally(() => clearTimeout(t));', 'no-bound'), 'red', 400);
    ok(fr.first === 'no answer', `⑮ (f) RED (the landing without its bound): ${fr.first} in 0.4 s (its bound 0.06 s) — a machine's push waits for the disk for ever`, fr);

    // (g) a reader while the append is half written: the rows before it, never a part of it; all of them once it landed
    const reader = async (UH, tag) => {
      const { d, sh } = world('reader-' + tag), g = gate(), uh = new UH({ dataDir: d, homeDir: path.join(d, 'home') }), n = () => { if (uh._evCache) uh._evCache.checkedAt = 0; uh._loadEvents(); return uh._evCache.events.length + uh._evCache.cold.n; };
      const before = n(), undo = onShardAppend(async (f, t, write) => { const at = Math.floor(t.length / 2); await write(t.slice(0, at)); g.came(); await g.shut; return write(t.slice(at)); });
      let half; try { const p = uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); await g.here; half = n(); g.open(); await p; } finally { undo(); }
      return { before, half, after: n(), file: inFile(sh).rows };
    };
    const HALF = MK.load('src/usage-history.js', anchored(UH_SRC, 'flying = this._lanes ? this._lanes.before(fn) : undefined;', 'flying = undefined;', 'the reader knows of no append in flight'), 'half-read').UsageHistory;
    const k = await reader(UsageHistory0, 'tree'), kr = await reader(HALF, 'red');
    ok(k.before === 20 && k.half === 20 && k.after === 25 && k.file === 25, `⑮ (g) a reader in the middle of an append: ${k.half} rows — the ledger before it — and ${k.after} once it landed`, k);
    ok(kr.half > 20 && kr.half < 25, `⑮ (g) RED (a reader that knows of no append in flight): ${kr.half} rows, a part of the batch`, kr);

    // (h) round 429 a: one push of a machine — 20 chunks of one month in ONE turn, on a disk that is well: a deep lane is no slow disk
    const push = async (P, tag) => {
      const { sh, uh } = world('push-' + tag); if (P) uh._ingestPass = P._ingestPass;
      const rs = await Promise.all(Array.from({ length: 20 }, (_, i) => uh.ingestRemoteEvents('host-m', 'M', batchOf(2000 + i * 5, 5))));
      return { acked: rs.filter((r) => r && r.ack === true).length, refused: rs.filter((r) => r && (r.holdFailed || []).some((x) => x.error === 'ledger-busy')).length, waiting: uh.ingestWaiting().length, file: inFile(sh) };
    };
    const COUNT = road(' && this._lanes.headMs(shard) > (this.holdSlowMs || HOLD_SLOW_MS)) {', ') {', 'bare-count');
    const p = await push(null, 'tree'), pr = await push(COUNT, 'red');
    ok(p.acked === 20 && p.refused === 0 && p.waiting === 0 && p.file.rows === 120 && p.file.ids === 120, `⑮ (h) 20 chunks of one month in one turn: all ${p.acked} acked at the first push, each row once (${p.file.rows} rows of ${p.file.ids} requests), nothing said as waiting`, p);
    ok(pr.refused === 12 && pr.acked === 8, `⑮ (h) RED (the bare count): ${pr.refused} of the 20 refused on a disk that is well — the push unacked, and sent again whole`, pr);

    // (i) round 429 b: a month waits for its hold's read-back while the batch's other month lands; the landing FAILS after the read-back
    // ended — the wait is given back once
    const back = async (P, tag) => {
      const { d, uh } = world('back-' + tag), g = gate(), load = gate(); if (P) uh._loadsBounded = P._loadsBounded;
      const at = Date.UTC(Number(MONTH.slice(0, 4)), Number(MONTH.slice(5, 7)) - 1, 0, 12), other = path.join(d, 'usage-history', `events-${new Date(at).toISOString().slice(0, 7)}.ndjson`);   // the month before: its hold is being read back
      const h = { waiting: 0, pending: 0, waitEnds: [], loading: load.shut.then(() => { h.loading = null; }) }; uh._holds.set(uh._holdKey(other, 'host-m'), h);
      const undo = onShardAppend(async () => { g.came(); await g.shut; throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' }); });
      let code = null, during, after; try {
        const q = uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5) + JSON.stringify({ ...JSON.parse(remote(3000)), ts: at }) + '\n'); await g.here; during = h.waiting;
        load.open(); await turns(5); after = h.waiting; g.open(); try { await q; } catch (e) { code = e && e.code; }
      } finally { undo(); }
      return { code, during, after, end: h.waiting, ends: h.waitEnds.length };
    };
    const COPY = road('this._unwait(waits); });   //', 'this._unwait(waits.slice()); });   //', 'a-copy-emptied');
    const w = await back(null, 'tree'), wr = await back(COPY, 'red');
    ok(w.code === 'ENOSPC' && w.during === 1 && w.after === 0 && w.end === 0 && w.ends === 0, `⑮ (i) one batch waits for the hold (${w.during}), the read-back ends (${w.after}), then the other month's landing fails (${w.code}): ${w.end} waiting`, w);
    ok(wr.end === -1, `⑮ (i) RED (a copy of the batch's list emptied): given back twice — ${wr.end} batches waiting, a hold that takes one too many for ever`, wr);

    // (j) round 429 c: an append cut in the middle of a row, then one that fails with nothing written: the third still begins with a line end
    const twoFail = async (Lanes, tag) => {
      const { sh } = world('two-fail-' + tag), L = new (Lanes || LD.ShardLanes)(), codes = []; let n = 0;
      const undo = onShardAppend(async (f, t, write) => { n++; if (n === 1) await write(t.slice(0, 40)); if (n < 3) throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' }); return write(t); });
      try { for (const i of [500, 501, 502]) { try { await L.run(sh, () => L.append(sh, { name: 'usage-shards.write', text: row(i) + '\n' })); codes.push('landed'); } catch (e) { codes.push(e && e.code); } } } finally { undo(); }
      return { codes: codes.join(), file: inFile(sh) };
    };
    const MOVED = lanes('if (cut) cut.owed = true; else this._cut.set(k, { at: st.size, owed: true });', 'this._cut.set(k, { at: st.size, owed: true });', 'the-mark-moved');
    const t2 = await twoFail(null, 'tree'), tr = await twoFail(MOVED, 'red');
    ok(t2.codes === 'ENOSPC,ENOSPC,landed' && t2.file.rows === 21 && t2.file.torn === 1, `⑮ (j) two appends failed in a row (${t2.codes}): the third's row is its own line (${t2.file.rows} rows, the half one alone)`, t2);
    ok(tr.codes === 'ENOSPC,ENOSPC,landed' && tr.file.rows === 20, `⑮ (j) RED (the mark moved by the second failure): the row landed glued to the half one — ${tr.file.rows} rows, acked and lost to every reader`, tr);

    // (k) round 429 d: rows written whose SYNC failed: the batch sent again finds them there — synced once before it is acked
    const owed = async (Lanes, tag) => {
      const { sh, uh } = world('owed-' + tag), O = fs.promises.open, seen = []; if (Lanes) uh._lanes = new Lanes(); let syncs = 0, first = null, again, third, vouched;
      fs.promises.open = async function (f, flags, ...x) { const fh = await O.call(this, f, flags, ...x); if (String(f) === sh && flags === 'a') { const s = fh.datasync.bind(fh); fh.datasync = async () => { if (++syncs === 1) throw Object.assign(new Error('EIO: i/o error, fdatasync'), { code: 'EIO' }); await s(); seen.push('synced'); }; } return fh; };
      try {
        try { await uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); } catch (e) { first = e && e.code; }
        vouched = !uh._lanes.owes(sh);
        again = await uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); seen.push('acked'); third = await uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5));
      } finally { fs.promises.open = O; }
      return { first, vouched, again: [again.ack, again.appended, again.duplicates].join('/'), third: [third.ack, third.appended, third.duplicates].join('/'), seen: seen.join(' · '), file: inFile(sh) };
    };
    const UNASKED = lanes('const cut = this._cut.get(path.basename(shard)); if (!cut || !cut.owed) return;', 'const cut = this._cut.get(path.basename(shard)); if (cut || !cut) return;', 'never-settled');
    const o = await owed(null, 'tree'), or = await owed(UNASKED, 'red');
    ok(o.first === 'EIO' && o.vouched === false && o.again === 'true/0/5' && o.third === 'true/0/5' && o.seen === 'synced · acked' && o.file.rows === 25 && o.file.ids === 25, `⑮ (k) the first batch written, its sync failed (${o.first}, unacked); sent again it is ${o.again.split('/')[2]} duplicates, and «${o.seen}» — once: a third time asks for no sync`, o);
    ok(or.again === 'true/0/5' && or.seen === 'acked', `⑮ (k) RED (nothing synced before the duplicates are answered): «${or.seen}» — the device lets go of rows no disk was asked to keep`, or);

    // (l) HALF A ROW HOLDS NO REQUEST (the first gate's find, test-usage-commit-slices ⑯): an append cut short and then given a line end left
    // the first bytes of a row — its id read there, the whole row sent again was «a duplicate», and a dedup pass took it out: in no reader's sum
    const halfRow = (L, tag) => {
      const { d, sh } = world('half-row-' + tag), whole = row(700), half = whole.slice(0, whole.length >> 1), at = (s) => L.ridAt(Buffer.from(s), 0, Buffer.byteLength(s));
      fs.appendFileSync(sh, half + '\n' + whole + '\n');
      L.runNow(L.dedupSteps(sh, { archiveDir: path.join(d, 'archive') }));
      return { half: at(half), whole: at(whole) === JSON.parse(whole).rid, file: inFile(sh) };
    };
    const ANYHEAD = MK.load('src/usage-ledger-dedup.js', anchored(LD_SRC, 'if (buf[b - 1] === 125 && b - a > RID_HEAD.length', 'if (b - a > RID_HEAD.length', 'any-head'), 'any-head');
    const hr = halfRow(LD, 'tree'), hrR = halfRow(ANYHEAD, 'red');
    ok(hr.half === null && hr.whole && hr.file.ids === 21 && hr.file.torn === 1, `⑮ (l) half a row with a line end holds no request: the whole one after it stays through a dedup pass (${hr.file.ids} requests)`, hr);
    ok(hrR.half !== null && hrR.file.ids === 20, `⑮ (l) RED (a row read by its first key alone): the half one holds the request and the whole one is taken out — ${hrR.file.ids} requests, one lost to every reader`, hrR);

    // (m) the slow suite's find (test-ledger-whole-law ⑲ (2)): a window sent again while a drained segment's rows are written and not yet synced.
    // What the ledger has is asked when their turn comes, after the drain's step landed — none is held a second time
    const midDrain = async (P, tag) => {
      const { sh, uh } = world('mid-drain-' + tag), g = gate(); if (P) uh._holdRows = P._holdRows;
      uh.shapeMaxBytes = 1024; uh.dedupShard = (f) => { const p = new Promise(() => { }); uh._dedupJobs.set(f, p); return p; };   // out of shape by its size, its dedup never at an end
      const was = await uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); await uh.holdsSettled();
      uh._ingestIndex(sh); uh.shapeMaxBytes = 2 ** 31;   // back in shape: the next batch starts the drain, its own row behind the held ones
      const undo = onShardAppend(async (f, t, write) => { await write(t); g.came(); await g.shut; });
      let again; try {
        const p = uh.ingestRemoteEvents('host-m', 'M', batchOf(2000, 1)); await g.here;
        const q = uh.ingestRemoteEvents('host-m', 'M', batchOf(1000, 5)); await turns(5); g.open(); [, again] = await Promise.all([p, q]); await uh.holdsSettled();
      } finally { undo(); }
      return { was: was.held, again: [again.held, again.duplicates].join('/'), file: inFile(sh) };
    };
    const EARLY = MK.load('src/usage-hold-road.js', anchored(anchored(ROAD, '    const once = () => this._holdJob(h, async () => {', '    const told = this._ledgerHas(h, opts.size);   // RED: asked when the rows arrive\n    const once = () => this._holdJob(h, async () => {', 'asked-early'), 'this._holdAppend(h, rows, this._ledgerHas(h, opts.size))', 'this._holdAppend(h, rows, told)', 'asked-early'), 'asked-early').UsageHoldRoad.prototype;
    const md = await mute(() => midDrain(null, 'tree')), mdR = await mute(() => midDrain(EARLY, 'red'));
    ok(md.was === 5 && md.again === '0/5' && md.file.rows === 26 && md.file.ids === 26, `⑮ (m) ${md.was} held rows on their way to the ledger, sent again before the sync: ${md.again.split('/')[1]} duplicates, ${md.again.split('/')[0]} held a second time; ${md.file.rows} rows of ${md.file.ids} requests in the file`, md);
    ok(mdR.again === '5/0' && mdR.file.ids === 26, `⑮ (m) RED (a copy that asks when the rows arrive): ${mdR.again.split('/')[0]} rows the ledger has are held a second time, in the room the hold keeps for others`, mdR);
  } finally { console.warn = said; console.log = log; }
});

fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
