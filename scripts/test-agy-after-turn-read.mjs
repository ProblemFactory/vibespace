#!/usr/bin/env node
// ONE USAGE READ AFTER EVERY TURN (the owner's ruling of 2026-12-01, 主开发 r7310 / r7315 — it replaced lane usage-predict's stretch of
// work of 2026-11-14, «一个 agy 账号上的对话结束一轮、且该账号 5 分钟内没有新一轮时，读一次 agy 的 /usage；每账号每 30 分钟最多一次…»).
// The road (src/server/after-turn-read.js) over the REAL door (src/server/cli-usage-door.js) and the REAL accounts store; the CLI is an
// in-process stand-in that records each spawn (argv, HOME, cwd) and answers agy's RECORDED envelope (the measured capture); the clock
// and the owed read's timer are the suite's own — no real agy, no vendor, no wall clock. Each rule with its RED on a patched copy:
//   ① the read count on disk (src/door-reads.js): by caller, per local day, the last run; never a `.json` the scanners read;
//   ② THE EVENT: a turn's end ⇒ ONE read AT ONCE in that account's HOME, counted first; the account KEPT at the turn's start (red: read
//      at its end instead);
//   ③ THE FLOOR: at most one read in five minutes an account — a turn's end inside it arms ONE owed read at the floor's end, replaced by a
//      newer end (red: added — two timers), read once there (red: the floor dropped — two reads in 1.5 min); a person's press is not held;
//   ④ NEVER WHILE A TURN OF THE ACCOUNT RUNS — at the end (red) and at the owed read's time (red);
//   ⑤ NEVER ON A TIMER: 24 h with no turn, a turn's start, the hub's start read nothing (red: a road that arms at the hub's start);
//   ⑥ AN IDLE ACCOUNT is never read; a read since the turn ended leaves nothing owed (red: both checks dropped);
//   ⑦ A RESTART makes no burst: a replayed end arms nothing (red), the floor on disk, a turn running across it is SEEN (law A1);
//   ⑧ nothing to arm — the machine's login, a paired machine's sign-in (red), claude / codex, a harness without the capability (red); an
//      owed read dropped for an account removed or signed out (red), and by the hub's stop (red); the door's own refusals (400 / 403);
//   ⑨ the judge's STOP; ⑩ ONE ROW PER VENDOR; A3 the count first; ⑩b the steady clock (red), a failed read not retried, THE DAY's FENCE
//      (288) said once in the journal and on the row (red: a silent fence); ⑪ the wall's restart re-read; ⑫ the door's red controls;
//   ⑬ the account row's words; ⑭ ONE ROW PER VENDOR at the door; ⑮ the split's two laws; ⑪ an answer not understood is not read again.
// Run: node scripts/test-agy-after-turn-read.mjs
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { scratch, landingWriter } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const Module = require('node:module');
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.error('src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }

const DR = require(path.join(REPO, 'src/door-reads.js'));
const ATR = require(path.join(REPO, 'src/server/after-turn-read.js'));
const SW = require(path.join(REPO, 'src/server/stream-wall.js'));
const DOOR = require(path.join(REPO, 'src/server/cli-usage-door.js'));
const U = require(path.join(REPO, 'src/harnesses/antigravity-usage.js'));
const W = require(path.join(REPO, 'src/usage-cache-write.js'));
const harnesses = require(path.join(REPO, 'src/harnesses'));
/** an in-memory copy of a src module with `from` replaced (every occurrence) — its own requires resolve beside the original */
function mutant(rel, from, to) {
  const file = path.join(REPO, rel), src = read(rel);
  if (!src.includes(from)) throw new Error(`mutant: ${rel} no longer holds ${JSON.stringify(from.slice(0, 60))}`);
  const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(editAnchor(src, from, to, rel, 'join'), file);
  return m.exports;
}
/** …with several replacements, each its own anchor */
function mutantN(rel, pairs) {
  const file = path.join(REPO, rel); let src = read(rel);
  for (const [from, to] of pairs) src = editAnchor(src, from, to, rel);
  const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(src, file);
  return m.exports;
}

// ── the world: a real accounts store, the real door, a recorded CLI, the suite's clocks (wall + steady), timers and count writer ──
const ROOT = scratch('agy-after-turn');
fs.rmSync(ROOT, { recursive: true, force: true });
const MACHINE = path.join(ROOT, 'machine-home'), DATA = path.join(ROOT, 'data'), CACHE = path.join(DATA, 'usage-cache');
for (const d of [MACHINE, CACHE]) fs.mkdirSync(d, { recursive: true });
process.env.HOME = MACHINE;
const AGY = require(path.join(REPO, 'src/harnesses/antigravity.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const am = new AccountManager({ dataDir: DATA });
const mkAcct = (name) => { const a = am.createHomeSubscription('antigravity', { name }); fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(a.id); return a; };
const NAMES = ['Work', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Mut one', 'Mut two', 'Mut three', 'Mut four', 'Mut five', 'Mut six', 'Mut seven', 'Mut eight'];
const [A, B, Cc, D, E5, F6, G7, H8, I9, J10, M1, M2, M3, M4, M5, M6, M7, M8] = NAMES.map(mkAcct);
const FIX = JSON.parse(read('scripts/fixtures/antigravity-usage-1.4.3.json'));
const ANSWERS = {
  reading: { code: 0, out: JSON.stringify(FIX.envelope) + '\n' },
  unread: { code: 0, out: JSON.stringify({ conversation_id: '', status: 'SUCCESS', response: 'stand-in', duration_seconds: 0, num_turns: 0, usage: { input_tokens: 0 } }) + '\n' },   // r5799: a SUCCESS in no pinned shape
  turn: { code: 0, out: JSON.stringify({ conversation_id: 'c-1', status: 'SUCCESS', response: 'stand-in', duration_seconds: 1.2, num_turns: 1, usage: { input_tokens: 100 } }) + '\n' },
  auth: { code: 1, out: JSON.stringify({ conversation_id: '', status: 'ERROR', response: '', error: 'authentication required' }) + '\n', err: "Error: authentication required. Run 'agy' to log in, then retry.\n" },
};
const T0 = Date.parse('2026-11-14T10:00:00.000Z');
const clock = { t: T0, m: 1e6 };   // the wall clock and the steady clock — the suite's own; a «step» moves only the wall
const iso = (ms) => new Date(ms).toISOString();
let usageMode = 'reading', setting = 'manual', agyRow = 'on';   // Claude's row (accounts.onDemandQuotaRefresh) and Antigravity's own (antigravity.autoUsageReads)
const spawned = [];
const fakeSpawn = (cmd, argv, opts) => {
  spawned.push({ cmd, argv, home: opts.env.HOME, bus: opts.env.DBUS_SESSION_BUS_ADDRESS, cwd: opts.cwd, at: clock.t });
  const c = new EventEmitter(); c.stdout = new EventEmitter(); c.stderr = new EventEmitter(); c.stdin = { end() { } }; c.kill = () => { };
  const a = ANSWERS[usageMode];
  setImmediate(() => { if (a.out) c.stdout.emit('data', a.out); if (a.err) c.stderr.emit('data', a.err); c.emit('close', a.code, null); });
  return c;
};
// THE COUNT'S WRITER: the store writer's two verbs (dirty / durable) over the real file — and a switch that makes a write fail
let failWrites = false;
const owed = new Map();
const writer = { dirty(f, o) { owed.set(f, o); }, durable(f) { const o = owed.get(f); if (failWrites || !o) return Promise.resolve(false); fs.writeFileSync(f, o.produce()); return Promise.resolve(true); } };
const logs = [];
const mkDoor = (harnessOf = (id) => harnesses.get(id)) => DOOR.createCliUsageDoor({
  accounts: am, harnessOf, cacheDir: CACHE, spawnImpl: fakeSpawn, countWriter: () => writer, mono: () => clock.m,
  cliCmds: { check: async (be, o) => (be === 'antigravity' && o && o.force === true ? '/stand-in/agy' : null) },
  agentEnv: () => ({ PATH: '/usr/bin' }), setting: (k) => (k === 'antigravity.autoUsageReads' ? agyRow : setting), now: () => clock.t, log: (l) => logs.push(l),
});
let door = mkDoor();
const timers = [];
const setTimer = (fn, ms) => { const h = { fn, ms, at: clock.m, live: true }; timers.push(h); return h; };
const clearTimer = (h) => { if (h) h.live = false; };
/** `ms` pass on BOTH clocks: every quiet wait that ran out (by the steady clock) fires, its read awaited */
async function pass_(ms) {
  clock.t += ms; clock.m += ms;
  for (const h of timers.filter((x) => x.live && x.at + x.ms <= clock.m)) { h.live = false; await h.fn(); }
}
const FLOOR = ATR.FLOOR_MS, MARGIN = ATR.OWED_MARGIN_MS, F = 'src/server/after-turn-read.js';   // MARGIN: 主开发 r7628 (2) — the owed read is armed just past the floor's end
// THE HUB'S CONVERSATIONS: every one it holds (restored ones too) — the road reads «a turn runs» from these
const convs = new Set();
const conversationsOf = (key) => [...convs].filter((s) => String(s._accountId || '') === key);
const mkRoad = (o = {}, mod = ATR) => mod.createAfterTurnRead({ harnessOf: (id) => harnesses.get(id), door, cacheDir: CACHE, accounts: am, now: () => clock.t, bootAt: T0 - 3600e3, setTimer, clearTimer, log: (l) => logs.push(l), conversationsOf, ...o });
const sess = (acct, backend = 'antigravity', more = {}) => { const s = { backend, _accountId: acct ? acct.id : null, _isStreaming: false, ...more }; convs.add(s); return s; };
const start = (road, s) => { s._isStreaming = true; return road.onTurnStart(s, { ts: iso(clock.t), type: 'acp', kind: 'prompt_start', promptId: 'p' }); };
const end = (road, s, at = clock.t) => { s._isStreaming = false; return road.onTurnEnd(s, { ts: iso(at), type: 'acp', kind: 'prompt_end', promptId: 'p', stopReason: 'end_turn', error: null }); };
const runsOf = (acct) => spawned.filter((x) => x.home === acct.dir).length;
const disk = (acct) => W.readCacheObject(CACHE, acct.id);
const today = (acct) => DR.todayOf(DR.readDoorReads(CACHE, acct.id), clock.t);
/** one turn of the conversation: its start, `dur` of work, its end — the end's at-once read awaited */
const turn = async (road, s, dur = 60e3) => { start(road, s); await pass_(dur); const r = end(road, s); if (r && r.read) await r.r; return r; };

console.log('① the read count on disk (src/door-reads.js)');
{
  const dir = path.join(ROOT, 'count');
  fs.mkdirSync(dir, { recursive: true });
  const name = DR.doorReadsSidecarName('agy-1/x');
  ok('the sidecar is `.door-reads-<key>` (unsafe characters folded) and NOT a `.json` the usage-cache scanners read', name === '.door-reads-agy-1_x' && !W.isCacheFileName(name));
  const w1 = await DR.bumpDoorRead(dir, 'k', 'person', T0, { writer }), w2 = await DR.bumpDoorRead(dir, 'k', 'person', T0 + 60e3, { writer }), w3 = await DR.bumpDoorRead(dir, 'k', 'wall', T0 + 120e3, { writer });
  const t = DR.todayOf(DR.readDoorReads(dir, 'k'), T0 + 180e3);
  ok('three runs the same day, each answered DURABLE → by caller (person 2, wall 1, after a stretch 0), total 3, the last run kept', gateOf(w1) && gateOf(w2) && gateOf(w3) && t.person === 2 && t.wall === 1 && t.afterTurn === 0 && t.total === 3 && t.lastAt === T0 + 120e3, JSON.stringify(t));
  DR._forget();
  const t1 = DR.todayOf(DR.readDoorReads(dir, 'k'), T0 + 180e3);
  ok('…memory forgotten (a restart): the FILE says the same — written through the writer, on its own turn', t1.total === 3 && t1.lastAt === T0 + 120e3, JSON.stringify(t1));
  const next = T0 + 86400e3;
  const t2 = DR.todayOf(DR.readDoorReads(dir, 'k'), next);
  ok('…read the NEXT day → zeros (the count is the day\'s), the last run still known', t2.total === 0 && t2.person === 0 && t2.lastAt === T0 + 120e3 && t2.day === DR.dayOf(next) && t2.day !== DR.dayOf(T0), JSON.stringify(t2));
  failWrites = true;
  const bad = await DR.bumpDoorRead(dir, 'k', 'afterTurn', next, { writer });
  failWrites = false;
  ok('a write that FAILS answers false (the door refuses on it)', bad === false);
  const before = DR.todayOf(DR.readDoorReads(dir, 'k'), next).total;
  const thrown = await DR.bumpDoorRead(dir, 'k', 'afterTurn', next, { writer: { dirty() { throw new Error('made: the writer is gone'); }, durable() { return Promise.resolve(true); } }, log: () => { } });
  ok('a writer that THROWS at dirty() is a failed write too: false, and the count rolled back (nothing counted in memory)', thrown === false && DR.todayOf(DR.readDoorReads(dir, 'k'), next).total === before);
  let threw = null; try { await DR.bumpDoorRead(dir, 'k', 'timer', next, { writer }); } catch (e) { threw = e.message; }
  ok('an unknown caller is refused by name (a fourth caller has no row)', verdictOf(/unknown caller "timer"/.test(String(threw))), threw);
  W.writeReading({ cacheDir: dir, key: 'k', set: { ...U.judgeUsageAnswer({ code: 0, stdout: JSON.stringify(FIX.envelope), measuredAt: next + 5e3 }).reading, identity: 'k' }, extras: { backend: 'antigravity' }, source: 'cli-usage', backend: 'antigravity' });
  ok('the account\'s last read = the later of its recorded reading (fetchedAt) and the door\'s last run', DR.lastReadAt(dir, 'k') === next + 5e3 && DR.lastReadAt(dir, 'nobody') === 0);
  const others = harnesses.harnessIds().filter((id) => id !== 'antigravity');   // derived from the registry: a new harness is judged too
  ok(`the descriptor declares it: antigravity's onDemand.afterTurn is true; every other harness (${others.join(', ')}) declares no after-turn read`, harnesses.get('antigravity').quota.onDemand.afterTurn === true && others.length >= 1 && verdictOf(others.every((id) => { const h = harnesses.get(id); return !h || !(h.quota && h.quota.onDemand && h.quota.onDemand.afterTurn); })));
}

console.log('② THE EVENT: a turn ends ⇒ ONE read of THAT account, at once');
{
  const X = mkAcct('Event'), road = mkRoad(), s = sess(X);
  start(road, s);
  await pass_(2 * 60e3);
  const r = end(road, s); if (r && r.read) await r.r;
  const run = spawned.filter((x) => x.home === X.dir);
  ok('the turn\'s end ⇒ EXACTLY ONE spawn of the on-demand argv AT ONCE, in the account\'s own HOME root, its bus disabled — nothing owed', r && r.read === true && r.key === X.id && run.length === 1 && JSON.stringify(run[0].argv) === JSON.stringify(U.USAGE_ARGV) && run[0].bus === 'disabled:' && road.owedAt(X.id) === null, JSON.stringify(run));
  ok('…the reading is written for the account (measured at the read) and counted FIRST: after a turn 1', disk(X)?.fetchedAt === clock.t && disk(X)?.source === 'cli-usage' && today(X).afterTurn === 1 && today(X).total === 1, JSON.stringify(today(X)));
  // THE TURN's ACCOUNT, ONCE: kept at its start, read at its end — a conversation whose account changed mid-turn is read on the START's
  const Y = mkAcct('Kept'), Z = mkAcct('Moved'), s2 = sess(Y);
  start(road, s2); await pass_(60e3); s2._accountId = Z.id;
  const r2 = end(road, s2); if (r2 && r2.read) await r2.r;
  ok('the account kept at the turn\'s START is the one read at its end (the slot law), never a re-read of the session', r2 && r2.key === Y.id && runsOf(Y) === 1 && runsOf(Z) === 0, JSON.stringify(r2 && r2.key));
  const kd = mutant(F, '    const key = kept || keyOf(session);   // a turn whose start this hub did not see resolves at its end\n', '    const key = keyOf(session);\n');
  const Y2 = mkAcct('Kept red'), Z2 = mkAcct('Moved red'), rk = mkRoad({}, kd), s3 = sess(Y2);
  start(rk, s3); await pass_(60e3); s3._accountId = Z2.id;
  const r3 = end(rk, s3); if (r3 && r3.read) await r3.r;
  ok('CONTROL ②: an account read at the END instead reads the account the conversation moved to — not the sign-in its turn used', runsOf(Z2) === 1 && runsOf(Y2) === 0);
}

console.log('③ THE FLOOR: at most one read in five minutes an account — ONE owed read at the floor\'s end, replaced and never added');
{
  const floorScene = async (mod = ATR) => {
    const X = mkAcct('Floor'), mine = [];
    const road = mkRoad({ setTimer: (fn, ms) => { const h = setTimer(fn, ms); mine.push(h); return h; } }, mod), s = sess(X);
    await turn(road, s);
    const t0 = DR.lastReadAt(CACHE, X.id);
    const r2 = await turn(road, s, 90e3);
    const nowRuns = runsOf(X);
    await pass_(60e3); const r3 = end(road, s);   // a third END whose start this hub did not see (a turn across a restart): only the end's own replacement can keep ONE timer — a start would drop it by its own rule
    const live = mine.filter((h) => h.live).length;
    return { X, road, t0, r2, r3, nowRuns, live };
  };
  const a = await floorScene();
  ok('a second turn ends 1.5 min after the read: NO read now — ONE owed read armed at the floor\'s end (the read + 5 min)', a.nowRuns === 1 && a.r2 && a.r2.armed && a.r2.dueAt === a.t0 + FLOOR + MARGIN, JSON.stringify(a.r2));
  ok('…a third turn ends inside the floor: the owed read is REPLACED — ONE timer for the account, never two', runsOf(a.X) === 1 && a.live === 1 && a.road.owedAt(a.X.id) === a.t0 + FLOOR + MARGIN, String(a.live));
  await pass_(a.t0 + FLOOR - clock.t - 1000);
  ok('…a second before the floor\'s end: still nothing', runsOf(a.X) === 1);
  await pass_(1000 + MARGIN);
  ok('…just past the floor\'s end (its margin): EXACTLY ONE read (the owed one), counted after a turn 2, nothing owed after it', runsOf(a.X) === 2 && today(a.X).afterTurn === 2 && a.road.owedAt(a.X.id) === null);
  await pass_(61e3);
  const pr = await door.read(a.X.id, { person: true });
  ok('a PERSON\'s press inside the floor (1 min after the owed read) is neither refused nor delayed by it — the door\'s own minute only', pr && pr.ok === true && runsOf(a.X) === 3, JSON.stringify(pr).slice(0, 120));
  const added = await floorScene(mutant(F, '    drop(key);                            // a newer end REPLACES the owed read, never adds one\n', ''));
  ok('CONTROL ③ (the owed read made twice): without the replacement a newer end ADDS a timer — two for one account', added.live === 2, String(added.live));
  await pass_(FLOOR + 60e3);
  const nf = await floorScene(mutant(F, '    if (floorEnd <= now()) return { read: true, key, r: read(key, endAt) };', '    if (true) return { read: true, key, r: read(key, endAt) };'));
  ok('CONTROL ③ (two reads inside five minutes): without the floor the second turn\'s end reads 1.5 min after the first read', nf.nowRuns === 2, String(nf.nowRuns));
}

console.log('④ NEVER WHILE A TURN OF THE ACCOUNT RUNS');
{
  const busyScene = async (mod = ATR) => {
    const X = mkAcct('Busy'), road = mkRoad({}, mod), s1 = sess(X), s2 = sess(X);
    start(road, s1); start(road, s2);
    await pass_(60e3);
    const e1 = end(road, s1); if (e1 && e1.read) await e1.r;
    const atEnd = runsOf(X);
    await pass_(10 * 60e3);
    const r = end(road, s2); if (r && r.read) await r.r;
    const afterSecond = runsOf(X);
    // the owed read's time comes while another conversation of the account runs, its start never heard
    const r2 = await turn(road, s1, 30e3);
    const unseen = sess(X); unseen._isStreaming = true;
    await pass_(FLOOR);
    const atDue = runsOf(X);
    unseen._isStreaming = false;
    return { e1, atEnd, r, afterSecond, r2, atDue };
  };
  const b = await busyScene();
  ok('the first conversation ends while the second of the account runs: nothing read, nothing owed', b.e1 === null && b.atEnd === 0);
  ok('…the second ends ⇒ ONE read at once', b.r && b.r.read && b.afterSecond === 1);
  ok('the owed read comes due while another conversation of the account runs (its start never heard): NO read — «a turn runs» read from the conversations at that moment', b.r2 && b.r2.armed && b.atDue === 1);
  const rEnd = await busyScene(mutant(F, '    if (busy(key)) return null;           // another turn of the account runs: its own end arms the read\n', ''));
  ok('CONTROL ④ (a read while a turn runs, at the end): without the check, the first end reads while the second turn runs', rEnd.atEnd === 1, String(rEnd.atEnd));
  const rDue = await busyScene(mutant(F, "    if (busy(key)) { log(`[after-turn-read] ${journalWordOf(key)}: its owed read is dropped — a turn of the account runs (that turn's end arms its own)`); return null; }\n", ''));
  ok('CONTROL ④ (a read while a turn runs, at the owed read\'s time): without the check, the owed read reads during the unseen turn', rDue.atDue === 2, String(rDue.atDue));
}

console.log('⑤ NEVER ON A TIMER: no turn\'s end, no read — not a tick, not a start, not the hub\'s start');
{
  const X = mkAcct('No timer'), road = mkRoad(), s = sess(X);
  await turn(road, s);
  const n = spawned.length;
  for (let h = 0; h < 24; h++) await pass_(3600e3);
  ok('nothing is read because time passed: 24 h on the clock with no turn ⇒ no read', spawned.length === n);
  const st = start(road, s);
  ok('a turn START arms nothing (only its end does)', st && st.key === X.id && road.owedAt(X.id) === null);
  end(road, s);
  const H = mkAcct('Hub start'), sh = sess(H);
  ATR.configure({ harnessOf: (id) => harnesses.get(id), door, cacheDir: CACHE, accounts: am, now: () => clock.t, setTimer, clearTimer, log: (l) => logs.push(l), conversationsOf, sessions: [sh] });
  await pass_(FLOOR);
  ok('the hub\'s start (the road configured, its accounts\' conversations at hand) reads nothing and owes nothing', runsOf(H) === 0);
  const cu = mutant(F, 'function configure(deps) { road = createAfterTurnRead(deps); return road; }', "function configure(deps) { road = createAfterTurnRead(deps); for (const s of deps.sessions || []) road.onTurnEnd(s, { ts: new Date(deps.now()).toISOString() }); return road; }");
  const H2 = mkAcct('Hub start red'), sh2 = sess(H2);
  const rc = cu.configure({ harnessOf: (id) => harnesses.get(id), door, cacheDir: CACHE, accounts: am, now: () => clock.t, setTimer, clearTimer, log: (l) => logs.push(l), conversationsOf, sessions: [sh2] });
  void rc; for (let i = 0; i < 400 && runsOf(H2) === 0; i++) await new Promise((res) => setTimeout(res, 5));   // (its run, an event: the account is asked beside the loop first, row B-04b2; the bound only ends a wait that fails)
  ok('CONTROL ⑤ (a read with no turn\'s end): a road that arms at the hub\'s start reads an account no turn ended on', runsOf(H2) === 1, String(runsOf(H2)));
}

console.log('⑥ AN IDLE ACCOUNT is never read; a read since the turn ended leaves nothing owed');
{
  const idleScene = async (mod = ATR) => {
    const X = mkAcct('Idle'), road = mkRoad({}, mod), s = sess(X);
    const never = road.owedAt(X.id) === null && runsOf(X) === 0;
    await turn(road, s);
    const r2 = await turn(road, s, 60e3);
    await pass_(61e3);
    const pr = await door.read(X.id, { person: true });
    await pass_(FLOOR);
    return { never, r2, pr, runs: runsOf(X), t: today(X) };
  };
  const c = await idleScene();
  ok('an account with no turn is never armed or read', c.never);
  ok('a press after the turn\'s end and before its owed read: the owed read reads NOTHING (the account was read since)', c.r2 && c.r2.armed && c.pr && c.pr.ok && c.runs === 2 && c.t.afterTurn === 1, JSON.stringify(c.t));
  const idleRed = await idleScene(mutantN(F, [["    { const last = lastRunOf(key); if (last !== null && last >= endAt) return null; }   // read since the turn ended (a press, a wall — any caller's stamp): nothing owed\n", ''],
    ["    { const since = door && typeof door.sinceLastRunMs === 'function' ? door.sinceLastRunMs(key) : Infinity;\n", "    { const since = Infinity;\n"]]));
  ok('CONTROL ⑥ (an idle account read): without the read-since checks (the stamp\'s, r7628; the steady clock\'s at the fire, r7659 (1)) the account read by the press is read AGAIN by the owed read', idleRed.runs === 3, String(idleRed.runs));
}

console.log('⑦ A RESTART makes no burst: nothing caught up; the floor on disk; a turn running across it is SEEN');
{
  const restartScene = async (mod = ATR) => {
    const X = mkAcct('Restart');
    await turn(mkRoad(), sess(X));
    const last = DR.lastReadAt(CACHE, X.id);
    await pass_(2 * 60e3);
    const boot = clock.t;
    door = mkDoor();   // a new life: the door's steady memory is gone
    const road = mkRoad({ bootAt: boot }, mod), s = sess(X);
    const replay = end(road, s, boot - 60e3); if (replay && replay.read) await replay.r;
    const afterReplay = runsOf(X);
    const r = await turn(road, s, 30e3);
    const atFirst = runsOf(X);
    await pass_(FLOOR);
    return { X, last, replay, afterReplay, r, atFirst, after: runsOf(X) };
  };
  const d = await restartScene();
  ok('the new hub is fed a turn end stamped 1 min BEFORE it started (a replayed record): nothing read, nothing owed', d.replay === null && d.afterReplay === 1);
  ok('…its first LIVE turn end, 2.5 min after the last read: NO burst — ONE owed read at the floor\'s end counted from DISK', !!d.r && d.r.armed === true && d.atFirst === 1 && d.r.dueAt === d.last + FLOOR + MARGIN, JSON.stringify(d.r));
  ok('…and it reads there, once', d.after === 2);
  const dr = await restartScene(mutant(F, '    if (!(endAt >= born)) return null;    // a replayed end (older than this hub): nothing is caught up\n', ''));
  ok('CONTROL ⑦ (a restart\'s burst): without the replay guard a replayed end reads or owes', dr.afterReplay === 2 || (dr.replay && dr.replay.armed === true), JSON.stringify({ n: dr.afterReplay, replay: dr.replay && { armed: dr.replay.armed, read: dr.replay.read } }));
  // A1: a conversation restored RUNNING (its start never seen by this road)
  const Y = mkAcct('Restored'), rr = mkRoad({ bootAt: clock.t });
  const restored = sess(Y, 'antigravity', { _isStreaming: true }), other = sess(Y);
  const a1 = await turn(rr, other);
  ok('A1: another conversation of the account ends while a restored one runs: nothing read, nothing owed', a1 === null && runsOf(Y) === 0 && rr.owedAt(Y.id) === null);
  restored._isStreaming = false;
  const live = rr.onTurnEnd(restored, { ts: iso(clock.t), kind: 'prompt_end' }); if (live && live.read) await live.r;
  ok('…the restored turn ends live (its account resolved at its end) ⇒ ONE read', live && live.read && runsOf(Y) === 1);
}

console.log('⑧ nothing to arm; the owed read dropped for an account removed or signed out; the door\'s own refusals');
{
  const road = mkRoad();
  ok('a conversation on the machine\'s own login (no named account): nothing', end(road, sess(null)) === null);
  ok('a PAIRED MACHINE\'s conversation, even naming an account: nothing (the road\'s own fence)', end(road, sess(B, 'antigravity', { host: 'h-paired' })) === null && road.owedAt(B.id) === null);
  ok('a claude or codex conversation with an account: nothing (no after-turn read declared)', ['claude', 'codex'].every((be) => end(road, { backend: be, _accountId: 'acct-' + be, _isStreaming: false }) === null));
  const fake = { id: 'fake-agy', quota: { ...harnesses.get('antigravity').quota, onDemand: { ...harnesses.get('antigravity').quota.onDemand, afterTurn: undefined } } };
  const hOf = (id) => (id === 'fake-agy' ? fake : harnesses.get(id));
  ok('a harness whose onDemand does NOT declare afterTurn: nothing (the capability row, never a name)', end(mkRoad({ harnessOf: hOf }), { backend: 'fake-agy', _accountId: A.id, _isStreaming: false }) === null);
  const PF = mutant(F, '    if (session.host) return null;   // a paired machine\'s conversation: its login is that machine\'s (the road\'s own fence)\n', '');
  const pfr = end(mkRoad({}, PF), sess(B, 'antigravity', { host: 'h-paired' })); if (pfr && pfr.read) await pfr.r;
  ok('CONTROL ⑧ (a paired machine\'s sign-in read): without the fence its conversation\'s end reaches for a read', pfr !== null);
  const CF = mutant(F, '    return od && od.afterTurn === true ? String(session._accountId) : null;', '    return od ? String(session._accountId) : null;');
  const cfr = end(mkRoad({ harnessOf: hOf }, CF), { backend: 'fake-agy', _accountId: A.id, _isStreaming: false }); if (cfr && cfr.read) await cfr.r;
  ok('CONTROL ⑧ (another harness read): without the capability row a harness that declares no after-turn read reaches for one', cfr !== null);
  const n = spawned.length;
  const dn = await mkDoor((id) => (id === 'antigravity' ? fake : harnesses.get(id))).read(B.id, { afterTurn: true });   // the ACCOUNT's own harness declares no after-turn read
  ok('…and the DOOR refuses an after-turn read the descriptor does not declare (400 no-after-turn-read), nothing spawned', dn.status === 400 && dn.code === 'no-after-turn-read' && spawned.length === n, JSON.stringify(dn));
  const d0 = await door.read(B.id, {}), d1 = await door.read(B.id, { afterTurn: 'yes' });
  ok('…a call that is no known caller is refused 403 (only `afterTurn: true` counts)', d0.status === 403 && d1.status === 403 && spawned.length === n);
  ok('a hub that hands NO conversation list: no turn can be proven over — nothing read, nothing owed', (await turn(mkRoad({ conversationsOf: null }), sess(I9))) === null && runsOf(I9) === 0);
  // the account removed, or signed out, before its owed read's time: dropped (said), never read
  const goneScene = async (accounts, mod = ATR) => {
    const X = mkAcct('Gone'), road = mkRoad({ accounts }, mod), s = sess(X);
    await turn(road, s); const r2 = await turn(road, s, 60e3);
    const n0 = logs.length;
    await pass_(FLOOR);
    return { r2, runs: runsOf(X), said: logs.slice(n0).some((l) => l.includes(X.id) && /its owed read is dropped — the account was (removed|signed out)/.test(l)) };
  };
  const removed = await goneScene({ get: () => null });
  const signedOut = await goneScene({ get: (k) => am.get(k), signinFacts: () => ({ state: 'read', auth: { loggedIn: false } }) });
  ok('an owed read whose account was REMOVED, or SIGNED OUT, before its time: dropped, said, never read', removed.r2 && removed.r2.armed && removed.runs === 1 && removed.said && signedOut.runs === 1 && signedOut.said, JSON.stringify({ removed, signedOut }));
  const GR = mutant(F, "    if (gone) { log(`[after-turn-read] ${journalWordOf(key)}: its owed read is dropped — the account was ${gone}`); return null; }\n", '');
  const goneRed = await goneScene({ get: () => null }, GR);
  ok('CONTROL ⑧ (an owed read of a removed account): without the drop the owed read is READ — the door asked for an account the road was told is gone', goneRed.runs === 2 && !goneRed.said, JSON.stringify(goneRed));
  // THE HUB's STOP (server.js shutdown(), before its settle): every owed read ends with its timer — none comes due while the hub stops
  const stopScene = async (mod = ATR) => {
    const X = mkAcct('Stop'), road = mkRoad({}, mod), s = sess(X);
    await turn(road, s); const r2 = await turn(road, s, 60e3);
    road.stop();
    const owedAfter = road.owedAt(X.id);
    await pass_(FLOOR);
    return { r2, owedAfter, runs: runsOf(X) };
  };
  const hs = await stopScene();
  ok('THE HUB\'s STOP: an owed read armed, then the hub stops ⇒ it ends with its timer — nothing read at the floor\'s end', hs.r2 && hs.r2.armed && hs.owedAfter === null && hs.runs === 1, JSON.stringify(hs));
  const hsRed = await stopScene(mutant(F, '  function stop() { for (const k of [...owed.keys()]) drop(k); }', '  function stop() { }'));
  ok('CONTROL ⑧ (the hub\'s stop): a stop that keeps the owed reads reads at the floor\'s end, after the hub stopped', hsRed.runs === 2, JSON.stringify(hsRed));
}

console.log('⑨ the judge\'s STOP — one stop for every automatic caller; ⑩ the setting; the count first');
{
  usageMode = 'turn';
  const before = fs.existsSync(W.cacheFileFor(CACHE, Cc.id));
  const pr = await door.read(Cc.id, { person: true });
  ok('a PERSON\'s press answered turn-shaped ⇒ nothing written, the door says STOP', gateOf(pr) && pr.code === 'turn-started' && runsOf(Cc) === 1 && fs.existsSync(W.cacheFileFor(CACHE, Cc.id)) === before && verdictOf(door.stoppedWhy(Cc.id)));
  usageMode = 'reading';
  await pass_(FLOOR + 60e3);
  const road = mkRoad(), s = sess(Cc);
  const n0 = logs.length;
  await turn(road, s);
  ok('…a later turn of that account reads NOTHING: the press\'s stop holds every automatic caller, said once', runsOf(Cc) === 1 && logs.slice(n0).filter((l) => /the automatic reads stopped/.test(l)).length === 1, logs.slice(n0).join(' | '));
  const wl = await door.read(Cc.id, { wall: true });
  ok('…and a wall\'s read of it is refused the same (409 stopped); a person may still press', wl.status === 409 && wl.code === 'stopped' && (await door.read(Cc.id, { person: true })).ok === true && runsOf(Cc) === 2);
  // ⑩ ONE ROW PER VENDOR: Claude's row Off stops no Antigravity read; Antigravity's own row Off refuses its automatic reads
  const V0 = mkAcct('Row zero');
  setting = 'off';
  const n1 = logs.length;
  await turn(mkRoad(), sess(V0));
  ok('law 3: Claude\'s row OFF (accounts.onDemandQuotaRefresh = off) stops NO Antigravity read — its after-turn read runs', runsOf(V0) === 1 && !logs.slice(n1).some((l) => /refresh-off/.test(l)), logs.slice(n1).join(' | '));
  setting = 'manual'; agyRow = 'off';
  await pass_(FLOOR + 60e3);
  const n1b = logs.length;
  await turn(mkRoad(), sess(V0));
  ok('…the other way: Antigravity\'s own row OFF (antigravity.autoUsageReads = off) ⇒ the door refuses its after-turn read by name (auto-reads-off), nothing spawned', runsOf(V0) === 1 && logs.slice(n1b).some((l) => /read nothing — the automatic reads are off \(Antigravity CLI's automatic usage reads are off/.test(l)), logs.slice(n1b).join(' | '));
  agyRow = 'on';
  // THE COUNT FIRST, FAIL CLOSED (law A3 b)
  const Bc = mkAcct('Count');
  failWrites = true;
  const n2 = logs.length;
  await turn(mkRoad(), sess(Bc));
  failWrites = false;
  ok('A3: the count\'s write FAILS ⇒ the read is refused by name (count-failed), NOTHING spawned, a log line', runsOf(Bc) === 0 && logs.slice(n2).some((l) => /the read count could not be written — not read \(afterTurn\)/.test(l)) && logs.slice(n2).some((l) => /read nothing \(count-failed/.test(l)), logs.slice(n2).join(' | '));
  await pass_(FLOOR + 60e3);
  await turn(mkRoad(), sess(Bc));
  ok('…the writer heals: the next turn\'s end reads, counted', runsOf(Bc) === 1 && today(Bc).total >= 1);
}

console.log('⑩b the steady clock (law A2); a failed read is not retried; THE DAY\'s FENCE, said');
{
  const X = mkAcct('Steady'), road = mkRoad(), s = sess(X);
  await turn(road, s);
  clock.t += 25 * 60e3;   // the WALL clock steps 25 minutes forward; the steady clock does not
  const r = await turn(road, s, 30e3);
  ok('A2: the wall clock steps 25 min forward after a read — 30 s by the steady clock ⇒ NO read now: ONE owed read at the steady floor\'s end', r && r.armed && runsOf(X) === 1, JSON.stringify(r));
  await pass_(FLOOR);
  ok('…it reads there, once', runsOf(X) === 2);
  const st = mutant(F, '    return Math.max(last + floorMs, steady < floorMs ? now() + (floorMs - steady) : -Infinity);', '    return last + floorMs;');
  const Xs = mkAcct('Steady red'), rs = mkRoad({}, st), ss = sess(Xs);
  await turn(rs, ss); clock.t += 25 * 60e3;
  await turn(rs, ss, 90e3);
  ok('CONTROL ⑩b (A2): without the steady clock a 25-minute wall-clock step lets a second read go 1.5 min after the first', runsOf(Xs) === 2, String(runsOf(Xs)));
  // a failed read is counted and not retried; the next turn's end may try
  const Xf = mkAcct('Failed'), rf = mkRoad(), sf = sess(Xf);
  usageMode = 'auth';
  await turn(rf, sf);
  usageMode = 'reading';
  const nf = runsOf(Xf);
  for (let h = 0; h < 3; h++) await pass_(3600e3);
  ok('a read that FAILS (not signed in) is counted (after a turn 1) and not retried: three hours later still one run', nf === 1 && runsOf(Xf) === 1 && today(Xf).afterTurn === 1);
  await turn(rf, sf);
  ok('…then a turn\'s end: ONE read', runsOf(Xf) === 2);
  // THE DAY's FENCE (主开发 r7315): 288 after-turn reads in a day — the next is refused, SAID once in the journal and on the row
  const fenceScene = async (doorMod) => {
    const Xd = mkAcct('Fence');
    fs.writeFileSync(path.join(CACHE, DR.doorReadsSidecarName(Xd.id)), JSON.stringify({ day: DR.dayOf(clock.t), person: 0, wall: 0, afterTurn: DOOR.AFTER_TURN_DAY_MAX, lastAt: clock.t - 2 * 3600e3, lastBy: 'afterTurn' }));
    DR._forget();
    const dd = doorMod === DOOR ? door : doorMod.createCliUsageDoor({ accounts: am, harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, spawnImpl: fakeSpawn, countWriter: () => writer, mono: () => clock.m,
      cliCmds: { check: async (be, o) => (be === 'antigravity' && o && o.force === true ? '/stand-in/agy' : null) }, agentEnv: () => ({ PATH: '/usr/bin' }), setting: (k) => (k === 'antigravity.autoUsageReads' ? agyRow : setting), now: () => clock.t, log: (l) => logs.push(l) });
    const n0 = logs.length;
    const o1 = await dd.read(Xd.id, { afterTurn: true }), o2 = await dd.read(Xd.id, { afterTurn: true });
    const said = logs.slice(n0).filter((l) => l.includes(Xd.id) && /the automatic reads of this account stopped for today/.test(l)).length;
    const rec = DR.readDoorReads(CACHE, Xd.id);
    await pass_(61e3);
    const pr = await dd.read(Xd.id, { person: true });
    return { o1, o2, said, code: rec && rec.unreadCode, runs: runsOf(Xd), pr };
  };
  const f = await fenceScene(DOOR);
  ok(`THE DAY's FENCE: ${DOOR.AFTER_TURN_DAY_MAX} after-turn reads today ⇒ the next is refused (day-fence), nothing spawned, SAID once in the journal and kept on the account's row (code day-fence); a person's press still reads`,
    DOOR.AFTER_TURN_DAY_MAX === 288 && f.o1.code === 'day-fence' && f.o2.code === 'day-fence' && f.said === 1 && f.code === 'day-fence' && f.pr && f.pr.ok === true && f.runs === 1, JSON.stringify({ o1: f.o1.code, said: f.said, code: f.code, runs: f.runs }));
  const silent = mutant('src/server/cli-usage-door.js', "          if (!fenceSaid.has(day)) { fenceSaid.add(day); log(`[cli-usage] ${be} ${id}: the automatic reads of this account stopped for today", "          if (false) { fenceSaid.add(day); log(`[cli-usage] ${be} ${id}: the automatic reads of this account stopped for today");
  const fs2 = await fenceScene(silent);
  ok('CONTROL ⑩b (a silent fence): a door that refuses without saying it leaves no line and no code on the row', fs2.said === 0 && fs2.code !== 'day-fence', JSON.stringify({ said: fs2.said, code: fs2.code }));
}


console.log('⑪ THE WALL\'S RESTART RE-READ (the research\'s finding), closed by the rule on disk');
{
  const TEXT = 'Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 90h39m34s.';
  const wallAt = clock.t;
  const NOTICE = { ts: iso(wallAt), type: 'acp', kind: 'notice', level: 'error', text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): ' + TEXT, noticeKind: 'agy-error' };
  const wsess = () => ({ backend: 'antigravity', _accountId: E5.id, _spawnModel: 'gemini-4-argon-high' });
  const mkWall = (mod = SW) => mod.createStreamWallRoad({ harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, door, now: () => clock.t, log: (l) => logs.push(l) });
  usageMode = 'auth';   // the one-shot reads NOTHING (not signed in) — so no newer reading beats the replayed wall
  const w0 = runsOf(E5), c0 = today(E5).wall;
  clock.t = wallAt + 50;
  const r1 = mkWall().onRecord(wsess(), NOTICE, { modelOf: () => 'gemini-4-argon-high' });
  await (r1 && r1.oneShot);
  ok('a wall ⇒ its ONE re-check (it read nothing: not signed in), counted on disk (after a usage wall +1)', runsOf(E5) === w0 + 1 && today(E5).wall === c0 + 1, JSON.stringify(today(E5)));
  clock.t = wallAt + 2 * 60e3;
  const r2 = mkWall().onRecord(wsess(), NOTICE, { modelOf: () => 'gemini-4-argon-high' });
  await (r2 && r2.oneShot);
  ok('…the hub restarts (a new road: its ledger forgotten) and the wall is replayed 2 min later ⇒ NO second read', runsOf(E5) === w0 + 1 && (!r2 || r2.oneShot === null), JSON.stringify(r2 && { oneShot: r2.oneShot }));
  const SWm = mutant('src/server/stream-wall.js', '    if (doorReads.lastReadAt(cacheDir, key, { readCacheObject: (_dir, k) => shown(k) }) >= sig.measuredAt) return null;\n', '');
  clock.t = wallAt + 3 * 60e3;
  door = mkDoor();   // a fresh door (its minute's pace is the hub's memory too)
  const r3 = mkWall(SWm).onRecord(wsess(), NOTICE, { modelOf: () => 'gemini-4-argon-high' });
  await (r3 && r3.oneShot);
  ok('CONTROL ⑪: stream-wall WITHOUT the rule on disk, restarted the same way ⇒ a SECOND read (the double read is real; the line closes it)', runsOf(E5) === w0 + 2, String(runsOf(E5)));
  usageMode = 'reading';
}

console.log('⑫ RED CONTROLS of the door: the shared row put back; the count not first')
{
  {
    {
      // CONTROL ⑫law3: the door with the SHARED check put back (Claude's row read for every account, before the vendor's row) —
      // an Antigravity wall read under Claude's row Off is refused, the one switch for two vendors the owner could not read
      const DOORs = mutant('src/server/cli-usage-door.js', "      const h = harnessOf(be) || {};\n", "      const h = harnessOf(be) || {}; { let m0 = 'manual'; try { m0 = setting('accounts.onDemandQuotaRefresh') || 'manual'; } catch { } if (m0 === 'off') return { ok: false, status: 403, code: 'refresh-off', error: 'shared' }; }\n");
      const VC = mkAcct('Row control');
      const ds = DOORs.createCliUsageDoor({ accounts: am, harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, spawnImpl: fakeSpawn, countWriter: () => writer, mono: () => clock.m,
        cliCmds: { check: async () => '/stand-in/agy' }, agentEnv: () => ({ PATH: '/usr/bin' }), setting: (k) => (k === 'antigravity.autoUsageReads' ? 'on' : 'off'), now: () => clock.t, log: (l) => logs.push(l) });
      const rs = await ds.read(VC.id, { wall: true });
      ok('CONTROL ⑫law3: with the shared check put back, Claude\'s row Off refuses an Antigravity wall read (refresh-off) — RED as it must; the shipped door reads it (⑭)', rs.code === 'refresh-off' && runsOf(VC) === 0, JSON.stringify(rs).slice(0, 160));
    }
    const DOORm = mutant('src/server/cli-usage-door.js', '    if (!counted) {', '    if (false) {');
    const dm = DOORm.createCliUsageDoor({ accounts: am, harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, spawnImpl: fakeSpawn, countWriter: () => writer, mono: () => clock.m,
      cliCmds: { check: async () => '/stand-in/agy' }, agentEnv: () => ({ PATH: '/usr/bin' }), setting: () => 'manual', now: () => clock.t, log: (l) => logs.push(l) });
    failWrites = true;
    await dm.read(M6.id, { person: true });
    failWrites = false;
    ok('CONTROL ⑫f (A3): without «count first, fail closed» a read whose count could not be written still spawns', runsOf(M6) === 1, String(runsOf(M6)));
  }
}

console.log('⑬ the account row says the day\'s reads — as text, for every account the door serves');
{
  const MA = await import(path.join(REPO, 'src/lib/manage-agents.js'));
  const KEY = 'Usage read {n}× today: {person} by you · {wall} after a usage wall · {after} after a turn', NOTE = 'usage read {n}× today';
  ok('three reads today ⇒ the line «usage read 3× today», its title «Usage read 3× today: 1 by you · 0 after a usage wall · 2 after a turn»', MA.doorReadsNote({ total: 3 }) === 'usage read 3× today' && MA.doorReadsLine({ total: 3, person: 1, wall: 0, afterTurn: 2 }) === 'Usage read 3× today: 1 by you · 0 after a usage wall · 2 after a turn');
  ok('…none today, or no count ⇒ no words', MA.doorReadsNote({ total: 0 }) === '' && MA.doorReadsLine(null) === '' && MA.doorReadsNote(undefined) === '');
  const zh = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, ja = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  ok('…zh and ja say both, every placeholder kept', gateOf([zh[KEY], ja[KEY]].every((s) => typeof s === 'string' && ['{n}', '{person}', '{wall}', '{after}'].every((p) => s.includes(p)))) && verdictOf([zh[NOTE], ja[NOTE]].every((s) => typeof s === 'string' && s.includes('{n}'))), JSON.stringify([zh[NOTE], ja[NOTE]]));
  const UR = read('src/usage-routes.js'), MAs = read('src/lib/manage-agents.js');
  // THE FAILED-ONLY ACCOUNT, DRIVEN (the closure check's S5): four reads that all fail, through the real door — no reading on disk,
  // the count on disk; the row /api/usage serves (homeAccountEntry, the route's own call) and the row's words
  usageMode = 'auth';
  const dF = mkDoor();
  for (let i = 0; i < 4; i++) { clock.t += 2 * 60e3; clock.m += 2 * 60e3; await dF.read(J10.id, { person: true }); }
  usageMode = 'reading';
  const readsF = DR.todayOf(DR.readDoorReads(CACHE, J10.id), clock.t), rowF = DR.homeAccountEntry(W.readCacheObject(CACHE, J10.id), readsF);
  ok('an account whose four reads all FAILED: no reading on disk, its count is (4), and /api/usage serves it a row — limits [], the count — that says «usage read 4× today»',
    !W.readCacheObject(CACHE, J10.id) && readsF.total === 4 && readsF.person === 4 && gateOf(rowF) && gateOf(Array.isArray(rowF.limits)) && rowF.limits.length === 0 && rowF.reads.total === 4 && MA.doorReadsNote(rowF.reads) === 'usage read 4× today' && verdictOf(/4 by you/.test(MA.doorReadsLine(rowF.reads))), { readsF, rowF });
  ok('…an account neither read nor counted today gets no row; one with a reading gets its limits', DR.homeAccountEntry(null, DR.todayOf(null, clock.t)) === null && DR.homeAccountEntry({ limits: [{ limitId: 'x' }], fetchedAt: 5 }, DR.todayOf(null, clock.t)).limits.length === 1);
  ok('/api/usage builds each on-demand account\'s row through that one helper (doorReads.homeAccountEntry)', gateOf(/const row = doorReads\.homeAccountEntry\(c, reads\);/.test(UR)) && verdictOf(/if \(row\) out\[a\.id\] = row;/.test(UR)));
  ok('…the roster draws the count as TEXT on the identity line (no badge, no colour), its title the split, patched at every poll', gateOf(MAs.includes('<span class="acct-key-tail">${ident}${readsNote(a.id)}</span>')) && gateOf(MAs.includes("document.querySelectorAll('.acct-reads[data-reads-key]')")) && !/acct-reads[^\n]*(badge|color)/.test(MAs));
}

console.log('⑭ ONE ROW PER VENDOR (the owner 2026-11-16: «fable是antigravity吗？») — the door asks the row of the vendor whose account it is');
{
  const tick = (ms) => { clock.t += ms; clock.m += ms; };   // the door's own 60 s pace passes; no road's wait is armed here
  const AGYH = harnesses.get('antigravity');
  const V1 = mkAcct('Row one'), V2 = mkAcct('Row two'), V3 = mkAcct('Row three'), V4 = mkAcct('Row four');
  // (a1) a vendor whose reads answer to an INSTANCE row (quota.readsRow — Claude's accounts.onDemandQuotaRefresh): its Off refuses
  //      at the door, a person's press included («Off (never contact Anthropic)» is a promise; the door is its last fence)
  const claudeRowed = { ...AGYH, label: 'A Claude-row CLI', quota: { ...AGYH.quota, readsRow: 'accounts.onDemandQuotaRefresh' } };
  const dC = mkDoor((id) => (id === 'antigravity' ? claudeRowed : harnesses.get(id)));
  setting = 'off';
  const c1 = await dC.read(V1.id, { person: true }), c2 = await dC.read(V1.id, { wall: true });
  ok('(a) an account whose vendor answers to Claude\'s row: its Off refuses at the door — a person\'s press AND an automatic read (refresh-off), nothing spawned', c1.code === 'refresh-off' && c2.code === 'refresh-off' && runsOf(V1) === 0, JSON.stringify([c1.code, c2.code]));
  setting = 'manual'; agyRow = 'off';
  const c3 = await dC.read(V1.id, { wall: true });
  ok('…law 3 the other way: Antigravity\'s row OFF stops no read of a vendor on Claude\'s row — its wall read runs', c3.ok === true && runsOf(V1) === 1, JSON.stringify(c3).slice(0, 160));
  agyRow = 'on';
  // (a2) an Antigravity account: an automatic read asks antigravity.autoUsageReads; a press asks no row
  setting = 'off';
  const g1 = await door.read(V2.id, { wall: true });
  ok('(a) an Antigravity account under Claude\'s row OFF: its wall read RUNS — Claude\'s row is not its vendor\'s (law 3)', g1.ok === true && runsOf(V2) === 1, JSON.stringify(g1).slice(0, 160));
  setting = 'manual'; agyRow = 'off'; tick(61e3);
  const g2 = await door.read(V2.id, { wall: true }), g3 = await door.read(V2.id, { afterTurn: true });
  ok('…its own row OFF: the wall read and the after-turn read are refused BY NAME (auto-reads-off, the row named), nothing spawned', g2.code === 'auto-reads-off' && g3.code === 'auto-reads-off' && runsOf(V2) === 1 && verdictOf(/antigravity\.autoUsageReads/.test(g2.error || '')), JSON.stringify([g2, g3]).slice(0, 300));
  const g4 = await door.read(V2.id, { person: true });
  ok('…and a PERSON\'s press of it READS (law 5: the ⟳ is the person\'s own act — it asks no row)', g4.ok === true && runsOf(V2) === 2, JSON.stringify(g4).slice(0, 160));
  agyRow = 'on';
  // (a3) a harness that declares an automatic read and has NO row of its own: refused BY NAME — fail closed
  const rowless = { ...AGYH, label: 'A row-less CLI', settings: undefined };
  const dN = mkDoor((id) => (id === 'antigravity' ? rowless : harnesses.get(id)));
  const n1 = await dN.read(V3.id, { wall: true }), n2 = await dN.read(V3.id, { afterTurn: true }), n3 = await dN.read(V3.id, { person: true });
  ok('(a) a harness that declares a wall / after-turn read with NO row of its own: both refused BY NAME (no-auto-reads-row) — no automatic read without a row; a press still reads', n1.code === 'no-auto-reads-row' && n2.code === 'no-auto-reads-row' && gateOf(/A row-less CLI has no row of its own/.test(n1.error || '')) && n3.ok === true && runsOf(V3) === 1, JSON.stringify([n1.code, n2.code, n3.ok]));
  // (a4) the production road: the TYPED accessor asked with the account's own harness id; an accessor that throws reads as off
  const calls = [];
  const dT = DOOR.createCliUsageDoor({ accounts: am, harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, spawnImpl: fakeSpawn, countWriter: () => writer, mono: () => clock.m,
    cliCmds: { check: async () => '/stand-in/agy' }, agentEnv: () => ({ PATH: '/usr/bin' }), setting: () => 'manual', now: () => clock.t, log: (l) => logs.push(l),
    harnessSetting: (id, k) => { calls.push(id + '.' + k); if (calls.length > 1) throw new Error('unreadable'); return 'off'; } });
  const t1 = await dT.read(V4.id, { wall: true }), t2 = await dT.read(V4.id, { afterTurn: true });
  ok('(a) the door asks harnessSetting(<the account\'s harness>, autoUsageReads): off ⇒ refused; an accessor that THROWS reads as off (fail closed)', calls.join() === 'antigravity.autoUsageReads,antigravity.autoUsageReads' && t1.code === 'auto-reads-off' && t2.code === 'auto-reads-off' && runsOf(V4) === 0, JSON.stringify({ calls, t1: t1.code, t2: t2.code }));
  // the rows themselves
  const row = (AGYH.settings.rows || []).find((r) => r.key === 'autoUsageReads');
  ok('the row: antigravity.autoUsageReads in Antigravity\'s own table — on / off, default on, a server row (the door)', AGYH.settings.prefix === 'antigravity' && !!row && row.type === 'enum' && row.default === 'on' && JSON.stringify(row.options.map((o) => o.value)) === '["on","off"]' && row.apply.kind === 'server', JSON.stringify(row));
  ok('…and Claude\'s descriptor names the row its reads answer to (quota.readsRow — the door reads it, never a literal harness id)', harnesses.get('claude').quota.readsRow === 'accounts.onDemandQuotaRefresh' && !AGYH.quota.readsRow);
  // law 3 by census: the door names neither row's key; no reader of Claude's row names Antigravity's
  const DOORSRC = read('src/server/cli-usage-door.js').replace(/\/\/[^\n]*/g, '');
  const CLAUDE_READERS = ['src/lib/usage-meter.js', 'src/lib/manage-agents.js', 'src/usage-routes.js', 'src/server/auto-cli-loop.js', 'src/server/usage-pool-engine.js'];
  ok('law 3 by census: the door\'s code names no row key (it asks the vendor\'s: quota.readsRow, or its own table\'s autoUsageReads) and none of Claude\'s readers names Antigravity\'s row', !/accounts\.onDemandQuotaRefresh/.test(DOORSRC) && gateOf(/h\.quota\.readsRow/.test(DOORSRC)) && verdictOf(CLAUDE_READERS.every((f) => !/autoUsageReads/.test(read(f)))), CLAUDE_READERS.filter((f) => /autoUsageReads/.test(read(f))));
  // law 4: the migration — THROUGH the live settings store (read / patch: src/routes/persistence.js, the one writer of settings.json)
  const MIG = require(path.join(REPO, 'src/server/migrations.js'));
  const store = (doc) => { const st = { doc: { ...doc }, patches: [] }; return { st, read: () => st.doc, patch: (q) => { st.patches.push(q); st.doc = { ...st.doc, ...q }; } }; };
  const s1 = store({ 'accounts.onDemandQuotaRefresh': 'off', 'chat.x': 1 }), r1 = MIG.agyReadsFollowClaudeOff(s1), r1b = MIG.agyReadsFollowClaudeOff(s1);
  const s2 = store({ 'accounts.onDemandQuotaRefresh': 'auto' }), r2 = MIG.agyReadsFollowClaudeOff(s2);
  const s3 = store({ 'accounts.onDemandQuotaRefresh': 'off', 'antigravity.autoUsageReads': 'on' }), r3 = MIG.agyReadsFollowClaudeOff(s3);
  const s5 = store({}), r5 = MIG.agyReadsFollowClaudeOff(s5);
  let r4 = null; try { MIG.agyReadsFollowClaudeOff(null); } catch (e) { r4 = e.message; }
  ok('law 4, the migration: Claude\'s row Off ⇒ ONE patch, antigravity.autoUsageReads = off, nothing else touched; a second run patches nothing', r1.changed === true && JSON.stringify(s1.st.patches) === '[{"antigravity.autoUsageReads":"off"}]' && s1.st.doc['chat.x'] === 1 && r1b.changed === false, JSON.stringify([r1, r1b, s1.st.patches]));
  ok('…Claude\'s row not Off (or never set) ⇒ no patch (the default on stands); a value of its own is never overwritten; no live store ⇒ it FAILS by name (the runner retries at the next boot) — the registry row asks the disk first: nothing to do there ⇒ done, quietly', !r2.changed && !s2.st.patches.length && !r5.changed && !s5.st.patches.length && !r3.changed && !s3.st.patches.length && verdictOf(/no live settings store/.test(String(r4))), JSON.stringify([r2.why, r3.why, r5.why, r4]));
  const MIGSRC = read('src/server/migrations.js'), SRV = read('server.js');
  ok('…it is a row of the instance\'s one-shot registry (run once under the ledger; its note and its report are the journal lines), handed the live settings store by server.js',
    MIG.AGY_READS_MIGRATION_ID === '2026-11-agy-reads-follow-claude-off' && gateOf(/id: AGY_READS_MIGRATION_ID,\s*\n\s*note: "ONE ROW PER VENDOR/.test(MIGSRC)) && gateOf(MIGSRC.includes("const rep = agyReadsFollowClaudeOff(st);")) && gateOf(MIGSRC.includes("if (!st && !peek('settings.json', (d) => d['accounts.onDemandQuotaRefresh'] === 'off' && d['antigravity.autoUsageReads'] === undefined))"))
    && gateOf(/usageHistory = null, settings = null,/.test(MIGSRC)) && verdictOf(SRV.includes('settings: { read: () => persistenceRouter.readSettings(), patch: (p) => persistenceRouter.patchSettingsNow(p) }')));
}

console.log('⑮ THE SPLIT\'S TWO LAWS (主开发\'s bounded check U1 + U2, 2026-11-16) — what a press reads is said; an Off the person chose survives a dropped key');
{
  const tick = (ms) => { clock.t += ms; clock.m += ms; };
  const HCS = require(path.join(REPO, 'src/server/harness-config-sync.js'));
  const MIG = require(path.join(REPO, 'src/server/migrations.js'));
  const HSP = require.resolve(path.join(REPO, 'src/harness-settings.js'));
  const KEY = 'antigravity.autoUsageReads', CLAUDE = 'accounts.onDemandQuotaRefresh';
  // a door over a settings DOCUMENT, read as the hub reads it: serverSetting = the raw stored value (server.js), harnessSetting =
  // the typed accessor over it (harness-config-sync accessorsFor); `typed: false` = the door's own fallback (no accessor handed)
  const docDoor = (getDoc, { doorMod = DOOR, hcs = HCS, typed = true } = {}) => {
    const serverSetting = (k) => (getDoc() || {})[k];
    const { harnessSetting } = hcs.accessorsFor({ serverSetting, harnesses });
    return doorMod.createCliUsageDoor({ accounts: am, harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, spawnImpl: fakeSpawn, countWriter: () => writer, mono: () => clock.m,
      cliCmds: { check: async (be, o) => (be === 'antigravity' && o && o.force === true ? '/stand-in/agy' : null) },
      agentEnv: () => ({ PATH: '/usr/bin' }), setting: serverSetting, ...(typed ? { harnessSetting } : {}), now: () => clock.t, log: (l) => logs.push(l) });
  };
  const store = (doc) => { const st = { doc: { ...doc } }; return { st, read: () => st.doc, patch: (q) => { st.doc = { ...st.doc, ...q }; } }; };
  const countOf = (acct, c) => DR.todayOf(DR.readDoorReads(CACHE, acct.id), clock.t)[c];
  const brief = (x) => JSON.stringify(x, (k, v) => (k === 'error' && typeof v === 'string' ? v.slice(0, 120) : v)).slice(0, 420);

  // ── U1: A CHANGE OF WHAT IS READ IS SAID, AND PINNED. Before the split, a Re-check on an Antigravity account under the shared
  //    row's Off was REFUSED (403 refresh-off); after it, the press READS — the new row governs the automatic reads only
  const s1 = store({ [CLAUDE]: 'off' }); MIG.agyReadsFollowClaudeOff(s1);
  const press = async (acct, doorMod = DOOR) => {
    const d = docDoor(() => s1.st.doc, { doorMod }); const r0 = runsOf(acct), p0 = countOf(acct, 'person');
    const a1 = await d.read(acct.id, { person: true }), a2 = await d.read(acct.id, { person: true });
    tick(61e3); const a3 = await d.read(acct.id, { wall: true });
    return { a1, a2, a3, runs: runsOf(acct) - r0, counted: countOf(acct, 'person') - p0 };
  };
  const law1 = (x) => x.a1.ok === true && x.a2.code === 'throttled' && x.a3.code === 'auto-reads-off' && x.runs === 1 && x.counted === 1;
  const p1 = await press(mkAcct('Press one'));
  ok('U1: an instance migrated from the shared row\'s Off (Claude\'s row Off, antigravity.autoUsageReads = off): a person\'s Re-check on an Antigravity account READS — once (one spawn), counted (today\'s person count +1), paced as any press (a second press in the minute: 429 throttled); the row still refuses the wall read',
    s1.st.doc[KEY] === 'off' && verdictOf(law1(p1)), brief(p1));
  const DOORF = 'src/server/cli-usage-door.js';
  const pm1 = await press(mkAcct('Press two'), mutant(DOORF, "} else if (caller !== 'person') {", '} else {'));
  const pm2 = await press(mkAcct('Press three'), mutant(DOORF, "if (h.quota && typeof h.quota.readsRow === 'string') {\n        let mode = 'manual'; try { mode = setting(h.quota.readsRow) || 'manual'; } catch { }",
    "if (true) {\n        let mode = 'manual'; try { mode = setting('accounts.onDemandQuotaRefresh') || 'manual'; } catch { }"));
  ok('RED (U1): the door whose row governs a press too ⇒ the press is refused (auto-reads-off); the door of the old law (Claude\'s row for every vendor) ⇒ refused (refresh-off) — nothing spawned, nothing counted',
    !law1(pm1) && pm1.a1.code === 'auto-reads-off' && pm1.runs === 0 && pm1.counted === 0 && !law1(pm2) && pm2.a1.code === 'refresh-off' && pm2.runs === 0 && pm2.counted === 0, brief([pm1.a1, pm2.a1]));
  // the words say it: the door's and the after-turn module's header comments, and the three changelogs
  const DOORSRC_ALL = read(DOORF), ATRSRC = read('src/server/after-turn-read.js');
  const CL = ['CHANGELOG.md', 'CHANGELOG.zh.md', 'CHANGELOG.ja.md'].map((f) => { const s = read(f); const i = s.indexOf('\n## 2.369.412'); const j = s.indexOf('\n## ', i + 5); return i < 0 ? '' : s.slice(i, j < 0 ? undefined : j); });
  ok('U1 said: the door\'s header says a Re-check on an Antigravity account READS while Claude\'s row is Off and was refused before the split (403 refresh-off), and that Claude declares no on-demand reading (the readsRow branch a fence); the after-turn header names the vendor\'s own row; no header promises «never under accounts.onDemandQuotaRefresh = off»',
    gateOf(/a Re-check on an Antigravity\n\/\/ account READS while Claude's row is Off — once, counted, paced as any press; before the split that press was refused\n\/\/ \(403 refresh-off\)/.test(DOORSRC_ALL)) && gateOf(/Claude declares no\n\/\/ on-demand reading today, so that branch is a fence for a later one/.test(DOORSRC_ALL))
      && gateOf(/the vendor's own row antigravity\.autoUsageReads — Off refuses\n\/\/ this read and the wall's, never a person's Re-check/.test(ATRSRC)) && ![DOORSRC_ALL, ATRSRC].some((s) => /never under `accounts\.onDemandQuotaRefresh = off`|`accounts\.onDemandQuotaRefresh = off`, the judge/.test(s)));
  ok('U1 said to the person: each of the three changelogs\' 2.369.412 sections says, in the screen\'s words, that Re-check on an Antigravity account now reads even while Claude usage refresh is Off, which refused it before',
    gateOf(/Re-check on an Antigravity account now reads its usage even while Claude usage refresh is Off \(that press was refused before\)/.test(CL[0])) && gateOf(/Antigravity 账号的「重新检查」现在即使在 Claude 用量刷新为「关闭」时也会读取用量（以前这一按会被拒绝）/.test(CL[1]))
      && verdictOf(/Antigravity アカウントの「再チェック」は、Claude の使用量の更新が「オフ」でも読み取ります（以前は拒否されていました）/.test(CL[2])), JSON.stringify(CL.map((s) => s.length)));

  // ── U2: AN OFF THE PERSON CHOSE SURVIVES EVERY ROAD THAT CAN DROP A KEY — the rule holds at the READ
  const reads = async (acct, getDoc, o = {}) => {
    const d = docDoor(getDoc, o); const r0 = runsOf(acct);
    const w = await d.read(acct.id, { wall: true }); tick(61e3); const t = await d.read(acct.id, { afterTurn: true }); tick(61e3);
    return { w, t, runs: runsOf(acct) - r0 };
  };
  const law2 = (x) => x.w.code === 'auto-reads-off' && x.t.code === 'auto-reads-off' && x.runs === 0 && /holds no value of its own, and accounts\.onDemandQuotaRefresh is off/.test(x.w.error);
  // readRow without its follow (src/harness-settings.js) — the door and the typed accessor compiled over it; the cache restored after
  const withoutFollow = async (fn) => {
    const keep = require.cache[HSP].exports;
    require.cache[HSP].exports = mutant('src/harness-settings.js', 'if (raw === null || raw === undefined) { const u = unsetValue(row, read);', 'if (false) { const u = unsetValue(row, read);');
    try { return await fn({ doorMod: mutant(DOORF, "require('../harness-settings.js')", "require('../harness-settings.js')"), hcs: mutant('src/server/harness-config-sync.js', "require('../harness-settings')", "require('../harness-settings')") }); }
    finally { require.cache[HSP].exports = keep; }
  };
  // (a) the key erased after the migration — a tab open from before the restart saves its whole settings, this row not among them
  const s2 = store({ [CLAUDE]: 'off', 'chat.x': 1 }); MIG.agyReadsFollowClaudeOff(s2);
  const tabSave = { ...s2.st.doc }; delete tabSave[KEY]; s2.st.doc = tabSave;
  const e1 = await reads(mkAcct('Erased one'), () => s2.st.doc), e2 = await reads(mkAcct('Erased two'), () => s2.st.doc, { typed: false });
  ok('U2 (a): the key ERASED after the migration with Claude\'s Off stored (a tab from before the restart saved its whole settings): the wall read and the after-turn read are refused — through the typed accessor and through the door\'s own fallback — and the refusal says the row holds no value and follows Claude\'s Off',
    !(KEY in s2.st.doc) && s2.st.doc[CLAUDE] === 'off' && gateOf(law2(e1)) && verdictOf(law2(e2)), brief([e1.w, e2.t]));
  const em = await withoutFollow((o) => reads(mkAcct('Erased three'), () => s2.st.doc, o));
  ok('RED (U2 a): readRow without its follow ⇒ the erased key reads as the default «Automatically» — the wall read and the after-turn read RUN', em.w.ok === true && em.t.ok === true && em.runs === 2, brief(em));
  // (b) the import of a config exported before the split — the real settings store (src/routes/persistence.js) and its import route
  const PDIR = path.join(ROOT, 'persist'); fs.mkdirSync(PDIR, { recursive: true });
  const P = require(path.join(REPO, 'src/routes/persistence.js'));
  P.setup({ writer: landingWriter(), dataDir: PDIR, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
  const route = (method, p) => P.router.stack.find((x) => x.route && x.route.path === p && x.route.methods[method]).route.stack[0].handle;
  P.router.patchSettings({ [CLAUDE]: 'off' });
  const migr = MIG.agyReadsFollowClaudeOff({ read: () => P.router.readSettings(), patch: (q) => P.router.patchSettingsNow(q) });
  const wasOff = P.router.readSettings()[KEY];
  let impCode = 200, impOut = null; const res = { headersSent: false, status(c) { impCode = c; return res; }, json(o) { impOut = o; return res; }, setHeader() { } };
  route('post', '/api/config/import')({ headers: {}, query: {}, body: { file: { app: 'vibespace-config', sections: { settings: { [CLAUDE]: 'off', 'chat.x': 2 } } }, sections: ['settings'] } }, res);
  const afterImp = P.router.readSettings();
  const i1 = await reads(mkAcct('Import one'), () => P.router.readSettings());
  ok('U2 (b): the import of a config exported before the split replaces the settings whole — the row\'s Off is gone from the file, Claude\'s Off came back with the import — and the wall read and the after-turn read are refused',
    migr.changed === true && wasOff === 'off' && impCode === 200 && !(KEY in afterImp) && afterImp[CLAUDE] === 'off' && afterImp['chat.x'] === 2 && verdictOf(law2(i1)), brief({ impCode, impOut, i1 }));
  const im = await withoutFollow((o) => reads(mkAcct('Import two'), () => P.router.readSettings(), o));
  ok('RED (U2 b): readRow without its follow ⇒ after the import both automatic reads RUN', im.w.ok === true && im.t.ok === true && im.runs === 2, brief(im));
  // (c) a person who chose «Automatically» by hand keeps it: the settings store (src/lib/settings.js — what the Settings window
  //     saves) keeps this row's default as a VALUE (storeDefault), so the hub tells the person's own On from an absent key
  const keepLS = globalThis.localStorage; globalThis.localStorage = { getItem: () => null, setItem() { } };
  const { pathToFileURL } = await import('node:url');
  const esm = async (pairs) => {
    let src = read('src/lib/settings.js');
    for (const [a, b] of [["from './settings-schema.js'", `from '${pathToFileURL(path.join(REPO, 'src/lib/settings-schema.js')).href}'`], ["from '../harness-settings.js'", `from '${pathToFileURL(path.join(REPO, 'src/harness-settings.js')).href}'`], ...pairs]) {
      if (!src.includes(a)) throw new Error(`esm mutant: src/lib/settings.js no longer holds ${JSON.stringify(a.slice(0, 60))}`);
      src = src.split(a).join(b);
    }
    return (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))).SettingsManager;
  };
  const pick = async (SM) => {
    const sm = new SM(); sm._values = { [CLAUDE]: 'off', [KEY]: 'off' };   // as loaded after the migration
    const seen = []; sm.on(KEY, (v) => seen.push(v));
    sm.set(KEY, 'on'); clearTimeout(sm._saveTimer); sm._saveTimer = null;
    const saved = sm.toJSON(); const r = await reads(mkAcct('Pick ' + (++pickN)), () => saved);
    const fresh = new SM(); fresh._values = { [CLAUDE]: 'off' };   // a row nobody set: the window shows what the hub reads
    const shownUnset = fresh.get(KEY); const redraw = []; fresh.on(KEY, (v, was) => redraw.push([was, v]));
    fresh.set(CLAUDE, 'manual'); clearTimeout(fresh._saveTimer); fresh._saveTimer = null;
    return { saved: saved[KEY], shown: sm.get(KEY), seen, wall: r.w.ok === true, after: r.t.ok === true, runs: r.runs, shownUnset, shownUnsetAfter: fresh.get(KEY), redraw };
  };
  let pickN = 0;
  const SM0 = (await import(path.join(REPO, 'src/lib/settings.js'))).SettingsManager;
  const k1 = await pick(SM0);
  const law2c = (x) => x.saved === 'on' && x.shown === 'on' && x.wall && x.after && x.runs === 2;
  ok('U2 (c): a person who picks «Automatically» by hand while Claude\'s row is Off keeps it — the store keeps \'on\' as a value (storeDefault), the window shows it, the hub reads on: the wall read and the after-turn read RUN',
    gateOf(law2c(k1)) && JSON.stringify(k1.seen) === '["on"]', brief(k1));
  ok('…and a row nobody set shows what the hub reads: Claude\'s Off ⇒ «Only when I press Re-check»; Claude\'s row turned to Manual ⇒ the row redraws to «Automatically» (its follower notified)',
    k1.shownUnset === 'off' && k1.shownUnsetAfter === 'on' && JSON.stringify(k1.redraw) === '[["off","on"]]', brief(k1));
  const km = await pick(await esm([['(!schema.storeDefault && JSON.stringify(value)', '(JSON.stringify(value)']]));
  ok('RED (U2 c): the store without storeDefault drops the person\'s own «Automatically» as «the default» ⇒ the key is absent, it follows Claude\'s Off, and both automatic reads are refused — the person\'s choice lost',
    !law2c(km) && km.saved === undefined && km.shown === 'off' && !km.wall && !km.after && km.runs === 0, brief(km));
  const kg = await pick(await esm([['const u = schema.unsetFollows ? unsetValue(schema, (p) => this.get(p)) : undefined;', 'const u = undefined;']]));
  ok('RED (U2 c, the window): get() without the follow shows «Automatically» for a row nobody set under Claude\'s Off — a row that says what is not read', kg.shownUnset === 'on' && kg.redraw.length === 0, brief(kg));
  globalThis.localStorage = keepLS;
  // the rule's declaration: a row with unsetFollows must keep its default as a value — checkTable refuses it otherwise, by name
  const HS = require(HSP); const AGYT = harnesses.get('antigravity').settings;
  const rowU = AGYT.rows.find((r) => r.key === 'autoUsageReads');
  const errsOf = (rows) => HS.checkTable({ ...AGYT, rows }).filter((e) => /storeDefault|unsetFollows/.test(e));
  ok('…the row declares both (storeDefault, unsetFollows → Claude\'s row Off ⇒ off), and checkTable refuses an unsetFollows without storeDefault — by name',
    rowU.storeDefault === true && JSON.stringify(rowU.unsetFollows) === JSON.stringify({ setting: CLAUDE, when: 'off', value: 'off' }) && errsOf(AGYT.rows).length === 0
      && verdictOf(errsOf(AGYT.rows.map((r) => (r === rowU ? { ...r, storeDefault: undefined } : r))).some((e) => /needs storeDefault: true/.test(e))), JSON.stringify(errsOf(AGYT.rows.map((r) => (r === rowU ? { ...r, storeDefault: undefined } : r)))));
}

console.log('⑪ AN ANSWER NOT UNDERSTOOD (主开发 r5799 law 2): the next turns read nothing, said once — by the door');
{
  usageMode = 'unread';
  const U11 = mkAcct('Unread stretch');
  const road = mkRoad(), s = sess(U11);
  await pass_(FLOOR + 60e3);
  const n0 = logs.length;
  await turn(road, s);
  await pass_(FLOOR + 60e3);
  await turn(road, s);
  await pass_(FLOOR + 60e3);
  await turn(road, s);
  const mine = logs.slice(n0).filter((l) => l.includes(U11.id));
  ok('three turns of an account whose first read was not understood: agy ran ONCE (the release read three times); the stop said ONCE — the door\'s line, the road adds none', runsOf(U11) === 1 && door.stoppedWhy(U11.id) && mine.filter((l) => /not understood|stopped|read nothing/.test(l)).length === 1 && mine.some((l) => /until the hub restarts/.test(l)), mine.join(' | '));
  usageMode = 'reading';
}

console.log('⑯ 主开发 r7628 — the owed read whose timer fires early is MADE; its margin; no file at a turn\'s end; an unread stamp; a start drops it');
{
  // (1) (2) (3) A RUNTIME TIMER FIRES A FEW MS EARLY: the owed read is still made (armed MARGIN past the floor's end) — in one life (the steady
  // clock binding) and after a restart (the wall clock from the disk's record); RED: the unit as lined (armed AT the floor's end, its fire
  // re-judging the floor strictly)
  const early = (fn, ms) => setTimer(fn, ms - 1);   // the stand-in fires ONE millisecond before its time, on both clocks
  const lifeScene = async (mod = ATR) => {
    const X = mkAcct('Early'), road = mkRoad({ setTimer: early }, mod), s = sess(X);
    await turn(road, s);
    const r2 = await turn(road, s, 90e3);
    const owedAt = road.owedAt(X.id);
    if (owedAt != null) await pass_(owedAt - 1 - clock.t);
    return { armed: !!(r2 && r2.armed), owedAt, runs: runsOf(X) };
  };
  const restartScene = async (mod = ATR) => {
    const X = mkAcct('Early restart'), s = sess(X);
    await turn(mkRoad({}, mod), s);
    door = mkDoor(); DR._forget();   // a new life: the door's steady memory AND the record's memory are gone; the floor is the disk's record alone (r7659 (6))
    const road2 = mkRoad({ setTimer: early }, mod);
    const r2 = await turn(road2, s, 150e3);
    const owedAt = road2.owedAt(X.id);
    if (owedAt != null) await pass_(owedAt - 1 - clock.t);
    return { armed: !!(r2 && r2.armed), owedAt, runs: runsOf(X) };
  };
  const L1 = await lifeScene(), R1 = await restartScene();
  ok('(r7628 (1)–(3)) a timer that fires ONE ms early still MAKES the owed read — in one life (the steady clock) and after a restart (the wall clock from the disk)', L1.armed && L1.runs === 2 && R1.armed && R1.runs === 2, JSON.stringify({ L1, R1 }));
  const lined = mutantN(F, [["    const dueAt = floorEnd + OWED_MARGIN_MS;   // 主开发 r7628 (2): past the floor's end, never at it\n", "    const dueAt = floorEnd;\n"],
    ["    return read(key, w.endAt);\n", "    if (floorEndOf(key) > now()) return null;\n    return read(key, w.endAt);\n"]]);   // stale-pins: kept — the RED plants back the unit as lined (armed at the floor's end, the strict re-judgement)
  const L1r = await lifeScene(lined), R1r = await restartScene(lined);
  ok('CONTROL ⑯ (r7628 MUST): as lined — armed AT the floor\'s end and re-judged strictly at the fire — an early fire drops the owed read silently, in both scenes', L1r.runs === 1 && R1r.runs === 1, JSON.stringify({ L1r, R1r }));
  ok(`(r7628 (2)) the owed read is armed ${MARGIN} ms PAST the floor's end — two automatic reads are never closer than the floor`, MARGIN > 0 && MARGIN <= 5000 && L1.owedAt != null && R1.owedAt != null);
  // (4) NO FILE AT A TURN's END ONCE WARM: the floor comes from the door's own record in memory, never the usage cache file
  const fileScene = async (mod = ATR) => {
    const X = mkAcct('No file'), road = mkRoad({}, mod), s = sess(X);
    await turn(road, s);   // warm: its record read once, its first read made
    const realRead = fs.readFileSync; let reads = 0;
    fs.readFileSync = function (f, ...a) { if (String(f).startsWith(CACHE)) reads++; return realRead.call(this, f, ...a); };
    let r2 = null;
    try { start(road, s); await pass_(60e3); r2 = end(road, s); } finally { fs.readFileSync = realRead; }
    road.stop();
    return { reads, armed: !!(r2 && r2.armed) };
  };
  const nf = await fileScene();
  ok('(r7628 (4)) a turn\'s end reads NO file of the data folder once warm — the floor is the door\'s own record in memory (count 0)', nf.armed && nf.reads === 0, JSON.stringify(nf));
  const nfr = await fileScene(mutant(F, '    const last = lastRunOf(key) || 0;\n', '    const last = doorReads.lastReadAt(cacheDir, key, usageWrite);\n'));   // stale-pins: kept — the RED plants back the unit's synchronous read of the usage cache file
  ok('CONTROL ⑯ (r7628 (4)): the floor read from the usage cache file (as lined) reads the data folder at every turn\'s end', nfr.reads >= 1, JSON.stringify(nfr));
  // (5) AN UNREAD STAMP IS «NOT READ»: the automatic read is refused by name, said once; a missing record is «none yet»; a press still reads
  const stampScene = async (doorFor = () => door) => {
    const U = mkAcct('Unread stamp'), s = sess(U);
    fs.writeFileSync(path.join(CACHE, DR.doorReadsSidecarName(U.id)), '{torn');
    const d = doorFor();
    const road = mkRoad({ door: d });
    const n0 = logs.length;
    await turn(road, s); await pass_(FLOOR + MARGIN + 1000); await turn(road, s);
    const autoRuns = runsOf(U), said = logs.slice(n0).filter((l) => /the count of this account's reads could not be read/.test(l)).length;
    const pr = await d.read(U.id, { person: true });
    return { autoRuns, said, press: !!(pr && pr.ok), after: runsOf(U) };
  };
  const st = await stampScene();
  const M = mkAcct('Missing stamp'), sm = sess(M); fs.rmSync(path.join(CACHE, DR.doorReadsSidecarName(M.id)), { force: true });
  await turn(mkRoad(), sm);
  ok('(r7628 (5)) a door-reads record that cannot be read refuses the AUTOMATIC reads by name (stamp-unread), said ONCE over two turns; a person\'s press still reads (and writes it again); a MISSING record is «none yet» (read)', st.autoRuns === 0 && st.said === 1 && st.press && st.after === 1 && runsOf(M) === 1, JSON.stringify({ st, missing: runsOf(M) }));
  const DORED = mutant('src/server/cli-usage-door.js', "      if (caller !== 'person') { const ur = typeof doorReads.unreadOf === 'function' ? doorReads.unreadOf(cacheDir, id) : null; if (ur) {", "      if (false) { const ur = null; if (ur) {");
  const str = await stampScene(() => DORED.createCliUsageDoor({ accounts: am, harnessOf: (id) => harnesses.get(id), cacheDir: CACHE, spawnImpl: fakeSpawn, countWriter: () => writer, mono: () => clock.m,
    cliCmds: { check: async (be, o) => (be === 'antigravity' && o && o.force === true ? '/stand-in/agy' : null) }, agentEnv: () => ({ PATH: '/usr/bin' }), setting: (k) => (k === 'antigravity.autoUsageReads' ? agyRow : setting), now: () => clock.t, log: (l) => logs.push(l) }));
  ok('CONTROL ⑯ (r7628 (5)): without it an unread stamp counts as none — the automatic read runs on an unknown floor and an unknown day\'s count', str.autoRuns >= 1, JSON.stringify(str));
  // (if cheap) A TURN's START DROPS THE OWED READ — its own leg and red (the busy check at the fire hid its removal)
  const startScene = (mod = ATR) => { const X = mkAcct('Start drops'), road = mkRoad({}, mod), s = sess(X); return (async () => { await turn(road, s); const r2 = await turn(road, s, 60e3); start(road, s); const after = road.owedAt(X.id); end(road, s); road.stop(); return { armed: !!(r2 && r2.armed), after }; })(); };
  const sd = await startScene();
  ok('(r7628) a turn of the account STARTING drops its owed read (that turn\'s own end arms its read)', sd.armed && sd.after === null, JSON.stringify(sd));
  const sdr = await startScene(mutant(F, '    turnOf.set(session, key);\n    drop(key);\n', '    turnOf.set(session, key);\n'));
  ok('CONTROL ⑯: a start that keeps the owed read leaves it armed while the turn runs', sdr.armed && sdr.after !== null, JSON.stringify(sdr));
}

console.log('⑰ 主开发 r7659 — the floor at the fire on the steady clock; the day\'s fence leaves whole; an unread record\'s bounded retry; the cold install');
{
  // (1) A WALL CLOCK STEPPED BACK between the arming and a press: the press's stamp (by the wall) lands BEFORE the turn's end, but the
  // door's steady memory places it INSIDE the floor at the fire — nothing is owed (said); RED: the fire without the steady check reads again.
  // The numbers: the first read at T1 (a turn's end); a second turn of 90 s ends at T1 + 90 s inside the floor (owed armed, due ~211 s on);
  // 30 s later the wall steps back 45 s and a press runs at wall T1 + 75 s — past the door's 60 s pace (its own wall clock), its stamp
  // T1 + 75 s before the end; the owed read fires 185 s (steady) after the press
  const stepScene = async (mod = ATR) => {
    const X = mkAcct('Step back'), road = mkRoad({}, mod), s = sess(X);
    await turn(road, s);                       // read at once
    const r2 = await turn(road, s, 90e3);      // inside the floor: ONE owed read armed
    await pass_(30e3);
    clock.t -= 45e3;                           // the WALL clock steps back 45 s, past the turn's end (the steady clock does not)
    const n0 = logs.length;
    const pr = await door.read(X.id, { person: true });
    await pass_(185e3);                        // the owed read's time (steady) passes: it fires 185 s after the press, inside the floor
    road.stop();
    clock.t += 45e3;                           // the wall clock back where the other scenes expect it
    return { armed: !!(r2 && r2.armed), press: !!(pr && pr.ok), runs: runsOf(X), said: logs.slice(n0).some((l) => /owed read is dropped — the account was read \d+ s ago by the door's steady clock/.test(l)) };
  };
  const sb = await stepScene();
  ok('(r7659 (1)) the wall clock stepped BACK between the arming and a press: at the fire the door\'s steady memory places the press inside the floor — nothing is owed, said in the journal (2 runs: the first read, the press)', sb.armed && sb.press && sb.runs === 2 && sb.said, JSON.stringify(sb));
  const sbr = await stepScene(mutant(F, "      if (since < floorMs) { log(", "      if (false) { log("));
  ok('CONTROL ⑰ (r7659 (1)): the fire without the steady check reads AGAIN seconds after the press (two requests inside the floor)', sbr.runs === 3, JSON.stringify(sbr));
  ok(`(r7659 (1)) the margin's numbers: the owed read is armed ${MARGIN} ms past the floor's end, so a timer up to ${MARGIN - 1} ms early still finds the last run ≥ the floor (${FLOOR} ms) old — ⑯'s one-ms-early fire still reads`, MARGIN === 1000 && FLOOR === 300000);
  // (2) THE DAY's FENCE LEAVES WHOLE on another day: its mark AND its time (the row would say «answered in a shape that cannot be read»)
  const fence = { day: DR.dayOf(T0), person: 0, wall: 0, afterTurn: 288, lastAt: T0, unreadAt: T0 - 60e3, unreadCode: 'day-fence' };
  const sameDay = DR.todayOf(fence, T0 + 60e3), nextDay = DR.todayOf(fence, T0 + 86400e3), unp = DR.todayOf({ ...fence, unreadCode: 'unparsed' }, T0 + 86400e3);
  ok('(r7659 (2)) the day\'s fence on its own day: its mark and its time; on another day NEITHER (an idle account\'s row says nothing old); a mark not understood stays across days (law 3)',
    sameDay.unreadCode === 'day-fence' && sameDay.unreadAt === T0 - 60e3 && nextDay.unreadCode === null && nextDay.unreadAt === null && unp.unreadCode === 'unparsed' && unp.unreadAt === T0 - 60e3, JSON.stringify({ sameDay, nextDay, unp }));
  const DRF = mutant('src/door-reads.js', "unreadAt: (!fenceGone && rec && Number(rec.unreadAt) > 0", "unreadAt: (rec && Number(rec.unreadAt) > 0");   // stale-pins: kept — the RED plants back the time kept without its mark
  const nf2 = DRF.todayOf(fence, T0 + 86400e3);
  ok('CONTROL ⑰ (r7659 (2)): the time kept without its mark — the row fills the cause with «unparsed» the day after a fence', nf2.unreadAt === T0 - 60e3 && nf2.unreadCode === null, JSON.stringify(nf2));
  // (3) AN UNREAD RECORD's RETRY IS BOUNDED: read again at most once in UNREAD_RETRY_MS (an /api/usage ask inside it reads nothing); a run of
  // the door (force: a person's press) reads it now; past the bound a turn's end heals it without a person
  const boundScene = (M) => {
    const K = 'bound-' + Math.random().toString(36).slice(2, 8), fK = path.join(CACHE, M.doorReadsSidecarName(K));
    fs.writeFileSync(fK, '{torn');
    const realRead = fs.readFileSync; let n = 0; const at = [];
    fs.readFileSync = function (f, ...a) { if (String(f) === fK) n++; return realRead.call(this, f, ...a); };
    try {
      const u1 = M.unreadOf(CACHE, K, { nowMs: T0 }); at.push(n);
      M.unreadOf(CACHE, K, { nowMs: T0 + 1000 }); M.readDoorReads(CACHE, K, { nowMs: T0 + 2000 }); at.push(n);
      M.readDoorReads(CACHE, K, { force: true, nowMs: T0 + 3000 }); at.push(n);
      const R = M.UNREAD_RETRY_MS || 300000;
      const u3 = M.unreadOf(CACHE, K, { nowMs: T0 + 3000 + R - 1 }); at.push(n);
      fs.writeFileSync(fK, JSON.stringify({ day: M.dayOf(T0), person: 1, wall: 0, afterTurn: 0, lastAt: T0 }));   // the file heals
      const u4 = M.unreadOf(CACHE, K, { nowMs: T0 + 3000 + R }); at.push(n);
      return { at, u1: !!u1, u3: !!u3, u4: !!u4, healed: (M.readDoorReads(CACHE, K) || {}).lastAt === T0 };
    } finally { fs.readFileSync = realRead; }
  };
  const bd = boundScene(DR);
  ok('(r7659 (3)) an unread record is read ONCE, not again inside the bound (an ask of the turn\'s end or of /api/usage reads nothing), at once by a run of the door, and past the bound again — healed without a person',
    bd.u1 && bd.at.join() === '1,1,2,2,3' && bd.u3 && !bd.u4 && bd.healed, JSON.stringify(bd));
  const bdr = boundScene(mutant('src/door-reads.js', "  { const u = unread.get(f); if (u && !force && nowMs - u.triedAt < UNREAD_RETRY_MS) return null; }", "  {}"));
  ok('CONTROL ⑰ (r7659 (3)): without the bound the failing file is read at EVERY ask (the route\'s, the turn\'s end\'s)', bdr.at[1] >= 3, JSON.stringify(bdr));
  // (5) THE COLD INSTALL: an account read by a build that kept no door record (its reading on disk, no record) — the first turn's end after the
  // update judges the floor by the usage cache's own time (read once), never at once inside that read's floor
  const coldScene = async (mod = ATR) => {
    const X = mkAcct('Cold install'), s = sess(X);
    await door.read(X.id, { person: true });   // the reading, made by the door…
    fs.rmSync(path.join(CACHE, DR.doorReadsSidecarName(X.id)), { force: true });   // …on a build that kept no record of the run
    DR._forget(); door = mkDoor();             // the update: a new life
    await pass_(120e3);
    const road = mkRoad({}, mod);
    const r = await turn(road, s, 60e3);       // its first turn's end, three minutes after that reading
    road.stop();
    return { armed: !!(r && r.armed), runs: runsOf(X) };
  };
  const cd = await coldScene();
  ok('(r7659 (5)) an install coming from a build without the door\'s record: the first turn\'s end three minutes after a reading ARMS the owed read (the floor from the cache\'s own time) — never a read inside that reading\'s floor', cd.armed && cd.runs === 1, JSON.stringify(cd));
  const cdr = await coldScene(mutant(F, "    if (!cold.has(key)) {", "    if (cold.set(key, 0)) { } else if (!cold.has(key)) {"));
  ok('CONTROL ⑰ (r7659 (5)): without the fallback the first turn\'s end reads at once, inside that reading\'s floor', cdr.runs === 2, JSON.stringify(cdr));
  // (B-54e3 U1b, round 553 (a)) THE WIRED ROAD: in the hub that time is the SHOWN reading's (`shownOf`: memory, never the disk), and its «nothing» is two
  // things — no reading, or not read just now. Accounts with no record of the door; every ask of the door is counted by its second (a stand-in door that
  // writes no record). «Not read now» waits the whole floor from the first turn's end that found it so: whatever time the file holds, it is not later than that
  const wired = async (mod = ATR) => {
    const one = async (word, says, ends, steady = false) => {   // `steady`: the door's own clock knows the runs it made, as the real one does
      const X = mkAcct('Wired ' + word), s = sess(X), at0 = clock.t, asked = [];
      const stand = { read: async () => { asked.push((clock.t - at0) / 1000); return { ok: false, code: 'stand-in' }; }, sinceLastRunMs: () => (steady && asked.length ? clock.t - at0 - asked[asked.length - 1] * 1000 : Infinity), stoppedWhy: () => null };
      const road = mkRoad({ door: stand, shownOf: (k, o) => { const v = says((clock.t - at0) / 1000); return v === 'unread' ? (o && o.orUnread ? W.UNREAD_READING : null) : v === null ? null : { fetchedAt: at0 + v * 1000 }; } }, mod);
      for (let i = 0; i < ends; i++) await turn(road, s, 60e3);   // turns of a minute, one after another
      const due = road.owedAt(X.id); if (due) await pass_(due - clock.t);
      road.stop(); return asked.join();
    };
    return { unread: await one('unread', () => 'unread', 1), told: await one('told', (t) => (t <= 60 ? 'unread' : -120), 2), none: await one('none', (t) => (t <= 60 ? null : 90), 2), older: await one('older', () => -600, 1), recent: await one('recent', () => 30, 1), busy: await one('busy', () => 'unread', 10, true), gone: await one('gone', (t) => (t <= 60 ? 'unread' : null), 2) };
  };
  const FL = FLOOR / 1000, MG = MARGIN / 1000, wd = await wired(), expected = { unread: String(60 + FL + MG), told: String(-120 + FL + MG), none: `60,${90 + FL + MG}`, older: '60', recent: String(30 + FL + MG), busy: `${60 + FL},${60 + 2 * FL + MG}`, gone: String(60 + FL + MG) };
  ok('(round 553) the wired road, the door\'s asks by their second: a reading not read now is waited for a whole floor from the first turn\'s end that found it so, and an account in steady use (a turn a minute, ten of them) is read at that floor\'s end; told by the next turn\'s end, its own time counts; a next end that finds no reading leaves the floor begun standing; no reading at all, or an older one, is asked for at once', JSON.stringify(wd) === JSON.stringify(expected), JSON.stringify({ wd, expected }));
  const wdn = await wired(mutant(F, "      if (r === usageWrite.UNREAD_READING) return { at: null, untold: true };\n", '')), wdk = await wired(mutant(F, "      if (!(at > 0)) return { at: 0 };\n", ''));
  ok('CONTROL ⑰ (round 553): «not read now» taken for «never read» asks the vendor at the turn\'s end; a nothing that is KEPT asks again at the next one, inside the floor of the reading made meanwhile', wdn.unread === '60' && wdk.none === '60,120' && wdk.unread === expected.unread, JSON.stringify({ wdn, wdk }));
  const wdm = await wired(mutant(F, 'if (!untoldAt.has(key)) untoldAt.set(key, now());', 'untoldAt.set(key, now());'));
  const wdg = await wired(mutant(F, '} else if (l.at > 0) untoldAt.delete(key);', '} else untoldAt.delete(key);'));
  ok('CONTROL ⑰ (round 553): a floor dropped by any answer that is not «not read now» asks the vendor at the next turn\'s end that finds no reading', wdg.gone === '120' && wdg.told === expected.told, JSON.stringify(wdg));
  ok('CONTROL ⑰ (round 553): a floor counted anew from each turn\'s end is never reached while the turns go on: the ten minutes bring no read, only their last end\'s owed one', wdm.busy === String(600 + FL + MG) && wdm.unread === expected.unread, JSON.stringify(wdm));
}

console.log('⑯ A MOVE YIELDS THE READ (B-4373 slice 1a, 主开发 r10992 Q3 / r11128 M4): while a move off or onto an account RUNS, no usage read of it runs — the road\'s and the door\'s own default fences, against a real judge holding a move');
{
  const CHm = require(path.join(REPO, 'src/server/conversation-holders.js'));
  const CMm = require(path.join(REPO, 'src/server/conversation-move.js'));
  const moveData = path.join(ROOT, 'move-data'); fs.mkdirSync(moveData, { recursive: true });
  CHm.configure({ dataDir: moveData, writer: null, log: { log() { }, warn() { }, error() { } } });
  const X = mkAcct('Moving off'), Y = mkAcct('Moving onto');
  let release = null; const gate = new Promise((r) => { release = r; });
  let asked = false;
  const J = CMm.configure({ dataDir: moveData, accounts: am, activeSessions: new Map(), log: { log() { }, warn() { }, error() { } },
    heldNow: async () => ({ accountId: X.id }), inFlight: () => false, keptOf: async () => null, follow: async () => true, stat: async () => ({}),
    run: async () => { asked = true; await gate; return { started: true, code: 0, stdout: JSON.stringify({ ok: false, code: 'side-file', said: 'a file beside its database', under: 'none' }) + '\n' }; } });
  const moving = J.move({ backend: 'antigravity', id: 'f0f0f0f0-0000-4000-8000-000000000001', to: Y.id });
  for (let i = 0; i < 200 && !asked; i++) await new Promise((r) => setImmediate(r));
  ok('a move of a conversation off X RUNS (its check is in flight): the judge names X and Y as running', asked === true && J.runningWith(X.id) === true && J.runningWith(Y.id) === true);
  door = mkDoor();   // the door with its DEFAULT fence (the judge's runningWith)
  const road = mkRoad(), s = sess(X);
  const before = runsOf(X);
  await turn(road, s);
  await pass_(FLOOR + MARGIN + 60e3);   // any read owed by that turn falls due
  ok('while the move runs, NO usage read of X ran — the owed read yields (or the door refuses it by name), nothing is read across a move', runsOf(X) === before, { runs: runsOf(X) - before, said: logs.slice(-4) });
  const refused = await door.read(X.id, { person: true });
  ok('…a person\'s read of X is refused by name while the move runs (account-moving)', !!refused && refused.code === 'account-moving', refused);
  release(); await moving;
  ok('the move ended (refused by its check): the fence lifts with it — runningWith names neither account', J.runningWith(X.id) === false && J.runningWith(Y.id) === false);
}

console.log('THE WRITER\'s RETURNED WORDS NEVER REACH A JOURNAL LINE RAW (主开发 r12994 / r12999): a turn\'s read whose write was refused');
{
  // a key that holds an address; the door's write refused with the writer's own malformed answer, whose why holds the RAW key (record
  // 4083) — the door hands its journal words beside the person's error (cli-usage-door.js), and the road's line prints the words
  const ADDR = 'someone@example.test', SEEN = /example\.test|someone[@_]/;
  const mal = { ok: false, why: `refusing to write ${ADDR}: the producer's limit set is malformed`, errors: ['limits[0].window.kind must be a known kind'] };
  const refusedDoor = { stoppedWhy: () => null, read: async () => ({ ok: false, status: 500, code: 'write-refused', error: mal.why, words: W.refusalWords(mal, ADDR) }) };
  const road = mkRoad({ door: refusedDoor });
  const s = { backend: 'antigravity', _accountId: ADDR, _isStreaming: false }; convs.add(s);
  const n0 = logs.length;
  const r = end(road, s);
  const a = r && r.read ? await r.r : null;
  convs.delete(s);
  const l = logs.slice(n0);
  ok('r12999 a turn\'s read of an account whose key holds an address, its write refused: the line prints the door\'s journal words and the account as its journal word — the address (or its file spelling) in no journal line',
    !!a && a.code === 'write-refused' && l.some((x) => /^\[after-turn-read\] email:…: read nothing \(write-refused: an account: not written — the producer's limit set is malformed/.test(x)) && !l.some((x) => SEEN.test(x)), { r: r && { read: r.read, armed: r.armed }, code: a && a.code, l });
  // 主开发 r13008 (3): THE READ THROWS a storage error quoting the reading file's path (the key's file spelling) — the «failed» line
  // prints its code, never its message
  const throwingDoor = { stoppedWhy: () => null, read: async () => { throw Object.assign(new Error(`ENOENT: no such file or directory, open '<the cache folder>/${W.cacheFileName(ADDR)}'`), { code: 'ENOENT' }); } };
  const road2 = mkRoad({ door: throwingDoor });
  const s2 = { backend: 'antigravity', _accountId: ADDR, _isStreaming: false }; convs.add(s2);
  const n1 = logs.length;
  const r2 = end(road2, s2);
  const a2 = r2 && r2.read ? await r2.r : 'no read';
  convs.delete(s2);
  const l2 = logs.slice(n1);
  ok('r13008 (3) a turn\'s read that THROWS a storage error quoting the file\'s path: the «failed» line prints its code (ENOENT), the account as its journal word — the file spelling in no journal line',
    a2 === null && l2.some((x) => /^\[after-turn-read\] email:…: failed: ENOENT$/.test(x)) && !l2.some((x) => SEEN.test(x)), { r: r2 && { read: r2.read, armed: r2.armed }, l: l2 });
}

fs.rmSync(ROOT, { recursive: true, force: true });
console.log(fail ? `${pass} passed, ${fail} failed` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
