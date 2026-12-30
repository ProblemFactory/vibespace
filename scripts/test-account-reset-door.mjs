#!/usr/bin/env node
// THE ACCOUNT-RESET-DOOR DRILL (lane account-reset-door, the owner 2026-11-11: «我手动reset过帐号之后没法通知vibespace…» ·
// «这又是啥？？» · «我甚至试图这么切换也不行» · «你有办法探测到 reset 嘛？»). Every leg runs on THIS tree and, as its red
// controls, on git archives of master 5c77612ef (2.369.393) and of rounds 1 (18104c29c) and 2 (db0e0220b) — each probed
// first, a clone without one SKIPs its controls by name, §75. THE FAST ROW runs this tree's legs alone (the fast sum's cap
// had 0.68 s left); scripts/test-account-reset-door-controls.mjs (heavy) runs the same file WITH its red controls:
//   ① THE CLAIM IS A VIEW — a person's «I reset this» names its LANES (quota-model's limit ids); a claimed lane older than
//     the claim reads 'reset-unconfirmed', an unclaimed lane stays its reading, a lane read after the claim is itself.
//   ② ONE READING DOOR (ROOT 1) — the REAL pool engine after its own sweepUsageAnchors: the chooser, the verdict, the
//     per-session pass and the pool switch all see the claim, in either order, across ticks; the placement is said once
//     and only when the claim decided it; the estimate (the rings') starts at the claim.
//   ③ A LANE IS NAMED BY ITS LIMIT AND DATED BY ITS OWN WINDOW (ROOT 2) — each producer's real write shape (the panel, the
//     shipped statusline, a rate_limit_event, the CLI's limit banner, the stream wall) settles its own lane and no other;
//     a reset is compared on the raw pair, never a wall's mark or a late record stamped at arrival.
//   ④ THE STORE — refusals; a 7-day-only reading never settles a model cap; contradicted said once; confirmed; 7 days; a
//     reading that states no spend confirms nothing; the file shape-checked at load (dropped + said once), a flush on stop;
//     a reset seen is said once per (lane, reset ± 60 s), across a restart.
//   ⑤ THE DOOR — POST /api/accounts/:id/reset-claim through the REAL setupUsage: any Bearer 403, unknown 404, another
//     harness's row 409 by name, no reading 409, /api/usage serves the VIEW and never throws on a bad claims file, every
//     device told, no vendor call; ⟳'s whole answer is the pool's cause (the owner's morning: no «re-login»).
//   ⑥ A WALL IS NAMED BY WHAT IS TRUE NOW — the unlock drops the locked facts and re-sweeps.
//   ⑦ ONE SENTENCE PER SENTENCE — «Refresh all» groups by what it says; the server's door per cause = the client's.
//   ⑧ WIRING — every engine read of the usage cache is the door or a named stamp read; the lane's walls lift by lane.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { verdictOf } from './lib/check.mjs';
import { answered } from './lib/status-line-answer.mjs';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'b19f0ecdb';   // master under this commit (2.369.396) — a sha the repository has
const K1R1 = 'b05ea2098';   // K1 round 1 (one basis per connected set of pools) — the per-pool leg's red tree (ref account-reset-door-k1r1)
const MERGED397 = 'c3215f7b5';
const REL397 = 'fd4acdc61';   // the 2.369.397 release (K1 rode it) — K2's and K3's red tree   // the .397 pre-bump tip (the door × relearn, the basis decided per call) — K1's red tree
const ROUND1 = '18104c29c'; // this lane's round 1 (its acceptance said: not accepted) — round 2's pins are red there
const ROUND3 = 'cedee3d11'; // round 3 (not accepted: the sibling fan-out wrote a refusal without its stamp…) — round 4's pins are red there
const ROUND4 = 'd0c5a8799'; // round 4 (not accepted: the status rule silenced a real reset after an honest 100 %) — round 5's pins are red there
const ROUND2 = 'db0e0220b'; // round 2 (not accepted: a refusal over a mark, a rejection's 100 %, a twin's bucket…) — round 3's pins are red there
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-reset-door-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
let passed = 0, failed = 0;
const say = console.log.bind(console);
// B-9a24 U1 follow (r5135 law 1): a leg's control whose plant was never in force is a COUNTED SKIP — said, and never ALL PASS over it
let legSkips = 0;
const skip = (m) => { legSkips++; say(`  ⚠ SKIP: ${m}`); };
function ok(c, name, detail) { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; say(`  ✓ ${name}`); } else { failed++; say(`  ✗ ${name}${detail === undefined ? '' : ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700)}`); } return !!c; }
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
// B-9a24 U1 follow (r5505): a copy of tree T where ONLY src/server/usage-pool-engine.js carries a plant (`from` → `to`, `from` once);
// every other file is the tree's own by symlink; the edit is editAnchor's (an anchor not there once is RED by name). → { M, planted }
function engineCopyOf(T, from, to, tag) {
  const pairs = Array.isArray(from) ? from : [[from, to]];   // r5798: several plants at once (the tip as it stood: two lines)
  const ENG = fs.readFileSync(path.join(T, 'src/server/usage-pool-engine.js'), 'utf8');
  const M = fs.mkdtempSync(path.join(ROOT, tag + '-')), lnk = (rel) => fs.symlinkSync(path.join(T, rel), path.join(M, rel));
  for (const e of fs.readdirSync(T)) if (e !== 'src') { try { lnk(e); } catch { } }
  fs.mkdirSync(path.join(M, 'src', 'server'), { recursive: true });
  for (const e of fs.readdirSync(path.join(T, 'src'))) if (e !== 'server') lnk(path.join('src', e));
  for (const e of fs.readdirSync(path.join(T, 'src', 'server'))) if (e !== 'usage-pool-engine.js') lnk(path.join('src', 'server', e));
  let mut = ENG;
  for (const [f, t] of pairs) mut = editAnchor(mut, f, t, 'src/server/usage-pool-engine.js');
  fs.writeFileSync(path.join(M, 'src/server/usage-pool-engine.js'), mut);
  return { M, planted: pairs.every(([f, t]) => mut.includes(t) && !mut.includes(f)) };
}
// the release's burst: the member wake fires every waiting conversation at once (wake-paced's red control, and wake-press-door's)
function wakeBurstCopy(T) {
  return engineCopyOf(T, "      try { if (paceContinue(id, memberId, 'wake', `${nameOf(memberId)} 已恢复可用`, 'member-usable', `${journalWordOf(memberId)} 已恢复可用`)) out.fired.push(id); } catch (e) { console.warn('[auto-resume] wake fire failed:', e.message); }",
    "      try { if (ar.fireNow(id, `${nameOf(memberId)} 已恢复可用`, { cause: 'member-usable' })) out.fired.push(id); } catch (e) { console.warn('[auto-resume] wake fire failed:', e.message); }   // the plant: the release's burst", 'wake-burst');
}
// r6332 (3): the same for ANY one product file of the tree (auto-resume's reds: around the spend authorizer, around the breaker)
function fileCopyOf(T, rel, pairs, tag) {
  const SRC = fs.readFileSync(path.join(T, rel), 'utf8'), M = fs.mkdtempSync(path.join(ROOT, tag + '-'));
  const parts = rel.split('/'), mirror = (dir, depth) => {
    for (const e of fs.readdirSync(path.join(T, dir))) {
      const r0 = dir ? path.join(dir, e) : e;
      if (depth < parts.length - 1 && e === parts[depth]) { fs.mkdirSync(path.join(M, r0), { recursive: true }); mirror(r0, depth + 1); }
      else if (r0 !== rel) { try { fs.symlinkSync(path.join(T, r0), path.join(M, r0)); } catch { } }
    }
  };
  mirror('', 0);
  let mut = SRC;
  for (const [f, t] of pairs) mut = editAnchor(mut, f, t, rel);
  fs.writeFileSync(path.join(M, rel), mut);
  return { M, planted: pairs.every(([f, t]) => mut.includes(t) && !mut.includes(f)) };
}
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const quiet = async (fn) => { const o = console.log, w = console.warn, e = console.error, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = console.log; console.error = console.log; try { const r = await fn(); return { r, lines }; } finally { console.log = o; console.warn = w; console.error = e; } };

function archive(rev, tag) {
  try {
    if (spawnSync('git', ['cat-file', '-e', `${rev}^{commit}`], { cwd: REPO }).status !== 0) return null;
    const ar = spawnSync('git', ['archive', '--format=tar', rev, 'src', 'data/bin', 'package.json', 'public/style.css', 'scripts/ci.mjs'], { cwd: REPO, maxBuffer: 1 << 30 });   // + the two files the page leg reads (K3)
    if (ar.status !== 0) return null;
    const dst = path.join(ROOT, tag); fs.mkdirSync(dst, { recursive: true });
    if (spawnSync('tar', ['-x', '-C', dst], { input: ar.stdout, maxBuffer: 1 << 26 }).status !== 0) return null;
    fs.symlinkSync(fs.realpathSync(path.join(REPO, 'node_modules')), path.join(dst, 'node_modules'));
    const bv = path.join(REPO, 'src/lib/build-version.js');
    if (fs.existsSync(bv) && !fs.existsSync(path.join(dst, 'src/lib/build-version.js'))) fs.copyFileSync(bv, path.join(dst, 'src/lib/build-version.js'));
    return dst;
  } catch { return null; }
}
const reqOf = (T) => createRequire(path.join(T, 'package.json'));
const esm = (T, rel) => import(pathToFileURL(path.join(T, rel)).href);
const NOW = Date.now(), S = Math.floor(NOW / 1000), H = 3600e3, RC = S + 4 * 86400;
const FABLE = 'model:fable';
// THE LANE KEYS OF THE TREE UNDER TEST: round 1 (18104c29c) spelled them '5h' / '7d' / 'cap:<name>' — its red controls are
// asked in its own spelling, so each is red for what it does, never for a name
const K = (T) => { let q = null; try { q = reqOf(T)('./src/quota-model.js'); } catch { } return q && typeof q.laneOfBucket === 'function' ? { five: 'plan:5h', week: 'plan:7d', fable: FABLE } : { five: '5h', week: '7d', fable: 'cap:fable' }; };
// the owner's morning: a panel read 836 min ago left the Fable cap at 97 %, a turn re-read 5h/7d an hour ago
const reading = ({ at = NOW - H, capAt = NOW - 836 * 60e3, fable = 0.97, weekly = 0.08, five = 0.2 } = {}) => ({
  fetchedAt: at, scopedFetchedAt: capAt, source: 'on-demand',
  fiveHour: { utilization: five, resetsAt: S + 3600 }, sevenDay: { utilization: weekly, resetsAt: S + 3 * 86400 },
  scopedWeekly: [{ name: 'Fable', utilization: fable, resetsAt: RC }],
});
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });

// ── a store + the one write path, as the hub wires them (usage-routes: onVendorReset → noteResetSeen) ──────────────────
function writeWorld(T, { claimAt = NOW - 30 * 60e3, prev = reading() } = {}) {
  const r = reqOf(T);
  const W = r('./src/usage-cache-write.js'), C = r('./src/usage-reset-claim.js');
  const dir = fs.mkdtempSync(path.join(ROOT, 'cache-'));
  let t = claimAt; const lines = [];
  const store = C.create({ file: null, now: () => t, log: (l) => lines.push(String(l)) });
  const heard = [];
  const mine = (e) => !e.cacheDir || path.resolve(e.cacheDir) === path.resolve(dir);
  const offs = [typeof W.onVendorReset === 'function' ? W.onVendorReset((e) => { if (!mine(e)) return; heard.push(e); try { store.noteResetSeen(e.key, e.resets); } catch { } }) : () => { },
    typeof W.onLanesRead === 'function' ? W.onLanesRead((e) => { if (mine(e)) try { store.noteLanesRead(e.key, e.lanes); } catch { } }) : () => { }];
  const off = () => offs.forEach((f) => f());
  const o = console.log, w = console.warn; console.log = () => { }; console.warn = () => { };
  try { W.writeCacheObject({ cacheDir: dir, key: 'sub-a', obj: prev, measuredAt: prev.fetchedAt, source: prev.source, backend: 'claude' }); } finally { console.log = o; console.warn = w; }
  return { r, W, C, dir, store, heard, lines, off, at: (v) => { t = v; }, read: () => W.readCacheObject(dir, 'sub-a') };
}
const muted = (fn) => { const o = console.log, w = console.warn, e = console.error; console.log = () => { }; console.warn = () => { }; console.error = () => { }; try { return fn(); } finally { console.log = o; console.warn = w; console.error = e; } };
const outcomes = (x) => x.store.outcomesOf('sub-a').map((o) => `${o.lane}:${o.state}`).sort().join(',');
// the producers' REAL write shapes
const PRODUCERS = {
  panel: (x, { fable, five = 0.21, weekly = 0.09, at = Date.now() }) => muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: 'sub-a', obj: { ...x.read(), limits: undefined, fetchedAt: at, scopedFetchedAt: at, source: 'on-demand',
    fiveHour: { utilization: five, resetsAt: S + 3600 }, sevenDay: { utilization: weekly, resetsAt: S + 3 * 86400 }, scopedWeekly: [{ name: 'Fable', utilization: fable, resetsAt: RC }] }, measuredAt: at, source: 'on-demand', backend: 'claude', authoritativeScopes: ['model'],
    ...(typeof x.W.lanesReadAt === 'function' ? { stated: { fiveHour: {}, sevenDay: {}, scopedWeekly: [{ name: 'Fable' }] } } : {}) })),   // usage-routes' panel: `stated: cliPanel` (pinned)
  // the shipped statusline (data/bin/vibespace-usage) writes the file ITSELF; its reader compares it (usage-routes ingest)
  statusline: (x, { fable = null, overageIncluded = null, onlyScoped = false, T }) => {
    const before = x.read();
    const rl = onlyScoped ? {} : { five_hour: { used_percentage: 21, resets_at: S + 3600 }, seven_day: { used_percentage: 9, resets_at: S + 3 * 86400 } };
    if (fable != null) rl.model_scoped = [{ display_name: 'Fable', utilization: fable, resets_at: RC }];
    if (overageIncluded != null) rl.seven_day_overage_included = { used_percentage: overageIncluded, resets_at: RC };
    const env = { PATH: path.dirname(process.execPath) + ':/usr/bin:/bin', VIBESPACE_USAGE_CACHE: x.dir, VIBESPACE_ACCOUNT_KEY: 'sub-a', HOME: ROOT };
    const f = path.join(x.dir, 'sub-a.json'), old = new Date(Date.now() - 60e3); try { fs.utimesSync(f, old, old); } catch { }   // past its 8 s write throttle
    const p = spawnSync(process.execPath, [path.join(T, 'data/bin/vibespace-usage')], { input: JSON.stringify(answered(x.dir, { session_id: 's1', rate_limits: rl })), env, timeout: 10000 });
    const after = x.read();
    muted(() => { if (typeof x.W.noteDirectWrite === 'function') x.W.noteDirectWrite('sub-a', before, after, { cacheDir: x.dir }); else if (typeof x.W.noteVendorResets === 'function') x.W.noteVendorResets('sub-a', before, after); });
    return p.status;
  },
  'rate-limit-event': (x, { kind = 'fiveHour', utilization, resetsAt = S + 3600, status = 'allowed', source, now = Date.now(), scopedName = null }) => muted(() => x.r('./src/rate-limit-capture.js').captureRateLimitEvent({ cacheDir: x.dir, key: 'sub-a', identityIds: ['sub-a'],
    ev: { kind, status, utilization, resetsAt, overage: {}, ...(scopedName ? { scopedName } : {}) }, now, ...(source ? { source } : {}) })),
  // the CLI's own limit banner: markLimitBanner's write (the scoped bucket bumped dead, fetchedAt now, limits dropped)
  banner: (x) => muted(() => { const c = { ...x.read() }; c.scopedWeekly = (c.scopedWeekly || []).map((b) => (/fable/i.test(b.name) ? { ...b, state: undefined, utilization: 1, status: 'limited' } : b)); c.fetchedAt = Date.now(); c.source = 'limit-banner'; delete c.limits;
    return x.W.writeCacheObject({ cacheDir: x.dir, key: 'sub-a', obj: c, measuredAt: c.fetchedAt, source: 'limit-banner', backend: 'claude', ...(typeof x.W.lanesReadAt === 'function' ? { stated: [FABLE], refused: [FABLE] } : {}) }); }),   // the engine's markLimitBannerNow call (the wiring leg pins it)
  // the stream wall (src/server/stream-wall.js): ONE typed limit named by its id, the file's other fields carried
  'stream-wall': (x) => muted(() => { const q = x.r('./src/quota-model.js'); const prev = x.read(); const { limits: _l, source: _s, ...carried } = prev; const at = Date.now();
    const set = q.makeLimitSet({ identity: 'sub-a', fetchedAt: null, source: 'stream', limits: [q.makeLimit({ limitId: FABLE, name: FABLE, scope: 'model', source: 'stream', fetchedAt: at, windows: [{ kind: '7d', usedPct: 100, resetsAt: RC, measuredAt: at }] })] });
    return x.W.writeCacheObject({ cacheDir: x.dir, key: 'sub-a', obj: { ...carried, backend: 'claude', source: 'stream' }, set, measuredAt: at, source: 'stream', backend: 'claude', ...(typeof x.W.lanesReadAt === 'function' ? { stated: [FABLE], refused: [FABLE] } : {}) }); }),   // src/server/stream-wall.js's call (pinned)
};
const require_overlay = (T) => reqOf(T)('./src/usage-estimator.js').overlayCache;
const laneUsedOf = (w) => (w ? (w.usedPct ?? (w.utilization != null ? Math.round(w.utilization * 10000) / 100 : null)) : null);
const capOf = (q, v) => (v && Array.isArray(v.scopedWeekly) ? v.scopedWeekly.find((b) => /fable/i.test(b.name)) : null);
const capState = (q, v) => { const b = capOf(q, v); return b ? q.windowDisplay(b, Date.now()).state : 'none'; };

// ── the REAL pool engine (the storm harness shape): two members, Fable 100 % on both, the pool default on B ──────────────
// B-9a24 U2 (r5798): THE OFFER's SCENE — N conversations armed on A (and one on B), the hub restarted (a new auto-resume over the same
// data folder), then ONE reading of A filed by a refresh's write. Options: the gate ('real' = the engine's own beforeAutoResumeFire with a
// usage probe that COUNTS its starts; 'veto' = a gate that refuses), the spend authorizer's answer, a continue already pending on one
// conversation (the breaker's fire-pending), the week's use on A, and an account that walls again after the k-th continue
// r12405: THE SCENE's STOP IS THE HUB's — server.js shutdownNow begins the writer's exit and runs its rank-0 flush in ONE statement, its
// last flush beside process.exit, nothing that yields between (hubStopPinned: pinned in wake-stop, so the scene cannot drift from it
// again). A stop comes in a turn of its own (a signal), never inside a delivery. The hub's other stops between its two flushes are not
// this scene's; a hub then exits — the scene goes on only to read what its queue did after the stop
const hubStop = (W) => { W.beginExit(); W.exitFlush({ only: 'rank0' }); W.exitFlush({ debtMs: 0 }); };
// r13188: the statement is found by WHAT IT SAYS, wherever it stands in the body (a lawful line above it — the hub's memory mark,
// hubMemory.stop(), a synchronous rank-0 dirty the exit flush lands — once read as a red by its position); it comes before the last flush
const hubStopPinned = (src) => {
  const i = src.indexOf('\nfunction shutdownNow() {\n'); if (i < 0) return false;
  const body = src.slice(i, src.indexOf('\n}\n', i));
  const begun = body.search(/SW0\.beginExit\(\); SW0\.exitFlush\(\{ only: 'rank0' \}\);/), last = body.search(/\.exitFlush\(\{ debtMs: [^\n]{0,60}?\}\); \} catch \{\} try \{ dataDrive\.atStop\(\); \} catch \{\} process\.exit\(/);   // (behind the last flush the pages hear, in the same turn, that it lies on the disk: row B-574d (c))
  return begun >= 0 && last > begun && !/\bawait\b|\.then\(|setTimeout\(|setImmediate\(|queueMicrotask\(/.test(body);
};
/** B-f8f8: each member's past readings are read off the loop at the first ask, and its pool reads all its members raw until they are home. The pool is then
 *  decided once more, whole (a flip of its basis): a scene that counts who is moved and continued begins behind it. Here no member has any on the disk */
const pastHome = async (est, ids) => {
  if (!est || typeof est.basisRaw !== 'function') return;   // an older tree
  for (let i = 0; est.basisRaw(ids); i++) { if (i >= 2500) throw new Error('the past readings of the scene\'s members were not read'); await new Promise((res) => setTimeout(res, 2)); }
};
async function offerScene(tree, { n = 3, gate = 'real', spend = true, pending = null, weekly = 0.08, rewallAfter = 0, second = true, waitMs = 2000, armWith = { bucket: 'fiveHour' }, vetoAfterAsk = false, moveTo = null, wallB = false, road = 'offer', paceMs = 5, spendCap = null, during = null, exitAfter = 0, rejectPending = false, breakerSplit = null, claimGate = null, backToA = null, followDefault = false, remote = null } = {}) {
  const r = reqOf(tree), AR = r('./src/server/auto-resume.js'), W = r('./src/usage-cache-write.js'), SW = r('./src/store-writer.js');
  let real = null, probes = 0, gates = 0, spendAsked = 0, filedAsks = 0, turn = 0, ticking = false, vetoed = false, movedTo = null, rewall = () => { };
  const turns = [];   // r6332 (1): the loop turn of each whole-verdict ask (a setImmediate ticker counts the turns)
  const gateTurns = [], approved = new Set(), arLogs = [], notices = [];   // r6432: auto-resume's journal and the lines said in a conversation   // U2b: the loop turn each gate was entered in; the conversations the guard let through
  const W2 = exitAfter ? SW.create({ log: { log() { }, warn() { }, error() { } } }) : null;   // U2b: a writer of the scene's own, so a stop of it touches no other leg
  const probe = Object.assign(async () => { probes++; return false; }, { refusal: () => null });
  const x = engineWorld(tree, { def: followDefault ? 'A' : 'B', probe, offerTiming: { paceMs, gateWaitMs: 2000, floorMs: 0, pollMs: 2 },   // r6484 (2): a default on the walled A
    ar: { ...(road !== 'offer' ? { fireNow: (...a) => real.fireNow(...a), armStamp: (id) => (typeof real.armStamp === 'function' ? real.armStamp(id) : null), breakerSays: (id) => (id === breakerSplit ? { ok: false, reason: 'backoff', key: null, retryAt: Date.now() } : typeof real.breakerSays === 'function' ? real.breakerSays(id) : null),   // r6465: the split placed — the breaker's own clock read an instant before its retryAt
      sayRefusal: (...a) => (typeof real.sayRefusal === 'function' ? real.sayRefusal(...a) : false), enabledFor: (s0) => real.enabledFor(s0) } : {}), armedIds: () => real.armedIds(), statusFor: (id) => real.statusFor(id), noteQuotaReading: (...a) => real.noteQuotaReading(...a), noteLanesOffered: (id, rows, o = {}) => {
      if (typeof real.noteLanesOffered !== 'function') return undefined;
      const o2 = { ...o }; if (typeof o.onFiled === 'function') o2.onFiled = () => { filedAsks++; turns.push(turn); return o.onFiled(); };
      const r0 = real.noteLanesOffered(id, rows, o2);
      if (vetoAfterAsk && !vetoed && r0 && r0.fired) { vetoed = true; rewall(); }   // r6332 (3): the account walls again between the ask and the gate's own turn
      return r0;
    } } });
  await pastHome(x.est, Object.values(x.id));
  const raw = JSON.parse(fs.readFileSync(path.join(x.cacheDir, x.id.A + '.json'), 'utf8'));
  fs.writeFileSync(path.join(x.cacheDir, x.id.A + '.json'), JSON.stringify({ ...raw, fiveHour: { ...raw.fiveHour, utilization: 1.0 }, scopedWeekly: [{ ...raw.scopedWeekly[0], utilization: 0.1 }] }));
  const ids = Array.from({ length: n }, (_, i) => 's' + (i + 1)), ss = ids.map((sid) => x.mkSession(sid, 'A'));
  if (followDefault) for (const sid of ids) { try { x.am.dropSessionPoolLink(x.P, sid, (f) => { try { fs.unlinkSync(f); } catch { } }); } catch { } }   // r6484 (2): they follow the pool default (A), no own link
  if (remote) { const i = ids.indexOf(remote); if (i >= 0) ss[i].host = 'h-remote'; }   // r6484 (2): one follower runs on another device
  const sB = x.mkSession('sB', 'B');
  for (const s0 of [...ss, sB]) s0._autoResume = true;
  const dataDir = fs.mkdtempSync(path.join(ROOT, 'arn-')), sent = [], at = [];
  if (wallB) { const rb = JSON.parse(fs.readFileSync(path.join(x.cacheDir, x.id.B + '.json'), 'utf8')); fs.writeFileSync(path.join(x.cacheDir, x.id.B + '.json'), JSON.stringify({ ...rb, fiveHour: { ...rb.fiveHour, utilization: 1.0 } })); }
  rewall = () => { const t = Date.now(); muted(() => W.writeCacheObject({ cacheDir: x.cacheDir, key: x.id.A, obj: { ...raw, fetchedAt: t, source: 'on-demand', fiveHour: { utilization: 1.0, resetsAt: S + 5 * 3600 }, sevenDay: { ...raw.sevenDay, utilization: weekly }, scopedWeekly: [{ ...raw.scopedWeekly[0], utilization: 0.1 }] }, measuredAt: t, source: 'on-demand', backend: 'claude' })); };
  const mkAR = () => AR.create({ dataDir, activeSessions: x.sessions, serverSetting: () => true, log: (l) => arLogs.push(String(l)), notify: (nid, s0, text) => notices.push({ id: nid, text: String(text) }),
    ...(road !== 'offer' ? { beforeClaim: claimGate || ((cid, s0, o) => x.eng.beforeClaimFire(cid, s0, o)),   // the press's own gate, as server.js wires it (r6466 (a): or a leg's own, held)
      authorizeSpendBatch: (items) => ({ ok: true, attended: true, holds: items.map((it) => ({ sessionId: it.id, identity: it.identity, hold: 'hp-' + it.id })) }), releaseSpend() { }, renewSpend() { }, noteBatchSpend() { } } : {}),   // …and the press's attended door
    sendToSession: (id) => { sent.push(id); at.push(Date.now()); if (rewallAfter && sent.length === rewallAfter) rewall(); if (exitAfter && sent.length === exitAfter) setImmediate(() => hubStop(W2)); return true; },   // r12405: the HUB's stop, in a turn of its own
    fireIdentity: (id, s0) => { try { return x.eng.fireIdentityFor(s0); } catch { return null; } },
    beforeFire: gate === 'real' ? (id, s0) => { gates++; gateTurns.push(turn); return x.eng.beforeAutoResumeFire(id, s0); } : () => { gates++; gateTurns.push(turn); return gate !== 'veto'; },
    authorizeSpend: (id) => { spendAsked++; if (!spend) return { ok: false, why: 'day-cap' }; if (spendCap != null && !approved.has(id) && approved.size >= spendCap) return { ok: false, why: 'hour-cap' }; approved.add(id); return { ok: true }; }, noteSpend() { },
    ...(W2 ? { storeWriter: W2 } : {}) });
  real = mkAR();
  for (const [i, sid] of [...ids, 'sB'].entries()) if (road === 'offer' || sid !== 'sB') real.armIfEnabled(sid, [...ss, sB][i], Date.now() + 3600e3, '5h limit', { ...armWith });   // the wake road: B's wait unarmed (the wake's own pool pass would move and fire it at once, U2b-2's road)
  if (pending) {   // a continue delivered and not answered yet (the breaker's «fire-pending»), then the conversation armed again
    const g0 = gates; real.fireNow(pending, 'a continue still out', {}); gates = g0;
    for (let i = 0; i < 1500 && !sent.includes(pending); i++) await new Promise((res) => setTimeout(res, 2));   // r6432: on the FACT that it landed (the real gate takes its turns), bounded 3 s
    sent.length = 0; at.length = 0;
    if (rejectPending) real.noteFireOutcome(pending, false, 'usage limit');   // r6432 (1): the account rejected it — the breaker's same-identity quarantine
    real.armIfEnabled(pending, ss[ids.indexOf(pending)], Date.now() + 3600e3, '5h limit', { bucket: 'fiveHour' });
  }
  try { (W2 || SW.storeWriter()).flushSync([path.join(dataDir, 'auto-resume.json')]); } catch { }
  real = mkAR();   // THE RESTART: a new auto-resume over the same data folder — its waits are the ones on disk
  const armedAfter = real.armedIds().length;
  const spelling = ss.every((s0) => { try { return String(x.eng.fireIdentityFor(s0).key) === String(x.id.A); } catch { return false; } });
  await new Promise((res) => setTimeout(res, 5));
  ticking = true; { const tick = () => { turn++; if (ticking) setImmediate(tick); }; setImmediate(tick); }
  const now = Date.now();
  if (road === 'move') {   // U2b-2: B's reading lands (usable, NO event) and B's wake runs: its pool pass moves the conversations off the walled A onto B
    const rb = JSON.parse(fs.readFileSync(path.join(x.cacheDir, x.id.B + '.json'), 'utf8'));
    fs.writeFileSync(path.join(x.cacheDir, x.id.B + '.json'), JSON.stringify({ ...rb, fetchedAt: now, source: 'on-demand', fiveHour: { utilization: 0.03, resetsAt: S + 5 * 3600 }, sevenDay: { ...rb.sevenDay, utilization: 0.08 }, scopedWeekly: [{ ...rb.scopedWeekly[0], utilization: 0.1 }] }));
    muted(() => x.eng.onMemberReadingFresh(x.id.B, 'a refresh of B', { at: now }));
    if (during) during({ real, x, ss });
    if (backToA) {   // r6466 (e): one moved conversation's link goes back onto A while its move is queued, and A's reading is FILED (the offer road)
      x.am.ensureSessionPoolLink(x.P, backToA, x.id.A, { why: 'moved back while queued' });
      W.writeCacheObject({ cacheDir: x.cacheDir, key: x.id.A, obj: { ...raw, fetchedAt: now, source: 'on-demand', fiveHour: { utilization: 0.03, resetsAt: S + 5 * 3600 }, sevenDay: { ...raw.sevenDay, utilization: weekly }, scopedWeekly: [{ ...raw.scopedWeekly[0], utilization: 0.1 }] }, measuredAt: now, source: 'on-demand', backend: 'claude' });   // not muted: the walk may run inside it, and the leg reads its line
    }
  } else if (road === 'wake') {   // U2b: the reading lands with NO event (the offer road stays out) and the member wake runs, as a refresh calls it
    fs.writeFileSync(path.join(x.cacheDir, x.id.A + '.json'), JSON.stringify({ ...raw, fetchedAt: now, source: 'on-demand', fiveHour: { utilization: 0.03, resetsAt: S + 5 * 3600 }, sevenDay: { ...raw.sevenDay, utilization: weekly }, scopedWeekly: [{ ...raw.scopedWeekly[0], utilization: 0.1 }] }));
    muted(() => x.eng.onMemberReadingFresh(x.id.A, 'a refresh of the account', { at: now }));
    if (during) during({ real, x, ss, r, tree });
  } else muted(() => W.writeCacheObject({ cacheDir: x.cacheDir, key: x.id.A, obj: { ...raw, fetchedAt: now, source: 'on-demand', fiveHour: { utilization: 0.03, resetsAt: S + 5 * 3600 }, sevenDay: { ...raw.sevenDay, utilization: weekly }, scopedWeekly: [{ ...raw.scopedWeekly[0], utilization: 0.1 }] }, measuredAt: now, source: 'on-demand', backend: 'claude' }));
  if (moveTo) { x.am.ensureSessionPoolLink(x.P, moveTo, x.id.B, { why: 'moved after the walk' }); movedTo = x.linkOf(moveTo); }   // r6332 (5): its link moves between the walk and its ask
  const until = Date.now() + waitMs;
  // r6432 (2): the wake road judges on the FACT that the queue drained (its own empty mark) and no continue is in flight — never a window
  const drained = () => !!(x.eng._offerIdle && x.eng._offerIdle()) && ss.every((s0) => !s0._arFiring);
  if (road !== 'offer') { while (!drained() && Date.now() < until) await new Promise((res) => setTimeout(res, 5)); }
  // r12405: and on the module's own settle (every continue's record delivered, or its wait put back), within the same bound — never a window
  if (road !== 'offer' && real && typeof real.whenSettled === 'function') await Promise.race([real.whenSettled(), new Promise((res) => setTimeout(res, Math.max(0, until - Date.now())))]);
  else while (sent.length < Math.min(n, rewallAfter || n) && Date.now() < until) await new Promise((res) => setTimeout(res, 5));
  await new Promise((res) => setTimeout(res, 60));
  const first = sent.slice();
  if (second) muted(() => W.writeCacheObject({ cacheDir: x.cacheDir, key: x.id.A, obj: { ...raw, fetchedAt: now + 50, source: 'on-demand', fiveHour: { utilization: 0.04, resetsAt: S + 5 * 3600 }, sevenDay: { ...raw.sevenDay, utilization: weekly }, scopedWeekly: [{ ...raw.scopedWeekly[0], utilization: 0.1 }] }, measuredAt: now + 50, source: 'on-demand', backend: 'claude' }));
  await new Promise((res) => setTimeout(res, 80));
  const gaps = at.slice(1).map((t, i) => t - at[i]);
  ticking = false;
  const left = ids.filter((sid) => { try { return !!real.statusFor(sid).armed; } catch { return false; } });
  return { first, all: sent.slice(), armedAfter, spelling, gaps, probes, gates, spendAsked, filedAsks, turns: turns.slice(), movedTo, gateTurns: gateTurns.slice(), left, arLogs: arLogs.slice(), notices: notices.slice(), drainedAt: road !== 'offer' ? drained() : null };
}
const offerSaid = (z) => `after the restart ${z.armedAfter} waits on disk · the event's account and the fire's identity one spelling: ${z.spelling} · one reading of A filed by a refresh ⇒ continued ${z.first.join(',') || 'nobody'} (gaps ${z.gaps.join('/') || '-'} ms; usage door starts ${z.probes}) · a second reading ⇒ ${z.all.length - z.first.length} more`;
function engineWorld(T, { def = 'B', fableA = 1.0, fableB = 1.0, ar = null, probe = null, offerTiming = null } = {}) {
  const r = reqOf(T);
  const engMod = r('./src/server/usage-pool-engine.js'), { AccountManager } = r('./src/accounts.js'), { ClaudeCodeAdapter } = r('./src/adapters/claude-code.js');
  let claimMod = null; try { claimMod = r('./src/usage-reset-claim.js'); } catch { }
  const root = fs.mkdtempSync(path.join(ROOT, 'eng-')), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
  const am = new AccountManager({ dataDir });
  const id = {};
  for (const tag of ['A', 'B']) { id[tag] = am.createSubscription({ name: 'acct-' + tag.toLowerCase() }).id; fs.writeFileSync(path.join(am.subDir(id[tag]), '.credentials.json'), CREDS(id[tag]), { mode: 0o600 }); }
  const P = am.createPool({ name: 'pool-x' }).id;
  am.setPoolTarget(P, id[def]); am.updatePool(P, { auto: true, hot: true });
  fs.mkdirSync(cacheDir, { recursive: true });
  const rd = (fab, days) => ({ fetchedAt: NOW - H, scopedFetchedAt: NOW - 836 * 60e3, source: 'on-demand', fiveHour: { utilization: 0.2, resetsAt: S + 2 * 3600 }, sevenDay: { utilization: 0.08, resetsAt: S + days * 86400 }, scopedWeekly: [{ name: 'Fable', utilization: fab, resetsAt: S + days * 86400 }] });
  fs.writeFileSync(path.join(cacheDir, id.A + '.json'), JSON.stringify(rd(fableA, 4)));
  fs.writeFileSync(path.join(cacheDir, id.B + '.json'), JSON.stringify(rd(fableB, 3)));
  const sessions = new Map(), arms = [];
  const autoResume = { armIfEnabled: (sid, s, until, why) => arms.push({ sid, why: String(why || '').slice(0, 80) }), noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget(sid, n, reason) { arms.push({ noPoolTarget: reason, sid }); }, statusFor: () => null, enabledFor: () => false, fireNow() { }, askUnpressedRead: () => ({ ok: true }), ...(ar || {}) };   // r5863 (3): + a stand-in door (no floor)   // B-9a24 U1: a leg's own auto-resume seams
  const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  const eng = engMod.create({
    app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: () => { }, serverSetting: () => undefined, getAccounts: () => am,
    getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => autoResume, getQuotaProbe: () => probe, getSessionMetaStore: () => null,
    ...(offerTiming ? { offerTiming } : {}),   // B-9a24 U2: the offer pacer's timing, short in a suite
  });
  const mkSession = (sid, member) => { const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } }, _isStreaming: false, _turnState: 'idle', _spawnModel: 'claude-fable-5-1' }; sessions.set(sid, s); am.ensureSessionPoolLink(P, sid, id[member], { why: 'drill' }); return s; };
  const tagOf = (x) => Object.keys(id).find((k) => id[k] === x) || x;
  const claim = (tag, lanes) => (claimMod ? claimMod.at(dataDir).claim(id[tag], lanes, JSON.parse(fs.readFileSync(path.join(cacheDir, id[tag] + '.json'), 'utf8'))) : { ok: false, code: 'no-module' });
  // the pool reads an estimate only where this instance's verdict is ON (usage-predict P5): this world's estimates are made — stated on
  if (app.locals.usageEstimator) app.locals.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });
  return { r, eng, am, P, id, sessions, arms, mkSession, tagOf, claim, cacheDir, est: app.locals.usageEstimator, linkOf: (sid) => tagOf(am.poolCurrentFor(P, sid)) };
}
// ── K1's world (主开发's rebuild drive-basis shape): a hot pool A, B, C (default A), 5h at 88 / 50 / 30 % read 2 h ago — A sits
// in the raw-usable / estimated-dead band (12 % left raw; 4 % by its burn: the estimate = the reading + 8 points; the hot line is
// 10 % left). `learning` = the member on its first learn (no estimate; basisRaw true for any set that holds it); `pool2` = a
// second pool listing only B (it shares B with the first)
/** the next turn's round has decided (B-54e3: its files are read off the loop first; an older tree decides in the turn itself) */
const decided = async (w) => { for (let k = 0; k < 2; k++) await new Promise((res) => setImmediate(res)); if (typeof w.eng._poolRoundsSettled === 'function') await w.eng._poolRoundsSettled(); };
function basisWorld(T, { learning = 'C', pool2 = false, onProbe = null, tags = ['A', 'B', 'C'], rd = {}, def = 'A', more = [], onFire = null } = {}) {
  const r = reqOf(T);
  const engMod = r('./src/server/usage-pool-engine.js'), { AccountManager } = r('./src/accounts.js'), { ClaudeCodeAdapter } = r('./src/adapters/claude-code.js');
  const root = fs.mkdtempSync(path.join(ROOT, 'basis-')), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
  const am = new AccountManager({ dataDir }), id = {};
  for (const tag of tags) { id[tag] = am.createSubscription({ name: 'acct-' + tag.toLowerCase() }).id; fs.writeFileSync(path.join(am.subDir(id[tag]), '.credentials.json'), CREDS(id[tag]), { mode: 0o600 }); }
  const P = am.createPool({ name: 'pool-x', members: [id.A, id.B, id.C] }).id; am.setPoolTarget(P, id[def]); am.updatePool(P, { auto: true, hot: true });
  const P2 = pool2 ? am.createPool({ name: 'pool-y', members: [id.B] }).id : null;
  if (P2) { am.setPoolTarget(P2, id.B); am.updatePool(P2, { auto: true, hot: true }); }
  const extra = {}; // more pools: [name, member tags] — null = no member list (every subscription of the backend)
  for (const [nm, mem] of more) { extra[nm] = am.createPool({ name: nm, ...(mem ? { members: mem.map((t) => id[t]) } : {}) }).id; am.setPoolTarget(extra[nm], id[(mem || tags)[0]]); am.updatePool(extra[nm], { auto: true, hot: true }); }
  fs.mkdirSync(cacheDir, { recursive: true });
  const rd5 = (u5) => ({ fetchedAt: NOW - 2 * H, source: 'on-demand', fiveHour: { utilization: u5, resetsAt: S + 2 * 3600 }, sevenDay: { utilization: 0.08, resetsAt: S + 4 * 86400 } });
  const R = { A: 0.88, B: 0.5, C: 0.3, D: 0.4, ...rd };
  for (const t of tags) fs.writeFileSync(path.join(cacheDir, id[t] + '.json'), JSON.stringify(rd5(R[t])));
  const sessions = new Map(), arms = [];
  const autoResume = { armStamp: () => 1,   // B-9a24 U2b-2: the stand-in names a wait (armStamp), as auto-resume does: a move's continue goes through the one queue
    armIfEnabled: (sid, s, until, why) => arms.push({ sid, why: String(why || '').slice(0, 100) }), noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget(sid, n, reason) { arms.push({ noPoolTarget: reason, sid }); }, statusFor: () => null, enabledFor: () => false, fireNow(sid, why) { if (onFire) onFire(sid, why); }, armedIds: () => [], refreshStatus() { }, askUnpressedRead: () => ({ ok: true }) };   // r5863 (3): + a stand-in door (no floor)
  const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  const eng = engMod.create({
    app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: () => { }, serverSetting: () => undefined, getAccounts: () => am,
    getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => autoResume, getQuotaProbe: () => (onProbe ? (t) => { onProbe(t); return false; } : null), getSessionMetaStore: () => null,
  });
  const est = app.locals.usageEstimator, st = { learning };
  est.basisRaw = (ids) => !!st.learning && (ids || []).includes(id[st.learning]);
  // the pool reads an estimate only where THIS instance's verdict for its lane is ON (usage-predict P5): this suite's estimates are
  // made, so their verdict is stated — on — and the pool reads them as before
  est.predictVerdict = () => ({ state: 'on', n: 99 });
  est.estimateFor = (aid, raw) => { if (st.learning && aid === id[st.learning]) return null; if (!raw || !raw.fiveHour) return null; return { fiveHour: { ...raw.fiveHour, utilization: raw.fiveHour.utilization + 0.08 }, sevenDay: raw.sevenDay, scopedWeekly: [] }; };
  const mkSession = (sid, member) => { const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } }, _isStreaming: false, _turnState: 'idle', _spawnModel: 'claude-sonnet-4-5' }; sessions.set(sid, s); am.ensureSessionPoolLink(P, sid, id[member], { why: 'drill' }); return s; };
  const mkDirect = (sid, tag) => { const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: id[tag], name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } }, _isStreaming: false, _turnState: 'idle', _spawnModel: 'claude-sonnet-4-5' }; sessions.set(sid, s); return s; };
  const tagOf = (x) => Object.keys(id).find((k) => id[k] === x) || x;
  const viewOf = (rc, ts = ['A', 'B', 'C']) => ts.map((t) => { const c = rc(id[t]) || {}; return `${t}:${Math.round(((c.fiveHour || {}).utilization || 0) * 100)}${c.estimated ? 'e' : 'r'}`; }).join(' ');
  // the learn LANDS: nobody is learning any more, and the estimator says so the way it does when rates land (basisGen)
  const learnLands = () => { st.learning = null; est.basisGen = (est.basisGen || 0) + 1; };
  return { r, eng, am, P, P2, extra, id, sessions, arms, mkSession, mkDirect, tagOf, viewOf, st, est, learnLands, linkOf: (sid) => tagOf(am.poolCurrentFor(P, sid)), defaultOf: () => tagOf(am.poolCurrent(P)) };
}
/** The engine's own anchor sweep, its lines ON DISK: the estimate is made from the file, and since B-574d a line is queued for the store
 *  writer (a hub's next read comes later than that write). An older tree (the controls) appended it in the sweep. */
const swept = async (w) => { const v = await w.eng.sweepUsageAnchors(); let q = null; try { q = w.r('./src/device-audit.js'); } catch { } if (q && q.settleNow && w.eng.usageAnchors) q.settleNow(w.eng.usageAnchors.dir); return v; };
async function enginePass(T, { switchFirst, claim = true }) {
  const w = engineWorld(T);
  const lines = [];
  const run = async (fn) => { const q = await quiet(fn); lines.push(...q.lines); return q.r; };
  await run(() => swept(w));          // the production state: every reading anchored (boot + 20 s, then each minute)
  if (claim) { const c = w.claim('A', [K(T).fable]); if (!c.ok) return { ok: false, detail: `the claim on ${K(T).fable} was refused: ${c.code}` }; }
  const out = { links: [] };
  const tick = async () => { await run(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true })); out.links.push(w.linkOf('s1')); };
  const choose = async () => { out.chooser = w.tagOf(await run(() => w.eng.poolChooserForModel(w.P, { model: 'claude-fable-5-1' }))); if (!w.sessions.has('s1')) w.mkSession('s1', out.chooser === 'A' || out.chooser === 'B' ? out.chooser : 'B'); };
  const verdict = async () => { const v = await run(() => w.eng.quotaVerdictFor(w.P, { model: 'claude-fable-5-1', session: w.sessions.get('s1') })); out.verdict = v && v.usable ? 'usable via ' + w.tagOf(v.viaId) : 'unusable'; };
  if (switchFirst) { w.mkSession('s1', 'A'); await tick(); await choose(); await verdict(); await tick(); await tick(); }
  else { await choose(); await verdict(); await tick(); await tick(); await tick(); }
  const view = w.eng.poolReadCache(w.P)(w.id.A);
  const fab = capOf(null, view);
  out.estFable = fab ? Math.round((Number(fab.utilization) || 0) * 100) : null;
  // B-9a24 U1: an absence check — the pool says nothing «on your reset claim» any more (stale-pins: kept)
  out.spawnSaid = lines.filter((l) => /spawn on .*on your reset claim/.test(l)).length;   // stale-pins: kept
  out.movedSaid = lines.filter((l) => /per-session switch .*on your reset claim/.test(l)).length;   // stale-pins: kept
  out.defaultSaid = lines.filter((l) => /auto-switch .*on your reset claim/.test(l)).length;   // stale-pins: kept
  out.noTarget = w.arms.filter((a) => a.noPoolTarget).length;
  out.w = w;
  return out;
}

// ── THE CENSUS OF EVERY READ OF THE USAGE CACHE (ROOT 1, r3) ─────────────────────────────────────────────────────────────
// A read site = a non-comment line that reads a file or calls a cache reader (readFileSync / readCacheObject /
// readRawUsageCache) and names the cache (USAGE_CACHE_DIR, cacheDir, usage-cache, cacheFileFor) — every spelling, every file
// under src/. Each file's count is a row with why; a file with no row and one site is red, a count that moved is red.
const CACHE_READ_ROWS = {
  'src/server/usage-pool-engine.js': [37, 'B-574d U2a −1: the limit banner\'s two reads and the Codex push\'s, the held fall\'s and the wall\'s take-back stand on the look their own write takes (baseOf, a word this census knows); B-04b2 +1: startFacts (what a start\'s chooser will ask) asks for a member\'s raw reading for its file\'s name, so that it is read ahead of the choice — the answer is thrown away, the choice reads through its own doors · B-f8f8 +2: poolFacts and scopeFacts (what a continue\'s gate asks) ask for a member\'s raw reading so that one that is not kept is written down and read off the loop — the answer is thrown away, the decision behind it reads through its own doors · B-54e3 U1b −5 (主开发 r15710): the folder\'s names for the window guard and the start\'s warm come from the folder\'s kept reply through one line (readingNamesNow), a wall\'s word, the wall\'s room line and the on-demand Codex answer SHOW the kept reply (shownUsageCache), the witness file is held in memory once read (readSidecar: B-403e\'s look-again before its rewrite, and that line, gone); THE reading door (poolReadReading; poolReadCache over it) + reads of STAMPS and refusals, never a quota decision (r3136 −1: the spend guard\'s overage reader reads through readRawReading, the raw read that answers the UNREAD mark — its own line counted once; +1, B-d74f r5331: walkTierSets reads each member\'s raw reading ONCE for a walk\'s credits and paying facts — the overage / credits facts creditsMemberIds and overageInUseIds read, so the three walks read them once, never a quota number; +1, B-6a92 r8: heldLiftFacts reads the row\'s own cache for its identity as the group keys it — its organisation — at the person\'s ⟳ or the approved read, never a quota decision · +1, B-6a92 r6: warmHeldWindows lists the cache keys once per identity-repair run — the start\'s, hourly, its route — so the usage poll reads the held windows from memory; it reads which rows exist, never a quota decision · +1, lane readings-attribution-2 P3: heldFallOf compares ONE parsed record with the account\'s stored lanes — whether the record is written, never what the pool decides · +1, B-2083 unit B (lane lg-recovery, r5294): pinAllPaysOf asks whether the press\'s target member has a raw reading at all — the confirm\'s money sentence («not known yet»), never a quota decision · +4, the turn-wall unit (主开发 r8287 / r8387 / r8421 / r8449, lane bl-accounts), at a rejection only: noteWallBefore copies the member\'s pre-wall reading once per wall, wallWriteOpen and noteWallWrite read what its lanes hold before and after each of the wall\'s own writes, putBackWallWindows reads it at a take-back — which windows are the wall\'s own, never a quota decision): the anchor sweep (persists readings), the api-window sidecar, readRawUsageCache (overage / credits facts, the spend guard, a held record\'s fetchedAt, the wall\'s lane by the stored number, reset credits, a refusal\'s spent window and untils), the writers\' bases (the banner and its twins, get_usage, the codex push), the freshness gate, ownReading'],
  'src/usage-routes.js': [18, 'B-54e3 U1b −2: «is this reading newer» and the claim\'s fallback answer from the kept reply (shownOf); 主开发 r6988 (the reset mark\'s proof) +1: a press read\'s ONE journal line reads back the reading that read just wrote (its counts, never a decision); the passive ingest (the files as stored — /api/usage views them), the models file, host readings, the remote statusline\'s base, the panel\'s base, the repair, the claim route\'s reading, writers\' bases; +1 (r2430): the reload takes the folder\'s own machine-login reading when the identity repair replaced, emptied or stripped it (a repair\'s verdict outranks memory); +1 (r3016): a start judges the copy against the folder\'s own machine-login file (judgedAway, through the kept reply)'],
  'src/reading-repair.js': [16, 'B-54e3 U1b +1: the spelling only — its two window files asked of the disk through the cache module\'s readSidecar (`fresh`), a line this census now knows; the identity repair (its own reads and replace-writes; B-574d: 13 → 15, the two lines that name the ARCHIVE of what it moved — readings-foreign-usage-cache.ndjson, queued and waited for — read no usage cache; 2.369.422 hotfix: the others\' instants read — B-6a92 r2543 — is gone with the standing check, 14 → 13)'],
  'src/usage-cache-write.js': [8, 'B-574d U2a +1: baseOf, the one look of a write, handed to its producer; THE write path (its reader, its file, its sidecars); r3200 +1: the person\'s set-aside of a reading file that cannot be read (its file named, read once more first)'],
  'src/rate-limit-capture.js': [3, 'the event\'s base and its twins\' (a writer): the look each one\'s own write stands on (baseOf, B-574d U2a −1: the line that built the file\'s path is gone)'],
  'src/weekly-lanes-unfold.js': [4, 'the weekly-lanes repair'],
  'src/server/migrations.js': [3, 'the boot migrations over the cache dir'],
  'src/quota-model-migrate.js': [2, 'the backfill migration'],
  'src/server/stream-wall.js': [2, 'the stream wall\'s own write base and its room line'],
  'src/server/usage-answer.js': [1, 'an old answer\'s own write base (主开发 r18190): the file as it stands, so that a figure of unknown time is laid only ahead of it — never a quota decision'],
  'src/server/account-usage-routes.js': [3, 'the accounts routes\' cache paths (an account removed: its files) + the after-turn road\'s cache dir (usage-predict pick 1)'],
  'src/door-reads.js': [2, 'the `.door-reads-` sidecar\'s one reader and lastReadAt\'s read of the stored fetchedAt — a count and a time for the door\'s callers, never a quota decision (usage-predict pick 1)'],
  'src/server/after-turn-read.js': [1, 'the after-turn road\'s ONE fallback read (主开发 r7659 (5)): an account with no door record yet (an install from a build before it) takes its usage cache\'s own fetchedAt as the floor\'s base — kept once it told a time (round 553); a time for the floor, never a quota decision'],
  'src/server/auto-cli-loop.js': [1, 'the auto-cli pacing: the stored fetchedAt / drift'],
  'src/window-stamp.js': [1, 'the established-window sidecar'],
  'src/relogin-known.js': [1, 'whose sign-in a row\'s own is, as it was proved (the `.signin-` sidecar): names and ids only, for the question «the same account?» — never a figure, never a quota decision (2.369.468)'],
  'src/agentd/agentd.js': [1, 'the DEVICE\'s own ~/.vibespace/usage-cache (the usage-scan op) — not the hub\'s'],
  'src/server/agent-tool-generators.js': [1, 'creates data/usage-cache for the shipped statusline'],
  'src/mounts.js': [5, 'another cache named cacheDir (the mounts\' own; the log beside it)'],
  'src/server/browser-keeper.js': [2, 'another cache named cacheDir (the browser\'s)'],
  'src/server/browser-display-config.js': [1, 'another cache named cacheDir (the browser\'s)'],
  'src/server/cli-env.js': [2, 'another cache named cacheDir (a CLI\'s) + the readings folder\'s models list (__models__.json): its path built ONCE (modelsFile) and read with store-read\'s answer, held through store-read-hold (B-f276 slice s1126, lane lg-providers — the cache module\'s reader line of lane lg-store-writes U6.4 gone: −1)'],
};
// r4: EVERY TOUCH, not one spelling — a line that names the cache (USAGE_CACHE_DIR, usage-cache, cacheDir, a cache-file
// builder, a cache reader) and reads it, lists it or BUILDS A PATH into it (a read on the next line starts here), or that
// aliases the dir; async reads (readFile / fs.promises) count like sync ones
const CACHE_NAMED = /USAGE_CACHE_DIR|usage-cache|\bcacheDir\b|cacheFileFor\(|\bfileFor\(|readCacheObject\(|readRawUsageCache\(/;
const CACHE_TOUCH = /readFile|readdir|createReadStream|path\.join\(|cacheFileFor\(|\bfileFor\(|readCacheObject\(|readRawUsageCache\(|\breadCacheJson\(|\breadSidecar\(|\blistCacheDir\(|\bbaseOf\(|\bopen(Sync)?\(/;   // B-574d U2a: baseOf, a producer's base, is a read too; lane lg-store-writes U6.1: the cache module's two readers (readCacheJson / listCacheDir) are reads of the cache too; B-54e3 U1b: and its reader of the two window files
const CACHE_ALIAS = /=\s*(?:[\w.]+\.)?USAGE_CACHE_DIR\s*[;,)]/;
// r5 (smaller 3): THE CACHE DIR UNDER ANOTHER NAME — a file's own aliases of it are collected first (an assignment, a
// DESTRUCTURED name `{ USAGE_CACHE_DIR: X } = …`, a FIELD of another name `this.k = cacheDir` / `{ k: USAGE_CACHE_DIR }`),
// then every line that touches a file through one of them counts as a read of the cache
const DIR_EXPR = String.raw`(?:[\w.]+\.)?(?:USAGE_CACHE_DIR|cacheDir)`;
const ALIAS_DEFS = [new RegExp(String.raw`\b(?:const|let|var)\s+(\w+)\s*=\s*` + DIR_EXPR + String.raw`\s*[;,)]`), new RegExp(String.raw`\b(?:this|\w+)\.(\w+)\s*=\s*` + DIR_EXPR + String.raw`\s*[;,)]`, 'g'), new RegExp(String.raw`\b(\w+)\s*:\s*` + DIR_EXPR + String.raw`\s*[,}]`, 'g')];
function aliasesOf(text) {
  const names = new Set(), fields = new Set();
  for (const l of text.split('\n')) {
    const t = l.trim(); if (t.startsWith('//') || t.startsWith('*')) continue;
    const v = ALIAS_DEFS[0].exec(l); if (v) names.add(v[1]);
    for (const m of l.matchAll(ALIAS_DEFS[1])) fields.add(m[1]);
    for (const m of l.matchAll(ALIAS_DEFS[2])) { if (/\{[^}]*\}\s*=/.test(l)) names.add(m[0].split(':')[1].trim().replace(/[,}]$/, '').trim()); else if (m[1] !== 'cacheDir') fields.add(m[1]); }
    const d = /\{([^}]*)\}\s*=/.exec(l); if (d) for (const part of d[1].split(',')) { const [k, alias] = part.split(':').map((x) => x && x.trim()); if (alias && /^(?:USAGE_CACHE_DIR|cacheDir)$/.test(k)) names.add(alias); }
  }
  for (const n of [...names]) if (!/^\w+$/.test(n) || /^(?:USAGE_CACHE_DIR|cacheDir)$/.test(n)) names.delete(n);
  return { names: [...names], fields: [...fields] };
}
const countReads = (text) => {
  const { names, fields } = aliasesOf(text);
  const via = names.length || fields.length ? new RegExp([...names.map((n) => String.raw`\b${n}\b`), ...fields.map((f) => String.raw`\.${f}\b`)].join('|')) : null;
  return text.split('\n').filter((l) => { const t = l.trim(); return !(t.startsWith('//') || t.startsWith('*')) && ((CACHE_NAMED.test(l) && CACHE_TOUCH.test(l)) || CACHE_ALIAS.test(l) || (via && CACHE_TOUCH.test(l) && via.test(l))); }).length;
};
const _censusOf = new Map();   // one walk of a tree's src/ per run; a planted scratch copy is counted in its file's place
function cacheReadCensus(T, swap = {}) {
  if (!_censusOf.has(T)) {
    const counts = {};
    // a checkout: `git grep` hands back only the lines that read (the fast row's budget); an archive (the controls): a walk
    // a checkout: `git grep -l` names the files that mention the cache at all (the fast row's budget) and each is read
    // WHOLE — its aliases' reads are on lines that do not name it (r5); an archive (the controls): a walk
    const g = fs.existsSync(path.join(T, '.git')) ? spawnSync('git', ['grep', '-I', '-l', '-E', 'USAGE_CACHE_DIR|usage-cache|cacheDir|cacheFileFor\\(|fileFor\\(|readCacheObject\\(|readRawUsageCache\\(', '--', 'src/*.js', 'src/**/*.js'], { cwd: T, encoding: 'utf8', maxBuffer: 1 << 26 }) : null;
    if (g && g.status === 0) {
      for (const rel of g.stdout.split('\n').filter(Boolean)) { const n = countReads(fs.readFileSync(path.join(T, rel), 'utf8')); if (n) counts[rel] = n; }
      _censusOf.set(T, counts);
    }
  }
  if (!_censusOf.has(T)) {
    const counts = {};
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); continue; } if (!e.name.endsWith('.js')) continue;
      const n = countReads(fs.readFileSync(p, 'utf8')); if (n) counts[path.relative(T, p).split(path.sep).join('/')] = n; } };
    walk(path.join(T, 'src'));
    _censusOf.set(T, counts);
  }
  const counts = { ..._censusOf.get(T) };
  for (const [rel, copy] of Object.entries(swap)) { const n = countReads(fs.readFileSync(copy, 'utf8')); if (n) counts[rel] = n; else delete counts[rel]; }
  const total = Object.values(counts).reduce((x, y) => x + y, 0);
  const bad = [];
  for (const [f, n] of Object.entries(counts)) { const row = CACHE_READ_ROWS[f]; if (!row) bad.push(`${f}: ${n} read(s) of the usage cache, no row`); else if (row[0] !== n) bad.push(`${f}: ${row[0]} → ${n} reads — classify the new read, then move the count`); }
  for (const f of Object.keys(CACHE_READ_ROWS)) if (!counts[f]) bad.push(`${f}: a dead row`);
  return { counts, total, bad };
}

// ── the legs: (T) → { ok, detail } ────────────────────────────────────────────────────────────────────────────────────
const LEGS = {
  async 'view'(T) {
    const q = reqOf(T)('./src/quota-model.js');
    if (typeof q.withResetClaim !== 'function') return { ok: false, detail: 'no reset claim view (quotaModel.withResetClaim)' };
    const raw = reading();
    const lanes = q.lanesOfReading(raw).map((x) => x.lane).join(',');
    const v = q.withResetClaim(raw, { lanes: { [K(T).fable]: { at: NOW - 1000 } } });
    const all = q.withResetClaim(raw, { lanes: { [K(T).five]: { at: NOW - 1000 }, [K(T).week]: { at: NOW - 1000 }, [K(T).fable]: { at: NOW - 1000 } } });
    const allStates = ['fiveHour', 'sevenDay'].map((k) => q.windowDisplay(all[k], NOW).state).concat(capState(q, all));
    const newer = q.withResetClaim({ ...raw, scopedFetchedAt: NOW }, { lanes: { [K(T).fable]: { at: NOW - 1000 } } });
    const refusal = q.withResetClaim({ ...raw, limits: [{ limitId: 'model:fable', name: 'Fable', scope: 'model', source: 'stream', fetchedAt: NOW, windows: [{ kind: '7d', usedPct: 100, resetsAt: RC, measuredAt: NOW - H, refusedAt: NOW }] }] }, { lanes: { [K(T).fable]: { at: NOW - 1000 } } });   // the vendor refused it after the claim
    const stored = JSON.stringify(raw) === JSON.stringify(reading());
    return { ok: lanes === `${K(T).five},${K(T).week},${K(T).fable}` && capState(q, v) === 'reset-unconfirmed' && q.windowDisplay(v.sevenDay, NOW).state === 'read' && v.resetClaims && v.resetClaims[K(T).fable] > 0
      && allStates.every((s) => s === 'reset-unconfirmed') && q.memberProofState(all, NOW) === 'reset-unconfirmed' && capState(q, newer) === 'reset-unconfirmed' && capState(q, refusal) === 'read' && stored,
    detail: `lanes ${lanes}; a Fable claim: cap ${capState(q, v)}, weekly ${q.windowDisplay(v.sevenDay, NOW).state}; the whole account: ${allStates.join('/')}; a cap whose stored age is after the claim (the store settles a claim, not an age): ${capState(q, newer)}; a cap the vendor refused after the claim: ${capState(q, refusal)}; the stored reading untouched: ${stored}` };
  },
  // ROOT 1, RESTATED by B-9a24 U1 (主开发 r4778 ruling 1): THE POOL NEVER READS A MARK — the real engine after its own anchor sweep, the
  // switch pass FIRST and the chooser first: a claim on A's Fable cap changes NO decision (the chooser, the verdict, the link over three
  // ticks and the decision's estimate are those of the same world with no claim), and nothing is said «on your reset claim»
  async 'engine'(T) {
    const a = await enginePass(T, { switchFirst: false }), b = await enginePass(T, { switchFirst: true });
    if (a.ok === false) return a;
    if (b.ok === false) return b;
    const a0 = await enginePass(T, { switchFirst: false, claim: false }), b0 = await enginePass(T, { switchFirst: true, claim: false });
    const sameAs = (p, q) => p.chooser === q.chooser && p.verdict === q.verdict && p.links.join() === q.links.join() && p.estFable === q.estFable;
    const silent = (p) => p.spawnSaid === 0 && p.movedSaid === 0 && p.defaultSaid === 0;
    return { ok: sameAs(a, a0) && sameAs(b, b0) && silent(a) && silent(b) && a.estFable != null && a.estFable >= 95,
      detail: ['chooser first', 'switch first'].map((k, i) => { const p = [a, b][i], q = [a0, b0][i]; return `${k}: with the claim chooser ${p.chooser} · verdict ${p.verdict} · links ${p.links.join('→')} · Fable ${p.estFable} % — with none: ${q.chooser} · ${q.verdict} · ${q.links.join('→')} · ${q.estFable} % · said «on your reset claim» ${p.spawnSaid + p.movedSaid + p.defaultSaid}×`; }).join(' || ') };
  },
  // THE ESTIMATE AT THE CLAIM (the GO's notes): an anchor line is never written from a view; a claimed lane is estimated
  // from its claim; a reading NEWER than the claim is the anchor as it is; the memo never hands a view's answer to the bare
  // reading (a claim that settles or expires turns the view into the reading — its key moves with it)
  async 'estimate-at-claim'(T) {
    const w = engineWorld(T);
    const c = w.claim('A', [K(T).fable]);                       // the claim BEFORE the first sweep: the anchor is written after it
    if (!c.ok) return { ok: false, detail: `claim refused: ${c.code}` };
    await quiet(() => swept(w));
    const E = w.eng.usageEstimator;
    const ident = E.resolveIdentity(w.id.A);
    const lines = ident && ident.identityKey ? E.lines(ident.identityKey) : [];
    const last = lines[lines.length - 1];
    const fabAnchor = last && last.buckets && (last.buckets.scopedWeekly || []).find((b) => /fable/i.test(b.name));
    const rawFable = (JSON.parse(fs.readFileSync(path.join(w.cacheDir, w.id.A + '.json'), 'utf8')).scopedWeekly || [])[0];
    const anchorRaw = !!fabAnchor && Math.round(Number(fabAnchor.u) * 100) === 100 && Number(fabAnchor.resetsAt) === Number(rawFable.resetsAt) && !fabAnchor.claimedAt;
    const now = Date.now();
    const view = w.eng.poolReadCache(w.P);   // the decision door
    const fabOf = (o) => { const b = capOf(null, o); return b ? Math.round((Number(b.utilization) || 0) * 100) : null; };
    const viewed = fabOf(view(w.id.A));
    const raw = JSON.parse(fs.readFileSync(path.join(w.cacheDir, w.id.A + '.json'), 'utf8'));
    const bare = fabOf(require_overlay(T)(raw, E.estimateFor(w.id.A, raw, now)));   // the SAME second: the bare reading's own estimate
    const viewedAgain = fabOf(view(w.id.A));
    // a real reading of the cap AFTER the claim (50 %): it settles the claim, and it is the anchor as it is
    await quiet(() => w.r('./src/usage-cache-write.js').writeCacheObject({ cacheDir: w.cacheDir, key: w.id.A, obj: { ...raw, limits: undefined, fetchedAt: now + 1000, scopedFetchedAt: now + 1000, scopedWeekly: [{ ...rawFable, utilization: 0.5 }] }, measuredAt: now + 1000, source: 'on-demand', backend: 'claude', stated: [K(T).fable] }));
    await quiet(() => swept(w));
    const after = fabOf(w.eng.poolReadCache(w.P)(w.id.A));
    // B-9a24 U1 (主开发 r4778 ruling 1): the decision's estimate is the BARE reading's — the claim is no view of the pool's door
    return { ok: anchorRaw && viewed === 100 && bare === 100 && viewedAgain === 100 && after === 50,
      detail: `the anchor swept after the claim is the READING (Fable ${fabAnchor ? Math.round(fabAnchor.u * 100) + ' %, its own reset ' + (Number(fabAnchor.resetsAt) === Number(rawFable.resetsAt)) : 'none'}); the decision's estimate under the claim ${viewed} %; the bare reading's in the same second ${bare} %; the claim's again ${viewedAgain} %; after a 50 % reading newer than the claim ${after} %` };
  },
  // MUST 8 — the placement line only when the claim decided it: the default A already serves (nobody else can) ⇒ no line
  async 'said-when-decided'(T) {
    const w = engineWorld(T, { def: 'A' });
    await quiet(() => swept(w));
    const c = w.claim('A', [K(T).fable]);
    if (!c.ok) return { ok: false, detail: `claim refused: ${c.code}` };
    // B is also spent; with the claim A serves; without it nobody does and the chooser keeps its default A — the SAME place
    const q = await quiet(() => w.eng.poolChooserForModel(w.P, { model: 'claude-fable-5-1' }));
    const said = q.lines.filter((l) => /on your reset claim/.test(l)).length;   // stale-pins: kept (an absence check since B-9a24 U1)
    return { ok: w.tagOf(q.r) === 'A' && said === 0, detail: `default A, everyone spent, a claim on A: placed on ${w.tagOf(q.r)}, «on your reset claim» said ${said}× (the readings would have placed it there too)` };
  },
  // MUST 3 — a seen reset lifts only the walls from ITS lane
  async 'walls-by-lane'(T) {
    const w = engineWorld(T);
    if (typeof w.eng.noteSessionWall !== 'function') return { ok: false, detail: 'session walls record no lane (noteSessionWall not lane-aware): a reset of any lane lifts every wall on the member' };
    const A = w.id.A, now = Date.now();
    w.eng.noteSessionWall('s-7d', A, now, K(T).week); w.eng.noteSessionWall('s-fab', A, now, K(T).fable); w.eng.noteSessionWall('s-unk', A, now, null);
    const W = w.r('./src/usage-cache-write.js');
    await quiet(() => W.noteVendorResets(A, reading({ capAt: NOW - H }), { ...reading({ at: NOW }), scopedWeekly: [{ name: 'Fable', utilization: 0.1, resetsAt: RC, asOf: NOW }] }));
    const left = ['s-7d', 's-fab', 's-unk'].filter((sid) => w.eng._sessionWalls.get(sid)?.has(A));
    return { ok: left.join(',') === 's-7d,s-unk', detail: `a Fable reset seen; walls left on the member: ${left.join(', ') || 'none'} (the weekly wall and the unknown one keep their 10 min)` };
  },
  // ROOT 2 (a) — a 5h-only rate_limit_event after a weekly claim, and a Fable banner after a whole-account claim
  async 'lane-a'(T) {
    const x = writeWorld(T);
    const r1 = x.store.claim('sub-a', [K(T).week], x.read()); if (!r1.ok) return { ok: false, detail: `claim refused: ${r1.code}` };
    x.at(NOW + 1000);
    PRODUCERS['rate-limit-event'](x, { kind: 'fiveHour', utilization: 0.3 });
    const v1 = x.store.viewOf('sub-a', x.read());
    const after5h = outcomes(x), still7d = !!x.store.get('sub-a');
    const y = writeWorld(T);
    y.store.claim('sub-a', 'all', y.read());
    y.at(NOW + 1000);
    PRODUCERS.banner(y);
    y.store.viewOf('sub-a', y.read());
    const afterBanner = outcomes(y), lanesLeft = Object.keys((y.store.get('sub-a') || {}).lanes || {}).sort().join(',');
    x.off(); y.off();
    return { ok: still7d && !after5h && afterBanner === `${K(T).fable}:contradicted` && lanesLeft === [K(T).five, K(T).week].sort().join(',') && !!v1,
      detail: `a 5h event after a weekly claim: outcomes [${after5h}], the weekly claim stands ${still7d}; a Fable banner after a whole-account claim: outcomes [${afterBanner}], still claimed [${lanesLeft}]` };
  },
  // ROOT 2 (b) — the shipped statusline's cap reading (asOf now, the file's scopedFetchedAt 14 h old)
  async 'lane-b'(T) {
    const x = writeWorld(T);
    x.store.claim('sub-a', [K(T).fable], x.read());
    x.at(NOW + 1000);
    const st = PRODUCERS.statusline(x, { fable: 97, T });
    const q = x.r('./src/quota-model.js');
    const v = x.store.viewOf('sub-a', x.read());
    const contra = outcomes(x), drawn = capState(q, v);
    const age = (q.lanesOfReading(x.read()).find((l) => l.lane === K(T).fable) || {}).at;
    const y = writeWorld(T);
    y.at(NOW + 1000);
    PRODUCERS.statusline(y, { fable: 10, T });
    const seen = y.heard.flatMap((e) => e.resets.map((r) => `${r.lane}:${r.before}->${r.after}`)).join(',');
    x.off(); y.off();
    return { ok: st === 0 && contra === `${K(T).fable}:contradicted` && drawn === 'read' && age > NOW - 60e3 && seen === `${K(T).fable}:97->10`,
      detail: `statusline exit ${st}; Fable still 97: outcomes [${contra}], drawn ${drawn}, the lane's age ${age ? Math.round((Date.now() - age) / 60e3) + ' min' : '?'}; Fable 97→10: reset seen [${seen}]` };
  },
  // ROOT 2 (c) — the CLI's own limit banner on a claimed cap settles it and brings the wall back at once
  async 'lane-c'(T) {
    const x = writeWorld(T);
    x.store.claim('sub-a', [K(T).fable], x.read());
    x.at(NOW + 1000);
    PRODUCERS.banner(x);
    const q = x.r('./src/quota-model.js'), P = x.r('./src/account-pool-auto.js'), F = x.r('./src/model-family.js');
    const v = x.store.viewOf('sub-a', x.read());
    const rem = P.accountRemaining(F.projectCacheForFamily(v, 'fable'), Math.floor(Date.now() / 1000));
    x.off();
    return { ok: outcomes(x) === `${K(T).fable}:contradicted` && !x.store.get('sub-a') && rem && rem.remaining === 0,
      detail: `after the banner: outcomes [${outcomes(x)}], claim left ${JSON.stringify(x.store.get('sub-a'))}, the pool's Fable room on the view ${JSON.stringify(rem)}` };
  },
  // ROOT 2 (d) — the stream wall's lane is the limit id
  async 'lane-d'(T) {
    const x = writeWorld(T);
    x.store.claim('sub-a', [K(T).fable], x.read());
    x.at(NOW + 1000);
    PRODUCERS['stream-wall'](x);
    x.store.viewOf('sub-a', x.read());
    const lanes = x.r('./src/quota-model.js').lanesOfReading(x.read()).map((l) => l.lane).join(',');
    x.off();
    return { ok: outcomes(x) === `${K(T).fable}:contradicted` && !x.store.get('sub-a'), detail: `after the stream wall: lanes [${lanes}], outcomes [${outcomes(x)}], claim left ${JSON.stringify(x.store.get('sub-a'))}` };
  },
  // ROOT 2 (e) — seven_day_overage_included IS the model-cap lane its reset names
  async 'lane-e'(T) {
    const x = writeWorld(T);
    x.store.claim('sub-a', [K(T).fable], x.read());
    x.at(NOW + 1000);
    PRODUCERS.statusline(x, { overageIncluded: 10, T });
    x.store.viewOf('sub-a', x.read());
    const q = x.r('./src/quota-model.js');
    const lanes = q.lanesOfReading(x.read()).map((l) => l.lane).join(',');
    const btn = typeof q.laneOfBucket === 'function' ? q.laneOfBucket(x.read(), 'scoped', 'Overage Included') : '(no laneOfBucket)';
    x.off();
    return { ok: !x.store.get('sub-a') && new RegExp(K(T).fable + ':(confirmed|reset-seen)').test(outcomes(x)) && !/overage/.test(lanes) && btn === K(T).fable,
      detail: `«Overage Included» at 10 % (Fable's reset): lanes [${lanes}], its row's lane ${btn}, outcomes [${outcomes(x)}], claim left ${JSON.stringify(x.store.get('sub-a'))}` };
  },
  // ROOT 2 (f) — a late record (made at 09:00, stamped at arrival) is no reset
  async 'lane-f'(T) {
    const x = writeWorld(T, { prev: { fetchedAt: NOW, source: 'on-demand', sevenDay: { utilization: 0.97, resetsAt: S + 3 * 86400, measuredAt: NOW } } });
    muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: 'sub-a', obj: { fetchedAt: NOW + 5 * 60e3, source: 'rate-limit-event', sevenDay: { utilization: 0.40, resetsAt: S + 3 * 86400, measuredAt: NOW - 3 * H } }, measuredAt: NOW + 5 * 60e3, source: 'rate-limit-event', backend: 'claude' }));
    x.off();
    return { ok: x.heard.length === 0, detail: `a 09:00 record (40 %) written at 12:05 over a 12:00 reading (97 %): heard as a reset ${x.heard.length}×` };
  },
  // ROOT 2 (g) — a wall's mark followed by a real reading is no reset
  async 'lane-g'(T) {
    const x = writeWorld(T, { prev: { ...reading({ at: NOW - 120e3, capAt: NOW - 120e3, weekly: 0.6 }) } });
    PRODUCERS['rate-limit-event'](x, { kind: 'sevenDay', status: 'rejected', utilization: null, resetsAt: S + 3 * 86400, source: 'wall', now: Date.now() - 60e3 });
    PRODUCERS['rate-limit-event'](x, { kind: 'fiveHour', utilization: 0.3, now: Date.now() - 30e3 });   // a later window's write moves the limit's own source
    muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: 'sub-a', obj: { ...x.read(), limits: undefined, fetchedAt: Date.now() + 1000, sevenDay: { utilization: 0.61, resetsAt: S + 3 * 86400 } }, source: 'on-demand', backend: 'claude' }));
    x.off();
    return { ok: x.heard.length === 0, detail: `a wall's 7d mark (100 %), a 5h event, then a real 61 %: heard as a reset ${x.heard.length}× ${JSON.stringify(x.heard.map((e) => e.resets))}` };
  },
  // each producer settles ITS lane and no other; the measuring ones show a reset
  async 'producers'(T) {
    const rows = [];
    for (const [name, own, other, spent, reset] of [
      ['panel', K(T).fable, null, { fable: 0.97 }, { fable: 0.10 }],
      ['statusline', K(T).fable, null, { fable: 97, T }, { fable: 10, T }],
      ['rate-limit-event', K(T).five, K(T).fable, { kind: 'fiveHour', utilization: 0.2 }, { kind: 'fiveHour', utilization: 0.02 }],
      ['banner', K(T).fable, K(T).week, {}, null],
      ['stream-wall', K(T).fable, K(T).week, {}, null],
    ]) {
      const x = writeWorld(T);
      const lanes = [own, ...(other ? [other] : [])];
      const c = x.store.claim('sub-a', lanes, x.read());
      x.at(NOW + 1000);
      PRODUCERS[name](x, spent);
      x.store.viewOf('sub-a', x.read());
      const settledOwn = x.store.outcomesOf('sub-a').some((o) => o.lane === own && o.state === 'contradicted');
      const otherStands = !other || !!((x.store.get('sub-a') || {}).lanes || {})[other];
      x.off();
      let shows = 'n/a';
      if (reset) {
        const y = writeWorld(T);
        y.at(NOW + 1000);
        PRODUCERS[name](y, reset);
        shows = y.heard.some((e) => e.resets.some((r) => r.lane === own)) ? 'yes' : 'no';
        y.off();
      }
      rows.push({ name, ok: c.ok && settledOwn && otherStands && shows !== 'no', text: `${name}: claim ${c.ok ? 'ok' : c.code} · its own lane ${own} contradicted ${settledOwn} · another lane (${other || '-'}) stands ${otherStands} · a reset shown ${shows}` });
    }
    return { ok: rows.every((r) => r.ok), detail: rows.map((r) => (r.ok ? '' : '✗ ') + r.text).join(' | ') };
  },
  // ── ROUND 3 ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // MUST 1 — A REFUSAL OF THE CLAIMED LANE CONTRADICTS THE CLAIM, WHATEVER THE STORE HELD: the owner's case — the cap was
  // already a wall's mark when the person claimed it; each refusing producer after the claim ends it at once
  async 'refusal-contradicts'(T) {
    const rows = [];
    for (const name of ['stream-wall', 'banner', 'rejected-event', 'wall']) {
      const x = writeWorld(T);
      PRODUCERS['rate-limit-event'](x, { kind: 'scoped', utilization: null, status: 'rejected', resetsAt: RC, source: 'wall', now: Date.now() - 120e3, scopedName: 'fable' });   // walled BEFORE the claim
      const c = x.store.claim('sub-a', [K(T).fable], x.read());
      x.at(Date.now() + 1000);
      if (name === 'stream-wall') PRODUCERS['stream-wall'](x);
      else if (name === 'banner') PRODUCERS.banner(x);
      else PRODUCERS['rate-limit-event'](x, { kind: 'scoped', utilization: null, status: 'rejected', resetsAt: RC, scopedName: 'fable', ...(name === 'wall' ? { source: 'wall' } : {}) });
      const out = outcomes(x), left = !!x.store.get('sub-a');
      x.off();
      rows.push({ name, ok: c.ok && out === `${K(T).fable}:contradicted` && !left, text: `${name}: ${c.ok ? '' : 'claim ' + c.code + ' · '}outcomes [${out}], claim left ${left}` });
    }
    // the REAL engine: walled before the claim, the claim makes A usable (one continue allowed), ONE refusal ends it (none after)
    const w = engineWorld(T);
    const cap = w.r('./src/rate-limit-capture.js');
    await quiet(() => cap.captureRateLimitEvent({ cacheDir: w.cacheDir, key: w.id.A, identityIds: [w.id.A], ev: { kind: 'scoped', scopedName: 'fable', status: 'rejected', utilization: null, resetsAt: RC, overage: {} }, now: Date.now() - 120e3, source: 'wall' }));
    await quiet(() => swept(w));
    const cl = w.claim('A', [K(T).fable]);
    w.mkSession('s1', 'A');
    const v1 = (await quiet(() => w.eng.quotaVerdictFor(w.P, { model: 'claude-fable-5-1', session: w.sessions.get('s1') }))).r;
    await quiet(() => cap.captureRateLimitEvent({ cacheDir: w.cacheDir, key: w.id.A, identityIds: [w.id.A], ev: { kind: 'scoped', scopedName: 'fable', status: 'rejected', utilization: null, resetsAt: RC, overage: {} }, now: Date.now() + 1000 }));
    const v2 = (await quiet(() => w.eng.quotaVerdictFor(w.P, { model: 'claude-fable-5-1', session: w.sessions.get('s1') }))).r;
    const chooser2 = w.tagOf((await quiet(() => w.eng.poolChooserForModel(w.P, { model: 'claude-fable-5-1' }))).r);
    // B-9a24 U1 (主开发 r4778 ruling 1): the POOL's verdict reads no mark — A, walled before the claim, stays unusable to the pool under the
    // claim and after the refusal (the claim itself ends at the refusal: the rows above); only the press's own gate lays a mark on
    const engOk = cl.ok && !(v1 && v1.usable && w.tagOf(v1.viaId) === 'A') && !(v2 && v2.usable && w.tagOf(v2.viaId) === 'A') && chooser2 !== 'A';
    return { ok: rows.every((r) => r.ok) && engOk, detail: rows.map((r) => (r.ok ? '' : '✗ ') + r.text).join(' | ') + ` | the REAL engine, A walled before the claim: under the claim ${v1 && v1.usable ? 'usable via ' + w.tagOf(v1.viaId) : 'unusable'}; after ONE refused turn ${v2 && v2.usable ? 'usable via ' + w.tagOf(v2.viaId) : 'unusable'}, a new Fable spawn on ${chooser2}` };
  },
  // MUST 2 — A REJECTION'S 100 % IS A MARK, FROM EVERY WRITER: each rejection writer, then a real reading in the same window
  async 'rejection-is-a-mark'(T) {
    const rows = [];
    for (const [name, write, lane] of [
      ['a rejected 5h event (source rate-limit-event)', (x) => PRODUCERS['rate-limit-event'](x, { kind: 'fiveHour', status: 'rejected', utilization: null, resetsAt: S + 3600, now: Date.now() - 60e3 }), 'plan:5h'],
      ['a rejected weekly event (source rate-limit-event)', (x) => PRODUCERS['rate-limit-event'](x, { kind: 'sevenDay', status: 'rejected', utilization: null, resetsAt: S + 3 * 86400, now: Date.now() - 60e3 }), 'plan:7d'],
      ['the wall\'s demotion (source wall)', (x) => PRODUCERS['rate-limit-event'](x, { kind: 'sevenDay', status: 'rejected', utilization: null, resetsAt: S + 3 * 86400, source: 'wall', now: Date.now() - 60e3 }), 'plan:7d'],
      ['the limit banner (Fable)', (x) => PRODUCERS.banner(x), FABLE],
      ['the stream wall (Fable)', (x) => PRODUCERS['stream-wall'](x), FABLE],
    ]) {
      const x = writeWorld(T);
      write(x);
      // then a REAL reading of that window at 61 %, the same reset
      const at = Date.now() + 2000, rd = x.read();
      const obj = { ...rd, limits: undefined, fetchedAt: at, scopedFetchedAt: at, source: 'on-demand',
        ...(lane === 'plan:5h' ? { fiveHour: { utilization: 0.61, resetsAt: S + 3600 } } : lane === 'plan:7d' ? { sevenDay: { utilization: 0.61, resetsAt: S + 3 * 86400 } } : { scopedWeekly: [{ name: 'Fable', utilization: 0.61, resetsAt: RC }] }) };
      muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: 'sub-a', obj, measuredAt: at, source: 'on-demand', backend: 'claude', ...(typeof x.W.lanesReadAt === 'function' ? { stated: [lane] } : {}) }));
      const heard = x.heard.flatMap((e) => e.resets.map((r) => `${r.lane}:${r.before}->${r.after}`));
      x.off();
      rows.push({ ok: heard.length === 0, text: `${name} then 61 %: heard ${heard.length ? heard.join(',') : 'nothing'}` });
    }
    return { ok: rows.every((r) => r.ok), detail: rows.map((r) => (r.ok ? '' : '✗ ') + r.text).join(' | ') };
  },
  // MUST 3 — AN ORG TWIN'S BUCKET IS NOT THIS ACCOUNT'S READING: a 5h event (no seven_day in it) based on the freshest
  // SIBLING carries its stale 40 % week over this account's 97 %; neither a reset nor a settled claim
  async 'twin-not-measured'(T) {
    const x = writeWorld(T, { prev: { ...reading({ at: NOW - H, weekly: 0.97 }), sevenDay: { utilization: 0.97, resetsAt: S + 3 * 86400 } } });
    muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: '__global__', obj: { ...reading({ at: NOW - 30 * 60e3, weekly: 0.40 }) }, measuredAt: NOW - 30 * 60e3, source: 'on-demand', backend: 'claude' }));
    const c = x.store.claim('sub-a', [K(T).week], x.read());
    x.at(Date.now() + 1000);
    muted(() => x.r('./src/rate-limit-capture.js').captureRateLimitEvent({ cacheDir: x.dir, key: 'sub-a', identityIds: ['sub-a', '__global__'], ev: { kind: 'fiveHour', status: 'allowed', utilization: 0.3, resetsAt: S + 3600, overage: {} }, now: Date.now() }));
    const heard = x.heard.filter((e) => e.key === 'sub-a').flatMap((e) => e.resets.map((r) => `${r.lane}:${r.before}->${r.after}`));
    const stands = !!(x.store.get('sub-a') || { lanes: {} }).lanes[K(T).week];
    const stored7d = Math.round(((x.read().sevenDay || {}).utilization || 0) * 100);
    x.off();
    return { ok: c.ok && !heard.length && stands, detail: `a 5h event over the twin's stale week (the file now says 7d ${stored7d} % — master's merge, unchanged): heard ${heard.join(',') || 'nothing'}, the weekly claim stands ${stands}` };
  },
  // MUST 4 — THE POPUP'S BUTTON CLAIMS THE ACCOUNT IT DRAWS: usage-meter's own resolver, the machine login linked to it
  async 'popup-key'(T) {
    const src = fs.readFileSync(path.join(T, 'src/lib/usage-meter.js'), 'utf8');
    const m = /\n  _claudeSelResolved\(\) \{\n([\s\S]*?)\n  \},\n/.exec(src);
    if (!m) return { ok: false, detail: 'no _claudeSelResolved in usage-meter.js' };
    let fn; try { fn = new Function('billingRow', m[1]); } catch (e) { return { ok: false, detail: 'the resolver did not compile: ' + e.message }; }
    const A = 'sub-aaaa';
    const self = { _accounts: { accounts: [{ id: A, backend: 'claude', type: 'subscription' }], defaultAccountId: A }, _usageGlobal: { accountId: A }, _usageAcctSel: 'auto', _accountUsage: { [A]: reading() }, _rateLimit: reading() };
    const r = fn.call(self, () => ({ usage: 'accounts' }));
    const usesDrawn = /const claimKey = this\._claudeSelResolved\(\)\.drawnKey;/.test(src);
    return { ok: !!r && r.drawnKey === A && r.target === '__global__' && usesDrawn, detail: `the machine login linked to the drawn account: the refresh key ${r && r.target}, the claim's key ${r && r.drawnKey} (the button posts it: ${usesDrawn})` };
  },
  // MUST 5 — THE SAME NUMBER AGAIN IS THE CONTRADICTION, FOR EVERY LANE: a ⟳ panel re-reads 5h / 7d / the cap unchanged
  async 'same-number'(T) {
    const rows = [];
    for (const lane of [K(T).five, K(T).week, K(T).fable]) {
      const x = writeWorld(T, { prev: reading({ at: NOW - 14 * H, capAt: NOW - 14 * H }) });
      x.store.claim('sub-a', [lane], x.read());
      x.at(Date.now() + 1000);
      const own = { fiveHour: { utilization: 0.2, resetsAt: S + 3600 }, sevenDay: { utilization: 0.08 + 0.89, resetsAt: S + 3 * 86400 }, scopedWeekly: [{ name: 'Fable', utilization: 0.97, resetsAt: RC }] };
      // (the drill's world stores 7d at 8 %; re-read the SAME numbers the store holds)
      const rd = x.read(); own.sevenDay = { ...own.sevenDay, utilization: (rd.sevenDay || {}).utilization };
      const at = Date.now();
      muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: 'sub-a', obj: { ...rd, ...own, limits: undefined, fetchedAt: at, scopedFetchedAt: at, source: 'on-demand' }, measuredAt: at, source: 'on-demand', backend: 'claude', authoritativeScopes: ['model'], ...(typeof x.W.lanesReadAt === 'function' ? { stated: own } : {}) }));
      const out = outcomes(x);
      x.off();
      rows.push({ ok: out === `${lane}:contradicted`, text: `${lane} re-read unchanged: [${out}]` });
    }
    // the shipped statusline's render of ONE window settles only that window
    const y = writeWorld(T);
    y.store.claim('sub-a', [K(T).five, K(T).week], y.read());
    y.at(Date.now() + 1000);
    PRODUCERS.statusline(y, { fable: 97, onlyScoped: true, T });
    const after = outcomes(y), stand = Object.keys((y.store.get('sub-a') || { lanes: {} }).lanes).sort().join(',');
    y.off();
    rows.push({ ok: !after && stand === [K(T).five, K(T).week].sort().join(','), text: `a statusline render of only the Fable cap: outcomes [${after}], still claimed [${stand}]` });
    return { ok: rows.every((r) => r.ok), detail: rows.map((r) => (r.ok ? '' : '✗ ') + r.text).join(' | ') };
  },
  // small 2 — A CLAIM LIFTS THE SESSION WALLS OF ITS LANE ON THAT MEMBER
  async 'claim-lifts-walls'(T) {
    const w = engineWorld(T);
    if (typeof w.eng.noteSessionWall !== 'function') return { ok: false, detail: 'no lane-aware session walls' };
    const A = w.id.A, now = Date.now();
    w.eng.noteSessionWall('s-fab', A, now, FABLE); w.eng.noteSessionWall('s-7d', A, now, 'plan:7d');
    await quiet(() => w.claim('A', [K(T).fable]));
    const left = ['s-fab', 's-7d'].filter((sid) => w.eng._sessionWalls.get(sid)?.has(A));
    return { ok: left.join(',') === 's-7d', detail: `a claim on A's Fable cap: walls left on A ${left.join(', ') || 'none'} (the weekly one keeps its 10 min)` };
  },
  // small 4 — a ⟳ that re-read a lane at the same number: when it was last STATED, for the age badge
  async 'lane-read-at'(T) {
    const x = writeWorld(T, { prev: reading({ at: NOW - 14 * H, capAt: NOW - 14 * H }) });
    if (typeof x.W.lanesReadAt !== 'function') { x.off(); return { ok: false, detail: 'no lanesReadAt: the badge says «read 14 h ago» beside a lane a ⟳ just read' }; }
    const rd = x.read(), at = Date.now();
    muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: 'sub-a', obj: { ...rd, limits: undefined, fetchedAt: at, scopedFetchedAt: at, fiveHour: { utilization: 0.25, resetsAt: S + 3600 } }, measuredAt: at, source: 'on-demand', backend: 'claude', stated: rd }));
    const m = x.W.lanesReadAt('sub-a');
    x.off();
    const um = fs.readFileSync(path.join(T, 'src/lib/usage-meter.js'), 'utf8'), ma = fs.readFileSync(path.join(T, 'src/lib/manage-agents.js'), 'utf8');
    const drawn = /rl\.lanesReadAt/.test(um) && /u\.lanesReadAt\?\.\[x\.lane\]/.test(ma);
    return { ok: [FABLE, 'plan:7d', 'plan:5h'].every((l) => Number(m[l]) >= at) && drawn, detail: `after a ⟳ that changed only 5h: the lanes last stated ${JSON.stringify(Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.round((Date.now() - v) / 1000) + ' s ago'])))}; the popup and the roster draw it: ${drawn}` };
  },
  // small 3 + 6 — the words: cli-unmeasured by its check's state, the claim's dialog says the refresh reads it
  async 'words-r3'(T) {
    let m; try { m = await esm(T, 'src/lib/account-wall-words.js'); } catch { return { ok: false, detail: 'no account-wall-words' }; }
    const P = reqOf(T)('./src/account-pool-auto.js');
    const st = (state) => ({ code: 'cli-unmeasured', cli: '2.1.999', ...(state ? { local: { state, typicalMin: 5 } } : {}) });
    const rows = ['checking', 'fail', 'cannot-run', null].map((state) => { const w = m.wallWords(st(state), { name: 'acct-x' }); const pool = P.unplaceableText(st(state)); return { state, door: w.door, server: typeof P.wallDoor === 'function' ? P.wallDoor(st(state)) : '?', relogin: /re-login/.test(pool), text: w.text }; });
    const ok1 = rows.every((r) => r.door === (r.relogin ? 'relogin' : null) && r.server === r.door && !/waits until VibeSpace has measured/.test(r.text));
    const cw = typeof m.claimConfirmWords === 'function' ? m.claimConfirmWords({ lane: FABLE }) : { message: '' };
    const ok2 = !/Nothing is sent to Anthropic/.test(cw.message) && /waited longest at a limit/.test(cw.message) && !/refresh of this account|next reading/.test(cw.message);   // 主开发 r8808 (9): the dialog says the try, no reading is promised (stale-pins: kept — an absence check)
    return { ok: ok1 && ok2, detail: rows.map((r) => `${r.state || 'no check'}: door ${r.door} (server ${r.server}; the pool's sentence ${r.relogin ? 'says re-login' : 'names none'})`).join(' · ') + ` · the claim's dialog «${cw.message.slice(0, 120)}»` };
  },
  // B-9a24 U1 (主开发 r4778 / r5330): THE PRESS's ONE TEST SAID — every sentence of the claim's answer `test`, with its zh and ja; the
  // mark's own sentence first; never an account's name; no `test` ⇒ the release's sentence unchanged
  async 'test-words'(T) {
    let m; try { m = await esm(T, 'src/lib/account-wall-words.js'); } catch { return { ok: false, detail: 'no account-wall-words' }; }
    if (typeof m.claimTestWords !== 'function') return { ok: false, detail: 'no claimTestWords' };
    const seen = new Set(); const t = (k, p) => { seen.add(k); return String(k).replace(/\{(\w+)\}/g, (_, n) => (p && p[n] != null ? String(p[n]) : `{${n}}`)); };
    const when = (ms) => `T${ms}`;
    const W = (test) => m.claimTestWords(test, { t, when });
    const rows = {
      tried1: W({ code: 'tried', n: 1 }), tried12: W({ code: 'tried', n: 12 }), out: W({ code: 'out', at: 1000, until: 601000 }),
      recent1: W({ code: 'recent', n: 1 }), recent3: W({ code: 'recent', n: 3 }), cap1: W({ code: 'cap', n: 1, cap: 'Fable' }), cap4: W({ code: 'cap', n: 4, cap: 'Fable' }),
      nobody0: W({ code: 'nobody', m: 0 }), nobody1: W({ code: 'nobody', m: 1 }), nobody5: W({ code: 'nobody', m: 5 }), other: W({ code: 'other-limit' }),
      quarantined1: W({ code: 'quarantined', n: 1 }), quarantined3: W({ code: 'quarantined', n: 3 }), loopCap: W({ code: 'loop-cap', n: 2 }), overageIn: W({ code: 'overage-in-use' }), overageAllowed: W({ code: 'overage-allowed' }), payUnknown: W({ code: 'paying-unknown' }), checking: W({ code: 'checking' }), restoring: W({ code: 'restoring' }), refusedServe: W({ code: 'refused', why: 'identity-cannot-serve' }), refusedSpend: W({ code: 'refused', why: 'spend-control-reached' }),
      refusedOverage: W({ code: 'refused', why: 'overage-in-use' }), refusedUnknown: W({ code: 'refused', why: 'identity-unknown' }), refusedOther: W({ code: 'refused', why: 'ledger-held-elsewhere' }),
      notPressed: W({ code: 'not-pressed' }), none: W(null), junk: W({ code: 'nope' }),
    };
    const ok1 = rows.tried1 === 'The stopped conversation waiting on it is being checked, then tried.' && /^One of 12 stopped conversations is being checked on it, then tried;/.test(rows.tried12)
      && /this account refused it in the last minutes/.test(rows.quarantined1) && /^None of the 3 stopped conversations is tried now: this account refused them/.test(rows.quarantined3) && /automatic continues for this hour are used up/.test(rows.loopCap)
      && /paying for overage now, so a test there would be paid for/.test(rows.overageIn) && /Wait for the reset time shown, or turn the paid extra usage off at the vendor; the next limit report from a conversation on this account then says so\.$/.test(rows.overageIn)
      && /^Nothing was sent: this account pays for usage past its limit, so a test cannot tell a reset from a paid turn\. Wait for the reset time shown, or turn the paid extra usage off/.test(rows.overageAllowed)
      && /cannot be read\. Only a conversation's own limit report on this account can say that it cannot bill, and none has said so yet\. Wait for the reset time shown\.$/.test(rows.payUnknown)
      && rows.checking === 'A stopped conversation on this account is being checked now; nothing more is sent until that check answers.'
      && ![rows.overageIn, rows.overageAllowed, rows.payUnknown].some((x) => /Read the account's usage first/.test(x)) && rows.restoring === ''   // r5505 (3): no remedy names a road that cannot state the fact (stale-pins: kept — an absence check)
      && rows.out === 'A continue on this account was recorded at T1000 and has not answered. If nothing has started by T601000, mark it again.'
      && /^The stopped conversation could not be tried now/.test(rows.recent1) && /^None of the 3 stopped/.test(rows.recent3) && /^The conversation was stopped by the Fable limit/.test(rows.cap1) && /^4 conversations were stopped by the Fable limit/.test(rows.cap4)
      && rows.nobody0 === 'No stopped conversation is waiting on this account right now.' && /one it stopped is parked on another account/.test(rows.nobody1) && /; 5 it stopped are parked on other accounts/.test(rows.nobody5)
      && /^Nothing was sent: another limit/.test(rows.other) && /sign-in cannot serve/.test(rows.refusedServe) && /spend control/.test(rows.refusedSpend)
      && /paid overage/.test(rows.refusedOverage) && /could not be told/.test(rows.refusedUnknown) && /could not be authorized right now/.test(rows.refusedOther) && /only inside your press/.test(rows.notPressed) && rows.none === '' && rows.junk === '';
    // the answer's toast: the mark first, then the test; an error type for a refusal / nothing sent; no test ⇒ the release's text; no name
    const a1 = m.claimAnsweredWords({ ok: true, test: { code: 'tried', n: 12 } }, { t, what: 'the 5-hour window', name: 'acct-secret' });
    const a2 = m.claimAnsweredWords({ ok: true, test: { code: 'not-pressed' } }, { t, what: 'the 5-hour window', name: 'acct-secret' });
    const a3 = m.claimAnsweredWords({ ok: true }, { t, what: 'the 5-hour window', name: 'acct-secret' });
    const a4 = m.claimAnsweredWords({ ok: true, test: { code: 'overage-in-use' } }, { t, what: 'the 5-hour window', name: 'acct-secret' });
    const a5 = m.claimAnsweredWords({ ok: true, test: { code: 'overage-allowed' } }, { t, what: 'the 5-hour window', name: 'acct-secret' }), a6 = m.claimAnsweredWords({ ok: true, test: { code: 'checking' } }, { t, what: 'the 5-hour window', name: 'acct-secret' });
    const cw = typeof m.claimConfirmWords === 'function' ? m.claimConfirmWords({ t, lane: 'plan:5h', name: 'acct-secret' }) : { message: '' };
    const ok2 = /^Marked the 5-hour window as reset — unconfirmed\. One of 12 stopped/.test(a1.text) && a1.type === null && a2.type === 'error' && /Nothing was sent/.test(a2.text) && a4.type === 'error' && a5.type === 'error' && a6.type === null && /being checked now/.test(a6.text)
      && !/the pool may use it/.test(cw.message || '') && /waited longest at a limit/.test(cw.message || '') && !/next reading|as a test/.test(cw.message || '')   // 主开发 r8808 (9): the try, said before the press; the old promise gone
      && a3.text === 'Marked the 5-hour window as reset — unconfirmed until its next reading' && ![a1, a2, a3, ...Object.values(rows).map((x) => ({ text: x }))].some((x) => /acct-secret/.test(x.text));
    // every key said has its zh and ja
    let zh = {}, ja = {}; try { zh = (await esm(T, 'src/lib/i18n-zh.js')).default || {}; ja = (await esm(T, 'src/lib/i18n-ja.js')).default || {}; } catch { }
    const missing = [...seen].filter((k) => !(k in zh) || !(k in ja));
    return { ok: ok1 && ok2 && missing.length === 0 && seen.size >= 26, detail: `${Object.keys(rows).length} cases, ${seen.size} keys said${missing.length ? ` — no zh/ja for ${missing.map((k) => `«${k.slice(0, 40)}»`).join(', ')}` : ', each with zh and ja'} · toast «${a1.text.slice(0, 80)}»` };
  },
  // B-9a24 U1 (主开发 r4778 §1.2–1.4, r5330): THE PRESS's ONE TEST, chosen by the real engine — a world where A is spent on its 5-hour window
  // (Fable open), two armed conversations on A and one on B. The first that auto-resume accepts is asked through fireNowOnClaim, on the
  // press, for A; every other answer of the test said by its code; nothing asked on a model's cap mark, a continue out, another limit
  async 'press-test'(T) {
    // THE OWNER's RULING OF 2026-12-03 (主开发 r8794 / r8808 / r8810): THE PRESS's ONE ROAD — the conversation stopped at a limit (any member's)
    // that has waited longest is moved onto the marked account and sent through auto-resume's batch for that ONE id (its walled check reads the
    // verdict with the try's parts laid on); every other answer of the press said by its code; a KNOWN payer is not tried, an unknown one is and
    // the answer says so; nothing is sent where none stands stopped
    const mk = ({ sessions = [['s1', 'A', 30], ['s2', 'A', 90], ['s3', 'B', 10]], overage = 'disabled', batch = null, tree = T, fable = 0.1 } = {}) => {
      const calls = [];
      const w = engineWorld(tree, { ar: { firePendingMs: 600000, armedIds: () => [], firesOutOn: () => [], resumeBatch: (o) => {
        const mt = (o && o.markTry) || {}; let v = null; try { v = typeof mt.verdict === 'function' ? mt.verdict() : null; } catch { v = null; }
        calls.push({ sid: mt.sid || null, on: mt.member || null, pressed: (o && o.pressed) || null, ids: (o && o.ids) || null, usable: v ? v.usable : null });
        return batch ? batch(o, v) : v && v.usable === false ? { ok: true, planned: 0, skipped: [{ id: mt.sid, why: 'walled' }] } : { ok: true, planned: 1 }; } } });
      const raw = JSON.parse(fs.readFileSync(path.join(w.cacheDir, w.id.A + '.json'), 'utf8'));
      const ov = overage === 'off' ? { overage: { inUse: false, asOf: Date.now() } } /* r5517: a BARE «not in use», no state — unknown */ : overage === 'in-use' ? { overage: { inUse: true, asOf: Date.now(), resetsAt: S + 20 * 86400 } }
        : overage === 'allowed' ? { overage: { inUse: false, status: 'allowed', asOf: Date.now() } }
        : overage === 'disabled' ? { overage: { status: 'rejected', disabledReason: 'org_level_disabled', asOf: Date.now() } } : {};
      fs.writeFileSync(path.join(w.cacheDir, w.id.A + '.json'), JSON.stringify({ ...raw, ...ov, fiveHour: { ...raw.fiveHour, utilization: 1.0 }, scopedWeekly: [{ ...raw.scopedWeekly[0], utilization: fable }] }));
      for (const [sid, m, ago] of sessions) { const ss = w.mkSession(sid, m); if (ago != null) ss._stoppedBy = { kind: 'quota', bucket: 'fiveHour', memberId: w.id[m], at: NOW - ago * 60e3, refusedAt: NOW - ago * 60e3 }; }
      return { w, calls };
    };
    const PRESS = Object.freeze({ reqId: 7 });
    const run = async (lanes, o) => { const x = mk(o); const c = x.w.claim('A', lanes); if (!c.ok) return { refusedClaim: c.code, calls: x.calls }; const t = (await quiet(() => x.w.eng.claimPressTest(x.w.id.A, c.lanes || lanes, { pressed: PRESS }))).r; return { t, calls: x.calls, A: x.w.id.A, x }; };
    const tried = await run([K(T).five]);
    const breaker = await run([K(T).five], { batch: (o) => ({ ok: true, planned: 0, skipped: [{ id: o.markTry.sid, why: 'quarantined' }] }) });
    const spend = await run([K(T).five], { batch: () => ({ ok: true, planned: 1, refused: { why: 'spend-control-reached' } }) });
    const inFlight = await run([K(T).five], { batch: () => ({ ok: false, why: 'in-flight' }) });
    const overageIn = await run([K(T).five], { overage: 'in-use' });
    const overageAllowed = await run([K(T).five], { overage: 'allowed' });
    const overageDisabled = await run([K(T).five], { overage: 'disabled' });
    const payUnknown = await run([K(T).five], { overage: 'none' });
    const bareNo = await run([K(T).five], { overage: 'off' });   // r5517: «not in use» and nothing more is no fact that it cannot bill — tried, said
    const capOther = await run([K(T).fable], { fable: 1.0 });   // a cap's mark, no conversation of its model stopped: none is sent
    const noneStopped = await run([K(T).five], { sessions: [['s1', 'A'], ['s3', 'B']] });
    const code = (x) => x && x.t && x.t.code;
    const none = (x) => x && x.calls && x.calls.length === 0;
    const okTried = code(tried) === 'moved' && tried.calls.length === 1 && tried.calls[0].sid === 's2' && tried.calls[0].on === tried.A && tried.calls[0].pressed === PRESS && JSON.stringify(tried.calls[0].ids) === JSON.stringify(['s2']);
    const ok = okTried && code(breaker) === 'not-sent' && breaker.t.why === 'breaker' && code(spend) === 'not-sent' && spend.t.why === 'spend' && code(inFlight) === 'not-sent' && inFlight.t.why === 'hold'
      && code(overageIn) === 'overage-in-use' && none(overageIn) && code(overageAllowed) === 'overage-allowed' && none(overageAllowed)
      && code(overageDisabled) === 'moved' && !overageDisabled.t.payingUnknown && code(payUnknown) === 'moved' && payUnknown.t.payingUnknown === true && code(bareNo) === 'moved' && bareNo.t.payingUnknown === true
      && code(capOther) === 'not-sent' && capOther.t.why === 'other-limit' && capOther.calls.length === 1 && capOther.calls[0].usable === false   // the cap is not the only bar (A's five-hour spent too): its batch's own walled check says no
      && ['waiting', 'nobody'].includes(code(noneStopped)) && none(noneStopped);
    // RED CONTROL (r5474 (1); law 1: judged on its witness): the base's door — the engine with no paying-state refusal — TRIES an account billing
    // paid overage (a patched copy of the engine: every other file of the tree is the tree's own)
    const ENG = fs.readFileSync(path.join(T, 'src/server/usage-pool-engine.js'), 'utf8'), PLANT_FROM = '  const pay = unread ? null : overageState(raw);';
    let red = null, planted = false;
    const mine = path.resolve(T) === REPO;
    if (mine && ENG.split(PLANT_FROM).length === 2) {
      const cp = engineCopyOf(T, PLANT_FROM, "  const pay = { inUse: 'no', mode: 'disabled' };   // the plant: no paying state read, every try sent (the base's door)", 'pay');
      planted = cp.planted;
      if (planted) red = await run([K(T).five], { overage: 'in-use', tree: cp.M });
    }
    const said = (x) => (x.refusedClaim ? `claim refused (${x.refusedClaim})` : `${JSON.stringify(x.t)} · ${x.calls.length} asked`);
    const detail = `tried ${said(tried)} · breaker ${said(breaker)} · the spend gate ${said(spend)} · a batch in flight ${said(inFlight)} · overage in use ${said(overageIn)} · overage allowed ${said(overageAllowed)} · disabled ${said(overageDisabled)} · unknown ${said(payUnknown)} · bare «not in use» ${said(bareNo)} · a cap with none of its model ${said(capOther)} · none stopped ${said(noneStopped)}`;
    if (!mine) return { ok, detail };
    if (!planted || !red) { skip('press-test RED CONTROL (the base\'s door): its plant was not in force — not judged'); return { ok, detail }; }
    const redOk = code(red) === 'moved' && red.calls.length === 1;
    return { ok: ok && redOk, detail: `${detail} || RED CONTROL, the base's door (no paying state read): paid overage in use ⇒ ${said(red)} (${redOk ? 'tried, as the base would' : 'NOT the base\'s answer'})` };
  },
  // B-9a24 U1 (主开发 r4778 §1.3, r5330 (10c)): THE PRESS's GATE — no pool switch; the probe of THAT member through the tree's one probe (the
  // usage read's door: under Off row B-5279's fence refuses it and nothing starts — here a STAND-IN probe that answers the fence's refusal;
  // the real fence is driven by B-5279's own suite, test-usage-reads-off); that
  // member's own verdict with the mark laid on for that call only; a conversation that lands elsewhere is vetoed; no mark ⇒ no send
  async 'press-gate'(T) {
    const probed = [];
    let onProbe = null;   // r5505 (1): a PLACED event inside the gate's own wait (its probe) — never load
    const probe = Object.assign(async (t) => { probed.push(t); if (onProbe) { const f = onProbe; onProbe = null; await f(); } return false; }, { refusal: () => ({ code: 'refresh-off', message: 'usage reads are off in Settings' }) });
    const world = (tree) => {
      const x = engineWorld(tree, { probe });
      const raw = JSON.parse(fs.readFileSync(path.join(x.cacheDir, x.id.A + '.json'), 'utf8'));
      // the world states that A CANNOT bill (r5517: the one positive fact — its overage rejected, a disabled reason)
      fs.writeFileSync(path.join(x.cacheDir, x.id.A + '.json'), JSON.stringify({ ...raw, overage: { status: 'rejected', disabledReason: 'org_level_disabled', asOf: Date.now() }, fiveHour: { ...raw.fiveHour, utilization: 1.0 }, scopedWeekly: [{ ...raw.scopedWeekly[0], utilization: 0.1 }] }));
      return x;
    };
    const w = world(T);
    const s1 = w.mkSession('s1', 'A'), s4 = w.mkSession('s4', 'B');
    if (typeof w.eng.beforeClaimFire !== 'function') return { ok: false, detail: 'no beforeClaimFire (the press\'s own gate)' };
    const before = (await quiet(() => w.eng.beforeClaimFire('s1', s1, { claimOn: w.id.A }))).r;   // no mark yet: A is spent
    const c = w.claim('A', [K(T).five]);
    if (!c.ok) return { ok: false, detail: `claim refused: ${c.code}` };
    const q = await quiet(() => w.eng.beforeClaimFire('s1', s1, { claimOn: w.id.A }));
    const moved = (await quiet(() => w.eng.beforeClaimFire('s4', s4, { claimOn: w.id.A }))).r;
    const poolAfter = (await quiet(() => w.eng.quotaVerdictFor(w.id.A, {}))).r;   // the pool's own verdict, the mark NOT laid on
    const switched = q.lines.filter((l) => /per-session switch|auto-switch/.test(l)).length;
    const okGate = before === false && q.r === true && moved === false && switched === 0 && w.linkOf('s1') === 'A' && probed.length >= 1 && probed.every((t) => t === w.id.A) && poolAfter && poolAfter.usable === false;
    // r5505 (1): THE CHECK IS READ AGAIN INSIDE THE GATE — while the gate's probe is out, another conversation's limit report sets
    // «overage in use» on A (written into A's reading, as rate-limit-capture writes it): nothing is sent
    const flip = async (tree) => {
      const x = world(tree), sx = x.mkSession('s1', 'A'), cx = x.claim('A', [K(T).five]);
      if (!cx.ok) return { refusedClaim: cx.code };
      let flipped = false;
      onProbe = async () => { const f = path.join(x.cacheDir, x.id.A + '.json'), rd = JSON.parse(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f, JSON.stringify({ ...rd, overage: { inUse: true, asOf: Date.now(), resetsAt: S + 20 * 86400 } })); flipped = true; };
      const qq = await quiet(() => x.eng.beforeClaimFire('s1', sx, { claimOn: x.id.A }));
      onProbe = null;
      return { r: qq.r, flipped, said: qq.lines.some((l) => /read again at its gate/.test(l)) };
    };
    const fl = await flip(T);
    const okFlip = fl.r === false && fl.flipped === true && fl.said === true;
    const detail = `no mark: ${before} · with the mark on A: ${q.r} (${switched} switch line(s), the link ${w.linkOf('s1')}) · a conversation landing on B: ${moved} · probes ${probed.length}, each of A ${probed.every((t) => t === w.id.A)} (refused by the fence: nothing started) · the pool's own verdict on A after the gate: ${poolAfter && poolAfter.usable} · overage set «in use» while the gate was out: sent ${fl.r} (the fact changed: ${fl.flipped}; said ${fl.said})`;
    // its RED CONTROL (law 1, on its witness), on the tree under test only: today's single read (the gate's second read planted away) SENDS it
    if (path.resolve(T) !== REPO) return { ok: okGate && okFlip, detail };
    const cp = engineCopyOf(T, '  const payAgain = pressPayingRefusal(member);', '  const payAgain = null;   // the plant: the paying state read once, before the gate', 'gate2');
    const red = cp.planted ? await flip(cp.M) : null;
    if (!red || !red.flipped) { skip(`press-gate RED CONTROL (one read, before the gate): ${!red ? 'the plant was not in force' : 'the fact did not change while the gate was out'} — not judged`); return { ok: okGate && okFlip, detail }; }
    const redOk = red.r === true;
    return { ok: okGate && okFlip && redOk, detail: `${detail} || RED CONTROL, one read before the gate: the fact changed while it was out (${red.flipped}) ⇒ sent ${red.r} (${redOk ? 'sent, as today\'s single read sends it' : 'NOT the single read\'s answer'})` };
  },
  // r5505 (4): ONE TEST AN ACCOUNT WHILE ONE IS IN FLIGHT, through the fire itself. The REAL auto-resume fires the first press's test and
  // its REAL gate (the engine's beforeClaimFire, wired as server.js wires it) is held at its probe; a second press while it is out asks
  // nothing more and says the check that is running («checking»); released, the one test is delivered once
  async 'press-flight'(T) {
    // THE OWNER's RULING OF 2026-12-03 (主开发 r8808 / r8829 (3)): ONE TRY A MEMBER WHILE ONE IS OUT — a second press while the first try is out
    // is the SAME claim («joined»: that try answers for it) and sends nothing more; its RED: the engine without that count tries a second
    // conversation on the same account
    const scene = async (tree) => {
      const calls = [];
      const x = engineWorld(tree, { ar: { firePendingMs: 600000, armedIds: () => [], firesOutOn: () => [], resumeBatch: (o) => { calls.push((o && o.markTry && o.markTry.sid) || null); return { ok: true, planned: 1 }; } } });
      if (typeof x.eng.claimPressTest !== 'function') return null;
      const raw = JSON.parse(fs.readFileSync(path.join(x.cacheDir, x.id.A + '.json'), 'utf8'));
      fs.writeFileSync(path.join(x.cacheDir, x.id.A + '.json'), JSON.stringify({ ...raw, overage: { status: 'rejected', disabledReason: 'org_level_disabled', asOf: Date.now() }, fiveHour: { ...raw.fiveHour, utilization: 1.0 } }));
      for (const [sid, ago] of [['s1', 30], ['s2', 90]]) { const ss = x.mkSession(sid, 'A'); ss._stoppedBy = { kind: 'quota', bucket: 'fiveHour', memberId: x.id.A, at: NOW - ago * 60e3, refusedAt: NOW - ago * 60e3 }; }
      const c = x.claim('A', [K(T).five]);
      if (!c.ok) return { refusedClaim: c.code };
      const press = async () => (await quiet(() => x.eng.claimPressTest(x.id.A, c.lanes || [K(T).five], { pressed: Object.freeze({ reqId: 9 }) }))).r;
      const t1 = await press(), t2 = await press();
      return { t1, t2, calls: calls.slice() };
    };
    const a = await scene(T);
    if (!a || a.refusedClaim) return { ok: false, detail: a ? `claim refused: ${a.refusedClaim}` : 'no press road here (claimPressTest)' };
    const okA = a.t1 && a.t1.code === 'moved' && a.t2 && a.t2.code === 'joined' && JSON.stringify(a.calls) === JSON.stringify(['s2']);
    const said = (z) => `first press ${JSON.stringify(z.t1)} · second press ${JSON.stringify(z.t2)} · tried ${z.calls.join(',') || 'none'}`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail: said(a) };
    const cp = engineCopyOf(T, [['  { const out = markProofOutFor(key, now), mp0 = out ? _markProofs.get(out) : null;', '  { const out = null, mp0 = null;   // the plant: no try out is counted'], ['  { let t = null; try { t = resetClaimsStore().tryOf(key); } catch { t = null; }', '  { let t = null;   // the plant: nor the try on record (主开发 r8836 C)']], null, 'flight');
    const b = cp.planted ? await scene(cp.M) : null;
    if (!b || b.refusedClaim) { skip(`press-flight RED CONTROL (no out count): ${!b ? 'the plant was not in force' : 'claim refused'} — not judged`); return { ok: okA, detail: said(a) }; }
    const redOk = b.t2 && b.t2.code === 'moved' && b.calls.length === 2;
    return { ok: okA && redOk, detail: `${said(a)} || RED CONTROL, no out count: ${said(b)} (${redOk ? 'a second try on the same account, as the plant allows' : 'NOT a second try'})` };
  },
  // ── B-9a24 U2 (主开发 r4778 shape 5–7; r5330 (5)–(9)): THE OFFER ──────────────────────────────────────────────────────────────
  // THE ROW's OWN LEG: N conversations armed on one account, the hub restarted, then ONE reading of that account filed by another road
  // (a refresh's write, not any of their turns): each is asked its continue EXACTLY ONCE, one at a time, through its own reading edge.
  // RED: the release had no offer — only a conversation's own turn's reading reached its wait — so nobody continued
  async 'offer-n'(T) {
    const a = await offerScene(T);
    const okA = a.armedAfter === 4 && a.spelling && a.first.slice().sort().join(',') === 's1,s2,s3' && a.all.length === 3 && a.gaps.every((g) => g >= 4) && a.probes === 0;
    if (path.resolve(T) !== REPO) return { ok: okA, detail: offerSaid(a) };
    const cp = engineCopyOf(T, '\nusageWrite.onLanesRead(offerFiled);\n', '\n/* the plant: no offer (the release) */\n', 'offer');
    const b = cp.planted ? await offerScene(cp.M, { waitMs: 150 }) : null;
    if (!b) { skip('offer-n RED CONTROL (no offer): its plant was not in force — not judged'); return { ok: okA, detail: offerSaid(a) }; }
    const redOk = b.all.length === 0 && b.armedAfter === 4;
    return { ok: okA && redOk, detail: `${offerSaid(a)} || RED CONTROL, the release's road (no offer): ${offerSaid(b)} (${redOk ? 'nobody continued, as at the release' : 'NOT the release\'s answer'})` };
  },
  // r5798 THE VENDOR LAW: AN OFFERED READING NEVER CAUSES A USAGE READ AND NEVER SCHEDULES ONE. The usage door's starts are counted over the
  // offer's WHOLE road, through the REAL pre-fire gate: none when the offers continue, none when the gate would refuse (the weekly window at
  // 97 %, under its hot line: the offer asks nobody). RED: the tip as it stood (5280555dc: the offer asked without the gate's rule, and the
  // gate probed on the offer's road) starts the door
  async 'offer-reads'(T) {
    const a = await offerScene(T), k = await offerScene(T, { weekly: 0.97, waitMs: 400 });
    const okA = a.probes === 0 && a.all.length === 3 && k.probes === 0 && k.all.length === 0 && k.gates === 0;
    const said = `continued ${a.all.length}, usage door starts ${a.probes} · the week at 97 %: continued ${k.all.length}, gates ${k.gates}, usage door starts ${k.probes}`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail: said };
    const cp = engineCopyOf(T, [
      ['onFiled: () => gateOnFiled(s), requeue }', 'onFiled: null, requeue }   /* the plant: no gate rule before the ask (5280555dc) */'],
      ['    if (offered) { await gateTurn(); return gateOnFiled(session).ok; }', '    if (false) { }   // the plant: the gate probes on the offer road (5280555dc)'],
    ], 'reads');
    const b = cp.planted ? await offerScene(cp.M, { weekly: 0.97, waitMs: 400 }) : null;
    if (!b) { skip('offer-reads RED CONTROL (the tip as it stood): its plant was not in force — not judged'); return { ok: okA, detail: said }; }
    const redOk = b.probes >= 1;
    return { ok: okA && redOk, detail: `${said} || RED CONTROL, the tip as it stood: the week at 97 % ⇒ gates ${b.gates}, usage door starts ${b.probes} (${redOk ? 'the offer started the vendor read' : 'NOT the tip\'s answer'})` };
  },
  // r5798: AN OFFERED CONTINUE IS STOPPED BY EACH DOOR ALONE — the pre-fire gate, the spend authorizer, the breaker (a continue still
  // pending on the conversation) — and AN ACCOUNT THAT WALLS AGAIN AFTER THE THIRD CONTINUE stops the rest (five armed, three sent)
  // r6332 (3): the gate's veto is the ENGINE's offered branch (the account walls again between the ask and the gate's own turn), and each
  // stop has its red on the real road: a copy that delivers around that one stop
  async 'offer-stops'(T) {
    const g = await offerScene(T, { vetoAfterAsk: true, second: false, waitMs: 300 }), sp = await offerScene(T, { spend: false, waitMs: 300 }), br = await offerScene(T, { pending: 's1', gate: 'pass', waitMs: 400 });
    const rw = await offerScene(T, { n: 5, rewallAfter: 3, second: false, waitMs: 800 });
    const ok = g.all.length === 0 && g.gates >= 1 && g.probes === 0 && sp.all.length === 0 && sp.spendAsked >= 1 && !br.all.includes('s1') && br.all.length === 2 && rw.all.length === 3;
    const said = `the engine's offered gate vetoes (walled again after the ask) ⇒ continued ${g.all.length} (gates ${g.gates}, usage door starts ${g.probes}) · the spend authorizer alone refuses ⇒ ${sp.all.length} (asked ${sp.spendAsked}) · s1's continue still pending (the breaker) ⇒ s1 not sent again: ${!br.all.includes('s1')}, the others ${br.all.join(',') || 'none'} · five armed, the account walls again after the third ⇒ ${rw.all.length} sent`;
    if (path.resolve(T) !== REPO) return { ok, detail: said };
    const cg = engineCopyOf(T, [['onFiled: () => gateOnFiled(s), requeue }', 'onFiled: null, requeue }   /* the plant: around the filed judgement */'], ['    if (offered) { await gateTurn(); return gateOnFiled(session).ok; }', '    if (offered) { await gateTurn(); return true; }   // the plant: the offered gate delivers around the filed judgement']], 'stops-gate');
    const cs = fileCopyOf(T, 'src/server/auto-resume.js', [['  function spendOk(id, session, ident, kind, out = null, { hold = true, arm = null } = {}) {\n    if (!authorizeSpend) return true;\n', '  function spendOk(id, session, ident, kind, out = null, { hold = true } = {}) {\n    return true;   // the plant: around the spend authorizer\n']], 'stops-spend');
    const cb = fileCopyOf(T, 'src/server/auto-resume.js', [['  function canFire(id, key, kind, now) {\n    const r = fireRec(id, now);\n', '  function canFire(id, key, kind, now) {\n    return { ok: true };   // the plant: around the breaker\n    const r = fireRec(id, now);\n']], 'stops-breaker');
    const cr = engineCopyOf(T, [['onFiled: () => gateOnFiled(s), requeue }', 'onFiled: null, requeue }   /* the plant: around the filed judgement */'], ['    if (offered) { await gateTurn(); return gateOnFiled(session).ok; }', '    if (offered) { await gateTurn(); return true; }   // the plant: the offered gate delivers around the filed judgement'], ["      Object.assign(q, { kind: 'offer', rows, member, why: null, cause: null }); delete q.stamp; continue;", '      continue;   // the plant: a queued wait keeps the reading it was walked with']], 'stops-rewall');
    if (!cg.planted || !cr.planted || !cs.planted || !cb.planted) { skip('offer-stops RED CONTROLS (around the gate / the spend authorizer / the breaker): a plant was not in force — not judged'); return { ok, detail: said }; }
    const gr = await offerScene(cg.M, { vetoAfterAsk: true, second: false, waitMs: 300 }), rwr = await offerScene(cr.M, { n: 5, rewallAfter: 3, second: false, waitMs: 800 });
    const spr = await offerScene(cs.M, { spend: false, waitMs: 300 }), brr = await offerScene(cb.M, { pending: 's1', gate: 'pass', waitMs: 400 });
    const redOk = gr.all.length >= 1 && rwr.all.length === 5 && spr.all.length >= 1 && brr.all.includes('s1');
    return { ok: ok && redOk, detail: `${said} || RED CONTROLS, each around its one stop: the gate ⇒ ${gr.all.length} sent, the wall after the third (around the newest reading on the queue and the filed judgement) ⇒ ${rwr.all.length} of 5, the spend authorizer ⇒ ${spr.all.length}, the breaker ⇒ s1 sent again: ${brr.all.includes('s1')} (${redOk ? 'each stop was the one that held' : 'NOT each stop\'s answer'})` };
  },
  // r6332 (1): THE CHEAP REFUSALS FIRST, AND A TURN OF THE LOOP BETWEEN ENTRIES. Conversations whose wait the lane test refuses (a cap this
  // reading does not measure) cost no whole verdict; ten that pass it with the week at 97 % are judged on what is filed, each in its own
  // turn of the loop, and none is sent. REDS: the order of 0430b5b79 (the whole verdict before the ask) and no turn between entries
  async 'offer-order'(T) {
    const lane = { armWith: { bucket: 'scoped', scopedName: 'NoSuchCap' }, waitMs: 200 }, hot = { n: 10, weekly: 0.97, second: false, waitMs: 400 };
    const c = await offerScene(T, lane), t = await offerScene(T, hot);
    const turnsT = new Set(t.turns).size;
    const ok = c.all.length === 0 && c.filedAsks === 0 && t.all.length === 0 && t.filedAsks === 10 && turnsT === 10 && t.probes === 0 && t.gates === 0;
    const said = `waits on a cap the reading does not measure ⇒ whole verdicts asked ${c.filedAsks}, sent ${c.all.length} · ten waits, the week at 97 % ⇒ whole verdicts ${t.filedAsks} in ${turnsT} turn(s) of the loop, sent ${t.all.length}, gates ${t.gates}, usage door starts ${t.probes}`;
    if (path.resolve(T) !== REPO) return { ok, detail: said };
    const cpre = engineCopyOf(T, '  if (s) {\n    _offerGates.add(q.id);', '  if (s && (globalThis.__offerPre = (globalThis.__offerPre || 0) + 1) && gateOnFiled(s).ok) {   // the plant: the whole verdict before the cheap refusals (0430b5b79)\n    _offerGates.add(q.id);', 'order-pre');
    const cturn = engineCopyOf(T, '  const done = () => { _offerBusy = false; setImmediate(offerNext); };', '  const done = () => { _offerBusy = false; offerNext(); };   // the plant: no turn between entries (0430b5b79)', 'order-turn');
    if (!cpre.planted || !cturn.planted) { skip('offer-order RED CONTROLS: a plant was not in force — not judged'); return { ok, detail: said }; }
    globalThis.__offerPre = 0; await offerScene(cpre.M, lane); const pre = globalThis.__offerPre;
    const tr = await offerScene(cturn.M, hot), turnsR = new Set(tr.turns).size;
    const redOk = pre >= 3 && tr.filedAsks === 10 && turnsR === 1;
    return { ok: ok && redOk, detail: `${said} || RED CONTROLS: the whole verdict first ⇒ asked ${pre} time(s) for waits the lane test refuses · no turn between ⇒ ${tr.filedAsks} verdicts in ${turnsR} turn(s) (${redOk ? 'each red' : 'NOT the reds'})` };
  },
  // B-9a24 U2b-1 (主开发 r6397): THE MEMBER WAKE's SECOND HALF THROUGH THE ONE QUEUE — four conversations armed on A, one wake (a fresh
  // reading of A, as a refresh calls it): each continues once, one at a time (the gaps at least the pace, each gate in its own turn of the
  // loop, the queue in the wake's own order), the gate the OFFERED branch (no usage read). RED: the release's burst — every gate entered in
  // ONE turn, and the release's gate reads the account
  async 'wake-paced'(T) {
    const w = { road: 'wake', n: 4, paceMs: 40, second: false, waitMs: 1500 };
    const a = await offerScene(T, w);
    const turnsA = new Set(a.gateTurns).size, minGap = a.gaps.length ? Math.min(...a.gaps) : 0;
    const okA = a.all.slice().sort().join(',') === 's1,s2,s3,s4' && a.all.length === 4 && a.gates === 4 && turnsA === 4 && minGap >= 39 && a.probes === 0;   // r6432 (2): the timer's own 1 ms
    const said = `one wake of A, four waiting ⇒ continued ${a.all.join(',') || 'nobody'} (gates ${a.gates} in ${turnsA} turn(s), the smallest gap ${minGap} ms against a pace of 40, usage door starts ${a.probes})`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail: said };
    const cb = wakeBurstCopy(T);
    if (!cb.planted) { skip('wake-paced RED CONTROL (the release\'s burst): its plant was not in force — not judged'); return { ok: okA, detail: said }; }
    const b = await offerScene(cb.M, w), turnsB = new Set(b.gateTurns).size;
    const redOk = b.gates === 4 && turnsB === 1 && b.probes >= 1;
    return { ok: okA && redOk, detail: `${said} || RED CONTROL, the release's burst: gates ${b.gates} in ${turnsB} turn(s), usage door starts ${b.probes} (${redOk ? 'all at once, and a read' : 'NOT the release\'s answer'})` };
  },
  // r6432 (1): A REFUSAL IS SAID AS ON THE RELEASE — s1's continue was rejected by A (the breaker's same-identity quarantine) and it waits
  // again; A comes back: the queue does not hold it, and the refusal is NAMED through the release's own road (fireNow refuses at canFire,
  // before any gate, read or spend): the journal line, and once a window the conversation's own line. RED: the tip's silence (a69148ec7)
  async 'wake-refused-said'(T) {
    const w = { road: 'wake', n: 3, pending: 's1', rejectPending: true, gate: 'pass', paceMs: 30, second: false, waitMs: 1500 };   // the stand-in gate lets the first continue land on the walled A (the breaker refuses before any gate)
    const a = await offerScene(T, w);
    const said = (z) => z.arLogs.filter((l) => /s1: refused an immediate continue/.test(l)).length, told = (z) => z.notices.filter((x) => x.id === 's1').length;
    const okA = !a.all.includes('s1') && said(a) >= 1 && told(a) === 1 && a.all.slice().sort().join(',') === 's2,s3' && a.drainedAt === true;
    const detail = `s1 rejected by A, A back ⇒ s1 sent ${a.all.includes('s1') ? 'yes' : 'no'}, the journal named it ${said(a)} time(s), its conversation told ${told(a)} time(s) (${(a.notices.find((x) => x.id === 's1') || {}).text || '-'}), the others ${a.all.join(',')}`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail };
    const cs = engineCopyOf(T, "if (b && !b.ok) { try { if (typeof ar.sayRefusal === 'function') ar.sayRefusal(id, why, b, { cause, ...(whyJournal ? { whyJournal } : {}) }); } catch { } return false; } }", "if (b && !b.ok) return false; }   // the plant: the tip's silence (a69148ec7)", 'refused-silent');
    if (!cs.planted) { skip('wake-refused-said RED CONTROL (the tip\'s silence): its plant was not in force — not judged'); return { ok: okA, detail }; }
    const b = await offerScene(cs.M, w);
    const redOk = !b.all.includes('s1') && said(b) === 0 && told(b) === 0;
    return { ok: okA && redOk, detail: `${detail} || RED CONTROL, the tip's silence: named ${said(b)}, told ${told(b)} (${redOk ? 'nothing said' : 'NOT the tip\'s answer'})` };
  },
  // r6465: THE BREAKER's REPLY AND THE FIRE ROAD's OWN CHECK ARE ONE JUDGEMENT — the split placed: the breaker's answer refuses s1 (its
  // clock read an instant before its retryAt) while the fire road's own check would pass (s1's record is clean). The refusal is said
  // through the fire road with THAT verdict handed in (sayRefusal) ⇒ s1 never starts — not around the queue, and not at a turn (it is
  // not queued) — and the journal names it once; s2 and s3 continue, each gate in its own turn. RED: the tip's road (cda9e87d0: fireNow,
  // which asks the breaker again) starts s1 at once, around the queue.
  async 'wake-refused-split'(T) {
    const w = { road: 'wake', n: 3, breakerSplit: 's1', paceMs: 30, second: false, waitMs: 1500 };
    const a = await offerScene(T, w);
    const said = (z) => z.arLogs.filter((l) => /s1: refused an immediate continue/.test(l)).length;
    const okA = !a.all.includes('s1') && said(a) === 1 && a.all.slice().sort().join(',') === 's2,s3' && new Set(a.gateTurns).size === a.gates && a.drainedAt === true;
    const detail = `the breaker refuses s1, the fire road's own check would pass ⇒ s1 sent ${a.all.includes('s1') ? 'yes' : 'no'}, the journal named it ${said(a)} time(s), the others ${a.all.join(',') || 'none'} (gates ${a.gates} in ${new Set(a.gateTurns).size} turn(s))`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail };
    const cs = engineCopyOf(T, "try { if (typeof ar.sayRefusal === 'function') ar.sayRefusal(id, why, b, { cause, ...(whyJournal ? { whyJournal } : {}) }); } catch { } return false; } }", "try { ar.fireNow(id, why, { cause }); } catch { } return false; } }   /* the plant: the tip's road (cda9e87d0) — the breaker asked again */", 'refused-split');
    if (!cs.planted) { skip('wake-refused-split RED CONTROL (the tip\'s road): its plant was not in force — not judged'); return { ok: okA, detail }; }
    const b = await offerScene(cs.M, w);
    const redOk = b.all.includes('s1');
    return { ok: okA && redOk, detail: `${detail} || RED CONTROL, the tip's road (fireNow asks the breaker again): s1 sent ${redOk ? 'yes — around the queue' : 'no'} (${redOk ? 'the split started it' : 'NOT red'})` };
  },
  // r6466 (a): A QUEUED TURN THAT MEETS A CONTINUE STILL IN FLIGHT — s3 queued; a person's press of s3 whose own gate is held (then
  // refuses) is still in flight at s3's turn ⇒ the turn drops it WITH the journal line (never consumed in silence), the press's gate
  // refuses, and s3 is not sent and still armed (its timed continue stands); s1, s2, s4 continue. RED: a copy without the in-flight drop
  // consumes the turn in silence (fireNow's own interlock returns with no line).
  async 'wake-press-inflight'(T) {
    const seen = (lines) => lines.filter((l) => /s3: its queued continue was dropped at its turn \(a continue of it is already in flight/.test(l)).length;
    const scene = async (tree0) => {
      let answer = null; const lines = [], cl = console.log;
      console.log = (...a) => { lines.push(a.map(String).join(' ')); };
      try {
        const sc = await offerScene(tree0, { road: 'wake', n: 4, paceMs: 40, second: false, waitMs: 3000,
          claimGate: () => new Promise((res) => setTimeout(() => res(false), 400)),   // the press's gate held 400 ms, then refusing
          during: ({ real, x, r, tree }) => setImmediate(() => {
            try {   // a tree without the press's door answers by what it threw — never a crash of the run
              const WO = r('./src/write-origin.js'); try { x.claim('A', [K(tree).five]); } catch { }
              answer = real.fireNowOnClaim('s3', 'a person pressed', { cause: 'claim-test', pressed: WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }), on: x.id.A });
            } catch (e) { answer = { threw: String((e && e.message) || e).slice(0, 160) }; }
          }) });
        return { sc, answer, lines };
      } finally { console.log = cl; }
    };
    const a = await scene(T);
    const okA = !!a.answer && a.answer.sent === true && !a.sc.all.includes('s3') && a.sc.all.slice().sort().join(',') === 's1,s2,s4' && a.sc.left.includes('s3') && seen(a.lines) === 1 && a.sc.drainedAt === true;
    const detail = `s3 queued, a press of s3 in flight at its turn (its gate held, then refusing; it answered ${JSON.stringify(a.answer)}) ⇒ s3 sent ${a.sc.all.includes('s3') ? 'yes' : 'no'}, still armed ${a.sc.left.includes('s3') ? 'yes' : 'no'}, the drop said ${seen(a.lines)} time(s), the others ${a.sc.all.join(',') || 'none'}`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail };
    const cq = engineCopyOf(T, " : s._arFiring ? 'a continue of it is already in flight — if that one is refused, its wait and its timed continue stand' : known && on !== q.member", " : known && on !== q.member   /* the plant: no in-flight drop (the turn consumed in silence) */", 'no-inflight-drop');
    if (!cq.planted) { skip('wake-press-inflight RED CONTROL (no in-flight drop): its plant was not in force — not judged'); return { ok: okA, detail }; }
    const b = await scene(cq.M);
    const redOk = seen(b.lines) === 0 && !b.sc.all.includes('s3');
    return { ok: okA && redOk, detail: `${detail} || RED CONTROL, no in-flight drop: s3 sent ${b.sc.all.includes('s3') ? 'yes' : 'no'}, the drop said ${seen(b.lines)} time(s) (${redOk ? 'consumed in silence' : 'NOT red'})` };
  },
  // r6432 (3): THE PERSON's OWN ROAD — s3 queued and not in flight; a person's claim press through the press's own door (fireNowOnClaim, a
  // press minted in its own async context, the claim gate wired as server.js wires it): served at once, its queued entry gone, one start
  async 'wake-press-door'(T) {
    const pressScene = async (tree0) => {
      let answer = null;
      const sc = await offerScene(tree0, { road: 'wake', n: 4, paceMs: 40, second: false, waitMs: 3000, during: ({ real, x, r, tree }) => setImmediate(() => {
        try {   // a tree without the press's door (an older one, the controls' master) answers by what it threw — never a crash of the run
          const WO = r('./src/write-origin.js'); try { x.claim('A', [K(tree).five]); } catch { }
          answer = real.fireNowOnClaim('s3', 'a person pressed', { cause: 'claim-test', pressed: WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }), on: x.id.A });
        } catch (e) { answer = { threw: String((e && e.message) || e).slice(0, 160) }; }
      }) });
      return { sc, answer, n3: sc.all.filter((x) => x === 's3').length };
    };
    const { sc: p, answer: pressAnswer, n3 } = await pressScene(T), idx = p.all.indexOf('s3');
    // the FACT judged at the press: the press is answered «sent» there and then — never paced, never refused for the queue; where its
    // delivery falls among the others is its own read and gate's time (a person's press reads the account), not the queue's
    const ok = !!pressAnswer && pressAnswer.sent === true && n3 === 1 && p.all.length === 4 && new Set(p.all).size === 4 && !p.left.includes('s3') && p.drainedAt === true;
    const detail = `s3 queued, then a person's press through fireNowOnClaim (it answered ${JSON.stringify(pressAnswer)}) ⇒ s3 sent ${n3} time(s), at place ${idx + 1} (the queue would have reached it third), all ${p.all.join(',')}`;
    if (path.resolve(T) !== REPO) return { ok, detail };
    // RED CONTROL, the release's burst (wake-paced's plant): the wake starts s3 at once, so the same press is not what serves it
    const cb = wakeBurstCopy(T);
    if (!cb.planted) { skip('wake-press-door RED CONTROL (the release\'s burst): its plant was not in force — not judged'); return { ok, detail }; }
    const b = await pressScene(cb.M);
    const redOk = !(b.answer && b.answer.sent === true) && b.n3 === 1;
    return { ok: ok && redOk, detail: `${detail} || RED CONTROL, the release's burst: the same press answered ${JSON.stringify(b.answer)}, s3 sent ${b.n3} time(s) (${redOk ? 'the burst had started it — the press did not serve it' : 'NOT the release\'s answer'})` };
  },
  // r6432 (4): EACH DROP AT A TURN, ITS HOLDER JUDGED. The wait drop's own scene: s3 queued, then armed again for a LATER wall (a new wait)
  // before its turn ⇒ dropped, never sooner than that wait. RED: a copy without the wait test (only «not armed») fires it at its turn
  async 'wake-rearmed'(T) {
    const w = { road: 'wake', n: 4, paceMs: 30, second: false, waitMs: 1500, during: ({ real, ss }) => real.armIfEnabled('s3', ss[2], Date.now() + 7200e3, 'a later wall', { bucket: 'fiveHour' }) };
    const a = await offerScene(T, w);
    const okA = !a.all.includes('s3') && a.all.length === 3 && a.left.includes('s3') && a.drainedAt === true;
    const detail = `s3 queued, then armed again two hours on ⇒ s3 sent ${a.all.includes('s3') ? 'yes' : 'no'}, still armed ${a.left.join(',') || 'none'}, the others ${a.all.join(',')}`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail };
    const cw = engineCopyOf(T, "  const drop = stamp == null || stamp !== q.stamp ? 'its wait is not the one it was queued for'", "  const drop = stamp == null ? 'its wait is not the one it was queued for'   /* the plant: no wait test */", 'no-wait-test');
    if (!cw.planted) { skip('wake-rearmed RED CONTROL (no wait test): its plant was not in force — not judged'); return { ok: okA, detail }; }
    const b = await offerScene(cw.M, w);
    const redOk = b.all.includes('s3');
    return { ok: okA && redOk, detail: `${detail} || RED CONTROL, no wait test: s3 sent ${b.all.includes('s3') ? 'yes — two hours before its own wait' : 'no'} (${redOk ? 'the drop was the law\'s holder' : 'NOT red'})` };
  },
  // r6432 (4): the other two drops, what holds WITHOUT them, judged here: a copy WITHOUT askQueued's «running a turn» and «lands on
  // another account» drops — the conversation running a turn is still refused by auto-resume's own fireNow (it refuses a streaming
  // conversation, on every road); the one moved to the WALLED B is refused by the gate's offered judgement (gateOnFiled's link hold).
  // r6466 (e), NARROWED: the gate judges where the continue LANDS — it refuses a member that cannot serve, not every move: one moved to a
  // USABLE member would be continued there under the wake's words naming A, so for that case askQueued's own drop is the only holder
  async 'wake-drops-holders'(T) {
    if (path.resolve(T) !== REPO) return { ok: false, detail: 'judged on this tree only' };
    const ch = engineCopyOf(T, " : s._isStreaming ? 'it is running a turn' : s._arFiring ? 'a continue of it is already in flight — if that one is refused, its wait and its timed continue stand' : known && on !== q.member ? 'it lands on another account now' : cold ? 'its pool is cold now — its wait and its timed continue stand' : null;", " : s._arFiring ? 'a continue of it is already in flight — if that one is refused, its wait and its timed continue stand' : cold ? 'its pool is cold now — its wait and its timed continue stand' : null;   /* the plant: the two drops removed */", 'holders');
    if (!ch.planted) return { ok: false, detail: 'the plant (askQueued without its two drops) was not in force' };
    const mv = await offerScene(ch.M, { road: 'wake', n: 4, paceMs: 30, second: false, waitMs: 1000, wallB: true, during: ({ x }) => x.am.ensureSessionPoolLink(x.P, 's3', x.id.B, { why: 'moved while queued' }) });
    const st = await offerScene(ch.M, { road: 'wake', n: 4, paceMs: 30, second: false, waitMs: 1000, during: ({ ss }) => { ss[2]._isStreaming = true; } });
    const ok = !mv.all.includes('s3') && mv.all.length === 3 && !st.all.includes('s3') && st.all.length === 3;
    return { ok, detail: `askQueued's two drops removed: s3 moved to a walled B ⇒ sent ${mv.all.join(',')} (the gate refuses a member that cannot serve — not every move) · s3 running a turn ⇒ sent ${st.all.join(',')} (fireNow's own streaming refusal holds)` };
  },
  // r6397 (a): THE GUARD IS ASKED BEFORE ANY GATE, each counted once, no number moved — the guard lets two of four through (its hour's
  // count reached), the other two are refused by the guard with no gate and stay armed (their own reset or a press continues them)
  async 'wake-guard'(T) {
    const g = await offerScene(T, { road: 'wake', n: 4, paceMs: 20, spendCap: 2, second: false, waitMs: 1000 });
    const turnsG = new Set(g.gateTurns).size;   // the law as the QUEUE keeps it: each gate its own turn (the release's burst: one)
    const ok = g.all.length === 2 && g.gates === 2 && turnsG === 2 && g.spendAsked >= 4 && g.left.length === 2 && g.left.every((x) => !g.all.includes(x));
    const detail = `the guard lets 2 of 4 through ⇒ continued ${g.all.join(',') || 'nobody'}, gates ${g.gates} in ${turnsG} turn(s), the guard asked ${g.spendAsked} time(s), still armed ${g.left.join(',') || 'none'}`;
    if (path.resolve(T) !== REPO) return { ok, detail };
    // r6476: ITS OWN RED, the release's burst (wake-paced's plant): the guard's half holds there too (the same guard, no number moved —
    // a preservation claim); the queue's half does not: the guard's two gates in ONE turn
    const cb = wakeBurstCopy(T);
    if (!cb.planted) { skip('wake-guard RED CONTROL (the release\'s burst): its plant was not in force — not judged'); return { ok, detail }; }
    const b = await offerScene(cb.M, { road: 'wake', n: 4, paceMs: 20, spendCap: 2, second: false, waitMs: 1000 }), turnsB = new Set(b.gateTurns).size;
    const redOk = b.gates >= 2 && turnsB === 1;
    return { ok: ok && redOk, detail: `${detail} || RED CONTROL, the release's burst: gates ${b.gates} in ${turnsB} turn(s), continued ${b.all.join(',') || 'nobody'} (${redOk ? 'all at once' : 'NOT red'})` };
  },
  // r6397 (b): A PERSON's ACT IS NEVER PACED AND TAKES THE CONVERSATION OUT — s3 queued; a person's own message ends its wait (never sent);
  // a continue of its own outside the queue (a person's resume) is served at once and its queued entry starts no second one
  async 'wake-person'(T) {
    const m = await offerScene(T, { road: 'wake', n: 4, paceMs: 30, second: false, waitMs: 1000, during: ({ real }) => real.noteRecovered('s3', 'user sent a prompt') });
    const pr = await offerScene(T, { road: 'wake', n: 4, paceMs: 30, second: false, waitMs: 1000, during: ({ real }) => setImmediate(() => real.fireNow('s3', 'a person resumed it')) });   // the person's act in a turn of its own, s3 still queued
    const n3 = pr.all.filter((x) => x === 's3').length;
    const paced = (z) => z.gates >= 1 && new Set(z.gateTurns).size === z.gates;   // the law as the QUEUE keeps it: each gate its own turn (the release's burst: one)
    const ok = !m.all.includes('s3') && m.all.length === 3 && n3 === 1 && pr.all.length === 4 && paced(m) && paced(pr);
    const detail = `s3 queued, then the person's own message ⇒ s3 sent ${m.all.includes('s3') ? 'yes' : 'no'}, the others ${m.all.filter((x) => x !== 's3').join(',')} (gates ${m.gates} in ${new Set(m.gateTurns).size} turn(s)) · s3 queued, then a continue of its own outside the queue ⇒ s3 sent ${n3} time(s), all ${pr.all.join(',')} (gates ${pr.gates} in ${new Set(pr.gateTurns).size} turn(s))`;
    if (path.resolve(T) !== REPO) return { ok, detail };
    // r6476: ITS OWN RED, the release's burst, on the leg's QUEUE half: every gate in ONE turn. The PERSON half is a preservation
    // claim — the release holds it too (measured: the message reaches s3 while its burst gate still runs, and the delivery's own check
    // finds it disarmed), so no copy of the queue can turn it red; the copy's answer for s3 is said beside
    const cb = wakeBurstCopy(T);
    if (!cb.planted) { skip('wake-person RED CONTROL (the release\'s burst): its plant was not in force — not judged'); return { ok, detail }; }
    const b = await offerScene(cb.M, { road: 'wake', n: 4, paceMs: 30, second: false, waitMs: 1000, during: ({ real }) => real.noteRecovered('s3', 'user sent a prompt') }), turnsB = new Set(b.gateTurns).size;
    const redOk = b.gates >= 2 && turnsB === 1;
    return { ok: ok && redOk, detail: `${detail} || RED CONTROL, the release's burst: gates ${b.gates} in ${turnsB} turn(s) (${redOk ? 'all at once' : 'NOT red'}); the person half held there too (a preservation claim): s3 sent ${b.all.includes('s3') ? 'yes' : 'no'}` };
  },
  // r6397 (c): JUDGED AT ITS TURN, never at the queueing — s3 queued, then moved to another account (B), or running a turn: dropped at its
  // turn, nothing started; the others continue (the third drop, a wait no longer armed, is wake-person's message)
  async 'wake-drops'(T) {
    const mv = await offerScene(T, { road: 'wake', n: 4, paceMs: 30, second: false, waitMs: 1000, during: ({ x }) => x.am.ensureSessionPoolLink(x.P, 's3', x.id.B, { why: 'moved while queued' }) });
    const st = await offerScene(T, { road: 'wake', n: 4, paceMs: 30, second: false, waitMs: 1000, during: ({ ss }) => { ss[2]._isStreaming = true; } });
    const ok = !mv.all.includes('s3') && mv.all.length === 3 && !st.all.includes('s3') && st.all.length === 3;
    const detail = `s3 moved to B while queued ⇒ sent ${mv.all.join(',')} · s3 running a turn at its turn ⇒ sent ${st.all.join(',')}`;
    if (path.resolve(T) !== REPO) return { ok, detail };
    // r6476: ITS OWN RED, the release's burst: s3 was started before its move (a turn judged at the queueing, never at its turn)
    const cb = wakeBurstCopy(T);
    if (!cb.planted) { skip('wake-drops RED CONTROL (the release\'s burst): its plant was not in force — not judged'); return { ok, detail }; }
    const b = await offerScene(cb.M, { road: 'wake', n: 4, paceMs: 30, second: false, waitMs: 1000, during: ({ x }) => x.am.ensureSessionPoolLink(x.P, 's3', x.id.B, { why: 'moved while queued' }) });
    const redOk = b.all.includes('s3');
    return { ok: ok && redOk, detail: `${detail} || RED CONTROL, the release's burst: s3 moved after it ⇒ sent ${b.all.join(',') || 'nobody'} (${redOk ? 'started before its move' : 'NOT red'})` };
  },
  // r6397 (f): A HUB STOP WITH ENTRIES QUEUED — the store writer begins its exit after the first continue: the queued ones start nothing
  // late (their record cannot land: no delivery, no count) and each keeps its wait (its own timed continue stands)
  // r12405: the stop is the HUB's (hubStop: the exit begun and its flush run, as shutdownNow runs them), in its own turn after the first
  // continue's delivery; the wait is on the queue's drain and the module's settle within a bound (5 s) — the scene ends on those facts
  async 'wake-stop'(T) {
    const z = await offerScene(T, { road: 'wake', n: 4, paceMs: 20, second: false, waitMs: 5000, exitAfter: 1 });
    const ok = z.all.length === 1 && z.left.length === 3 && z.left.every((x) => !z.all.includes(x)) && z.drainedAt === true;
    const detail = `the hub stops after the first ⇒ continued ${z.all.join(',') || 'nobody'}, still armed ${z.left.join(',') || 'none'} (the queue drained and settled: ${z.drainedAt})`;
    if (path.resolve(T) !== REPO) return { ok, detail };
    // r12405: THE PIN — the hub's own stop runs the writer's exit and its flush in ONE synchronous run (server.js shutdownNow); its red, a
    // copy whose rank-0 flush yields a turn after the exit begins, is not that run
    const SJ = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
    const pin = hubStopPinned(SJ), pinRed = hubStopPinned(editAnchor(SJ, "SW0.beginExit(); SW0.exitFlush({ only: 'rank0' });", "SW0.beginExit(); setImmediate(() => SW0.exitFlush({ only: 'rank0' }));", 'server.js'));
    // r13188: two controls beside it — a line put ABOVE the statement is still that run (its position is not read); a yielding statement
    // put BETWEEN the exit begun and its flush is not
    const pinAbove = hubStopPinned(editAnchor(SJ, '\nfunction shutdownNow() {\n', '\nfunction shutdownNow() {\n  try { void 0; } catch {} // a line above\n', 'server.js'));
    const pinBetween = hubStopPinned(editAnchor(SJ, "SW0.beginExit(); SW0.exitFlush({ only: 'rank0' });", "SW0.beginExit(); queueMicrotask(() => {}); SW0.exitFlush({ only: 'rank0' });", 'server.js'));
    if (!pin || pinRed || !pinAbove || pinBetween) return { ok: false, detail: `${detail} || THE PIN: server.js shutdownNow runs the exit and its flush in one synchronous run: ${pin}; its red (the flush a turn later) read as that run: ${pinRed}; a line put above the statement still that run: ${pinAbove}; a yielding statement between the exit begun and its flush read as that run: ${pinBetween}` };
    // r6476: ITS OWN RED, the holder of «nothing late»: a copy of auto-resume whose continue is delivered though its record did not land
    // r11645: the holders now — the reply road's no (a record not landed) AND the re-check of the hub's stop right before the delivery
    const cr = fileCopyOf(T, 'src/server/auto-resume.js', [["      if (!landed) { if (flying.get(id) === token) { const left = offList(); flying.delete(id); if (left) unnote(); else { back(); save(); } } then(null, why); return; }\n", "      // the plant: a record not landed still delivers\n"], ["            try { const W = writer(); if (typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null) return 'stopping'; } catch { }\n", "            // the plant: the hub's stop is not asked again\n"]], 'stop-unlanded');
    if (!cr.planted) { skip('wake-stop RED CONTROL (a record not landed still delivers): its plant was not in force — not judged'); return { ok, detail }; }
    const b = await offerScene(cr.M, { road: 'wake', n: 4, paceMs: 20, second: false, waitMs: 5000, exitAfter: 1 });
    const redOk = b.all.length > 1;
    return { ok: ok && redOk, detail: `${detail} · the stop pinned to server.js shutdownNow (one synchronous run; its red read as none) || RED CONTROL, a record not landed still delivers: continued ${b.all.join(',') || 'nobody'} (${redOk ? 'started late, after the stop' : 'NOT red'})` };
  },
  // B-9a24 U2b-2 (主开发 r6397): THE POOL PASS's HOT FIRES AFTER A MOVE THROUGH THE ONE QUEUE — four conversations armed on the walled A; B
  // comes back (its reading, its wake): the pass moves each onto B and its continue is queued in the pass's own order, the first at once,
  // each gate in its own turn, judged on what is filed (no usage read). RED: the release's per-session fire — every gate in ONE turn, a read
  async 'move-paced'(T) {
    const w = { road: 'move', n: 4, paceMs: 40, second: false, waitMs: 1500 };
    const a = await offerScene(T, w);
    const turnsA = new Set(a.gateTurns).size, minGap = a.gaps.length ? Math.min(...a.gaps) : 0;
    const okA = a.all.slice().sort().join(',') === 's1,s2,s3,s4' && a.all.length === 4 && a.gates === 4 && turnsA === 4 && minGap >= 39 && a.probes === 0;   // the timer's own 1 ms
    const said = `B came back, four moved off A ⇒ continued ${a.all.join(',') || 'nobody'} (gates ${a.gates} in ${turnsA} turn(s), the smallest gap ${minGap} ms against a pace of 40, usage door starts ${a.probes})`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail: said };
    const cm = engineCopyOf(T, "        if (a.hot && ds.reason !== 'not-a-member') { try { if (paceContinue(sid, on, 'move', `账号池已切换到 ${memberWord(poolId, on)}`, null, `账号池已切换到 ${journalWordOf(on)}`)) offerNext(); } catch { } }",
      "        if (a.hot && ds.reason !== 'not-a-member') { try { getAutoResume()?.fireNow?.(sid, `账号池已切换到 ${memberWord(poolId, on)}`); } catch { } }   // the plant: the release's fire at once", 'move-burst');
    if (!cm.planted) { skip('move-paced RED CONTROL (the release\'s fire at once): its plant was not in force — not judged'); return { ok: okA, detail: said }; }
    const b = await offerScene(cm.M, w), turnsB = new Set(b.gateTurns).size;
    const redOk = b.gates === 4 && turnsB === 1 && b.probes >= 1;
    return { ok: okA && redOk, detail: `${said} || RED CONTROL, the release's fire at once: gates ${b.gates} in ${turnsB} turn(s), usage door starts ${b.probes} (${redOk ? 'all at once, and a read' : 'NOT the release\'s answer'})` };
  },
  // U2b-2 (the round's should): THE COLD TEST AT THE TURN — four moved onto B and queued; then the pool is turned COLD (its hot flag off)
  // before their turn: a cold pool's conversation restarts through the client instead, so the ones still queued are dropped at their turn
  // and keep their wait. RED: a copy without the cold test sends them on the cold pool
  async 'move-cold'(T) {
    const w = { road: 'move', n: 4, paceMs: 30, second: false, waitMs: 1500, during: ({ x }) => x.am.updatePool(x.P, { hot: false }) };
    const a = await offerScene(T, w);
    const okA = a.all.join(',') === 's1' && a.left.slice().sort().join(',') === 's2,s3,s4' && a.drainedAt === true;
    const detail = `four moved onto B and queued, then the pool turned cold ⇒ continued ${a.all.join(',') || 'nobody'}, still armed ${a.left.join(',') || 'none'}`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail };
    const cc = engineCopyOf(T, " : cold ? 'its pool is cold now — its wait and its timed continue stand' : null;", " : null;   /* the plant: no cold test at the turn */", 'no-cold-test');
    if (!cc.planted) { skip('move-cold RED CONTROL (no cold test): its plant was not in force — not judged'); return { ok: okA, detail }; }
    const b = await offerScene(cc.M, w);
    const redOk = b.all.length >= 2;
    return { ok: okA && redOk, detail: `${detail} || RED CONTROL, no cold test at the turn: continued ${b.all.join(',')} on the cold pool (${redOk ? 'the drop was the holder' : 'NOT red'})` };
  },
  // r6397 (b) on the move road: a person's own message to a conversation the pass moved and queued ends its wait — never sent; the others
  // continue one at a time
  // r6466 (e): WHAT A MOVE's ENTRY DOES WHEN A FILED READING REACHES IT — s3 moved onto B and queued; its link goes back onto A and A's
  // usable reading is FILED (the offer road) ⇒ the walk reaches s3 (it lands on A now): its entry becomes A's offer, SAID once in the
  // journal naming the old target B (never lost in silence); s3 is continued once, on A's offer; s1, s2, s4 continue as moves onto B.
  // RED: a copy whose conversion says nothing (the tip's form) — the target B is lost in silence.
  async 'move-reading'(T) {
    const seen = (lines) => lines.filter((l) => /s3: its queued move onto \S.* became the offer of \S.*'s reading — it lands on /.test(l)).length;
    const scene = async (tree0) => {
      const lines = [], cl = console.log;
      console.log = (...a) => { lines.push(a.map(String).join(' ')); };
      try { return { sc: await offerScene(tree0, { road: 'move', n: 4, paceMs: 40, second: false, waitMs: 3000, backToA: 's3' }), lines }; } finally { console.log = cl; }
    };
    const a = await scene(T);
    const n3 = a.sc.all.filter((x) => x === 's3').length;
    const okA = n3 === 1 && a.sc.all.slice().sort().join(',') === 's1,s2,s3,s4' && seen(a.lines) === 1 && a.sc.drainedAt === true;
    const detail = `s3 moved onto B and queued, then back onto A with A's reading filed ⇒ s3 sent ${n3} time(s), the conversion said ${seen(a.lines)} time(s)${seen(a.lines) ? ` («${(a.lines.find((l) => /s3: its queued move onto/.test(l)) || '').replace(/^\[auto-resume\] /, '').slice(0, 140)}»)` : ''}, all ${a.sc.all.join(',') || 'none'}`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail };
    const cs = engineCopyOf(T, "      if (q.member !== member) console.log(", "      if (false) console.log(   /* the plant: the tip's silent conversion */", 'silent-conversion');
    if (!cs.planted) { skip('move-reading RED CONTROL (the silent conversion): its plant was not in force — not judged'); return { ok: okA, detail }; }
    const b = await scene(cs.M);
    const redOk = seen(b.lines) === 0;
    // r6484 (3): and a red for the CONVERSION itself — a copy whose walk leaves a queued entry as it was (a move stays a move onto B):
    // at its turn it lands on A, so it is dropped and s3 is not continued
    const cv = engineCopyOf(T, "      Object.assign(q, { kind: 'offer', rows, member, why: null, cause: null }); delete q.stamp; continue;", "      continue;   /* the plant: no conversion — the queued move stays a move */", 'no-conversion');
    if (!cv.planted) { skip('move-reading RED CONTROL (no conversion): its plant was not in force — not judged'); return { ok: okA && redOk, detail }; }
    const c = await scene(cv.M), nc = c.sc.all.filter((x) => x === 's3').length;
    const redOk2 = nc === 0;
    return { ok: okA && redOk && redOk2, detail: `${detail} || RED CONTROL, the tip's silent conversion: said ${seen(b.lines)} time(s) (${redOk ? 'the target B lost in silence' : 'NOT red'}) || RED CONTROL, no conversion: s3 sent ${nc} time(s) (${redOk2 ? 'dropped at its turn — it lands on A' : 'NOT red'})` };
  },
  // r6484 (2): THE POOL DEFAULT's SITE — four conversations FOLLOW the pool default (no own link), the default on the walled A; B comes
  // back (its reading, its wake): the pool's default switches to B and its moved conversations' continues are queued in the pass's
  // order, the first at once, each gate in its own turn, no usage read. One of them (s4) runs on ANOTHER DEVICE (a remote follower):
  // its member is the pool's link whatever else (accounts.poolMemberOfSession: a session on another host reads the link), so at its
  // turn it lands on the new default and is continued, paced, like the others — never dropped as landing elsewhere (MEASURED: the
  // round expected that drop; it holds only for a follower whose link moved again before its turn, wake-drops' scene).
  // RED: the release's fire at once at the default's site — every gate in one turn, and a read.
  async 'move-default'(T) {
    const w = { road: 'move', n: 4, paceMs: 40, second: false, waitMs: 3000, followDefault: true, remote: 's4' };
    const lineOf = (lines, sid) => (lines.find((l) => new RegExp(`${sid}: its queued continue was dropped at its turn`).test(l)) || '').replace(/^\[auto-resume\] /, '').slice(0, 160);
    const scene = async (tree0) => {
      const lines = [], cl = console.log;
      console.log = (...a) => { lines.push(a.map(String).join(' ')); };
      try { return { sc: await offerScene(tree0, w), lines }; } finally { console.log = cl; }
    };
    const a = await scene(T), turnsA = new Set(a.sc.gateTurns).size, minGap = a.sc.gaps.length ? Math.min(...a.sc.gaps) : 0;
    const n4 = a.sc.all.filter((x) => x === 's4').length, drop4 = lineOf(a.lines, 's4');
    const okA = ['s1', 's2', 's3', 's4'].every((sid) => a.sc.all.filter((x) => x === sid).length === 1) && a.sc.gates === 4 && turnsA === 4 && minGap >= 39 && a.sc.probes === 0 && a.sc.drainedAt === true && !drop4;
    const detail = `the default A→B, four followers (s4 on another device) ⇒ continued ${a.sc.all.join(',') || 'nobody'} (gates ${a.sc.gates} in ${turnsA} turn(s), the smallest gap ${minGap} ms against a pace of 40, usage door starts ${a.sc.probes}); the remote s4 sent ${n4} time(s), its turn dropped it: ${drop4 ? `«${drop4}»` : 'no'}`;
    if (path.resolve(T) !== REPO) return { ok: okA, detail };
    const cd = engineCopyOf(T, "      for (const t of list) { try { if (paceContinue(t.serverId, on, 'move', `账号池已切换到 ${on === d.to ? d.toName || on : nameOf(on)}`, null, `账号池已切换到 ${journalWordOf(on)}`)) offerNext(); } catch { } }",
      "      for (const t of list) { try { getAutoResume()?.fireNow?.(t.serverId, `账号池已切换到 ${d.toName || d.to}`); } catch { } }   // the plant: the release's fire at once", 'default-burst');
    if (!cd.planted) { skip('move-default RED CONTROL (the release\'s fire at once at the default\'s site): its plant was not in force — not judged'); return { ok: okA, detail }; }
    const b = await scene(cd.M), turnsB = new Set(b.sc.gateTurns).size;
    const redOk = b.sc.gates >= 3 && turnsB === 1 && b.sc.probes >= 1;
    return { ok: okA && redOk, detail: `${detail} || RED CONTROL, the release's fire at once at the default's site: gates ${b.sc.gates} in ${turnsB} turn(s), usage door starts ${b.sc.probes}, continued ${b.sc.all.join(',') || 'nobody'} (${redOk ? 'all at once, and a read' : 'NOT red'})` };
  },
  async 'move-person'(T) {
    const m = await offerScene(T, { road: 'move', n: 4, paceMs: 30, second: false, waitMs: 1000, during: ({ real }) => real.noteRecovered('s3', 'user sent a prompt') });
    const ok = !m.all.includes('s3') && m.all.length === 3 && m.gates >= 1 && new Set(m.gateTurns).size === m.gates;
    const detail = `s3 moved and queued, then the person's own message ⇒ s3 sent ${m.all.includes('s3') ? 'yes' : 'no'}, the others ${m.all.filter((x) => x !== 's3').join(',')} (gates ${m.gates} in ${new Set(m.gateTurns).size} turn(s))`;
    if (path.resolve(T) !== REPO) return { ok, detail };
    // r6476: ITS OWN RED, the release's fire at once (move-paced's plant), on the leg's QUEUE half: every gate in ONE turn. The PERSON
    // half is a preservation claim — the release holds it too (the message reaches s3 while its gate still runs), said beside
    const cm = engineCopyOf(T, "        if (a.hot && ds.reason !== 'not-a-member') { try { if (paceContinue(sid, on, 'move', `账号池已切换到 ${memberWord(poolId, on)}`, null, `账号池已切换到 ${journalWordOf(on)}`)) offerNext(); } catch { } }",
      "        if (a.hot && ds.reason !== 'not-a-member') { try { getAutoResume()?.fireNow?.(sid, `账号池已切换到 ${memberWord(poolId, on)}`); } catch { } }   // the plant: the release's fire at once", 'move-burst');
    if (!cm.planted) { skip('move-person RED CONTROL (the release\'s fire at once): its plant was not in force — not judged'); return { ok, detail }; }
    const b = await offerScene(cm.M, { road: 'move', n: 4, paceMs: 30, second: false, waitMs: 1000, during: ({ real }) => real.noteRecovered('s3', 'user sent a prompt') }), turnsB = new Set(b.gateTurns).size;
    const redOk = b.gates >= 2 && turnsB === 1;
    return { ok: ok && redOk, detail: `${detail} || RED CONTROL, the release's fire at once: gates ${b.gates} in ${turnsB} turn(s) (${redOk ? 'all at once' : 'NOT red'}); the person half held there too (a preservation claim): s3 sent ${b.all.includes('s3') ? 'yes' : 'no'}` };
  },
  // r6332 (5): A POOL WHOSE LINK MOVED BETWEEN THE WALK AND THE ASK — s2 queued on A's reading, then its link moved to B (walled): the ask
  // judges the member its link names NOW (gateOnFiled / linkHold) and sends nothing for it; the others continue; no usage read
  async 'offer-link-moved'(T) {
    const m = await offerScene(T, { moveTo: 's2', wallB: true, waitMs: 600 });
    const ok = m.movedTo === 'B' && m.all.slice().sort().join(',') === 's1,s3' && m.probes === 0;
    return { ok, detail: `s2's link moved to ${m.movedTo} (walled) after the walk ⇒ continued ${m.all.slice().sort().join(',') || 'nobody'}, usage door starts ${m.probes}` };
  },
  // THE LANE TEST (PURE offerSnapshot): an offer opens only the wait's OWN lane, measured after the wait was armed, not a refusal, under the
  // pool's hot line; a cap only where the ONE spelling gives the row's own lane (a family name that differs from the display name opens
  // nothing); the snapshot carries the plan windows and the ARMED cap only (another model's spent cap never rides it)
  async 'offer-lanes'(T) {
    let SIG; try { SIG = reqOf(T)('./src/auto-resume-signal.js'); } catch { return { ok: false, detail: 'no auto-resume-signal' }; }
    if (typeof SIG.offerSnapshot !== 'function') return { ok: false, detail: 'no offerSnapshot (the offer\'s lane test)' };
    const Q = reqOf(T)('./src/quota-model.js'), O = SIG.offerSnapshot, HOT = { 'plan:5h': 10, 'plan:7d': 5, model: 5 }, t0 = 1000;
    const row = (lane, usedPct, o = {}) => ({ lane, at: 2000, usedPct, resetsAt: 9999, mark: false, ...o });
    const fable = Q.scopedLimitId('Fable'), opus = Q.scopedLimitId('Claude Opus');
    const cases = {
      own5h: O({ rows: [row('plan:5h', 3), row('plan:7d', 40)], armBucket: 'fiveHour', armLane: 'plan:5h', armedAt: t0, hotPct: HOT }),
      other7d: O({ rows: [row('plan:7d', 3)], armBucket: 'fiveHour', armLane: 'plan:5h', armedAt: t0, hotPct: HOT }),
      early: O({ rows: [row('plan:5h', 3, { at: 900 })], armBucket: 'fiveHour', armLane: 'plan:5h', armedAt: t0, hotPct: HOT }),
      refused: O({ rows: [row('plan:5h', 100, { mark: true })], armBucket: 'fiveHour', armLane: 'plan:5h', armedAt: t0, hotPct: HOT }),
      hot: O({ rows: [row('plan:5h', 95)], armBucket: 'fiveHour', armLane: 'plan:5h', armedAt: t0, hotPct: HOT }),
      cap: O({ rows: [row('plan:5h', 3), row(fable, 2), row('model:other', 100)], armBucket: 'scoped', armLane: Q.scopedLimitId('fable'), armScopedName: 'fable', armedAt: t0, hotPct: HOT }),
      capNames: O({ rows: [row(opus, 2)], armBucket: 'scoped', armLane: Q.scopedLimitId('opus'), armScopedName: 'opus', armedAt: t0, hotPct: HOT }),
      noBucket: O({ rows: [row('plan:5h', 3)], armBucket: null, armLane: 'plan:5h', armedAt: t0, hotPct: HOT }),
      noHot: O({ rows: [row('plan:5h', 3)], armBucket: 'fiveHour', armLane: 'plan:5h', armedAt: t0, hotPct: null }),   // r5798: no line to judge by refuses (the safe side)
    };
    const w = (x) => (x.snapshot ? JSON.stringify(x.snapshot) : x.why);
    const ok = !!cases.own5h.snapshot && cases.own5h.snapshot.fiveHour.utilization === 0.03 && cases.own5h.snapshot.sevenDay.utilization === 0.4 && !cases.own5h.snapshot.scopedWeekly
      && cases.other7d.why === 'lane-not-measured' && cases.early.why === 'measured-before-the-wait' && cases.refused.why === 'refused' && cases.hot.why === 'over-the-hot-line'
      && !!cases.cap.snapshot && cases.cap.snapshot.scopedWeekly.length === 1 && cases.cap.snapshot.scopedWeekly[0].name === 'fable' && cases.cap.snapshot.scopedWeekly[0].utilization === 0.02
      && cases.capNames.why === 'lane-not-measured' && cases.noBucket.why === 'no-lane' && cases.noHot.why === 'no-hot-line';
    return { ok, detail: Object.entries(cases).map(([k, v]) => `${k} ⇒ ${w(v)}`).join(' · ') };
  },
  // THE OFFER's WIRING (r5330 (5), (9)): the statusline's direct write says so on its event and is offered to no wait (a pin: the leg
  // cannot stage a direct write's own rows without planting a stamp no writer makes — r5653 law 9); ONE listener; the offers asked
  // only through the conversation's own edge; the shape's own pace by default; the edge's origin is auto-resume's private token
  async 'offer-wiring'(T) {
    const rd = (f) => { try { return fs.readFileSync(path.join(T, f), 'utf8'); } catch { return ''; } };
    const W = rd('src/usage-cache-write.js'), E = rd('src/server/usage-pool-engine.js'), A = rd('src/server/auto-resume.js');
    const n = (t, re) => (t.match(re) || []).length;
    const pins = {
      directSaid: /fn\(\{ key, cacheDir, lanes: statedNow, direct: true \}\)/.test(W) && n(W, /direct: true/g) === 1,
      directSkipped: /function offerFiled\(e\) \{\n  if \(!e \|\| e\.direct \|\|/.test(E),
      oneListener: n(E, /usageWrite\.onLanesRead\(offerFiled\)/g) === 1 && /\nusageWrite\.onLanesRead\(offerFiled\);\n/.test(E),   // the offer's ONE listener (the release's ladder hears the same event: ladderHearsFiled)
      throughTheEdge: n(E, /noteLanesOffered/g) === 3 && /getAutoResume\(\)\?\.noteLanesOffered\?\.\(q\.id, q\.rows, \{ member: q\.member, hotPct: OFFER_HOT, onFiled: \(\) => gateOnFiled\(s\), requeue \}\)/.test(E),   // noteLanesOffered three times: the comment, the walk's guard, the one ask   // noteLanesOffered three times: the comment, the walk's guard, the one ask
      shapePace: /Number\(OT\.paceMs \?\? 2500\), OFFER_GATE_WAIT_MS = Number\(OT\.gateWaitMs \?\? 90e3\), OFFER_WALK_FLOOR_MS = Number\(OT\.floorMs \?\? 20e3\)/.test(E),
      token: /const READING_EDGE = Symbol\(/.test(A) && !/via === 'reading'|via: 'reading'/.test(A) && n(A, /via: READING_EDGE/g) === 1,   // stale-pins: kept (an absence check: the release's string origin)
      capOnItsMember: /origin\.via === READING_EDGE && \(!origin\.member \|\| \(origin\.member === key2 && a2 && a2\.bucket === 'scoped'\)\)\) && capHeld\(id, session, key2\)/.test(A),
      // r5798: the offer road's gate judges on what is filed — no pool pass, no probe, no re-arm, no ladder — and the offer asks it first
      offerRoadReadsNothing: /const offered = _offerGates\.has\(id\);/.test(E) && /if \(offered\) \{ await gateTurn\(\); return gateOnFiled\(session\)\.ok; \}/.test(E)
        && /_offerGates\.add\(q\.id\);/.test(E) && n(E, /_offerGates\.add\(/g) === 1 && /if \(accountsHeld\(\)\) return \{ ok: false, why: 'the accounts list could not be read' \};/.test(E),   // r6332 (5): one function
      // r6332 (1): the edge asks the whole verdict after its cheap refusals; a turn of the loop between entries
      filedLast: /if \(typeof onFiled === 'function'\) \{ let g = null; try \{ g = onFiled\(\); \}/.test(A) && A.indexOf("why: 'gate-held'") < A.indexOf('if (typeof onFiled === \'function\')') && /const done = \(\) => \{ _offerBusy = false; setImmediate\(offerNext\); \};/.test(E),
    };
    const bad = Object.entries(pins).filter(([, v]) => !v).map(([k]) => k);
    return { ok: !bad.length, detail: bad.length ? `pins gone: ${bad.join(', ')}` : `${Object.keys(pins).length} pins: ${Object.keys(pins).join(', ')}` };
  },
  // B-9a24 U1 (主开发 r5330 (4)): THE PRESS IS MINTED IN THE ROUTE by the tree's press verdict (no bearer AND the strict page verdict) and the
  // test is asked inside that request's own chain (isPress holds in the call); a request the page verdict refuses asks no test (`not-pressed`)
  async 'press-route'(T) {
    const r = reqOf(T);
    const { AccountManager } = r('./src/accounts.js');
    const usageMod = r('./src/usage-routes.js'), WO = r('./src/write-origin.js');
    const root = fs.mkdtempSync(path.join(ROOT, 'hubp-')), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
    fs.mkdirSync(cacheDir, { recursive: true });
    const am = new AccountManager({ dataDir });
    const id = am.createSubscription({ name: 'acct-press' }).id;
    fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 });
    fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify(reading()));
    const routes = {};
    const app = { get: (pth, ...f) => { routes['GET ' + pth] = f[f.length - 1]; }, post: (pth, ...f) => { routes['POST ' + pth] = f[f.length - 1]; }, put() { }, delete() { }, use() { }, locals: {} };
    const seen = [];
    await quiet(() => usageMod.setupUsage({
      app, accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir, CODEX_SESSIONS_DIR: path.join(root, 'codex'), META_DIR: path.join(dataDir, 'session-meta'),
      AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: '/bin/false',
      claimPressTest: (key, lanes, o) => { seen.push({ key, lanes, pressed: o && o.pressed, press: WO.isPress(o && o.pressed) }); return { code: 'tried', n: 3 }; },
    }));
    const post = routes['POST /api/accounts/:id/reset-claim'];
    if (typeof post !== 'function') return { ok: false, detail: 'no POST /api/accounts/:id/reset-claim' };
    // each call runs in its OWN async context, as a real request does (the HTTP parser's): pressOf enters the press into the
    // chain it is minted in, so a call made inline would leave it in THIS function's chain and the «dies» clause could not read
    const call = (fn, req) => new Promise((res) => setImmediate(() => { const out = { code: 200 }; try { fn({ headers: {}, params: {}, body: {}, ...req }, { status(cd) { out.code = cd; return this; }, json(b) { out.body = b; res(out); return this; } }); } catch (e) { res({ code: 0, err: e.message }); } }));
    const page = await call(post, { headers: { 'sec-fetch-site': 'same-origin' }, params: { id }, body: { lanes: [K(T).five] } });
    const n1 = seen.length;
    const bare = await call(post, { headers: {}, params: { id }, body: { lanes: [K(T).five] } });
    const ok = page.body && page.body.ok && page.body.test && page.body.test.code === 'tried' && n1 === 1 && seen[0].press === true && seen[0].key === id && Array.isArray(seen[0].lanes)
      && bare.body && bare.body.ok && bare.body.test && bare.body.test.code === 'not-pressed' && seen.length === 1 && !!seen[0].pressed && !WO.isPress(seen[0].pressed);   // the press dies with its request's chain
    return { ok, detail: `a page's press: the test asked ${n1}× (a press inside the call: ${seen[0] && seen[0].press}), answer ${JSON.stringify(page.body && page.body.test)} · no page verdict: asked ${seen.length - n1}×, answer ${JSON.stringify(bare.body && bare.body.test)}` };
  },
  // THE OWNER's RULING OF 2026-12-03, THE CURE ROUND (主开发 r8829 (1) (7) (9)): THE TWO NEW DOORS AND THE ROW's TWO ACTS, through the REAL
  // setupUsage. A job's or an automation's sign-in is refused BY NAME at the try door and at the undo door (nothing asked, the mark
  // untouched); one press of Undo leaves NOTHING of the mark (its parts, its notes, the row's record) and a second says nothing is left —
  // never «try again»; one press of Dismiss on a refusal that ended every part takes its notes and the row's record, a second says nothing is
  // left; the mark's press asks no usage read after it, whatever its answer. Each door's RED: a copy of the routes without that door's refusal
  async 'mark-doors'(T) {
    const scene = async (T2) => {
      const r = reqOf(T2);
      const { AccountManager } = r('./src/accounts.js');
      const usageMod = r('./src/usage-routes.js');
      const root = fs.mkdtempSync(path.join(ROOT, 'hubd-')), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
      fs.mkdirSync(cacheDir, { recursive: true });
      const am = new AccountManager({ dataDir });
      const id = am.createSubscription({ name: 'acct-doors' }).id;
      fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 });
      fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify(reading()));
      const routes = {}, asked = [], undone = [];
      const app = { get: (pth, ...f) => { routes['GET ' + pth] = f[f.length - 1]; }, post: (pth, ...f) => { routes['POST ' + pth] = f[f.length - 1]; }, put() { }, delete() { }, use() { }, locals: {} };
      await quiet(() => usageMod.setupUsage({
        app, accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
        USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir, CODEX_SESSIONS_DIR: path.join(root, 'codex'), META_DIR: path.join(dataDir, 'session-meta'),
        AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: '/bin/false',
        claimPressTest: (key, lanes) => { asked.push(lanes); return { code: 'waiting' }; }, markTryWithdrawn: (key) => { undone.push(key); },
      }));
      const call = (fn, req) => new Promise((res) => setImmediate(() => { const out = { code: 200, body: null }; if (typeof fn !== 'function') return res({ code: 404, body: null }); try { fn({ headers: {}, params: {}, body: {}, ...req }, { status(cd) { out.code = cd; return this; }, json(b) { out.body = b; res(out); return this; } }); } catch (e) { res({ code: 0, body: null, err: e.message }); } }));
      const PAGE = { 'sec-fetch-site': 'same-origin' }, JOB = { ...PAGE, authorization: 'Bearer ' + ['jbt', 'x'.repeat(24)].join('_') }, KEY = { authorization: 'Bearer ' + ['vsak', 'y'.repeat(24)].join('_') };
      const R = (p) => routes['POST /api/accounts/:id/reset-claim' + p];
      const st = r('./src/usage-reset-claim.js').at(dataDir);
      const rec = () => (typeof st.tryRowOf === 'function' ? st.tryRowOf(id) : 'no-record-verb');
      const o = {};
      st.claim(id, [K(T2).five], reading());
      o.tryJob = await call(R('/try'), { headers: JOB, params: { id } }); o.tryKey = await call(R('/try'), { headers: KEY, params: { id } });
      o.undoJob = await call(R('/undo'), { headers: JOB, params: { id } }); o.undoKey = await call(R('/undo'), { headers: KEY, params: { id } });
      o.askedByBearer = asked.length; o.markAfterBearers = !!st.get(id);
      if (typeof st.noteTryRow === 'function') st.noteTryRow(id, { kind: 'failed', words: 'refused', title: 'c' });
      o.undo1 = await call(R('/undo'), { headers: PAGE, params: { id } });
      o.afterUndo = { mark: !!st.get(id), notes: st.outcomesOf(id).length, rec: rec() };
      o.undo2 = await call(R('/undo'), { headers: PAGE, params: { id } });
      st.claim(id, [K(T2).five], reading());
      st.noteLanesRead(id, [{ lane: K(T2).five, at: Date.now() + 1000, refused: true, usedPct: 100 }]);   // the refusal ends the one part
      if (typeof st.noteTryRow === 'function') st.noteTryRow(id, { kind: 'failed', words: 'refused', title: 'c' });
      o.beforeDismiss = { mark: !!st.get(id), notes: st.outcomesOf(id).length };
      o.dismiss1 = await call(R('/dismiss'), { headers: PAGE, params: { id }, body: {} });
      o.afterDismiss = { notes: st.outcomesOf(id).length, rec: rec() };
      o.dismiss2 = await call(R('/dismiss'), { headers: PAGE, params: { id }, body: {} });
      o.press = await call(R(''), { headers: PAGE, params: { id }, body: { lanes: [K(T2).five] } });
      return o;
    };
    const b = (x) => (x && x.body) || {};
    const forbidden = (x) => !!x && x.code === 403 && b(x).code === 'agent_forbidden';
    const judge = (o) => forbidden(o.tryJob) && forbidden(o.tryKey) && forbidden(o.undoJob) && forbidden(o.undoKey) && o.askedByBearer === 0 && o.markAfterBearers === true
      && o.undo1.code === 200 && b(o.undo1).ok === true && !b(o.undo1).nothing && o.afterUndo.mark === false && o.afterUndo.notes === 0 && o.afterUndo.rec === null && b(o.undo2).ok === true && b(o.undo2).nothing === true
      && o.beforeDismiss.mark === false && o.beforeDismiss.notes >= 1 && b(o.dismiss1).ok === true && !b(o.dismiss1).nothing && o.afterDismiss.notes === 0 && o.afterDismiss.rec === null && b(o.dismiss2).ok === true && b(o.dismiss2).nothing === true
      && b(o.press).ok === true && !!b(o.press).test && b(o.press).refresh === false;
    const said = (o) => `the try door: a job ${o.tryJob.code} ${b(o.tryJob).code}, an automation key ${o.tryKey.code} ${b(o.tryKey).code} · the undo door: a job ${o.undoJob.code} ${b(o.undoJob).code}, a key ${o.undoKey.code} ${b(o.undoKey).code} · asked by a Bearer ${o.askedByBearer}, the mark after them ${o.markAfterBearers} · Undo ${JSON.stringify(b(o.undo1))} ⇒ ${JSON.stringify(o.afterUndo)}, again ${JSON.stringify(b(o.undo2))} · Dismiss over ${JSON.stringify(o.beforeDismiss)} ${JSON.stringify(b(o.dismiss1))} ⇒ ${JSON.stringify(o.afterDismiss)}, again ${JSON.stringify(b(o.dismiss2))} · the press's answer asks a read: ${b(o.press).refresh}`;
    const a = await scene(T);
    const okA = judge(a);
    if (path.resolve(T) !== REPO) return { ok: okA, detail: said(a) };
    const REDS = [
      ['try-door', "app.post('/api/accounts/:id/reset-claim/try', (req, res) => {\n  if (pressBearer(req.headers)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });", "app.post('/api/accounts/:id/reset-claim/try', (req, res) => {   // the plant: no Bearer refusal at the try door", (o) => !forbidden(o.tryJob) || !forbidden(o.tryKey)],
      ['undo-door', "app.post('/api/accounts/:id/reset-claim/undo', (req, res) => {\n  if (pressBearer(req.headers)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });", "app.post('/api/accounts/:id/reset-claim/undo', (req, res) => {   // the plant: no Bearer refusal at the undo door", (o) => !forbidden(o.undoJob) || !forbidden(o.undoKey)],
      ['read-after-press', '    if (body.test) body.refresh = false;', '    // the plant: the release — a read after the press', (o) => b(o.press).refresh === true],
    ];
    const reds = [];
    for (const [tag, from, to, isRed] of REDS) {
      const cp = fileCopyOf(T, 'src/usage-routes.js', [[from, to]], 'doors-' + tag);
      const o = cp.planted ? await scene(cp.M) : null;
      if (!o) { skip(`mark-doors RED CONTROL (${tag}): its plant was not in force — not judged`); continue; }
      reds.push({ tag, red: isRed(o) });
    }
    const redOk = reds.length === REDS.length && reds.every((x) => x.red);
    return { ok: okA && redOk, detail: `${said(a)} || RED CONTROLS: ${reds.map((x) => `${x.tag} ${x.red ? 'red' : 'NOT red'}`).join(', ')}` };
  },
  // ── ROUND 4 ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // MUST — THE STAMP TRAVELS WITH THE REFUSAL: a rejection mirrored onto the identity TWIN (the capture's sibling loop) is a
  // mark there too — the twin's next real reading is no reset, a claim on the twin is contradicted; both directions
  async 'twin-refusal'(T) {
    const rows = [];
    for (const [primary, twin] of [['sub-a', '__global__'], ['__global__', 'sub-a']]) {
      const x = writeWorld(T, { prev: reading({ at: NOW - H, capAt: NOW - H }) });
      muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: '__global__', obj: reading({ at: NOW - H, capAt: NOW - H }), measuredAt: NOW - H, source: 'on-demand', backend: 'claude' }));
      const ct = x.store.claim(twin, [K(T).five], x.W.readCacheObject(x.dir, twin));
      x.at(Date.now() + 1000);
      muted(() => x.r('./src/rate-limit-capture.js').captureRateLimitEvent({ cacheDir: x.dir, key: primary, identityIds: [primary, twin], ev: { kind: 'fiveHour', status: 'rejected', utilization: null, resetsAt: S + 3600, overage: {} }, now: Date.now() - 60e3 }));
      const contra = x.store.outcomesOf(twin).map((o) => o.state).join(',');
      // the twin's next REAL reading at 61 % (a ⟳ of the twin)
      const at = Date.now() + 2000, rd = x.W.readCacheObject(x.dir, twin);
      muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: twin, obj: { ...rd, limits: undefined, fetchedAt: at, fiveHour: { utilization: 0.61, resetsAt: S + 3600 } }, measuredAt: at, source: 'on-demand', backend: 'claude', ...(typeof x.W.lanesReadAt === 'function' ? { stated: [K(T).five] } : {}) }));
      const heard = x.heard.filter((e) => e.key === twin).flatMap((e) => e.resets.map((r) => `${r.lane}:${r.before}->${r.after}`));
      x.off();
      rows.push({ ok: ct.ok && contra === 'contradicted' && !heard.length, text: `a rejection on ${primary} mirrored onto ${twin}: the twin's claim ${contra || 'stands'}; its next real reading heard as ${heard.join(',') || 'nothing'}` });
    }
    return { ok: rows.every((r) => r.ok), detail: rows.map((r) => (r.ok ? '' : '✗ ') + r.text).join(' | ') };
  },
  // small 1 — A FILE WRITTEN BEFORE THE STAMP: a rejected event's 100 % (status limited, source rate-limit-event, no
  // refusedAt) is a mark by what the record itself says; the first lower reading after the update is no reset
  async 'old-mark'(T) {
    const at0 = NOW - 120e3;
    const old = { fetchedAt: at0, source: 'rate-limit-event', fiveHour: { utilization: 1, status: 'limited', resetsAt: S + 3600 }, sevenDay: { utilization: 0.6, resetsAt: S + 3 * 86400 },
      limits: [{ limitId: 'plan', scope: 'plan', source: 'rate-limit-event', fetchedAt: at0, windows: [{ kind: '5h', usedPct: 100, status: 'limited', resetsAt: S + 3600, measuredAt: at0 }, { kind: '7d', usedPct: 60, resetsAt: S + 3 * 86400, measuredAt: at0 - 3600e3 }] }] };
    const q = reqOf(T)('./src/quota-model.js');
    const lane = (q.lanesOfReading(old) || []).find((l) => l.lane === K(T).five || l.lane === '5h') || {};
    const next = { ...old, limits: undefined, fetchedAt: NOW, source: 'on-demand', fiveHour: { utilization: 0.61, resetsAt: S + 3600 } };
    const seen = q.resetsSeen(old, next, NOW).map((r) => `${r.lane}:${r.before}->${r.after}`);
    return { ok: !!lane.mark && !seen.length, detail: `a stored rejected-event 100 % with no stamp: a mark ${!!lane.mark}; the first lower reading heard as ${seen.join(',') || 'nothing'}` };
  },
  // ── ROUND 5: A REFUSAL AND A READING ARE TOLD APART BY WHAT THE RECORD SAYS OF ITSELF ─────────────────────────────────
  // S4b: an HONEST 100 % from each reading producer (its real parser / write call), then 3 % at the same reset instant
  // through the same producer: the reset is said ONCE and the conversation's wall on that lane lifted — five producers ×
  // {the 5-hour window, the model cap}. (The OAuth answer, get_usage and the statusline write status «limited» at 100 %.)
  async 'honest-full'(T) {
    const w = engineWorld(T, { fableA: 0.3 });
    if (typeof w.eng.noteSessionWall !== 'function') return { ok: false, detail: 'no lane-aware session walls' };
    const r = w.r, W = r('./src/usage-cache-write.js'), QM = r('./src/quota-model.js'), A = w.id.A, dir = w.cacheDir;
    let CQ = null, AD = null; try { CQ = r('./src/harnesses/claude-quota.js'); } catch { } try { AD = r('./src/adapters/claude-code.js').ClaudeCodeAdapter; } catch { }
    const heard = [];
    if (typeof W.onVendorReset === 'function') W.onVendorReset((e) => { if (e && e.key === A) for (const x of e.resets || []) heard.push(`${x.lane}:${Math.round(x.before)}->${Math.round(x.after)}`); });
    const R5 = S + 2 * 3600, R7 = S + 3 * 86400, RF = RC, iso = (x) => new Date(x * 1000).toISOString();
    const base = () => ({ fetchedAt: NOW - H, scopedFetchedAt: NOW - H, source: 'on-demand', fiveHour: { utilization: 0.2, resetsAt: R5 }, sevenDay: { utilization: 0.08, resetsAt: R7 }, scopedWeekly: [{ name: 'Fable', utilization: 0.3, resetsAt: RF }] });
    const P = {
      panel: (p5, pf) => { const at = Date.now(), prev = W.readCacheObject(dir, A) || {}; const cliPanel = QM.markScopedEnumeration({ fiveHour: { utilization: p5 / 100, resetsAt: R5 }, sevenDay: { utilization: 0.08, resetsAt: R7 }, scopedWeekly: [{ name: 'Fable', utilization: pf / 100, resetsAt: RF }], fetchedAt: at }, true, 1);
        const merged = { ...prev, ...cliPanel, fetchedAt: at, scopedFetchedAt: at, source: 'on-demand' }; delete merged.limits;
        return W.writeCacheObject({ cacheDir: dir, key: A, obj: merged, source: 'on-demand', backend: 'claude', stated: cliPanel, authoritativeScopes: QM.authoritativeScopesOf(cliPanel) }); },
      oauth: (p5, pf) => { const at = Date.now(); const u = CQ.parseOAuthUsage({ five_hour: { utilization: p5, resets_at: iso(R5) }, seven_day: { utilization: 8, resets_at: iso(R7) }, seven_day_fable: { utilization: pf, resets_at: iso(RF) } }); u.source = 'on-demand'; u.scopedFetchedAt = at; u.fetchedAt = u.fetchedAt || at;
        return W.writeCacheObject({ cacheDir: dir, key: A, obj: u, source: 'on-demand', backend: 'claude', authoritativeScopes: QM.authoritativeScopesOf(u), absentWindows: QM.absentWindowsOf(u), stated: u }); },
      getusage: (p5, pf) => { const parsed = AD.parseGetUsageResponse({ rate_limits: { five_hour: { used_percentage: p5, resets_at: R5 }, seven_day: { used_percentage: 8, resets_at: R7 }, model_scoped: [{ display_name: 'Fable', utilization: pf, resets_at: RF }] } }); parsed.fetchedAt = Date.now(); parsed.source = parsed.source || 'control';
        return w.eng.writeUsageCacheForKey(A, parsed, { producer: 'ev:drill' }); },
      // the shipped statusline (data/bin/vibespace-usage), spawned: it writes the file itself; its reader compares the two
      statusline: (p5, pf) => { const f = path.join(dir, A + '.json'), before = JSON.parse(fs.readFileSync(f, 'utf8')); const old = new Date(Date.now() - 60e3); try { fs.utimesSync(f, old, old); } catch { }
        const rl = { five_hour: { used_percentage: p5, resets_at: R5 }, seven_day: { used_percentage: 8, resets_at: R7 }, model_scoped: [{ display_name: 'Fable', utilization: pf, resets_at: RF }] };   // the hook's model cap: a percent
        spawnSync(process.execPath, [path.join(T, 'data/bin/vibespace-usage')], { input: JSON.stringify(answered(dir, { session_id: 's1', rate_limits: rl })), env: { PATH: path.dirname(process.execPath) + ':/usr/bin:/bin', VIBESPACE_USAGE_CACHE: dir, VIBESPACE_ACCOUNT_KEY: A, HOME: ROOT }, timeout: 10000 });
        return W.noteDirectWrite(A, before, JSON.parse(fs.readFileSync(f, 'utf8')), { cacheDir: dir }); },
      // a paired machine's statusline through the mirror (usage-routes deviceLegG: the device's file merged, the write's args
      // as the route passes them — no `stated`; its measuredAt the device's fetchedAt, one write for windows heard together: B-168d), here under the member's own key
      mirror: (p5, pf) => { const at = Date.now(), prev = W.readCacheObject(dir, A) || {}; const j = { fetchedAt: at, source: 'statusline', fiveHour: { utilization: p5 / 100, status: p5 >= 100 ? 'limited' : 'allowed', resetsAt: R5, asOf: at }, sevenDay: { utilization: 0.08, status: 'allowed', resetsAt: R7, asOf: at }, scopedWeekly: [{ name: 'Fable', utilization: pf / 100, status: pf >= 100 ? 'limited' : 'allowed', resetsAt: RF, asOf: at }] };
        const merged = { ...prev, ...j, source: 'remote-statusline' }; delete merged.limits;
        return W.writeCacheObject({ cacheDir: dir, key: A, obj: merged, measuredAt: j.fetchedAt, source: 'remote-statusline', familyOf: r('./src/server/usage-pool-engine.js').familyOfScopedBucket || undefined, backend: 'claude' }); },
    };
    const rows = [];
    for (const prod of Object.keys(P)) for (const lane of [K(T).five, K(T).fable]) {
      fs.writeFileSync(path.join(dir, A + '.json'), JSON.stringify(base()));
      const sid = `s4b-${prod}-${lane}`, n0 = heard.length;
      w.eng.noteSessionWall(sid, A, Date.now(), lane);
      const [full, low] = lane === K(T).five ? [[100, 30], [3, 30]] : [[20, 100], [20, 3]];
      let thrown = null;
      await quiet(async () => { try { await P[prod](...full); await new Promise((res) => setTimeout(res, 3)); await P[prod](...low); } catch (e) { thrown = e.message; } });
      const said = heard.slice(n0).filter((h) => h.startsWith(lane + ':'));
      const lifted = !w.eng._sessionWalls.get(sid)?.has(A);
      rows.push({ ok: !thrown && said.length === 1 && /:100->3$/.test(said[0]) && lifted, text: `${prod} ${lane === K(T).five ? '5h' : 'cap'}: ${thrown ? 'threw ' + thrown : `said [${said.join(',')}], wall ${lifted ? 'lifted' : 'kept'}`}` });
    }
    return { ok: rows.every((x) => x.ok), detail: `an honest 100 %, then 3 % at the same reset instant — ${rows.filter((x) => x.ok).length}/10: ` + rows.map((x) => (x.ok ? '' : '✗ ') + x.text).join(' | ') };
  },
  // THE UPDATE reads the SAFE way (law 4): a file written by 2.369.396 or earlier carries no word of its own — its 100 % is a
  // mark, whatever wrote it: a refusal's source, a mirrored 100 % with a reading's source, an honest 100 % (status «limited»
  // as master's parsers write it). Then a real 3 % (the OAuth answer's write): NOTHING is announced, the wall stays.
  async 'update-marks'(T) {
    const W = reqOf(T)('./src/usage-cache-write.js'), QM = reqOf(T)('./src/quota-model.js');
    const dir = fs.mkdtempSync(path.join(ROOT, 'upd-')), R5 = S + 2 * 3600, at0 = NOW - 600e3;
    const heard = []; if (typeof W.onVendorReset === 'function') W.onVendorReset((e) => { if (e && /^upd-/.test(e.key)) for (const x of e.resets || []) heard.push(`${e.key}:${x.lane}`); });
    const shapes = { 'upd-refusal': 'rate-limit-event', 'upd-mirror': 'remote-statusline', 'upd-honest': 'on-demand' };
    const rows = [];
    for (const [key, src] of Object.entries(shapes)) {
      const old = { fetchedAt: at0, source: src, fiveHour: { utilization: 1, status: key === 'upd-refusal' ? 'rejected' : 'limited', resetsAt: R5 }, sevenDay: { utilization: 0.08, resetsAt: S + 3 * 86400 },
        limits: [{ limitId: 'plan', scope: 'plan', source: src, fetchedAt: at0, windows: [{ kind: '5h', usedPct: 100, status: key === 'upd-refusal' ? 'rejected' : 'limited', resetsAt: R5, measuredAt: at0 }, { kind: '7d', usedPct: 8, resetsAt: S + 3 * 86400, measuredAt: at0 }] }] };
      fs.writeFileSync(path.join(dir, key + '.json'), JSON.stringify(old));
      const mark = !!((QM.lanesOfReading(old) || []).find((x) => x.lane === K(T).five) || {}).mark;
      const n0 = heard.length;
      await quiet(() => { const u = { fetchedAt: NOW, source: 'on-demand', fiveHour: { utilization: 0.03, resetsAt: R5 }, sevenDay: { utilization: 0.08, resetsAt: S + 3 * 86400 } }; return W.writeCacheObject({ cacheDir: dir, key, obj: u, source: 'on-demand', backend: 'claude', stated: u }); });
      rows.push({ ok: mark && heard.length === n0, text: `${key.slice(4)} (${src}): a mark ${mark}, announced ${heard.length - n0}` });
    }
    return { ok: rows.every((x) => x.ok), detail: 'files with no word of their own (shaped as master\'s writers leave them: no stamp, its status «limited» / «rejected»): ' + rows.map((x) => x.text).join(' · ') };
  },
  // LAW 3: the writers that leaned on the status rule keep their mark by the stamp — the capture's GUESSED 5h refusal, the
  // banner's guessed bump, the repair's replace write (the stamp travels through it) — and THE STAMP IS THE LAW: a refusal's
  // window carries `refusedAt`; a write of this tree at 100 % carries `statedAt` (a red control makes markRefused a no-op)
  async 'guess-and-replace'(T) {
    const r = reqOf(T), W = r('./src/usage-cache-write.js'), QM = r('./src/quota-model.js');
    const dir = fs.mkdtempSync(path.join(ROOT, 'gr-')), R5 = S + 2 * 3600;
    const seed = (key) => fs.writeFileSync(path.join(dir, key + '.json'), JSON.stringify({ fetchedAt: NOW - H, source: 'on-demand', fiveHour: { utilization: 0.4, resetsAt: R5 }, sevenDay: { utilization: 0.08, resetsAt: S + 3 * 86400 } }));
    const win5 = (key) => { const o = W.readCacheObject(dir, key) || {}; for (const l of o.limits || []) for (const x of l.windows || []) if (l.limitId === 'plan' && x.kind === '5h') return x; return null; };
    const heard = []; if (typeof W.onVendorReset === 'function') W.onVendorReset((e) => { if (e && /^gr-/.test(e.key)) heard.push(e.key); });
    const out = [];
    // the capture's guessed 5h refusal (a rejection that names no window)
    seed('gr-guess');
    await quiet(() => r('./src/rate-limit-capture.js').captureRateLimitEvent({ cacheDir: dir, key: 'gr-guess', identityIds: ['gr-guess'], ev: { kind: 'fiveHour', status: 'rejected', utilization: null, resetsAt: R5, overage: {}, guessed: true }, now: NOW }));
    const g = win5('gr-guess');
    out.push({ ok: !!g && g.refusedAt != null, text: `the capture's guessed 5h: ${g ? `${laneUsedOf(g)} % refusedAt ${g.refusedAt != null}` : 'no window'}` });
    // the repair's replace write (reading-repair _writeCacheAtomic: limits deleted, replace) after a stamped refusal
    seed('gr-repl');
    await quiet(() => r('./src/rate-limit-capture.js').captureRateLimitEvent({ cacheDir: dir, key: 'gr-repl', identityIds: ['gr-repl'], ev: { kind: 'fiveHour', status: 'rejected', utilization: null, resetsAt: R5, overage: {} }, now: NOW }));
    const before = win5('gr-repl');
    await quiet(() => { const o = { ...W.readCacheObject(dir, 'gr-repl') }; delete o.limits; return W.writeCacheObject({ cacheDir: dir, key: 'gr-repl', obj: o, replace: true, source: o.source || null }); });
    const after = win5('gr-repl');
    out.push({ ok: !!before && before.refusedAt != null && !!after && after.refusedAt != null && after.statedAt != null, text: `the repair's replace: refusedAt ${before && before.refusedAt != null} → ${after && after.refusedAt != null}, statedAt kept ${after && after.statedAt != null}` });
    // then a real lower reading of each: nothing announced
    const n0 = heard.length;
    for (const key of ['gr-guess', 'gr-repl']) await quiet(() => { const u = { fetchedAt: NOW + 5, source: 'on-demand', fiveHour: { utilization: 0.03, resetsAt: R5 }, sevenDay: { utilization: 0.08, resetsAt: S + 3 * 86400 } }; return W.writeCacheObject({ cacheDir: dir, key, obj: u, source: 'on-demand', backend: 'claude', stated: u }); });
    out.push({ ok: heard.length === n0, text: `a real 3 % after each: announced ${heard.length - n0}` });
    // the banner's guessed 5h bump (the engine's markLimitBanner on a banner that names no window)
    const ew = engineWorld(T, { fableA: 0.3 });
    const s1 = ew.mkSession('gb-1', 'A'); s1._isStreaming = true; s1._turnState = 'running';
    await quiet(() => ew.eng.markLimitBanner(s1, "You've reached your usage limit"));
    let gb = null; try { const o = JSON.parse(fs.readFileSync(path.join(ew.cacheDir, ew.id.A + '.json'), 'utf8')); for (const l of o.limits || []) for (const x of l.windows || []) if (l.limitId === 'plan' && x.kind === '5h') gb = x; } catch { }
    out.push({ ok: !!gb && laneUsedOf(gb) >= 100 && gb.refusedAt != null, text: `the banner's guessed bump: ${gb ? `${laneUsedOf(gb)} % refusedAt ${gb.refusedAt != null}` : 'no 5h window'}` });
    return { ok: out.every((x) => x.ok), detail: out.map((x) => (x.ok ? '' : '✗ ') + x.text).join(' · ') };
  },
  // 主开发's green mutant on 4ea7d008f («a refusal's mark is never overtaken»): a lane REFUSED, then honestly READ at 100 %
  // later (a newer statement), then read at 3 % at the same reset — said once; and its mirror: read at 100 %, then
  // refused, then 61 % — nothing said (the later of the two stamps decides)
  async 'refusal-then-reading'(T) {
    const r = reqOf(T), W = r('./src/usage-cache-write.js');
    const dir = fs.mkdtempSync(path.join(ROOT, 'rtr-')), R5 = S + 2 * 3600, R7 = S + 3 * 86400;
    const heard = []; if (typeof W.onVendorReset === 'function') W.onVendorReset((e) => { if (e && /^rtr-/.test(e.key)) for (const x of e.resets || []) heard.push(`${e.key}:${x.lane}:${Math.round(x.before)}->${Math.round(x.after)}`); });
    const seed = (key) => fs.writeFileSync(path.join(dir, key + '.json'), JSON.stringify({ fetchedAt: NOW - H, source: 'on-demand', fiveHour: { utilization: 0.4, resetsAt: R5 }, sevenDay: { utilization: 0.08, resetsAt: R7 } }));
    const read = (key, five, at) => quiet(() => { const u = { fetchedAt: at, source: 'on-demand', fiveHour: { utilization: five, status: five >= 1 ? 'limited' : 'allowed', resetsAt: R5 }, sevenDay: { utilization: 0.08, resetsAt: R7 } }; return W.writeCacheObject({ cacheDir: dir, key, obj: u, measuredAt: at, source: 'on-demand', backend: 'claude', stated: u }); });
    const refuse = (key, at) => quiet(() => r('./src/rate-limit-capture.js').captureRateLimitEvent({ cacheDir: dir, key, identityIds: [key], ev: { kind: 'fiveHour', status: 'rejected', utilization: null, resetsAt: R5, overage: {} }, now: at }));
    seed('rtr-a'); await refuse('rtr-a', NOW); await read('rtr-a', 1, NOW + 1000); await read('rtr-a', 0.03, NOW + 2000);
    const a = heard.filter((h) => h.startsWith('rtr-a:'));
    seed('rtr-b'); await read('rtr-b', 1, NOW); await refuse('rtr-b', NOW + 1000); await read('rtr-b', 0.61, NOW + 2000);
    const b = heard.filter((h) => h.startsWith('rtr-b:'));
    return { ok: a.length === 1 && /plan:5h:100->3$/.test(a[0]) && b.length === 0, detail: `refused, then read at 100 %, then 3 %: said [${a.join(',')}] · read at 100 %, then refused, then 61 %: said [${b.join(',')}]` };
  },
  // THE MERGED SWITCH PASS (lane account-reset-door × usage-relearn-stepped round 4): it reads through the ONE door, and its
  // basis — raw or estimated — is decided ONCE for everything one decision compares. «cold»: a cold boot (A still learning,
  // both members listed) ⇒ the pass reads every member raw. «outside»: A has left the membership but still bills a
  // conversation, and is still learning ⇒ the basis is asked WITH A, and nobody is estimated beside it. Counted inside the
  // switch decision only (the sealed orders' snapshot is the membership's own decision).
  async 'switch-basis'(T) {
    const rows = [];
    for (const kase of ['cold', 'outside', 'default-outside']) {
      const w = engineWorld(T, { def: 'B', fableA: 0.3, fableB: 0.3 });
      const est = w.est;
      if (!est || typeof est.basisRaw !== 'function') return { ok: false, detail: 'no basis door (usageEstimator.basisRaw)' };
      if (kase !== 'default-outside') w.mkSession('s1', 'A');
      if (kase === 'outside') w.am.updatePool(w.P, { members: [w.id.B] });
      if (kase === 'default-outside') { w.am.updatePool(w.P, { members: [w.id.A] }); try { w.am.setPoolTarget(w.P, w.id.B, { why: 'drill' }); } catch { } } // the default's link on a member the pool no longer lists
      const learning = kase === 'default-outside' ? w.id.B : w.id.A, asked = [], estimated = [];
      const origEst = est.estimateFor.bind(est);
      est.basisRaw = (ids) => { asked.push([...(ids || [])]); return (ids || []).includes(learning); };
      est.estimateFor = (id, raw, nowMs) => { const st = new Error().stack || ''; if (st.includes('maybePoolAutoSwitchForPool') && !st.includes('pushSealedOrders')) estimated.push(id); return origEst(id, raw, nowMs); };
      await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
      const withA = asked.some((ids) => ids.includes(learning));
      rows.push({ ok: withA && estimated.length === 0, text: `${kase === 'cold' ? 'a cold boot, A still learning (both members)' : kase === 'outside' ? 'A outside the membership, still learning, billing s1' : 'the default\'s link on B, a member the pool no longer lists, B still learning (no conversation)'}: the basis asked ${withA ? 'WITH' : 'without'} ${w.tagOf(learning)}; estimated in the decision: ${estimated.length ? '[' + [...new Set(estimated.map(w.tagOf))].join(',') + '] beside raw — MIXED' : 'nobody (all raw)'}` });
    }
    return { ok: rows.every((x) => x.ok), detail: rows.map((x) => (x.ok ? '' : '✗ ') + x.text).join(' · ') };
  },
  // K1 (after .397; r2 13:12Z) — THE BASIS IS A FACT OF ONE POOL: a decision compares the members of ONE pool and every reading
  // in it stands on that pool's basis — what IT compares. C mid first learn, s1 linked to A in the raw-usable / estimated-dead
  // band: the pool's reader reads all raw; the chooser, the switch, the verdict and the pre-fire gate name the SAME member and
  // the continue is not held; a member scope asked for the pooled session answers like the pool scope; a pool that shares B
  // but compares no learner reads B estimated; a reader with no pool reads as the release. Nobody learning ⇒ the release's.
  async 'one-basis'(T) {
    const MODEL = 'claude-sonnet-4-5', rows = [];
    let QV = null; try { QV = reqOf(T)('./src/account-pool-auto.js').quotaVerdict; } catch { }
    for (const learning of ['C', null]) {
      const w = basisWorld(T, { learning, pool2: !!learning });
      const pool = w.viewOf(w.eng.poolReadCache(w.P)), none = w.viewOf(w.eng.poolReadCache(null));
      const s1 = w.mkSession('s1', 'A');
      const ch = w.tagOf((await quiet(() => w.eng.poolChooserForModel(w.P, { model: MODEL }))).r);
      await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
      const link = w.linkOf('s1');
      const v = (await quiet(() => w.eng.quotaVerdictFor(w.P, { model: MODEL, session: s1 }))).r || {};
      const nowSec = Math.floor(Date.now() / 1000), poolRc = w.eng.poolReadCache(w.P);
      const scopes = ['A', 'B', 'C'].map((t) => { const m = w.eng.quotaVerdictFor(w.id[t], { model: MODEL, session: s1 }) || {}; const p = QV ? QV(poolRc(w.id[t]), nowSec) || {} : {}; return { t, same: m.usable === p.usable, m: m.usable, p: p.usable }; });
      const fire = await quiet(() => w.eng.beforeAutoResumeFire('s1', s1));
      const fired = fire.r === true, held = w.arms.filter((x) => x.why).length;
      const linkAfter = w.linkOf('s1');
      const p2 = w.P2 ? w.viewOf(w.eng.poolReadCache(w.P2), ['B']) : null;
      const want = learning ? { pool: 'A:88r B:50r C:30r', member: 'A' } : { pool: 'A:96e B:58e C:38e', member: 'C' };
      const sameMember = ch === want.member && link === want.member && w.tagOf(v.viaId) === want.member && linkAfter === want.member;
      rows.push({ ok: pool === want.pool && none === (learning ? 'A:96e B:58e C:30r' : 'A:96e B:58e C:38e') && sameMember && scopes.every((x) => x.same) && fired && held === 0 && (!p2 || p2 === 'B:58e'),
        text: `${learning ? 'C on its first learn' : 'nobody learning'}: the pool reads ${pool}, a reader with no pool ${none}; chooser ${ch}, s1 ${link} after the pass, the verdict ${v.usable ? 'via ' + w.tagOf(v.viaId) : 'unusable'}; the pooled session's member scope = the pool scope ${scopes.map((x) => x.t + (x.same ? '=' : `≠(${x.m}/${x.p})`)).join(' ')}; the gate ${fired ? 'fired' : 'HELD'} (${held} re-arm${held === 1 ? '' : 's'}), s1 on ${linkAfter}${p2 ? `; a pool sharing B (no learner in it) reads ${p2}` : ''}` });
    }
    return { ok: rows.every((x) => x.ok), detail: rows.map((x) => (x.ok ? '' : '✗ ') + x.text).join(' · ') };
  },
  // K1, THE ONE INSTANT (主开发 12:24Z — «a learn that lands between the gate's verdict and the re-decision it forces»):
  // (a) the learn lands during the gate's probe — after the gate's own pass kept s1 on A raw, before its verdict: the verdict
  // reads the newer basis, the re-decision it forces moves s1 to C on that same basis, the continue goes to C (never held on
  // A); (b) a landing no gate asks about: the next read decides the basis again, the pool decides again in the next turn and
  // moves s1 (said once); (c) one synchronous run reads one basis even across the memo's second; the estimator's basisGen
  // moves when rates land and when a fold throws
  async 'basis-flip'(T) {
    const MODEL = 'claude-sonnet-4-5', rows = [];
    { let w = null, s1 = null, keptBefore = null;
      w = basisWorld(T, { learning: 'C', onProbe: () => { keptBefore = w.linkOf('s1'); w.learnLands(); } });
      s1 = w.mkSession('s1', 'A');
      const fire = await quiet(async () => { const f = await w.eng.beforeAutoResumeFire('s1', s1); await decided(w); return f; }); // its flip's own re-decision runs here too
      const held = w.arms.filter((x) => x.why).length, after = w.linkOf('s1');
      rows.push({ ok: keptBefore === 'A' && fire.r === true && after === 'C' && held === 0, text: `a learn landing during the gate's probe: the gate's pass kept s1 on ${keptBefore}; the continue ${fire.r === true ? 'fired' : 'HELD'} on ${after} (${held} re-arm${held === 1 ? '' : 's'})` }); }
    { const w = basisWorld(T, { learning: 'C' }); w.mkSession('s1', 'A');
      await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
      const kept = w.linkOf('s1');
      const q = await quiet(async () => { w.learnLands(); w.eng.poolReadCache(w.P)(w.id.B); await decided(w); });
      const said = q.lines.filter((l) => /the pool decides again on that basis/.test(l)).length;
      rows.push({ ok: kept === 'A' && w.linkOf('s1') === 'C' && said === 1, text: `a landing no gate asks about: s1 kept on ${kept} raw, then on ${w.linkOf('s1')} the turn after the next read (said ${said}×)` }); }
    { const w = basisWorld(T, { learning: 'C' });
      const a1 = w.viewOf(w.eng.poolReadCache(w.P)), real = Date.now;
      let a2 = null, a3 = null;
      try { w.st.learning = null; Date.now = () => real() + 2000; a2 = w.viewOf(w.eng.poolReadCache(w.P)); await null; a3 = w.viewOf(w.eng.poolReadCache(w.P)); } finally { Date.now = real; }
      const g0 = w.est.basisGen || 0; let g1 = g0, g2 = g0;
      try { w.est._ratesLanded('ik-drill'); g1 = w.est.basisGen || 0; w.est._foldThrew('ik-drill', new Error('drill')); g2 = w.est.basisGen || 0; } catch { }
      rows.push({ ok: a1 === a2 && a2 === 'A:88r B:50r C:30r' && a3 === 'A:96e B:58e C:38e' && g1 === g0 + 1 && g2 === g1 + 1, text: `one run, one basis: ${a1} then, 2 s later in the same run, ${a2}; the next run ${a3}; basisGen ${g0} → ${g1} (rates landed) → ${g2} (a fold threw)` }); }
    return { ok: rows.every((x) => x.ok), detail: rows.map((x) => (x.ok ? '' : '✗ ') + x.text).join(' · ') };
  },
  // K1 r2 (主开发 13:12Z) — ONE POOL'S FACT, AND EVERY MECHANISM HOLDING IT ITS OWN ROW: (1) a learner in ANOTHER pool moves
  // nothing in this one; (2) a pool with no member list (every subscription — the learner too) reads raw, a listed pool beside
  // it estimated; (3) a conversation that runs directly on an account fires as the release does — HELD and re-armed on a member
  // its burn has spent; (4) a flip's pass is FORCED (a default switch just stamped the pool's 10 s gate); (5) a flip the pool's
  // own pass finds is said by it, no second pass; (6) a reader that finds a flip moves nothing inside its own run; (7) the
  // compared ids moving inside the memo's second build the fact again; (8) an estimated → raw flip is decided again too;
  // (9) a pass started inside the loop ends the loop's reuse of its own reads
  async 'pool-own'(T) {
    const MODEL = 'claude-sonnet-4-5', rows = [], n = (ls, re) => ls.filter((l) => re.test(l)).length, ABCD = ['A', 'B', 'C', 'D'];
    { const w = basisWorld(T, { learning: 'D', tags: ABCD, more: [['pool-q', ['B', 'D']]] }); const s1 = w.mkSession('s1', 'A');
      const ch = w.tagOf((await quiet(() => w.eng.poolChooserForModel(w.P, { model: MODEL }))).r);
      await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
      const v = (await quiet(() => w.eng.quotaVerdictFor(w.P, { model: MODEL, session: s1 }))).r || {}, f = await quiet(() => w.eng.beforeAutoResumeFire('s1', s1));
      const pv = w.viewOf(w.eng.poolReadCache(w.P)), qv = w.viewOf(w.eng.poolReadCache(w.extra['pool-q']), ['B', 'D']);
      rows.push({ ok: pv === 'A:96e B:58e C:38e' && qv === 'B:50r D:40r' && ch === 'C' && w.linkOf('s1') === 'C' && w.tagOf(v.viaId) === 'C' && f.r === true, text: `a learner in another pool (Q{B,D}, D learning): P reads ${pv} (Q ${qv}); P's chooser ${ch}, s1 on ${w.linkOf('s1')}, the verdict via ${w.tagOf(v.viaId)}, the gate ${f.r === true ? 'fired' : 'HELD'}` }); }
    { const w = basisWorld(T, { learning: 'D', tags: ABCD, more: [['pool-n', null]] });
      const pv = w.viewOf(w.eng.poolReadCache(w.P)), nv = w.viewOf(w.eng.poolReadCache(w.extra['pool-n']), ['A', 'D']);
      rows.push({ ok: pv === 'A:96e B:58e C:38e' && nv === 'A:88r D:40r', text: `a pool with no member list (every subscription, the learner D too) reads ${nv}; the listed pool beside it ${pv}` }); }
    { const w = basisWorld(T, { learning: 'C' }); const d1 = w.mkDirect('d1', 'A'); const f = await quiet(() => w.eng.beforeAutoResumeFire('d1', d1));
      const re = w.arms.filter((x) => x.sid === 'd1' && x.why).length;
      rows.push({ ok: f.r === false && re === 1, text: `a conversation directly on A (A in P, C learning; A 88 % read, 96 % by its burn): the continue ${f.r === true ? 'FIRED' : 'held'}, ${re} re-arm${re === 1 ? '' : 's'} — the release's` }); }
    { const w = basisWorld(T, { learning: 'C', rd: { B: 1.0 }, def: 'B' }); w.mkSession('s2', 'A');
      await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
      const def = w.defaultOf(), kept = w.linkOf('s2');
      await quiet(async () => { w.learnLands(); w.eng.poolReadCache(w.P)(w.id.A); await decided(w); });
      rows.push({ ok: def !== 'B' && kept === 'A' && w.linkOf('s2') !== 'A', text: `a flip right after a default switch (the default moved B→${def}, the pool's 10 s gate stamped): s2 kept on ${kept} raw, then on ${w.linkOf('s2')} — the flip's pass is forced` }); }
    { const w = basisWorld(T, { learning: 'C' }); w.mkSession('s1', 'A'); await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
      const q = await quiet(async () => { w.learnLands(); w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }); await decided(w); });
      const own = n(q.lines, /this pass decides on that basis/), again = n(q.lines, /the pool decides again on that basis/);
      rows.push({ ok: own === 1 && again === 0 && w.linkOf('s1') === 'C', text: `a flip the pool's own pass finds: said by it ${own}×, a second pass ${again}×, s1 on ${w.linkOf('s1')}` }); }
    { const w = basisWorld(T, { learning: 'C' }); w.mkSession('s1', 'A'); await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
      let inRun = null; await quiet(async () => { w.learnLands(); w.eng.poolReadCache(w.P)(w.id.B); inRun = w.linkOf('s1'); await decided(w); });
      rows.push({ ok: inRun === 'A' && w.linkOf('s1') === 'C', text: `a reader that finds a flip: s1 on ${inRun} when its run ends, on ${w.linkOf('s1')} the turn after` }); }
    for (const kase of ['pass', 'read']) {
      const w = basisWorld(T, { learning: 'D', tags: ABCD }); w.mkSession('s1', 'A');
      const q = await quiet(async () => { const warm = w.viewOf(w.eng.poolReadCache(w.P)); w.am.updatePool(w.P, { members: ABCD.map((t) => w.id[t]) });
        if (kase === 'pass') w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }); else w.eng.poolReadCache(w.P)(w.id.B);
        await decided(w); return warm; });
      const said = n(q.lines, kase === 'pass' ? /this pass decides on that basis/ : /the pool decides again on that basis/);
      rows.push({ ok: q.r === 'A:96e B:58e C:38e' && w.linkOf('s1') === 'A' && said === 1, text: `D (learning) joins P inside the memo's second (warm: ${q.r}), then ${kase === 'pass' ? 'a pass' : 'a reader'}: s1 on ${w.linkOf('s1')}, the estimated → raw flip said ${said}×` });
    }
    { let w = null, nested = 0; w = basisWorld(T, { learning: null, rd: { A: 1.0 }, onFire: () => { if (nested++ === 0) w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }); } });
      w.mkSession('s1', 'A'); w.mkSession('s2', 'A');
      const q = await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
      const s2moves = n(q.lines, /per-session switch [^/]+\/s2:/);
      rows.push({ ok: nested >= 1 && s2moves === 1, text: `a pass started inside the loop (a fire whose gate ran at once): s2 moved ${s2moves}× (s1 → ${w.linkOf('s1')}, s2 → ${w.tagOf(w.am.poolCurrentFor(w.P, 's2'))})` }); }
    return { ok: rows.every((x) => x.ok), detail: rows.map((x) => (x.ok ? '' : '✗ ') + x.text).join(' · ') };
  },
  // K3 (主开发's read of the .397 tip — the page): a lane a PERSON marked reset says so in the claim dialog's words (never
  // «confirms when a session uses it»); the age mark's units are the interface's; the door's CSS stands on theme variables;
  // zh / ja say the PERSON updates (since .397 no update arrives by itself) — and, since B-8703 unit 1 (主开发 r533: a zh / ja sentence
  // names no menu path its English form does not), no «⚙ →» path: the English names none; the row's stamp names the release the claim ships in
  async 'page-k3'(T) {
    const rows = [];
    let US = null, AW = null; try { US = await esm(T, 'src/lib/usage-source.js'); AW = await esm(T, 'src/lib/account-wall-words.js'); } catch (e) { return { ok: false, detail: `the page modules: ${e.message}` }; }
    const tt = (k, p) => String(k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] != null ? String(p[x]) : m));
    const claimed = US.unconfirmedText({ unconfirmed: true, display: { resetAt: NOW - 60e3 }, reading: { claimedAt: NOW - 5 * 60e3 } }, { t: tt, nowMs: NOW });
    const rolled = US.unconfirmedText({ unconfirmed: true, display: { resetAt: NOW - 60e3 }, reading: {} }, { t: tt, nowMs: NOW });
    const zh = fs.readFileSync(path.join(T, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(T, 'src/lib/i18n-ja.js'), 'utf8');
    const KEY = 'marked reset by you at {time} — the next refresh confirms or corrects it';
    rows.push({ ok: claimed.startsWith('marked reset by you at') && /next refresh confirms or corrects it/.test(claimed) && !/session uses it/.test(claimed) && /session uses it/.test(rolled) && zh.includes(JSON.stringify(KEY) + ':') && ja.includes(JSON.stringify(KEY) + ':'),
      text: `a claimed lane's ring: «${claimed}»; a rolled one: «${rolled}»; zh / ja carry the claimed words ${zh.includes(JSON.stringify(KEY) + ':') && ja.includes(JSON.stringify(KEY) + ':')}` });
    const asked = []; const age = AW.staleLaneAge(NOW - 5 * H, NOW, NOW, { t: (k, p) => { asked.push(k); return tt('«' + k + '»', p); } });
    rows.push({ ok: age === '«5h»' && asked.includes('{n}h'), text: `a lane 5 h older than its siblings: «${age}» (through the interface's «{n}h»)` });
    // …and the interface's «{n}h» IS the interface's (主开发, .398 merged-tip read): minutes and days were translated, hours stayed «5h前读取»
    const unit = (src, k) => { const m = new RegExp(JSON.stringify(k).replace(/[{}]/g, '\\$&') + ': ("[^"]*")').exec(src); return m ? JSON.parse(m[1]) : null; };
    const U = ['{n}m', '{n}h', '{n}d'].map((k) => [unit(zh, k), unit(ja, k)]);
    // …and since the owner's word (hotfix 2.369.401, «不如还是继续用 h/d»): those units are a SENTENCE's; a MARK (a ring's badge, a row's
    // age) says m / h / d in every language through markT — the English key filled, no dictionary
    const markAge = typeof AW.markT === 'function' ? AW.staleLaneAge(NOW - 5 * H, NOW, NOW, { t: AW.markT }) : null;
    rows.push({ ok: U[1][0] === '{n}小时' && U[1][1] === '{n}時間' && U.every(([z, j]) => z && j && !/^\{n\}[mhd]$/.test(z) && !/^\{n\}[mhd]$/.test(j)) && markAge === '5h', text: `the SENTENCE units in zh / ja: ${U.map(([z, j]) => `${z} / ${j}`).join(' · ')} — none left as the English letter; a MARK: «${markAge}» in every language (markT)` });
    const css = fs.readFileSync(path.join(T, 'public/style.css'), 'utf8').split('\n').filter((l) => /\.usage-claim-btn \{|\.usage-stat-stale \{|\.usage-age-badge, \.acct-donut-age \{/.test(l));
    const literal = css.filter((l) => /#[0-9a-fA-F]{3,6}\b|border-radius: \d/.test(l));
    rows.push({ ok: css.length === 3 && !literal.length, text: `the door's CSS: ${css.length} rules, ${literal.length} with a literal colour or radius` });
    const lines = (src) => ['re-login these {n} accounts, or a VibeSpace update places them', 're-login {name}, or a VibeSpace update places it', 'those accounts wait until you update VibeSpace', 'to a release that has measured the version. Linux hubs; the check needs strace.'].map((k) => { const i = src.indexOf(k + '": "'); return i < 0 ? '' : src.slice(i, src.indexOf('\n', i)); });
    const named = [...lines(zh), ...lines(ja)], waits = named.filter((l) => /等 VibeSpace 更新|VibeSpace の更新を待/.test(l) || !/更新 VibeSpace|VibeSpace 更新到|VibeSpace を更新|VibeSpace に更新/.test(l) || l.includes('⚙'));
    rows.push({ ok: named.every(Boolean) && !waits.length, text: `zh / ja say the person updates VibeSpace, with no ⚙ path (B-8703): ${named.length - waits.length}/${named.length}`, });
    // B-3b5a: the English of the «turned off» line and of the setting's OFF sentence says the same fact — the person updates (since
    // .397 no update arrives by itself) — and names no menu path (src/ui-needs.js: a sentence says the state, its line's door acts)
    const enOf = (f) => fs.readFileSync(path.join(T, f), 'utf8');
    const en = { toast: enOf('src/foryou-actions.js'), setting: enOf('src/lib/settings-schema.js') };
    const enSays = /off: i18nKey\('Checking a new Claude Code is turned off — those accounts wait until you update VibeSpace'\)/.test(en.toast) && /OFF: those accounts wait until you update VibeSpace to a release that has measured the version\./.test(en.setting);
    const passive = Object.keys(en).filter((k) => /wait for a VibeSpace update/.test(en[k]));
    rows.push({ ok: enSays && !passive.length, text: `the English says the person updates: ${enSays ? 'both lines' : 'not both lines'}; the passive «wait for a VibeSpace update» left in ${passive.length ? passive.join(', ') : 'none'}` });
    const ci = fs.readFileSync(path.join(T, 'scripts/ci.mjs'), 'utf8');
    rows.push({ ok: /A PERSON'S RESET CLAIM \(2\.369\.397\)/.test(ci), text: `the row's stamp ${/A PERSON'S RESET CLAIM \(2\.369\.397\)/.test(ci) ? '2.369.397' : 'not the release it ships in'}` });
    return { ok: rows.every((x) => x.ok), detail: rows.map((x) => (x.ok ? '' : '✗ ') + x.text).join(' · ') };
  },
  // the smalls of round 5: «too low» toasted in every language; the journal's numbers rounded where said; the follow-up
  // refresh's own reason said; the mirror's census row says no device can write a refusal there
  async 'words-r5'(T) {
    const um = fs.readFileSync(path.join(T, 'src/lib/usage-meter.js'), 'utf8'), zh = fs.readFileSync(path.join(T, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(T, 'src/lib/i18n-ja.js'), 'utf8');
    const K1 = 'That limit is under 5 % — its next reading could show no reset, so it cannot be marked as reset', K2 = '{name} was not refreshed: {why}';
    const tooLow = /r\?\.code === 'too-low' \? t\('That limit is under 5 % —/.test(um) && zh.includes(JSON.stringify(K1) + ':') && ja.includes(JSON.stringify(K1) + ':');
    const reason = um.includes('const w = refreshAnswerWords(rr, { t, name, doorWords: usageDoorWords });') && !um.includes(`t('${K2}', { name, why: String(rr.error)`);   // the words unit (主开发 r8244 (3)): the refresh's reason by the ONE wording, never the raw `why`
    let C; try { C = reqOf(T)('./src/usage-reset-claim.js'); } catch { C = null; }
    const lines = [];
    if (C) { const s1 = C.create({ file: null, now: () => NOW, log: (l) => lines.push(String(l)) }); s1.noteResetSeen('sub-r', [{ lane: K(T).five, before: 61, after: 55.00000000000001, resetsAt: S + 3600, readAt: NOW }]); }
    const rounded = lines.some((l) => /61% → 55% used/.test(l)) && !lines.some((l) => /55\.0000/.test(l));
    return { ok: tooLow && reason && rounded, detail: `«too low» toasted in en / zh / ja ${tooLow}; the refresh's own reason said ${reason}; the journal rounds where it says («${(lines.find((l) => /was reset/.test(l)) || '—').replace(/^.*was reset — /, '').slice(0, 40)}») ${rounded}` };
  },
  // small 2 — the ⟳'s first rung (a live session's get_usage) states what it read, like every producer
  async 'getusage-states'(T) {
    const eng = fs.readFileSync(path.join(T, 'src/server/usage-pool-engine.js'), 'utf8');
    const m = /return usageWrite\.writeCacheObject\(\{ cacheDir: USAGE_CACHE_DIR, key, obj: merged, source: parsed\.source \|\| null,[^\n]*/.exec(eng);
    return { ok: !!m && /stated: parsed/.test(m[0]), detail: `writeUsageCacheForKey's write: ${m ? (/stated: parsed/.test(m[0]) ? 'states its parse' : 'states nothing (round 2\'s inference)') : 'not found'}` };
  },
  // small 5 — the words
  async 'words-r4'(T) {
    const C = reqOf(T)('./src/usage-reset-claim.js');
    const s1 = C.create({ file: null, now: () => NOW, log: () => { } });
    const r6 = s1.claim('sub-a', [K(T).five], reading({ five: 0.06 }));
    if (typeof s1.noteLanesRead === 'function') s1.noteLanesRead('sub-a', [{ lane: K(T).five, at: NOW + 1, usedPct: 2 }]);
    const o6 = s1.outcomesOf('sub-a').map((o) => o.state).join(',');
    // a confirmed claim keeps its claimedAt when the same write also shows the reset
    const s2 = C.create({ file: null, now: () => NOW, log: () => { } });
    s2.claim('sub-b', [K(T).fable], reading());
    if (typeof s2.noteLanesRead === 'function') s2.noteLanesRead('sub-b', [{ lane: K(T).fable, at: NOW + 1, usedPct: 10 }]);
    s2.noteResetSeen('sub-b', [{ lane: K(T).fable, before: 97, after: 10, resetsAt: RC, readAt: NOW + 1 }]);
    const o2 = s2.outcomesOf('sub-b')[0] || {};
    const AR = reqOf(T)('./src/server/auto-resume.js');
    const card = typeof AR.claimContinueNotice === 'function' ? AR.claimContinueNotice({ label: 'acct-a' }).text : '(no claim card)';
    const ur = fs.readFileSync(path.join(T, 'src/usage-routes.js'), 'utf8'), eng = fs.readFileSync(path.join(T, 'src/server/usage-pool-engine.js'), 'utf8');
    const tooLow = /r\.code === 'too-low' \? 'that limit reads under 5 % used/.test(ur);
    // B-9a24 U1: the claim's continue is the press's ONE test — its journal line says it is CHECKED, THEN TRIED (never «continued» before a delivery; r5474: the gate runs first)
    const honest = !/the spend authorizer judged it/.test(eng) && /the longest waiting of its pool, continues on it now as the mark's one try — one turn tells/.test(eng);   // 主开发 r8808: the press's own journal line
    return { ok: r6.ok && o6 === 'confirmed' && o2.state === 'confirmed' && o2.claimedAt > 0 && /^按你对账号 acct-a 的重置标记（未确认），这个会话作为测试继续；它的回复会确认或更正这个标记。$/.test(card) && !/已切换|已自动继续/.test(card) && tooLow && honest,
      detail: `a claim at 6 % read again at 2 % ⇒ ${o6}; a confirmed claim whose write also shows the reset ⇒ ${o2.state} (claimedAt ${o2.claimedAt ? 'kept' : 'lost'}); the continue card «${card}»; «too low» worded ${tooLow}; the journal says the authorizer decides ${honest}` };
  },
  // MUST — EVERY writeCacheObject call by what its value can be: a refusal's goes through the refusal door (`refused`)
  async 'writes-census'(T) {
    const ROWS = {
      'src/rate-limit-capture.js': [2, 'the event and its twins — the refusal door: both carry `refused`', 2],
      'src/server/usage-pool-engine.js': [5, 'get_usage (stated), the codex push (another harness), the banner and its twins — the refusal door: both carry `refused`; the turn-wall unit (主开发 r8387 (a)): the wall\'s take-back puts back its own windows (a replace that refuses nothing)', 2],
      'src/server/stream-wall.js': [1, 'the stream wall — the refusal door (`refused`)', 1],
      'src/server/usage-answer.js': [1, 'an old answer of the program\'s (主开发 r18190): each window with its own time, and it states no lane (`stated: []`) — it refuses nothing and settles nothing', 0],
      'src/usage-routes.js': [9, 'the unsaid-change settle (the file itself), the panel and the OAuth answer (stated), host readings, the paired machine\'s mirror (the remote statusline: no device can write a refusal there — the device\'s file has one writer, the statusline hook), codex keys — measurements', 0],
      'src/usage-cache-write.js': [2, 'writeReading: a typed producer (its set states its windows); r3136: the owed replay — a reading refused while its file could not be read, written once the file reads (its own arguments, as given)', 0],
      'src/quota-model-migrate.js': [1, 'a repair (replace)', 0],
      'src/reading-repair.js': [1, 'a repair (replace)', 0],
    };
    const bad = [];
    const counts = {};
    const walkFile = (p2) => {
      const rel = path.relative(T, p2).split(path.sep).join('/'); const L = fs.readFileSync(p2, 'utf8').split('\n');
      L.forEach((l, i) => { const t = l.trim(); if (t.startsWith('//') || t.startsWith('*') || /function writeCacheObject/.test(l) || !/writeCacheObject\(/.test(l)) return; const call = L.slice(i, i + 8).join('\n'); (counts[rel] = counts[rel] || { n: 0, refused: 0 }).n++; if (/\brefused\b/.test(call.split('});')[0])) counts[rel].refused++; });
    };
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p2 = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p2); continue; } if (e.name.endsWith('.js')) walkFile(p2); } };
    // a checkout: `git grep -l` names the files that call it (the fast row's budget), each read whole; an archive: a walk
    const g = fs.existsSync(path.join(T, '.git')) ? spawnSync('git', ['grep', '-I', '-l', '-F', 'writeCacheObject(', '--', 'src/*.js', 'src/**/*.js'], { cwd: T, encoding: 'utf8' }) : null;
    if (g && g.status === 0) for (const rel of g.stdout.split('\n').filter(Boolean)) walkFile(path.join(T, rel));
    else walk(path.join(T, 'src'));
    for (const [f, c] of Object.entries(counts)) { const row = ROWS[f]; if (!row) bad.push(`${f}: ${c.n} write(s), no row`); else { if (row[0] !== c.n) bad.push(`${f}: ${row[0]} → ${c.n} writes`); if (c.refused < row[2]) bad.push(`${f}: ${c.refused} of its ${row[2]} refusal writes carry \`refused\``); } }
    for (const f of Object.keys(ROWS)) if (!counts[f]) bad.push(`${f}: a dead row`);
    return { ok: !bad.length, detail: bad.length ? bad.join(' | ') : `${Object.values(counts).reduce((a, c) => a + c.n, 0)} writeCacheObject calls, each file on a row; the refusal door's 5 writes all carry \`refused\`` };
  },
  async 'store'(T) {
    let C; try { C = reqOf(T)('./src/usage-reset-claim.js'); } catch { return { ok: false, detail: 'no claim store (src/usage-reset-claim.js)' }; }
    const file = path.join(ROOT, `claims-${Math.random().toString(36).slice(2)}.json`);
    let t = NOW; const lines = [];
    const s = C.create({ file, now: () => t, log: (l) => lines.push(String(l)) });
    const bad = [s.claim('sub-a', ['model:nope'], reading()).code, s.claim('sub-a', [K(T).week], null).code, s.claim('../x', 'all', reading()).code].join(',');
    const r1 = s.claim('sub-a', [K(T).fable], reading());
    t += 1000;
    if (typeof s.noteLanesRead !== 'function') return { ok: false, detail: 'no statement door (noteLanesRead): a claim is settled by stored ages' };
    // a turn re-reads 5h / 7d only: it states no cap
    s.noteLanesRead('sub-a', [{ lane: K(T).five, at: t, usedPct: 21 }, { lane: K(T).week, at: t, usedPct: 9 }]);
    const stillClaimed = !!(s.viewOf('sub-a', reading()) || {}).resetClaims;
    // a stored reading NEWER than the claim states nothing by itself: the claim stands until a write states the lane
    const byAge = !!(s.viewOf('sub-a', { ...reading(), scopedFetchedAt: t + 5000, scopedWeekly: [{ name: 'Fable', utilization: 0.97, resetsAt: RC, asOf: t + 5000 }] }) || {}).resetClaims;
    t += 1000;
    s.noteLanesRead('sub-a', [{ lane: K(T).fable, at: t, usedPct: 97 }]);   // the cap STATED again, the same 97 %
    const contra = s.viewOf('sub-a', reading());
    const o1 = s.outcomesOf('sub-a');
    s.claim('sub-b', [K(T).fable], reading());
    t += 1000;
    s.noteLanesRead('sub-b', [{ lane: K(T).fable, at: t, usedPct: 2 }]);
    const o2 = s.outcomesOf('sub-b');
    // a statement of the lane with no spend confirms nothing (never «0 % used»)
    s.claim('sub-d', [K(T).fable], reading());
    t += 1000;
    s.noteLanesRead('sub-d', [{ lane: K(T).fable, at: t, usedPct: null }]);
    const noSpend = !!s.get('sub-d') && !s.outcomesOf('sub-d').length;
    // A REFUSAL of the lane contradicts it at once (MUST 1); a stored refusal newer than the claim ends it at a read
    s.claim('sub-e', [K(T).fable], reading());
    t += 1000;
    s.noteLanesRead('sub-e', [{ lane: K(T).fable, at: t, usedPct: 100, refused: true }]);
    const refusedOut = s.outcomesOf('sub-e').map((o) => o.state + (o.refused ? '/refused' : '')).join(',');
    s.claim('sub-f', [K(T).fable], reading());
    const stored = { ...reading(), limits: [{ limitId: 'model:fable', name: 'Fable', scope: 'model', source: 'wall', fetchedAt: t + 1000, windows: [{ kind: '7d', usedPct: 100, resetsAt: RC, measuredAt: NOW - H, refusedAt: t + 1000 }] }] };
    s.viewOf('sub-f', stored);
    const storedRefusal = s.outcomesOf('sub-f').map((o) => o.state).join(',');
    // a lane under 5 % can show no reset: nothing to claim (small 5)
    const low = s.claim('sub-g', [K(T).week], reading({ weekly: 0.03 })).code;
    s.dismiss('sub-a', K(T).fable);
    await s.flush();
    const back = C.create({ file, now: () => t, log: () => { } });
    const persisted = !!back.outcomesOf('sub-b').length && !back.outcomesOf('sub-a').length;
    let t2 = NOW; const s2 = C.create({ file: null, now: () => t2, log: () => { } });
    const r3 = s2.claim('sub-c', 'all', reading());
    t2 += 8 * 86400e3;
    s2.viewOf('sub-c', reading());
    const expired = !s2.get('sub-c');
    const said = lines.filter((l) => /not confirmed/.test(l)).length;
    return { ok: bad === 'bad-lane,no-reading,bad-key' && r1.ok && stillClaimed && byAge && !contra.resetClaims && o1.length === 1 && o1[0].state === 'contradicted' && said === 3
      && o2.length === 1 && o2[0].state === 'confirmed' && noSpend && refusedOut === 'contradicted/refused' && storedRefusal === 'contradicted' && low === 'too-low' && r3.ok && expired && persisted,
    detail: `refusals ${bad}; a 5h/7d statement leaves the cap claimed: ${stillClaimed}; a stored age alone settles nothing: ${byAge}; the cap stated again at 97 % ⇒ ${o1.map((o) => o.state)}; a cap stated at 2 % ⇒ ${o2.map((o) => o.state)}; a statement with no spend settles nothing: ${noSpend}; a refusal ⇒ ${refusedOut}; a stored refusal after the claim ⇒ ${storedRefusal}; a lane at 3 % ⇒ ${low}; said ${said}×; 8 days ⇒ ended: ${expired}; the file after a restart: ${persisted}` };
  },
  // MUST 5 — the claims file, shape-checked at load; a flush on the stop path
  async 'claims-file'(T) {
    let C; try { C = reqOf(T)('./src/usage-reset-claim.js'); } catch { return { ok: false, detail: 'no claim store' }; }
    const file = path.join(ROOT, `bad-${Math.random().toString(36).slice(2)}.json`);
    fs.writeFileSync(file, JSON.stringify({ v: 1, claims: { 'sub-null': null, 'sub-str': { lanes: K(T).week }, 'sub-fut': { lanes: { [K(T).week]: { at: NOW + 3600e3, before: 90 } } }, 'sub-gone': { lanes: { [K(T).week]: { at: NOW - 1000, before: 90 } } }, 'sub-ok': { lanes: { [K(T).fable]: { at: NOW - 1000, before: 97 } } } } }));
    const lines = [];
    let s, threw = null;
    try { s = C.create({ file, now: () => NOW, log: (l) => lines.push(String(l)), known: (k) => k !== 'sub-gone' }); } catch (e) { threw = e.message; }
    if (!s) return { ok: false, detail: `the store threw at load: ${threw}` };
    let served = null;
    try { served = s.forClients(); for (const k of ['sub-null', 'sub-str', 'sub-ok', 'sub-gone']) s.viewOf(k, reading()); } catch (e) { threw = e.message; }
    const said = lines.filter((l) => /dropped \d+ malformed/.test(l)).length;
    const kept = served ? Object.keys(served).sort().join(',') : '';
    // small 7: the bad bytes are rewritten out (said once, not once a boot); the said-once memory is checked at load
    await s.flush();
    const rewritten = !/sub-null|sub-str|sub-fut/.test(fs.readFileSync(file, 'utf8'));
    const f3 = path.join(ROOT, `seen-${Math.random().toString(36).slice(2)}.json`), l3 = [];
    fs.writeFileSync(f3, JSON.stringify({ v: 1, claims: {}, seen: { 'sub-a': [{ lane: FABLE, resetsAt: 9e15 }, { lane: FABLE, resetsAt: RC }, 'junk'] } }));
    const s4 = C.create({ file: f3, now: () => NOW, log: (l) => l3.push(String(l)) });
    const seenOk = typeof s4.noteResetSeen === 'function' && s4.noteResetSeen('sub-a', [{ lane: FABLE, before: 97, after: 10, resetsAt: RC, readAt: NOW }]) === 0 && l3.some((l) => /seen sub-a: 2 not a reset instant/.test(l));
    // K2: A PERSON'S ACT IS ON DISK BEFORE ITS ANSWER — through the store writer (its own thread; never the main thread,
    // never the fs threadpool): the claim's persisted() resolves true once the file holds it, 0600
    const f2 = path.join(ROOT, `stop-${Math.random().toString(36).slice(2)}.json`);
    const s3 = C.create({ file: f2, now: () => NOW, log: () => { } });
    s3.claim('sub-s', [K(T).fable], reading());
    const flushed = typeof s3.persisted === 'function' && (await s3.persisted()) === true && fs.existsSync(f2) && /sub-s/.test(fs.readFileSync(f2, 'utf8'));
    const mode = flushed ? (fs.statSync(f2).mode & 0o777).toString(8) : '-';
    return { ok: !threw && kept === 'sub-ok' && said === 1 && rewritten && seenOk && flushed && mode === '600',
      detail: `threw ${threw || 'never'}; the claims served ${kept || '(none)'} (null / string lanes / future / removed account dropped); said ${said}×; the file rewritten without them ${rewritten}; the said-once memory checked at load (junk + an absurd instant said, the true one kept) ${seenOk}; the claim on disk when persisted() answers (the store writer) ${flushed} (mode ${mode})` };
  },
  // MUST 8 — «said once» per (lane, reset ± 60 s), across a restart; a write heard once
  async 'said-once'(T) {
    let C; try { C = reqOf(T)('./src/usage-reset-claim.js'); } catch { return { ok: false, detail: 'no claim store' }; }
    const file = path.join(ROOT, `seen-${Math.random().toString(36).slice(2)}.json`);
    const lines = [];
    const s = C.create({ file, now: () => NOW, log: (l) => lines.push(String(l)) });
    const r = (resetsAt) => [{ lane: K(T).fable, before: 97, after: 10, resetsAt, readAt: NOW }];
    s.noteResetSeen('sub-a', r(RC)); s.noteResetSeen('sub-a', r(RC + 30));
    await s.flush();
    const s2 = C.create({ file, now: () => NOW, log: (l) => lines.push(String(l)) });
    s2.noteResetSeen('sub-a', r(RC + 20));
    const said = lines.filter((l) => /was reset/.test(l)).length;
    // the write path and the statusline's reader: one write is compared once
    const x = writeWorld(T, { prev: reading({ capAt: NOW - H }) });
    muted(() => x.W.writeCacheObject({ cacheDir: x.dir, key: 'sub-a', obj: { ...x.read(), limits: undefined, fetchedAt: NOW, scopedFetchedAt: NOW, scopedWeekly: [{ name: 'Fable', utilization: 0.1, resetsAt: RC }] }, measuredAt: NOW, source: 'on-demand', backend: 'claude' }));
    const before = reading({ capAt: NOW - H });
    muted(() => { if (typeof x.W.noteDirectWrite === 'function') x.W.noteDirectWrite('sub-a', before, x.read(), { cacheDir: x.dir }); else x.W.noteVendorResets('sub-a', before, x.read()); });
    x.off();
    return { ok: said === 1 && x.heard.length === 1, detail: `one reset heard 3× (30 s / 20 s jitter, a restart between): said ${said}×; one write the write path compared, then its reader: heard ${x.heard.length}×` };
  },
  async 'route'(T) {
    const r = reqOf(T);
    const { AccountManager } = r('./src/accounts.js');
    const usageMod = r('./src/usage-routes.js');
    const root = fs.mkdtempSync(path.join(ROOT, 'hub-')), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
    fs.mkdirSync(cacheDir, { recursive: true });
    const am = new AccountManager({ dataDir });
    let notified = 0; const on = am._onChange; am._onChange = (...a) => { notified++; try { on && on(...a); } catch { } };
    const id = am.createSubscription({ name: 'acct-route' }).id;
    const empty = am.createSubscription({ name: 'acct-empty' }).id;
    const cx = am.createCodexSubscription({ name: 'acct-cx' }).id;
    fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 });
    fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify(reading()));
    fs.writeFileSync(path.join(cacheDir, cx + '.json'), JSON.stringify({ fetchedAt: NOW - H, source: 'codex-rate-limits', limitId: 'codex', fiveHour: { utilization: 0.99, usedPercent: 99, windowMinutes: 300, resetsAt: S + 3600 }, sevenDay: { utilization: 0.99, usedPercent: 99, windowMinutes: 10080, resetsAt: S + 3 * 86400 } }));
    const routes = {};
    const app = { get: (p, ...f) => { routes['GET ' + p] = f[f.length - 1]; }, post: (p, ...f) => { routes['POST ' + p] = f[f.length - 1]; }, put() { }, delete() { }, use() { }, locals: {} };
    const fetched = [];
    const nets = ['https', 'http'].map((m) => r(m));
    const reqs = nets.map((n) => n.request);
    nets.forEach((n) => { n.request = (...a) => { fetched.push(String(a[0] && (a[0].host || a[0].hostname || a[0]))); throw new Error('no vendor call in this drill'); }; });
    try {
      await quiet(() => usageMod.setupUsage({
        app, accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
        USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir, CODEX_SESSIONS_DIR: path.join(root, 'codex'), META_DIR: path.join(dataDir, 'session-meta'),
        AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: '/bin/false',
      }));
      const post = routes['POST /api/accounts/:id/reset-claim'];
      if (typeof post !== 'function') return { ok: false, detail: 'no POST /api/accounts/:id/reset-claim' };
      const call = (fn, req) => new Promise((res) => { const out = { code: 200 }; try { fn({ headers: {}, params: {}, body: {}, ...req }, { status(c) { out.code = c; return this; }, json(b) { out.body = b; res(out); return this; } }); } catch (e) { res({ code: 500, threw: e.message }); } });
      const agent = await call(post, { headers: { authorization: 'Bearer some-tool-token' }, params: { id }, body: { lanes: 'all' } });
      const unknown = await call(post, { params: { id: 'sub-nobody' }, body: { lanes: 'all' } });
      const none = await call(post, { params: { id: empty }, body: { lanes: 'all' } });
      const codex = (await quiet(() => call(post, { params: { id: cx }, body: { lanes: 'all' } }))).r;
      notified = 0;
      const okClaim = (await quiet(() => call(post, { params: { id }, body: { lanes: [K(T).fable] } }))).r;
      const toldDevices = notified > 0;
      const UW = r('./src/usage-cache-write.js'), lanesWas = UW.lanesReadAt;
      UW.lanesReadAt = (k) => (k === id ? { 'plan:7d': NOW - 60e3 } : {});   // a lane a write stated a minute ago (K3)
      let usage; try { usage = (await quiet(() => call(routes['GET /api/usage'], {}))).r; } finally { UW.lanesReadAt = lanesWas; }
      const inside = !!(usage.body && usage.body.accounts && usage.body.accounts[id] && usage.body.accounts[id].lanesReadAt && usage.body.accounts[id].lanesReadAt['plan:7d'] === NOW - 60e3);
      const q = r('./src/quota-model.js');
      const view = usage.body && usage.body.accounts && usage.body.accounts[id];
      const cap = capState(q, view);
      const stored = JSON.parse(fs.readFileSync(path.join(cacheDir, id + '.json'), 'utf8')).scopedWeekly[0].resetsAt === RC;
      // K2 (主开发 22:40Z — the store writer's law F, «a failed act is SAID»): the writer answers FALSE for the claims file ⇒
      // the route answers 503 `not-durable` with the claim beside it, the claim is APPLIED (the reading shows it claimed), the
      // page's words say both facts; the dismissal the same
      const SW = r('./src/store-writer.js').storeWriter(), durWas = SW.durable;
      let nd = null, ndUsage = null, ndDismiss = null;
      try {
        SW.durable = (f, o) => (/usage-reset-claims\.json$/.test(String(f)) ? Promise.resolve(false) : durWas.call(SW, f, o));
        nd = (await quiet(() => call(post, { params: { id }, body: { lanes: [K(T).five] } }))).r;
        ndUsage = (await quiet(() => call(routes['GET /api/usage'], {}))).r;
        try { r('./src/usage-reset-claim.js').at(dataDir).noteLanesRead(id, [{ lane: K(T).fable, at: Date.now() + 5000, usedPct: 97 }]); } catch { }   // an outcome to dismiss (the Fable claim contradicted — read after the claim, on the real clock)
        ndDismiss = (await quiet(() => call(routes['POST /api/accounts/:id/reset-claim/dismiss'] || (() => { }), { params: { id }, body: { lane: K(T).fable } }))).r;
      } finally { SW.durable = durWas; }
      let AWW = null; try { AWW = await esm(T, 'src/lib/account-wall-words.js'); } catch { }
      const ndSaid = AWW && typeof AWW.claimAnsweredWords === 'function' && nd && nd.body ? AWW.claimAnsweredWords(nd.body, { what: 'the 5-hour window' }) : null;
      const ndWords = ndSaid ? [ndSaid.text, ndSaid.disk].filter(Boolean).join(' | ') : '';   // the page's toasts: marked, then not on disk yet
      const ndClaimed = !!(ndUsage && ndUsage.body && ndUsage.body.resetClaims && ndUsage.body.resetClaims[id] && Number(ndUsage.body.resetClaims[id].lanes[K(T).five]) > 0);
      const ndOk = !!(nd && nd.code === 503 && nd.body && nd.body.code === 'not-durable' && nd.body.ok === true && /not on disk yet/.test(String(nd.body.error))) && ndClaimed
        && /^Marked the 5-hour window as reset/.test(ndSaid ? ndSaid.text : '') && /not on disk yet/.test(ndSaid ? ndSaid.disk || '' : '') && !!(ndDismiss && ndDismiss.code === 503 && ndDismiss.body && ndDismiss.body.code === 'not-durable');
      am.placeWallOf = () => ({ code: 'cli-unmeasured', cli: '2.1.322' });
      const walled = (await quiet(() => call(post, { params: { id }, body: { lanes: [K(T).week] } }))).r;
      return { ok: agent.code === 403 && unknown.code === 404 && none.code === 409 && codex.code === 409 && codex.body && codex.body.code === 'no_claim_door' && okClaim.body && okClaim.body.ok && toldDevices && cap === 'reset-unconfirmed'
        && usage.body.resetClaims && usage.body.resetClaims[id] && inside && ndOk && stored && walled.body && walled.body.ok && walled.body.wall && walled.body.wall.code === 'cli-unmeasured' && fetched.length === 0,
      detail: `the lane's read-at inside the account's reading on /api/usage ${inside} · the writer answering false: the claim ${nd ? nd.code : '-'} ${nd && nd.body ? nd.body.code || 'no code' : ''}, applied ${ndClaimed}, the page says «${ndWords.slice(0, 150)}»; the dismissal ${ndDismiss ? ndDismiss.code : '-'} ${ndDismiss && ndDismiss.body ? ndDismiss.body.code || 'no code' : ''} · any Bearer ${agent.code} · unknown ${unknown.code} · no reading ${none.code} · a Codex row ${codex.code} ${codex.body && codex.body.code} · claim ${JSON.stringify(okClaim.body).slice(0, 70)} · every device told ${toldDevices} · /api/usage cap ${cap} · the cache untouched ${stored} · a non-quota wall said ${JSON.stringify(walled.body && walled.body.wall)} · vendor calls ${fetched.length}` };
    } finally { nets.forEach((n, i) => { n.request = reqs[i]; }); }
  },
  // MUST 5 — GET /api/usage never throws on a bad claims file
  async 'usage-survives'(T) {
    const r = reqOf(T);
    const { AccountManager } = r('./src/accounts.js');
    const root = fs.mkdtempSync(path.join(ROOT, 'hub2-')), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
    fs.mkdirSync(cacheDir, { recursive: true });
    const am = new AccountManager({ dataDir });
    const id = am.createSubscription({ name: 'acct-bad' }).id;
    fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify(reading()));
    fs.writeFileSync(path.join(dataDir, 'usage-reset-claims.json'), JSON.stringify({ v: 1, claims: { [id]: { lanes: K(T).week }, 'sub-x': null } }));
    const routes = {};
    const app = { get: (p, ...f) => { routes['GET ' + p] = f[f.length - 1]; }, post: (p, ...f) => { routes['POST ' + p] = f[f.length - 1]; }, put() { }, delete() { }, use() { }, locals: {} };
    await quiet(() => r('./src/usage-routes.js').setupUsage({ app, accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir, CODEX_SESSIONS_DIR: path.join(root, 'codex'), META_DIR: path.join(dataDir, 'session-meta'),
      AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: '/bin/false' }));
    const get = routes['GET /api/usage'];
    const res = await quiet(() => new Promise((ok2) => { const o = { code: 200 }; try { get({ headers: {}, params: {}, query: {} }, { status(c) { o.code = c; return this; }, json(b) { o.body = b; ok2(o); return this; } }); } catch (e) { ok2({ code: 500, threw: e.message }); } }));
    const served = !!(res.r.body && res.r.body.resetClaims && typeof res.r.body.resetClaims === 'object');
    return { ok: res.r.code === 200 && !res.r.threw && !!(res.r.body && res.r.body.accounts && res.r.body.accounts[id]) && served, detail: `a claims file with a string «lanes» and a null entry: GET /api/usage ${res.r.code}${res.r.threw ? ' threw ' + res.r.threw : ''}, the claims served ${served}` };
  },
  // MUST 4 — the owner's morning: oat-only, the row's fact vault_locked, the pool's wall cli-unmeasured
  // 主开发 r7182 (the reset mark's proof, its must): THE 429's WAIT FOLLOWS THE SIGN-IN THAT WAS SENT. A press on A — no sign-in of its
  // own — borrows B's (a fellow of its identity group); the vendor answers 429 with its wait; then a press on B, the LENDER, inside that
  // wait sends NOTHING (held: the vendor's wait), never the same sign-in again. And the roads on a timer still read the wait of ANY account.
  async 'borrowed-backoff'(T) {
    const r = reqOf(T);
    const { AccountManager } = r('./src/accounts.js');
    const root = fs.mkdtempSync(path.join(ROOT, 'bb-')), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
    fs.mkdirSync(cacheDir, { recursive: true });
    const am = new AccountManager({ dataDir });
    const A = am.createSubscription({ name: 'acct-borrows' }).id, B = am.createSubscription({ name: 'acct-lends' }).id;
    fs.writeFileSync(path.join(am.subDir(B), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-lender', refreshToken: 'r-lender', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
    const routes = {};
    const app = { get: (p, ...f) => { routes['GET ' + p] = f[f.length - 1]; }, post: (p, ...f) => { routes['POST ' + p] = f[f.length - 1]; }, put() { }, delete() { }, use() { }, locals: { usageIdentityAccountIds: (k) => (k === A || k === B ? [A, B] : [k]) } };
    const https = r('https'), was = https.request, sent = [];
    const EE = r('events');
    https.request = (u, o, cb) => { sent.push(String((o && o.headers && o.headers.authorization) || '')); const res = new EE(); res.statusCode = 429; res.headers = { 'retry-after': '300' }; const req = new EE(); req.end = () => { setImmediate(() => { cb(res); res.emit('end'); }); }; return req; };
    try {
      await quiet(() => r('./src/usage-routes.js').setupUsage({ app, accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
        USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir, CODEX_SESSIONS_DIR: path.join(root, 'codex'), META_DIR: path.join(dataDir, 'session-meta'),
        AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: '/bin/false' }));
      const press = async (acct) => (await quiet(() => new Promise((ok2) => { const o = { code: 200 }; routes['POST /api/usage/refresh']({ headers: {}, params: {}, body: { account: acct }, ip: '127.0.0.1', socket: {} }, { status(c) { o.code = c; return this; }, json(b) { o.body = b; ok2(o); return this; }, set() { return this; } }); }))).r;
      const a1 = await press(A); const n1 = sent.length;
      const b1 = await press(B); const n2 = sent.length;
      const src = fs.readFileSync(path.join(T, 'src/usage-routes.js'), 'utf8');
      const timers = /function refreshRateLimit\(\) \{\n  if \(Date\.now\(\) < backoffAny\(\)\) return;/.test(src) && (src.match(/if \(Date\.now\(\) < backoffAny\(\)\) return;/g) || []).length >= 2;
      return { ok: n1 === 1 && sent[0] === 'Bearer tok-lender' && n2 === 1 && !!b1.body && b1.body.throttled === true && b1.body.reason === 'backoff' && timers,
        detail: `A sent B's sign-in (${sent[0] === 'Bearer tok-lender'}) and met a 429 (${JSON.stringify((a1.body && (a1.body.error || a1.body)) || null).slice(0, 120)}); B's own press then ${n2 > n1 ? 'SENT the same sign-in again' : 'sent nothing'} (${JSON.stringify(b1.body || null).slice(0, 160)}); the timer roads read any account's wait (${timers})` };
    } finally { https.request = was; }
  },
  async 'refresh-answer'(T) {
    const r = reqOf(T);
    const { AccountManager } = r('./src/accounts.js');
    const root = fs.mkdtempSync(path.join(ROOT, 'oat-')), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
    fs.mkdirSync(cacheDir, { recursive: true });
    const am = new AccountManager({ dataDir });
    const id = am.createSubscription({ name: 'acct-oat' }).id;
    am.setOat(id, 'sk-ant-oat01-' + 'y'.repeat(30));
    try { am.noteCliVersion('2.1.999'); } catch { }
    await am.oatFileSettled();
    am._oatFileFacts.set(id, { verdict: 'read-failed', code: 'vault_locked', at: Date.now() });
    const routes = {};
    const app = { get: (p, ...f) => { routes['GET ' + p] = f[f.length - 1]; }, post: (p, ...f) => { routes['POST ' + p] = f[f.length - 1]; }, put() { }, delete() { }, use() { }, locals: {} };
    const nets = ['https', 'http'].map((m) => r(m)); const reqs = nets.map((n) => n.request); let calls = 0;
    nets.forEach((n) => { n.request = () => { calls++; throw new Error('no vendor call'); }; });
    try {
      await quiet(() => r('./src/usage-routes.js').setupUsage({ app, accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
        USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir, CODEX_SESSIONS_DIR: path.join(root, 'codex'), META_DIR: path.join(dataDir, 'session-meta'),
        AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: '/bin/false' }));
      const res = (await quiet(() => new Promise((ok2) => { const o = { code: 200 }; routes['POST /api/usage/refresh']({ headers: {}, params: {}, body: { account: id }, ip: '127.0.0.1', socket: {} }, { status(c) { o.code = c; return this; }, json(b) { o.body = b; ok2(o); return this; }, set() { return this; } }); }))).r;
      const b = res.body || {};
      const pool = typeof am.placeWallOf === 'function' ? am.placeWallOf(id) : null;
      // THE POOL'S OWN SENTENCE decides the whole answer: its words, and `loginNeeded` exactly when that sentence's fix is a
      // re-login (r3: cli-unmeasured with no check running says «re-login, or a VibeSpace update places it»)
      const sentence = pool ? r('./src/account-pool-auto.js').unplaceableText(pool) : '';
      const login = /re-login/.test(sentence);
      const said = pool ? (login ? 'needs re-login to refresh usage — ' : 'not refreshed — ') + sentence : null;
      return { ok: !!pool && pool.code === 'cli-unmeasured' && b.wall && b.wall.code === 'cli-unmeasured' && !!b.loginNeeded === login && String(b.error) === said && calls === 0,
        detail: `the pool's cause ${JSON.stringify(pool)}; ⟳ answers loginNeeded ${!!b.loginNeeded}, wall ${JSON.stringify(b.wall)}, «${String(b.error).slice(0, 110)}»; vendor calls ${calls}` };
    } finally { nets.forEach((n, i) => { n.request = reqs[i]; }); }
  },
  async 'unlock'(T) {
    const r = reqOf(T);
    const { AccountManager } = r('./src/accounts.js');
    const am = new AccountManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'acc-')) });
    const id = am.createSubscription({ name: 'acct-locked' }).id;
    if (typeof am.forgetVaultLockedFacts !== 'function' || typeof am.placeWallOf !== 'function') return { ok: false, detail: 'no forgetVaultLockedFacts / placeWallOf: a fact recorded while locked outlives the unlock (to the next 15-min sweep)' };
    am._oatFileFacts.set(id, { verdict: 'read-failed', code: 'vault_locked', at: Date.now() });
    const n = am.forgetVaultLockedFacts();
    const wsrc = fs.readFileSync(path.join(T, 'src/server/mounts-plugins-wiring.js'), 'utf8');
    const hook = /vault\.onUnlock\(\(\) => \{[^\n]*forgetVaultLockedFacts\(\);[^\n]*syncOatFiles/.test(wsrc);
    return { ok: n === 1 && !am._oatFileFacts.has(id) && hook, detail: `facts dropped at the unlock ${n}; the unlock hook re-sweeps ${hook}` };
  },
  async 'words'(T) {
    let m; try { m = await esm(T, 'src/lib/account-wall-words.js'); } catch { return { ok: false, detail: 'no src/lib/account-wall-words.js: each refusal is the server\'s English, one copy per account' }; }
    const items = Array.from({ length: 14 }, (_, i) => ({ wall: { code: 'vault-locked' }, name: `acct-${i}` }));
    const g = m.groupWalls(items);
    const zh = (await esm(T, 'src/lib/i18n-zh.js')), ja = (await esm(T, 'src/lib/i18n-ja.js'));
    const dict = (mod) => mod.default || mod.zh || mod.ja || Object.values(mod).find((v) => v && typeof v === 'object');
    const tz = (s, p) => String((dict(zh) || {})[s] || s).replace(/\{(\w+)\}/g, (x, k) => (p && p[k] !== undefined ? String(p[k]) : x));
    const tj = (s, p) => String((dict(ja) || {})[s] || s).replace(/\{(\w+)\}/g, (x, k) => (p && p[k] !== undefined ? String(p[k]) : x));
    const gz = m.groupWalls(items, { t: tz })[0], gj = m.groupWalls(items, { t: tj })[0];
    // six login causes that all say «needs a re-login» are ONE sentence
    const logins = ['no-file', 'logged-out', 'expired', 'no-login', 'unknown-x', 'oat-not-in-folder'].map((code, i) => ({ wall: { code, reason: 'not-written' }, name: `acct-l${i}` }));
    const gl = m.groupWalls(logins);
    // the server's door per cause = the client's (account-pool-auto wallDoor vs wallWords)
    const P = reqOf(T)('./src/account-pool-auto.js');
    const codes = ['vault-locked', 'cli-unmeasured', 'oat-not-in-folder', 'auth-failed', 'signin-refused', 'lapsed', 'held-out', 'oat-expired', 'oat-mismatch', 'leaving', 'unreadable', 'logged-out', 'no-file', 'expired'];
    const doors = typeof P.wallDoor === 'function' ? codes.flatMap((c) => [['pending', 'removed'], ['x', 'elsewhere'], ['y', 'unproven']].map(([reason, how]) => ({ c, reason, s: P.wallDoor({ code: c, reason, how }), k: m.wallWords({ code: c, reason, how }).door }))).filter((d) => d.s !== d.k) : [{ c: 'no wallDoor' }];
    const english = codes.flatMap((c) => [1, 3].flatMap((n) => ['removed', 'elsewhere', 'unproven'].map((how) => m.wallWords({ code: c, cli: '2.1.322', reason: 'pending', how }, { t: tz, n, name: 'acct-x' }).text))).filter((x) => /[a-z]{4,} [a-z]{3,}/.test(x.replace(/acct-x|Claude Code|VibeSpace|Anthropic/g, '')));
    const pm = await esm(T, 'src/lib/pool-priority-model.js');
    const gw = pm.gatherWords({ success: false, code: 'not_placeable', why: 'cli-unmeasured', wall: { code: 'cli-unmeasured', cli: '2.1.322' }, member: 'acct-p' }, tz, { memberName: 'acct-p' });
    const lw = typeof m.laneWords === 'function' ? [m.laneWords(K(T).five), m.laneWords(K(T).week), m.laneWords(K(T).fable)].join(' / ') : '';
    return { ok: g.length === 1 && g[0].n === 14 && g[0].door === 'unlock' && gz.text.startsWith('保险库已上锁——14 个账号的读数暂时无法刷新') && /解锁…/.test(gz.text) && /待你处理/.test(gz.text) && /保管庫/.test(gj.text)
      && gl.length === 1 && gl[0].n === 6 && !doors.length && !english.length && /2\.1\.322/.test(gw.text) && lw === 'the 5-hour limit / the weekly limit / the Fable weekly limit',
      detail: `14 refusals ⇒ ${g.length} sentence(s), door ${g[0] && g[0].door}; zh «${gz && gz.text}»; six login causes ⇒ ${gl.length} sentence(s) (${gl.map((x) => x.n).join('+')}); server/client doors that differ ${JSON.stringify(doors).slice(0, 160)}; English left in zh ${english.length}; lanes «${lw}»; the gather «${gw.text}»` };
  },
  async 'wiring'(T) {
    const rd = (f) => { try { return fs.readFileSync(path.join(T, f), 'utf8'); } catch { return ''; } };
    const eng = rd('src/server/usage-pool-engine.js'), um = rd('src/lib/usage-meter.js'), ma = rd('src/lib/manage-agents.js'), app = rd('src/lib/app.js'), rc = rd('src/usage-reset-claim.js'), ur = rd('src/usage-routes.js'), srv = rd('server.js'), kb = rd('docs/kb-api.md');
    // EVERY READ OF THE USAGE CACHE IN src/ (ROOT 1's census, r3: derived by grep — every file, every spelling — and each
    // file's count on a row with why; a NEW read anywhere moves a count or names a file with no row)
    const census = cacheReadCensus(T);
    const unrowed = census.bad;
    // RED CONTROL: four REAL lines planted in a scratch copy — three spellings in the engine, one in a file with no row
    const plants = [['src/server/usage-pool-engine.js', "const z1 = usageWrite.readCacheObject(USAGE_CACHE_DIR, k);"], ['src/server/usage-pool-engine.js', "const z2 = readRawUsageCache(k);"],
      ['src/server/usage-pool-engine.js', "const z3 = JSON.parse(fs.readFileSync(USAGE_CACHE_DIR + '/' + k + '.json', 'utf-8'));"], ['src/server/auto-resume.js', "const z4 = JSON.parse(fs.readFileSync(path.join(USAGE_CACHE_DIR, k + '.json'), 'utf-8'));"],
      ['src/server/usage-pool-engine.js', "fs.promises.readFile(path.join(USAGE_CACHE_DIR, k + '.json'), 'utf-8').then(() => {});"],   // an async read
      ['src/server/usage-pool-engine.js', "const zf = path.join(USAGE_CACHE_DIR, k + '.json');\n  const z6 = fs.readFileSync(zf, 'utf-8');"],   // a path built on another line
      ['src/server/auto-resume.js', "const DIR = d.USAGE_CACHE_DIR;\n  const z7 = fs.readFileSync(path.join(DIR, k), 'utf-8');"],   // a dir alias
      ['src/server/new-cache-reader.js', "const z8 = await require('fs').promises.readFile(require('path').join(cacheDir, k + '.json'), 'utf-8');"],   // a NEW file, fsp
      ['src/server/auto-resume.js', "const { USAGE_CACHE_DIR: CD } = d;\n  const z9 = fs.readFileSync(path.join(CD, k + '.json'), 'utf-8');"],   // r5: a DESTRUCTURED alias
      ['src/server/auto-resume.js', "const box = { root: d.USAGE_CACHE_DIR };\n  const z10 = fs.readFileSync(path.join(box.root, k + '.json'), 'utf-8');"]];   // r5: a FIELD of another name
    const plantedRed = plants.map(([f, line]) => { const copy = path.join(fs.mkdtempSync(path.join(ROOT, 'plant-')), path.basename(f));
      const orig = fs.existsSync(path.join(T, f)) ? fs.readFileSync(path.join(T, f), 'utf8') : '';
      fs.writeFileSync(copy, orig + '\nasync function plantedRead(k, cacheDir, d) {\n  ' + line + '\n  return k;\n}\n');   // the scratch copy, read in its file's place
      return cacheReadCensus(T, { [f]: copy }).bad.length > 0; });
    // B-9a24 U1: how many CALLS of a function src/ holds (its own definition left out)
    const srcCalls = (needle) => { let n = 0; const walk = (d) => { for (const e of fs.readdirSync(path.join(T, d), { withFileTypes: true })) { const rel = path.join(d, e.name); if (e.isDirectory()) walk(rel); else if (/\.(c?js|mjs)$/.test(e.name)) n += fs.readFileSync(path.join(T, rel), 'utf8').split(needle).length - 1; } }; walk('src'); return n - 1; };
    const pins = {
      oneDoor: !unrowed.length && plantedRed.every(Boolean),
      switchPassOnTheDoor: /poolBasisRaw\(poolId, \{ pass: !only \}\);[^\n]*\n    const readCache = poolReadCache\(poolId, now\); \/\/ THE ONE DOOR/.test(eng),   // B-f4a1 cure: a WHOLE pass decides the flip it finds (a stop's run reads as any reader)   // the door on the pool's basis, decided again at the pass's start (K1)
      sealedOrdersOnTheDoor: /const ownFileReading = poolReadReading\(\{ group: false \}\);/.test(eng) && /readCache: ownFileReading,/.test(eng),
      // B-9a24 U1 (主开发 r4778 ruling 1, r5330 (1)–(3)): THE POOL NEVER READS A MARK — the door reads bare save the press's gate (one member,
      // one call, the settled view); no decision «on your reset claim»; the engine's lawful reads of a mark are SETTLED reads
      // THE OWNER's RULING OF 2026-12-03 (主开发 r8810): the one exception — a part a SERVED try confirmed is laid on for every reader (a fact now)
      noMarkInThePool: !/claimDecided\(/.test(eng) && !/on your reset claim/.test(eng) && /if \(!raw \|\| !_claimDoor \|\| id !== _claimDoor\) return raw;/.test(eng) && /Object\.entries\(c\.lanes\)\.filter\(\(\[, e\]\) => e && Number\(e\.servedAt\) > 0\)/.test(eng) && /const st = resetClaimsStore\(\); st\.viewOf\(id, raw\); const c = st\.get\(id\); const plan = c && c\.lanes \? Object\.fromEntries\(Object\.entries\(c\.lanes\)\.filter\(\(\[l, e\]\) => !String\(l\)\.startsWith\('model:'\) \|\| \(e && Number\(e\.servedAt\) > 0\) \|\| \(_claimDoorLanes && _claimDoorLanes\.has\(String\(l\)\)\)\)\)/.test(eng) && /const claimed = \(settledClaimOf\(key, storedRaw\) \|\| \{\}\)\.lanes \|\| \{\};/.test(eng) && /withClaimDoor\(member, \(\) => quotaVerdictFor\(scope, \{ model, session, now: at, only: member \}\)\)/.test(eng)   // stale-pins: kept (absence checks)
        && /function markTryRowFor\(key\)/.test(eng),   // r8808 (7) (10): the store is also read for the try's record and its one refusal record (the count of reads is gone)
      wallsByLane: /lane && lanes\.has\(lane\) && m\.delete\(id\)/.test(eng),
      refreshWorded: /const w = refreshAnswerWords\(r, \{ t, name: this\._usageKeyName\(target\), doorWords: usageDoorWords \}\)/.test(um) && /_wallDoorAction\(w\.door(?:, \w+)?\)/.test(um),   // the words unit (r8244 (3)): every refresh answer, its wall too, by the ONE wording   // + the account the toast names (lane oat-add-door: the guided door opens on its row)
      laneActs: /claimBtn\(quotaModel\.laneOfBucket\(rl, 'scoped', sc\.name\)/.test(um) && /claimBtn\('plan:5h', v5\)/.test(um) && /I reset this account on Anthropic’s site…/.test(ma),
      staleLanesOwnWindow: /quotaModel\.lanesOfReading\(rl\)/.test(um) && /quotaModel\.lanesOfReading\(u\)/.test(ma),
      refreshAllGrouped: /groupWalls\(walled/.test(ma),
      liveOnDevices: /this\._usageNow\?\.\(\)/.test(app),
      noVendorInStore: rc !== '' && !/require\(['"](https?|node:https?|undici)['"]\)|fetch\(/.test(rc),
      ingestNewestWins: /if \(!_rateLimitCache \|\| \(u\.fetchedAt > \(_rateLimitCache\.fetchedAt \|\| 0\)\)\) \{ _rateLimitCache = u; writeUsageCache\(\); \}/.test(ur) && /usageWrite\.noteDirectWrite\(key, was, u, \{ cacheDir: USAGE_CACHE_DIR \}\)/.test(ur),
      routeOnTheRow: /if \(pressBearer\(req\.headers\)\) return res\.status\(403\)/.test(ur) && /oauthUsageAccount\(acct\)/.test(ur),
      onTheStoreWriter: /storeWriter\(\)/.test(rc) && /\.durable\(file, \{ press \}\)/.test(rc) && !/\b(writeSync|renameSync|fsyncSync|openSync)\(|fs\.promises/.test(rc) && (ur.match(/resetClaims\.persisted\(\{ press: true \}\)/g) || []).length === 3,   // + the undo (主开发 r8808 (5)): all three acts answer after it   // K2: the claims store writes through the store writer; both acts answer after it
      producersState: /backend: .claude., stated: cliPanel,/.test(ur) && /stated: u \}\);/.test(ur) && /stated: bannerLanes, refused: bannerLanes/.test(eng) && /stated: \[wallLane\], refused: \[wallLane\]/.test(rd('src/server/stream-wall.js')) && /passiveAnswer: passive, stated, refused,/.test(rd('src/rate-limit-capture.js')),
      statuslineStamps: /fiveHour: \{ \.\.\.five, asOf: heardAt\('5h'\) \}/.test(rd('data/bin/vibespace-usage')),
      // B-9a24 U1 (r5330 (3)): THE CLAIM's ONE DOOR — fireNowOnClaim is called from ONE site of src/, the press's (claimPressTest); the member
      // wake fires on the member's own reading only
      // THE OWNER's RULING OF 2026-12-03 (主开发 r8808 (1)): the press's ONE road is the batch for the try's own id — no fireNowOnClaim is called
      pressOneDoor: srcCalls('fireNowOnClaim(') === 0 && /ar\.resumeBatch\(\{ ids: \[sid\], pressed, markTry: /.test(eng) && !/按你的重置声明可用/.test(eng),
      kbApiRows: /`POST \/api\/accounts\/:id\/reset-claim`/.test(kb) && /`POST \/api\/accounts\/:id\/reset-claim\/dismiss`/.test(kb),
    };
    const bad = Object.entries(pins).filter(([, v]) => !v).map(([k]) => k);
    return { ok: !bad.length, detail: bad.length ? `missing: ${bad.join(', ')}${unrowed.length ? ' — the census: ' + unrowed.join(' | ') : ''}; planted controls red ${plantedRed.join('/')}` : `${census.total} reads of the usage cache in src/, each file on a row; 10 planted reads (sync, readCacheObject, readRawUsageCache, a concatenated path, async, a two-line read, a dir alias, a new file, a destructured alias, a field of another name) each RED; ` + Object.keys(pins).join(' · ') };
  },
};

const T0 = performance.now(), legMs = {};
const run = async (name, T) => { const t = performance.now(); try { return await LEGS[name](T); } catch (e) { return { ok: false, detail: `threw: ${(e && e.message) || e}` }; } finally { legMs[name] = (legMs[name] || 0) + (performance.now() - t); } };
const CONTROLS = process.env.RESET_DOOR_CONTROLS === '1';
// THE QUEUE's SCENE LEGS ARE HEAVY (r6224 (3), 主开发 r6432 (2)): every leg that runs offerScene (B-9a24 U2a / U2b — the real auto-resume
// and engine through the offer's one queue, most with a red control on a copy) is slow for the fast tier: this whole file read alone and
// quiet on the first machine was 14.2 s (b6742a09d-20261130130823-both). They run in the heavy row test-account-reset-door-controls
// (this file with RESET_DOOR_CONTROLS=1), on this tree first and then on master; this file names them and runs the rest. The set is
// what a leg does, never a list: a new leg that runs the scene is heavy by the same rule.
const QUEUE_LEGS = Object.keys(LEGS).filter((n) => /\bofferScene\(/.test(String(LEGS[n])));
say('this tree');
for (const leg of Object.keys(LEGS)) { if (!CONTROLS && QUEUE_LEGS.includes(leg)) continue; const r = await run(leg, REPO); ok(verdictOf(r.ok), `${leg}: ${r.detail}`); }
if (!CONTROLS) say(`THE QUEUE's SCENE LEGS — ${QUEUE_LEGS.length}, run by the heavy row test-account-reset-door-controls (slow for the fast tier, r6224): ${QUEUE_LEGS.join(' ')}`);
// THE RED TREES COME FROM WHAT THE REPOSITORY HAS (r4): master, always; the lane's rounds 1 and 2 only on its own explicit
// switch (RESET_DOOR_ROUNDS=1 — they are not in any clone but the lane's); a control that cannot run is a COUNTED skip
const ROUNDS = process.env.RESET_DOOR_ROUNDS === '1';
let skipped = 0;
if (!CONTROLS) say(`RED CONTROLS — run by the heavy row test-account-reset-door-controls (this file with RESET_DOOR_CONTROLS=1): master ${BASE}`);
const R5 = ['honest-full', 'guess-and-replace', 'words-r5'];
const R4 = ['twin-refusal', 'old-mark', 'getusage-states', 'words-r4', 'writes-census', 'wiring'];
const R3 = ['view', 'refusal-contradicts', 'rejection-is-a-mark', 'twin-not-measured', 'popup-key', 'same-number', 'claim-lifts-walls', 'lane-read-at', 'words-r3', 'store', 'claims-file', 'refresh-answer', 'wiring'];
// r6466 (b): THE MASTER PASS PROVES NOTHING FOR THESE LEGS — master has no queue, no empty mark and no press door, so each is red there by
// construction (its drain is never seen, or its door is missing) whatever master does; each leg's OWN red control (a copy of this tree
// with one plant) is its red. They are not run on master (each would also wait its whole bound there) and are COUNTED by name.
// r6476: and the queue legs whose red on master is master's burst, not their own subject (the guard, a person's act, a drop at the turn,
// a stop, the cold test): each has its own red at this tree now. wake-paced and move-paced STAY on master: their subject IS the release's
// burst (every gate in one turn, a usage read), the very answer master gives and their own copy gives
const MASTER_PROVES_NOTHING = ['wake-refused-said', 'wake-press-door', 'wake-rearmed', 'wake-drops-holders', 'wake-refused-split', 'wake-press-inflight', 'move-reading', 'wake-guard', 'wake-person', 'wake-drops', 'wake-stop', 'move-person', 'move-cold', 'move-default'];
let notOnMaster = 0;
if (CONTROLS) { notOnMaster = MASTER_PROVES_NOTHING.filter((l) => LEGS[l]).length; say(`NOT RUN ON MASTER ${BASE} — ${notOnMaster} legs whose red there would be by construction or master's burst, not their own subject (no queue, no empty mark, no press door); each one's own copy is its red: ${MASTER_PROVES_NOTHING.filter((l) => LEGS[l]).join(' ')}`); }
for (const [rev, tag, legs] of CONTROLS ? [[BASE, 'base', Object.keys(LEGS).filter((l) => !MASTER_PROVES_NOTHING.includes(l))], [MERGED397, 'merged397', ['one-basis', 'basis-flip']], [K1R1, 'k1r1', ['pool-own']], [REL397, 'rel397', ['claims-file', 'route', 'page-k3', 'wiring']], ...(ROUNDS ? [[ROUND1, 'round1', Object.keys(LEGS).filter((l) => l !== 'unlock')], [ROUND2, 'round2', R3], [ROUND3, 'round3', R4], [ROUND4, 'round4', R5]] : [])] : []) {
  const T = archive(rev, tag);
  say(`RED CONTROLS — ${legs.length} legs on ${rev}${tag === 'merged397' ? ' (the .397 pre-bump tip: the basis decided per call)' : tag === 'k1r1' ? ' (K1 round 1: one basis per connected set of pools)' : tag === 'rel397' ? ' (the 2.369.397 release: the claims store off the writer, the page before K3)' : tag === 'round1' ? ' (round 1: the legs round 2 adds or re-states)' : tag === 'round2' ? ' (round 2: the legs round 3 adds or re-states)' : tag === 'round3' ? ' (round 3: the legs round 4 adds or re-states)' : tag === 'round4' ? ' (round 4: the legs round 5 adds)' : ''}`);
  if (!T) { skipped += legs.length; say(`  SKIP ${legs.length} red controls — ${rev} is not in this clone (a depth-1 checkout): COUNTED, not passed`); continue; }
  for (const leg of legs) { const r = await run(leg, T); ok(!r.ok, `${rev} is RED at ${leg}: ${r.detail}`); }
}
// THE STAMP CARRIES THE LAW (r5): this tree with the refused-window writer made a no-op (a patch this suite carries — a tree
// of symlinks with src/quota-model.js rewritten): the named legs go RED; an anchor no longer in the file is a RED, not a skip
if (CONTROLS) {
  const QMSRC = fs.readFileSync(path.join(REPO, 'src/quota-model.js'), 'utf8'), ANCH = 'function markRefused(set, lanes, at) {\n';
  say('RED CONTROL — the stamp: markRefused made a no-op on this tree (a patch the suite carries)');
  if (ok(QMSRC.split(ANCH).length === 2, 'the patch «markRefused no-op» applies to this tree\'s quota-model.js (its anchor is there once)')) {
    // a COPY of src/ (a symlinked module resolves its requires from its real path, which would load the unpatched file)
    const M = path.join(ROOT, 'patch-m4'); fs.cpSync(path.join(REPO, 'src'), path.join(M, 'src'), { recursive: true });
    fs.writeFileSync(path.join(M, 'src/quota-model.js'), editAnchor(QMSRC, ANCH, ANCH + '  return set;   // the patch: no refusal stamp\n', "src/quota-model.js"));
    for (const f of ['package.json', 'node_modules', 'data', 'server.js']) { try { fs.symlinkSync(path.join(REPO, f), path.join(M, f)); } catch { } }
    for (const leg of ['rejection-is-a-mark', 'twin-refusal', 'guess-and-replace']) { const r = await run(leg, M); ok(!r.ok, `with no refusal stamp ⇒ RED at ${leg}: ${r.detail}`); }
  }
  // THE MERGED PASS'S WRONG SIDES (lane account-reset-door × usage-relearn-stepped): patches of src/server/usage-pool-engine.js
  const ENGSRC = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
  const WRONG = [
    ['no-pass-ids', 'the basis without what the pass compares beyond the membership (the membership\'s basis alone)', "_passCompared.set(poolId, [...new Set(compared.filter((x) => typeof x === 'string' && x))].sort());", '_passCompared.set(poolId, []);', 'switch-basis'],
    ['default-not-compared', 'the default\'s current member left out of what the pass compares', 'passReads = new Map(), compared = [currentId];', 'passReads = new Map(), compared = [];', 'switch-basis'],
    ['no-basis', 'the door without a basis (estimated whatever is still learning)', 'raw = !!(ids.length && usageEstimator.basisRaw && usageEstimator.basisRaw(ids));', 'raw = false;', 'switch-basis'],
    ['verdict-no-pool', 'K1\'s wrong side: the verdict reads with no pool (the .397 tip\'s)', "const read = poolReadCache(a && a.type === 'pooled' ? scope : sessionPoolOf(session));", 'const read = poolReadCache(null);', 'one-basis'],
    ['no-gen', 'a learn that landed is not seen until the memo\'s second is up', 'if (m && m.sig === sig && m.gen === gen && (', 'if (m && m.sig === sig && (', 'basis-flip'],
    ['no-hold', 'the fact not held for the run that read it (the memo\'s second can split one decision)', 'm.gen === gen && (m.run === run ||', 'm.gen === gen && (false ||', 'basis-flip'],
    ['no-kick', 'a flip another reader finds is not decided again', 'if (pass) sayBasisFlip(poolId, raw, true); else setImmediate(() => poolRound(() => redecideOnBasis(poolId, raw)));', 'if (pass) sayBasisFlip(poolId, raw, true);', 'basis-flip'],
    ['kick-unforced', 'the flip\'s pass not forced (the pool\'s 10 s gate swallows it)', '    maybePoolAutoSwitchForPool(pid, { force: true });\n  } catch { }\n}', '    maybePoolAutoSwitchForPool(pid);\n  } catch { }\n}', 'pool-own'],
    ['kick-self', 'a flip the pool\'s own pass finds also schedules a second pass', 'if (pass) sayBasisFlip(poolId, raw, true); else setImmediate(', 'if (pass) { sayBasisFlip(poolId, raw, true); setImmediate(() => redecideOnBasis(poolId, raw)); } else setImmediate(', 'pool-own'],
    ['kick-sync', 'the flip decided inside the reader\'s own run', 'else setImmediate(() => poolRound(() => redecideOnBasis(poolId, raw)));', 'else redecideOnBasis(poolId, raw);', 'pool-own'],
    ['ids-unwatched', 'the memo kept when what the pool compares changed', 'if (m && m.sig === sig && m.gen === gen && (', 'if (m && m.gen === gen && (', 'pool-own'],
    ['only-landing', 'only raw → estimated flips decided again', 'if (m && m.raw !== raw) {', 'if (m && m.raw === true && raw === false) {', 'pool-own'],
    ['no-passgen', 'the loop reuses its reads after a pass started inside it', 'const pr = _passGen === passGen ? passReads.get(sid) : null;', 'const pr = passReads.get(sid);', 'pool-own'],
    ['lanes-outside', 'K3: the lane\'s read-at only top-level (the roster\'s loaders take the readings raw)', 'subscriptionSignedOut: _oauthSignedOut, subscriptionSignedOutCause: _oauthSignedOutCause, accounts: accountsOut,', 'subscriptionSignedOut: _oauthSignedOut, subscriptionSignedOutCause: _oauthSignedOutCause, accounts: viewedAccounts,', 'route', 'src/usage-routes.js'],
    ['claim-session-words', 'K3: a claimed lane says «confirms when a session uses it»', '  if (claimedAt > 0) return t(', '  if (false) return t(', 'page-k3', 'src/lib/usage-source.js'],
    ['not-durable-unsaid', 'K2: a claim not on disk answered as on disk (no code)', "const notDurable = () => res.status(503).json({ ...body, code: 'not-durable', kept: true, error: NOT_DURABLE_WORDS });", 'const notDurable = () => res.json(body);', 'route', 'src/usage-routes.js'],
    ['page-unsaid', 'K2: the page says only «Marked … as reset» over a not-durable answer', "return r && r.code === 'not-durable' ? t('", "return r && r.code === 'never' ? t('", 'route', 'src/lib/account-wall-words.js'],
    ['units-raw', 'K3: the age mark\'s units raw', "return min < 120 ? t('{n}m', { n: min }) : min < 48 * 60 ? t('{n}h', { n: Math.round(min / 60) }) : t('{n}d', { n: Math.round(min / 1440) });", "return min < 120 ? `${min}m` : min < 48 * 60 ? `${Math.round(min / 60)}h` : `${Math.round(min / 1440)}d`;", 'page-k3', 'src/lib/account-wall-words.js'],
    ['borrowed-wait-pressed', '主开发 r7182: a borrowed sign-in\'s 429 kept under the PRESSED row alone (eb9f6370d as lined)', 'const sentKeys = (() => { const s = new Set([String(key), String(tokenKey)]); try { for (const id of app.locals.usageIdentityAccountIds?.(tokenKey) || []) s.add(String(id)); } catch { } return [...s]; })();', 'const sentKeys = [String(key)];', 'borrowed-backoff', 'src/usage-routes.js'],
    ['flip-silent', 'a flip said by nobody', "    console.log(`[pool] ${pid}: ${raw ?", "    if (0) console.log(`[pool] ${pid}: ${raw ?", 'pool-own'],   // B-ae8c (r11972): the pool by its id
    // B-9a24 U1 (主开发 r4778 ruling 1): 'local-copy' RETIRED — its plant (the pass's reader with no claim view) IS the law now (the pool never
    // reads a mark), so it can never turn the engine leg red; that the pass reads THE ONE DOOR stays pinned (the wiring leg's switchPassOnTheDoor)
  ];
  say('RED CONTROLS — the merged switch pass\'s wrong sides (patches the suite carries on a copy of src/)');
  for (const [tag, what, from, to, leg, rel = 'src/server/usage-pool-engine.js'] of WRONG) {
    const SRC = fs.readFileSync(path.join(REPO, rel), 'utf8');
    if (!ok(SRC.split(from).length === 2, `the patch «${tag}» applies to this tree's ${path.basename(rel)} (its anchor is there once)`)) continue;
    const MW = path.join(ROOT, 'patch-' + tag); fs.cpSync(path.join(REPO, 'src'), path.join(MW, 'src'), { recursive: true });
    fs.writeFileSync(path.join(MW, rel), SRC.replace(from, to));
    for (const f of ['package.json', 'node_modules', 'data', 'server.js', 'public', 'scripts']) { try { fs.symlinkSync(path.join(REPO, f), path.join(MW, f)); } catch { } }
    const r = await run(leg, MW); ok(!r.ok, `${what} ⇒ RED at ${leg}: ${r.detail}`);
  }
  // 主开发's mutant on 4ea7d008f: a refusal's mark never overtaken by a newer statement
  const OVR = 'mark: refusedAt != null ? !(statedAt != null && statedAt > refusedAt) : ';
  say('RED CONTROL — a refusal\'s mark never overtaken (`refusedAt != null ? true`), a patch the suite carries');
  if (ok(QMSRC.split(OVR).length === 2, 'the patch «never overtaken» applies to this tree\'s quota-model.js (its anchor is there once)')) {
    const M2 = path.join(ROOT, 'patch-ovr'); fs.cpSync(path.join(REPO, 'src'), path.join(M2, 'src'), { recursive: true });
    fs.writeFileSync(path.join(M2, 'src/quota-model.js'), editAnchor(QMSRC, OVR, 'mark: refusedAt != null ? true : ', "src/quota-model.js"));
    for (const f of ['package.json', 'node_modules', 'data', 'server.js']) { try { fs.symlinkSync(path.join(REPO, f), path.join(M2, f)); } catch { } }
    const r = await run('refusal-then-reading', M2); ok(!r.ok, `a refusal's mark never overtaken ⇒ RED at refusal-then-reading: ${r.detail}`);
  }
}
say(`  [${(performance.now() - T0).toFixed(0)} ms — the slowest legs: ${Object.entries(legMs).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}]`);
say(failed ? `\n${failed} FAILED (${passed} passed${skipped ? `, ${skipped} skipped` : ''}${legSkips ? `, ${legSkips} control(s) SKIPPED: a plant not in force` : ''})` : legSkips ? `\n${passed} passed, ${legSkips} control(s) SKIPPED (a plant not in force) — not ALL PASS${skipped ? `; ${skipped} red controls SKIPPED — not in this clone` : ''}` : `\nALL PASS (${passed}${skipped ? `; ${skipped} red controls SKIPPED — not in this clone` : ''}${notOnMaster ? `; ${notOnMaster} legs not run on master, named above` : ''})`);
process.exit(failed ? 1 : 0);
