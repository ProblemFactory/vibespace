#!/usr/bin/env node
// test-hold-end-landing — B-0621 (主开发 r12864; row B-574d, lane lg-store-writes): A USAGE HOLD's END RIDES THE FOR-YOU LIST's LANDING.
// The ledger-shape notice's flushed() answered the store writer's SYNCHRONOUS flush while the hub served (the loop waited on the
// writer's thread); it answers a PROMISE of «on disk» now — the list's own landing (persisted(), its one bound). A PROMISE IS TRUTHY:
// every reader of the notice's answer in src/usage-hold-road.js awaits it and acts on TRUE alone. FAST, in process: the REAL
// UsageHistory over a ledger folder of the suite's own (made-up rows; the whole-law suite's seams — a 64 KiB shape bound, a 4 KiB
// hold: 48 rows of a machine ⇒ 15 held + 33 dropped), the notice's answer a promise THE LEG settles (never a clock), or the REAL
// notice over a REAL For-you list. Every red below is judged by what had STARTED when the answer was handed (the end's job, the
// read-back's unlink) or by what the disk holds once every road settled — never by a time.
//   ① THE READERS: the end's answer a promise of false, of a truthy value that is not true, a rejected one — the hold KEPT (its set
//      file on disk, `unsaid`, nothing of its end started while the landing flew); a promise of true — the hold ENDS (one retire).
//      RED (the release's reading: anything but false is said): the end starts at once on a promise of false — its count on no disk
//   ①b A SYNCHRONOUS ANSWER (主开发 r12877) is said only when it is TRUE or NOTHING AT ALL (a listener with nothing to land): false, a word,
//      a number, null, an object that is no promise — the hold KEPT. RED (the «anything but false» reading): a word ends the hold
//   ② A HOLD ENDING TWICE: two asks in flight (the older's TRUE retires nothing, the newest's — one retire), or a second end asked after
//      the retire: ONE retire. RED (no `ended` guard): two — its set file written again with a second retired mark after it was removed
//   ③ DROPPED AND RESUMED AGAIN before the landing (the month out of shape again, rows held again while the answer flew): NO retire
//      at that landing — the new episode keeps its hold; the next resume ends it, one retire in all. RED (an end that reads nothing of
//      a hold that came back — the rows-arrived guard and the re-pause guard both gone): the hold retired under a live pause
//   ④ THE HUB's STOP inside the wait: the landing never reaches the dead life — the set file stays; the next start reads it back,
//      says its count and removes it only once THAT landing answered TRUE. RED (the release's reading): the end starts before it
//   ⑤ THE MACHINE's NEXT INGEST after a refused landing: tried again (the paced retry, said), the landing true — the hold ends, one
//      retire. RED (the release's reading): the refused landing already ended the hold
//   ⑥ AN OLDER GENERATION's SET read back at a start (src/usage-hold-road.js _dropStale): its count said, its file removed only after
//      the notice's landing answered TRUE. RED (the base's reading there, «=== false»): the file's unlink is called while it flies
//   ⑦ THE NOTICE (the real src/server/ledger-shape-notice.js over a real For-you list on the real store writer): a hold's end — the
//      notice's answer is a promise, NO synchronous flush is made, and when the set file is removed the list's FILE already holds the
//      count; the list held unread ⇒ false, said; not landed in its bound ⇒ false, said — the hold kept both times. RED (the base's
//      flushed(): the writer's flushSync): a synchronous answer and a flush on the main thread
//   ③a / ③b EACH GUARD ITS OWN RED (r12898 (3)): the month paused again with NOTHING held (re-sent rows the ledger holds) — RED the
//      re-pause guard alone gone; rows entering the hold before the pause is recorded — RED the rows-arrived guard alone gone
//   ③c THE NEWEST ASK ALONE RETIRES (r12898 (1)): landing 1 pending, the month paused again, more rows dropped, drained, resumed —
//      landing 2 asked; landing 1 answers TRUE: no retire; (a) landing 2 false — kept, unsaid; (b) the hub's stop before it — the next
//      start says the WHOLE count. RED (no newest-ask check): retired on landing 1 — the count told short
//   ③d THE ASK RETOLD INSIDE THE END JOB (r12949): landing 1 TRUE while the last drain step runs; its job, queued behind the step,
//      finds the second episode's newer ask and does nothing — (a) landing 2 false: the whole count kept; (b) the hub's stop: the next
//      start tells it. RED (the ask read at the entry alone, 96297a776): the queued job retires — the count told short
//   ③e an older FALSE after a newer TRUE retired the hold: nothing brought back (r12949 (c))
//   ⑦b SAID ONCE A CAUSE (r12898 (5)): three answers while the list is held unread — one line; the landing — one «on disk again»; RED
//      (a line at every answer): three
//   ⑦c a thrown cause by its code, else its name — never its message (r12926); RED the message
//   ⑧ THE ONE LISTENER, PINNED (r12898 (4)), a census: one shape listener in the product, and on a dropped or a resumed event it
//      answers a VALUE on every road (its kinds' branches, sayDropped, flushed). RED a forgotten return; RED a second listener
// Run: node scripts/test-hold-end-landing.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker, gateOf, verdictOf } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
import * as acorn from 'acorn';
const { require, REPO, MUT, T, waitFor, srcOf, close } = world('hold-end-landing');
const { ok, report } = checker();

const HR_REL = 'src/usage-hold-road.js', HR_SRC = srcOf(HR_REL);
const N_REL = 'src/server/ledger-shape-notice.js', N_SRC = srcOf(N_REL);
const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
const LSN = require(path.join(REPO, N_REL));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));

const KiB = 1024, GiB = 1024 * 1024 * KiB;
const T0 = Date.UTC(2026, 9, 22, 23, 0, 0, 195), SHARD = 'events-2026-10.ndjson', NOV = 800000, HOST = 'host-x';
const row = (i, host = 'host-m') => JSON.stringify({ rid: `h:${host}:req_${String(i).padStart(8, '0')}`, ts: T0 + i * 1000, sid: 'sid-' + (i % 7), be: 'claude', model: 'claude-opus-5-5', acct: host, atype: 'host', aname: 'M', mode: null, host, cwd: '/srv/work/app', origin: 'main', i: 10 + (i % 5), cw5: 1, cw1: 0, cr: 5000, o: 300, tier: null });
const remote = (i) => JSON.stringify({ rid: 'req_' + String(i).padStart(8, '0'), ts: T0 + i * 1000, sid: 'sid-' + (i % 7), model: 'claude-opus-5-5', cwd: '/srv/work/app', origin: 'main', i: 10, cw5: 1, cw1: 0, cr: 5000, o: 300, tier: null });
const lines = (ids) => ids.map((i) => remote(i)).join('\n') + '\n';
const OCT48 = Array.from({ length: 48 }, (_, k) => 9300 + k);

// the product's own lines HEARD while a scene runs (the hold road says much) — kept for the legs that read one
const REAL = { log: console.log, warn: console.warn }; let heard = [];
const quietly = async (fn) => { console.log = (...a) => heard.push(a.map(String).join(' ')); console.warn = (...a) => heard.push(a.map(String).join(' ')); try { return await fn(); } finally { console.log = REAL.log; console.warn = REAL.warn; } };

/** a data folder with a 400-row October shard (≈ 100 KB: out of shape under the 64 KiB seam) */
const folderOf = (tag) => {
  const d = path.join(T, tag); fs.mkdirSync(path.join(d, 'usage-history'), { recursive: true });
  fs.writeFileSync(path.join(d, 'usage-history', SHARD), Array.from({ length: 400 }, (_, i) => row(i)).join('\n') + '\n');
  return { d, heldDir: path.join(d, 'usage-history', '_held') };
};
/** one hub life over the folder (the whole-law suite's seams; the dedup never runs) */
const life = (F, { inShape = false } = {}) => {
  const uh = new UsageHistory({ dataDir: F.d, homeDir: path.join(F.d, 'home') });
  uh.shapeMaxBytes = inShape ? 2 * GiB : 64 * KiB; uh.holdMaxBytes = 4 * KiB; uh.holdSegBytes = 1 * KiB;
  uh.dedupShard = (f) => { const p = new Promise(() => { }); uh._dedupJobs.set(f, p); return p; };
  return uh;
};
/** a life's process death (the whole-law suite's `die`): its hold jobs never run again, its timers gone */
const die = (uh) => { for (const h of uh._holds.values()) h.io = new Promise(() => { }); uh._holds.clear(); if (uh._inflight) uh._inflight.clear(); uh.onShape = null; for (const f of (uh._readFail || new Map()).values()) clearTimeout(f.timer); for (const m of [uh._lines, uh._retries]) for (const s of (m || new Map()).values()) if (s && s.timer) clearTimeout(s.timer); };
/** THE NOTICE's ANSWER, held by the leg: every dropped / resumed event answers a promise the leg settles (`give`) */
const answers = (uh, { armed = true } = {}) => {
  const A = { evs: [], pend: [], holds: [], armed };
  uh.onShape = (ev) => {
    if (!ev || (ev.kind !== 'dropped' && ev.kind !== 'resumed')) return undefined;
    if (!A.armed) return true;   // before the scene's end: said at once
    A.holds.push(holdOf(uh));   // the hold AS the answer is asked (a reading that ends it at once takes it out of the map)
    let give = null; const p = new Promise((res, rej) => { give = { res, rej }; });
    A.evs.push(ev); A.pend.push(give); return p;
  };
  A.seen = (n, what) => waitFor(() => A.pend.length >= n, 8000, what);
  return A;
};
/** the retires of a life: each removal of a hold's set file and each `retired` mark (counted where they are CALLED) */
const retires = (uh) => {
  const R = { unlinks: 0, marks: 0 };
  const unl = uh._heldUnlink, mark = uh._holdMark;
  uh._heldUnlink = function (p) { if (String(p).endsWith('.dropped')) R.unlinks++; return unl.call(this, p); };
  uh._holdMark = function (h, m) { if (m && m.retired != null) { R.marks++; R.pausedAtRetire = uh.ingestPaused().some((p) => p.host === HOST && p.month === '2026-10'); } return mark.call(this, h, m); };
  return R;
};
const holdOf = (uh) => [...uh._holds.values()].find((x) => x.base === 'events-2026-10') || null;
const sets = (F) => (fs.existsSync(F.heldDir) ? fs.readdirSync(F.heldDir).filter((f) => f.includes(`~${HOST}.`) && f.endsWith('.dropped')).sort() : []);
const started = (h) => !!(h && (h.ending || h.ended));
/** 48 rows of October while out of shape (15 held, 33 dropped), then the month back in shape and a November batch: the drain ends,
 *  the pause RESUMES — its answer handed (the first pending one) */
const toTheEnd = async (uh, A) => {
  await uh.ingestRemoteEvents(HOST, 'X', lines(OCT48)); await uh.holdsSettled();
  uh.shapeMaxBytes = 2 * GiB; A.armed = true;
  await uh.ingestRemoteEvents(HOST, 'X', lines([NOV]));
  await A.seen(1, 'the end\'s answer (resumed)');
  return A.holds[0];
};
const releaseReading = () => MUT.load(HR_REL, anchored(HR_SRC,
  '    if (thenable(said)) return this._track(saidOf(said).then((ok) => this._holdEndAt(h, ok, ask)));',
  '    if (thenable(said)) return this._holdEndAt(h, true, ask);', 'the release\'s reading: a promise is truthy, anything but false is said'), 'release-reading');
/** a mutant's whole end (its entry and its decision) on one life */
const withRoad = (uh, M) => { for (const k of ['_holdEnd', '_holdEndAt']) uh[k] = M.UsageHoldRoad.prototype[k]; return uh; };
let RELEASE = null;
const withRelease = (uh) => { RELEASE = RELEASE || releaseReading(); return withRoad(uh, RELEASE); };

// ── ① THE READERS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('① the end acts on a landing answered TRUE alone');
{
  const scene = async (tag, settle, red = false) => quietly(async () => {
    const F = folderOf('r1-' + tag), uh = life(F); if (red) withRelease(uh);
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    const atAnswer = started(h);
    settle(A.pend[0]); await uh.holdsSettled();
    return { atAnswer, sets: sets(F), unsaid: !!(h && h.unsaid), ended: !!(h && h.ended), held: !!holdOf(uh), R };
  });
  const NOT_TRUE = [['a promise of false', (g) => g.res(false)], ['a promise of «yes» (truthy, not true)', (g) => g.res('yes')], ['a promise of 1', (g) => g.res(1)], ['a rejected promise', (g) => g.rej(new Error('the list did not land'))]];
  for (const [what, settle] of NOT_TRUE) {
    const r = await scene(what.replace(/\W+/g, '-'), settle);
    ok(r.atAnswer === false && r.sets.length === 1 && r.unsaid === true && r.held === true && r.ended === false && r.R.unlinks === 0 && r.R.marks === 0,
      `① ${what}: the hold KEPT — nothing of its end started while the landing flew, its set file on disk (${r.sets.join(' ') || 'none'}), unsaid`, r);
  }
  const t = await scene('true', (g) => g.res(true));
  ok(t.atAnswer === false && t.sets.length === 0 && t.ended === true && t.held === false && t.R.unlinks === 1 && verdictOf(t.R.marks <= 1),
    '① a promise of TRUE: the end waits for it, then ONE retire — the set file removed, the hold gone', t);
  const red = await scene('red', (g) => g.res(false), true);
  ok(red.atAnswer === true && red.sets.length === 0 && verdictOf(red.held === false),
    '① RED (the release\'s reading — anything but false is said): the end STARTS at once on a promise of false, the set file removed with the count on no disk', red);
}

// ── ①b A SYNCHRONOUS ANSWER ───────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('①b a synchronous answer is said only when it is true or nothing at all (主开发 r12877)');
{
  const scene = async (tag, value, M = null) => quietly(async () => {
    const F = folderOf('r1b-' + tag), uh = life(F);
    if (M) { uh._resumed = M.UsageHoldRoad.prototype._resumed; uh._sayDropped = M.UsageHoldRoad.prototype._sayDropped; }
    let armed = false, heardEnd = 0;
    uh.onShape = (ev) => { if (!ev || (ev.kind !== 'dropped' && ev.kind !== 'resumed')) return undefined; if (!armed) return true; heardEnd++; return value; };
    await uh.ingestRemoteEvents(HOST, 'X', lines(OCT48)); await uh.holdsSettled();
    uh.shapeMaxBytes = 2 * GiB; armed = true;
    await uh.ingestRemoteEvents(HOST, 'X', lines([NOV])); await uh.holdsSettled();
    const h = holdOf(uh);
    return { heardEnd, sets: sets(F), held: !!h, unsaid: !!(h && h.unsaid) };
  });
  const NOT_SAID = [['false', false], ['a word («yes»)', 'yes'], ['a number (1)', 1], ['null', null], ['an object that is no promise', { ok: true }]];
  for (const [what, v] of NOT_SAID) {
    const r = await scene(what.replace(/\W+/g, '-'), v);
    ok(r.heardEnd === 1 && r.sets.length === 1 && r.held === true && r.unsaid === true, `①b ${what}, answered synchronously: NOT said — the hold kept with its set file, unsaid`, r);
  }
  for (const [what, v] of [['true', true], ['nothing at all (undefined)', undefined]]) {
    const r = await scene(what.replace(/\W+/g, '-'), v);
    ok(r.heardEnd === 1 && r.sets.length === 0 && r.held === false, `①b ${what}, answered synchronously: said — the hold ends, its set file removed`, r);
  }
  const LOOSE = MUT.load(HR_REL, anchored(HR_SRC, 'Promise.resolve(a === true || a === undefined));', 'Promise.resolve(a !== false));', 'the «anything but false» reading'), 'sync-anything-but-false');
  const red = await scene('red', 'yes', LOOSE);
  ok(red.heardEnd === 1 && verdictOf(red.held === false && red.sets.length === 0), '①b RED (the «anything but false» reading): a WORD answered synchronously ends the hold — its record let go with nothing landed', red);
}

// ── ② A HOLD ENDING TWICE ─────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('② a hold ending twice: one retire — two asks in flight (the newest decides), or a second end asked after the retire');
{
  // (in flight) two asks before any landing — the OLDER answers TRUE first (stale: nothing), then the newest TRUE: ONE retire.
  // (after) the first landing TRUE retires the hold, then a second end is asked and answers TRUE: no second retire
  const scene = async (tag, order, M) => quietly(async () => {
    const F = folderOf('r2-' + tag), uh = life(F); if (M) withRoad(uh, M);
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    let give2 = null; const second = () => uh._holdEnd(h, new Promise((res) => { give2 = res; }));   // a second saying of its count — the real reader
    if (order === 'in-flight') {
      second();
      A.pend[0].res(true); await new Promise((r) => setImmediate(r)); await h.io;   // the older landing read — and any end it started over
      const afterOlder = { ...R };
      give2(true); await uh.holdsSettled();
      return { afterOlder, R, ended: !!h.ended, sets: sets(F) };
    }
    A.pend[0].res(true); await waitFor(() => h.ended === true, 8000, 'the first end');
    const afterFirst = { ...R };
    second(); if (give2) give2(true); await uh.holdsSettled();
    return { afterFirst, R, ended: !!h.ended, sets: sets(F) };
  });
  const f = await scene('in-flight', 'in-flight', null);
  ok(f.afterOlder.unlinks === 0 && f.R.unlinks === 1 && f.ended === true && verdictOf(f.sets.length === 0),
    '② two asks in flight: the OLDER landing\'s TRUE retires nothing; the newest\'s TRUE — ONE retire', f);
  const r = await scene('after', 'after', null);
  ok(r.afterFirst.unlinks === 1 && r.R.unlinks === 1 && r.R.marks === r.afterFirst.marks && verdictOf(r.sets.length === 0),
    '② a second end asked after the retire, its landing TRUE: no second retire (no second mark, no second removal)', r);
  const NOGUARD = MUT.load(HR_REL, anchored(HR_SRC, 'h.none || h.ended', 'h.none', 'no ended guard (the entry\'s and the decision\'s)', { count: 2 }), 'no-ended-guard');
  const red = await scene('red', 'after', NOGUARD);
  ok(red.R.unlinks === 2 && verdictOf(red.R.marks > red.afterFirst.marks),
    '② RED (no `ended` guard): the second end retires the hold AGAIN — its set file written again with a second retired mark, then removed a second time', red);
}

// ── ③ DROPPED AND RESUMED AGAIN BEFORE THE LANDING ─────────────────────────────────────────────────────────────────────────────────
console.log('③ the month paused again while the answer flew: no retire for a hold that came back');
{
  const scene = async (tag, M) => quietly(async () => {
    const F = folderOf('r3-' + tag), uh = life(F); if (M) withRoad(uh, M);
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    uh.shapeMaxBytes = 64 * KiB;   // out of shape again: the machine's next October rows are held again
    await uh.ingestRemoteEvents(HOST, 'X', lines([9400, 9401, 9402, 9403]));
    const paused = uh.ingestPaused().some((p) => p.host === HOST && p.month === '2026-10');
    A.pend[0].res(true); await uh.holdsSettled();   // the first landing read, its end's job (if any) over
    const atLanding = { unlinks: R.unlinks, held: holdOf(uh) === h, sets: sets(F) };
    // resumed again: back in shape, the next batch drains the new rows — the end of THIS episode
    uh.shapeMaxBytes = 2 * GiB;
    await uh.ingestRemoteEvents(HOST, 'X', lines([NOV + 1]));
    await A.seen(2, 'the second end\'s answer');
    A.pend[1].res(true); await uh.holdsSettled();
    return { paused, atLanding, R, sets: sets(F), held: !!holdOf(uh) };
  });
  const r = await scene('real', null);
  ok(r.paused === true && r.atLanding.unlinks === 0 && r.atLanding.held === true && r.atLanding.sets.length === 1 && r.R.unlinks === 1 && r.held === false && verdictOf(r.sets.length === 0),
    '③ dropped and resumed again before the landing: NO retire at that landing (the hold kept for its new episode, its set file on disk); the next resume ends it — ONE retire in all', r);
  const NOBACK = MUT.load(HR_REL, anchored(anchored(HR_SRC,
    '      if (h.segs.length || h.pending > 0) return false; // rows arrived meanwhile: not over\n', '', 'no rows-arrived guard'),
    "      if (this._pausedShards.has(this._pauseKey(h.host, this._shardPath(h.base + '.ndjson')))) return false;\n", '', 'no re-pause guard'), 'no-came-back-guard');
  const red = await scene('red', NOBACK);
  ok(red.paused === true && verdictOf(red.atLanding.unlinks === 1),
    '③ RED (an end that reads nothing of a hold that came back — neither guard): the first landing retires the hold under a live pause, its held rows\' set file removed', red);
}

// ── ③a / ③b EACH GUARD ITS OWN RED (主开发 r12898 (3)) ───────────────────────────────────────────────────────────────────────────
console.log('③a the re-pause guard alone: the month paused again with NOTHING held (its rows already in the ledger) — no retire');
const drainedIds = (F) => [...fs.readFileSync(path.join(F.d, 'usage-history', SHARD), 'utf8').matchAll(new RegExp(`"rid":"h:${HOST}:req_(\\d+)"`, 'g'))].map((m) => Number(m[1]));
{
  const scene = async (tag, M) => quietly(async () => {
    const F = folderOf('r3a-' + tag), uh = life(F); if (M) withRoad(uh, M);
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    const again = drainedIds(F);
    uh.shapeMaxBytes = 64 * KiB;   // out of shape again; the machine re-sends rows the ledger already holds: the month PAUSES, nothing is held
    await uh.ingestRemoteEvents(HOST, 'X', lines(again));
    const paused = uh.ingestPaused().some((p) => p.host === HOST && p.month === '2026-10'), empty = h.segs.length === 0 && h.pending === 0;
    A.pend[0].res(true); await uh.holdsSettled();
    return { resent: again.length, paused, empty, R, held: holdOf(uh) === h, sets: sets(F) };
  });
  const r = await scene('real', null);
  ok(r.resent === 15 && r.paused === true && r.empty === true && r.R.unlinks === 0 && r.held === true && verdictOf(r.sets.length === 1),
    '③a its month paused again with nothing held (15 re-sent rows the ledger holds): the landing answers TRUE and the hold is NOT retired — the new pause keeps it', r);
  const NOREPAUSE = MUT.load(HR_REL, anchored(HR_SRC, "      if (this._pausedShards.has(this._pauseKey(h.host, this._shardPath(h.base + '.ndjson')))) return false;\n", '', 'no re-pause guard'), 'no-repause-guard');
  const red = await scene('red', NOREPAUSE);
  ok(red.paused === true && red.empty === true && verdictOf(red.R.unlinks === 1 && red.R.pausedAtRetire === true),
    '③a RED (the re-pause guard alone gone): the hold retired while its month is paused again', red);
}
console.log('③b the rows-arrived guard alone: rows enter the hold before the month\'s pause is recorded — no retire');
{
  const scene = async (tag, M) => quietly(async () => {
    const F = folderOf('r3b-' + tag), uh = life(F); if (M) withRoad(uh, M);
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    uh.shapeMaxBytes = 64 * KiB;
    const p = uh.ingestRemoteEvents(HOST, 'X', lines([9500, 9501, 9502, 9503]));   // its rows go on the hold's road NOW; the pause is recorded at the batch's end
    const pendingAtAnswer = h.pending, pausedAtAnswer = uh.ingestPaused().some((x) => x.host === HOST && x.month === '2026-10');
    A.pend[0].res(true);   // the landing answers in that same turn
    await p; await uh.holdsSettled();
    return { pendingAtAnswer, pausedAtAnswer, R, held: holdOf(uh) === h, segs: h.segs.length, sets: sets(F) };
  });
  const r = await scene('real', null);
  ok(r.pendingAtAnswer > 0 && r.pausedAtAnswer === false && r.R.unlinks === 0 && r.held === true && r.segs > 0 && verdictOf(r.sets.length === 1),
    '③b rows on their way into the hold when the landing answers TRUE (the pause not recorded yet): NOT retired — the rows that arrived keep it', r);
  const NOROWS = MUT.load(HR_REL, anchored(HR_SRC, '      if (h.segs.length || h.pending > 0) return false; // rows arrived meanwhile: not over\n', '', 'no rows-arrived guard'), 'no-rows-arrived-guard');
  const red = await scene('red', NOROWS);
  ok(red.pendingAtAnswer > 0 && verdictOf(red.R.unlinks === 1),
    '③b RED (the rows-arrived guard alone gone): the hold retired with rows just held in it', red);
}

// ── ③c THE NEWEST ASK ALONE RETIRES (主开发 r12898 (1)) ────────────────────────────────────────────────────────────────────────
console.log('③c an older landing answers for a write made before a later drop: only the newest ask retires');
{
  // landing 1 asked and pending; the month pauses again, DROPS more rows, drains and resumes — landing 2 asked (a bigger count);
  // landing 1 then answers TRUE. `then`: landing 2 answers false (a), or the hub stops before it answers (b)
  const scene = async (tag, then, M) => quietly(async () => {
    const F = folderOf('r3c-' + tag), uh = life(F); if (M) withRoad(uh, M);
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    uh.shapeMaxBytes = 64 * KiB;
    await uh.ingestRemoteEvents(HOST, 'X', lines(Array.from({ length: 24 }, (_, k) => 9600 + k)));   // past the 4 KiB hold: more rows dropped
    uh.shapeMaxBytes = 2 * GiB;
    await uh.ingestRemoteEvents(HOST, 'X', lines([NOV + 1]));
    await A.seen(2, 'the second end\'s answer');
    const counts = A.evs.map((e) => e.dropped);
    A.pend[0].res(true);   // landing 1 — for a write made before the second drop
    await new Promise((r) => setImmediate(r)); await h.io;   // its answer read, and any end it started over
    const afterFirst = { unlinks: R.unlinks, sets: sets(F) };
    if (then === 'false') {
      A.pend[1].res(false); await uh.holdsSettled();
      return { counts, afterFirst, unsaid: !!h.unsaid, sets: sets(F), R };
    }
    die(uh); A.pend[1].res(true);   // the hub stops before landing 2 — its answer reaches no live hold
    const uh2 = life(F, { inShape: true }), A2 = answers(uh2);
    const readBack = uh2.restoreHolds();   // how many holds the next start reads back (a retired one: none)
    let said2 = null;
    if (readBack) { await A2.seen(1, 'the next start\'s answer'); said2 = A2.evs[0].dropped; A2.pend[0].res(true); await uh2.holdsSettled(); }
    return { counts, afterFirst, readBack, said2, sets: sets(F) };
  });
  const a = await scene('false', 'false', null);
  ok(gateOf(a.counts.length === 2 && a.counts[1] > a.counts[0]) && a.afterFirst.unlinks === 0 && a.afterFirst.sets.length === 1 && a.unsaid === true && verdictOf(a.sets.length === 1),
    `③c (a) landing 1 TRUE for the older count (${a.counts[0]}), landing 2 (${a.counts[1]}) FALSE: no retire — the hold kept, unsaid, its set file holding the whole count`, a);
  const b = await scene('stop', 'stop', null);
  ok(gateOf(b.counts.length === 2 && b.counts[1] > b.counts[0]) && b.afterFirst.unlinks === 0 && verdictOf(b.said2 === b.counts[1]),
    `③c (b) landing 1 TRUE, then the hub's stop before landing 2: nothing retired — the next start reads the hold back and says the WHOLE count (${b.said2} of ${b.counts[1]})`, b);
  const NOASK = MUT.load(HR_REL, anchored(anchored(HR_SRC, ' || ask !== h.asks) return null;', ') return null;', 'no newest-ask check at the entry'), '      if (ask !== h.asks) return false;\n', '', 'nor inside the job (r12949)', { count: 2 }), 'no-newest-ask');
  const ra = await scene('false-red', 'false', NOASK), rb = await scene('stop-red', 'stop', NOASK);
  ok(ra.afterFirst.unlinks === 1 && ra.sets.length === 0 && verdictOf(rb.afterFirst.unlinks === 1 && rb.said2 !== rb.counts[1]),
    `③c RED (no newest-ask check at all — neither at the entry nor inside the job): landing 1 retires the hold — (a) its set file gone though landing 2 failed, (b) the next start says ${rb.said2 === null ? 'NOTHING' : rb.said2} of ${rb.counts[1]}: the dropped count told short`, { ra, rb });
}

// ── ③d THE ASK RETOLD INSIDE THE END JOB (主开发 r12949) ───────────────────────────────────────────────────────────────────────────
console.log('③d landing 1 answers TRUE while the LAST drain step runs: its job, queued behind the step, finds a newer ask and does nothing');
{
  // ask 1 pending; a second episode (paused again, held past the bound — more dropped); back in shape: its drain's LAST step runs and
  // landing 1 answers TRUE inside it (the end job of ask 1 queued on the hold's road behind that step); the step's continuation ends the
  // episode and takes ask 2; then `then`: landing 2 FALSE (a), or the hub's stop (b)
  const scene = async (tag, then, M) => quietly(async () => {
    const F = folderOf('r3d-' + tag), uh = life(F); if (M) withRoad(uh, M);
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    uh.shapeMaxBytes = 64 * KiB;
    await uh.ingestRemoteEvents(HOST, 'X', lines(Array.from({ length: 24 }, (_, k) => 9700 + k)));
    let fired = false; const step = uh._drainStep;
    uh._drainStep = function (h2, shard, sum) { if (!fired && h2 === h && h2.segs.length === 1 && !h2.pending) { fired = true; A.pend[0].res(true); } return step.call(this, h2, shard, sum); };
    uh.shapeMaxBytes = 2 * GiB;
    await uh.ingestRemoteEvents(HOST, 'X', lines([NOV + 1]));
    await A.seen(2, 'the second episode\'s ask');
    await new Promise((r) => setImmediate(r)); await h.io;   // ask 1's queued job has run
    const counts = A.evs.map((e) => e.dropped), afterFirst = { unlinks: R.unlinks, marks: R.marks, sets: sets(F), asks: h.asks };
    if (then === 'false') { A.pend[1].res(false); await uh.holdsSettled(); return { fired, counts, afterFirst, unsaid: !!h.unsaid, held: holdOf(uh) === h, sets: sets(F), dropped: uh._droppedOf(h) }; }
    die(uh); A.pend[1].res(true);   // the hub stops before landing 2
    const uh2 = life(F, { inShape: true }), A2 = answers(uh2);
    const readBack = uh2.restoreHolds(); let said2 = null;
    if (readBack) { await A2.seen(1, 'the next start\'s answer'); said2 = A2.evs[0].dropped; A2.pend[0].res(true); await uh2.holdsSettled(); }
    return { fired, counts, afterFirst, readBack, said2 };
  });
  const a = await scene('false', 'false', null);
  ok(a.fired === true && gateOf(a.counts.length === 2 && a.counts[1] > a.counts[0]) && a.afterFirst.unlinks === 0 && a.afterFirst.marks === 0 && a.unsaid === true && a.held === true && a.sets.length === 1 && verdictOf(a.dropped === a.counts[1]),
    `③d (a) ask 1's job, queued behind the last drain step, finds ask ${a.afterFirst.asks} newer: no mark, no removal; landing 2 FALSE — the hold kept, unsaid, the WHOLE count (${a.dropped} of ${a.counts[1]}) on disk`, a);
  const b = await scene('stop', 'stop', null);
  ok(b.fired === true && gateOf(b.counts.length === 2 && b.counts[1] > b.counts[0]) && b.afterFirst.unlinks === 0 && b.readBack === 1 && verdictOf(b.said2 === b.counts[1]),
    `③d (b) the same, then the hub's stop before landing 2: the set file stands and the next start tells the WHOLE count (${b.said2} of ${b.counts[1]})`, b);
  const NOJOBASK = MUT.load(HR_REL, anchored(HR_SRC, '      if (ask !== h.asks) return false;\n', '', 'the ask read at the entry alone (96297a776)', { count: 2 }), 'no-job-ask');
  const ra = await scene('false-red', 'false', NOJOBASK), rb = await scene('stop-red', 'stop', NOJOBASK);
  ok(ra.fired === true && ra.afterFirst.unlinks === 1 && ra.sets.length === 0 && verdictOf(rb.afterFirst.unlinks === 1 && rb.said2 !== rb.counts[1]),
    `③d RED (the ask read at the entry alone, as 96297a776): ask 1's queued job retires the hold — (a) its set file gone though landing 2 failed, (b) the next start says ${rb.said2 === null ? 'NOTHING' : rb.said2} of ${rb.counts[1]}: the count told short`, { ra, rb });
}
console.log('③e an older FALSE after a newer TRUE retired the hold: nothing brought back (r12949 (c))');
{
  const F = folderOf('r3e'), uh = life(F);
  const r = await quietly(async () => {
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    uh.shapeMaxBytes = 64 * KiB;
    await uh.ingestRemoteEvents(HOST, 'X', lines(Array.from({ length: 24 }, (_, k) => 9800 + k)));
    uh.shapeMaxBytes = 2 * GiB;
    await uh.ingestRemoteEvents(HOST, 'X', lines([NOV + 1]));
    await A.seen(2, 'the second episode\'s ask');
    A.pend[1].res(true); await new Promise((x) => setImmediate(x)); await h.io;   // the newer TRUE: the retire
    const atRetire = { ended: !!h.ended, unlinks: R.unlinks };
    A.pend[0].res(false); await uh.holdsSettled();   // the older FALSE, after
    return { atRetire, unsaid: !!h.unsaid, held: !!holdOf(uh), unlinks: R.unlinks, sets: sets(F) };
  });
  ok(r.atRetire.ended === true && r.atRetire.unlinks === 1 && r.unsaid === false && r.held === false && r.unlinks === 1 && verdictOf(r.sets.length === 0),
    '③e the newer landing TRUE retired the hold; the older FALSE arriving after leaves it so — no unsaid mark, nothing brought back', r);
}

// ── ④ THE HUB's STOP INSIDE THE WAIT ───────────────────────────────────────────────────────────────────────────────────────────────
console.log('④ the hub stops while the landing flies: the hold stays; the next start says it and ends it at ITS landing');
{
  const scene = async (tag, red) => quietly(async () => {
    const F = folderOf('r4-' + tag), uh = life(F);
    const A = answers(uh, { armed: false });
    await toTheEnd(uh, A);
    die(uh); A.pend[0].res(true);   // the stop inside the wait — a landing that comes after it reaches no live hold
    await new Promise((r) => setImmediate(r));
    const afterStop = sets(F);
    const uh2 = life(F, { inShape: true }); if (red) withRelease(uh2);
    const A2 = answers(uh2), R2 = retires(uh2);
    uh2.restoreHolds();   // the next start: every hold on disk read back (the boot's own road)
    await A2.seen(1, 'the read-back\'s answer');
    const h2 = A2.holds[0], atAnswer = started(h2) || R2.unlinks > 0;
    A2.pend[0].res(true); await uh2.holdsSettled();
    return { afterStop, atAnswer, kinds: A2.evs.map((e) => e.kind), R2, sets: sets(F) };
  });
  const r = await scene('real', false);
  ok(r.afterStop.length === 1 && r.atAnswer === false && r.R2.unlinks === 1 && verdictOf(r.sets.length === 0),
    `④ the stop inside the wait: the set file stays (${r.afterStop.join(' ')}); the next start reads it back, says its count (${r.kinds.join(', ')}) and removes it only once THAT landing answered TRUE — one retire`, r);
  const red = await scene('red', true);
  ok(red.afterStop.length === 1 && verdictOf(red.atAnswer === true),
    '④ RED (the release\'s reading): the next start\'s end STARTS before the read-back\'s count landed', red);
}

// ── ⑤ THE MACHINE's NEXT INGEST AFTER A REFUSED LANDING ────────────────────────────────────────────────────────────────────────────
console.log('⑤ a refused landing: the hold kept, tried again at the machine\'s next ingest');
{
  const scene = async (tag, red) => quietly(async () => {
    heard = [];
    const F = folderOf('r5-' + tag), uh = life(F); if (red) withRelease(uh);
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    A.pend[0].res(false); await uh.holdsSettled();
    const refused = { unsaid: !!h.unsaid, sets: sets(F), unlinks: R.unlinks };
    if (red) return { refused };
    await uh.ingestRemoteEvents(HOST, 'X', lines([NOV + 3]));   // the machine's next ingest: the paced retry tries now
    await A.seen(2, 'the retry\'s answer');
    A.pend[1].res(true); await uh.holdsSettled();
    return { refused, kinds: A.evs.map((e) => e.kind), R, sets: sets(F), said: heard.filter((l) => /not on disk in their notice yet .* tried again now/.test(l)).length };
  });
  const r = await scene('real', false);
  ok(r.refused.unsaid === true && r.refused.sets.length === 1 && r.refused.unlinks === 0 && r.kinds.join() === 'resumed,dropped' && r.said === 1 && r.R.unlinks === 1 && verdictOf(r.sets.length === 0),
    '⑤ the landing refused: the hold kept (unsaid); the machine\'s next ingest tries again (said once), its count said again, the landing TRUE — ONE retire', r);
  const red = await scene('red', true);
  ok(red.refused.unlinks === 1 && verdictOf(red.refused.sets.length === 0),
    '⑤ RED (the release\'s reading): the refused landing already ENDED the hold — nothing left to try again, the count on no disk', red);
}

// ── ⑥ AN OLDER GENERATION's SET READ BACK AT A START ───────────────────────────────────────────────────────────────────────────────
console.log('⑥ an older generation\'s set at a start: removed only after its count\'s landing answered TRUE');
{
  const scene = async (tag, M) => quietly(async () => {
    const F = folderOf('r6-' + tag); fs.mkdirSync(F.heldDir, { recursive: true });
    const set = (gen, ids) => fs.writeFileSync(path.join(F.heldDir, `events-2026-10~${HOST}.${gen}.dropped`), JSON.stringify({ gone: ids.map((i) => `h:${HOST}:req_${String(i).padStart(8, '0')}`) }) + '\n');
    set(0, Array.from({ length: 33 }, (_, k) => 9000 + k)); set(2, Array.from({ length: 5 }, (_, k) => 9100 + k));
    const uh = life(F, { inShape: true }); if (M) uh._dropStale = M.UsageHoldRoad.prototype._dropStale;
    const A = answers(uh), R = retires(uh);
    uh.restoreHolds();   // a start: the hold read back — its older generation first (_dropStale), then the live one
    await A.seen(1, 'the older generation\'s answer');
    const first = A.evs[0], atAnswer = { unlinks: R.unlinks, gen0: sets(F).includes(`events-2026-10~${HOST}.0.dropped`) };
    A.pend[0].res(true);
    await A.seen(2, 'the live generation\'s answer (its end)');
    A.pend[1].res(true); await uh.holdsSettled();
    return { first: first && { kind: first.kind, dropped: first.dropped, gen: first.gen }, atAnswer, gen0: sets(F).includes(`events-2026-10~${HOST}.0.dropped`) };
  });
  const r = await scene('real', null);
  ok(gateOf(r.first) && r.first.gen === 0 && r.first.dropped === 33 && r.atAnswer.unlinks === 0 && r.atAnswer.gen0 === true && verdictOf(r.gen0 === false),
    '⑥ an older generation\'s set read back at a start: its count (33) said, its file KEPT while the landing flew, removed once it answered TRUE', r);
  const BASE = MUT.load(HR_REL, anchored(HR_SRC, /      if \(n && !\(await saidOf\((this\._emitShape\(\{ kind: 'dropped',[^\n]*?\})\)\)\)\) continue;/,
    '      if (n && $1) === false) continue;', 'the base\'s read-back reading'), 'readback-base');
  const red = await scene('red', BASE);
  ok(verdictOf(red.atAnswer.unlinks >= 1),
    '⑥ RED (the base\'s reading there, «=== false»): the older set\'s unlink is CALLED while its count\'s landing flies', red);
}

// ── ⑦ THE NOTICE ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑦ the real notice: a promise of the list\'s landing, no synchronous flush, the count on disk before the set file goes');
{
  const GW = SW.storeWriter();
  const scene = async (tag, NM, { unread = false, refuse = false } = {}) => quietly(async () => {
    const F = folderOf('r7-' + tag), uh = life(F);
    const todos = new UserTodoManager({ dataDir: F.d, expirySweepMs: 0 });
    if (unread) todos.isHeldUnread = () => true;
    if (refuse) todos.persisted = () => Promise.resolve(false);
    const said = [];
    NM.wire({ usageHistory: uh, userTodos: todos, log: (m) => said.push(String(m)), reconcileAfterMs: null });
    const on = uh.onShape; let answer;
    uh.onShape = (ev) => { const a = on(ev); if (ev && ev.kind === 'resumed') answer = a; return a; };
    const listFile = path.join(F.d, 'user-todos.json');
    let listAtUnlink = null; const unl = uh._heldUnlink;
    uh._heldUnlink = function (p) { if (String(p).endsWith('.dropped') && listAtUnlink === null) { try { listAtUnlink = fs.readFileSync(listFile, 'utf8'); } catch { listAtUnlink = ''; } } return unl.call(this, p); };
    const realSync = GW.flushSync; let syncs = 0;
    await uh.ingestRemoteEvents(HOST, 'X', lines(OCT48)); await uh.holdsSettled();
    uh.shapeMaxBytes = 2 * GiB;
    GW.flushSync = function (...a) { syncs++; return realSync.apply(this, a); };
    try { await uh.ingestRemoteEvents(HOST, 'X', lines([NOV])); await uh.holdsSettled(); } finally { GW.flushSync = realSync; }
    const h = holdOf(uh);
    const promise = !!answer && typeof answer.then === 'function';
    const out = { promise, syncs, sets: sets(F), unsaid: !!(h && h.unsaid), said: said.filter((l) => /a notice's count (could not be put on disk now|is not on disk yet)/.test(l)), countAtUnlink: listAtUnlink !== null && /the 33 oldest held events|33 held events were dropped|"dropped": "?33"?[,\n}]/.test(listAtUnlink) };
    todos._dirty = false; todos._letGo();
    return out;
  });
  const r = await scene('real', LSN);
  ok(r.promise === true && r.syncs === 0 && r.sets.length === 0 && verdictOf(r.countAtUnlink === true),
    '⑦ the notice answers a PROMISE of the list\'s landing — no synchronous flush while the hub serves — and when the hold\'s set file is removed the For-you FILE already holds its count (33)', r);
  const u = await scene('unread', LSN, { unread: true });
  ok(u.promise === true && u.sets.length === 1 && u.unsaid === true && verdictOf(u.said.some((l) => /held unread/.test(l))),
    '⑦ the For-you list HELD UNREAD: the answer is false, said by name («held unread») — the hold kept', u);
  const f = await scene('refused', LSN, { refuse: true });
  ok(f.promise === true && f.sets.length === 1 && f.unsaid === true && verdictOf(f.said.some((l) => /did not land within its bound/.test(l))),
    '⑦ the list NOT LANDED in its bound: false, said — the hold kept', f);
  const BASE = MUT.load(N_REL, anchored(N_SRC, /  const flushed = \(\) => \{\n[\s\S]*?\n  \};\n/,
    '  const flushed = () => { try { return userTodos.flush?.() !== false; } catch (e) { try { userTodos._save?.(); } catch { } log(`a notice\'s count could not be put on disk now: ${(e && e.message) || e} — the held usage keeps it until it can`); return false; } };\n',
    'the base\'s flushed(): the writer\'s synchronous flush'), 'notice-sync-flush');
  const red = await scene('red', BASE);
  ok(red.promise === false && verdictOf(red.syncs >= 1),
    '⑦ RED (the base\'s flushed()): a SYNCHRONOUS answer, and a flush made on the main thread while the hub serves', red);
}

// ── ⑦b SAID ONCE A CAUSE ─────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑦b the notice\'s line once a cause: when it begins and when it ends, none between (主开发 r12898 (5))');
{
  const scene = async (tag, NM) => quietly(async () => {
    const F = folderOf('r7b-' + tag), uh = life(F);
    const todos = new UserTodoManager({ dataDir: F.d, expirySweepMs: 0 });
    let unread = true; todos.isHeldUnread = () => unread;
    const said = [];
    NM.wire({ usageHistory: uh, userTodos: todos, log: (m) => said.push(String(m)), reconcileAfterMs: null });
    const ev = { kind: 'dropped', host: HOST, hostName: 'X', shard: SHARD, month: '2026-10', dropped: 33, gen: 0, unchecked: false, holdMax: 4 * KiB };
    const got = [];
    for (let k = 0; k < 3; k++) got.push(await uh.onShape({ ...ev }));   // three retries while the list is held unread
    unread = false;
    got.push(await uh.onShape({ ...ev }), await uh.onShape({ ...ev }));   // the list reads again: the count lands — then nothing to say
    todos._dirty = false; todos._letGo();
    return { got, not: said.filter((l) => /could not be put on disk now|is not on disk yet/.test(l)).length, again: said.filter((l) => /is on disk again/.test(l)).length, said };
  });
  const r = await scene('real', LSN);
  ok(r.got.join() === 'false,false,false,true,true' && r.not === 1 && verdictOf(r.again === 1 && /after 3 answer\(s\)/.test(r.said.find((l) => /on disk again/.test(l)) || '')),
    '⑦b three answers while the list is held unread: ONE line; its landing: ONE «on disk again … after 3 answer(s)»; then nothing more', r);
  const EVERY = MUT.load(N_REL, anchored(N_SRC, 'const cause = (c, line) => { misses++; if (notOnDisk === c) return; notOnDisk = c; log(line); };', 'const cause = (c, line) => { misses++; notOnDisk = c; log(line); };', 'a line at every answer'), 'notice-line-every-answer');
  const red = await scene('red', EVERY);
  ok(verdictOf(red.not === 3), '⑦b RED (a line at every answer, as the release): three lines for one cause', red);
}

// ── ⑦c A THROWN CAUSE BY ITS CODE, ELSE ITS NAME ─────────────────────────────────────────────────────────────────────────────────
console.log('⑦c a thrown cause is journaled by its code, else its name — never its message (主开发 r12926)');
{
  const scene = async (tag, NM) => quietly(async () => {
    const F = folderOf('r7c-' + tag), uh = life(F);
    const todos = new UserTodoManager({ dataDir: F.d, expirySweepMs: 0 });
    const said = [];
    NM.wire({ usageHistory: uh, userTodos: todos, log: (m) => said.push(String(m)), reconcileAfterMs: null });
    const ev = { kind: 'dropped', host: HOST, hostName: 'X', shard: SHARD, month: '2026-10', dropped: 33, gen: 0, unchecked: false, holdMax: 4 * KiB };
    todos.persisted = () => { throw Object.assign(new Error('open /srv/userL-notes/user-todos.json refused'), { code: 'EACCES' }); };
    const a1 = await uh.onShape({ ...ev });
    todos.persisted = () => { throw new RangeError('the private words of userW'); };
    const a2 = await uh.onShape({ ...ev });
    todos.persisted = () => Promise.reject(Object.assign(new Error('read /srv/userN-box/user-todos.json failed'), { code: 'EIO' }));   // r12949 (b): a REJECTED landing
    const a3 = await uh.onShape({ ...ev });
    todos._dirty = false; todos._letGo();
    return { got: [a1, a2, a3], lines: said.filter((l) => /could not be put on disk now/.test(l)) };
  });
  const r = await scene('real', LSN);
  const byMessage = (src) => (src.match(/\be(rr)?\.message\b/g) || []).length;   // every line of the notice names a fault by errWord (r12926; seven older lines ALSO CURED)
  ok(byMessage(N_SRC) === 0 && /const errWord = \(e\) => String\(\(e && e\.code\) \|\| \(e && e\.name\) \|\| typeof e\);/.test(N_SRC), '⑦c no line of the notice names an error by its message — one errWord (its code, else its name)', { byMessage: byMessage(N_SRC) });
  ok(r.got.join() === 'false,false,false' && r.lines.length === 3 && /\(EACCES\)/.test(r.lines[0]) && /\(RangeError\)/.test(r.lines[1]) && /\(EIO\)/.test(r.lines[2]) && verdictOf(!r.lines.some((l) => /userL-notes|private words|userN-box/.test(l))),
    '⑦c a throw with a code is said by its code (EACCES), one without by its name (RangeError), a REJECTED landing by its code (EIO) — never a message (no path, no person\'s words); each its own cause, said once', r);
  const BARE = MUT.load(N_REL, anchored(N_SRC, /      \}, \(e\) => \{ const w = errWord\(e\); cause\(`threw\\n\$\{w\}`, [^\n]*?\); return false; \}\);/, '      }, () => false);', 'a rejected landing a bare false'), 'notice-reject-bare');
  const rb = await scene('red-bare', BARE);
  ok(rb.got.join() === 'false,false,false' && verdictOf(rb.lines.length === 2), '⑦c RED (a rejected landing answered a bare false, as 96297a776): no line for it — two lines, its cause never said', rb);
  const WORDS = MUT.load(N_REL, anchored(N_SRC, 'const errWord = (e) => String((e && e.code) || (e && e.name) || typeof e);', 'const errWord = (e) => String((e && e.message) || e);', 'the error by its message'), 'notice-cause-message');
  const red = await scene('red', WORDS);
  ok(verdictOf(red.lines.some((l) => /userL-notes/.test(l)) && red.lines.some((l) => /private words/.test(l))), '⑦c RED (the error by its message, as the base): the path and the person\'s words reach the journal', red);
}

// ── ⑧ THE ONE LISTENER, PINNED (a census) ────────────────────────────────────────────────────────────────────────────────────
console.log('⑧ one shape listener in the product; a value on every road of a dropped or a resumed event (主开发 r12898 (4))');
{
  const srcFiles = () => {
    const out = new Map();
    const walk = (rel) => { for (const e of fs.readdirSync(path.join(REPO, rel), { withFileTypes: true })) { const r = `${rel}/${e.name}`; if (e.isDirectory()) walk(r); else if (e.name.endsWith('.js')) out.set(r, fs.readFileSync(path.join(REPO, r), 'utf8')); } };
    walk('src'); out.set('server.js', fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'));
    return out;
  };
  const LISTEN_RE = /\bonShape\s*=\s*(?:async\s*)?(?:\(|function\b|[A-Za-z_$][\w$]*\s*=>)/g;
  const kids = (n) => Object.values(n).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((v) => v && typeof v === 'object' && typeof v.type === 'string');
  const isFn = (n) => /Function/.test(n.type);
  const bare = (n) => (n.type === 'ReturnStatement' && !n.argument ? 1 : 0) + kids(n).filter((k) => !isFn(k)).reduce((a, k) => a + bare(k), 0);
  const returns = (n) => { switch (n && n.type) {   // every path through it ends in «return <value>» (or a throw: the hold road answers false)
    case 'ReturnStatement': return !!n.argument; case 'ThrowStatement': return true; case 'BlockStatement': return n.body.some(returns);
    case 'IfStatement': return !!n.alternate && returns(n.consequent) && returns(n.alternate);
    case 'TryStatement': return (!!n.finalizer && returns(n.finalizer)) || (returns(n.block) && (!n.handler || returns(n.handler.body)));
    default: return false; } };
  const all = (n, pred, out = []) => { if (pred(n)) out.push(n); for (const k of kids(n)) all(k, pred, out); return out; };
  const census = (files) => {
    const problems = [];
    const listeners = [];
    for (const [f, text] of files) for (const [i, l] of text.split('\n').entries()) { if (/^\s*(\/\/|\*)/.test(l)) continue; for (const _ of l.matchAll(LISTEN_RE)) listeners.push(`${f}:${i + 1}`); }
    if (listeners.length !== 1 || !listeners[0].startsWith(N_REL + ':')) problems.push(`THE SHAPE LISTENERS are ${listeners.length} (${listeners.join(' ')}) — the product has ONE, in ${N_REL}`);
    const ast = acorn.parse(files.get(N_REL), { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true });
    const wire = all(ast, (n) => n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.property && n.left.property.name === 'onShape' && isFn(n.right))[0];
    const kindIf = (k) => wire && all(wire.right.body, (n) => n.type === 'IfStatement' && n.test.type === 'BinaryExpression' && n.test.operator === '===' && n.test.left.type === 'MemberExpression' && n.test.left.property && n.test.left.property.name === 'kind' && n.test.right.value === k)[0];
    const fnOf = (name) => all(ast, (n) => (n.type === 'FunctionDeclaration' && n.id && n.id.name === name) || (n.type === 'VariableDeclarator' && n.id && n.id.name === name && n.init && isFn(n.init)))[0];
    const roads = [['the resumed branch', kindIf('resumed') && kindIf('resumed').consequent], ['the dropped branch', kindIf('dropped') && kindIf('dropped').consequent],
      ['sayDropped', (fnOf('sayDropped') || {}).body], ['flushed', ((fnOf('flushed') || {}).init || {}).body]];
    for (const [what, body] of roads) {
      if (!body) { problems.push(`${what}: not found in ${N_REL}`); continue; }
      if (!returns(body) || bare(body)) problems.push(`${what}: a road answers NOTHING (${bare(body)} bare return(s); every path ends in a value: ${returns(body)}) — nothing is read as «said»`);
    }
    return { problems, listeners, roads: roads.filter(([, b]) => b).length };
  };
  const files = srcFiles(), real = census(files);
  ok(real.problems.length === 0 && real.roads === 4 && verdictOf(real.listeners.length === 1), `⑧ ONE shape listener (${real.listeners.join(' ')}); its resumed and dropped branches, sayDropped and flushed answer a value on every road`, real);
  const forgot = new Map(files); forgot.set(N_REL, anchored(files.get(N_REL), "      return flushed();\n    } else if (ev.kind === 'dropped') {", "      flushed();\n    } else if (ev.kind === 'dropped') {", 'a forgotten return'));
  const f1 = census(forgot);
  ok(verdictOf(f1.problems.some((p) => /^the resumed branch: a road answers NOTHING/.test(p))), '⑧ RED a forgotten return in the resumed branch: red by name', f1.problems);
  const two = new Map(files); two.set('src/zz-second-listener.js', 'module.exports = (usageHistory) => { usageHistory.onShape = (ev) => true; };\n');
  const f2 = census(two);
  ok(verdictOf(f2.problems.some((p) => /^THE SHAPE LISTENERS are 2/.test(p))), '⑧ RED a second listener: red by name', f2.problems);
}

close(ok, { minCopies: 13 });
report();
