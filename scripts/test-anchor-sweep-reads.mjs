#!/usr/bin/env node
// test-anchor-sweep-reads — THE 60-s ANCHOR SWEEP'S STEPS READ NO FILE ON THE LOOP (B-360d part 3 U1, 主开发 r1444 / r1459).
// The sweep read every identity's WHOLE anchors file (kept forever) on the loop, every minute, to take its last line, and a
// fresh reading read it twice more; on the owner's data share that is a hold each time. Now every anchors file's last line is
// read ONCE off the loop (src/usage-anchors.js prime: its tail) and kept by the store's own append; a group with a fresh
// reading has its estimator view read off the loop first (src/usage-estimator.js viewFor / withView); the files' only other
// writers — this process's repairs and migrations — say so at their write (noteAnchorsRewritten). The REAL pool engine, a
// throwaway data folder, invented accounts and records; COUNTS of the synchronous file calls under the anchors folder:
//  ① the boot reads the last lines off the loop; the steady sweep (no new reading) makes NO synchronous call there
//  ② a fresh reading: its step makes no synchronous file call at all — its one line is queued (B-574d, src/device-audit.js journal) and lands
//     by the store writer; the record is the release's
//  ③ a store whose last lines are not read yet: the sweep waits for that read (off the loop), then steps reading nothing
//  ④ a repair that rewrites a file (the real repairAnchors) says so: the next sweep judges by the rewritten last line, as the
//     release reads it
//  ⑩ (r7436 (2)) one file with a LASTING fault is «not read», said once; the store ready without it (RED: every fault rethrown)
//  ⑩ (r7308) a last line read SHORT at the prime ⇒ the prime rejects, the store not ready, lastAnchor reads whole (RED: the release
//     parses the short text: an earlier line kept as the last)
//  ⑪ (B-9a2a) rows of the hub's own that come behind the sweep's gate: the step waits for them; late, or the ledger loading: nothing is
//     written, the next sweep writes it (RED: no wait; written though late)
//  ⑫ (B-f8f8) the past readings of the fresh account cannot be read: no anchor is written (one without the accounts they name would stay for
//     good), the next sweep after the disk answers writes it (RED: written at once)
//  ⑤ RED CONTROLS (copies through scratch.mjs anchored): the kept line cut (the release's whole read every minute), the view
//     and the kept lines cut (the fresh step's estimator stats the file), the repair's notice cut (a stale kept line: the release records, it not)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored, landedFile } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ROOT = scratch('anchor-sweep-reads');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker();
const quiet = async (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; try { return await fn(); } finally { [console.log, console.warn, console.error] = o; } };

// THE COUNTER: every synchronous fs call on a path under `dir` (or a descriptor opened there), by kind
const READS = ['statSync', 'lstatSync', 'readFileSync', 'openSync', 'readSync', 'readdirSync', 'existsSync', 'accessSync', 'fstatSync'];
const WRITES = ['appendFileSync', 'writeFileSync', 'mkdirSync', 'renameSync', 'unlinkSync'];
async function counting(dir, fn) {
  const real = {}, fds = new Set(), seen = { reads: 0, writes: 0, calls: [] };
  const under = (p) => typeof p === 'string' && path.resolve(p).startsWith(dir);
  for (const k of [...READS, ...WRITES]) {
    real[k] = fs[k];
    fs[k] = function (p0, ...a) {
      const hit = under(p0) || (typeof p0 === 'number' && fds.has(p0));
      if (hit) { if (READS.includes(k)) seen.reads++; else seen.writes++; seen.calls.push(k); }
      const r = real[k].call(this, p0, ...a);
      if (k === 'openSync' && under(p0)) fds.add(r);
      return r;
    };
  }
  let value;
  try { value = fn(); seen.sync = !(value && typeof value.then === 'function'); await value; } finally { for (const k of Object.keys(real)) fs[k] = real[k]; }
  return seen;
}

// THE ENGINE WORLD: three accounts, each its own identity (an org), each with an anchors file of ANCHORS records whose last
// reading is the account's cache file's — so a sweep finds nothing new until a cache moves
const ANCHORS = 3000;
const NOW = Date.now(), S = Math.floor(NOW / 1000);
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
let seq = 0;
function seedData() {
  const root = fs.mkdtempSync(path.join(ROOT, 'w-')), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache'), aDir = path.join(dataDir, 'usage-anchors');
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const { anchorSlug } = require(path.join(REPO, 'src/usage-anchors.js'));
  const am = new AccountManager({ dataDir });
  fs.mkdirSync(cacheDir, { recursive: true }); fs.mkdirSync(aDir, { recursive: true });
  const ids = {}, last = {};
  for (const tag of ['A', 'B', 'C']) {
    const id = am.createSubscription({ name: 'acct-' + tag.toLowerCase() }).id; ids[tag] = id;
    fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 });
    const key = `org:org-${tag.toLowerCase()}-${++seq}`, t0 = NOW - ANCHORS * 600e3;
    const lines = [];
    for (let j = 0; j < ANCHORS; j++) { const at = t0 + j * 600e3; lines.push(JSON.stringify({ ts: at + 5, fetchedAt: at, source: 'on-demand', accountId: id, identityKey: key, buckets: { fiveHour: { u: (j % 90) / 100, resetsAt: S + 3600 }, sevenDay: { u: (j % 70) / 100, resetsAt: S + 86400 * 3 }, scopedWeekly: [] }, prevFetchedAt: j ? at - 600e3 : null, elapsedSec: j ? 600 : null, costSince: null })); }
    fs.writeFileSync(path.join(aDir, `anchors-${anchorSlug(key)}.ndjson`), lines.join('\n') + '\n');
    last[tag] = { key, fetchedAt: t0 + (ANCHORS - 1) * 600e3, file: path.join(aDir, `anchors-${anchorSlug(key)}.ndjson`) };
    fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify({ fetchedAt: last[tag].fetchedAt, source: 'on-demand', orgUuid: `org-${tag.toLowerCase()}-${seq}`, fiveHour: { utilization: 0.2, resetsAt: S + 3600 }, sevenDay: { utilization: 0.1, resetsAt: S + 86400 * 3 } }));
  }
  return { root, dataDir, cacheDir, aDir, am, ids, last };
}
function engineOf(engMod, d, ledger = null) {
  const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
  const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  const eng = engMod.create({
    app, rootDir: d.root, USAGE_CACHE_DIR: d.cacheDir, activeSessions: new Map(), wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: () => { }, serverSetting: () => undefined, getAccounts: () => d.am,
    getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ledger || ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { } }), getQuotaProbe: () => null, getSessionMetaStore: () => null,
  });
  return { eng, est: app.locals.usageEstimator };
}
const moveCache = (d, tag, fetchedAt) => { const f = path.join(d.cacheDir, d.ids[tag] + '.json'); const c = JSON.parse(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f, JSON.stringify({ ...c, fetchedAt })); };
const lastLine = (f) => { const t = fs.readFileSync(f, 'utf8').trim().split('\n'); const r = JSON.parse(t[t.length - 1]); delete r.ts; return r; };
const lineCount = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').length;

// THE RELEASE, planted back (the oracle) and the red controls: copies of the store, the engine and the repair
const M = mutantCopies('anchor-sweep-reads', REPO);
const A_SRC = fs.readFileSync(path.join(REPO, 'src/usage-anchors.js'), 'utf8');
const E_SRC = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
const R_SRC = fs.readFileSync(path.join(REPO, 'src/reading-repair.js'), 'utf8');
const KEPT_READ = "    if (this._ready && !(this._unread && this._unread.has(this._name(key)))) { const r = this._kept.get(this._name(key)); return r ? JSON.parse(JSON.stringify(r)) : null; }\n";   // r7436 (2): a file «not read» at the prime is read whole when asked
const VIEW_STEP = '      usageEstimator.withView(view, () => step(k, g));\n';
const KEPT_WITH = /usageEstimator\.keepWith\(usageAnchors\);[^\n]*\n/.exec(E_SRC)[0];   // B-f8f8: the estimator keeps the files' lines, told by the store at each append
const VIEW_FAILED = /      if \(!view \|\| view\.failed[^\n]*\n/.exec(E_SRC)[0];   // B-f8f8: no anchor is written over past readings that could not be read
const REPAIR_NOTE = "    if (res.files) require('./usage-anchors.js').noteAnchorsRewritten(anchorsDir);\n";   // r1976 (e): in a finally
const WINDOW_NOTE = "    require('./usage-anchors.js').noteAnchorsRewritten(anchorsDir);\n";   // repairAnchorsByWindow's, in its finally
const PURGE_NOTE = "    if (report.anchorFiles && !dryRun) require('./usage-anchors.js').noteAnchorsRewritten(anchorsDir);\n";
const ANCHORS_REQ = "costBetweenMulti } = require('../usage-anchors.js')";   // the one require that builds the store (the engine reads identityKeyFor by a second one)
const engineWith = (anchorsSrc, engineSrc, tag) => {
  const aPath = M.write('src/usage-anchors.js', anchorsSrc, tag + '-anchors', { esm: false, same: anchorsSrc === A_SRC });
  return M.load('src/server/usage-pool-engine.js', anchored(engineSrc, ANCHORS_REQ, `costBetweenMulti } = require(${JSON.stringify(aPath)})`, `${tag}: the engine's anchors store is the copy`), tag + '-engine');
};
const releaseAnchors = anchored(A_SRC, KEPT_READ, '', 'the release: lastAnchor reads the file whole');
const noView = (what) => anchored(anchored(E_SRC, VIEW_STEP, '      step(k, g);\n', what), KEPT_WITH, '', what + ', no line kept');
const releaseEngine = () => engineWith(releaseAnchors, noView('the release: no view'), 'release');
const ENG = require(path.join(REPO, 'src/server/usage-pool-engine.js'));

// ═══ ① the boot reads the last lines off the loop; the steady sweep makes no synchronous call ═══
console.log('— ① the boot\'s one read, off the loop; the steady sweep reads nothing');
const D1 = seedData();
const W1 = await quiet(async () => engineOf(ENG, D1));
await W1.eng.usageAnchors.prime();
ok(W1.eng.usageAnchors.ready() === true && W1.eng.usageAnchors.syncReads === 0, `① the store's last lines are read (off the loop: ${W1.eng.usageAnchors.syncReads} whole reads on the loop)`, { syncReads: W1.eng.usageAnchors.syncReads });
{
  const c = await counting(D1.aDir, () => quiet(() => W1.eng.sweepUsageAnchors()));
  ok(c.reads === 0 && c.writes === 0, `① the steady sweep (three identities, ${ANCHORS} anchors each, nothing new): ${c.reads} synchronous reads and ${c.writes} writes under the anchors folder`, c);
}
// ═══ ② a fresh reading ═══
console.log('\n— ② a fresh reading: its step reads and writes nothing on the loop; one line lands; the record is the release\'s');
const D2 = seedData();
const W2 = await quiet(async () => engineOf(ENG, D2));
await W2.eng.usageAnchors.prime();
moveCache(D2, 'A', D2.last.A.fetchedAt + 600e3);
const v0 = W2.est.viewMisses || 0;
const c2 = await counting(D2.aDir, () => quiet(() => W2.eng.sweepUsageAnchors()));
const lines2 = lineCount(D2.last.A.file), got2 = lastLine(landedFile(D2.last.A.file)), grew2 = lineCount(D2.last.A.file) - ANCHORS;
ok(c2.reads === 0 && c2.writes === 0 && grew2 === 1 && (W2.est.viewMisses || 0) === v0 && got2.fetchedAt === D2.last.A.fetchedAt + 600e3, `② the fresh step: ${c2.reads} synchronous reads, ${c2.writes} writes, one line landed (${lines2 - ANCHORS} at the sweep's end, ${grew2} once written), the view missed ${(W2.est.viewMisses || 0) - v0}`, c2);
{
  // the release over the same data and the same move: the record it appends is this one (its ts aside)
  const D2r = seedData();
  const Rel = releaseEngine();
  const W2r = await quiet(async () => engineOf(Rel, D2r));
  moveCache(D2r, 'A', D2r.last.A.fetchedAt + 600e3);
  const c2r = await counting(D2r.aDir, () => quiet(() => W2r.eng.sweepUsageAnchors()));
  const rel2 = lastLine(landedFile(D2r.last.A.file));
  const tagOf = (x, d) => (x === d.ids.A ? 'A' : x === d.ids.B ? 'B' : x === d.ids.C ? 'C' : x);
  const norm = (r, d) => JSON.stringify({ ...r, identityKey: r.identityKey.replace(/-\d+$/, ''), accountId: tagOf(r.accountId, d), ...(r.accountIds ? { accountIds: r.accountIds.map((x) => tagOf(x, d)) } : {}), prevFetchedAt: r.prevFetchedAt - d.last.A.fetchedAt, fetchedAt: r.fetchedAt - d.last.A.fetchedAt });
  ok(norm(got2, D2) === norm(rel2, D2r) && c2r.reads >= 3, `② the record is the release's (field for field, its stamp aside); the release's sweep read the anchors folder ${c2r.reads} times on the loop`, { cure: norm(got2, D2), release: norm(rel2, D2r) });
}
// ═══ ③ a store whose last lines are not read yet ═══
console.log('\n— ③ before the last lines are read: the sweep waits for that read, then steps reading nothing');
{
  const D3 = seedData();
  moveCache(D3, 'B', D3.last.B.fetchedAt + 600e3);
  let c3 = null, W3 = null;
  await quiet(async () => { W3 = engineOf(ENG, D3); c3 = await counting(D3.aDir, () => W3.eng.sweepUsageAnchors()); });
  ok(c3.sync === false && c3.reads === 0 && W3.eng.usageAnchors.syncReads === 0 && lastLine(landedFile(D3.last.B.file)).fetchedAt === D3.last.B.fetchedAt + 600e3, `③ a sweep at once after the start: it waited (${c3.sync ? 'ran at once' : 'off the loop'}), ${c3.reads} synchronous reads, B's new reading anchored`, { c3, syncReads: W3.eng.usageAnchors.syncReads });
}
// ═══ ④ a repair that rewrites a file says so ═══
console.log('\n— ④ a repair rewrites a file: the next sweep judges by the rewritten last line');
const RR4 = require(path.join(REPO, 'src/reading-repair.js'));
const rewriteScene = async (engMod, repairMod) => {
  const d = seedData();
  const w = await quiet(async () => engineOf(engMod, d));
  if (w.eng.usageAnchors.prime) await w.eng.usageAnchors.prime();
  // C's LAST anchor turns out foreign (its login moved before it): the repair drops it; C's cache still holds that reading
  const rows = fs.readFileSync(d.last.C.file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const markers = new Map([[d.ids.C, { state: 'moved', since: d.last.C.fetchedAt - 1 }]]);
  await quiet(async () => repairMod.repairAnchors({ anchorsDir: d.aDir, archiveDir: path.join(d.dataDir, 'archive'), markers, anchorFiles: [{ name: path.basename(d.last.C.file), file: d.last.C.file, rows }], id: 'test-rewrite' }));
  const before = lineCount(d.last.C.file);
  // the sweep itself waits for a read the repair's notice started (and only then): nothing else is asked of the store here
  await quiet(() => w.eng.sweepUsageAnchors());
  return { before, after: lineCount(landedFile(d.last.C.file)), last: lastLine(d.last.C.file).fetchedAt - d.last.C.fetchedAt };
};
const s4 = await rewriteScene(ENG, RR4), r4 = await rewriteScene(releaseEngine(), RR4);
ok(s4.before === ANCHORS - 1 && s4.after === ANCHORS && s4.last === 0 && JSON.stringify(s4) === JSON.stringify(r4), `④ after the repair (${s4.before} lines left), the sweep anchored the reading again (${s4.after} lines), as the release did`, { cure: s4, release: r4 });
// ═══ ⑤ RED CONTROLS ═══
console.log('\n— ⑤ red controls');
{
  const D5 = seedData();
  const W5 = await quiet(async () => engineOf(engineWith(releaseAnchors, E_SRC, 'kept-cut'), D5));
  await W5.eng.usageAnchors.prime();
  const c = await counting(D5.aDir, () => quiet(() => W5.eng.sweepUsageAnchors()));
  ok(c.reads >= 3, `⑤ RED CONTROL the kept line cut (the release's lastAnchor): the steady sweep read the anchors folder ${c.reads} times on the loop`, c);
}
{
  const D6 = seedData();
  const W6 = await quiet(async () => engineOf(engineWith(A_SRC, noView('the fresh step without its view'), 'view-cut'), D6));
  await W6.eng.usageAnchors.prime();
  moveCache(D6, 'A', D6.last.A.fetchedAt + 600e3);
  const c = await counting(D6.aDir, () => quiet(() => W6.eng.sweepUsageAnchors()));
  ok(c.reads > 0, `⑤ RED CONTROL the view cut: the fresh step's estimator read the anchors folder ${c.reads} times on the loop (${c.calls.filter((k) => READS.includes(k)).join(', ')})`, c);
}
{
  const RepairCut = M.load('src/reading-repair.js', anchored(R_SRC, REPAIR_NOTE, '', 'the repair without its notice'), 'repair-notice-cut');
  const s = await rewriteScene(ENG, RepairCut);
  ok(s.after !== r4.after, `⑤ RED CONTROL the repair's notice cut: the kept line still names the dropped reading — the sweep anchored nothing (${s.after} lines; the release ${r4.after})`, { cut: s, release: r4 });
}
// ═══ ⑥ THE TWO OTHER REWRITERS SAY SO (r1976's legs): the kept last line of a file they rewrote is its new last line ═══
console.log('\n— ⑥ the window repair and the fixture purge: each rewrite reaches the kept last lines');
const keptAfter = async (fileDir, key, run) => {
  const { UsageAnchors } = require(path.join(REPO, 'src/usage-anchors.js'));
  const store = new UsageAnchors({ dataDir: path.dirname(fileDir) });
  await store.prime();
  await quiet(async () => run());
  if (store._primeP) await store._primeP;   // only the read the notice started: a prime asked here would heal the red
  return store.lastAnchor(key);
};
const windowWorld = () => {
  const root = fs.mkdtempSync(path.join(ROOT, 'win-')), dataDir = path.join(root, 'data'), aDir = path.join(dataDir, 'usage-anchors'), cDir = path.join(dataDir, 'usage-cache');
  for (const p0 of [aDir, cDir]) fs.mkdirSync(p0, { recursive: true });
  const A = 'sub-aaaaaaaaaaaa', B = 'sub-bbbbbbbbbbbb', WA = 1789030800, WB = 1789142400, T0 = Date.parse('2026-09-08T00:00:00Z');
  const rec = (acct, ident, ts, u, resetsAt, source = 'on-demand', extra = {}) => ({ ts, fetchedAt: ts, source, accountId: acct, identityKey: ident, buckets: { fiveHour: { u: 0.2, resetsAt: 1 }, sevenDay: { u, resetsAt }, scopedWeekly: [] }, prevFetchedAt: null, elapsedSec: null, costSince: null, ...extra });
  const put = (ident, rows) => fs.writeFileSync(path.join(aDir, `anchors-${ident}.ndjson`), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const aRows = []; for (let i = 0; i < 8; i++) aRows.push(rec(A, 'org_aaaa', T0 + i * 60000, 0.1 + i * 0.01, i % 2 ? WA : WA - 60));
  aRows.push(rec(A, 'org_aaaa', T0 + 9 * 60000, 0.9, WB, 'rate-limit-event'));   // B's window, filed on A: the repair moves it to B, B's LAST line
  put('org_aaaa', aRows);
  put('org_bbbb', Array.from({ length: 8 }, (_, i) => rec(B, 'org_bbbb', T0 + i * 60000, 0.5, i % 2 ? WB : WB - 60)));
  fs.writeFileSync(path.join(cDir, A + '.json'), JSON.stringify({ fetchedAt: T0 + 9 * 60000, source: 'rate-limit-event', sevenDay: { utilization: 0.9, resetsAt: WB }, orgUuid: 'aaaa' }));
  fs.writeFileSync(path.join(cDir, B + '.json'), JSON.stringify({ fetchedAt: T0, source: 'on-demand', sevenDay: { utilization: 0.5, resetsAt: WB }, orgUuid: 'bbbb' }));
  return { dataDir, aDir, roster: [A, B], file: path.join(aDir, 'anchors-org_bbbb.ndjson') };
};
const windowScene = async (repairMod) => { const w = windowWorld(); const kept = await keptAfter(w.aDir, 'org_bbbb', () => repairMod.repairByWindow({ dataDir: w.dataDir, roster: w.roster, id: 'test-window' })); return { kept: kept && kept.fetchedAt, file: lastLine(w.file).fetchedAt }; };
{
  const cure = await windowScene(require(path.join(REPO, 'src/reading-repair.js')));
  ok(!!(cure.kept === cure.file && Number.isInteger(cure.file) && Boolean(cure.file)), `⑥ the window repair moved a reading onto another identity's file: its kept last line is the file's new last one (${cure.kept} = ${cure.file})`, cure);
  const Cut = M.load('src/reading-repair.js', anchored(R_SRC, WINDOW_NOTE, '', 'the window repair without its notice'), 'window-notice-cut');
  const cut = await windowScene(Cut);
  ok(!!(cut.kept !== cut.file && cut.kept != null), `⑥ RED CONTROL the window repair's notice cut: the kept last line is still the older one (${cut.kept}, the file's ${cut.file})`, cut);
}
const purgeWorld = () => {
  const root = fs.mkdtempSync(path.join(ROOT, 'purge-')), dataDir = path.join(root, 'data'), hist = path.join(dataDir, 'usage-history'), aDir = path.join(dataDir, 'usage-anchors');
  for (const p0 of [hist, aDir]) fs.mkdirSync(p0, { recursive: true });
  const FX = 'e2e00000-0000-4000-8000-000000000001', REAL = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
  const row = (o) => JSON.stringify({ rid: o.rid, ts: o.ts, sid: o.sid, be: 'claude', model: 'claude-fable-5', acct: null, atype: 'global', cwd: o.cwd ?? null, i: 10, cw5: 0, cw1: 0, cr: 0, o: 50, tier: null });
  fs.writeFileSync(path.join(hist, 'events-2026-08.ndjson'), [row({ rid: 'real_1', ts: 1000, sid: REAL, cwd: '/home/u/work' }), row({ rid: 'fx_sid_1', ts: 3000, sid: FX })].join('\n') + '\n');
  fs.writeFileSync(path.join(aDir, 'anchors-org_x.ndjson'), [
    JSON.stringify({ accountId: 'sub-a', fetchedAt: 900, prevFetchedAt: 500, costSince: { total: 1 } }),
    JSON.stringify({ accountId: 'sub-a', fetchedAt: 3500, prevFetchedAt: 2900, costSince: { total: 2 } }),   // its interval holds the fabricated row: VOIDED — the LAST line
  ].join('\n') + '\n');
  return { dataDir, aDir };
};
const purgeScene = async (purgeMod) => { const w = purgeWorld(); const kept = await keptAfter(w.aDir, 'org_x', () => purgeMod.purgeFixtureLedger({ dataDir: w.dataDir, id: 'test-purge' })); return { keptCost: kept ? kept.costSince : 'none', file: lastLine(path.join(w.aDir, 'anchors-org_x.ndjson')).costSince }; };
{
  const P_SRC = fs.readFileSync(path.join(REPO, 'src/fixture-ledger-purge.js'), 'utf8');
  const cure = await purgeScene(require(path.join(REPO, 'src/fixture-ledger-purge.js')));
  ok(!!(cure.file === null && cure.keptCost === null), `⑥ the fixture purge voided the last line's cost: its kept last line says so too (kept ${JSON.stringify(cure.keptCost)}, the file's ${JSON.stringify(cure.file)})`, cure);
  const Cut = M.load('src/fixture-ledger-purge.js', anchored(P_SRC, PURGE_NOTE, '', 'the fixture purge without its notice'), 'purge-notice-cut');
  const cut = await purgeScene(Cut);
  ok(!!(cut.file === null && cut.keptCost && cut.keptCost.total === 2), `⑥ RED CONTROL the purge's notice cut: the kept last line still carries the voided cost (${JSON.stringify(cut.keptCost)})`, cut);
}
// ═══ ⑦ THE SWEEP WAITS FOR THE PRIME (r1976): a prime held open — the steps run only after it, never on the release's whole read ═══
console.log('\n— ⑦ a sweep under a prime held open waits for it');
// 主开发 r6223: THE CONTROL PLACES ITS OWN SCENE. The release opened the prime's gate after five turns of the loop: the sweep's steps
// come after its own reads off the loop (the usage folder's refresh, the split names), and when those outlast five turns the gate opens
// first, the prime lands, and the CUT's steps run on a store that is READY — the red does not form (once, box zone, run
// 9180b1a7c-20261129224650-both: «syncReads 0, ready true»). Placed at will below: the folder's read held 400 ms (`holdFolderMs`). Now
// the control opens the gate only when the cut's sweep has SETTLED (its steps ran while the prime was held); the scene is a fact of
// its own (`settledBeforeOpen`), and a scene that does not form is red BY NAME. `held` witnesses that the prime's listing was held
const heldPrime = async (engMod, { openAfterSweep = false, holdFolderMs = 0 } = {}) => {
  const d = seedData();
  const real = fs.promises.readdir; let open, held = 0, settled = false;
  const gate = new Promise((r) => { open = r; });
  fs.promises.readdir = async function (p0, ...a) {
    const at = typeof p0 === 'string' ? path.resolve(p0) : null;
    if (at === path.resolve(d.aDir)) { held++; await gate; }
    else if (holdFolderMs && at === path.resolve(d.cacheDir)) await new Promise((z) => setTimeout(z, holdFolderMs));   // a placed hold of the folder's read
    return real.call(this, p0, ...a);
  };
  try {
    const w = await quiet(async () => engineOf(engMod, d));
    const sw = quiet(() => w.eng.sweepUsageAnchors());
    Promise.resolve(sw).then(() => { settled = true; }, () => { settled = true; });
    if (openAfterSweep) await Promise.race([Promise.resolve(sw).catch(() => { }), new Promise((z) => { const t = setTimeout(z, 10000); if (t.unref) t.unref(); })]);   // a harness bound: a cut that never settles is the scene not formed
    else for (let k = 0; k < 5; k++) await new Promise((z) => setImmediate(z));
    const settledBeforeOpen = settled;
    open();
    await sw;
    return { syncReads: w.eng.usageAnchors.syncReads, ready: w.eng.usageAnchors.ready(), settledBeforeOpen, held };
  } finally { fs.promises.readdir = real; }
};
{
  const cure = await heldPrime(ENG);
  ok(!!(cure.held >= 1 && !cure.settledBeforeOpen && cure.syncReads === 0 && cure.ready), `⑦ a sweep asked while the prime is held open (held ${cure.held}) WAITS for it (not settled before the gate opened: ${!cure.settledBeforeOpen}): no synchronous read of an anchors file (${cure.syncReads})`, cure);
  const LOOP = "    for (let n = 0; !usageAnchors.ready() && n < 3; n++) { try { await usageAnchors.prime(); } catch { } }\n";
  const NoWait = M.load('src/server/usage-pool-engine.js', anchored(E_SRC, LOOP, '', 'the sweep without its wait for the prime'), 'no-wait');
  const cut = await heldPrime(NoWait, { openAfterSweep: true });
  ok(!!(cut.held >= 1 && cut.settledBeforeOpen), `⑦ the RED CONTROL's scene formed: the cut's sweep ran its steps while the prime was held (held ${cut.held}, settled before the gate opened: ${cut.settledBeforeOpen})`, cut);
  ok(!!(cut.syncReads > 0), `⑦ RED CONTROL the wait cut: the steps ran on a store not ready — ${cut.syncReads} synchronous whole reads (the release's)`, cut);
  // r6223: UNDER THE PLACED HOLD — the folder's read held 400 ms: the control still forms; RED: the release's control (the gate opened after
  // five turns) under the same hold does NOT form (the box red of 9180b1a7c, placed at will)
  const cutH = await heldPrime(NoWait, { openAfterSweep: true, holdFolderMs: 400 }), relH = await heldPrime(NoWait, { holdFolderMs: 400 });
  ok(!!(cutH.held >= 1 && cutH.settledBeforeOpen && cutH.syncReads > 0), `⑦ under a placed hold of the folder's read (400 ms) the control still forms: ${cutH.syncReads} synchronous whole reads on a store not ready`, cutH);
  ok(!!(relH.held >= 1 && !relH.settledBeforeOpen && relH.syncReads === 0 && relH.ready), `⑦ RED CONTROL (the release's control: the gate opened after five turns) under the same hold: its scene does not form — syncReads ${relH.syncReads}, ready ${relH.ready} (the box red, at will)`, relH);
}
// ═══ ⑧ ONE SWEEP AT A TIME (a pin: the ordering law holds by construction) ═══
{
  const d = seedData(); const w = await quiet(async () => engineOf(ENG, d));
  const p1 = w.eng.sweepUsageAnchors(), p2 = w.eng.sweepUsageAnchors();
  await quiet(() => p1);
  ok(!!(p1 && typeof p1.then === 'function' && p1 === p2), '⑧ two sweeps asked at once are ONE (the second joins the first): no reading lands between one sweep\'s check and its append');
}
// ═══ ⑨ (r2120) THE PRIME LEFT NOT READY on a listing error other than a missing folder ═══
const primeScene = async (Mod, code) => {
  const root = fs.mkdtempSync(path.join(ROOT, 'prime-')), dir = path.join(root, 'usage-anchors');
  if (code) fs.mkdirSync(dir, { recursive: true });
  const real = fs.promises.readdir;
  fs.promises.readdir = async function (p0, ...a) { if (code && typeof p0 === 'string' && path.resolve(p0) === path.resolve(dir)) throw Object.assign(new Error(code), { code }); return real.call(this, p0, ...a); };
  try {
    const store = new Mod.UsageAnchors({ dataDir: root });
    let threw = null; try { await store.prime(); } catch (e) { threw = (e && e.code) || 'error'; }
    return { ready: store.ready(), threw };
  } finally { fs.promises.readdir = real; }
};
{
  const A = require(path.join(REPO, 'src/usage-anchors.js'));
  const eio = await primeScene(A, 'EIO'), none = await primeScene(A, null);
  ok(!!(eio.ready === false && eio.threw === 'EIO' && none.ready === true && none.threw === null), `⑨ a listing error at the prime (EIO) leaves the store NOT ready — the next sweep primes again; a missing folder is no anchors, ready (${JSON.stringify({ eio, none })})`);
  const Empty = M.load('src/usage-anchors.js', anchored(A_SRC, "catch (e) { if (!e || e.code !== 'ENOENT') throw e; names = []; }", 'catch { names = []; }', 'a failed listing taken as an empty one'), 'prime-empty');
  const r = await primeScene(Empty, 'EIO');
  ok(!!(r.ready === true), 'CONTROL (a failed listing taken as an empty one): the store is marked ready with every kept line empty — red', r);
}
// ⑩ r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): an anchors file's tail read SHORT at the prime
// (the file shrank under the read: its first two lines answered, then a zero count) is «not read» — the prime rejects, the store
// stays NOT ready and lastAnchor answers by its own whole read (the file's true last line); never an earlier line kept as the last
console.log('\n— ⑩ (r7308) a last line read short at the prime ⇒ not ready, never an earlier line kept');
const shortPrime = async (Mod, tag) => {
  const root = path.join(ROOT, 'short-' + tag), key = 'acct-short-' + tag;
  const store = new Mod.UsageAnchors({ dataDir: root }), f = store._file(key);
  fs.mkdirSync(store.dir, { recursive: true });
  const recs = [1, 2, 3].map((i) => JSON.stringify({ fetchedAt: 1790000000000 + i * 60000, n: i }));
  fs.writeFileSync(f, recs.join('\n') + '\n');
  const cut = Buffer.byteLength(recs[0] + '\n' + recs[1] + '\n'), real = fs.promises.open;
  fs.promises.open = async function (p0, ...a) {
    const fh = await real.call(this, p0, ...a);
    if (String(p0) === f) { let k = 0; const read = fh.read.bind(fh); fh.read = async (b, off, len, pos) => (k++ === 0 ? read(b, off, Math.min(cut, len), pos) : { bytesRead: 0, buffer: b }); }
    return fh;
  };
  let threw = null; try { await store.prime(); } catch (e) { threw = (e && e.code) || 'error'; } finally { fs.promises.open = real; }
  const last = store.lastAnchor(key);
  return { ready: store.ready(), threw, last: last && last.n, syncReads: store.syncReads };
};
{
  const A = require(path.join(REPO, 'src/usage-anchors.js'));
  const g = await shortPrime(A, 'tree');
  ok(!!(g.ready === false && g.threw === 'ESHORTREAD' && g.last === 3 && g.syncReads === 1), `⑩ a last line read short at the prime: «not read» — the prime rejects (${g.threw}), the store NOT ready, lastAnchor reads the file whole: line ${g.last} (the true last)`, g);
  const NOW_SR = "      if (got < want) throw Object.assign(new Error(`${path.basename(fp)}: ${got} of ${want} bytes read — not read`), { code: 'ESHORTREAD' });\n";
  const Rel = M.load('src/usage-anchors.js', anchored(A_SRC, NOW_SR, '', 'r7308 the release: a short read parsed'), 'r7308-release-short');
  const r = await shortPrime(Rel, 'release');
  ok(!!(r.ready === true && r.last === 2), `⑩ RED CONTROL (the release: a short read parsed): the store is ready with line ${r.last} kept as the last record (red)`, r);
  // r7436 (2): ONE FILE THAT CANNOT BE READ FOR GOOD (a folder by an anchors file's name: EISDIR at its read) never stops the store —
  // that file «not read», said ONCE over two primes; the other file kept; the store READY; the bad one asked → its own whole read (null)
  const lasting = async (Mod, tag) => {
    const root = path.join(ROOT, 'lasting-' + tag), store = new Mod.UsageAnchors({ dataDir: root });
    fs.mkdirSync(store.dir, { recursive: true });
    fs.writeFileSync(store._file('acct-good-' + tag), JSON.stringify({ fetchedAt: 1790000000000, n: 7 }) + '\n');
    fs.mkdirSync(store._file('acct-bad-' + tag));
    const warns = [], wo = console.warn; console.warn = (...a) => warns.push(a.join(' '));
    let threw = null;
    try { for (let i = 0; i < 2; i++) { store._ready = false; try { await store.prime(); } catch (e) { threw = (e && e.code) || 'error'; } } } finally { console.warn = wo; }
    const good = store.lastAnchor('acct-good-' + tag), reads0 = store.syncReads, bad = store.lastAnchor('acct-bad-' + tag);
    return { ready: store.ready(), threw, good: good && good.n, goodNoRead: reads0 === 0, bad, badRead: store.syncReads === 1, said: warns.filter((l) => /could not be read/.test(l)).length };
  };
  const L = await lasting(A, 'tree');
  ok(!!(L.ready === true && !L.threw && L.good === 7 && L.goodNoRead && L.bad === null && L.badRead && L.said === 1),
    `⑩ r7436 (2) one anchors file with a lasting fault (EISDIR): «not read», said ONCE over two primes (${L.said}); the other kept (n ${L.good}, no read); the store READY; the bad one asked reads itself whole (null)`, L);
  const NOW_LAST = "          if (e && e.code === 'ESHORTREAD') throw e;\n          unread.add(name);\n";
  const RelL = M.load('src/usage-anchors.js', anchored(A_SRC, NOW_LAST, '          throw e;\n', 'r7436 the tip before: every fault rethrown'), 'r7436-rethrow-all');
  const Lr = await lasting(RelL, 'rethrow');
  ok(!!(Lr.ready === false && Lr.threw === 'EISDIR'), `⑩ RED CONTROL (every fault rethrown, the tip before r7436): the store is NEVER ready while that one file is bad (${Lr.threw})`, Lr);
}
// ═══ ⑪ B-9a2a: rows of the hub's own, on their way into its ledger when the sweep is at its step (an anchor keeps what was spent since the last one, for good) ═══
console.log('\n— ⑪ rows that come behind the sweep\'s gate are waited for; late, or the ledger loading: nothing is written until the next sweep');
const rowsCome = async (E, how = 'soon') => {
  const d = seedData(), f = d.last.A.file, o = {}, turn = () => new Promise((r) => setImmediate(r)), grew = () => lineCount(landedFile(f)) - ANCHORS;
  let coming = null, loading = null, land = null, waited = 0, done = false; const landing = new Promise((r) => { land = r; });
  const w = await quiet(async () => engineOf(E, d, { _cost: () => 0, ingestRemoteEvents() { }, ledgerLoading: () => loading, rowsUnderWay: () => coming, rowsRead: () => { waited++; return landing; }, whenWarm: () => landing }));
  await quiet(() => w.eng.usageAnchors.prime()); moveCache(d, 'A', d.last.A.fetchedAt + 600e3);
  const run = quiet(() => w.eng.sweepUsageAnchors()).then(() => { done = true; });   // it has begun, and nothing was on its way
  if (how === 'loading') loading = { bytesLeft: 1 }; else coming = { underWay: true, bytesLeft: null, ...(how === 'late' ? { late: true } : {}) };
  for (const end = performance.now() + 5000; !done && !waited && performance.now() < end;) await turn();
  for (let k = 0; k < 20; k++) await turn();
  o.waits = !done; o.meanwhile = grew(); coming = loading = null; land(); await run; o.after = grew();
  if (how !== 'soon') { await quiet(() => w.eng.sweepUsageAnchors()); o.next = grew(); }
  return o;
};
{
  const WAIT = '        const rows = _wholeLedger.rowsIn(); if (!rows) break;\n        await rows;\n', SKIP = '      if (_wholeLedger.loading()) continue;';
  const soon = await rowsCome(ENG), late = await rowsCome(ENG, 'late'), load = await rowsCome(ENG, 'loading');
  ok(soon.waits && soon.meanwhile === 0 && soon.after === 1, '⑪ rows on their way: the step waits, and its one line is written once they are in', soon);
  ok([late, load].every((r) => !r.waits && r.after === 0 && r.next === 1), '⑪ late, or the ledger loading: the sweep goes on without that group and writes nothing of it; the next sweep does', { late, load });
  const noSkip = anchored(E_SRC, SKIP, '      ', 'written whatever the ledger says'), r1 = await rowsCome(M.load('src/server/usage-pool-engine.js', anchored(noSkip, WAIT, '        break;\n', 'the step does not wait'), 'sweep-no-wait')), r2 = await rowsCome(M.load('src/server/usage-pool-engine.js', noSkip, 'sweep-late'), 'late');
  ok(!r1.waits && r1.meanwhile === 1, '⑪ RED CONTROL (no wait): the line is written without the rows', r1);
  ok(!r2.waits && r2.after === 1, '⑪ RED CONTROL (the wait alone): with the rows late, the line is written without them', r2);
}
// ═══ ⑫ B-f8f8: the past readings of the fresh account cannot be read ═══
console.log('\n— ⑫ past readings that cannot be read: no anchor is written over them; the next sweep after the disk answers writes it');
const unreadScene = async (E) => {
  const d = seedData(), f = d.last.A.file, o = {}, real = fs.promises.readFile, grew = () => lineCount(landedFile(f)) - ANCHORS; let broken = true;
  fs.promises.readFile = async function (p0, ...a) { if (broken && typeof p0 === 'string' && path.resolve(p0) === f) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return real.call(this, p0, ...a); };
  try {
    const w = await quiet(async () => engineOf(E, d));
    await quiet(() => w.eng.usageAnchors.prime()); moveCache(d, 'A', d.last.A.fetchedAt + 600e3);
    await quiet(() => w.eng.sweepUsageAnchors()); o.unread = grew();
    broken = false; const m = w.est._notReadMarks && w.est._notReadMarks.get(f); o.marked = !!m; if (m) m.retryAt = 0;   // its window is over
    await quiet(() => w.eng.sweepUsageAnchors()); o.after = grew();
    return o;
  } finally { fs.promises.readFile = real; }
};
{
  const cure = await unreadScene(ENG), cut = await unreadScene(M.load('src/server/usage-pool-engine.js', anchored(E_SRC, VIEW_FAILED, '', 'an anchor over readings that could not be read'), 'unread-written'));
  ok(cure.unread === 0 && cure.marked && cure.after === 1, `⑫ A's past readings cannot be read (EIO): ${cure.unread} lines written over them; the next sweep, once the disk answers, writes its one (${cure.after})`, cure);
  ok(cut.unread === 1, '⑫ RED CONTROL (the look at the view cut): the anchor is written without the accounts its past readings name', cut);
}
report();
