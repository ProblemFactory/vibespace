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
//   ② A HOLD ENDING TWICE (a second answer in flight before the first landing): ONE retire. RED (no `ended` guard): two — its set file
//      written again with a second retired mark after it was removed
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
// Run: node scripts/test-hold-end-landing.mjs
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker, gateOf, verdictOf } from './lib/check.mjs';
import { world } from './lib/store-dropped-world.mjs';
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
  uh._holdMark = function (h, m) { if (m && m.retired != null) R.marks++; return mark.call(this, h, m); };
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
  "    if (thenable(said)) return this._track(saidOf(said).then((ok) => this._holdEnd(h, ok)));\n    if (said !== true) { h.unsaid = true; return null; }",
  '    if (!said) { h.unsaid = true; return null; }', 'the release\'s reading: anything but false is said'), 'release-reading');
let RELEASE = null;
const withRelease = (uh) => { RELEASE = RELEASE || releaseReading(); uh._holdEnd = RELEASE.UsageHoldRoad.prototype._holdEnd; return uh; };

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
console.log('② a hold ending twice before the first landing: one retire');
{
  const scene = async (tag, M) => quietly(async () => {
    const F = folderOf('r2-' + tag), uh = life(F); if (M) uh._holdEnd = M.UsageHoldRoad.prototype._holdEnd;
    const A = answers(uh, { armed: false }), R = retires(uh);
    const h = await toTheEnd(uh, A);
    // a second answer in flight for the same hold (a second saying of its count before the first landing) — the real reader
    let give2 = null; uh._holdEnd(h, new Promise((res) => { give2 = res; }));
    A.pend[0].res(true); await waitFor(() => h.ended === true, 8000, 'the first end');
    const afterFirst = { ...R };
    give2(true); await uh.holdsSettled();
    return { afterFirst, R, sets: sets(F) };
  });
  const r = await scene('real', null);
  ok(r.afterFirst.unlinks === 1 && r.R.unlinks === 1 && r.R.marks === r.afterFirst.marks && verdictOf(r.sets.length === 0),
    '② two answers in flight, both TRUE: ONE retire — the second landing finds the hold ended (no second mark, no second removal)', r);
  const NOGUARD = MUT.load(HR_REL, anchored(HR_SRC, '    if (!h || h.none || h.ended) return null;', '    if (!h || h.none) return null;', 'no ended guard'), 'no-ended-guard');
  const red = await scene('red', NOGUARD);
  ok(red.R.unlinks === 2 && verdictOf(red.R.marks > red.afterFirst.marks),
    '② RED (no `ended` guard): the second landing retires the hold AGAIN — its set file written again with a second retired mark, then removed a second time', red);
}

// ── ③ DROPPED AND RESUMED AGAIN BEFORE THE LANDING ─────────────────────────────────────────────────────────────────────────────────
console.log('③ the month paused again while the answer flew: no retire for a hold that came back');
{
  const scene = async (tag, M) => quietly(async () => {
    const F = folderOf('r3-' + tag), uh = life(F); if (M) uh._holdEnd = M.UsageHoldRoad.prototype._holdEnd;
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

close(ok, { minCopies: 6 });
report();
