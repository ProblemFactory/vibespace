#!/usr/bin/env node
// test-usage-copy-writes — TWO USAGE COPIES WRITTEN OFF THE LOOP (B-360d part 3 U2, 主开发 r1444 / r1459).
//  ① THE READING ARCHIVE'S ROLL IS A RENAME (src/archive-roll.js): past its bound the live archive is renamed to a per-day
//     shard — nothing read or rewritten on the loop; a shard that exists is never written over (the next number); the bytes
//     move whole. RED: the release's roll planted back (a whole read, an append, an empty write).
//  ② EVERY REFUSED READING GOES THROUGH ITS ONE APPENDER (B-574d, 主开发 r15071): the pool engine's one door and the /usage panel's one
//     site hand their rows over (pin); no synchronous call on the loop; on disk in order; past 5 MB the file is renamed after the
//     landing that met it and the next row begins the new one; a storage that does not answer holds at most 4 MB of rows, the oldest
//     dropped, counted and said once (主开发 r15162 (d)). RED: the release's append at the call; every row kept.
//  ②b THE MOVED WINDOWS' ARCHIVE (B-574d, 主开发 r15199 (3)): a value about to be written over (a moved window's stamp, a replaced legacy one,
//     the standing repair's) goes through the same appender's own door, archiveMove — off the loop, the writer's next write, never dropped
//     at the queue's bound, the file never rolled. RED: a copy that rolls it; one that queues it as a refused reading.
//  ③ data/usage-cache.json (a DERIVED copy: the boot's seed of the machine login's reading) is written by the STORE WRITER:
//     the REAL setupUsage's first ingestion makes no synchronous write of it, and the bytes it lands are the release's
//     (`{claude}` pretty-printed). RED: the release's writeUsageCache planted back (a write and a rename on the loop).
//  ④ ITS OTHER WRITER, the identity repair (src/reading-repair.js repairGlobalFile), judges the copy MEMORY holds: a write
//     still owed lands first. RED: the repair without that flush judges the stale disk.
//  ⑤ ITS RELOAD (reloadRateLimitCache: the boot's, the hourly and the person's identity repair call it) keeps memory while a
//     write of the copy is OWED (r2335): the owed write lands the newer reading, never the older file's. The folder no longer
//     holding the reading stands in for the active poll's road (its reading lives in memory and this copy alone). RED: the
//     release's reload reads the older file over memory and the owed write lands it.
//  ⑥ A REPAIR'S VERDICT OUTRANKS MEMORY (r2430): when the identity repair REPLACED or EMPTIED the machine login's reading in the
//     folder (its report's row for __global__), the reload takes the folder's own state for it — the repaired reading, or none —
//     whatever the times say, and the copy (the boot's seed) follows ({ claude: null } for none); with no such verdict nothing
//     moves. The repair's write is the product's own road (the file, then the write path's notice with replace). RED: the reload
//     without the verdict keeps the reading the repair judged another account's.
//  ⑦ r2933: AFTER A VERDICT NO READER OF THAT MEMORY HOLDS THE JUDGED READING — a LINKED account with no dated file of its own
//     (the same-account merge put the judged reading on its row): replaced, emptied and stripped — the judged reading on neither
//     row and not in the copy, nor after a restart from that copy. RED: today's reload (the linked row kept: the merge puts it back).
//     PIN: the three callers hand their report.
//  ⑧ r3016: A VERDICT IS NEVER LOST — (a) the folder's reader HELD (its next refresh refused by a placed EIO) with a kept reply:
//     replaced and emptied are applied from that reply; (b) NO reply at all (the first read refused): the verdict is kept and
//     applied ONCE at the first reply (a later reply's older file is not taken). RED: today's guard (a0a7ce7d9: the verdict only
//     while the reader is not held). (c) AT A START THE COPY IS JUDGED: a copy holding the judged reading (a kill before its write
//     landed) beside the folder's file the repair stamped (repairedAt) is not taken — replaced, emptied, and with no reply at the
//     start (the first reply judges it); a copy reading fetched after the stamp is taken as before. RED: the start without its
//     judge. PIN: the identity repair stamps its instant. (d) THE LINKED ROW ITSELF: an OLDER judged reading under another time
//     (left there by a pass that could not decide the link) leaves at the verdict. RED: the drop by an equal time alone.
//     The copy lands through the store writer (no synchronous flush at a verdict: the census row left with it).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ROOT = scratch('usage-copy-writes');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker();
const M = mutantCopies('usage-copy-writes', REPO);
const quiet = async (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; try { return await fn(); } finally { [console.log, console.warn, console.error] = o; } };

// THE COUNTER: every synchronous fs call on a path under `dir`, by name
const CALLS = ['statSync', 'existsSync', 'readFileSync', 'openSync', 'readSync', 'appendFileSync', 'writeFileSync', 'renameSync', 'mkdirSync', 'copyFileSync', 'truncateSync'];
async function counting(dir, fn) {
  const real = {}, seen = [];
  for (const k of CALLS) { real[k] = fs[k]; fs[k] = function (p0, ...a) { if (typeof p0 === 'string' && path.resolve(p0).startsWith(dir)) seen.push(k); return real[k].call(this, p0, ...a); }; }
  try { await fn(); } finally { for (const k of CALLS) fs[k] = real[k]; }
  return seen;
}
const n = (calls, k) => calls.filter((c) => c === k).length;

// ═══ ① the roll by rename ═══
console.log('— ① the reading archive\'s roll is a rename');
const ROLL_SRC = fs.readFileSync(path.join(REPO, 'src/archive-roll.js'), 'utf8');
const AR = require(path.join(REPO, 'src/archive-roll.js'));
const MB5 = 5 * 1024 * 1024;
const T = Date.parse('2026-11-21T12:00:00Z');
const rollWorld = () => { const dir = fs.mkdtempSync(path.join(ROOT, 'arch-')), f = path.join(dir, 'readings-window-mismatch.ndjson'); fs.writeFileSync(f, Buffer.alloc(MB5 + 17, 0x61)); return { dir, f }; };
{
  const { dir, f } = rollWorld();
  const before = fs.readFileSync(f);
  let shard = null;
  const ino = fs.statSync(f).ino;
  const calls = await counting(dir, async () => { shard = await AR.rollIfOver(f, MB5, { now: T }); });
  const want = path.join(dir, 'readings-window-mismatch-20261121.ndjson');
  ok(shard === want && !fs.existsSync(f) && fs.readFileSync(want).equals(before) && fs.statSync(want).ino === ino && calls.length === 0, `① past 5 MB the live archive is RENAMED to its day's shard, its bytes whole (the same file under the shard's name) — ${calls.length} synchronous calls on the loop`, { shard, calls });
  fs.writeFileSync(f, Buffer.alloc(MB5 + 3, 0x62));
  const shard2 = await AR.rollIfOver(f, MB5, { now: T });
  ok(shard2 === path.join(dir, 'readings-window-mismatch-20261121-2.ndjson') && fs.readFileSync(want).equals(before) && fs.statSync(shard2).size === MB5 + 3, '① a second roll the same day takes the next number: the first shard is never written over');
  fs.writeFileSync(f, 'a line\n');
  const under = await AR.rollIfOver(f, MB5, { now: T }), none = await AR.rollIfOver(path.join(dir, 'none.ndjson'), MB5);
  ok(under === null && fs.readFileSync(f, 'utf8') === 'a line\n' && none === null, '① under the bound, or no file: nothing moves');
  // a name that cannot be asked about is not a free one: nothing is renamed over it
  const f2 = path.join(dir, 'other.ndjson'); fs.writeFileSync(f2, Buffer.alloc(MB5 + 1, 0x63));
  const stat0 = fs.promises.stat; let refused = null;
  fs.promises.stat = function (p, ...a) { return String(p).endsWith('other-20261121.ndjson') ? Promise.reject(Object.assign(new Error('refused'), { code: 'EIO' })) : stat0.call(this, p, ...a); };
  try { await AR.rollIfOver(f2, MB5, { now: T }); } catch (e) { refused = e.code; } finally { fs.promises.stat = stat0; }
  ok(refused === 'EIO' && fs.statSync(f2).size === MB5 + 1, '① a shard\'s name the storage does not answer for is not taken as free: the live file stays', refused);
}
{
  // RED: the release's roll planted back in a copy — a whole read, an append of those bytes, an empty write
  const rel = M.load('src/archive-roll.js', anchored(ROLL_SRC, '    await fs.promises.rename(file, shard);\n', "    fs.appendFileSync(`${base}.ndjson`, fs.readFileSync(file)); fs.writeFileSync(file, '');\n", 'the release roll'), 'release-roll');
  const { dir, f } = rollWorld();
  const calls = await counting(dir, () => rel.rollIfOver(f, MB5, { now: T }));
  ok(n(calls, 'readFileSync') === 1 && n(calls, 'appendFileSync') === 1 && n(calls, 'writeFileSync') >= 1, `① RED CONTROL the release's roll: a whole read, an append and an empty write on the loop (${calls.join(' + ')})`, calls);
}
// ═══ ② one appender, off the loop, and the roll after a landing ═══
console.log('\n— ② every refused reading goes through the archive\'s ONE appender, off the loop');
{
  const eng = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8'), routes = fs.readFileSync(path.join(REPO, 'src/usage-routes.js'), 'utf8');
  const own = (src) => src.split('\n').filter((l) => /READING_ARCHIVE/.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => l.trim());
  const e = own(eng), r = own(routes);
  ok(e.length === 2 && e[0].startsWith('const READING_ARCHIVE = ') && e[1] === "function appendReadingArchive(row) { require('../archive-roll.js').archiveReading(READING_ARCHIVE, row); }"
    && r.length === 2 && r[0].startsWith('const READING_ARCHIVE = ') && r[1].startsWith('archiveReading(READING_ARCHIVE, { key, sid: null, what: \'panel-identity\''), '② the pool engine names the archive at its one door, the /usage panel at its one site: neither writes it itself', { e, r });
  const until = async (is, ms = 5000) => { const end = Date.now() + ms; while (!is() && Date.now() < end) await new Promise((res) => setTimeout(res, 5)); return !!is(); };
  const idsOf = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l).key); } catch { return null; } };
  const day = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const dir = path.join(fs.mkdtempSync(path.join(ROOT, 'app-')), 'archive'), f = path.join(dir, 'readings-window-mismatch.ndjson');   // no folder yet: made on the writer's thread
  const calls = await counting(path.dirname(dir), () => { for (const k of ['k1', 'k2', 'k3']) AR.archiveReading(f, { key: k, sid: null, what: 'x' }); });
  const landed = await AR.settled(f), rows = fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  ok(calls.length === 0 && landed === true && JSON.stringify(rows.map((x) => x.key)) === '["k1","k2","k3"]' && rows.every((x) => Object.keys(x).slice(0, 2).join() === 'at,store' && x.store === 'usage-cache' && x.at > 0), `② three rows: ${calls.length} synchronous calls on the loop, on disk in order once the archive is settled, each a row of the release's shape`, { calls, rows });
  // THE ROLL: a live file past 5 MB is renamed after the landing that met it — that row in the shard, the next one begins the new file
  const { dir: dR, f: fR } = rollWorld(); fs.appendFileSync(fR, '\n');
  const d0 = day();
  const callsR = await counting(dR, async () => { AR.archiveReading(fR, { key: 'r1' }); await AR.settled(fR); });
  const rolled = await until(() => !fs.existsSync(fR)), shards = fs.readdirSync(dR);
  AR.archiveReading(fR, { key: 'r2' }); await AR.settled(fR);
  ok(callsR.length === 0 && rolled && shards.length === 1 && [d0, day()].some((x) => shards[0] === `readings-window-mismatch-${x}.ndjson`) && fs.statSync(path.join(dR, shards[0])).size > MB5 + 17 && JSON.stringify(idsOf(path.join(dR, shards[0]))) === '["r1"]' && JSON.stringify(idsOf(fR)) === '["r2"]',
    '② past 5 MB the file is renamed to its day\'s shard after the landing that met it, off the loop, and the next row begins the new one', { callsR, shards, live: idsOf(fR) });
  // THE QUEUE'S BOUND (主开发 r15162 (d)): a storage that does not answer and 70 rows of 64 KB — at most QUEUE_MAX stays, the oldest go, counted, said once
  const { QUEUE_MAX } = require(path.join(REPO, 'src/device-audit.js'));
  const bounded = (mod, tag) => {
    const fB = path.join(fs.mkdtempSync(path.join(ROOT, `bound-${tag}-`)), 'readings-window-mismatch.ndjson'), said = [];
    const w = { o: null, dirty(_f, o) { w.o = o; }, durable: async () => false };
    for (let i = 0; i < 70; i++) mod.archiveReading(fB, { key: i, pad: 'x'.repeat(64 * 1024) }, { writer: w, log: (m) => said.push(m) });
    const { append } = w.o.produce(), keys = append.trim().split('\n').map((l) => JSON.parse(l).key), lost = mod.lost(fB).total;
    w.o.onWritten(true);
    return { bytes: Buffer.byteLength(append), first: keys[0], last: keys[keys.length - 1], n: keys.length, lost, drops: said.filter((m) => /oldest unwritten lines are dropped/.test(m)).length, told: said.filter((m) => m.includes(`${lost} lines were dropped`)).length };
  };
  const bd = bounded(AR, 'cure'), KEPT = M.load('src/archive-roll.js', anchored(ROLL_SRC, "store: 'usage-cache', ...row }) + '\\n'); }", "store: 'usage-cache', ...row }) + '\\n', { keep: true }); }", 'every row kept'), 'every-row-kept'), bk = bounded(KEPT, 'red');
  ok(bd.lost > 0 && bd.n + bd.lost === 70 && bd.first === bd.lost && bd.last === 69 && bd.bytes <= QUEUE_MAX && bd.drops === 1 && bd.told === 1, `② a storage that does not answer: ${bd.n} rows wait (${bd.bytes} bytes, the bound ${QUEUE_MAX}), the ${bd.lost} oldest are gone, counted and said once, and the count is told at the landing`, bd);
  ok(bk.lost === 0 && bk.n === 70 && bk.bytes > QUEUE_MAX, `② RED CONTROL every row kept: ${bk.bytes} bytes wait in memory, past the bound`, bk);
  // RED: the release's append at the call — a mkdir and an append on the loop, each row
  const rel = M.load('src/archive-roll.js', anchored(ROLL_SRC, "  try { archiveOf(file, opts).append(JSON.stringify({ at: Date.now(), store: 'usage-cache', ...row }) + '\\n'); }", "  try { fs.mkdirSync(require('path').dirname(file), { recursive: true }); fs.appendFileSync(file, JSON.stringify({ at: Date.now(), store: 'usage-cache', ...row }) + '\\n'); }", 'the release append'), 'release-append');
  const dS = path.join(fs.mkdtempSync(path.join(ROOT, 'app-red-')), 'archive');
  const callsS = await counting(path.dirname(dS), () => { for (const k of ['k1', 'k2', 'k3']) rel.archiveReading(path.join(dS, 'readings-window-mismatch.ndjson'), { key: k }); });
  ok(n(callsS, 'appendFileSync') === 3 && n(callsS, 'mkdirSync') === 3, `② RED CONTROL the release's append: a mkdir and an append on the loop a row (${callsS.join(' + ')})`, callsS);
}
// ═══ ②b the moved windows' archive ═══
console.log('\n— ②b a value about to be written over goes to the moved windows\' archive, off the loop');
{
  const NAME = 'readings-foreign-usage-cache.ndjson', { QUEUE_MAX } = require(path.join(REPO, 'src/device-audit.js'));
  const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), named = (f) => src(f).split('\n').filter((l) => l.includes(NAME) && !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => l.trim());
  const e = named('src/server/usage-pool-engine.js'), r = named('src/usage-routes.js'), q = named('src/reading-repair.js').filter((l) => /archiveMove/.test(l));
  ok(e.length === 1 && e[0].startsWith("require('../archive-roll.js').archiveMove(path.join(rootDir, 'data', 'archive', ") && r.length === 1 && r[0].startsWith("archiveMove(path.join(path.dirname(USAGE_CACHE_DIR), 'archive', ") && q.length === 1 && q[0].startsWith('function _queueMoves(R, archived)'),
    '②b the pool engine and the /usage panel each name it at one site, the archive\'s one door; the standing repair queues through it too', { e, r, q });
  // on the REAL writer: no folder yet, two rows, nothing on the loop; a file past 5 MB takes its row and stays where it is
  const dM = path.join(fs.mkdtempSync(path.join(ROOT, 'moves-')), 'archive'), fM = path.join(dM, NAME);
  const calls = await counting(path.dirname(dM), () => { for (const k of ['m1', 'm2']) AR.archiveMove(fM, { migration: 'window-moved', key: k, was: 1, now: 2 }); });
  const landed = await AR.settled(fM), rows = fs.readFileSync(fM, 'utf8');
  ok(calls.length === 0 && landed === true && rows === ['m1', 'm2'].map((k) => JSON.stringify({ migration: 'window-moved', key: k, was: 1, now: 2 }) + '\n').join(''), `②b two rows: ${calls.length} synchronous calls on the loop, on disk in order, each as its writer gave it`, { calls, rows });
  const big = (mod, tag) => { const d = fs.mkdtempSync(path.join(ROOT, `moves-${tag}-`)), f = path.join(d, NAME); fs.writeFileSync(f, 'a'.repeat(MB5 + 17) + '\n'); mod.archiveMove(f, { key: tag }); return { d, f, done: mod.settled(f) }; };
  const ROLLS = M.load('src/archive-roll.js', anchored(ROLL_SRC, 'roll: path.basename(file) === MOVES ? null : async () =>', 'roll: async () =>', 'this file never rolled'), 'moves-rolled');
  const stays = big(AR, 'cure'); await stays.done;
  const goes = big(ROLLS, 'red'); await goes.done; for (const end = Date.now() + 5000; fs.existsSync(goes.f) && Date.now() < end;) await new Promise((res) => setTimeout(res, 5));
  ok(fs.readdirSync(stays.d).join() === NAME && fs.readFileSync(stays.f, 'utf8').endsWith('\n{"key":"cure"}\n'), '②b past 5 MB it is not rolled: one file, its last row the new one', fs.readdirSync(stays.d));
  ok(!fs.existsSync(goes.f), '②b RED CONTROL (a copy that rolls it as the refused readings\'): the file is renamed away', fs.readdirSync(goes.d));
  // a storage that does not answer: every row waits, past the queue's bound — each is the only copy of what was written over — and is asked for as the next write
  const held = (mod, tag) => {
    const fB = path.join(fs.mkdtempSync(path.join(ROOT, `moves-held-${tag}-`)), NAME), w = { o: null, dirty(_f, o) { w.o = o; }, durable: async () => false };
    for (let i = 0; i < 70; i++) mod.archiveMove(fB, { key: i, pad: 'x'.repeat(64 * 1024) }, { writer: w, log: () => { } });
    const { append } = w.o.produce(); w.o.onWritten(true);
    return { n: append.trim().split('\n').length, bytes: Buffer.byteLength(append), lost: mod.lost(fB).total, urgent: w.o.urgent === true };
  };
  const PACED = M.load('src/archive-roll.js', anchored(ROLL_SRC, "append(JSON.stringify(row) + '\\n', { keep: true, act: true })", "append(JSON.stringify(row) + '\\n')", 'a move kept, and an act'), 'moves-paced');
  const hc = held(AR, 'cure'), hr = held(PACED, 'red');
  ok(hc.n === 70 && hc.lost === 0 && hc.bytes > QUEUE_MAX && hc.urgent, `②b a storage that does not answer: all ${hc.n} rows wait (${hc.bytes} bytes, past the bound ${QUEUE_MAX}), none dropped, asked for as the writer's next write`, hc);
  ok(hr.lost > 0 && !hr.urgent, `②b RED CONTROL (a copy that queues them as the refused readings): ${hr.lost} dropped, and at the writer's pace`, hr);
}
// ═══ ③ data/usage-cache.json through the store writer ═══
console.log('\n— ③ data/usage-cache.json is written by the store writer');
const { storeWriter } = require(path.join(REPO, 'src/store-writer.js'));
const ROUTES_SRC = fs.readFileSync(path.join(REPO, 'src/usage-routes.js'), 'utf8');
const usageWorld = () => {
  const dd = fs.mkdtempSync(path.join(ROOT, 'usage-')), cacheDir = path.join(dd, 'usage-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const g = { fetchedAt: T, source: 'statusline', fiveHour: { utilization: 0.31, resetsAt: Math.floor(T / 1000) + 3600 }, sevenDay: { utilization: 0.12, resetsAt: Math.floor(T / 1000) + 3 * 86400 } };
  fs.writeFileSync(path.join(cacheDir, '__global__.json'), JSON.stringify(g));
  return { dd, cacheDir, file: path.join(dd, 'usage-cache.json'), g };
};
const setup = async (routesMod, w, { more = null, handlers = null } = {}) => {
  const app = { get(p, fn) { if (handlers) handlers['GET ' + p] = fn; }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  const accounts0 = { list: () => ({ accounts: [] }), decisionList: () => ({ accounts: [] }), decisionRowOf: () => null, displayReaderOf: () => null, signinFactsSettled: async () => null, signinFactsNow: async () => null, codexGlobalStatus: () => ({ loggedIn: false, email: null }), subscriptionStatus: () => ({ loggedIn: false, email: null }), subCredsPath: () => path.join(w.dd, 'none', '.credentials.json'), usageToken: () => null };   // + the root's account doors (B-360d accounts list: the decision rows, the sign-in facts' settle)
  const accounts = more ? { ...accounts0, ...more } : accounts0;   // r2933: a leg's own accounts (a linked one)
  const realSetInterval = globalThis.setInterval;
  globalThis.setInterval = () => ({ unref() { }, ref() { } });
  try {
    return await quiet(() => routesMod.setupUsage({
      app, accounts, hosts: { list: () => [] }, usageHistory: null, activeSessions: new Map(), serverSetting: () => false, ensureDir: (x) => fs.mkdirSync(x, { recursive: true }),
      USAGE_CACHE_FILE: w.file, USAGE_CACHE_DIR: w.cacheDir, CODEX_SESSIONS_DIR: path.join(w.dd, 'codex'), META_DIR: path.join(w.dd, 'meta'),
      AVAILABLE_MODELS: { claude: [] }, BUFFERS_DIR: path.join(w.dd, 'buffers'), probeUsageForAccountKey: null, CLAUDE_CMD: '/bin/false',
    }));
  } finally { globalThis.setInterval = realSetInterval; }
};
{
  const w = usageWorld();
  const calls = await counting(w.dd, () => setup(require(path.join(REPO, 'src/usage-routes.js')), w));
  const owed = !!(storeWriter().pending && storeWriter().pending(w.file));
  ok(n(calls, 'writeFileSync') === 0 && n(calls, 'renameSync') === 0, `③ the first ingestion writes no copy on the loop (${n(calls, 'writeFileSync')} writes, ${n(calls, 'renameSync')} renames of it; owed to the writer: ${owed})`, calls);
  storeWriter().flushSync([w.file]);
  let landed = null; try { landed = fs.readFileSync(w.file, 'utf8'); } catch { landed = null; }
  const want = JSON.stringify({ claude: JSON.parse(landed || 'null')?.claude || null }, null, 2);
  ok(landed !== null && landed === want && JSON.parse(landed).claude.fetchedAt === T && JSON.parse(landed).claude.sevenDay.utilization === 0.12, '③ the writer lands the copy the release wrote: `{claude}` pretty-printed, the reading the ingestion took', (landed || '').slice(0, 200));
}
{
  // RED: the release's writeUsageCache planted back in a copy of the routes
  const relBody = "  try {\n    ensureDir(path.dirname(USAGE_CACHE_FILE));\n    const tmpPath = `${USAGE_CACHE_FILE}.tmp`;\n    fs.writeFileSync(tmpPath, JSON.stringify({ claude: _rateLimitCache }, null, 2));\n    fs.renameSync(tmpPath, USAGE_CACHE_FILE);\n  } catch {}\n";   // stale-pins: kept (the release writeUsageCache — the red control's body)
  const cureBody = "  try {\n    require('./store-writer.js').storeWriter().dirty(USAGE_CACHE_FILE, { name: 'usage-cache.write', makeDir: true, produce: () => (_rateLimitCache ? JSON.stringify({ claude: _rateLimitCache }, null, 2) : null) });\n  } catch {}\n";
  const Rel = M.load('src/usage-routes.js', anchored(ROUTES_SRC, cureBody, relBody, 'the release writeUsageCache'), 'release-routes');
  const w = usageWorld();
  const calls = await counting(w.dd, () => setup(Rel, w));
  ok(n(calls, 'writeFileSync') >= 1 && n(calls, 'renameSync') >= 1, `③ RED CONTROL the release's writeUsageCache: the copy written and renamed on the loop (${n(calls, 'writeFileSync')} + ${n(calls, 'renameSync')})`, calls);
}
// ═══ ④ the repair judges the copy memory holds ═══
console.log('\n— ④ the identity repair judges the copy memory holds');
const RR_SRC = fs.readFileSync(path.join(REPO, 'src/reading-repair.js'), 'utf8');
const owedCopy = () => {
  const w = usageWorld();
  storeWriter().dirty(w.file, { name: 'usage-cache.write', makeDir: true, produce: () => JSON.stringify({ claude: w.g }, null, 2) });
  return w;
};
const judge = (mod, w) => mod.repairGlobalFile({ dataDir: w.dd, cacheDir: w.cacheDir, archiveDir: path.join(w.dd, 'archive'), windows: new Map(), accounts: [], id: 'test-u2', now: T });
{
  const w = owedCopy();
  const r = judge(require(path.join(REPO, 'src/reading-repair.js')), w);
  ok(r.state === 'unresolvable' && fs.existsSync(w.file), `④ a copy still owed to the writer lands first: the repair judges it (${r.state}), never the stale disk`, r);
}
{
  const Cut = M.load('src/reading-repair.js', anchored(RR_SRC, "  try { require('./store-writer.js').storeWriter().flushSync([f], { waitedBy: 'the identity repair (usage-cache.json)' }); } catch { }\n", '', 'the repair without its flush'), 'repair-no-flush');
  const w = owedCopy();
  const r = judge(Cut, w);
  ok(r.state === 'absent', `④ RED CONTROL the repair without its flush judges the stale disk: «${r.state}» while memory holds a copy`, r);
  storeWriter().flushSync([w.file]);
}
// ═══ ⑤ the reload keeps memory while a write of the copy is owed (r2335) ═══
console.log('\n— ⑤ the reload keeps memory while a write of the copy is owed');
const UCF = require(path.join(REPO, 'src/usage-cache-folder.js'));
const RELOAD_CURE = "  let owed = false; try { owed = require('./store-writer.js').storeWriter().pending(USAGE_CACHE_FILE); } catch { } if (!owed) seedFromCopy(readUsageCache()); ingestPassiveUsage();\n";
const RELOAD_REL = "  _rateLimitCache = readUsageCache(); ingestPassiveUsage();\n";   // stale-pins: kept (the release reload)
// the folder's reader answers in microtasks (its fsp hook): its fresh read lands before the store writer's next turn, the write stays owed
const nowFsp = { readdir: async (d) => fs.readdirSync(d), readFile: async (f, e) => fs.readFileSync(f, e) };
const reloadWorld = async (routesMod) => {
  const w = usageWorld();
  const older = { ...w.g, fetchedAt: T - 36e5, fiveHour: { ...w.g.fiveHour, utilization: 0.05 } };
  fs.writeFileSync(w.file, JSON.stringify({ claude: older }, null, 2));
  const reader = UCF.forDir(w.cacheDir, { fsp: nowFsp });   // the one reader setupUsage asks for (one per folder)
  const api = await setup(routesMod, w);                       // memory: the folder's newer reading; its copy's write OWED
  fs.rmSync(path.join(w.cacheDir, '__global__.json'));         // the folder no longer holds it: memory and the owed copy alone
  await quiet(() => reader.fresh({ waitMs: 0 }));            // a read that STARTS after the removal (setup's own read is in flight)
  const owed = storeWriter().pending(w.file);
  await quiet(() => api.reloadRateLimitCache());
  storeWriter().flushSync([w.file]);
  let landed = null; try { landed = JSON.parse(fs.readFileSync(w.file, 'utf8')).claude; } catch { landed = null; }
  return { owed, at: landed ? landed.fetchedAt : null, five: landed && landed.fiveHour ? landed.fiveHour.utilization : null };
};
const which = (at) => (at === T ? 'the newer reading' : at === T - 36e5 ? 'the OLDER file' : String(at));
{
  const r = await reloadWorld(require(path.join(REPO, 'src/usage-routes.js')));
  ok(r.owed === true && r.at === T && r.five === 0.31, `⑤ a reload while the copy's write is owed keeps memory: the owed write lands the newer reading (owed: ${r.owed}; landed: ${which(r.at)})`, r);
}
{
  const Rel = M.load('src/usage-routes.js', anchored(ROUTES_SRC, RELOAD_CURE, RELOAD_REL, 'the release reload'), 'release-reload');
  const r = await reloadWorld(Rel);
  ok(r.owed === true && r.at === T - 36e5 && r.five === 0.05, `⑤ RED CONTROL the release's reload reads the older file over memory and the owed write lands it (owed: ${r.owed}; landed: ${which(r.at)})`, r);
}
// ═══ ⑥ a repair's verdict outranks memory (r2430) ═══
console.log('\n— ⑥ a repair\'s verdict for the machine login\'s reading outranks memory');
const UW = require(path.join(REPO, 'src/usage-cache-write.js'));
const VERDICT = "  if (repairedGlobal(rep)) {\n";
const S0 = Math.floor(T / 1000);
const REPAIRED = { fetchedAt: T - 72e5, source: 'statusline', fiveHour: { utilization: 0.07, resetsAt: S0 + 1800 }, sevenDay: { utilization: 0.04, resetsAt: S0 + 5 * 86400 }, repairedBy: 'identity-repair:manual' };
const EMPTIED = { orgUuid: 'org-own', emptiedReason: 'no anchor of the machine login agrees with its API-derived window', repairedBy: 'identity-repair:manual' };
// memory holds the folder's reading (the one the repair judges another account's) and its copy is on disk; then the repair
// writes the folder's file its own way and hands its report to the reload
const verdictWorld = async (routesMod, repaired, cache) => {
  const w = usageWorld();
  const api = await setup(routesMod, w);
  storeWriter().flushSync([w.file]);
  const f = path.join(w.cacheDir, '__global__.json'), text = JSON.stringify(repaired);
  fs.writeFileSync(f, text); UW.noteWritten(f, text, { replace: true });
  await quiet(() => api.reloadRateLimitCache({ identities: [{ key: '__global__', cache }] }));
  storeWriter().flushSync([w.file]);
  let doc = null; try { doc = JSON.parse(fs.readFileSync(w.file, 'utf8')); } catch { doc = null; }
  return { copy: doc ? doc.claude : undefined, at: doc && doc.claude ? doc.claude.fetchedAt : null };
};
const w0g = () => ({ fetchedAt: T, source: 'statusline', fiveHour: { utilization: 0.31, resetsAt: S0 + 3600 } });   // the world's reading, its stamp kept (a strip keeps it)
const said = (r) => (r.copy === null ? 'none' : r.at === T ? 'the reading the repair judged (newer)' : r.at === T - 72e5 ? 'the repaired reading' : String(r.at));
{
  const ROUTES = require(path.join(REPO, 'src/usage-routes.js'));
  const a = await verdictWorld(ROUTES, REPAIRED, 'replaced');
  ok(!!(a.at === T - 72e5 && a.copy && a.copy.sevenDay && a.copy.sevenDay.utilization === 0.04), `⑥ REPLACED: memory takes the repaired reading although it is older, and its copy follows (memory, as its copy lands it: ${said(a)})`, a);
  const b = await verdictWorld(ROUTES, EMPTIED, 'emptied');
  ok(!!(b.copy === null), `⑥ EMPTIED: memory states no reading and its copy says none ({ claude: null }) — a restart seeds nothing back (${said(b)})`, b);
  const st = await verdictWorld(ROUTES, { ...w0g(), sevenDay: { utilization: 0.12, resetsAt: S0 + 3 * 86400 }, repairedBy: 'identity-repair:manual' }, 'stripped');
  ok(!!(st.at === T && st.copy && st.copy.repairedBy === 'identity-repair:manual'), `⑥ STRIPPED (the same stamp, a bucket taken away): memory takes the folder's stripped reading and its copy follows (${said(st)})`, st);
  const c = await verdictWorld(ROUTES, REPAIRED, 'kept');
  ok(!!(c.at === T), `⑥ NO VERDICT for the machine login (kept): nothing moves — memory keeps its newer reading over an older folder one (${said(c)})`, c);
}
{
  const NoVerdict = M.load('src/usage-routes.js', anchored(ROUTES_SRC, VERDICT, '  if (false) {\n', 'the reload without the repair verdict'), 'no-verdict');
  const r = await verdictWorld(NoVerdict, REPAIRED, 'replaced');
  ok(!!(r.at === T), `⑥ RED CONTROL the reload without the verdict: the reading the repair judged another account's stays in memory and in its copy (${said(r)})`, r);
}
// ═══ ⑦ r2933: AFTER A VERDICT NO READER OF THAT MEMORY HOLDS THE JUDGED READING — a LINKED account with no dated file of its own ═══
console.log('\n— ⑦ a linked account with no dated file of its own: the judged reading leaves both rows and the copy');
const X = { id: 'sub-x', name: 'Xavier', email: 'x@example.test', type: 'subscription', backend: 'claude' };
const LINKED = { list: () => ({ accounts: [X] }), decisionList: () => ({ accounts: [X] }), subscriptionStatus: () => ({ loggedIn: true, email: 'x@example.test' }), get: (id) => (id === X.id ? X : null) };
const ALIEN = { name: 'alien', resetsAt: S0 + 2 * 86400 }, OWN = { name: 'own', resetsAt: S0 + 5 * 86400 };
const JUDGED = { fetchedAt: T, source: 'statusline', fiveHour: { utilization: 0.31, resetsAt: S0 + 3600 }, sevenDay: { utilization: 0.12, resetsAt: S0 + 3 * 86400 }, scopedWeekly: [OWN, ALIEN] };
const VERDICTS = { replaced: REPAIRED, emptied: EMPTIED, stripped: { ...JUDGED, scopedWeekly: [OWN], repairedBy: 'identity-repair:manual' } };
const getUsage = async (handlers) => { const res = { body: null, json(b) { this.body = b; return this; }, status() { return this; }, set() { return this; }, send() { return this; }, end() { return this; }, setHeader() { } }; await quiet(() => handlers['GET /api/usage']({ query: {}, headers: {}, params: {} }, res)); return res.body || {}; };
const alien = (x) => JSON.stringify(x || null).includes('"alien"');
const linkedWorld = async (routesMod, cache) => {
  const w = usageWorld();
  const g = path.join(w.cacheDir, '__global__.json');
  fs.writeFileSync(g, JSON.stringify(JUDGED)); UW.noteWritten(g, JSON.stringify(JUDGED), { replace: true });   // the machine login's reading (another account's)
  const h1 = {};
  const api = await setup(routesMod, w, { more: LINKED, handlers: h1 });
  const before = await getUsage(h1);
  storeWriter().flushSync([w.file]);
  const text = JSON.stringify(VERDICTS[cache]);
  fs.writeFileSync(g, text); UW.noteWritten(g, text, { replace: true });   // the identity repair's own write (the folder's file, replace)
  await quiet(() => api.reloadRateLimitCache({ identities: [{ key: '__global__', cache }] }));
  const after = await getUsage(h1);
  storeWriter().flushSync([w.file]);   // every write the reload and its ingestion owe the copy lands before it is read
  let copy = null; try { copy = JSON.parse(fs.readFileSync(w.file, 'utf8')); } catch { copy = null; }
  const h2 = {};
  await setup(routesMod, w, { more: LINKED, handlers: h2 });   // A RESTART from that copy (the same data folder)
  const restart = await getUsage(h2);
  return { before: { login: alien(before.rateLimit), linked: alien(before.accounts && before.accounts[X.id]) }, after: { login: alien(after.rateLimit), linked: alien(after.accounts && after.accounts[X.id]) }, copy: alien(copy), restart: { login: alien(restart.rateLimit), linked: alien(restart.accounts && restart.accounts[X.id]) } };
};
{
  const ROUTES = require(path.join(REPO, 'src/usage-routes.js'));
  for (const cache of ['replaced', 'emptied', 'stripped']) {
    const r = await linkedWorld(ROUTES, cache);
    ok(!!(r.before.login && r.before.linked), `⑦ ${cache.toUpperCase()} — the scene is real: before the repair the judged reading is on the machine login's row AND, through the same-account merge, on the linked account's (${JSON.stringify(r.before)})`, r);
    ok(!!(!r.after.login && !r.after.linked && !r.copy && !r.restart.login && !r.restart.linked), `⑦ ${cache.toUpperCase()}: after the reload the judged reading is on NEITHER row and not in the copy — nor after a restart from that copy (${JSON.stringify({ after: r.after, copy: r.copy, restart: r.restart })})`, r);
  }
  const TodayReload = M.load('src/usage-routes.js', anchored(ROUTES_SRC, '  dropJudged(rep, judged);\n', '', 'today\'s reload (the linked rows kept)'), 'today-reload');
  const red = await linkedWorld(TodayReload, 'replaced');
  ok(!!(red.after.linked && red.after.login && red.copy), `⑦ RED CONTROL today's reload (1de87eff9): the linked row keeps the judged reading and the same-account merge puts it back on the machine login's row and in the copy (${JSON.stringify(red)})`, red);
}
{
  // the three callers hand the reload their report (r2933 lens 3: the hourly and the person's road had no pin)
  const SV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  ok(!!(SV.includes("const rep = await repairIdentityAnchors('boot', { since: settled && settled.since }); usage.reloadRateLimitCache?.(rep);") && SV.includes('if (rep && rep.changed) usage.reloadRateLimitCache?.(rep);') && ROUTES_SRC.includes('  try { reloadRateLimitCache(rep); } catch { }')), 'PIN: the boot\'s, the hourly and the person\'s identity repair each hand their report to the reload');
}
// ═══ ⑧ r3016: A VERDICT IS NEVER LOST; at a start the copy is judged; the linked row itself ═══
console.log('\n— ⑧ a verdict is never lost (held with a kept reply; no reply yet), a start judges the copy, the linked row itself leaves');
const TODAY_GUARD = ['  if (repairedGlobal(rep)) {\n', '  if (repairedGlobal(rep) && !usageFolder.state().held) {\n'];   // stale-pins: kept (a0a7ce7d9's guard — the red control's line)
// THE PLACED REFUSAL: the folder reader's fs.promises readdir answers EIO while `fail.on` (never a mount, never a mode change)
const failingFsp = () => { const fail = { on: false }; return { fail, fsp: { readdir: async (d) => { if (fail.on) throw Object.assign(new Error(`EIO: i/o error, scandir '${d}'`), { code: 'EIO' }); return fs.readdirSync(d); }, readFile: async (f, e) => fs.readFileSync(f, e) } }; };
const readCopy = (w) => { storeWriter().flushSync([w.file]); try { return JSON.parse(fs.readFileSync(w.file, 'utf8')); } catch { return null; } };
const foreign = (x) => /"alien(-old)?"/.test(JSON.stringify(x || null));
const rows = (b) => ({ login: foreign(b.rateLimit), linked: foreign(b.accounts && b.accounts[X.id]) });
const repairWrites = (g, obj) => { const text = JSON.stringify(obj); fs.writeFileSync(g, text); UW.noteWritten(g, text, { replace: true }); };   // the repair's own road: the file, then the write path's notice (replace)
const heldWorld = async (routesMod, cache) => {
  const w = usageWorld(), g = path.join(w.cacheDir, '__global__.json');
  fs.writeFileSync(g, JSON.stringify(JUDGED));
  const { fail, fsp } = failingFsp();
  const reader = UCF.forDir(w.cacheDir, { fsp });   // the one reader setupUsage asks for — its first fill reads the folder
  const h = {};
  const api = await setup(routesMod, w, { more: LINKED, handlers: h });
  const before = rows(await getUsage(h));
  storeWriter().flushSync([w.file]);
  fail.on = true; await quiet(() => reader.fresh({ waitMs: 0 }));   // the next refresh is refused: the reader is HELD, its reply kept
  const held = !!(reader.state().held && reader.reply());
  repairWrites(g, VERDICTS[cache]);   // no stamp on it here: the verdict alone carries it (⑧c judges a stamped one)
  await quiet(() => api.reloadRateLimitCache({ identities: [{ key: '__global__', cache }] }));
  const after = rows(await getUsage(h));
  return { held, before, after, copy: foreign(readCopy(w)) };
};
const noReplyWorld = async (routesMod) => {
  const w = usageWorld(), g = path.join(w.cacheDir, '__global__.json');
  fs.writeFileSync(g, JSON.stringify(JUDGED));
  fs.writeFileSync(w.file, JSON.stringify({ claude: JUDGED }, null, 2));   // the copy, the boot's seed: the judged reading
  const { fail, fsp } = failingFsp();
  fail.on = true;
  const reader = UCF.forDir(w.cacheDir, { fsp, fillSync: false });
  await quiet(() => reader.fresh({ waitMs: 0 }));   // the first read is refused: NO reply at all
  const none = !reader.reply() && !!reader.state().held;
  const h = {};
  const api = await setup(routesMod, w, { more: LINKED, handlers: h });
  const before = rows(await getUsage(h));
  repairWrites(g, REPAIRED);
  await quiet(() => api.reloadRateLimitCache({ identities: [{ key: '__global__', cache: 'replaced' }] }));
  const waiting = rows(await getUsage(h));   // still no reply: nothing is read as «none» — the rows stand until the folder answers
  fail.on = false; await quiet(() => reader.fresh({ waitMs: 0 }));   // the folder answers: its FIRST reply
  const after = rows(await getUsage(h));
  const copy1 = readCopy(w);
  fs.writeFileSync(g, JSON.stringify({ fetchedAt: T - 1e8, source: 'statusline', fiveHour: { utilization: 0.5, resetsAt: S0 + 600 } }));   // an OLDER reading written after it
  await quiet(() => reader.fresh({ waitMs: 0 }));   // a later reply: the plain ingestion
  const copy2 = readCopy(w);
  return { none, before, waiting, after, copy: foreign(copy1), at2: copy2 && copy2.claude ? copy2.claude.fetchedAt : null };
};
{
  const ROUTES = require(path.join(REPO, 'src/usage-routes.js'));
  for (const cache of ['replaced', 'emptied']) {
    const r = await heldWorld(ROUTES, cache);
    ok(!!(r.held && r.before.login && r.before.linked), `⑧a ${cache.toUpperCase()} — the scene is real: the reader is held (a refused refresh) with a reply kept, and the judged reading is on both rows (${JSON.stringify(r)})`, r);
    ok(!!(!r.after.login && !r.after.linked && !r.copy), `⑧a ${cache.toUpperCase()}: WHILE THE READER IS HELD the verdict is applied from the kept reply — the judged reading on neither row and not in the copy (${JSON.stringify({ after: r.after, copy: r.copy })})`, r);
  }
  const r = await noReplyWorld(ROUTES);
  ok(!!(r.none && r.before.login && r.before.linked && r.waiting.login), `⑧b the scene is real: no reply at all (the first read refused), the judged reading on both rows; the verdict waits while none comes (${JSON.stringify({ none: r.none, before: r.before, waiting: r.waiting })})`, r);
  ok(!!(!r.after.login && !r.after.linked && !r.copy), `⑧b NO REPLY YET: the verdict is kept and applied at the FIRST reply — the judged reading on neither row and not in the copy (${JSON.stringify({ after: r.after, copy: r.copy })})`, r);
  ok(r.at2 === T - 72e5, `⑧b …ONCE: a later reply runs the plain ingestion — an older file written after it is not taken (the copy holds ${r.at2 === T - 72e5 ? 'the repaired reading' : String(r.at2)})`, r);
}
{
  const Today = M.load('src/usage-routes.js', anchored(ROUTES_SRC, TODAY_GUARD[0], TODAY_GUARD[1], 'today\'s guard'), 'today-guard');
  const a = await heldWorld(Today, 'replaced');
  ok(!!(a.held && a.after.login && a.after.linked && a.copy), `⑧a RED CONTROL today's guard: while the reader is held the verdict is thrown away — the judged reading stays on both rows and in the copy (${JSON.stringify(a)})`, a);
  const b = await noReplyWorld(Today);
  ok(!!(b.none && b.after.login && b.after.linked && b.copy), `⑧b RED CONTROL today's guard: with no reply the verdict is thrown away — the first reply changes nothing (${JSON.stringify({ after: b.after, copy: b.copy })})`, b);
}
// ⑧c AT A START THE COPY IS JUDGED against the folder's own state (the repair's stamp)
const STAMP = T + 60e3;   // the repair ran a minute after the judged reading was fetched
const LATER = { fetchedAt: STAMP + 30e3, source: 'statusline', fiveHour: { utilization: 0.21, resetsAt: S0 + 3600 }, sevenDay: { utilization: 0.08, resetsAt: S0 + 5 * 86400 } };
const startWorld = async (routesMod, folderFile, { copy = JUDGED, replyAtStart = true } = {}) => {
  const w = usageWorld(), g = path.join(w.cacheDir, '__global__.json');
  fs.writeFileSync(g, JSON.stringify(folderFile));   // the file the repair wrote, its instant on it
  fs.writeFileSync(w.file, JSON.stringify({ claude: copy }, null, 2));   // the copy a kill left behind (the verdict's write never landed)
  let f = null;
  if (!replyAtStart) { f = failingFsp(); f.fail.on = true; f.reader = UCF.forDir(w.cacheDir, { fsp: f.fsp, fillSync: false }); await quiet(() => f.reader.fresh({ waitMs: 0 })); }
  const h = {};
  await setup(routesMod, w, { more: LINKED, handlers: h });   // A START over that data folder
  if (f) { f.fail.on = false; await quiet(() => f.reader.fresh({ waitMs: 0 })); }
  const seen = rows(await getUsage(h));
  const c = readCopy(w);
  return { ...seen, copy: foreign(c), none: !!(c && c.claude === null), at: c && c.claude ? c.claude.fetchedAt : null };
};
{
  const ROUTES = require(path.join(REPO, 'src/usage-routes.js'));
  const a = await startWorld(ROUTES, { ...REPAIRED, repairedAt: STAMP });
  ok(!!(!a.login && !a.linked && !a.copy && a.at === T - 72e5), `⑧c REPLACED: a start does not take a copy reading fetched before the folder's repair stamp — memory, both rows and the copy hold the repaired reading (${JSON.stringify(a)})`, a);
  const b = await startWorld(ROUTES, { ...EMPTIED, repairedAt: STAMP });
  ok(!!(!b.login && !b.linked && b.none), `⑧c EMPTIED: … memory states none and the copy says none (${JSON.stringify(b)})`, b);
  const c = await startWorld(ROUTES, { ...REPAIRED, repairedAt: STAMP }, { replyAtStart: false });
  ok(!!(!c.login && !c.linked && !c.copy && c.at === T - 72e5), `⑧c NO REPLY AT THE START: the first reply judges the copy (${JSON.stringify(c)})`, c);
  const d = await startWorld(ROUTES, { ...REPAIRED, repairedAt: STAMP }, { copy: LATER });
  ok(d.at === STAMP + 30e3, `⑧c a copy reading fetched AFTER the stamp came later: it is taken as before (the copy holds ${d.at === STAMP + 30e3 ? 'that reading' : String(d.at)})`, d);
  ok((RR_SRC.split('next.repairedAt = now;').length - 1) === 2, 'PIN: the identity repair stamps its instant on the file it repaired (replaced or emptied, and stripped)');
}
{
  const NoJudge = M.load('src/usage-routes.js', anchored(ROUTES_SRC, '  if (judgedAway(copy)) takeFolderState(null, copy);\n', '', 'the start without its judge'), 'no-judge');
  const r = await startWorld(NoJudge, { ...REPAIRED, repairedAt: STAMP });
  ok(!!(r.login && r.linked && r.copy), `⑧c RED CONTROL the start without its judge: the copy seeds the judged reading back on both rows (${JSON.stringify(r)})`, r);
}
// ⑧d THE LINKED ROW ITSELF: an OLDER judged reading under another time, left on it by a pass that could not decide the link
const olderLinkedWorld = async (routesMod) => {
  const w = usageWorld(), g = path.join(w.cacheDir, '__global__.json');
  const F0 = { ...JUDGED, fetchedAt: T - 6e5, scopedWeekly: [OWN, { ...ALIEN, name: 'alien-old' }] };
  fs.writeFileSync(g, JSON.stringify(F0));
  let unsure = false;
  const more = { ...LINKED, decisionList: () => ({ accounts: [unsure ? { ...X, email: null, facts: { state: 'reading' } } : X] }) };   // the sign-in facts not confirmed: no address on the decision road
  const h = {};
  const api = await setup(routesMod, w, { more, handlers: h });
  const first = await getUsage(h);   // linked: the merge puts F0 on X's row
  unsure = true;
  repairWrites(g, JUDGED);   // the machine login's NEWER judged reading arrives
  const mid = await getUsage(h);   // a pass that cannot decide the link: no merge — X keeps F0 under its older time
  unsure = false;
  storeWriter().flushSync([w.file]);
  repairWrites(g, REPAIRED);
  await quiet(() => api.reloadRateLimitCache({ identities: [{ key: '__global__', cache: 'replaced' }] }));
  const after = rows(await getUsage(h));
  const scene = JSON.stringify(first.accounts && first.accounts[X.id] || null).includes('"alien-old"') && JSON.stringify(mid.accounts && mid.accounts[X.id] || null).includes('"alien-old"') && alien(mid.rateLimit) && !JSON.stringify(mid.rateLimit || null).includes('"alien-old"');
  return { scene, after, copy: foreign(readCopy(w)) };
};
{
  const r = await olderLinkedWorld(require(path.join(REPO, 'src/usage-routes.js')));
  ok(!!(r.scene && !r.after.login && !r.after.linked && !r.copy), `⑧d the linked row holding an OLDER judged reading under another time leaves at the verdict: neither row nor the copy holds either judged reading (${JSON.stringify(r)})`, r);
  const TimeOnly = M.load('src/usage-routes.js', anchored(ROUTES_SRC, '  if (_usageGlobalLink && _usageGlobalLink.accountId) delete _accountUsage[_usageGlobalLink.accountId];\n  for (const id of _mergedRows) delete _accountUsage[id];\n', '', 'the drop by an equal time alone'), 'time-only');
  const red = await olderLinkedWorld(TimeOnly);
  ok(!!(red.scene && red.after.login && red.after.linked), `⑧d RED CONTROL the drop by an equal time alone: the older judged reading stays on the linked row and the merge puts it back on the machine login's (${JSON.stringify(red)})`, red);
}
report();
