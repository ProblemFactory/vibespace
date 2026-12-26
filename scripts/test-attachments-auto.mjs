#!/usr/bin/env node
// test-attachments-auto — A CHANNEL MESSAGE's ATTACHMENTS FETCHED BY THEMSELVES (row B-5ab4 step 3 part B, UNIT 2 — lane bl-vault,
// 主开发 r6653 / r6655; the plan: lane nl-mounts' read.md items 2, 4, 7, 8, 9; the rulings r6592 F1, F2, A1–A9). FAST, in-process.
//   ① the size's STEPS (r6655): one choice row Off … No limit; the stored value a number of MB with ONE value for no limit
//   ② the VERDICT for one file: off / kept / gone / removed / over / wait / fetch — and its bound (an unstated size cut at it)
//   ③ THE FINDS never paid twice (A3): a remembered over-size, gone or removed is never fetched by itself again; a RAISE re-opens
//      only over-size
//   ④ THE QUEUE's OVERFLOW (r6655): nothing the door was handed is silently never fetched — the dropped owe the keep pass again
// Run: node scripts/test-attachments-auto.mjs
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113); anchored(): the reds' edits, by their anchor
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let passed = 0, failed = 0;
// the form's follow (主开发 r8529): ALONE this suite read 21.8 / 22.0 s (box / UTC, run 9def665bb-20261203101217-both); its section «⑥ THE FORM»
// took 12.7 s of it (the leg times of the probe run ca4366706-20261203102050-box) — that section runs ONLY in its heavy twin,
// scripts/test-attachments-auto-form.mjs (ATTACHMENTS_AUTO_FORM=1)
const FORM = process.env.ATTACHMENTS_AUTO_FORM === '1';
const ok = (c, name, detail) => { if (typeof name !== 'string') throw new TypeError('a leg\'s name is not a string — its arguments are swapped (test-ci-gate-tiers §7b)'); if (c) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail).slice(0, 600)}`); } };
const A = require(path.join(REPO, 'src/attachment-auto.js'));
const SRC = require('node:fs').readFileSync(path.join(REPO, 'src/attachment-auto.js'), 'utf8');
const MUT = mutantCopies('attachments-auto', REPO);
const MB = 1024 * 1024;

console.log('① the size\'s steps (r6655)');
{
  ok(JSON.stringify(A.AUTO_STEPS) === JSON.stringify([0, 50, 100, 200, 500, 1024, 2048, 5120, 10240, -1]) && A.AUTO_DEFAULT === 200 && A.NO_LIMIT === -1,
    'ONE choice row: Off, 50 MB, 100 MB, 200 MB (the default), 500 MB, 1 GB, 2 GB, 5 GB, 10 GB, No limit — the stored value MB, -1 the one value for «no limit»', A.AUTO_STEPS);
  ok(A.boundOf(200) === 200 * MB && A.boundOf(-1) === Infinity && A.boundOf(0) === 0 && A.boundOf('garbage') === 200 * MB && A.boundOf(137) === 137 * MB,
    'the bound: MB × 2^20; «no limit» Infinity (only the disk\'s floor stops it); Off 0; a stored number no step names still works as itself; garbage reads the default');
  ok(A.autoMBOf(-5) === 200 && A.autoMBOf(-1) === -1 && A.autoMBOf('x') === 200 && A.boundOf(-5) === 200 * MB, 'r7197 (b): ONLY the one stored value means no limit — a stray -5 (or anything unreadable) reads the default, never WIDENS');
  ok(A.isRaise(200, 500) && A.isRaise(0, 50) && A.isRaise(10240, -1) && !A.isRaise(500, 200) && !A.isRaise(-1, 10240) && !A.isRaise(200, 200), 'a RAISE (it starts the keep pass, F2): a larger size, Off → any, any → no limit; a lowering or the same is none');
}

console.log('② the verdict for one file');
{
  const V = (o, s = 200) => A.verdictOf(o, s);
  ok(V({ stated: 10 * MB }).v === 'fetch' && V({ stated: 10 * MB }).bound === 200 * MB, 'a stated size under the size: fetched by itself, the stream bound at the size');
  const w = V({ stated: 300 * MB });
  ok(w.v === 'wait' && w.find && w.find.over.by === 'length' && w.find.over.bytes === 300 * MB && w.find.over.size === 200 * MB, 'a stated size OVER the size: not fetched — marked over by its length; fetched when a person opens it', w);
  ok(V({ stated: null }).v === 'fetch' && V({ stated: null }).bound === 200 * MB && V({}).v === 'fetch', 'an UNSTATED size (every Lark file, A7): fetched by itself, its stream cut at the size');
  ok(V({ stated: 50 * MB * 1000 }, -1).v === 'fetch' && V({ stated: 50 * MB * 1000 }, -1).bound === Infinity, '«no limit»: anything is fetched by itself — only the disk\'s floor stops it');
  ok(V({ stated: 1 }, 0).v === 'off', 'Off: nothing by itself');
  ok(V({ stated: 1, record: { kept: { bytes: 1 } } }).v === 'kept', 'kept: its bytes are on disk — nothing again');
  const R = MUT.load('src/attachment-auto.js', anchored(SRC, '    if (s > size) return', '    if (false) return', 'the stated size not judged'), 'stated');
  ok(R.verdictOf({ stated: 300 * MB }, 200).v === 'fetch', 'RED (the release\'s road: nothing judged by size): a 300 MB file would be fetched by itself under a 200 MB setting');
  // r7197 MUST 3: a road that is NOT streamed keeps the release's memory bound (100 MB) whatever the size — its own find, never re-opened by a raise
  const M = (o, s = 200) => A.verdictOf(o, s, { memoryMax: 100 * MB });
  const mw = M({ stated: 150 * MB });
  ok(mw.v === 'wait' && mw.find.over.by === 'memory' && mw.find.over.size === 100 * MB && M({ stated: null }).bound === 100 * MB && M({ stated: 50 * MB }, -1).bound === 100 * MB
    && M({ stated: 1, record: { over: { by: 'memory', bytes: 150 * MB, size: 100 * MB } } }, -1).v === 'over',
    'r7197 MUST 3: on a road NOT streamed (in memory) a stated 150 MB is never fetched by itself under a 200 MB size — found «memory», never re-opened by a raise; an unstated one is bounded at 100 MB even under no limit', mw);
  const RM = MUT.load('src/attachment-auto.js', anchored(SRC, "    if (mem !== null && s > mem) return { v: 'wait', find: memoryFind(s, mem) };", '', 'no memory bound by its length'), 'memory');
  ok(RM.verdictOf({ stated: 150 * MB }, 200, { memoryMax: 100 * MB }).v === 'fetch', 'RED: a verdict without the road\'s memory bound would fetch the 150 MB body into the hub\'s memory');
}

console.log('③ the finds, never paid twice (A3)');
{
  const V = (record, s = 200, stated = 10 * MB) => A.verdictOf({ stated, record }, s).v;
  ok(V({ gone: { status: 404 } }) === 'gone' && V({ removed: { by: 'limit' } }) === 'removed' && V({ over: { by: 'cut', bytes: 201 * MB, size: 200 * MB } }, 200, null) === 'over',
    'a remembered find — no longer served, removed by the person\'s own limit, found over the size — is never fetched by itself again');
  ok(V({ over: { by: 'cut', bytes: 201 * MB, size: 200 * MB } }, 500, null) === 'fetch' && V({ gone: { status: 404 } }, 500) === 'gone' && V({ removed: { by: 'limit' } }, -1) === 'removed',
    'a RAISE of the size re-opens ONLY the over-size find (gone and removed stay remembered)');
  const c = A.cutFind(200 * MB, 200 * MB + 1, 7), g = A.goneFind(410, 8);
  ok(c.over.by === 'cut' && c.over.size === 200 * MB && c.over.at === 7 && g.gone.status === 410 && A.isGoneAnswer({ status: 404 }) && A.isGoneAnswer({ status: 410 }) && A.isGoneAnswer({ code: 'gone' }) && !A.isGoneAnswer({ status: 500 }),
    'the finds unit 2 writes on unit 1\'s record (files.mark): over by the cut, gone by the vendor\'s 404 / 410 / own code — a 500 is no find');
  const R = MUT.load('src/attachment-auto.js', anchored(SRC, "  if (r.gone) return { v: 'gone' };\n", '', 'the gone find unread'), 'gone');
  ok(R.verdictOf({ stated: 1, record: { gone: { status: 404 } } }, 200).v === 'fetch', 'RED: a find not read back — the vendor would be asked again for a file it no longer serves');
}

console.log('④ the queue\'s overflow (r6655)');
{
  const e = (i, at) => ({ account: 'a', conv: 'c', msg: 'm' + i, att: 'f', msgAt: at });
  const q1 = [], r1 = A.enqueueInto(q1, [e(1, 100), e(2, 200), e(1, 100)], 5);
  ok(q1.length === 2 && r1.added === 2 && r1.dropped === 0 && r1.owedFrom === undefined, 'the same file is queued once; nothing dropped owes nothing');
  const r2 = A.enqueueInto(q1, [e(3, 300), e(4, 400), e(5, 500), e(6, 600)], 4);
  ok(q1.length === 4 && r2.dropped === 2 && r2.owedFrom === 200 && r2.owedTo === 100 && q1[0].msg === 'm3', 'past the bound the OLDEST are dropped — the span they leave (from the newest dropped to the oldest) is OWED (④b: the reducer takes it)', r2);
  const RQ = MUT.load('src/attachment-auto.js', anchored(SRC, "  return { added, dropped: gone.length, owedFrom: gone.length ? (times.length === gone.length ? Math.max(...times) : null) : undefined,", "  return { added, dropped: gone.length, owedFrom: undefined,", 'the overflow owes nothing'), 'owe');
  ok(RQ.enqueueInto([], [e(1, 100), e(2, 200)], 1).owedFrom === undefined, 'RED: an overflow that names no span — the dropped files would be owed by nothing');
  ok(A.needOf(190 * MB, 200) === 190 * MB && A.needOf(null, 200) === 200 * MB && A.needOf(null, -1) === 0 && A.needOf(null, -1, { memoryMax: 100 * MB }) === 100 * MB && A.needOf(null, 200, { memoryMax: 100 * MB }) === 100 * MB,
    'r7197 MUST 1: what a file NEEDS above the floor before a fetch by itself — its stated size; unstated, the bound it may land (the size, or the memory bound); under no limit with nothing stated, nothing beyond the floor');
  ok(A.wakeAfter(0) === 5 * 60e3 && A.wakeAfter(1) === 10 * 60e3 && A.wakeAfter(2) === 20 * 60e3 && A.wakeAfter(30) === 6 * 3600e3 && A.WAKE_MAX_MS === 6 * 3600e3,
    'r7197 (d): the pause\'s wake grows slower while nothing changes — 5, 10, 20 min … at most 6 h');
}

console.log('④b THE KEEP\'s ONE WRITER (主开发 r7334 / r7336): the PURE reducer — its cases, then EVERY sequence of five events');
{
  // r7336 (1): a state of another version — or a broken one — is NO RECORD: the whole history owed once
  ok(A.keepRead({ owed: true, from: null, done: false }) === null && A.keepRead({ v: 1 }) === null && A.keepRead(null) === null
    && A.keepRead({ v: 3, pass: null, owed: null, queued: null, retry: null, round: -1 }) === null && A.keepRead({ v: 3, pass: { from: 'x' }, owed: null, queued: null, retry: null, round: 0 }) === null
    && A.keepRead({ v: 3, pass: { from: null, place: [1] }, owed: null, queued: null, retry: null, round: 0 }) === null && A.keepRead({ v: 2, pass: null, owed: null, queued: null, retry: null, round: 0 }) === null,
    'r7336 (1): a state of another version (or of a broken shape) reads as NO RECORD — never a guess at its fields');
  const first = A.keepStep(A.keepRead({ owed: true, from: 5 }), { t: 'raise', mb: 200 });
  ok(first.state.v === 3 && first.state.owed && first.state.owed.from === null && first.state.owed.to === undefined && first.state.by === 'update' && first.asks.take === true,
    '…and NO RECORD owes the WHOLE history once, its pass asked at once (owed means run)', first.state);
  // N1: a span owed WHILE a pass runs is never touched by that pass's pages (the form: a page carries the pager's PLACE, opaque here —
  // `start` names its pass, `c` stands for where it stands)
  const P = (start, c) => ({ start, c });
  let s = A.keepStep(first.state, { t: 'take', place: P(1, null) }).state;
  s = A.keepStep(s, { t: 'page', place: P(1, 400), done: false }).state;
  s = A.keepStep(s, { t: 'overflow', from: 900, to: 800 }).state;
  s = A.keepStep(s, { t: 'fail', at: 700 }).state;
  s = A.keepStep(s, { t: 'page', place: P(1, 100), done: false }).state;
  s = A.keepStep(s, { t: 'page', place: P(1, 50), done: true }).state;
  const tk = A.keepStep(s, { t: 'take', place: P(2, null) });
  ok(s.pass === null && s.owed.from === 900 && s.owed.to === 800 && s.retry.from === 700 && tk.state.pass.from === 900 && tk.state.pass.to === 800 && tk.state.pass.place.start === 2 && tk.state.owed === null,
    'r7334 N1: the overflow owed WHILE a pass ran stays owed through its pages and its end — the next TAKE takes it; the retry waits apart', s);
  const stale = A.keepStep({ ...tk.state }, { t: 'page', place: P(1, 7), done: false }).state;
  ok(JSON.stringify(stale) === JSON.stringify(tk.state), 'a page of a pass that is no longer the running one moves NOTHING (its place is asked again after every wait)');
  // N2: the retry folds ONLY at an arrival
  const ar = A.keepStep(tk.state, { t: 'arrival' }).state;
  ok(tk.state.retry.from === 700 && ar.retry === null && ar.owed.from === 700 && ar.round === tk.state.round + 1, 'r7334 N2: the retry folds into what is owed ONLY at a fresh ARRIVAL (its round raised); no other event folds it', ar);
  // the stuck page ENDS the pass, said once
  const st0 = A.keepStep(A.keepStep(first.state, { t: 'take', place: P(3, null) }).state, { t: 'page', place: P(3, 50), done: false }).state;
  const stk = A.keepStep(st0, { t: 'page', place: { ...P(3, 50), ceil: { at: 1, key: 'k' } }, done: false });
  ok(stk.state.pass === null && stk.state.ended === 'pager-stuck' && stk.said === 'stuck', 'a page that neither moved the place nor said done ENDS the pass, said once (a lowered ceiling alone is no move)', stk);
  const sr = A.keepStep(st0, { t: 'start', place: P(3, 42) }).state;
  ok(sr.pass && sr.pass.place.c === 42 && sr.pass.from === st0.pass.from, 'the hub\'s START: the running pass takes the place the engine\'s restart rule gave it (r7779), its span unchanged', sr.pass);
  const RS = MUT.load('src/attachment-auto.js', anchored(SRC, "      if (!placeMoved(s.pass.place, e.place)) { over(); s.ended = 'pager-stuck'; said = 'stuck'; break; }   // neither moved nor done: ENDS, said once\n", '', 'the stuck page kept'), 'stuck-kept');
  ok(RS.keepStep(st0, { t: 'page', place: P(3, 50), done: false }).state.pass !== null, 'RED: a reducer that does not judge the pager\'s place keeps the pass on the same page for ever');
  // THE FINDS of r7334: failures counted (3), a low disk's cut (one more try), each lifted by a raise, the round judged
  const f1 = A.failFind(null, 4, 200 * MB, 1), f3 = A.failFind(A.failFind(f1.over, 5, 200 * MB, 2).over, 6, 200 * MB, 3);
  ok(f1.over.n === 1 && !f1.over.stopped && f3.over.n === 3 && f3.over.stopped && A.FAIL_MAX === 3, 'r7334 N2: a failure by itself is COUNTED on the file\'s record — at the THIRD it is a find (stopped)');
  const V = (record, round = 7, s0 = 200) => A.verdictOf({ stated: null, record }, s0, { round }).v;
  ok(V({ over: f1.over }, 4) === 'later' && V({ over: f1.over }, 5) === 'fetch' && V({ over: f3.over }) === 'over' && V({ over: f3.over }, 7, 500) === 'fetch',
    'the verdict: failed in THIS round — later; in an older round — fetched; at its bound — never by itself; a RAISE lifts it');
  const d1 = A.diskFind(null, 300 * MB, Infinity, 1), d2 = A.diskFind(d1.over, 10, Infinity, 2), dFull = A.diskFind(null, 5, Infinity, 3, { full: true });
  const dj = JSON.parse(JSON.stringify(d1.over));   // a find written to the record: Infinity → null
  ok(dj.size === null && A.verdictOf({ stated: null, record: { over: dj } }, -1).v === 'aside', 'a no-limit find written to the record (its size null in JSON) still reads as NO LIMIT — a stored find is never lifted as if raised past 0', dj);
  ok(!d1.over.stopped && d1.over.received === 300 * MB && d2.over.stopped && dFull.over.stopped && A.DISK_TRIES === 2 && A.ASIDE_MAX === 32,
    'r7334 N4: a low disk\'s cut records the bytes it got; at most ONE more try (the second cut stops it); a full aside (32) stops it at once');
  const va = A.verdictOf({ stated: null, record: { over: d1.over } }, -1, { round: 1 });
  ok(va.v === 'aside' && va.need === 300 * MB + 1 && A.verdictOf({ stated: null, record: { over: d2.over } }, -1).v === 'over', 'its one more try waits ASIDE for room above the floor GREATER than what it got (need R + 1); stopped, it is never asked by itself', va);
  // THE ONE QUEUE OBJECT: enqueue in place
  const q0 = [], r0 = A.enqueueInto(q0, [{ account: 'a', conv: 'c', msg: 'm1', att: 'f', msgAt: 1 }, { account: 'a', conv: 'c', msg: 'm2', att: 'f', msgAt: 2 }], 1);
  ok(q0.length === 1 && r0.dropped === 1 && r0.owedFrom === 1 && r0.owedTo === 1 && q0[0].msg === 'm2', 'r7334 N3: the queue object is changed IN PLACE (never replaced); what it drops is owed by its span');

  const it = (t) => ({ account: 'a', conv: 'c', msg: 'm' + t, att: 'f', msgAt: t });
  // r7437 (3): ONE TOTAL of tries a file — a failure and a low disk's cut each count, neither starts the other over
  const alt = A.failFind(A.diskFind(A.failFind(null, 1, 200 * MB, 1).over, 5, 200 * MB, 2).over, 2, 200 * MB, 3);
  ok(alt.over.n === 2 && alt.over.tries === 1 && alt.over.stopped && A.failFind(null, 1, 200 * MB, 1, { stated: 7 }).over.bytes === 7,
    'r7437 (3): a file that alternates a failure and a low disk\'s cut is stopped at THREE tries in ALL (2 failures + 1 cut) — neither kind starts the other over; a failure keeps its stated size (the tile\'s size check)', alt.over);
  const RT = MUT.load('src/attachment-auto.js', anchored(SRC, "const triesOf = (prev) => (prev && (prev.by === 'failures' || prev.by === 'disk') ? { n: Number(prev.n) || 0, tries: Number(prev.tries) || 0 } : { n: 0, tries: 0 });\n", "const triesOf = (prev) => ({ n: prev && prev.by === 'failures' ? Number(prev.n) || 0 : 0, tries: prev && prev.by === 'disk' ? Number(prev.tries) || 0 : 0 });\n", 'each count starts over at the other kind'), 'tries-apart');
  let rf = null; for (let k = 0; k < 6; k++) rf = k % 2 ? RT.diskFind(rf.over, 5, 200 * MB, k) : RT.failFind(rf && rf.over, k, 200 * MB, k);
  ok(!rf.over.stopped, 'RED (this tip: each count started over when the other kind came): six alternating tries and still not stopped — asked at every fresh arrival without bound', rf.over);
  // r7437 (6): a failure owes ITS file's place — one with no time owes nothing (never the whole history from the newest)
  const nt = A.keepStep({ ...tk.state, retry: null }, { t: 'fail', at: null }).state;
  ok(nt.retry === null && JSON.stringify(A.keepStep({ ...tk.state, retry: null }, { t: 'fail', at: 40 }).state.retry) === '{"from":40,"to":40}', 'r7437 (6): a failure with NO message time owes nothing (its find counts it); one with a time owes exactly its place', nt);
  const RN = MUT.load('src/attachment-auto.js', anchored(SRC, "    case 'fail': if (e.at != null && Number.isFinite(Number(e.at))) s.retry = mergeSpan(s.retry, Number(e.at), Number(e.at)); break;", "    case 'fail': s.retry = mergeSpan(s.retry, e.at, e.at); break;", 'the timeless failure owes from the newest'), 'fail-null');
  ok(JSON.stringify(RN.keepStep({ ...tk.state, retry: null }, { t: 'fail', at: null }).state.retry) === '{"from":null}', 'RED (this tip): a failure with no time owes the WHOLE history from the newest (a full re-walk for one file)');
  // r7437 (2) / (7): the shadow holds the file IN FLIGHT; the aside's SMALLEST need is asked first
  ok(JSON.stringify(A.shadowOf([it(5)], [], it(9))) === '{"from":9,"to":5}' && A.shadowOf([], [], null) === null, 'r7437 (2): the shadow holds the file IN FLIGHT beside the queue and the aside');
  const ap = A.asidePick([{ need: 9 }, { need: 2 }, { need: 2, x: 1 }]);
  ok(ap.need === 2 && !ap.x && A.asidePick([]) === null, 'r7437 (7): the aside\'s SMALLEST need is asked first (the first of equals) — a smaller entry behind a held one goes when there is room', ap);
  // THE MODEL (r7336; r7437): the reducer, ONE queue object (bound 3), its aside (bound 1) and the ONE file IN FLIGHT; a history of five
  // messages (pages of 2), arrivals 6 and 7; a worker that PICKS (the REAL verdict decides: fetch, later, aside, over) and later ENDS its
  // file — kept, failed, or cut by a low disk (the REAL finds count it) — so a start of the hub can fall between a pick and its end; a
  // sync page (the engine's own event at a history page with no fresh record: a raise with no change). EVERY sequence of five of its ten
  // actions, checked after each: (Q) the persisted shadow is the span of what the queue, the aside AND the flight hold; (L1) no stored
  // file is in no pass, owed span, retry, queue, aside, flight or find; (L2) no file is put in flight at its bound (unless a raise came
  // since), nor one that failed since the last ARRIVAL or raise — judged by what the REAL verdict let through
  const ACTS = ['page', 'pick', 'ok', 'fail', 'disk', 'arrival', 'sync', 'start', 'raise', 'take'];
  // Each PREFIX is played ONCE: a node of the tree of sequences is a copy of its parent's world with one more action (the same checks,
  // after every action, as replaying each sequence from its start); the reducer and the finds are PURE (replaced, never changed in
  // place), so the keep state and a file's record are shared by reference and only the model's own arrays and files are copied
  const lawOf = (M2) => {
    let m = null;
    const file = () => ({ rec: {}, failArr: -1, failRaise: -1, stopRaise: -1 });
    const ev = (e) => { const r = M2.keepStep(m.keep, e); m.keep = r.state; if (r.asks.take) m.keep = M2.keepStep(m.keep, { t: 'take', place: { start: ++m.takes, c: null } }).state; };   // the engine starts an owed pass at once
    const holds = () => [m.q.map(it), m.aside.map(it), m.fly != null ? it(m.fly) : null];
    const shadow = () => { const [q, a, f] = holds(); ev({ t: 'shadow', span: M2.shadowOf(q, a, f) }); };   // the engine's autoShadow
    const enq = (ts) => { const qi = m.q.map(it), r = M2.enqueueInto(qi, ts.map(it), 3); m.q = qi.map((x) => x.msgAt); if (r.dropped) ev({ t: 'overflow', from: r.owedFrom, to: r.owedTo }); shadow(); };
    const found = (x, over) => { x.rec = over ? { over } : x.rec; if (over && over.stopped) x.stopRaise = m.raises; };
    const pick = () => {
      if (m.fly != null) return;   // ONE file in flight an account
      const fromAside = m.aside.length > 0, list = fromAside ? m.aside : m.q;
      if (!list.length) return;
      const t = list.shift(), x = m.f[t];
      const v = M2.verdictOf({ stated: null, record: x.rec }, m.mb, { round: m.keep.round }).v;   // THE REAL VERDICT
      if (v === 'aside' && !fromAside) { if (!m.aside.includes(t)) { if (m.aside.length >= 1) found(x, { ...x.rec.over, stopped: true }); else m.aside.push(t); } shadow(); return; }
      if (v !== 'fetch' && v !== 'aside') { shadow(); return; }   // kept, over, later (its retry stands): nothing asked
      if (x.rec.over && x.rec.over.stopped && x.stopRaise === m.raises) m.bad = m.bad || `put file ${t} in flight at its bound`;   // (L2)
      if (x.failArr === m.arrivals && x.failRaise === m.raises) m.bad = m.bad || `put file ${t} in flight though it failed since the last arrival or raise`;   // (L2)
      m.fly = t;   // in flight: the span stands (the engine writes nothing here)
    };
    const end = (outcome) => {
      if (m.fly == null) return;
      const t = m.fly, x = m.f[t];
      if (outcome === 'ok') x.rec = { kept: true };
      else if (outcome === 'fail') { found(x, M2.failFind(x.rec.over, m.keep.round, M2.boundOf(m.mb), 0).over); x.failArr = m.arrivals; x.failRaise = m.raises; if (!x.rec.over.stopped) ev({ t: 'fail', at: t }); }
      else { found(x, M2.diskFind(x.rec.over, 1, M2.boundOf(m.mb), 0, { full: m.aside.length >= 1 }).over); if (!x.rec.over.stopped) m.aside.push(t); }
      m.fly = null; shadow();   // its END folded: the shadow written once
    };
    const acts = {
      page: () => {   // the pager's page: the records of the pass's span strictly before the one read last (its place's `c`), pages of 2
        const p = m.keep.pass; if (!p || !p.place) return;
        const c = p.place.c, from = c !== null ? c - 1 : p.from;
        const avail = m.stored.filter((t) => (from === null || t <= from) && (p.to === undefined || t >= p.to)).sort((a, b) => b - a), pg = avail.slice(0, 2);
        if (pg.length) enq(pg);
        ev({ t: 'page', place: { start: p.place.start, c: pg.length ? pg[pg.length - 1] : c }, done: pg.length >= avail.length });
      },
      pick, ok: () => end('ok'), fail: () => end('fail'), disk: () => end('disk'),
      arrival: () => { if (m.next > 7) return; const t = m.next++; m.stored.push(t); m.f[t] = file(); ev({ t: 'raise', mb: m.mb }); m.arrivals++; ev({ t: 'arrival' }); enq([t]); },   // the engine's autoStarts(fresh) then its door
      sync: () => ev({ t: 'raise', mb: m.mb }),   // a history page of the timed sync with no fresh record: the engine's autoStarts, no fold, nothing handed
      start: () => { m.q = []; m.aside = []; m.fly = null; ev({ t: 'start' }); },   // the restart lost the queue, the aside AND the fetch in flight
      raise: () => { m.mb += 100; m.raises++; ev({ t: 'raise', mb: m.mb }); },   // the REAL verdict lifts a find found under a smaller size
      take: () => ev({ t: 'take', place: { start: ++m.takes, c: null } }),
    };
    const cov = (sp, t) => !!sp && (sp.from === null || t <= sp.from) && (sp.to === undefined || t >= sp.to);
    const covP = (p, t) => cov(p, t) && (!p.place || p.place.c === null || t < p.place.c);   // the pass: its span, less what it has read
    const check = (k) => {
      const [q, a, f] = holds(), want = JSON.stringify(M2.spanOfItems(q, a, f ? [f] : []) ?? null), got = JSON.stringify(m.keep.queued ?? null);
      if (want !== got) return `(Q) after ${k}: the shadow ${got} is not the span of what the queue, the aside and the flight hold ${want}`;
      for (const t of m.stored) { const x = m.f[t]; if (x.rec.kept || (x.rec.over && x.rec.over.stopped) || m.q.includes(t) || m.aside.includes(t) || m.fly === t || covP(m.keep.pass, t) || cov(m.keep.owed, t) || cov(m.keep.retry, t)) continue; return `(L1) after ${k}: file ${t} is in nothing`; }
      return m.bad;
    };
    const copy = (x) => { const f = {}; for (const t of Object.keys(x.f)) f[t] = { ...x.f[t] }; return { ...x, stored: x.stored.slice(), q: x.q.slice(), aside: x.aside.slice(), f }; };
    return (n) => {
      m = { keep: null, stored: [1, 2, 3, 4, 5], next: 6, q: [], aside: [], fly: null, f: {}, arrivals: 0, raises: 0, mb: 200, bad: null, takes: 0 };
      for (const t of m.stored) m.f[t] = file();
      ev({ t: 'raise', mb: 200 });
      let leaves = 0;
      const walk = (at, path) => {
        for (const k of ACTS) {
          m = copy(at); acts[k]();
          const seq = [...path, k], b = check(k);
          if (b) return `${seq.join(' → ')}: ${b}`;
          if (seq.length === n) { leaves++; continue; }
          const deeper = walk(m, seq);
          if (deeper) return deeper;
        }
        return null;
      };
      const bad = walk(m, []);
      return { n: leaves, bad };
    };
  };
  const exhaust = (M2) => lawOf(M2)(5);
  const t0 = Date.now(), own = exhaust(A);
  ok(own.bad === null && own.n === 100000, `r7336 / r7437: EVERY sequence of five of the ten actions (${own.n}) keeps the laws — the shadow holds the queue, the aside and the flight; no file is in nothing; the real verdict puts nothing in flight at its bound or within its round (${Date.now() - t0} ms)`, own);
  const RO = MUT.load('src/attachment-auto.js', anchored(SRC, "      s.pass = { ...s.pass, place: e.place };\n", "      s.pass = { ...s.pass, place: e.place }; s.owed = null;\n", 'the overwrite'), 'overwrite');
  const red = exhaust(RO);
  ok(red.bad !== null && /\(L1\)/.test(red.bad), 'RED (r7334\'s overwrite: a pass\'s page clears what was owed while it ran): the search finds a file in nothing', red.bad);
  const RF = MUT.load('src/attachment-auto.js', anchored(SRC, "const shadowOf = (queue, aside, inflight = null) => spanOfItems(queue || [], aside || [], inflight ? [inflight] : []);\n", "const shadowOf = (queue, aside, inflight = null) => spanOfItems(queue || [], aside || []);\n", 'the shadow without the flight'), 'no-flight');
  const redF = exhaust(RF);
  ok(redF.bad !== null && /\((Q|L1)\)/.test(redF.bad) && /pick/.test(redF.bad), 'RED (this tip: the shadow without the file in flight): the search finds the picked file in no span (a start between its pick and its end loses it)', redF.bad);
  const RL = MUT.load('src/attachment-auto.js', anchored(SRC, "    if (r.over.by === 'failures' && round !== null && r.over.round === round) return { v: 'later' };", "    if (false) return { v: 'later' };", 'no «later»'), 'no-later');
  const redL = exhaust(RL);
  ok(redL.bad !== null && /failed since the last arrival/.test(redL.bad), 'RED (a verdict with no «later»): the search finds a file put in flight again with no arrival — law 2 judged by the REAL verdict', redL.bad);
}

console.log('⑤ the settings row (r6655): the steps as one choice row, the stored value MB');
{
  const { SETTINGS_SCHEMA } = await import(pathToFileURL(path.join(REPO, 'src/lib/settings-schema.js')).href);
  const row = SETTINGS_SCHEMA['channels.attachmentAutoMB'] || {};
  const vals = (row.options || []).map((o) => o.value);
  ok(row.type === 'enum' && row.numeric === true && row.default === A.AUTO_DEFAULT && JSON.stringify(vals) === JSON.stringify(A.AUTO_STEPS) && /No limit/.test(String((row.options || []).slice(-1)[0] && row.options.slice(-1)[0].label)),
    'ONE choice row, its steps the module\'s own (Off … No limit by its name), numeric (stored as a number of MB), default 200', vals);
  const H = require(path.join(REPO, 'src/settings-held-strict.js'));
  const strict = H.STRICT_WHILE_HELD && H.STRICT_WHILE_HELD['channels.attachmentAutoMB'];
  ok(!!strict && strict.kind === 'vendor' && strict.strict === 0, 'while the settings are held (B-225b): its strict side is Off — nothing is fetched by itself (a vendor call)', strict);
  const E = require('node:fs').readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  ok(/'channels\.attachmentAutoMB': \{ dflt: 200, min: -1, max: 1048576 \}/.test(E), 'the engine\'s bound: default 200, -1 (no limit) its lowest value, 1 TB its highest');
  const UI = require('node:fs').readFileSync(path.join(REPO, 'src/lib/settings-ui.js'), 'utf8');
  ok(/this\.settings\.set\(path, schema\.numeric \? Number\(select\.value\) : select\.value\)/.test(UI), 'the settings window stores a numeric choice as a NUMBER (a later step added changes no stored value)');
}

console.log('⑥ THE ENGINE: the door queues and answers at once; the worker fetches through the one road behind its gates');
{
  const fs = require('node:fs');
  const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
  const CH = require(path.join(REPO, 'src/channels/index.js'));
  const fake = require(path.join(REPO, 'src/channels/fake.js'));
  const REC = require(path.join(REPO, 'src/channel-record.js'));
  const ROOT = scratch('att-auto');
  const quiet = { log() {}, warn() {}, error() {} };
  // r11014 (the 2.369.440 cut's placed red, r10997): A POSITIVE READ WAITS ON THE FACT IT JUDGES, under ONE named bound — never a fixed sleep
  // before it (the A7 leg read its record 80 ms after the vendor's call; at load 31 the cut had not written it yet: «rc null»). The bound is
  // a count of looks 5 ms apart (FACT_LOOKS, 5 s at the least — a fast suite holds no wall-clock bound); past it the leg is red with what it read
  const FACT_LOOKS = 1000;
  const untilFact = async (read, judge) => { let v; for (let i = 0; i < FACT_LOOKS; i++) { v = await read(); if (judge(v)) return { ok: true, v, looks: i + 1 }; await new Promise((r) => setTimeout(r, 5)); } return { ok: false, v, looks: FACT_LOOKS }; };
  // 主开发 r13598 (lane bl-tests-a): FACT_LOOKS in settle's terms (its looks 5 ms apart, as untilFact's) — a positive read's wait rides it.
  // 主开发 r13904: settle's own default IS that bound (it was 4000 ms): a wait that names no bound waits on its fact under it, in the fast
  // row and in the heavy twin's FORM legs alike. A number handed to settle is a LOOK — a window in which something must NOT come, or a
  // red copy waiting its window out by design — never a bound on a fact
  const FACT_MS = FACT_LOOKS * 5;
  const settle = async (pred, ms = FACT_MS) => { for (let i = 0; i < ms / 5; i++) { if (pred()) return true; await new Promise((r) => setTimeout(r, 5)); } return pred(); };
  // a scripted vendor: one conversation, its messages each with ONE file; each file's bytes and stated size scripted. A file may HOLD its
  // body until the test releases it (`gate`: a promise), BREAK it part way (`breakAt`), or answer 429 (`say`); `said` = the length the
  // vendor states for a streamed body
  const worldOf = (files) => {
    const W = { recs: [], calls: [], script: {}, pages: 0 };
    files.forEach((f, i) => W.recs.push({ vendorId: `m${i}`, at: Date.UTC(2026, 10, 30, 12, 0, i), author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: f.name, attachments: [{ id: `f${i}`, name: f.name, mime: f.mime || 'application/pdf', bytes: f.stated }] }));
    files.forEach((f, i) => { W.script[`f${i}`] = f; });
    return W;
  };
  // r7197 MUST 3: a STREAMED road (the `attachmentsStreamed` capability: Lark, Slack) answers asked bodies as a stream of chunks; the
  // stand-in's otherwise answers in memory (Gmail's road)
  const streamOf = (f) => (async function* body() {
    if (f.gate && !f.gated) { f.gated = true; await f.gate; }   // held on its FIRST fetch only
    const n = f.real || 16, chunk = Math.min(n, 256 * 1024);
    for (let at = 0, i = 0; at < n; at += chunk, i++) {
      if (f.breakAt !== undefined && i === f.breakAt) throw new CH.ChannelError('transport', 'the connection dropped (a stand-in)');
      if (f.enospcAt !== undefined && at >= f.enospcAt && (f.enospcTimes ?? Infinity) > (f.enospcSeen = (f.enospcSeen || 0)) ) { f.enospcSeen++; throw Object.assign(new Error('no space left (a stand-in disk)'), { code: 'ENOSPC' }); }
      yield Buffer.alloc(Math.min(chunk, n - at), 7);
    }
  })();
  const moduleOf = (W, { streamed = false } = {}) => ({
    kind: 'pics',
    caps: { ...fake.fakePoll.caps, receive: 'poll', attachments: 'fetch', ...(streamed ? { attachmentsStreamed: true } : {}), olderHistory: 'page', budget: { unit: 'request', default: W.budget || 600, settingKey: null, metered: true }, ...(W.pace ? { pace: W.pace } : {}) },
    create(record, deps) {
      const meter = deps.meter || (() => {});
      W.deps = deps;   // the pace legs' reader stands in the pace through the adapter's own door (deps.pace, then the meter)
      const rec = (m) => REC.makeRecord({ adapterId: record.id, convId: 'room', vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: m.attachments, threadKey: 'room', raw: {} });
      return {
        auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { meter(1); return { conversations: [REC.makeConversation({ id: 'room', title: 'Room', kind: 'group', lastAt: W.recs[W.recs.length - 1].at }), ...(W.room2 ? [REC.makeConversation({ id: 'room2', title: 'Room 2', kind: 'group', lastAt: W.recs[W.recs.length - 1].at })] : [])], cursor: null, complete: true }; },   // `room2`: a leg's second room whose history waits on its gate (a pass held open)
        async convCaps() { meter(1); return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        async history(convId) { meter(1); if (convId === 'room' && W.roomEmpty) return { records: [], anchor: null, reachedAnchor: true, complete: true }; if (convId === 'room2' && W.room2) { W.room2Reached = true; await W.room2; return { records: [], anchor: null, reachedAnchor: true, complete: true }; } if (W.historySay === '429') throw new CH.ChannelError('rate-limited', 'HTTP 429', { retryable: true, detail: { retryAfterSec: 30 } }); return { records: W.recs.map(rec), anchor: W.recs[W.recs.length - 1].vendorId, reachedAnchor: true, complete: true }; },   // `historySay` 429: a leg's vendor wait
        async older() { meter(1); return { records: [], exhausted: true }; },
        async fetchAttachment(id, { attachmentId, streamed: asked = false } = {}) {
          if (W.pace && !W.unpaced && typeof deps.pace === 'function') { W.pacing = (W.pacing || 0) + 1; await deps.pace(1); }   // a declared pace: the fetch is paced as Slack's (the pace, then the meter); `unpaced` = the poll fake's shape (a red)
          meter(1); W.calls.push(attachmentId);
          if (typeof W.onCharge === 'function') W.onCharge(1);   // a leg's log of every unit charged, in its order
          if (typeof W.clockOf === 'function') (W.callsAt = W.callsAt || []).push(W.clockOf());   // a leg's pace clock at the vendor's call
          const f = W.script[attachmentId] || {};
          if (f.say === '429') throw new CH.ChannelError('rate-limited', 'HTTP 429', { retryable: true, detail: { retryAfterSec: 9 } });
          if (streamed && asked) { const st = streamOf(f); st.cancel = () => { W.cancels = (W.cancels || 0) + 1; return st.return(); }; return { stream: st, length: f.said !== undefined ? f.said : (f.stated ?? null), mime: f.mime || 'application/pdf', name: f.name }; }   // r7437 (4): a body ENDED by its cancel is counted
          if (f.gate && !f.gated) { f.gated = true; await f.gate; }
          return { data: Buffer.alloc(f.real || 16, 7), mime: f.mime || 'application/pdf', name: f.name };
        },
      };
    },
  });
  const MB = 1024 * 1024;
  /** THE KEEP PASS's READER's stand-in (the form: the account-wide pager reads ONE conversation's page a step through it; lane lg-rewind's
   *  cold door in the product): the stored log of a conversation, the `limit` newest strictly before the boundary (before, beforeId),
   *  oldest first — read from the store's own sync reader, a page yielding the loop as I/O does; `hold` holds the `holdAt`-th page */
  const pagerOf = (W, eng, { holdAt = 0, hold = null, failConv = null, right = false, seen = null } = {}) => async (a, c, { before = null, beforeId = null, limit = 200, again = false } = {}) => {
    W.pages++;
    if (right && again) return { records: [] };   // B-9692: a conversation that was read right answers nothing to the pass that comes back once
    (W.pagesBy = W.pagesBy || {})[c] = (W.pagesBy[c] || 0) + 1;   // r8656 (2): the pages read of each conversation
    (W.pageSeq = W.pageSeq || []).push(c);   // and their order (who reads again after a restart: MAIN, or TAIL and the owed queue)
    if (seen) seen(eng(), c, W.pagesBy[c]);   // a leg's own step, placed at a page (r18058)
    if (failConv && c === failConv) { W.fails = (W.fails || 0) + 1; return { failed: true, error: 'EIO (a stand-in log that cannot be read)' }; }   // the form's follow (r8539 (1))
    if (hold && W.pages === holdAt) await hold;   // a page held until the leg releases it (r7334 N1: what is owed meanwhile)
    await new Promise((r) => setImmediate(r));   // a page is I/O: it yields the loop
    const all = eng().store.readTail(a, c, { limit: 5000 });
    const ob = (r) => before === null || Number(r.at) < Number(before) || (Number(r.at) === Number(before) && beforeId !== null && String(r.vendorId || '') < String(beforeId));
    return { records: all.filter(ob).slice(-limit) };
  };
  async function rig(name, files, { mb = 200, seams = {}, E0 = ENG, streamed = false, reuse = false, autoKeep = undefined, pass = true, start = false, pager = null, onWorld = null, clock = null, warns = null, real = false, disk = null, budget = null, ss = null, realDisk = false, pace = null, paceClock = null, sleep = null } = {}) {
    const W = worldOf(files), registry = CH.createChannelRegistry();
    if (budget) W.budget = budget;   // the form's share leg: a small minute (no pace is declared by the stand-in: nothing waits on a per-second bucket)
    if (pace) W.pace = pace;   // the pace leg's own declaration (a per-second bucket), its clock the leg's (`paceClock`)
    if (typeof onWorld === 'function') onWorld(W);   // a leg's stand-ins that watch the vendor's calls
    registry.register(moduleOf(W, { streamed }));
    const dataDir = path.join(ROOT, name);
    fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
    const adaptersFile = path.join(dataDir, 'channels', 'adapters.json');
    if (!reuse) fs.writeFileSync(adaptersFile, JSON.stringify({ v: 1, adapters: [{ id: 'pics', kind: 'pics', label: 'pics', enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0 }] }));
    if (autoKeep !== undefined) { const j = JSON.parse(fs.readFileSync(adaptersFile, 'utf8')); j.adapters[0].autoKeep = autoKeep; fs.writeFileSync(adaptersFile, JSON.stringify(j)); }
    const bc = [];   // what the engine pushed to the clients
    let eng = null;
    const sm = pager ? { ...seams, pageOf: pagerOf(W, () => eng, pager) } : seams;
    const logOf = warns ? { ...quiet, warn: (x) => warns.push(String(x)) } : quiet;
    eng = E0.create({ dataDir, registry, env: {}, now: () => Date.now() + (clock ? clock.skew : 0), broadcast: (m) => bc.push(m), serverSetting: (k) => (k === 'channels.attachmentAutoMB' ? (typeof mb === 'function' ? mb() : mb) : ss && k in ss ? ss[k] : undefined), liveSessions: () => [], log: logOf, autoSeams: sm, autoKeepPage: pager ? (pager.limit0 || 2) : undefined, ...(real ? { autoReal: true } : {}), ...(realDisk ? {} : { diskRead: () => (typeof disk === 'function' ? disk() : disk) }), ...(paceClock ? { paceClock } : {}), ...(sleep ? { sleep } : {}) });   // the form: `real` = the channels' wiring's readers; the disk read is the leg's
    if (pass) await eng.pass('pics', { force: true });
    if (start) eng.start();
    const keepOf = () => (JSON.parse(fs.readFileSync(adaptersFile, 'utf8')).adapters.find((x) => x.id === 'pics') || {}).autoKeep;
    return { W, eng, dataDir, bc, keepOf };
  }
  const OPEN = { floorHold: async () => null, share: () => null };   // stand-ins: the floor read above it, the background share has room
  const files = [{ name: 'small.pdf', stated: 10 * MB, real: 64 }, { name: 'big.mp4', stated: 300 * MB, real: 64 }, { name: 'lark.bin', stated: null, real: 64 }];
  {
    const R = await rig('held', files);   // the seams as this base ships them: every one HOLDS (r6691)
    await settle(() => { const v0 = R.eng.autoView('pics'); return !!(v0.paused && v0.queued === 3); });   // (e): a POSITIVE fact first — the worker read the floor
    const v = R.eng.autoView('pics');
    ok(R.W.calls.length === 0 && v.paused && v.paused.why === 'unread' && v.queued === 3, 'r6691: in this base the floor\'s reader is not here — its seam HOLDS: three files queued, NOTHING fetched by itself, the card says paused (unread)', { calls: R.W.calls, v });
  }
  {
    const R = await rig('open', files, { seams: OPEN, streamed: true });   // the streamed road (r7197: on the road in memory a 300 MB file is the memory bound's find)
    await settle(() => R.W.calls.length >= 2);
    const spec = (i) => ({ account: 'pics', kind: 'pics', conv: 'room', msg: `m${i}`, msgAt: Date.UTC(2026, 10, 30, 12, 0, i), att: `f${i}` });   // the layout's month: the message's own time
    // the two facts the leg judges, waited on: the 10 MB file KEPT, the 300 MB one's record saying «over»
    const f1 = await untilFact(async () => ({ g0: await R.eng.store.files.get(spec(0)), r1: await R.eng.store.files.recordOf(spec(1)) }), (x) => !!(x.g0 && x.g0.file && x.r1 && x.r1.over));
    const g0 = f1.v.g0, r1 = f1.v.r1;
    ok(f1.ok && JSON.stringify(R.W.calls.slice().sort()) === '["f0","f2"]' && g0.file && r1.over.by === 'length' && r1.over.size === 200 * MB,
      `the live sync's stored message: the 10 MB file and the size-less one FETCHED BY THEMSELVES and kept; the 300 MB one NOT fetched — remembered over by its length${f1.ok ? '' : ` — NOT SAID within ${FACT_LOOKS} looks`}`, { calls: R.W.calls, kept: !!(g0 && g0.file), over: r1 && r1.over, looks: f1.looks });
    const before = R.W.calls.length;
    const handedAgain = R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'keep' });
    await settle(() => handedAgain.queued === 3 && R.eng.autoView('pics').queued === 0);   // (e): handed, and every one JUDGED (the queue drained)
    ok(R.W.calls.length === before, 'never paid twice (A3): handed again, the kept files and the remembered over-size one are NOT asked of the vendor again', { before, after: R.W.calls.length });
    // the card's KEPT line: unit 1's tally, asked where the engine changed kept files (here the two landings) — never by a view; the
    // view says the last answer (two files, 64 bytes each)
    const keptOk = await settle(() => { const k = R.eng.autoView('pics').kept; return !!k && k.files === 2; });
    const kv = R.eng.autoView('pics').kept;
    ok(keptOk && kv.files === 2 && kv.bytes === 128 && R.W.calls.length === before, 'the card\'s kept count and size: unit 1\'s files.tallyOf (walked off the loop, kept current by its landings) — the view answers at once and says the last known', kv);
  }
  {
    const R = await rig('cut', [{ name: 'lark.bin', stated: null, real: 3 * MB }], { mb: 0, seams: OPEN });
    await settle(() => R.eng.store.readTail('pics', 'room', { limit: 10 }).length === 1);   // (e): the message IS stored (the door was handed it) …
    await new Promise((r) => setTimeout(r, 40));   // a LOOK, not a wait: no fact stands for a call that must not come — its window said
    ok(R.W.calls.length === 0, 'Off: nothing is fetched by itself in a 40 ms look after the message is stored (the RED of the door\'s first line: the release fetched nothing either — here the size says so)');
  }
  {
    // the bound cut on an unstated size (A7): a 1 MB setting is not a step a person picks — the stored number still works as itself
    const R = await rig('bound', [{ name: 'lark.bin', stated: null, real: 3 * MB }], { mb: 1, seams: OPEN });
    await settle(() => R.W.calls.length >= 1);
    const spec = { account: 'pics', kind: 'pics', conv: 'room', msg: 'm0', msgAt: Date.UTC(2026, 10, 30, 12, 0, 0), att: 'f0' };
    // the fact the leg judges, waited on: the record says «over» (the cut writes it at the END of its road)
    const f7 = await untilFact(async () => ({ g: await R.eng.store.files.get(spec), rc: await R.eng.store.files.recordOf(spec) }), (x) => !!(x.rc && x.rc.over));
    const g = f7.v.g, rc = f7.v.rc;
    ok(f7.ok && R.W.calls.length === 1 && (!g || !g.file) && rc.over.by === 'cut' && rc.over.size === MB, `an UNSTATED size (A7): its stream cut at the size — nothing lands by itself, remembered over by the cut${f7.ok ? '' : ` — NOT SAID within ${FACT_LOOKS} looks`}`, { rc: rc && rc.over, kept: !!(g && g.file), looks: f7.looks });
  }
  {
    const R = await rig('slow', [{ name: 'a.pdf', stated: 1 * MB, real: 16, say: '429' }], { seams: OPEN });
    await settle(() => R.W.calls.length >= 1);
    const f4 = await untilFact(async () => R.eng.autoView('pics'), (x) => !!(x && x.waiting && x.waiting.sec > 0));   // the fact the leg judges: the card says waiting
    const v = f4.v;
    ok(f4.ok && R.W.calls.length === 1 && v.queued === 1, `the vendor's «slow down» (429) is obeyed for its stated time — the file stays queued, the card says waiting${f4.ok ? '' : ` — NOT SAID within ${FACT_LOOKS} looks`}`, { view: v, looks: f4.looks });
  }
  { // B-54e3 (主开发 r16411): THE MESSAGE'S LOG COULD NOT BE READ just now — this computer's disk, no failure of the file: it goes to the END of the
    // queue and its conversation waits (at most five minutes: a turn here is longer), the next file is tried first then, and once the log reads it is fetched by itself
    const src = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8'), LINE = /\n    if \(code === 'saved-messages-unread'\) \{ const q = [^\n]*q\.push\(it\); return; \}\n/.exec(src)[0];
    const copy = (to, tag) => MUT.load('src/server/channels-engine.js', anchored(src, LINE, to, tag), tag);
    const blindLog = async (E0, tag) => {
      const clock = { skew: 0 }, R = await rig(`log-unread-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 16 }, { name: 'b.pdf', stated: 1 * MB, real: 16 }], { E0, seams: OPEN, pass: false, clock }), st = R.eng.store;
      const find = st.lookUpRecord; let bad = null, looks = 0, shut = true;   // the first message asked for is the one whose lines are not to be read
      st.lookUpRecord = async (a, c, m) => { bad = bad || String(m); if (shut && String(m) === bad) { looks++; return { record: null, unread: 'EIO' }; } return find(a, c, m); };
      await R.eng.pass('pics', { force: true });
      const spec = (m) => ({ account: 'pics', kind: 'pics', conv: 'room', msg: m, msgAt: Date.UTC(2026, 10, 30, 12, 0, Number(m.slice(1))), att: `f${m.slice(1)}` }), own = tag === 'own', out = { waited: await settle(() => looks >= 1 && (tag === 'failure' || R.eng.autoView('pics').waiting !== null)), says: (R.eng.autoView('pics').waiting || {}).code || null };
      const other = bad === 'm0' ? 'f1' : 'f0', turn = async (done) => { clock.skew += 301e3; R.eng.attachmentsAuto('pics', 'room', st.readTail('pics', 'room', { limit: 10 }), { by: 'keep' }); return settle(done, own ? FACT_MS : 150); };   // a red's turn is a look: what must not come
      for (let k = 0; k < (tag === 'failure' ? 2 : 6); k++) { const n = looks; await turn(() => looks > n); }   // the failure's red waits each of its turns out: nothing comes
      const rec = await st.files.recordOf(spec(bad)); out.other = R.W.calls.includes(other); out.counted = !!(rec && rec.over); out.looks = looks; out.early = R.W.calls.length;
      shut = false; for (let k = 0; k < (tag === 'failure' ? 1 : 3) && !R.W.calls.includes(`f${bad.slice(1)}`); k++) await turn(() => R.W.calls.includes(`f${bad.slice(1)}`));
      out.then = R.W.calls.includes(`f${bad.slice(1)}`); try { R.eng.stop(); } catch { /* stopped */ } return out;
    };
    const [u, uf, uh] = await Promise.all([blindLog(ENG, 'own'), blindLog(copy('\n', 'log-unread-is-a-failure'), 'failure'), blindLog(copy(LINE.replace('q.push(it)', 'q.unshift(it)'), 'log-unread-at-the-head'), 'head')]);   // each its own rig and clock
    ok(u.waited && u.says === 'saved-messages-unread' && u.other && !u.counted && u.looks >= 4 && u.early === 1 && u.then, 'a file whose message\'s log cannot be read just now: not counted against it however often, the other file fetched meanwhile, and it is fetched once the log reads', u);
    ok(uf.counted && !uf.then, 'RED (counted as the file\'s failure): its record says so and no turn asks for it again', uf);
    ok(!uh.counted && !uh.other, 'RED (put back at the head): the other file waits for as long as that log cannot be read', uh);
    // …and ONLY THAT CONVERSATION waits (主开发 r16460 (c)): another's file goes on at once; one try a wait for its whole log — five seconds, twice as long at each refusal in a
    // row, five minutes at the most — and the card's words are pushed when they change, never at each try
    const roomScene = async (E0, tag) => {
      let T = null; const ms = tag === 'account' ? 150 : FACT_MS, clock = { get skew() { return T === null ? 0 : T - Date.now(); } };   // from the hand on the engine's clock stands, and the leg moves it
      const R = await rig(`log-room-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 16 }, { name: 'b.pdf', stated: 1 * MB, real: 16 }], { E0, seams: OPEN, pass: false, clock, onWorld: (W) => { W.room2 = Promise.resolve(); W.roomEmpty = true; } });
      const made = {}, rec = (convId, m) => { made[m.vendorId] = REC.makeRecord({ adapterId: 'pics', convId, vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: m.attachments, threadKey: convId, raw: {} }); return made[m.vendorId]; };
      const two = R.W.recs.map((m) => rec('room', m)), other = rec('room2', { ...R.W.recs[0], vendorId: 'm9', text: 'c.pdf', attachments: [{ id: 'f9', name: 'c.pdf', mime: 'application/pdf', bytes: 1 * MB }] });
      let looks = 0, bare = 0, shut = true; R.eng.store.lookUpRecord = async (a, c, m) => { if (shut && c === 'room') { looks++; if (!waits()) bare++; return { record: null, unread: 'EIO' }; } return { record: made[m] || null, unread: null }; };
      const nap = (ms) => new Promise((r) => setTimeout(r, ms)), kick = () => R.eng.attachmentsAuto('pics', 'room', two, { by: 'keep' }), waits = () => (R.eng.autoView('pics').waiting || {}).code === 'saved-messages-unread';
      const pushes = () => R.bc.filter((m) => m && m.type === 'channels-updated' && !(m.changedKeys || []).length).length;
      await R.eng.pass('pics', { force: true }); T = Date.now(); kick();
      const out = { first: await settle(() => looks >= 1 && waits()) && looks === 1 };
      R.eng.attachmentsAuto('pics', 'room2', [other], { by: 'live' }); out.other = await settle(() => R.W.calls.includes('f9') && (R.eng.autoView('pics').kept || {}).files >= 1, ms);   // the clock stands: at once, or not (and the card's kept line, a push of its own, is said)
      if (tag === 'account') { try { R.eng.stop(); } catch { /* stopped */ } return out; }
      const back = () => R.eng.autoView('pics').queued === 2 && waits();   // the try's end is folded: its file stands in the queue again
      await settle(back, ms); await nap(60); const p0 = pushes(); bare = 0; out.waits = [];
      for (const s of [5, 10, 20, 40, 80, 160, 300, 300]) {
        const n = looks; T += s * 1000 - 1000; kick(); await nap(20); const early = looks - n;   // a LOOK: a second before its time nothing is asked
        T += 1010; kick(); await settle(() => looks > n && back(), ms); out.waits.push(early === 0 && looks === n + 1 ? s : `${s}: ${early} early, ${looks - n} in all`);
      }
      await nap(60); out.pushed = pushes() - p0; out.bare = bare; const p1 = pushes();   // `bare`: tries the card had no words at
      for (const f of ['f0', 'f1']) Object.defineProperty(R.W.script, f, { get() { throw new CH.ChannelError('transport', 'the connection dropped (a stand-in)'); } });   // nothing lands at the end: what is pushed is the end of the wait
      shut = false; T += 301e3; kick(); out.then = await settle(() => ['f0', 'f1'].every((x) => R.W.calls.includes(x)) && R.eng.autoView('pics').queued === 0, ms); await nap(60); out.ended = pushes() - p1;
      try { R.eng.stop(); } catch { /* stopped */ } return out;
    };
    const ACCOUNT_WAITS = "\n    if (code === 'saved-messages-unread') { const q = autoQOf(rec.id); st.waitCode = code; st.slowUntil = now() + 5000; if (!q.some((x) => AA.keyOf(x) === AA.keyOf(it))) q.push(it); return; }\n";
    const [rs, rw, rp] = await Promise.all([roomScene(ENG, 'own'), roomScene(copy(ACCOUNT_WAITS, 'log-unread-holds-the-account'), 'account'), roomScene(MUT.load('src/server/channels-engine.js', anchored(src, 'if (h && !(until && until <= h.until)) until = h.until;', 'if (h && h.until > now()) until = h.until;', 'the words by the clock'), 'log-unread-by-the-clock'), 'pushes')]);
    ok(rs.first && rs.other && rs.waits.every((x) => typeof x === 'number'), 'a log that cannot be read holds its own conversation only: another conversation\'s file is fetched at once; one try a wait for all its files, five seconds, twice as long each time, five minutes at the most', rs);
    ok(rs.pushed === 0 && rs.bare === 0 && rs.then && rs.ended === 1, '…its card is said once: its words stand through each try, no push at the tries that change nothing, one when the log reads again and its files are asked for', rs);
    ok(rw.first && !rw.other, 'RED (the whole account waits, as before): the other conversation\'s file stands behind a log that is not its own', rw);
    ok(rp.bare >= 4 && rp.then, `RED (the words go by the clock): ${rp.bare} tries begin with a card that says nothing`, rp);
    // THE QUIET ACCOUNT (主开发 r16498): one try refused, the log reads again, and nothing comes after it, no message and no press: the worker's OWN timer asks again at that log's
    // time. And an account switched off says no wait: nothing is tried there
    const quietScene = async (E0, tag, off = false) => {
      const real = globalThis.setTimeout, wakes = []; globalThis.setTimeout = (fn, ms, ...a) => { const t = real(fn, ms, ...a); if (/autoWake = null/.test(String(fn))) wakes.push({ fn, ms, t }); return t; };
      try {
        const clock = { skew: 0 }, R = await rig(`log-quiet-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 16 }], { E0, seams: OPEN, pass: false, clock, onWorld: (W) => { W.roomEmpty = true; } });
        const m = R.W.recs[0], made = REC.makeRecord({ adapterId: 'pics', convId: 'room', vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: m.attachments, threadKey: 'room', raw: {} });
        let looks = 0, shut = true; R.eng.store.lookUpRecord = async () => { looks++; return shut ? { record: null, unread: 'EIO' } : { record: made, unread: null }; };
        const waits = () => (R.eng.autoView('pics').waiting || {}).code === 'saved-messages-unread';
        await R.eng.pass('pics', { force: true }); R.eng.attachmentsAuto('pics', 'room', [made], { by: 'live' });
        const out = { first: await settle(() => looks === 1 && waits() && R.eng.autoView('pics').queued === 1) };
        if (off) { await R.eng.setEnabled('pics', false); out.off = waits(); await R.eng.setEnabled('pics', true); out.on = waits(); try { R.eng.stop(); } catch { /* stopped */ } return out; }
        out.armed = await settle(() => wakes.length > 0, tag === 'red' ? 150 : FACT_MS); const w = wakes.at(-1); shut = false;
        if (w) { out.five = Math.round(w.ms / 1000) === 5; clearTimeout(w.t); clock.skew += w.ms + 10; w.fn(); } else clock.skew += 3600e3;   // its time has come: the timer's own function, by nobody's hand
        out.then = await settle(() => R.W.calls.includes('f0') && R.eng.autoView('pics').queued === 0, w ? FACT_MS : 150); try { R.eng.stop(); } catch { /* stopped */ } return out;
      } finally { globalThis.setTimeout = real; }
    };
    const qs = await quietScene(ENG, 'own'), qr = await quietScene(MUT.load('src/server/channels-engine.js', anchored(src, ', ...[...x.logs.values()].map((h) => h.until)]).filter(', ']).filter(', 'no timer for a log'), 'log-unread-no-timer'), 'red');
    ok(qs.first && qs.armed && qs.five && qs.then, 'a quiet account: the log could not be read once, nothing comes after it, and the worker\'s own timer fetches the file five seconds later', qs);
    ok(qr.first && !qr.armed && !qr.then, 'RED (no timer for that log): on a quiet account the file waits for good', qr);
    const qo = await quietScene(ENG, 'off', true), qor = await quietScene(MUT.load('src/server/channels-engine.js', anchored(src, 'st.logs.size && (autoRecOf(id) || {}).enabled !== false)', 'st.logs.size)', 'the words stay'), 'log-unread-off'), 'off-red', true);
    ok(qo.first && !qo.off && qo.on, 'the account switched off: «some files wait» ends with the switch, and is said again once it is on', qo);
    ok(qor.first && qor.off, 'RED: an account that is off says «it tries again by itself»', qor);
    // A WAIT THAT ENDS BY THE CLOCK ALONE was said to nobody: the vendor's «slow down» is over, its file is tried again, and the card's words are gone with a push
    const slowScene = async (E0, tag) => {
      const clock = { skew: 0 }, R = await rig(`slow-over-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 16, say: '429' }], { E0, seams: OPEN, clock }), code = () => (R.eng.autoView('pics').waiting || {}).code || null, nap = (n) => new Promise((r) => setTimeout(r, n));
      const pushes = () => R.bc.filter((m) => m && m.type === 'channels-updated' && !(m.changedKeys || []).length).length, out = { waits: await settle(() => code() === 'rate-limited') };
      await nap(60); const p0 = pushes(), n = R.W.calls.length; Object.defineProperty(R.W.script, 'f0', { get() { throw new CH.ChannelError('transport', 'the connection dropped (a stand-in)'); } });
      clock.skew += 20e3; R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'keep' });
      out.asked = await settle(() => R.W.calls.length > n && R.eng.autoView('pics').queued === 0); out.ended = await settle(() => pushes() > p0, tag === 'own' ? FACT_MS : 150); out.code = code(); try { R.eng.stop(); } catch { /* stopped */ } return out;
    };
    // A CONVERSATION WITH NO FILE LEFT here (the size went Off under its wait) is set aside no more: its next file's log reads, and the card says nothing
    const leftScene = async (E0, tag) => {
      let size = 200, shut = true, looks = 0; const clock = { skew: 0 }, R = await rig(`log-left-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 16 }], { E0, seams: OPEN, pass: false, clock, mb: () => size }), find = R.eng.store.lookUpRecord;
      R.eng.store.lookUpRecord = async (a, c, m) => { if (shut) { looks++; return { record: null, unread: 'EIO' }; } return find(a, c, m); };
      const code = () => (R.eng.autoView('pics').waiting || {}).code || null, view = () => R.eng.autoView('pics'), hand = () => R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'keep' });
      await R.eng.pass('pics', { force: true }); const out = { waits: await settle(() => looks >= 1 && code() === 'saved-messages-unread') };
      const pushes = () => R.bc.filter((m) => m && m.type === 'channels-updated' && !(m.changedKeys || []).length).length, p0 = pushes();
      clock.skew += 6e3; hand(); size = 0; out.drained = await settle(() => view().queued === 0 && pushes() > p0); size = 200; shut = false;   // the file judged under Off, its end folded: the card's words went with a push
      hand(); out.code = code(); out.then = await settle(() => R.W.calls.includes('f0')); try { R.eng.stop(); } catch { /* stopped */ } return out;   // read in the hand's own turn
    };
    const AT_PICK = '        autoTell(id);   // the card\'s paused line: ';
    const [so, sr, lo, lr] = await Promise.all([slowScene(ENG, 'own'), slowScene(MUT.load('src/server/channels-engine.js', anchored(src, AT_PICK, '        st.told = autoCardKey(id);   // the card\'s paused line: ', 'the words read at the pick'), 'words-read-at-the-pick'), 'pick'),
      leftScene(ENG, 'own'), leftScene(MUT.load('src/server/channels-engine.js', anchored(src, '        autoLogsLeft(id);\n', '', 'an old wait stays'), 'old-wait-stays'), 'stays')]);
    ok(so.waits && so.asked && so.ended && so.code === null, 'a «slow down» that ran out by the clock, its file then tried and failed: the card\'s words are gone with a push', so);
    ok(sr.waits && sr.asked && !sr.ended, 'RED (the words last said are read at the pick): no push, the page keeps «asked to slow down»', sr);
    ok(lo.waits && lo.drained && lo.code === null && lo.then, 'the size went Off under a log\'s wait: the conversation\'s next file brings no words of it back', lo);
    ok(lr.waits && lr.drained && lr.code === 'saved-messages-unread', 'RED (the old wait stays): the card says «could not be read» of a log that reads', lr);
  }
  {
    let asked = 0; const R = await rig('door', files, { seams: { ...OPEN, floorHold: () => { asked++; return new Promise(() => {}); } } });   // a floor read that never answers
    const before = asked, a = R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'walk' }), during = asked;
    ok(a && typeof a.queued === 'number' && !(a instanceof Promise) && typeof a.then !== 'function' && during === before,   // answered before its worker even asked the floor (no clock: the order of the facts)
 'the DOOR answers at once — a count, never a promise, given back before its worker asks the floor (a floor read that never answers stops nothing of the door)', { a, before, during });
  }
  {
    const R = await rig('keep', files, { seams: OPEN, pager: {} });   // the form: the keep pass reads through the account-wide pager (the suite's per-conversation reader)
    const rec = () => JSON.parse(fs.readFileSync(path.join(R.dataDir, 'channels', 'adapters.json'), 'utf8')).adapters.find((x) => x.id === 'pics');
    await settle(() => { const k = rec() && rec().autoKeep; return !!(k && k.v === 3 && k.pass === null && k.owed === null); });
    const k1 = rec().autoKeep;
    ok(k1 && k1.v === 3 && k1.by === 'update' && k1.pass === null && k1.owed === null && k1.mb === 200, 'F2: the update\'s ONE start — the keep pass ran once for the account, recorded on its record (it never starts again by itself)', k1);
  }
  // ── r7197 / r7334 / r7336: THE MUSTS ON THE REAL ENGINE, each with a copy of it (or of its reducer) as its RED ──
  const ENGSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const copyOf = (edits, tag, { aa = null } = {}) => {
    let t = ENGSRC;
    if (aa) {   // the engine with a copy of its PURE reducer (its require pointed at the copy)
      let a = SRC; for (const [from, to] of aa) a = anchored(a, from, to, tag);
      const aaPath = MUT.write('src/attachment-auto.js', a, `${tag}-aa`);
      t = anchored(t, "const AA = require('../attachment-auto.js');", `const AA = require(${JSON.stringify(aaPath)});`, tag);
    }
    for (const [from, to] of edits) t = anchored(t, from, to, tag);
    return MUT.load('src/server/channels-engine.js', t, tag);
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const stop = (R) => { try { R.eng.stop(); } catch { /* stopped */ } };
  const SPEC0 = { account: 'pics', kind: 'pics', conv: 'room', msg: 'm0', msgAt: Date.UTC(2026, 10, 30, 12, 0, 0), att: 'f0' };
  const specOf = (i) => ({ ...SPEC0, msg: `m${i}`, msgAt: Date.UTC(2026, 10, 30, 12, 0, i), att: `f${i}` });
  const DONE = { v: 3, pass: null, owed: null, queued: null, retry: null, round: 0, mb: 200, by: 'update', again: 'done' };   // an account whose update pass ran already, and the one that comes back once (B-9692)
  const keepNow = (R) => R.eng.autoView('pics').keep;   // the keep state as the engine holds it NOW (the file is written after)
  const OPENW = { ...OPEN, openHold: async () => null };   // the open floor WIRED (the form's): a person's open unbounded, stopped only by it
  const CC0 = require(path.join(REPO, 'src/channel-caps.js'));
  const recordOf0 = async (R, i = 0) => (await untilFact(() => R.eng.store.files.recordOf(specOf(i)), (r) => !!(r && (r.over || r.kept)))).v;   // r13904: the find's record, under the ONE named bound (it was 200 looks of 10 ms)
  // MUST 1 — A LOW DISK PAUSES, NEVER LOOPS: the floor 5 000 MB, a file of 190 MB; room when the worker asked, held at the door's first byte
  const FL = 5000 * MB;
  const diskScene = async (E0, tag, { stays = false } = {}) => {
    const box = { W: null, seen: 0, free: 5300 * MB };
    const floorHold = async ({ need = 0 } = {}) => {
      if (box.W && box.W.calls.length > box.seen) { box.seen = box.W.calls.length; box.free = stays ? 5100 * MB : 5300 * MB; return { why: 'low', free: 4990 * MB, floor: FL }; }
      return box.free - (Number(need) || 0) < FL ? { why: 'low', free: box.free, floor: FL } : null;
    };
    const R = await rig(`disk-${tag}`, [{ name: 'big.bin', stated: 190 * MB, real: 64 }], { E0, streamed: true, seams: { floorHold, share: () => null }, onWorld: (W) => { box.W = W; } });
    await settle(() => { const v = R.eng.autoView('pics'); return (!!(v.paused && v.paused.why === 'low') && R.W.calls.length >= 1) || R.W.calls.length >= 3; });   // the disk stopped it — or (the red's own fact) it was asked a third time
    await sleep(60);
    const v = R.eng.autoView('pics');
    const out = { calls: R.W.calls.length, paused: v.paused, queued: v.queued, aside: v.aside, cancels: R.W.cancels || 0 };
    stop(R);
    return out;
  };
  const d1 = await diskScene(ENG, 'own');
  ok(d1.calls === 1 && d1.aside === 1 && d1.queued === 0 && d1.paused && d1.paused.free === 4990 * MB && d1.paused.floor === FL,
    'r7197 MUST 1 / r7334: the disk holds at the door\'s first byte — ONE vendor call, then the PAUSE with the two numbers of the hold that CUT it; the file set ASIDE (the account\'s other files go on)', d1);
  ok(d1.cancels === 1, 'r7437 (4): the vendor\'s body the door NEVER started reading (the room held at its first ask) is ENDED through the tally\'s wrapper — no socket left reading', d1);
  const TALLY_NOW = "    const tallied = (stream) => {\n      if (by !== 'auto') return stream;\n      let started = false;\n      const it = (async function* tally() { started = true; for await (const c of stream) { got += c.length; yield c; } })();\n      it.cancel = async () => {\n        const wasStarted = started;\n        await it.return();\n        if (!wasStarted && stream && typeof stream.cancel === 'function') await stream.cancel();\n        else if (!wasStarted && stream && typeof stream.destroy === 'function') stream.destroy();\n      };\n      return it;\n    };\n";
  const dw = await diskScene(copyOf([[TALLY_NOW, "    const tallied = (stream) => (by === 'auto' ? (async function* tally() { for await (const c of stream) { got += c.length; yield c; } })() : stream);\n"]], 'the tally ends nothing'), 'wrap');
  ok(dw.calls === 1 && dw.cancels === 0, 'RED (this tip: the tally\'s generator has no cancel): the body the door never read is left open', dw);
  const LOOP = copyOf([
    ['          const h = await seamFloor({ need: item.need ?? AA.needOf(item.stated, autoSetting(), { memoryMax: autoMemoryMax(rec) }) });\n', '          const h = await seamFloor({ need: 0 });\n'],
    ['const n = first ? need : 0;', 'const n = 0;'],
    ["    if (code === 'disk-low') {\n", "    if (code === 'disk-low') { autoQOf(rec.id).unshift(it); return;\n"],
  ], 'the release\'s disk road');
  const dr = await diskScene(LOOP, 'red');
  ok(dr.calls >= 3, 'RED (the release\'s road: the room asked without the file\'s size, a «disk low» put back with no wait): the same file is asked of the vendor again at once, without end', dr);
  // r7334 N4 — A FILE OF UNSTATED SIZE A LOW DISK CUT AFTER R BYTES: at most ONE more try, and only with free room above the floor GREATER
  // than R; then it waits for a person (the disk refusing after 2 MB stood in by its body: ENOSPC; the clock stepped past each wake)
  const n4Scene = async (E0, tag) => {
    const clock = { skew: 0 }, disk = { free: FL + 10 * MB };
    const floorHold = async ({ need = 0 } = {}) => (disk.free - (Number(need) || 0) < FL ? { why: 'low', free: disk.free, floor: FL } : null);
    const R = await rig(`n4-${tag}`, [{ name: 'clip.bin', stated: null, real: 3 * MB, enospcAt: 2 * MB, enospcTimes: 2 }], { E0, mb: -1, streamed: true, clock, seams: { floorHold, share: () => null } });
    const kick = async (ms) => { clock.skew += ms; R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 5 }), { by: 'keep' }); await sleep(120); };
    await settle(() => R.eng.autoView('pics').aside === 1 || R.W.calls.length >= 2);   // set aside after its cut — or (the red's own fact) asked again at once
    const r1 = await R.eng.store.files.recordOf(SPEC0);
    disk.free = FL + 1 * MB; await kick(7 * 60e3);   // room above the floor by LESS than R (2 MB): nothing asked
    const less = R.W.calls.length;
    disk.free = FL + 4 * MB; await kick(30 * 60e3);   // by MORE than R: its ONE more try (cut again: stopped)
    await settle(() => R.W.calls.length >= 2, FACT_MS);   // r13598: its ONE more try, waited on under the named bound
    const more = R.W.calls.length;
    disk.free = FL + 900 * MB; await kick(6 * 3600e3);   // room for anything: nothing — it waits for a person
    const r2 = await R.eng.store.files.recordOf(SPEC0);
    const out = { R: r1 && r1.over && r1.over.received, less, more, after: R.W.calls.length, over: r2 && r2.over, tile: r2 && r2.over ? CC0.overSizeText({ over: r2.over }) : '' };
    stop(R);
    return out;
  };
  const n4 = await n4Scene(ENG, 'own');
  ok(n4.R === 2 * MB && n4.less === 1 && n4.more === 2 && n4.after === 2 && n4.over && n4.over.by === 'disk' && n4.over.stopped && n4.tile === 'Not fetched by itself (the disk was low) — fetched when you open it',
    'r7334 N4: a file of UNSTATED size under no limit, cut by the disk after R = 2 MB — room above the floor by less than R asks nothing; by more, ONE more try; cut again it waits for a person, its tile says so', n4);
  const n4r = await n4Scene(copyOf([["    if (code === 'disk-low') {\n", "    if (code === 'disk-low') { autoQOf(rec.id).unshift(it); return;\n"]], 'a cut put back'), 'red');
  ok(n4r.less >= 2, 'RED (this tip: a cut file put back at the head, asked at every wake with no need beyond the floor): the room by less than R asks the vendor again', n4r);
  // MUST 2 (a) — A PASS CUT BY A RESTART RUNS: the first life stores two messages (the seams hold), the restart's own START folds the shadow
  const TWO = [{ name: 'a.pdf', stated: 1 * MB, real: 32 }, { name: 'b.pdf', stated: 1 * MB, real: 32 }];
  const restart = async (E0, tag, { red = false } = {}) => {
    const R1 = await rig(`boot-${tag}`, TWO);
    await settle(() => { const k = R1.keepOf(); return R1.eng.autoView('pics').queued === 2 && !!(k && k.queued); });
    stop(R1);
    const R2 = await rig(`boot-${tag}`, TWO, { E0, reuse: true, pass: false, start: true, seams: OPEN, pager: {} });
    await settle(() => R2.eng.startedCount() >= 1);
    // r13598: both files fetched, waited on under the ONE named bound; the red copy (a start that sends no event: nothing can fetch)
    // keeps its window as a LOOK, not a wait — no fact stands for a fetch that must not come
    if (red) await sleep(400);
    else await settle(() => R2.W.calls.length >= 2, FACT_MS);
    const out = { started: R2.eng.startedCount(), calls: R2.W.calls.slice().sort(), pages: R2.W.pages, keep: keepNow(R2) };
    stop(R2);
    return out;
  };
  const b1 = await restart(ENG, 'own');
  ok(b1.started === 1 && JSON.stringify(b1.calls) === '["f0","f1"]' && b1.pages >= 1 && b1.keep && b1.keep.pass === null && b1.keep.owed === null, 'r7197 MUST 2 / r7334: a queue the restart LOST is run at the hub\'s START — its shadow folds into what is owed, the pass hands both messages again, both fetched', b1);
  const b2 = await restart(copyOf([["    for (const rec of adapterRecords().adapters) if (rec && rec.autoKeep != null) { const k0 = AA.keepRead(rec.autoKeep), p0 = k0 && k0.pass ? HP.placeRead(k0.pass.place) : null; const ks = keepEvent(rec, { t: 'start', place: p0 ? HP.restartPlace(p0) : null }); if (ks && ks.pass) { if (ks.pass.place) keepLive.set(rec.id, ks.pass.place); autoKeepKick(); } }   // r7779: THE RESTART RULE — a running pass's ceiling to MAIN's place\n", '']], 'no run at the start'), 'red', { red: true });
  ok(b2.started === 1 && b2.calls.length === 0 && b2.pages === 0, 'RED: a start that sends no event — the two files the restart took out of the queue are never fetched', b2);
  // B-9692 — THE PASS THAT COMES BACK ONCE SAYS SO TO ITS READER: an account whose pass had said «done» before that word existed, and a conversation that was read right
  const comesBack = async (E0, tag) => {
    const R1 = await rig(`back-${tag}`, TWO); await settle(() => R1.eng.autoView('pics').queued === 2); stop(R1);
    const { again: _done, ...before } = DONE, R2 = await rig(`back-${tag}`, TWO, { E0, reuse: true, pass: false, start: true, seams: OPEN, pager: { right: true }, autoKeep: before });
    await settle(() => { const k = R2.keepOf(); return !!(k && k.again === 'done' && !k.pass && !k.owed); }); await settle(() => R2.eng.autoView('pics').queued === 0); const out = { pages: R2.W.pages, calls: R2.W.calls.length }; stop(R2); return out;
  };
  const cb = await comesBack(ENG, 'own'), cbr = await comesBack(copyOf([[', again: st.pass.again === true }, place);', ' }, place);']], 'the word not handed on'), 'red');
  ok(cb.pages >= 1 && cb.calls === 0 && cbr.calls >= 1, 'B-9692: the pass that comes back once is handed on as such, so a conversation that was read right is passed by. RED, not handed on: its files are gone through again', { cb, cbr });
  // MUST 2 (b) — THE OVERFLOW IS OWED AND RUN: the queue's bound at three (a copy changing that one number), six files
  const QB = ['  const autoQMax = AA.QUEUE_MAX;', '  const autoQMax = 3;'];   // the queue's ONE bound at three (what it holds and where the pass yields)
  const SIX = Array.from({ length: 6 }, (_, i) => ({ name: `f${i}.pdf`, stated: 1 * MB, real: 32 }));
  const drainScene = async (E0, tag, { red = false } = {}) => {
    const R = await rig(`drain-${tag}`, SIX, { E0, seams: OPEN, pager: { limit0: 2 }, autoKeep: DONE });
    await settle(() => R.W.calls.length >= 3 && R.eng.autoView('pics').queued === 0);
    // 主开发 r13598 (lane bl-tests-a): THE SIXTH FILE IS WAITED ON UNDER THE ONE NAMED BOUND. Pick 5's dry tip 74e23a39c (the whole fast
    // tier, machine 2, Node 22, box zone, try 1; green on try 2): this wait's own bound of 400 ms ended with five files fetched and the
    // sixth still queued — {calls 5, files 5, pages 2}, the keep owing nothing, one span queued — on a machine carrying the tier and a
    // second gate. The fact the leg judges (six distinct files) is waited on under FACT_LOOKS, as r11014 did for the other positive
    // reads; the red copy (the overflow owes nothing: three files, nothing more can come) keeps its window as a LOOK, not a wait
    let said = null;
    if (red) await sleep(400);
    else said = await settle(() => new Set(R.W.calls).size >= 6, FACT_MS);
    const out = { calls: R.W.calls.length, files: new Set(R.W.calls).size, pages: R.W.pages, keep: keepNow(R), said };
    stop(R);
    return out;
  };
  const o1 = await drainScene(copyOf([QB], 'the queue bound at three'), 'own');
  ok(o1.files === 6 && o1.calls === 6 && o1.pages >= 1 && o1.keep && o1.keep.pass === null && o1.keep.owed === null, `r6655 / r7334: SIX files handed to a queue of THREE — the three dropped are OWED by their span, an owed pass RUN: every one fetched, each once${o1.said ? '' : ` — NOT SAID within ${FACT_LOOKS} looks`}`, o1);
  const o2 = await drainScene(copyOf([QB, ["      if (q.dropped) keepEvent(rec, { t: 'overflow', from: q.owedFrom ?? null, to: q.owedTo });   // r6655: what the queue dropped is OWED (and an owed pass is RUN)\n", '']], 'the overflow owes nothing'), 'red', { red: true });
  ok(o2.files === 3 && o2.pages === 0, 'RED: an overflow that owes nothing — the three dropped files are never fetched', o2);
  // r7334 N1 — WHAT IS OWED WHILE A PASS RUNS IS NEVER ERASED BY ITS PAGES: the newest file's body breaks (its retry stands); the pass's
  // SECOND page is held; a message ARRIVES during the hold (the retry folds into what is owed, apart from the running pass); released,
  // the pass ends and takes what is owed — the file is asked again
  const idle = (R) => { const k = keepNow(R), v = R.eng.autoView('pics'); return !!k && k.pass === null && k.owed === null && k.retry === null && v.queued === 0 && !v.aside; };   // nothing runs, nothing is owed: nothing can ask again
  const n1Scene = async (E0, tag, { red = false } = {}) => {
    let releasePage = null; const hold = new Promise((r) => { releasePage = r; });
    const files6 = SIX.map((f, i) => (i === 5 ? { ...f, real: 600 * 1024, breakAt: 1 } : f));
    const R = await rig(`n1-${tag}`, files6, { E0, streamed: true, seams: OPEN, pager: { limit0: 2, holdAt: 2, hold } });
    const f5 = () => R.W.calls.filter((x) => x === 'f5').length;
    await settle(() => R.W.pages >= 2 && f5() >= 1 && new Set(R.W.calls).size >= 6);   // every file asked once (f5 failed); the pass's 2nd page HELD
    await settle(() => !!(keepNow(R) || {}).retry);   // the premise as a FACT: f5's failure folded into its retry before the arrival (its vendor call alone is not its end)
    R.W.recs.push({ vendorId: 'm9', at: Date.UTC(2026, 10, 30, 12, 0, 9), author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: 'later', attachments: [] });
    await R.eng.pass('pics', { force: true });   // an ARRIVAL during the held page: the retry folds into what is owed
    const owedDuring = keepNow(R) && keepNow(R).owed;
    releasePage();
    // the file asked again AND the pass ended owing nothing (r13598: the facts the leg judges, under the named bound) — or (the red's
    // own fact) the keep idle with nothing owed; the 60 ms after is a LOOK (a third ask would show)
    await settle(() => (red ? idle(R) : f5() >= 2 && ((k) => !!k && k.pass === null && k.owed === null)(keepNow(R))), FACT_MS);
    await sleep(60);
    const out = { owedDuring, f5: f5(), keep: keepNow(R) };
    stop(R);
    return out;
  };
  const q1 = await n1Scene(ENG, 'own');
  ok(q1.owedDuring && q1.f5 === 2 && q1.keep && q1.keep.pass === null && q1.keep.owed === null,
    'r7334 N1: a retry folded while the pass\'s page is held stays owed APART from the running pass — the pass ends, takes it, and the file is asked again', q1);
  const q2 = await n1Scene(copyOf([], 'n1-red', { aa: [["      s.pass = { ...s.pass, place: e.place };\n", "      s.pass = { ...s.pass, place: e.place }; s.owed = null;\n"]] }), 'red', { red: true });
  ok(q2.f5 === 1 && q2.keep && q2.keep.pass === null && q2.keep.owed === null, 'RED (this tip: the pass\'s page writes over what was owed while it waited): the file is never asked again', q2);
  // r7334 N3 — ONE QUEUE OBJECT: files handed while another is in flight are fetched (the old road replaced the object and dropped them)
  const n3Scene = async (E0, tag, { red = false } = {}) => {
    let release = null; const gate = new Promise((r) => { release = r; });
    const R = await rig(`n3-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 32, gate }], { E0, seams: OPEN });
    await settle(() => R.W.calls.length >= 1);   // the first file's fetch is IN FLIGHT (its body held)
    for (const i of [1, 2]) { R.W.recs.push({ vendorId: `m${i}`, at: Date.UTC(2026, 10, 30, 12, 0, i), author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: `f${i}`, attachments: [{ id: `f${i}`, name: `f${i}.pdf`, mime: 'application/pdf', bytes: MB }] }); R.W.script[`f${i}`] = { name: `f${i}.pdf`, stated: MB, real: 32 }; }
    await R.eng.pass('pics', { force: true });   // a later message hands two more files WHILE the first is in flight
    release();
    await settle(() => (red ? R.eng.autoView('pics').queued === 0 : new Set(R.W.calls).size >= 3), FACT_MS);   // all three asked — or (the red's own fact) its queue emptied
    await sleep(red ? 40 : 0);
    const out = { files: [...new Set(R.W.calls)].sort() };
    stop(R);
    return out;
  };
  const m3 = await n3Scene(ENG, 'own');
  ok(JSON.stringify(m3.files) === '["f0","f1","f2"]', 'r7334 N3: ONE queue object — the files handed while the first is in flight stay in the object the worker takes from: all three fetched', m3);
  const m3r = await n3Scene(copyOf([
    ['    const q = AA.enqueueInto(autoQOf(adapterId), items, autoQMax);\n', '    const q0 = autoQOf(adapterId).slice(); const q = AA.enqueueInto(q0, items, autoQMax); autoQ.set(adapterId, q0);\n'],
    ['        try { await autoOne(rec, pick.item, st); } catch (e0) { await autoThrew(rec, pick.item, e0); } finally { autoInflight.delete(id); }   // r7503 (1): a throw folds too\n', '        try { await autoOne(rec, pick.item, st); } catch (e0) { await autoThrew(rec, pick.item, e0); } finally { autoInflight.delete(id); } if (!pick.list.length) autoQ.delete(id);\n'],
  ], 'the queue replaced'), 'red', { red: true });
  ok(m3r.files.length < 3, 'RED (this tip: the queue REPLACED at an enqueue, the runner deleting the new one when its old one empties): the files handed meanwhile are dropped', m3r);
  if (FORM) {   // THE HEAVY TWIN's FIRST SECTION (主开发 r8529; the fast part alone read 11.9 s box at 6e103302f with it): these legs run in scripts/test-attachments-auto-form.mjs; their lines keep their place
  // r7334 N2 — A FAILING FILE: counted, folded only at an ARRIVAL, three by itself and it waits for a person (its tile says so)
  const FAIL = [{ name: 'ok.pdf', stated: 1 * MB, real: 32 }, { name: 'cut.bin', stated: 1 * MB, real: 600 * 1024, breakAt: 1 }];
  const failScene = async (E0, tag) => {
    const R = await rig(`fail-${tag}`, FAIL, { E0, streamed: true, seams: OPEN, pager: {}, autoKeep: DONE });
    const f1 = () => R.W.calls.filter((x) => x === 'f1').length;
    await settle(() => f1() >= 1 && R.eng.autoView('pics').queued === 0);
    await sleep(60);   // a LOOK: no second ask before the timed sync
    const first = f1();
    await R.eng.pass('pics', { force: true });   // a history page of the timed sync with NO fresh record
    if (tag === 'red') await settle(() => f1() >= 2);   // r13904: the red's own fact (the file asked again with no arrival), waited on
    else await sleep(120);   // a LOOK: nothing more is asked
    const sync = f1();
    const arrive = async (i) => { R.W.recs.push({ vendorId: `m${i}`, at: Date.UTC(2026, 10, 30, 12, 0, i), author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: 'later', attachments: [] }); const b0 = f1(); await R.eng.pass('pics', { force: true }); await settle(() => f1() >= Math.min(3, b0 + 1)); await sleep(60); };   // r13904: each arrival's ask under the named bound; the 60 ms after, a LOOK (no fourth ask)
    await arrive(9); const a1 = f1();
    await arrive(10); const a2 = f1();
    await arrive(11); const a3 = f1();
    const r1 = await R.eng.store.files.recordOf(specOf(1));
    const out = { first, sync, a1, a2, a3, over: r1 && r1.over, tile: r1 && r1.over ? CC0.overSizeText({ over: r1.over }) : '', keep: keepNow(R) };
    stop(R);
    return out;
  };
  const c1 = await failScene(ENG, 'own');
  ok(c1.first === 1 && c1.sync === 1 && c1.a1 === 2 && c1.a2 === 3 && c1.a3 === 3 && c1.over && c1.over.by === 'failures' && c1.over.n === 3 && c1.over.stopped && c1.tile === 'Not fetched by itself (it failed 3 times) — fetched when you open it' && c1.keep && c1.keep.retry === null,
    'r7334 N2: a body that always breaks — asked ONCE; a sync page with no fresh record asks nothing; each ARRIVAL asks once more; at the THIRD failure it waits for a person, its tile says so', c1);
  const c2 = await failScene(copyOf([['if (rec) autoStarts(rec, { fresh });', 'if (rec) autoStarts(rec, { fresh: true });']], 'a fold at every page'), 'red');
  ok(c2.sync >= 2, 'RED (this tip: the retry folded at every page of the timed sync): the failing file asked again with no arrival — a vendor call by a timer', c2);
  // r7437 (1) — EVERY TURN OF THE WORKER's LOOP EITHER AWAITS OR LEAVES: a queued file (the floor HOLDS), the account switched OFF by its
  // own door, its wait past, a kick — the worker returns. Both runs on a copy that only COUNTS the loop's turns and leaves at 20 000 (the
  // red spins without a wait; the bound ends it — the suite never hangs)
  const TURNS = ["  async function autoRun() {\n    for (;;) {\n      if (stopped) return;\n", "  async function autoRun() {\n    for (;;) {\n      globalThis.__autoTurns = (globalThis.__autoTurns || 0) + 1;\n      if (globalThis.__autoTurns > 20000) { globalThis.__autoSpun = true; return; }   // the leg's TURN BOUND\n      if (stopped) return;\n"];
  const READY_NOW = "      const t = now(), ready = [...autoQ.keys()].filter((id) => { const r0 = autoRecOf(id); if (!r0 || r0.enabled === false) return false; const s = autoStOf(id); return (autoFree(id) || autoFreeAside(id)) && s.slowUntil <= t && s.lowUntil <= t; });\n";
  const offScene = async (E0, tag) => {
    const clock = { skew: 0 };
    const R = await rig(`off-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 32 }], { E0, clock });   // the seams HOLD: the file stays queued, paused
    await settle(() => { const v = R.eng.autoView('pics'); return !!(v.paused && v.queued === 1); });
    await R.eng.setEnabled('pics', false);   // the person switches the account off (its own door)
    clock.skew += 3600e3;   // its wait long past
    globalThis.__autoTurns = 0; delete globalThis.__autoSpun;
    R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 5 }), { by: 'keep' });   // a kick
    let yielded = false; setTimeout(() => { yielded = true; }, 0);
    await settle(() => yielded && (globalThis.__autoTurns || 0) >= 1);   // r13904: the kick's turn and the loop's yield, as facts
    await sleep(60);   // a LOOK: no more turns come
    const out = { turns: globalThis.__autoTurns, spun: !!globalThis.__autoSpun, yielded, queued: R.eng.autoView('pics').queued, calls: R.W.calls.length };
    stop(R);
    return out;
  };
  const off1 = await offScene(copyOf([TURNS], 'the turns counted'), 'own');
  ok(!off1.spun && off1.turns >= 1 && off1.turns <= 3 && off1.yielded && off1.queued === 1 && off1.calls === 0, 'r7437 (1): an account switched OFF is not «ready» — the kicked worker RETURNS at once (a turn or two), its one queue object kept for a re-enable, nothing asked', off1);
  const off2 = await offScene(copyOf([TURNS, [READY_NOW, "      const t = now(), ready = [...autoQ.keys()].filter((id) => { const s = autoStOf(id); return (autoFree(id) || autoFreeAside(id)) && s.slowUntil <= t && s.lowUntil <= t; });\n"]], 'the off account ready'), 'red');
  ok(off2.spun && off2.turns > 20000, 'RED (this tip: an account that is off is «ready» and its turn says «continue» before any wait): the loop turns 20 000 times without leaving — the hub\'s loop held for ever', off2);
  // r7437 (2) — THE FILE IN FLIGHT IS IN THE SHADOW: its body held, the hub restarts; the restart's START owes it, its pass fetches it
  const flightScene = async (E0, tag) => {
    const gate = new Promise(() => {});   // the first life's body never answers: it is IN FLIGHT when the hub stops
    const R1 = await rig(`flight-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 32, gate }], { E0, seams: OPEN, autoKeep: DONE });
    await settle(() => R1.W.calls.length >= 1);
    if (tag === 'red') await sleep(40);   // a LOOK: the red writes no shadow of the flight
    else await settle(() => !!(R1.keepOf() || {}).queued);   // r13904: the shadow's record, waited on as the fact the leg judges
    const shadow = (R1.keepOf() || {}).queued || null;
    stop(R1);
    const R2 = await rig(`flight-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 32 }], { E0, reuse: true, pass: false, start: true, seams: OPEN, pager: {} });
    await settle(() => R2.W.calls.length >= 1 || (R2.eng.startedCount() >= 1 && !(keepNow(R2) || {}).owed && !(keepNow(R2) || {}).pass && R2.W.pages === 0));   // r13904: under the named bound (it was 800 ms)
    await sleep(60);   // a LOOK: no second call
    const out = { shadow, calls: R2.W.calls.slice(), pages: R2.W.pages };
    stop(R2);
    return out;
  };
  const fl1 = await flightScene(ENG, 'own');
  ok(fl1.shadow && fl1.shadow.from === SPEC0.msgAt && JSON.stringify(fl1.calls) === '["f0"]', 'r7437 (2): a file IN FLIGHT stays in the shadow until its end is folded — a restart inside its fetch owes it, and the restart\'s pass fetches it', fl1);
  const fl2 = await flightScene(copyOf([
    ["    const s = keepEvent(rec, { t: 'shadow', span: AA.shadowOf(autoQOf(rec.id), autoAsideOf(rec.id), autoInflight.get(rec.id) || null) });\n", "    const s = keepEvent(rec, { t: 'shadow', span: AA.spanOfItems(autoQOf(rec.id), autoAsideOf(rec.id)) });\n"],
    ["        autoInflight.set(id, pick.item);", "        autoShadow(rec); autoInflight.set(id, pick.item);"],
  ], 'the shadow without the flight'), 'red');
  ok(fl2.shadow === null && fl2.calls.length === 0, 'RED (this tip: the shadow written at the pick, without the file in flight): the restart owes nothing — the file is in nothing, never fetched by itself again, and nothing says so', fl2);
  // r7437 (7) — THE ASIDE's SMALLEST NEED FIRST: two files of unstated size cut by a low disk, the first after 3 MB, the second after 1 MB;
  // room above the floor by 2 MB — the second's one more try is asked though the first (the aside's head) is held
  const asideScene = async (E0, tag, { red = false } = {}) => {
    const clock = { skew: 0 }, disk = { free: FL + 10 * MB }, needs = [];
    const floorHold = async ({ need = 0 } = {}) => { needs.push(Number(need) || 0); return disk.free - (Number(need) || 0) < FL ? { why: 'low', free: disk.free, floor: FL } : null; };
    const R = await rig(`aside-${tag}`, [{ name: 'big.bin', stated: null, real: 4 * MB, enospcAt: 3 * MB, enospcTimes: 1 }, { name: 'small.bin', stated: null, real: 2 * MB, enospcAt: 1 * MB, enospcTimes: 1 }], { E0, mb: -1, streamed: true, clock, seams: { floorHold, share: () => null } });
    const kick = async (ms) => { clock.skew += ms; R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 5 }), { by: 'keep' }); await sleep(120); };
    await settle(() => R.eng.autoView('pics').aside === 1);   // the first cut after 3 MB: set aside, the account paused
    disk.free = FL + 2 * MB; await kick(7 * 60e3);   // the first held (needs 3 MB + 1); the second's first try, cut after 1 MB
    await settle(() => R.eng.autoView('pics').aside === 2);
    const order = R.W.calls.slice(), mark = needs.length;
    await kick(30 * 60e3);
    const f1 = () => R.W.calls.filter((x) => x === 'f1').length;
    await settle(() => (red ? needs.slice(mark).some((n) => n > 2 * MB) : f1() >= 2));   // r13904: under the named bound (it was 800 ms) — the second asked again — or (the red's own fact) the floor asked for the head's need
    await sleep(60);   // a LOOK: no third ask
    const out = { order, f1: f1(), f0: R.W.calls.filter((x) => x === 'f0').length, aside: R.eng.autoView('pics').aside };
    stop(R);
    return out;
  };
  const as1 = await asideScene(ENG, 'own');
  ok(JSON.stringify(as1.order) === '["f0","f1"]' && as1.f1 === 2 && as1.f0 === 1 && as1.aside === 1, 'r7437 (7): the aside\'s SMALLEST need is asked first — the 1 MB cut\'s one more try goes with 2 MB of room, the 3 MB cut (the head) still held', as1);
  const as2 = await asideScene(copyOf([["          const item = list === autoQOf(id) ? autoFree(id) : autoFreeAside(id);\n", "          const item = list[0];\n"]], 'the aside\'s head only'), 'red', { red: true });
  ok(JSON.stringify(as2.order) === '["f0","f1"]' && as2.f1 === 1, 'RED (this tip: the aside\'s head only): the held head stops the smaller entry behind it, though there is room for it', as2);
  // B-54e3 (主开发 r16460 (c)) — A HELD ASIDE BESIDE A LOG THAT CANNOT BE READ: a cut file waits for room, another conversation's log does not read — a file of a third kind, small and
  // readable, goes at once; and the card's words end as the file begins, not after its whole transfer
  const besideScene = async (E0, tag, { ms = FACT_MS } = {}) => {
    const clock = { skew: 0 }, disk = { free: FL + 10 * MB }, needs = []; let shut = true, open = null; const gate = new Promise((r) => { open = r; });
    const floorHold = async ({ need = 0 } = {}) => { needs.push(Number(need) || 0); return disk.free - (Number(need) || 0) < FL ? { why: 'low', free: disk.free, floor: FL } : null; };
    const R = await rig(`beside-log-${tag}`, [{ name: 'big.bin', stated: null, real: 4 * MB, enospcAt: 3 * MB, enospcTimes: 1 }], { E0, mb: -1, streamed: true, clock, seams: { floorHold, share: () => null }, onWorld: (W) => { W.room2 = Promise.resolve(); W.script.f9 = { name: 'f9.pdf', stated: 1 * MB, real: 16, gate }; } });
    const cut = await settle(() => R.eng.autoView('pics').aside === 1), find = R.eng.store.lookUpRecord, view = () => R.eng.autoView('pics'), words = () => (view().waiting || {}).code || null;
    const made = (convId, m, att) => REC.makeRecord({ adapterId: 'pics', convId, vendorId: m, at: R.W.recs[0].at + 1000, author: R.W.recs[0].author, text: m, attachments: [{ id: att, name: `${att}.pdf`, mime: 'application/pdf', bytes: 1 * MB }], threadKey: convId, raw: {} }), recs = { m8: made('room', 'm8', 'f8'), m9: made('room2', 'm9', 'f9') };
    R.eng.store.lookUpRecord = async (a, c, m) => (shut && c === 'room2' ? { record: null, unread: 'EIO' } : recs[m] ? { record: recs[m], unread: null } : find(a, c, m));
    disk.free = FL + 2 * MB; clock.skew += 7 * 60e3; needs.length = 0;   // room for a small file, none for the cut one
    R.eng.attachmentsAuto('pics', 'room2', [recs.m9], { by: 'live' });
    const out = { cut, waits: await settle(() => words() === 'saved-messages-unread' && needs.filter((n) => n > 2 * MB).length >= 2) };   // refused, and the turn after it asked room for the cut one
    await sleep(60); out.paused = (view().paused || {}).why || null; out.words = words();
    R.eng.attachmentsAuto('pics', 'room', [recs.m8], { by: 'live' }); out.next = await settle(() => R.W.calls.includes('f8'), ms);
    shut = false; clock.skew += 4 * 60e3; R.eng.attachmentsAuto('pics', 'room2', [recs.m9], { by: 'keep' });   // the log's wait is over, the cut file's five minutes are not
    out.asked = await settle(() => R.W.calls.includes('f9'), ms); await settle(() => words() === null, tag === 'transfer' ? 200 : ms); out.during = words(); open();
    out.end = await settle(() => (view().kept || {}).files >= 2 && words() === null, ms); out.disk = await settle(() => (view().paused || {}).why === 'low', tag === 'silent' ? 150 : ms); stop(R); return out;
  };
  const [bs1, bs2, bs3, bs4] = await Promise.all([besideScene(ENG, 'own'), besideScene(copyOf([['        if (!pick && hold && behind) { st.asideUntil = now() + AA.wakeAfter(st.holdWaits); st.holdWaits++; st.paused = null; autoTell(id); continue; }', '        ']], 'the held aside stops the account'), 'account', { ms: 150 }),
    besideScene(copyOf([['if (first && box.begins) box.begins(); ', '']], 'the words end with the transfer'), 'transfer'), besideScene(copyOf([['(autoStOf(id).asideUntil > now() && autoQOf(id).length ? null', '(autoStOf(id).asideUntil > now() ? null']], 'the held aside is silent'), 'silent')]);
  ok(bs1.cut && bs1.waits && bs1.paused === null && bs1.words === 'saved-messages-unread' && bs1.next, 'r16460 (c): a cut file that waits for room, beside a conversation whose log cannot be read: the next small file is fetched at once, and the card says the log', bs1);
  ok(bs1.asked && bs1.during === null && bs1.end, '…the log reads: the card\'s words are gone while the file still comes', bs1);
  ok(bs1.disk, '…and with the queue empty the cut file\'s room is asked at once: the card says the disk', bs1);
  ok(bs4.end && !bs4.disk, 'RED (its own wait goes on beside an empty queue): nothing says the disk', bs4);
  ok(bs2.cut && bs2.waits && bs2.paused === 'low' && !bs2.next, 'RED (the held aside stops the account): the small file waits for minutes', bs2);
  ok(bs3.asked && bs3.during === 'saved-messages-unread' && bs3.end, 'RED (the words end with the transfer): «could not be read» for as long as the file comes', bs3);
  // r7503 (1) — A THROW INSIDE THE FOLD: the kept files' door's read REJECTS (a store that does not answer) for a fetch by itself — the file
  // is counted as a failure by itself and owed as a retry (its place): never a file in nothing
  const throwScene = async (E0, tag) => {
    const warns = [];
    const R = await rig(`throw-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 32 }], { E0, seams: OPEN, pass: false, autoKeep: DONE, warns });
    const g0 = R.eng.store.files.get; let thrown = 0;
    R.eng.store.files.get = async (...a) => { if (!thrown) { thrown++; throw Object.assign(new Error('EIO: a placed failed read (the leg)'), { code: 'EIO' }); } return g0(...a); };
    await R.eng.pass('pics', { force: true });
    await settle(() => thrown === 1 && (!!(keepNow(R) || {}).retry || warns.some((w) => /the fetch by itself stopped/.test(w))));   // folded — or (the red's own fact) the worker left by the throw
    await sleep(60);   // a LOOK (the red: nothing folded)
    if (tag !== 'red') await untilFact(() => R.eng.store.files.recordOf(SPEC0), (r) => !!(r && r.over));   // r13904: the failure's find, waited on as a fact
    R.eng.store.files.get = g0;
    const k = keepNow(R), r1 = await R.eng.store.files.recordOf(SPEC0);
    const out = { thrown, retry: k && k.retry, queued: R.eng.autoView('pics').queued, over: r1 && r1.over, calls: R.W.calls.length };
    stop(R);
    return out;
  };
  const th1 = await throwScene(ENG, 'own');
  ok(th1.thrown === 1 && th1.retry && th1.retry.from === SPEC0.msgAt && th1.over && th1.over.by === 'failures' && th1.over.n === 1 && !th1.over.stopped && th1.calls === 0,
    'r7503 (1): a THROW inside the fold (the kept files\' read rejected) is counted as a failure by itself and owes its place as a retry — the file is never in nothing', th1);
  const th2 = await throwScene(copyOf([["        try { await autoOne(rec, pick.item, st); } catch (e0) { await autoThrew(rec, pick.item, e0); } finally { autoInflight.delete(id); }   // r7503 (1): a throw folds too\n", "        try { await autoOne(rec, pick.item, st); } finally { autoInflight.delete(id); }\n"]], 'the throw not folded'), 'red');
  ok(th2.thrown === 1 && !th2.retry && !th2.over && th2.queued === 0, 'RED (this tip: the throw leaves the worker): the picked file has no find, no retry, no queue — in nothing', th2);
  // r7503 (2) — A REMOVED ACCOUNT leaves nothing of the fetch by itself in memory (its own removal door)
  const removeScene = async (E0, tag) => {
    const R = await rig(`remove-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 32 }], { E0 });   // the seams HOLD: the file queued, the account paused
    await settle(() => { const v = R.eng.autoView('pics'); return !!(v.paused && v.queued === 1); });
    let removed = null; try { removed = await R.eng.remove('pics'); } catch (e) { removed = { error: String(e && e.message) }; }
    const v = R.eng.autoView('pics');
    const out = { removed: !!(removed && removed.removed), err: removed && removed.error, queued: v.queued, aside: v.aside, paused: v.paused };
    stop(R);
    return out;
  };
  const rm1 = await removeScene(ENG, 'own');
  ok(rm1.removed && rm1.queued === 0 && rm1.aside === 0 && rm1.paused === null, 'r7503 (2): a REMOVED account leaves nothing of the fetch by itself — no queue, no aside, no worker state', rm1);
  const rm2 = await removeScene(copyOf([["    if (why === 'removed') autoForget(id);   // B-5ab4 unit 2 (r7503 (2)): nothing of the fetch by itself stays of a removed account\n", '']], 'the removal keeps the queue'), 'red');
  ok(rm2.removed && rm2.queued === 1 && !!rm2.paused, 'RED (this tip): the removed account\'s queue and worker state stay in memory', rm2);
  // r7503 (3) — THE RE-ENABLE KICKS THE WORKER: queued under a held floor, switched off; the floor gives room, the wait long past, NO
  // message arrives; switched on again — the kept queue goes on at once
  const reEnableScene = async (E0, tag) => {
    const clock = { skew: 0 }, box = { hold: true };
    const R = await rig(`reenable-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 32 }], { E0, clock, seams: { floorHold: async () => (box.hold ? { why: 'unread' } : null), share: () => null } });
    await settle(() => { const v = R.eng.autoView('pics'); return !!(v.paused && v.queued === 1); });
    await R.eng.setEnabled('pics', false);
    box.hold = false; clock.skew += 3600e3;
    await R.eng.setEnabled('pics', true);
    await settle(() => R.W.calls.length >= 1, tag === 'red' ? 400 : FACT_MS);   // r13904: the kick's fetch under the named bound; the red (no kick) waits its 400 ms out, a LOOK
    const out = { calls: R.W.calls.length, queued: R.eng.autoView('pics').queued };
    stop(R);
    return out;
  };
  const re1 = await reEnableScene(ENG, 'own');
  ok(re1.calls === 1 && re1.queued === 0, 'r7503 (3): the RE-ENABLE itself kicks the worker — the account\'s kept queue is fetched with no new message', re1);
  const re2 = await reEnableScene(copyOf([["    autoKick,   // B-5ab4 unit 2 (r7503 (3)): the auth module's re-enable kicks the fetch by itself (the account's kept queue goes on at once)\n", "    autoKick: () => {},   // the red: the re-enable kicks nothing (the context row keeps its field)\n"]], 'no kick at the re-enable'), 'red');
  ok(re2.calls === 0 && re2.queued === 1, 'RED (this tip): a re-enabled account with no new message keeps its queue idle', re2);
  // r7503 (4) — «DISABLED» BETWEEN A PICK AND ITS FETCH IS NOT A TRY: the worker's read of the file's record is held, the account switched
  // off meanwhile; the door answers «disabled» — the file goes back to its queue, no failure counted
  const offPickScene = async (E0, tag) => {
    const R = await rig(`offpick-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 32 }], { E0, seams: OPEN, pass: false, autoKeep: DONE });
    let release = null, hit = 0; const held = new Promise((r) => { release = r; });
    const r0 = R.eng.store.files.recordOf;
    R.eng.store.files.recordOf = async (...a) => { if (!hit++) await held; return r0(...a); };   // the file PICKED; its fetch not yet asked
    await R.eng.pass('pics', { force: true });
    await settle(() => hit >= 1);
    await R.eng.setEnabled('pics', false);
    release();
    await settle(() => R.eng.autoView('pics').queued === 1 || !!(keepNow(R) || {}).retry);   // r13904: under the named bound (it was 800 ms) — back in its queue — or (the red's own fact) a retry owed
    await sleep(40);   // a LOOK: no find, no try, no call
    R.eng.store.files.recordOf = r0;
    if (tag === 'red') await untilFact(() => r0(SPEC0), (r) => !!(r && r.over));   // r13904: the red's own fact (the «disabled» answer counted), waited on
    const r1 = await r0(SPEC0);
    const out = { queued: R.eng.autoView('pics').queued, over: r1 && r1.over, retry: (keepNow(R) || {}).retry || null, calls: R.W.calls.length };
    stop(R);
    return out;
  };
  const op1 = await offPickScene(ENG, 'own');
  ok(op1.queued === 1 && !op1.over && op1.retry === null && op1.calls === 0, 'r7503 (4): switched OFF between its pick and its fetch, the file goes back to its queue — not one of its three tries', op1);
  const op2 = await offPickScene(copyOf([["    if (code === 'disabled') { autoQOf(rec.id).unshift(it); return; }\n", '']], 'disabled counted'), 'red');
  ok(op2.over && op2.over.by === 'failures' && op2.over.n === 1, 'RED (this tip): the «disabled» answer is counted as a failure by itself — a try spent on a switch', op2);
  // r7336 (1) — A STATE OF ANOTHER VERSION: read as none, the whole history owed once, SAID once in the journal
  const foreign = async () => {
    const warns = [];
    const R = await rig('foreign', TWO, { seams: OPEN, pager: {}, warns, autoKeep: { owed: true, from: null, done: false, mb: 200, by: 'update' } });
    await settle(() => { const k = R.keepOf(); return !!(k && k.v === 3 && k.pass === null && k.owed === null) && R.W.pages >= 1; });
    await R.eng.pass('pics', { force: true }); await sleep(60);   // a LOOK: said ONCE
    const out = { said: warns.filter((w) => /of another version/.test(w)).length, keep: R.keepOf(), pages: R.W.pages };
    stop(R);
    return out;
  };
  const fv = await foreign();
  ok(fv.said === 1 && fv.keep.v === 3 && fv.pages >= 1, 'r7336 (1): a keep record of ANOTHER VERSION is read as none — the whole history owed once (the pass ran), SAID ONCE in the journal, never a crash', fv);
  // r7336 (4) — WHAT LEFT THE ENGINE REALLY LEFT: the reducer's door is the ONE writer of the keep state
  const direct = (t) => ({ writers: (t.match(/\.autoKeep = /g) || []).length, door: (t.match(/AA\.keepStep\(/g) || []).length, old: (t.match(/autoKeepSet\(|autoFresh\(|autoDrained\(|AA\.(?:step|finish|oweSpan|shadowAt|retryAt|fresh|drained)\(/g) || []).length, refusals: (t.match(/attRefused\.set\(/g) || []).length });
  const own0 = direct(ENGSRC), planted = direct(ENGSRC + '\nfunction x(rec) { rec.autoKeep = {}; attRefused.set(1, 2); }\n');
  ok(own0.writers === 1 && own0.door === 1 && own0.old === 0 && /function keepEvent\(rec, ev\) \{\n    const raw = rec\.autoKeep, cur = AA\.keepRead\(raw\);/.test(ENGSRC),
    'r7336 (4): THE CENSUS — one assignment of the keep state in the engine (keepEvent: the state read at the moment, the reducer\'s answer written), the reducer called once, the old writers nought', own0);
  ok(planted.writers === 2, 'RED: a planted direct writer of the keep state is counted', planted);
  ok(own0.refusals === 1 && /function rememberRefusal\(k, r\) \{ const t = now\(\); for \(const \[k0, r0\] of attRefused\) if \(!r0 \|\| r0\.until <= t\) attRefused\.delete\(k0\); attRefused\.set\(k, r\); \}/.test(ENGSRC) && planted.refusals === 2,
    'r7334\'s should: a remembered refusal (a person\'s, or a fetch by itself\'s «\\0auto» key) is written through ONE door that first drops the entries past their time — the map holds only live refusals; RED: a planted direct write is counted', own0);
  // MUST 3 — THE TILE's PROMISE IS TRUE: with the OPEN FLOOR wired (the form's), a file found over the size LANDS at a person's open on
  // the streamed road; WITHOUT it (this base) the release's bound stays and the tile never promises what the open refuses
  const openScene = async (E0, tag, seams) => {
    const R = await rig(`open3-${tag}`, [{ name: 'big.mp4', stated: 300 * MB, said: 300 * MB, real: 64 }], { E0, streamed: true, seams });
    const rec0 = await recordOf0(R);
    const ks = await R.eng.keptStates('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 5 }));
    const tileOver = ks && ks[0] && ks[0].attachments && ks[0].attachments[0] && ks[0].attachments[0].keptState && ks[0].attachments[0].keptState.over;
    const r = await R.eng.attachment('pics', 'room', 'f0', { msg: 'm0' });
    const out = { over: rec0 && rec0.over, tileOver, ok: !!(r && r.ok), code: r && r.code, calls: R.W.calls.length };
    stop(R);
    return out;
  };
  const t1 = await openScene(ENG, 'own', OPENW);
  ok(t1.over && t1.over.by === 'length' && t1.ok && t1.calls === 1, 'r7197 MUST 3 / r7336: with the open floor WIRED a 300 MB file found over the 200 MB size LANDS at a person\'s open on the streamed road', t1);
  const t0 = await openScene(ENG, 'unwired', OPEN);
  ok(!t0.ok && t0.code === 'too-large' && t0.tileOver && t0.tileOver.max === 100 * MB && CC0.overSizeText({ over: t0.tileOver }) === 'Larger than 100 MB — more than this connection can fetch' && t1.tileOver && t1.tileOver.max === undefined && CC0.overSizeText({ over: t1.tileOver }) === 'Larger than 200 MB — fetched when you open it',
    'r7336 (the form\'s law, in this base): WITHOUT the open floor the release\'s 100 MB bound stays — and the tile (its find carrying that bound) says «more than this connection can fetch», never «fetched when you open it»', t0);
  const t2 = await openScene(copyOf([["(by === 'owner' && seamOpenHold ? Infinity : ATTACHMENT_MAX_BYTES)", 'ATTACHMENT_MAX_BYTES']], 'the release\'s bound on an open'), 'red', OPENW);
  ok(!t2.ok && t2.code === 'too-large', 'RED (the release\'s bound on every open): the tile\'s promise refused even with the open floor wired', t2);
  const memScene = async (E0, tag) => {
    const R = await rig(`mem-${tag}`, [{ name: 'huge.bin', stated: 150 * MB, real: 64 }], { E0, seams: OPEN });   // no streaming capability: the road in memory
    const rec0 = await recordOf0(R);
    const out = { over: rec0 && rec0.over, calls: R.W.calls.length };
    stop(R);
    return out;
  };
  const m1 = await memScene(ENG, 'own');
  ok(m1.over && m1.over.by === 'memory' && m1.over.size === 100 * MB && m1.calls === 0 && CC0.overSizeText({ over: m1.over }) === 'Larger than 100 MB — more than this connection can fetch',
    'r7197 MUST 3: on the road IN MEMORY (Gmail\'s; no `attachmentsStreamed`) a stated 150 MB under a 200 MB size is never asked — found «memory», its tile says so', m1);
  const m2 = await memScene(copyOf([['    const v = AA.verdictOf({ stated: it.stated, record }, size, { memoryMax: mem, round });\n', '    const v = AA.verdictOf({ stated: it.stated, record }, size, { memoryMax: null, round });\n']], 'no memory bound'), 'red');
  ok(m2.calls === 1, 'RED: a worker that does not know its road\'s memory bound asks the vendor for the 150 MB body (into the hub\'s memory)', m2);
  // (a) A PERSON's OPEN NEVER JOINS A FETCH BY ITSELF: its own vendor call while the background's body is held (it lands after it)
  const beside = async (E0, tag, { window = FACT_MS } = {}) => {   // r13904: the person's own call under the named bound; the red hands 300 ms, a LOOK
    let release = null; const gate = new Promise((r) => { release = r; });
    const R = await rig(`beside-${tag}`, [{ name: 'clip.bin', stated: null, real: 2 * MB, gate }], { E0, mb: 1, streamed: true, seams: OPEN });
    await settle(() => R.W.calls.length >= 1);
    const p = R.eng.attachment('pics', 'room', 'f0', { msg: 'm0' });
    await settle(() => R.W.calls.length >= 2, window);
    const ownCall = R.W.calls.length >= 2;
    release();
    const r = await p;
    const out = { ok: !!(r && r.ok), code: r && r.code, calls: R.W.calls.length, raced: ownCall ? 'own' : 'held' };
    stop(R);
    return out;
  };
  const a1 = await beside(ENG, 'own');
  ok(a1.ok && a1.raced === 'own' && a1.calls === 2, 'r7197 (a): a person\'s open of a file whose fetch BY ITSELF is in flight makes its OWN vendor call — not the background\'s bound (1 MB), floor or refusal: the 2 MB file lands', a1);
  const a2 = await beside(copyOf([["    const k = `${adapterId}/${convId}/${scope || ''}/${attId}${by === 'auto' ? '\\0auto' : ''}`;\n", "    const k = `${adapterId}/${convId}/${scope || ''}/${attId}`;\n"]], 'one flight for both'), 'red', { window: 300 });
  ok(!a2.ok && a2.code === 'too-large' && a2.raced === 'held', 'RED: one flight for both — the person waits on the background\'s fetch and is told its 1 MB cut', a2);
  } else console.log('  · ⑥ r7334 N2 … r7197 (a) (a failing file, the off and in-flight laws, the aside, the throw, the removed and re-enabled account, the census, the open floor\'s laws, the memory road, one flight for both): in the heavy twin, scripts/test-attachments-auto-form.mjs');
  // (b) A STRAY STORED VALUE NEVER WIDENS
  const strayMb = async (E0, tag) => { const R = await rig(`stray-${tag}`, files, { E0, mb: -5 }); const v = R.eng.autoView('pics').mb; stop(R); return v; };
  const sv = await strayMb(ENG, 'own'), sr = await strayMb(copyOf([['    if (!Number.isFinite(raw) || raw < 0) return AA.AUTO_DEFAULT;\n', '']], 'the clamped road'), 'red');
  ok(sv === 200, 'r7197 (b): a stored -5 reads the DEFAULT 200 MB — only the one stored value means no limit', sv);
  ok(sr === -1, 'RED (the engine\'s bound row clamps -5 to -1): a junk value WIDENED to no limit', sr);
  // (e) «NEVER PAID TWICE»: a file found over the size by its CUT, handed again, is not asked again
  const twice = async (E0, tag, { red = false } = {}) => {
    const R = await rig(`twice-${tag}`, [{ name: 'lark.bin', stated: null, real: 3 * MB }], { E0, mb: 1, seams: OPEN });
    // r13598: the finds' record (over by its cut) waited on under the ONE named bound; recordOf0's own 200 looks stay for the heavy twin
    const rec0 = (await untilFact(() => R.eng.store.files.recordOf(specOf(0)), (r) => !!(r && (r.over || r.kept)))).v;
    // 主开发 r14611 (the release's hosted run, first try: the copy read «calls 1» at load 4.9 to 9.5): «the queue empty» is the moment
    // the worker TAKES the handed file, before its floor read, its share gate and its fetch; a fixed 40 ms after it raced the copy's
    // second call. Each copy now counts on its OWN fact: the copy (the finds not read back) on its second vendor call, waited on
    // under the one named bound; the own engine on the worker's read of the finds back (store.files.recordOf after the hand-again,
    // watched at the store), its absence then shown by the same 40 ms LOOK (only time shows an absence).
    const rd = R.eng.store.files.recordOf; let handed = false, readsBack = 0;
    R.eng.store.files.recordOf = (...a) => { if (handed) readsBack++; return rd(...a); };
    handed = true;
    const again = R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'keep' });
    const taken = await settle(() => again.queued === 1 && R.eng.autoView('pics').queued === 0);
    let judged = false;
    if (red) judged = await settle(() => R.W.calls.length >= 2);
    else { judged = await settle(() => readsBack >= 1); await sleep(40); }
    const out = { over: rec0 && rec0.over && rec0.over.by, calls: R.W.calls.length, taken, readsBack, judged };
    stop(R);
    return out;
  };
  const w1 = await twice(ENG, 'own'), w2 = await twice(copyOf([['    let record = null; try { record = store.files ? await store.files.recordOf(spec) : null; } catch { record = null; }\n', '    let record = null;\n']], 'the finds not read back'), 'red', { red: true });
  // 主开发 r14611: NOT FORMED by name — the first fetch's find never stood as over by its cut, the hand-again was never queued and taken,
  // or the own engine's worker never read the finds back (its absence would be looked at before it judged)
  const twiceUnformed = [['the own engine', w1], ['the red copy', w2]].map(([who, x]) => [who, x.over !== 'cut' ? `the first fetch's find never stood as over by its cut (${x.over || 'none'})` : !x.taken ? 'the hand-again was never queued and taken by the worker' : who === 'the own engine' && !x.judged ? 'its worker never read the finds back after the hand-again' : '']).filter(([, why]) => why).map(([who, why]) => `${who}: ${why}`).join('; ');
  if (twiceUnformed) ok(false, `THE NEVER-PAID-TWICE SCENE NOT FORMED (主开发 r14611): ${twiceUnformed} — neither leg is judged on it`, { own: w1, red: w2 });
  else {
    ok(w1.over === 'cut' && w1.calls === 1, 'never paid twice (A3): a file found over the size by its cut, handed again, is NOT asked again', w1);
    ok(w2.calls === 2, 'RED: a worker that does not read the finds back asks the vendor for it again', w2);
  }
  // (e) «THE UPDATE's ONE START»: a second boot of the same account runs no pass of its own
  const boots = async (E0, tag) => {
    const R1 = await rig(`once-${tag}`, files, { E0, seams: OPEN, pager: {} });
    await settle(() => { const k = R1.keepOf(); return !!(k && k.v === 3 && k.pass === null && k.owed === null) && R1.eng.autoView('pics').queued === 0; });
    stop(R1);
    const R2 = await rig(`once-${tag}`, files, { E0, reuse: true, seams: OPEN, pager: {} });
    await settle(() => R2.eng.autoView('pics').queued === 0);
    await sleep(60);
    const out = { pages2: R2.W.pages, by: (R2.keepOf() || {}).by };
    stop(R2);
    return out;
  };
  const u1 = await boots(ENG, 'own'), u2 = await boots(copyOf([['  const keepForeignSaid = new Set();\n', '  const keepForeignSaid = new Set(), keepBooted = new Set();\n'], ['    const raw = rec.autoKeep, cur = AA.keepRead(raw);\n', '    const raw = rec.autoKeep, cur = keepBooted.has(rec.id) ? AA.keepRead(raw) : (keepBooted.add(rec.id), null);\n']], 'the update at every boot'), 'red');
  ok(u1.pages2 === 0 && u1.by === 'update', 'F2: the update\'s ONE start — a second boot of the account reads no page of its own', u1);
  ok(u2.pages2 >= 1, 'RED: an engine that reads its keep record as none at its first event (an update at every boot) — the second boot walks the history again', u2);
  // THE VIEW ASKS NOTHING (test-sliced-walk's find: a tally a view asked answered later and changed a digest no push said — the fresh
  // engine's whole build against the sliced one): three views of an account whose files never landed ask unit 1's tally nothing
  const ESRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const viewAsks = async (E0, tag) => {
    const R = await rig(`view-${tag}`, files, { E0, pass: false });   // the seams HOLD: nothing lands, so nothing of the engine asks after the pass
    // 主开发 r14593 (1), lane bl-tests-a: THE SCENE WRAPS ON FACTS, NOT A NAP. When the pass hands more than one append, the first tally
    // ask is still in flight and marked to ask again; its re-ask could land after a fixed 60 ms nap and be counted as a view's ask (red
    // with the product right). The tally's reader is watched from BEFORE the pass (every ask open until it answers); the scene waits for
    // the engine's idle and NO tally ask in flight, read after a turn of the loop (a re-ask queued at an answer's end has started by
    // then), and only then wraps the reader to count the views' asks.
    const tr = R.eng.store.files.tallyOf; let open = 0, answered = 0;
    R.eng.store.files.tallyOf = (...a) => { open++; return new Promise((res) => res(tr(...a))).finally(() => { open--; answered++; }); };
    await R.eng.pass('pics', { force: true });
    await R.eng.idle('pics');
    await new Promise((r) => setTimeout(r, 0));
    const still = await settle(() => open === 0);
    const t0 = R.eng.store.files.tallyOf; let asks = 0;
    R.eng.store.files.tallyOf = (...a) => { asks++; return t0(...a); };
    for (let k = 0; k < 3; k++) R.eng.autoView('pics');
    await new Promise((r) => setTimeout(r, 30));
    return { asks, still, open, answered };
  };
  const viewOwn = await viewAsks(ENG, 'own');
  const ASKS = MUT.load('src/server/channels-engine.js', anchored(ESRC, '  const autoTallyOf = (adapterId) => autoTally.get(adapterId) || null;', '  const autoTallyOf = (adapterId) => { autoTallyAsk(adapterId); return autoTally.get(adapterId) || null; };', 'the view asks the tally'), 'view-asks');
  const viewRed = await viewAsks(ASKS, 'red');
  const unstill = [['the own engine', viewOwn], ['the red copy', viewRed]].filter(([, x]) => !x.still).map(([who, x]) => `${who}: ${x.open} tally ask(s) still in flight after the engine's idle (${x.answered} answered)`).join('; ');
  if (unstill) ok(false, `THE VIEW-ASKS SCENE NOT FORMED (主开发 r14593): ${unstill} — neither leg is judged on it`, { own: viewOwn, red: viewRed });
  else {
    ok(viewOwn.asks === 0, 'the card\'s VIEW asks unit 1\'s tally NOTHING (three views, no ask): the kept line is the last answer of an ask made where the engine changed kept files — a digest never changes by a read that answers later', viewOwn);
    ok(viewRed.asks > 0, 'RED: a copy whose view asks the tally (the road test-sliced-walk caught) asks at every view', viewRed);
  }
  // THE CARD's WORDS ARE PUSHED (the cache law): the floor turns low between two stored messages — the paused line goes to every client
  const pausePushed = async (E0, tag, { red = false } = {}) => {
    let low = null;
    const R = await rig(`push-${tag}`, files, { seams: { floorHold: async () => low, share: () => null }, E0 });
    await settle(() => R.W.calls.length >= 2);
    // 主开发 r14535 / r14538 (lane bl-tests-a): THE RIG HELD STILL BY FACTS before the floor turns low — no pass running, the queue empty,
    // the tally answered and counting every file the rig's vendor was asked for (no fetch in flight): the engine's other pushers of a whole
    // digest (the first tally answer, a fetch's end, a pass) are done — at C's first hosted proof one landed in the red copy's look
    // («pushed 1»). A quiet span AFTER the facts is a formation check only: a broadcast in it is NOT FORMED by name, never judged.
    const bcs = () => R.bc.filter((m) => m && m.type === 'channels-updated').length;
    await R.eng.idle('pics');
    const facts = () => { const v = R.eng.autoView('pics'), asked = new Set(R.W.calls).size, q = R.eng.refreshQueueOf('pics'); return { passing: !!q.passing, queued: v.queued, aside: v.aside, kept: v.kept, asked, waiting: v.waiting }; };
    // The card's waiting (printed in the facts) is left out of the still check ON PURPOSE: after a fetch it is the pace's idle time
    // (waitCode 'pace'), a clock with no words on the card (autoCardKey leaves it out, so it pushes nothing), and this rig's vendor says
    // no «slow down»; waiting on it would be waiting on a clock.
    const held = await settle(() => { const f = facts(); return !f.passing && f.queued === 0 && f.aside === 0 && !!f.kept && f.kept.files >= f.asked; });
    // 主开发 r14593 (2): the step that never came, read at the hold's last look
    const notCome = held ? null : ((f) => f.passing ? 'a pass still running' : f.queued ? `${f.queued} still queued` : f.aside ? `${f.aside} still aside` : !f.kept ? 'the tally never answered (no kept line)' : f.kept.files < f.asked ? `the kept line counts ${f.kept.files} of the ${f.asked} files asked (a fetch still in flight)` : 'every fact held only after the last look')(facts());
    const n1 = bcs(); await new Promise((r) => setTimeout(r, PUSH_QUIET_MS));
    const before = { held, formed: held && bcs() === n1, broadcasts: bcs(), inQuiet: bcs() - n1, facts: facts(), ...(notCome ? { notCome } : {}) };
    low = { why: 'low', free: 4 * 1073741824, floor: 5 * 1073741824 };
    const n0 = bcs();
    R.eng.attachmentsAuto('pics', 'room', R.eng.store.readTail('pics', 'room', { limit: 10 }), { by: 'keep' });
    await settle(() => { const v = R.eng.autoView('pics'); return !!(v.paused && v.paused.why === 'low'); });
    // r13598: the push waited on under the ONE named bound — the paused line is pushed when it changes, or OWED to the end of a running
    // pass (autoSay); the red copy (no push) keeps its window as a LOOK, not a wait
    const pushed = () => R.bc.filter((m) => m && m.type === 'channels-updated').length - n0;
    if (red) await new Promise((r) => setTimeout(r, 30));
    else await settle(() => pushed() >= 1, FACT_MS);
    return { paused: R.eng.autoView('pics').paused, pushed: pushed(), before };
  };
  const PUSH_QUIET_MS = 250;   // a LOOK after the facts (a formation check: nothing may come in it), never a bound on a fact
  const pp = await pausePushed(ENG, 'own');
  const NOPUSH = MUT.load('src/server/channels-engine.js', anchored(ESRC, "        autoTell(id);   // the card's paused line: pushed when it changes; and a wait the clock ended, before the next file comes\n", '', 'the paused line not pushed'), 'no-push');
  const pr = await pausePushed(NOPUSH, 'red', { red: true });
  // 主开发 r14538: the leg and the copy PRINT their facts — the counts before and after, the view's facts, the scene's formation
  console.log(`  · the push scene (主开发 r14538): own ${JSON.stringify(pp)} · red copy ${JSON.stringify(pr)}`);
  // 主开发 r14593 (2): the words name WHICH copy did not hold still and the step that never came (the count asked is in its printed facts)
  const unformed = [['the own engine', pp], ['the red copy', pr]].filter(([, x]) => !x.before.formed).map(([who, x]) => `${who}: ${x.before.held ? `${x.before.inQuiet} broadcast(s) landed in the ${PUSH_QUIET_MS} ms quiet span after its facts held` : `never held still — ${x.before.notCome}`}`).join('; ');
  if (unformed) ok(false, `THE PUSH SCENE NOT FORMED (主开发 r14538 / r14593): ${unformed} — neither leg is judged on it`, { own: pp, red: pr });
  else {
    ok(pp.paused && pp.paused.why === 'low' && pp.pushed >= 1, 'the card\'s PAUSED line is PUSHED when it changes (the floor turned low between two stored messages): every client draws it — never a digest field no push said', pp);
    ok(pr.paused && pr.paused.why === 'low' && pr.pushed === 0, 'RED: a copy that sets the pause without a push leaves every other client\'s card unpaused', pr);
  }

  // ── THE FORM (B-5ab4 unit 2 on the walk's form, 主开发 r7801 / r7808): THE REAL READERS — the channels' wiring passes `autoReal`
  // (src/server/channels-wiring.js): the walk's disk reader as the floor and the open floor, the ONE background share. A suite's engine
  // without it HOLDS (every leg above). Each leg on the real engine, its disk reading the leg's own; each with its red.
  if (FORM) {   // THE HEAVY TWIN's SECTION (主开发 r8529): scripts/test-attachments-auto-form.mjs runs it; the lines below keep their place
  console.log('⑥ THE FORM: the real readers (r7808) — the floor with its numbers, «no limit» stopped by the floor alone, the ONE background share, a person\'s open with the disk not read');
  const GBf = 1073741824;
  const CCf = require(path.join(REPO, 'src/channel-caps.js'));
  const cardOf = (R) => CCf.autoFetchText(R.eng.autoView('pics'), { t: (k, p) => (p ? k.replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? String(p[x]) : m)) : k), vendor: 'Lark' });
  // (1) THE FLOOR: a low disk pauses with its two numbers; under «no limit» the floor ALONE stops a 300 MB file; with room, it lands
  const floorScene = async (E0, tag) => {
    const clock = { skew: 0 }, box = { disk: { free: 3 * GBf, total: 100 * GBf } };
    const R = await rig(`form-floor-${tag}`, [{ name: 'big.bin', stated: 300 * MB, said: 300 * MB, real: 64 }], { E0, mb: -1, streamed: true, real: true, disk: () => box.disk, clock });
    await settle(() => { const v = R.eng.autoView('pics'); return !!(v.paused && v.queued === 1); });
    const low = { paused: R.eng.autoView('pics').paused, card: cardOf(R), calls: R.W.calls.length };
    box.disk = { free: 60 * GBf, total: 100 * GBf };
    await R.eng.setEnabled('pics', false); clock.skew += 3600e3; await R.eng.setEnabled('pics', true);   // the re-enable kicks the worker (r7503 (3))
    await settle(() => R.W.calls.length >= 1, tag === 'red' ? 600 : FACT_MS);   // a kick fetches at once when there is room (r13904: under the named bound); the red's never-read floor waits its 600 ms out, a LOOK
    const r0 = R.W.calls.length ? await recordOf0(R, 0) : null;
    const out = { low, calls: R.W.calls.length, kept: !!(r0 && r0.kept) };
    stop(R);
    return out;
  };
  const fl = await floorScene(ENG, 'own');
  ok(fl.low.calls === 0 && fl.low.paused && fl.low.paused.why === 'low' && fl.low.paused.free === 3 * GBf && fl.low.paused.floor === 5 * GBf && /^Automatic attachment download: paused — the disk is low \(3(\.0)? GB free; it pauses below 5 GB\)$/.test(fl.low.card),
    'THE FLOOR, REAL (the walk\'s disk reader): 3 GB free of 100 GB — paused with its two numbers on the card, nothing asked', fl.low);
  ok(fl.calls === 1 && fl.kept, '«NO LIMIT» is stopped by the floor ALONE: with 60 GB free the same 300 MB file is fetched by itself and kept', fl);
  const flR = await floorScene(copyOf([["autoReal ? async ({ need = 0 } = {}) => autoFloorOf(await walkDiskRead(), need) : async () => ({ why: 'unread' })", "async () => ({ why: 'unread' })"]], 'the floor never read'), 'red');
  ok(!!(flR.low.paused && flR.low.paused.why === 'unread' && flR.calls === 0), 'RED (the floor\'s reader not wired at the form): «could not be read», no numbers, and nothing ever fetched', flR);
  // (2) THE ONE BACKGROUND SHARE (r7808 (1)): 25 % of a 40-request minute = 10 for the walk and the fetches TOGETHER — the fetches by
  // themselves stop at it and wait by name; a person's own open is never held by it
  const shareScene = async (E0, tag) => {
    const files = Array.from({ length: 14 }, (_, i) => ({ name: `s${i}.pdf`, stated: 1 * MB, real: 16 }));
    const R = await rig(`form-share-${tag}`, files, { E0, real: true, disk: { free: 600 * GBf, total: 1000 * GBf }, budget: 40 });
    await settle(() => { const v = R.eng.autoView('pics'); return R.W.calls.length >= 14 || !!(v.waiting && v.waiting.code === 'background-share'); });   // r13904: under the named bound (it was 3000 ms)
    await new Promise((r) => setTimeout(r, 60));   // nothing more is asked once it waits (a late fetch would show here)
    const b = R.eng.budgetOf('pics'), v = R.eng.autoView('pics');
    const fetched = R.W.calls.length;
    const left = files.map((_, i) => `f${i}`).find((id) => !R.W.calls.includes(id));
    const pr = left ? await R.eng.attachment('pics', 'room', left, { msg: `m${left.slice(1)}` }) : null;
    const out = { fetched, share: Math.floor((b.limit * 25) / 100), auto: b.spentBy.auto, walk: b.spentBy.walk, waiting: v.waiting && v.waiting.code, card: cardOf(R), person: pr ? !!pr.ok : null, personCode: pr && pr.code };
    stop(R);
    return out;
  };
  const sh = await shareScene(ENG, 'own');
  ok(sh.share === 10 && sh.auto + sh.walk <= sh.share && sh.fetched === sh.auto && sh.fetched >= 1 && sh.waiting === 'background-share' && /background share of Lark's minute is spent/.test(sh.card),
    'THE ONE BACKGROUND SHARE: the fetches by themselves are COUNTED in the walk\'s share and stop at it — the walk\'s and the fetches\' spending together never past 10 of the 40-request minute; the card says why it waits', sh);
  ok(sh.person === true, 'a PERSON\'s own open while the background share is spent: fetched — never held by it (r7808 (1))', sh);
  const shR = await shareScene(copyOf([["    const spent = backgroundSpent(w);", "    const spent = Number(w.by && w.by.walk) || 0;"]], 'the fetches uncounted'), 'red');
  ok(shR.auto > shR.share, `RED (the fetches by themselves uncounted — the walk's own share alone): ${shR.auto} fetched by themselves, past the share of ${shR.share}`, shR);
  // …and the WALK's own spending in the same share: the walk's hold and the fetch's gate ask the SAME function, whose count is the
  // walk's and the fetches' together (the walk's leg of the share is lane lg-providers' suite's; this is the one door both read) — r11516:
  // the older mails' run spends in the same share (U3c unit B), so the sum has three terms, each required
  const bodyOf = (src, head) => { const i = src.indexOf(head); return i < 0 ? '' : src.slice(i, src.indexOf('\n  }\n', i)); };
  const oneShare = (src) => ({ hold: /const sh = walkShareRefusal\(rec, e\);/.test(bodyOf(src, '  async function walkHold(rec, e, kind = \'older-pager\', o = {}) {')), gate: /const sh = walkShareRefusal\(rec, e\);/.test(bodyOf(src, '  function backgroundShareRefusal(rec, e) {')),
    counts: /const spent = backgroundSpent\(w\);/.test(bodyOf(src, '  function walkShareRefusal(rec, e) {')) && /const backgroundSpent = \(w\) => \(Number\(w\.by && w\.by\.walk\) \|\| 0\) \+ \(Number\(w\.by && w\.by\.auto\) \|\| 0\) \+ \(Number\(w\.by && w\.by\.oldmail\) \|\| 0\);/.test(src) });   // r11516: the sum as it stands — the walk's, the fetches' and (U3c unit B, record 3833) the older mails' run's, each term required
  const os0 = oneShare(ENGSRC), osR = oneShare(ENGSRC.replace('    const spent = backgroundSpent(w);', '    const spent = Number(w.by && w.by.walk) || 0;'));
  ok(os0.hold && os0.gate && os0.counts, 'THE ONE SHARE, both roads: the walk\'s hold and the fetch\'s gate ask ONE function (walkShareRefusal), and it counts the walk\'s and the fetches\' spending TOGETHER', os0);
  ok(osR.hold && osR.gate && !osR.counts, 'RED (the walk\'s share counting the walk alone): the census sees the fetches uncounted', osR);
  const shP = await shareScene(copyOf([["    if (typeof gate === 'function') { const g = gate(rec, e); if (g) return g; }", "    { const g = (typeof gate === 'function' ? gate : (r1, e1) => seamShare(r1, e1))(rec, e); if (g) return g; }"]], 'every open on the share'), 'red2');
  ok(shP.person === false && shP.personCode === 'background-share', 'RED (a person\'s open put on the background share): refused while the share is spent — the leg above is red on it', shP);
  // (2b) THE PACE's IDLE TIME ONLY (the form's heavy read: test-channels-e2e ⑰'s first read stood at 15 of 41 rooms in 100 s): every
  // metered unit drains the account's per-second bucket, and a fetch by itself was metered UNPACED — the new rooms' files put the bucket
  // in debt and the account's own reads waited behind them. A fetch by itself now goes only when the bucket is FULL and has stood full one
  // unit longer: with the pace's clock standing after the live sync's pass (the bucket never full again) NOTHING is fetched by itself —
  // no try, no find, no words on the card; once the clock runs, the three files go one by one
  // A SCENE THAT CANNOT END IS RED BY NAME, NEVER A HANG (the gate at c9b4abfb9 read this suite rc 124, at the runner's 600 s, its
  // log not fetched): every pace scene runs under a bound, and writes where it stands (`STAGE.now`) at each of its waits — a scene past its
  // bound answers { timedOut, stage } (its legs then red, the stage printed), and the suite goes on
  const STAGE = { now: '' };
  const bounded = async (name, p, ms = 4 * FACT_MS) => {   // r13904: the scene's own bound, four of the named one (20 000 ms, as it was)
    let to = null;
    const r = await Promise.race([p, new Promise((res) => { to = setTimeout(() => res({ timedOut: true, stage: STAGE.now, at: [], order: [], personCalls: [], calls: [] }), ms); })]);
    clearTimeout(to);
    if (r && r.timedOut) console.log(`    ${name}: did NOT end in ${ms} ms — it stood at «${r.stage}»`);
    return r || {};
  };
  const paceScene = async (E0, tag, upTo = 'all') => {   // `upTo`: a red stops once its fact is read ('hold', 'person')
    const pc = { t: 0, at: 0, run: false };
    const paceClock = () => (pc.run ? pc.t + (performance.now() - pc.at) : pc.t);
    const pfiles = Array.from({ length: 3 }, (_, i) => ({ name: `p${i}.pdf`, stated: 1 * MB, real: 16 }));
    const R = await rig(`form-pace-${tag}`, pfiles, { E0, real: true, budget: 6000, disk: { free: 600 * GBf, total: 1000 * GBf }, pace: { unitsPerSec: 40, settingKey: null, cost: { fetch: 1, discover: 1 } }, paceClock });   // 40 a second, a burst of 40 (a minute of 6 000)
    const b0 = R.eng.budgetOf('pics');
    STAGE.now = `pace ${tag}: the hold`;
    const held = await settle(() => { const v = R.eng.autoView('pics'); return R.W.calls.length > 0 || !!(v.waiting && v.waiting.code === 'pace'); });   // r13904: under the named bound (it was 3000 ms)
    await new Promise((r) => setTimeout(r, 120));   // nothing is asked while the clock stands (a late fetch would show here)
    // 主开发 r9918 (the hotfix candidate's hosted heavy 7 of 7, try one: «1 fetched by themselves»): a copy that fetches by itself goes one
    // file after another, each after the previous landing — its count is read once its THIRD call came (a fact, bounded), never after
    // a fixed 120 ms (a slow runner's landings counted 1 of 3); a scene that fetched nothing keeps the 120 ms above as its own check
    if (R.W.calls.length > 0) await settle(() => R.W.calls.length >= 3);   // r13904: under the named bound (it was 3000 ms)
    const v1 = R.eng.autoView('pics');
    // its wait on the pace SEEN — a positive fact, never one instant's reading (at 40 a second each of its waits is a tenth of a second:
    // one instant can fall between a wait's end and the next — the heavy read of d346de805 read «waiting» null with every other fact
    // held); asked only while nothing was fetched (a red that fetched at once has no wait to see)
    const waitSeen = R.W.calls.length === 0 && (await settle(() => (R.eng.autoView('pics').waiting || {}).code === 'pace'));   // r13904: under the named bound (it was 2000 ms)
    const out = { held, passSpent: b0 && b0.spent, during: R.W.calls.length, waiting: waitSeen ? 'pace' : ((R.eng.autoView('pics').waiting || {}).code || null), queued: v1.queued, card: cardOf(R) };
    if (upTo === 'hold') { stop(R); return out; }
    // r8000 (2): A PERSON's OWN OPEN is not «by itself» — with the bucket below full (the clock still standing) it is fetched at once, taking
    // the pace as a read does (the unit in the bucket); the fetch by itself still holds
    STAGE.now = `pace ${tag}: the person's open`;
    const pr = await R.eng.attachment('pics', 'room', 'f0', { msg: 'm0' });
    out.person = !!(pr && pr.ok); out.personCode = pr && pr.code;
    await new Promise((r) => setTimeout(r, 120));   // a fetch by itself meanwhile (the clock still standing) would show here
    out.personCalls = R.W.calls.slice();
    // the fetch by itself still holds: its wait on the pace SEEN again — a positive fact, never one instant's reading (at 40 a second each
    // of its waits is a tenth of a second: one instant can fall between a wait's end and the next; the box zone's run at e37f36f56 did)
    out.heldAfter = (await settle(() => (R.eng.autoView('pics').waiting || {}).code === 'pace')) ? 'pace' : ((R.eng.autoView('pics').waiting || {}).code || null);
    if (upTo === 'person') { stop(R); return out; }
    pc.at = performance.now(); pc.run = true;   // the pace's clock runs: nobody else spends it
    STAGE.now = `pace ${tag}: the clock runs`;
    await settle(() => R.W.calls.length >= 3);   // r13904: the named bound (5000 ms, as it was)
    out.after = R.W.calls.length;
    const recs = await Promise.all(pfiles.map((_, i) => R.eng.store.files.recordOf({ account: 'pics', kind: 'pics', conv: 'room', msg: `m${i}`, msgAt: Date.UTC(2026, 10, 30, 12, 0, i), att: `f${i}` })));
    out.finds = recs.filter((x) => x && x.over).length;
    // KEPT once each file's write has LANDED (the third vendor call comes before its write: read at the call, the box zone's run at
    // e37f36f56 read 2 of 3) — read again until all three, bounded
    const keptNow = async () => (await Promise.all(pfiles.map((_, i) => R.eng.store.files.get({ account: 'pics', kind: 'pics', conv: 'room', msg: `m${i}`, msgAt: Date.UTC(2026, 10, 30, 12, 0, i), att: `f${i}` })))).filter((g) => g && g.file).length;
    await untilFact(keptNow, (n) => n >= 3);   // r13904: under the ONE named bound (it was 250 looks of 20 ms)
    out.kept = await keptNow();
    stop(R);
    return out;
  };
  const pa = await bounded('paceScene own', paceScene(ENG, 'own'));
  ok(!pa.timedOut && pa.held && pa.during === 0 && pa.waiting === 'pace' && pa.queued === 3 && pa.card === '' && pa.after === 3 && pa.kept === 3 && pa.finds === 0,
    'THE PACE\'s IDLE TIME ONLY: with the account\'s bucket below full (the live sync\'s pass spent it, the pace\'s clock standing) NOTHING is fetched by itself — three files queued, no try, no find, no words on the card; once the clock runs the bucket fills and stands full, and the rest are fetched by themselves and kept', pa);
  ok(!pa.timedOut && pa.person === true && JSON.stringify(pa.personCalls) === '["f0"]' && pa.heldAfter === 'pace',
    'r8000 (2): a PERSON\'s own open of a queued file, with the bucket below full: fetched at once — it takes the pace as a read does (the unit in the bucket), never waiting for a full bucket; the fetch by itself still holds', pa);
  const paP = await bounded('paceScene red-person', paceScene(copyOf([["    if (typeof gate === 'function') { const g = gate(rec, e); if (g) return g; }", "    { const g = (typeof gate === 'function' ? gate : (r1, e1) => seamShare(r1, e1))(rec, e); if (g) return g; }"]], 'every open on the pace rule'), 'red-person', 'person'));
  ok(!paP.timedOut && paP.person === false && paP.personCode === 'pace', 'RED (a person\'s open put on the fetch by itself\'s gate): refused while the bucket stands below full — the leg above is red on it', paP);
  const paR = await bounded('paceScene red', paceScene(copyOf([['  function autoPaceWait(rec, e) {\n    const d = paceDecl(rec);', '  function autoPaceWait(rec, e) {\n    return 0; const d = paceDecl(rec);']], 'the fetch by itself unpaced'), 'red', 'hold'));
  ok(!paR.timedOut && paR.during === 3, `RED (the fetch by itself metered unpaced, as the form read before this cure): ${paR.during} fetched by themselves while the account's bucket stood below full — the units the account's own reads were waiting for`, paR);
  // r8000 (1): NO STARVING — a pace that is never idle (here a READER STANDING IN THE PACE, through the adapter's own door: the pace, then
  // the meter — the door a walk's page takes; it spends each step what the bucket refilled, so the bucket is never full) never holds the
  // fetches by themselves back without end: each gets its TURN once the pace was found in use for 8 refills (a refill = the burst over the
  // rate: 1 s at 8 a second), the unit taken as a read takes it — three files, three turns, all while the reader still stands
  const busyScene = async (E0, tag, maxSteps) => {
    const pc = { t: 0 }, clock = { skew: 0 };
    const bfiles = Array.from({ length: 3 }, (_, i) => ({ name: `w${i}.pdf`, stated: 1 * MB, real: 16 }));
    const R = await rig(`form-pace-busy-${tag}`, bfiles, { E0, real: true, clock, disk: { free: 600 * GBf, total: 1000 * GBf }, pace: { unitsPerSec: 8, settingKey: null, cost: { fetch: 1, discover: 1 } }, paceClock: () => pc.t, onWorld: (W) => { W.clockOf = () => pc.t; } });
    const recs = R.eng.store.readTail('pics', 'room', { limit: 10 });
    const STEP = 300, PER = (8 * STEP) / 1000;   // 0.3 of a refill a step: the reader spends what the bucket refilled (at most 6 + 2.4 < 9: never idle)
    let steps = 0;
    // 主开发 r9657: THE ENGINE's OWN COUNT START, SEEN — before the first file and after each landing, the first step at which the engine
    // says it waits on the pace (autoView: waiting «pace»; it is set by the same ask that starts the file's count, and cleared by the
    // fetch that lands). Read BEFORE the step moves the clock, so it is the pace clock of the step in which the engine asked. Each turn
    // is measured from there; a landing's TAIL (its call to the next count) is the engine's real time and is printed, never bounded
    const seen = [], seenMs = [], callMs = [], dec = [];
    let roadStuck = null, qSeen = null, pSeen = 0;   // the engine's queue and the adapter's pace line at the last step's look
    const paceWaitNow = () => ((R.eng.autoView('pics').waiting || {}).code === 'pace');
    STAGE.now = `busy ${tag}: the reader's steps`;
    for (; steps < maxSteps && R.W.calls.length < 3 && !roadStuck; steps++) {
      const n = R.W.calls.length;
      while (callMs.length < n) callMs.push(performance.now());
      if (seen.length === n && paceWaitNow()) { seen.push(pc.t); seenMs.push(performance.now()); }
      pc.t += STEP; clock.skew += STEP;   // the pace's clock and the engine's move together
      await R.W.deps.pace(PER); R.W.deps.meter(PER);
      R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' });   // a kick: the same files handed again (a queued one once; a kept one judged «kept»)
      await new Promise((r) => setTimeout(r, 4));
      // 主开发 r10497 (r10439's cure): THE ENGINE's OWN DECISION, READ, and THE SCENE's CLOCK HELD while the file's road runs. A file counted
      // (seen) and not yet let go, and the engine TAKES it (below): it let the file go at THIS kick's pace clock. Until the file's ask
      // reaches the adapter's pace line (the stand-in's count rises), the scene neither steps nor spends — the hosted run of a389b3e3d
      // stamped the road's REAL time as pace-ms (the first, cold file 1000 over eight refills); past the ONE named bound (FACT_LOOKS, r13904), red by name
      // Read POSITIVELY (the heavy reads of this commit's first two forms: the no-turn red copy timed out, at 2ab2da15b's first try and
      // at both of bdefa3a56's — a kick does not always wake the engine's worker, which sleeps on its own REAL timer between its asks, so
      // a wait read at a lapse of its wait mark, or for its answer to every kick, held the scene seconds a step): the engine's decision is
      // the file TAKEN — its queue shorter, or a fetch at the adapter's pace line, since the last step's look — read at this kick's pace
      // clock; nothing else holds the scene
      const qNow = R.eng.autoView('pics').queued, pNow = R.W.pacing || 0;
      if (qSeen !== null && dec.length === n && seen.length > n && (qNow < qSeen || pNow > pSeen)) {
        const t0 = performance.now(); let arrived = (R.W.pacing || 0) > pSeen;
        for (let k = 0; !arrived && k < FACT_LOOKS; k++) { await new Promise((r) => setTimeout(r, 5)); arrived = (R.W.pacing || 0) > pSeen; }   // r13904: looks, never a wall-clock window
        if (arrived) dec.push(pc.t);
        else roadStuck = { at: pc.t, file: n, ms: Math.round(performance.now() - t0) };   // taken and never at the line
      }
      qSeen = R.eng.autoView('pics').queued; pSeen = R.W.pacing || 0;
    }
    while (callMs.length < R.W.calls.length) callMs.push(performance.now());
    const at = (R.W.callsAt || []).slice();   // the pace's clock at each vendor call (the same turn as its meter)
    const out = { at, seen, dec, steps, roadStuck, calls: R.W.calls.slice(), finds: 0, turns: dec.map((x, i) => (seen[i] == null || seen[i] > x ? null : x - seen[i])), lines: at.map((x, i) => (dec[i] == null ? null : (x - dec[i]) / STEP)), tails: [], tailsMs: [] };
    for (let i = 0; i < at.length; i++) if (seen[i + 1] != null) { out.tails.push((seen[i + 1] - at[i]) / STEP); out.tailsMs.push(Math.round(seenMs[i + 1] - callMs[i])); }
    const recsF = await Promise.all(bfiles.map((_, i) => R.eng.store.files.recordOf({ account: 'pics', kind: 'pics', conv: 'room', msg: `m${i}`, msgAt: Date.UTC(2026, 10, 30, 12, 0, i), att: `f${i}` })));
    out.finds = recsF.filter((x) => x && x.over).length;
    stop(R);
    return out;
  };
  const REFILL = 1000;   // the burst over the rate (8 / 8 a second)
  // 主开发 r9657: each TURN from the engine's own count start, SEEN (never from the previous call: the landing's tail between is the
  // engine's real time, which a slow runner stretches with the product right — the hosted run of 517a52bd7, tails of 8 and 13 steps);
  // at least 8 refills, at most 2 of the leg's steps late. The scene's step cap (200) only ends a run that would never finish
  // 主开发 r10497: the TURN is judged on the ENGINE's OWN DECISION (the kick that let each file go, its pace clock read); the CALL only by
  // the ORDER — never before eight refills from its count, all three while the reader stands — and its place in the pace line printed
  const STEP_MS = 300, turnOk = (o) => !o.roadStuck && o.dec.length === 3 && o.turns.length === 3 && o.turns.every((x) => x != null && x >= 8 * REFILL && x <= 8 * REFILL + 2 * STEP_MS)
    && o.at.length === 3 && o.at.every((x, i) => o.seen[i] != null && x >= o.seen[i] + 8 * REFILL);
  const bz = await bounded('busyScene own', busyScene(ENG, 'own', 200));
  console.log(`  · r8000 (1) THE LANDINGS' TAILS, read every run (主开发 r9657): ${bz.tails.map((x, i) => `landing ${i + 1} → its next count ${x} steps (${bz.tailsMs[i]} ms)`).join(' · ') || 'none measured'} — the turns ${JSON.stringify(bz.turns)} pace-ms`);
  console.log(`  · r8000 (1) THE ENGINE's OWN DECISIONS (主开发 r10497): each file let go at the pace clock ${JSON.stringify(bz.dec)} (counted from ${JSON.stringify(bz.seen)}); its call then ${JSON.stringify(bz.lines)} steps later in the adapter's pace line, at ${JSON.stringify(bz.at)}${bz.roadStuck ? ` — A ROAD NEVER REACHED THE LINE: ${JSON.stringify(bz.roadStuck)}` : ''}`);
  ok(!bz.timedOut && turnOk(bz) && bz.finds === 0,
    `r8000 (1): a READER STANDING IN THE PACE the whole time (the bucket never full) — the three files queued are fetched by themselves WHILE it stands, each within its turn: the ENGINE's OWN DECISION 8 refills from the step it is SEEN waiting on the pace (its own count, begun after the previous landing), at most 2 steps late; each call never before its eight refills, never after the reader; no find`, { dec: bz.dec, at: bz.at, seen: bz.seen, turns: bz.turns, lines: bz.lines, roadStuck: bz.roadStuck, tails: bz.tails, tailsMs: bz.tailsMs, steps: bz.steps });
  const bzN = await bounded('busyScene red-at-once', busyScene(copyOf([["    if (by === 'auto') e.autoPaceFrom = null;", "    if (by === 'auto') e.autoPaceFrom = -1e15;   /* RED: the next file at once after a landing */"]], 'eight refills after a landing'), 'red-at-once', 200));
  ok(!bzN.timedOut && bzN.at.length >= 2 && !turnOk(bzN), 'RED (a pace that fetches at once after a landing, no eight refills): the r8000 (1) leg is red on it', { at: bzN.at, seen: bzN.seen, turns: bzN.turns });
  const bzL = await bounded('busyScene red-late', busyScene(copyOf([["    if (e.autoPaceFrom === null || e.autoPaceFrom === undefined) e.autoPaceFrom = t;", "    if (e.autoPaceFrom === null || e.autoPaceFrom === undefined) e.autoPaceFrom = t + 1200;   /* RED: the count starts four steps late */"]], 'the count starts when the pace is found in use'), 'red-late', 200));
  ok(!bzL.timedOut && !turnOk(bzL) && bzL.turns.some((x) => x != null && x > 8 * REFILL + 2 * STEP_MS), 'RED (a pace that waits past the bound: its count starts four steps late): the r8000 (1) leg is red on it', { at: bzL.at, seen: bzL.seen, turns: bzL.turns });
  const bzR = await bounded('busyScene red', busyScene(copyOf([['    const turn = t >= turnAt;', '    const turn = false;']], 'idle only, no turn'), 'red', 70));
  ok(!bzR.timedOut && !bzR.roadStuck && bzR.steps * 300 >= 8 * REFILL && bzR.at.length === 0, `RED (the idle time only, no turn): with the reader standing in the pace for ${bzR.steps} steps (${(bzR.steps * 300) / REFILL} refills) NOTHING is fetched by itself — held back for as long as the pace is busy`, bzR);
  // 主开发 r13427 (lane bl-tests-a): THE 446 PROOF's FIRST-TRY RED FORMED AT WILL. The 2.369.446 candidate's proof (run 50014661097, heavy
  // 3/7, the Chrome 158 image) read this leg as the release held it red: gaps 8700 / 10200 / 9600 against «at most 2 refills late» — its
  // clock ran on while a file's road ran (the engine's decision → its call: the store's read, the floor, the gate), so the runner's real
  // time was stamped as pace-ms (r10497's own finding at a389b3e3d). FORMED: a product copy whose road is held 60 ms (autoOne waits 60 ms
  // before its call: a loaded runner). The release's scene as it was (`busyWas`, word for word): past its old bound. The scene as it is
  // (r9657 / r10497: the turn from the engine's own count, the clock held while the road runs), the same hold: green by its own judgement
  const ROAD_HELD = [["    const r = await attachment(rec.id, it.conv, it.att, { msg: it.msg, by: 'auto', bound, room: autoRoomFor(need, box), gate: (r0, e0) => seamShare(r0, e0) });", "    await new Promise((r0) => setTimeout(r0, 60));   /* the road held 60 ms: a loaded runner */\n    const r = await attachment(rec.id, it.conv, it.att, { msg: it.msg, by: 'auto', bound, room: autoRoomFor(need, box), gate: (r0, e0) => seamShare(r0, e0) });"]];
  const busyWas = async (E0, tag, maxSteps) => {   // the release's busy scene, word for word (its clock runs on while a file's road runs)
    const pc = { t: 0 }, clock = { skew: 0 };
    const bfiles = Array.from({ length: 3 }, (_, i) => ({ name: `w${i}.pdf`, stated: 1 * MB, real: 16 }));
    const R = await rig(`form-pace-busy-${tag}`, bfiles, { E0, real: true, clock, disk: { free: 600 * GBf, total: 1000 * GBf }, pace: { unitsPerSec: 8, settingKey: null, cost: { fetch: 1, discover: 1 } }, paceClock: () => pc.t, onWorld: (W) => { W.clockOf = () => pc.t; } });
    const recs = R.eng.store.readTail('pics', 'room', { limit: 10 });
    const STEP = 300, PER = (8 * STEP) / 1000;   // 0.3 of a refill a step: the reader spends what the bucket refilled (at most 6 + 2.4 < 9: never idle)
    let steps = 0;
    STAGE.now = `busy ${tag}: the reader's steps`;
    for (; steps < maxSteps && R.W.calls.length < 3; steps++) {
      pc.t += STEP; clock.skew += STEP;   // the pace's clock and the engine's move together
      await R.W.deps.pace(PER); R.W.deps.meter(PER);
      R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' });   // a kick: the same files handed again (a queued one once; a kept one judged «kept»)
      await new Promise((r) => setTimeout(r, 4));
    }
    const at = (R.W.callsAt || []).slice();   // the pace's clock at each vendor call (the same turn as its meter)
    const out = { at, steps, calls: R.W.calls.slice(), finds: 0 };
    const recsF = await Promise.all(bfiles.map((_, i) => R.eng.store.files.recordOf({ account: 'pics', kind: 'pics', conv: 'room', msg: `m${i}`, msgAt: Date.UTC(2026, 10, 30, 12, 0, i), att: `f${i}` })));
    out.finds = recsF.filter((x) => x && x.over).length;
    stop(R);
    return out;
  };
  const bzW = await bounded('busyScene as it was, the road held', busyWas(copyOf(ROAD_HELD, 'the road held (as it was)'), 'was-held', 120));
  const gapsW = bzW.at.map((x, i) => x - (i ? bzW.at[i - 1] : 0));
  ok(!bzW.timedOut && (bzW.at.length < 3 || gapsW.some((g) => g > 10 * REFILL)), `RED FORMED AT WILL (the 446 proof's first try: the road held 60 ms, the release's scene as it was): ${bzW.at.length} of 3 turns in ${bzW.steps} steps, gaps [${gapsW.join(', ')}] — past «at most 2 refills late»: the runner's real time read as the pace's refills`, { at: bzW.at, gaps: gapsW, steps: bzW.steps });
  const bzH = await bounded('busyScene the road held', busyScene(copyOf(ROAD_HELD, 'the road held'), 'held', 200));
  ok(!bzH.timedOut && turnOk(bzH) && bzH.finds === 0, `r8000 (1) UNDER THE SAME HOLD (the road held 60 ms): each turn from the engine's own count, the clock held while the road ran — turns ${JSON.stringify(bzH.turns)} pace-ms, each 8 refills and at most two steps late`, { at: bzH.at, seen: bzH.seen, dec: bzH.dec, turns: bzH.turns, roadStuck: bzH.roadStuck });
  // r8058 (2): THE CASE THAT WAS WRONG — A DRAIN THAT SATURATES THE PACE: a reader through the adapter's own door that spends each unit
  // the instant it is there (its pace wait sleeps exactly to the unit, on the engine's injected `sleep`: the pace's clock moves by what
  // it sleeps), its wait always taken before the fetch by itself looks. The fetch by itself goes within its bound of eight refills,
  // ONCE in that window, and the bucket is never below nought after it — the level folded over every unit charged, in its order, by the
  // product's own pace arithmetic (src/channel-drain.js paceFresh / paceCharge)
  const DrainM = require(path.join(REPO, 'src/channel-drain.js'));
  const satScene = async (E0, tag) => {
    const vc = { t: 0 }, clock = { get skew() { return vc.t; } };
    const dfiles = Array.from({ length: 3 }, (_, i) => ({ name: `d${i}.pdf`, stated: 1 * MB, real: 16 }));
    const log = [];
    const R = await rig(`form-pace-drain-${tag}`, dfiles, { E0, real: true, clock, disk: { free: 600 * GBf, total: 1000 * GBf }, pace: { unitsPerSec: 8, settingKey: null, cost: { fetch: 1, discover: 1 } }, paceClock: () => vc.t, sleep: (ms) => { vc.t += ms; },
      onWorld: (W) => { W.clockOf = () => vc.t; W.onCharge = (u) => log.push([vc.t, u, 'auto']); } });
    log.unshift([0, R.eng.budgetOf('pics').spent, 'pass']);   // the live sync's pass, before the drain (the pace's clock at nought)
    const recs = R.eng.store.readTail('pics', 'room', { limit: 10 });
    STAGE.now = `saturating ${tag}: the drain's units`;
    while (vc.t < 12000) {   // one turn in the window (a second cannot come before 16 s: eight refills after the first spend)
      await R.W.deps.pace(1); R.W.deps.meter(1); log.push([vc.t, 1, 'drain']);   // the drain: each unit the instant it is there
      R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' });   // the worker looks right after each of the drain's spends
      await new Promise((r) => setTimeout(r, 10));
    }
    let b = DrainM.paceFresh(8, 8, 0, 8), minAfter = Infinity;
    for (const [t, n, who] of log) { b = DrainM.paceCharge(b, t, n); if (who === 'auto') minAfter = Math.min(minAfter, b.tokens); }
    const out = { at: (R.W.callsAt || []).slice(), units: log.filter((x) => x[2] === 'drain').length, minAfter: Number.isFinite(minAfter) ? Math.round(minAfter * 1000) / 1000 : null };
    stop(R);
    return out;
  };
  const sat = await bounded('satScene own', satScene(ENG, 'own'));
  ok(!sat.timedOut && sat.at.length === 1 && sat.at[0] >= 8 * REFILL && sat.at[0] <= 11 * REFILL && sat.minAfter !== null && sat.minAfter >= -1e-9,
    `r8058 (2): A DRAIN THAT SATURATES THE PACE (${sat.units} units, each spent the instant it was there, its wait always first) — the fetch by itself goes ONCE in the window, within its bound (at ${sat.at[0]} ms of the pace's clock: 8 refills, at most 3 more for the leg's steps), through the adapter's own pace line; the bucket after it ${sat.minAfter} (never below nought)`, sat);
  const satR = await bounded('satScene red', satScene(copyOf([['    if (turn) return 0;   // (2) its turn: to the adapter\'s own pace, in its arrival order with the reads', '    if (turn) return Drain.paceWaitMs(bucketSeen(d, e), t, 1);']], 'the turn as e37f36f56 read it'), 'red'));
  ok(!satR.timedOut && satR.at.length === 0, `RED (the turn as e37f36f56 read it: «a unit in the bucket now» on its own timer): ${satR.units} units of the drain, and the fetch by itself NEVER goes — the drain takes each unit first`, satR);
  // r8058 (3): THE TURN's COUNT STARTS AGAIN AT THE SPEND, NEVER AT THE «GO»: at its turn (the pace in use 8 refills) the worker lets the
  // fetch go, and the door refuses it for the VENDOR's OWN WAIT (a pass's 429, Retry-After 30 s) — nothing spent: it has NOT had its turn.
  // Once the wait is over, the file goes AT ONCE, without eight refills more. (The share refuses at the gate the same way, before any
  // spend. The disk's floor is read BEFORE the pace — its pause is the card's word — and its cut at a body's first byte comes after the
  // ask was spent: that turn was had.)
  const pinScene = async (E0, tag) => {
    const pc = { t: 0 }, clock = { skew: 0 };
    const pfiles = [{ name: 'q0.pdf', stated: 1 * MB, real: 16 }];
    const R = await rig(`form-pace-pin-${tag}`, pfiles, { E0, real: true, clock, disk: { free: 600 * GBf, total: 1000 * GBf }, pace: { unitsPerSec: 8, settingKey: null, cost: { fetch: 1, discover: 1 } }, paceClock: () => pc.t, onWorld: (W) => { W.clockOf = () => pc.t; } });
    const recs = R.eng.store.readTail('pics', 'room', { limit: 10 });
    const step = async () => { pc.t += 300; clock.skew += 300; await R.W.deps.pace(2.4); R.W.deps.meter(2.4); R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' }); await new Promise((r) => setTimeout(r, 6)); };
    await R.W.deps.pace(3); R.W.deps.meter(3);   // the bucket well below full first (at most 5 + 2.4 < 9: never idle)
    while (pc.t < 7800) await step();   // the reader stands in the pace: never idle, no fetch
    STAGE.now = `pin ${tag}: the 429 pass`;
    R.W.historySay = '429'; await R.eng.pass('pics', { force: true }); R.W.historySay = null;   // the VENDOR's wait: 30 s of the account's clock
    STAGE.now = `pin ${tag}: the turn under the wait`;
    // the 429 also HALVES the account's learned ceiling and the pace with it (lane gmail-quota-share): from here the leg's reader spends
    // nothing — a paced ask of more than the halved refill would wait on a clock only this leg moves (the gate at c9b4abfb9: rc 124)
    const idleStep = async () => { pc.t += 300; clock.skew += 300; R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' }); await new Promise((r) => setTimeout(r, 6)); };
    while (pc.t < 8400) await idleStep();   // the turn: the worker lets it go; the door refuses it for the vendor's wait
    const waited = await settle(() => (R.eng.autoView('pics').waiting || {}).code === 'backoff');   // r13904: under the named bound (it was 2000 ms)
    const heldAt = R.W.calls.length;
    clock.skew += 3600e3;   // the vendor's wait over (the account's clock only; the pace's clock as it was)
    const t0 = pc.t;
    // ONE step after the wait: the pace's clock moves a step (2.4 units refilled, the reader not spending them: the fetch's own paced ask
    // finds its unit — still far below idle) and the worker looks; then the pace's clock STANDS while the box's own time passes
    pc.t += 300; clock.skew += 300; R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' });
    await settle(() => R.W.calls.length > 0, tag === 'red' ? 2000 : FACT_MS);   // r13904: under the named bound; the red waits its 2 s out, a LOOK
    const out = { waited, heldAt, at: (R.W.callsAt || []).slice(), after: R.W.calls.length, sinceWait: R.W.callsAt && R.W.callsAt.length ? R.W.callsAt[0] - t0 : null };
    stop(R);
    return out;
  };
  const pn = await bounded('pinScene own', pinScene(ENG, 'own'));
  ok(!pn.timedOut && pn.waited && pn.heldAt === 0 && pn.after === 1 && pn.sinceWait !== null && pn.sinceWait <= 300,
    'r8058 (3): at its TURN the fetch was let go and the door refused it for the VENDOR\'s own wait (waiting: backoff): nothing spent — the turn not had; the wait over, the file goes AT ONCE (at the first step after it, the pace\'s clock then standing), not eight refills later: the count starts again at the SPEND, never at the «go»', pn);
  const pnR = await bounded('pinScene red', pinScene(copyOf([['    if (turn) return 0;   // (2) its turn: to the adapter\'s own pace, in its arrival order with the reads', '    if (turn) { e.autoPaceFrom = null; return 0; }']], 'the count started again at the go'), 'red'));
  ok(!pnR.timedOut && pnR.after === 0, 'RED (the count started again at the «go»): the vendor\'s wait over, the file waits EIGHT refills more — not fetched at the step after it (2 s of the box\'s time, the pace\'s clock standing)', pnR);
  // r8204 (1): THE FLOOR's LAW — while the disk's floor has no room the pace is NOT asked: the adapter's pace line never sees the fetch
  // by itself, nothing is spent, nothing put in debt, and the turn is not counted as had. The disk goes low while the pace is in use
  // (a reader standing in it) and stays low past the turn's eight refills: the card says «paused» at once, no ask, no unit; the floor
  // lifts and the file goes at once (its turn was never had). RED: the pace asked BEFORE the floor (40f85ea58's order) — while the pace
  // is busy the floor is never read and the card says nothing of the low disk
  const floorLawScene = async (E0, tag) => {
    const pc = { t: 0 }, clock = { skew: 0 }, D = { v: { free: 600 * GBf, total: 1000 * GBf } };
    const R = await rig(`form-floor-law-${tag}`, [{ name: 'k0.pdf', stated: 1 * MB, real: 16 }], { E0, real: true, clock, disk: () => D.v, pace: { unitsPerSec: 8, settingKey: null, cost: { fetch: 1, discover: 1 } }, paceClock: () => pc.t, onWorld: (W) => { W.clockOf = () => pc.t; } });
    const recs = R.eng.store.readTail('pics', 'room', { limit: 10 });
    const step = async () => { pc.t += 300; clock.skew += 300; await R.W.deps.pace(2.4); R.W.deps.meter(2.4); R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' }); await new Promise((r) => setTimeout(r, 6)); };
    await R.W.deps.pace(3); R.W.deps.meter(3);   // the bucket well below full (at most 5 + 2.4 < 9: never idle)
    STAGE.now = `floor-law ${tag}: the reader before the low disk`;
    while (pc.t < 3000) await step();   // the pace in use: the turn's count runs from the first look
    D.v = { free: 3 * GBf, total: 100 * GBf };   // the disk LOW, before the turn
    const auto0 = R.eng.budgetOf('pics').spentBy.auto;
    await step();
    const pausedAtOnce = await settle(() => (R.eng.autoView('pics').paused || {}).why === 'low', tag === 'red' ? 1500 : FACT_MS);   // the pace's clock standing: no turn comes meanwhile (r13904: the red waits its 1500 ms out, a LOOK)
    STAGE.now = `floor-law ${tag}: past the turn, the floor holding`;
    while (pc.t < 12000) await step();   // past the turn (eight refills from the first look), the floor holding
    const out = { pausedAtOnce, calls: R.W.calls.length, pacing: R.W.pacing || 0, autoSpent: R.eng.budgetOf('pics').spentBy.auto - auto0 };
    D.v = { free: 600 * GBf, total: 1000 * GBf }; clock.skew += 3600e3;   // the floor lifts; its own wake past (the account's clock only)
    const t0 = pc.t;
    pc.t += 300; clock.skew += 300; R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' });   // one step (its refill not spent) and the worker looks
    await settle(() => R.W.calls.length > 0, tag === 'red' ? 2000 : FACT_MS);   // r13904: under the named bound; the red waits its 2 s out, a LOOK
    out.after = R.W.calls.length; out.sinceLift = R.W.callsAt && R.W.callsAt.length ? R.W.callsAt[0] - t0 : null;
    stop(R);
    return out;
  };
  const fl8 = await bounded('floorLawScene own', floorLawScene(ENG, 'own'));
  ok(!fl8.timedOut && fl8.pausedAtOnce && fl8.calls === 0 && fl8.pacing === 0 && fl8.autoSpent === 0 && fl8.after === 1 && fl8.sinceLift !== null && fl8.sinceLift <= 300,
    'r8204 (1): THE FLOOR FIRST — the disk low while the pace is in use: the card says «paused» (low) at once; past the turn\'s eight refills with the floor holding, the adapter\'s pace line never saw the fetch by itself (no ask), nothing spent by it, nothing put in debt; the floor lifted, the file goes at once — its turn was not counted as had', fl8);
  const fl8R = await bounded('floorLawScene red', floorLawScene(copyOf([
    ['        const pw = autoPaceWait(rec, live.get(id) || null);\n        if (pw > 0) { st.waitCode = \'pace\'; st.slowUntil = now() + pw; continue; }\n', ''],
    ['        if (!rec || rec.enabled === false) continue;\n        // the ASIDE first', '        if (!rec || rec.enabled === false) continue;\n        { const pw = autoPaceWait(rec, live.get(id) || null); if (pw > 0) { st.waitCode = \'pace\'; st.slowUntil = now() + pw; continue; } }\n        // the ASIDE first'],
  ], 'the pace asked before the floor'), 'red'));
  ok(!fl8R.timedOut && !fl8R.pausedAtOnce, 'RED (the pace asked BEFORE the floor, as 40f85ea58 read it): the disk low while the pace is busy — the floor is never read, and the card says nothing of the low disk', fl8R);
  // r8204 (2): AFTER THE VENDOR's WAIT, IN ITS ARRIVAL ORDER WITH THE READS: at its turn the door refused the fetch for the vendor's own
  // wait (a pass's 429; the bucket emptied); a READ is then waiting in the adapter's pace line; the wait ends and the fetch by itself goes
  // AT ONCE AFTER IT — behind the read that waited, through the same line, never ahead of it. The pace's waits here sleep on the leg's own
  // clock (the engine's injected `sleep`, resolved only when the leg moves it). RED (the stand-in's fetch unpaced — the poll fake's shape,
  // no real adapter's): the fetch by itself spends ahead of the waiting read
  const orderScene = async (E0, tag, unpaced) => {
    const vc = { t: 0 }, clock = { skew: 0 }, sleepers = [], log = [];
    const sleep = (ms) => new Promise((res) => sleepers.push({ due: vc.t + ms, res }));
    const tick = (ms) => { vc.t += ms; const all = sleepers.splice(0); for (const x of all) { if (x.due <= vc.t + 1e-9) x.res(); else sleepers.push(x); } };
    const R = await rig(`form-pace-order-${tag}`, [{ name: 'o0.pdf', stated: 1 * MB, real: 16 }], { E0, real: true, clock, disk: { free: 600 * GBf, total: 1000 * GBf }, pace: { unitsPerSec: 8, settingKey: null, cost: { fetch: 1, discover: 1 } }, paceClock: () => vc.t, sleep,
      onWorld: (W) => { W.unpaced = !!unpaced; W.onCharge = () => log.push('auto'); } });
    const recs = R.eng.store.readTail('pics', 'room', { limit: 10 });
    const step = async () => { vc.t += 300; clock.skew += 300; await R.W.deps.pace(2.4); R.W.deps.meter(2.4); R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' }); await new Promise((r) => setTimeout(r, 6)); };
    while (vc.t < 7800) await step();   // a reader in the pace: never idle; the turn's count runs from the first look
    STAGE.now = `order ${tag}: the 429 pass`;
    R.W.historySay = '429'; await R.eng.pass('pics', { force: true }); R.W.historySay = null;   // the VENDOR's wait (30 s of the account's clock); the bucket emptied
    STAGE.now = `order ${tag}: the turn under the wait`;
    // the 429 also HALVES the account's learned ceiling and the pace with it: from here the leg's reader spends nothing paced
    const idleStep = async () => { vc.t += 300; clock.skew += 300; R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' }); await new Promise((r) => setTimeout(r, 6)); };
    while (vc.t < 8400) await idleStep();   // the turn comes: the door refuses the fetch for the vendor's wait (nothing spent)
    const refused = await settle(() => (R.eng.autoView('pics').waiting || {}).code === 'backoff');   // r13904: under the named bound (it was 2000 ms)
    R.W.deps.meter(10);   // the account's own reads spend the bucket down (its own debt, never the fetch by itself's)
    const readP = R.W.deps.pace(1).then(() => { R.W.deps.meter(1); log.push('read'); });   // a READ waits in the adapter's pace line
    clock.skew += 3600e3; R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' });   // the vendor's wait over: the worker looks
    const inLine = await settle(() => (R.W.pacing || 0) >= 1 || log.includes('auto'));   // r13904: under the named bound (it was 2000 ms) — the fetch by itself reached the pace line (or, unpaced, spent)
    STAGE.now = `order ${tag}: the ticks (read and fetch in the line)`;
    // r13904: the scene's clock moves 24 ticks at most (6 s of the pace's clock, as it was); the read and the fetch are then looked for
    // under the ONE named bound of real looks, never a count of 24 a loaded runner can outrun
    for (let i = 0; i < FACT_LOOKS && !(log.includes('read') && log.includes('auto')); i++) { if (i < 24) tick(250); await new Promise((r) => setImmediate(r)); await new Promise((r) => setTimeout(r, i < 24 ? 2 : 5)); }
    STAGE.now = `order ${tag}: the read's end`;
    await readP;
    const out = { refused, inLine, order: log.slice(), calls: R.W.calls.length };
    stop(R);
    return out;
  };
  const od = await bounded('orderScene own', orderScene(ENG, 'own', false));
  ok(!od.timedOut && od.refused && od.inLine && JSON.stringify(od.order) === '["read","auto"]' && od.calls === 1,
    'r8204 (2): the vendor\'s wait over, the fetch by itself goes AT ONCE AFTER IT, in its arrival order with the reads — through the adapter\'s own pace line, BEHIND the read that was waiting there, never ahead of it', od);
  const odR = await bounded('orderScene red', orderScene(ENG, 'red', true));
  ok(!odR.timedOut && JSON.stringify(odR.order) === '["auto","read"]', 'RED (the stand-in\'s fetch metered unpaced — the poll fake\'s shape, no real adapter\'s): the fetch by itself spends AHEAD of the read that waited — the order rests on the adapter\'s own pace line', odR);
  // r8208: THE CARD's PUSH RIDES THE PASS THAT RUNS — a pass held open (its second room's history waits); the account's files are handed
  // while it runs and the fetch by itself pauses (the floor's seam holds: this engine has no real readers): no broadcast of the card's own
  // (the form's gate at caab64e05: the pass's FIRST room handed the files itself, so the card turned before the count began and the red
  // pushed outside it — the first room now hands nothing (`roomEmpty`): the card turns INSIDE the counted window, after the scene's hand)
  // while the pass runs; its end's broadcast carries the card as a WHOLE digest. RED (the push at once while a pass runs, as the form read
  // before): an account-level broadcast of its own inside the pass (test-channels-census-pace's sixth, in a pass bounded at five)
  const rideScene = async (E0, tag) => {
    let release = null;
    const gate = new Promise((r) => { release = r; });
    const rfiles = [{ name: 'r0.pdf', stated: 1 * MB, real: 16 }, { name: 'r1.pdf', stated: 1 * MB, real: 16 }];
    const R = await rig(`form-ride-${tag}`, rfiles, { E0, pass: false, onWorld: (W) => { W.room2 = gate; W.roomEmpty = true; } });
    STAGE.now = `ride ${tag}: the pass held`;
    const p = R.eng.pass('pics', { force: true });
    const reached = await settle(() => !!R.W.room2Reached);   // the pass runs, held at its second room (r13904: under the named bound; it was 3000 ms)
    const n0 = R.bc.length;
    const before = (R.eng.autoView('pics').paused || {}).why || null;   // the card BEFORE the hand: nothing paused yet (the turn is counted inside)
    const recs = R.W.recs.map((m) => REC.makeRecord({ adapterId: 'pics', convId: 'room', vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: m.attachments, threadKey: 'room', raw: {} }));
    R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' });   // the files handed while the pass runs
    const paused = await settle(() => (R.eng.autoView('pics').paused || {}).why === 'unread');   // r13904: under the named bound (it was 2000 ms)
    await new Promise((r) => setTimeout(r, 40));   // a push of its own would show here
    const during = R.bc.slice(n0).filter((m) => m && m.type === 'channels-updated');
    const ownPush = during.filter((m) => !(m.changedKeys || []).length).length;
    release();
    STAGE.now = `ride ${tag}: the pass's end`;
    await p;
    const after = R.bc.slice(n0).filter((m) => m && m.type === 'channels-updated');
    const out = { reached, before, paused, during: during.length, ownPush, after: after.length, wholeAfter: after.filter((m) => m.partial === false).length, cardSaid: (R.eng.autoView('pics').paused || {}).why || null };
    stop(R);
    return out;
  };
  const rd8 = await bounded('rideScene own', rideScene(ENG, 'own'));
  ok(!rd8.timedOut && rd8.reached && rd8.before === null && rd8.paused && rd8.ownPush === 0 && rd8.wholeAfter >= 1 && rd8.cardSaid === 'unread',
    'r8208: THE CARD\'s PUSH RIDES THE PASS THAT RUNS — the card turned «paused» while a pass of the account ran: no broadcast of its own inside the pass; the pass\'s own end said it, as a whole digest (the card account-level) — the pace law of a running pass kept, the cache law kept (said by a push)', rd8);
  const rd8R = await bounded('rideScene red', rideScene(copyOf([['  const autoSay = (id) => { const e = live.get(id); if (e && e.passing) { e.cardOwed = true; return; } notify([]); };', '  const autoSay = (id) => { notify([]); };']], 'the card pushed at once while a pass runs'), 'red'));
  ok(!rd8R.timedOut && rd8R.before === null && rd8R.ownPush >= 1, `RED (the card pushed at once while a pass runs, as the form read before): ${rd8R.ownPush} account-level broadcast(s) of its own inside the running pass — test-channels-census-pace's sixth`, rd8R);
  // (3) A PERSON's OPEN WITH THE DISK NOT READ (r7808 (2)): that open keeps the release's 100 MB bound — a 10 MB file opens; a 300 MB one
  // is refused BY ITS CAUSE (another try may pass), nothing of it kept; the fetches by themselves stay paused; once the disk reads again
  // the next open has no bound but the floor
  const unreadScene = async (E0, tag) => {
    const box = { disk: null };
    const R = await rig(`form-unread-${tag}`, [{ name: 'small.pdf', stated: 10 * MB, said: 10 * MB, real: 64 }, { name: 'big.mp4', stated: 300 * MB, said: 300 * MB, real: 64 }], { E0, streamed: true, real: true, disk: () => box.disk });
    await settle(() => { const v = R.eng.autoView('pics'); return !!(v.paused && v.paused.why === 'unread'); });
    const small = await R.eng.attachment('pics', 'room', 'f0', { msg: 'm0' });
    const big1 = await R.eng.attachment('pics', 'room', 'f1', { msg: 'm1' });
    const g1 = await R.eng.store.files.get(specOf(1));
    const paused = R.eng.autoView('pics').paused;
    box.disk = { free: 600 * GBf, total: 1000 * GBf };
    const big2 = await R.eng.attachment('pics', 'room', 'f1', { msg: 'm1' });
    const out = { small: !!(small && small.ok), big1: { ok: !!(big1 && big1.ok), code: big1 && big1.code, error: big1 && big1.error }, keptBig1: !!(g1 && g1.file), paused: paused && paused.why, big2: !!(big2 && big2.ok), calls: R.W.calls.slice() };
    stop(R);
    return out;
  };
  const ur = await unreadScene(ENG, 'own');
  ok(ur.small && ur.paused === 'unread', 'r7808 (2): the disk NOT read — a person\'s 10 MB open lands on the release\'s bound; the fetches by themselves stay paused (unread)', ur);
  ok(!ur.big1.ok && ur.big1.code === 'disk-unread' && /could not be read just now/.test(ur.big1.error) && /another try may pass/.test(ur.big1.error) && !ur.keptBig1,
    'r7808 (2a): a 300 MB open over that bound is refused BY ITS CAUSE («the disk\'s free space could not be read just now … another try may pass»), never «too large», and nothing of it is kept', ur.big1);
  ok(ur.big2, 'r7808 (2b): «not read» is not remembered — the next open, the disk read again, has no bound but the open floor: the 300 MB file lands', ur);
  const urR = await unreadScene(copyOf([["if (h0 && h0.why === 'unread') { openUnread = true; bound = ATTACHMENT_MAX_BYTES; }", "if (h0 && h0.why === 'unread') { openUnread = true; }"]], 'an unread disk unbounded'), 'red');
  ok(urR.big1.ok, 'RED (an open with the disk NOT read left unbounded): the 300 MB file streams with nothing to stop it — the leg above is red on it', urR.big1);
  // (2b) THE READER itself (lane lg-providers' src/disk-free.js): a «not read» is never remembered — the next ask reads again
  const DFp = path.join(REPO, 'src/disk-free.js'), DFSRC = fs.readFileSync(DFp, 'utf8');
  const askTwice = async (DF, tag) => {
    let calls = 0;
    const statfs = async () => { calls++; if (calls === 1) throw Object.assign(new Error('a dead read'), { code: 'EIO' }); return { bavail: 10, bsize: 1024, blocks: 100 }; };
    const dir = path.join(ROOT, `df-unread-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const a = await DF.diskFree(dir, { statfs }), b = await DF.diskFree(dir, { statfs });
    return { a, b, calls };
  };
  const dfr = await askTwice(require(DFp), 'own');
  ok(dfr.a === null && dfr.b && dfr.b.free === 10240 && dfr.calls === 2, 'r7808 (2b): the disk reader remembers a READING, never a «not read» — the second ask reads again and answers', dfr);
  const DFR = MUT.load('src/disk-free.js', anchored(DFSRC, 'm.at = v ? Date.now() : 0;', 'm.at = Date.now();', 'a «not read» remembered'), 'df-remembered');
  const drR = await askTwice(DFR, 'red');
  ok(drR.b === null && drR.calls === 1, 'RED (a «not read» remembered 60 s): the second ask answers «not read» without asking the disk', drR);
  // (r7822 (3)) NO SUITE's ENGINE FETCHES BY ITSELF ON THE BOX's REAL DISK: the real readers are the channels' wiring's alone (`autoReal`);
  // an engine without it — every suite's — reads the machine's real disk under its data folder and still asks NOTHING by itself
  const realDiskScene = async (E0, tag) => {
    const R = await rig(`form-realdisk-${tag}`, [{ name: 'a.pdf', stated: 1 * MB, real: 16 }, { name: 'b.pdf', stated: 2 * MB, real: 16 }], { E0, realDisk: true });
    await settle(() => { const v = R.eng.autoView('pics'); return R.W.calls.length >= 1 || !!(v.paused && v.queued >= 1); });
    await new Promise((r) => setTimeout(r, 40));   // a LOOK: nothing fetched by itself
    const out = { calls: R.W.calls.length, paused: R.eng.autoView('pics').paused };
    stop(R);
    return out;
  };
  const rd = await realDiskScene(ENG, 'own');
  ok(rd.calls === 0 && rd.paused && rd.paused.why === 'unread', 'r7822 (3): a SUITE\'s engine (no `autoReal`: only the channels\' wiring hands it over), on the box\'s REAL disk — nothing is fetched by itself; the floor\'s seam holds without reading the disk', rd);
  const rdR = await realDiskScene(copyOf([['    autoReal = false,\n', '    autoReal = true,\n']], 'the real readers by default'), 'red');
  ok(rdR.calls >= 1 || !!(rdR.paused && rdR.paused.why === 'low' && Number.isFinite(rdR.paused.free)), 'RED (the real readers ON by default): the same suite engine READS the box\'s real disk — it fetches by itself, or pauses on the real floor with the real numbers — the leg above is red on it', rdR);
  // (r7830) THE PASS READS COLD: the keep pass's product reader IS the pager's `coldPageOf` (lane lg-rewind's cold settled read, record
  // 2996) — a whole pass through it leaving the poll's hot places is test-history-pager ⑯'s; its changed-log code, ⑰'s
  const coldReader = (src) => /const keepPageOf = typeof autoSeams\.pageOf === 'function' \? autoSeams\.pageOf : HP\.coldPageOf\(store\);/.test(src);
  ok(coldReader(ENGSRC), 'r7830: the keep pass reads through the pager\'s coldPageOf (the store\'s settled read, cold) unless a suite hands its own reader');
  ok(!coldReader(ENGSRC.replace('HP.coldPageOf(store);', 'HP.storePageOf(store);')), 'RED: a keep pass handed the warm reader is not the cold road (the census sees it)');
  // (r7755) THE KEEP PASS ON THE REAL PAGER: the product's reader (the store's settled read, `cold`), no stand-in — files stored while the
  // size was Off were never handed live; a RAISE owes the whole history, and the pass finds them conversation by conversation
  const keepRealScene = async (E0, tag) => {
    const box = { mb: 0 };
    const R = await rig(`form-keep-${tag}`, [{ name: 'k0.pdf', stated: 1 * MB, real: 16 }, { name: 'k1.pdf', stated: 1 * MB, real: 16 }, { name: 'k2.pdf', stated: 1 * MB, real: 16 }], { E0, mb: () => box.mb, real: true, disk: { free: 600 * GBf, total: 1000 * GBf } });
    await new Promise((r) => setTimeout(r, 40));   // a LOOK: nothing fetched while Off
    const off = R.W.calls.length;
    box.mb = 200;
    await R.eng.pass('pics', { force: true });   // the live sync reads the size again: a RAISE (Off → 200 MB) owes the whole history
    await settle(() => R.W.calls.length >= 3, tag === 'red' ? 1500 : FACT_MS);   // r13904: under the named bound; the red (no pager) waits its 1500 ms out, a LOOK
    const k = R.keepOf();
    const out = { off, calls: R.W.calls.slice().sort(), keep: k && { v: k.v, pass: k.pass, owed: k.owed, by: k.by } };
    stop(R);
    return out;
  };
  const kr = await keepRealScene(ENG, 'own');
  ok(kr.off === 0 && JSON.stringify(kr.calls) === '["f0","f1","f2"]' && kr.keep && kr.keep.v === 3, 'THE KEEP PASS ON THE REAL PAGER (r7755): stored while Off, nothing fetched; the raise owes the whole history and the pass — the account-wide pager over the store\'s own reader — fetches all three', kr);
  const krR = await keepRealScene(copyOf([['  const keepPager = autoReal || typeof autoSeams.pageOf === \'function\' ? HP.createHistoryPager(', '  const keepPager = false ? HP.createHistoryPager(']], 'no pager'), 'red');
  ok(krR.calls.length === 0, 'RED (no pager: the keep pass never runs): the files stored while Off are never fetched — the leg above is red on it', krR);
  // ── 主开发 r8656: THE PLACE AT A YIELD (2) and THE PACE's START CLEARED (3) ──
  // (2) a pass over SIX one-message conversations, its place written each page of FOUR records; the queue's bound at three, so the pass
  // YIELDS after two conversations handed (half the queue: fewer records than a page). With the cure THE RECORD's PLACE IS WRITTEN AT THE
  // YIELD — it names the conversation the pass stood at — so a restart during that drain resumes after it (the crash law then reads those
  // conversations once more in TAIL, and never a third time). RED: the yield writes nothing — the record still holds the pass's start,
  // and every restart during the drain reads the same conversations again in MAIN
  const YQB = ['  const autoQMax = AA.QUEUE_MAX;', '  const autoQMax = 3;'];
  const SIXY = Array.from({ length: 6 }, (_, i) => ({ name: `y${i}.pdf`, stated: 1 * MB, real: 16 }));
  const plantY = async (eng) => { for (let i = 0; i < 6; i++) await eng.store.appendRecords('pics', `y${i}`, [{ vendorId: `ym${i}`, at: Date.UTC(2026, 10, 30, 12, 0, i), author: { id: 'u1', name: 'Ada' }, text: `y${i}`, attachments: [{ id: `f${i}`, name: `y${i}.pdf`, mime: 'application/pdf', bytes: 1 * MB }] }]); await eng.store.index.update(() => { for (let i = 0; i < 6; i++) { const en = eng.store.index.entry('pics', `y${i}`); en.lastAt = Date.UTC(2026, 10, 30, 12, 0, i); } }); };
  // 主开发 r18058 (lane bl-tests-a): A CONVERSATION IS READ ONCE MORE THAN THE LAWS BELOW COUNT ONLY BEHIND A TOUCH. While a pass runs, a row of its account that is touched (or the whole
  // map) lowers the pass's ceiling to it, and TAIL reads it and every newer row again (the touch hook, r7774): what a start does beside the pass touches rows too, and where the machine is slow one of those
  // comes behind the first pages. The hosted run of 2.369.461's candidate read y5 a third time, at the very end, with every other fact as the leg wants. So the touches are
  // heard, each with the number of pages read before it, and only a read that no law and no touch asked for is named. `seq` = the pages in their order, `laws` = the reads the laws give
  const unaskedOf = (seq, touched, laws) => {
    const at = {}, out = [], reaches = (k, c) => k === null || (/^pics\/y\d$/.test(k) && Number(k.slice(6)) <= Number(c.slice(1)));   // y0 is the oldest
    seq.forEach((c, i) => {
      const was = at[c] || (at[c] = []), from = was.at(-1);
      if (was.length >= laws(c) && !touched.some(([k, n]) => reaches(k, c) && n > from && n <= i)) out.push(`${c} (page ${i + 1})`);
      was.push(i);
    });
    return out;
  };
  const yieldScene = async (E0, tag, seen = null) => {
    const name = `form-yield-${tag}`;
    STAGE.now = `yield ${tag}: the first life`;
    const R1 = await rig(name, SIXY, { E0, pass: false, pager: { limit0: 4 } });
    await plantY(R1.eng);
    R1.eng.attachmentsAuto('pics', 'y5', R1.eng.store.readTail('pics', 'y5', { limit: 5 }), { by: 'live' });   // the first hand: the whole history owed once — its pass taken
    await settle(() => Object.keys(R1.W.pagesBy || {}).length >= 2 && R1.eng.autoView('pics').queued >= 2);   // r13904: under the named bound (it was 3000 ms)
    const placed = await settle(() => { const k = R1.keepOf(); return !!(k && k.pass && k.pass.place && k.pass.place.main); }, tag === 'red' ? 1500 : FACT_MS);   // the record's own file (r13904: the red writes none and waits its 1500 ms out, a LOOK)
    const k1 = R1.keepOf(), main1 = k1 && k1.pass && k1.pass.place ? k1.pass.place.main : null;
    const first = { ...(R1.W.pagesBy || {}) };
    stop(R1);
    STAGE.now = `yield ${tag}: the second life`;
    const R2 = await rig(name, SIXY, { E0, reuse: true, pass: false, start: true, seams: OPEN, pager: { limit0: 4, seen } });
    const touched = []; R2.eng.store.index.onTouch((k) => touched.push([k === null || k === undefined ? null : String(k), (R2.W.pageSeq || []).length]));
    const ended = await settle(() => { const k = R2.eng.autoView('pics').keep; return !!(k && k.pass === null); }, tag === 'red' ? 4000 : FACT_MS);   // r13904: under the named bound; the red keeps its 4000 ms
    const second = { ...(R2.W.pagesBy || {}) }, seq2 = [...(R2.W.pageSeq || [])];
    stop(R2);
    const most = Math.max(0, ...Object.keys(first).map((c) => (first[c] || 0) + (second[c] || 0)));
    const unasked = unaskedOf(seq2, touched, (c) => (first[c] ? 2 : 1));
    return { placed, main1, first, second, seq2, ended, most, unasked, touched };
  };
  const yd = await bounded('yieldScene own', yieldScene(copyOf([YQB], 'the queue bound at three'), 'own'));
  // the heavy read of b901c66d1 (lane bl-vault's placement): the restart OWES THE LOST QUEUE again (r7437 (2): the reducer's `start` folds
  // the queue's shadow — y5's and y4's files, queued when the first life stopped — into `owed`, its own pass after the running one), so y5
  // and y4 are read three times in all BY THE LAWS: the first life, the crash law's one TAIL read, the owed queue's pass. What the place
  // written at the yield changes is WHO reads them again — never MAIN: the second life's FIRST read is y3 (MAIN goes on below the place)
  const FIRST = 'y5,y4';
  console.log(`    (the second life's pages: ${(yd.seq2 || []).join(' ')}; touches heard: ${(yd.touched || []).map(([k, n]) => `${k === null ? 'the whole map' : k} behind page ${n}`).join(', ') || 'none'})`);
  ok(!yd.timedOut && yd.placed && !!yd.main1 && /\/y4$/.test(String(yd.main1.key || '')) && yd.ended && (yd.seq2 || [])[0] === 'y3'
      && Object.keys(yd.first || {}).join() === FIRST && ['y3', 'y2', 'y1', 'y0'].every((c) => (yd.second || {})[c] >= 1) && (yd.unasked || ['?']).length === 0,
    'r8656 (2): the pass YIELDED at half the queue with fewer records handed than a page — THE RECORD\'s PLACE WAS WRITTEN AT THE YIELD (it names the conversation it stood at); after a restart during the drain MAIN goes on BELOW it (the second life\'s first read y3, each later one once), and what the first life read is read again only by the crash law\'s one TAIL read and the lost queue\'s owed pass (r7437 (2)), any page past these behind a touch alone; the pass ends', yd);
  // FORMED AT WILL (r18058): y1's row touched while MAIN stands at y0 (TAIL reads y1 and every newer row again), and y5's while the owed pass stands at y4 (TAIL reads it a third time, as
  // on the hosted runner). The counts alone («each later one once», «at most twice») are red on it
  const ydT = await bounded('yieldScene touched', yieldScene(copyOf([YQB], 'the queue bound at three'), 'touched', (eng, c, n) => { const k = c === 'y0' && n === 1 ? 'pics/y1' : c === 'y4' && n === 2 ? 'pics/y5' : null; if (k) eng.store.index.touch(k); }));
  ok(!ydT.timedOut && ydT.ended && (ydT.seq2 || [])[0] === 'y3' && ydT.second.y3 >= 2 && ydT.second.y5 >= 3 && (ydT.unasked || ['?']).length === 0 && ['y1 ', 'y2 ', 'y3 ', 'y5 '].every((y) => unaskedOf(ydT.seq2, [], (c) => (FIRST.includes(c) ? 2 : 1)).some((x) => x.startsWith(y))),
    'r18058: a row touched behind the first pages is read once more, and every newer row with it, by the touch hook\'s law: no fault of the place; the same pages with no touch heard name y1, y2, y3 and y5', ydT);
  const ydR = await bounded('yieldScene red', yieldScene(copyOf([YQB, ['{ keepWriteLive(rec); break; }   // r8656 (2): its live place written before it yields', 'break;']], 'the yield writes nothing'), 'red'));
  ok(!ydR.timedOut && !ydR.main1 && (ydR.seq2 || [])[0] === 'y5', 'RED (the yield writes nothing, as the form was taken): the record still holds the pass\'s start — a restart during the drain reads the same conversations again in MAIN (its first read y5) — the leg above is red on it', ydR);
  // (3) A FILE MET THE PACE IN USE (its turn counted from then), then left the queue with nothing charged by itself — a person opened it,
  // and at its turn the worker found it kept. THE QUEUE EMPTY, THE COUNT ENDS. Much later, the pace still in use, a NEW file arrives: it
  // waits its own eight refills, never goes at once on the old count. RED: the clear cut — the stale count lets the new file go at once
  const staleScene = async (E0, tag) => {
    const pc = { t: 0 }, clock = { skew: 0 };
    const R = await rig(`form-pace-stale-${tag}`, [{ name: 's0.pdf', stated: 1 * MB, real: 16 }], { E0, real: true, clock, disk: { free: 600 * GBf, total: 1000 * GBf }, pace: { unitsPerSec: 8, settingKey: null, cost: { fetch: 1, discover: 1 } }, paceClock: () => pc.t, onWorld: (W) => { W.clockOf = () => pc.t; } });
    const busy = async () => { pc.t += 300; clock.skew += 300; await R.W.deps.pace(2.4); R.W.deps.meter(2.4); await new Promise((r) => setTimeout(r, 6)); };
    await R.W.deps.pace(3); R.W.deps.meter(3);   // the bucket below full (never idle while the reader spends each refill)
    STAGE.now = `stale ${tag}: the first file meets the busy pace`;
    for (let i = 0; i < 3; i++) await busy();
    STAGE.now = `stale ${tag}: a person opens it`;
    const opened = await R.eng.attachment('pics', 'room', 'f0', { msg: 'm0' });   // a person's open: the pace as a read, at once (units in the bucket)
    STAGE.now = `stale ${tag}: its turn, found kept`;
    while (pc.t < 9600) await busy();   // past its eight refills: the worker picks it, finds it kept — nothing charged by itself
    // the queue empty AND its file's END FOLDED (r7437 (2): a file is in the shadow from its pick until its end is folded; the worker
    // writes the shadow and clears the turn's count in that same turn) — the queue reads empty at the PICK, while the file is in flight,
    // and a new file then would meet the old count (the heavy read of d346de805 did: «newFetched» 1)
    const emptied = await settle(() => R.eng.autoView('pics').queued === 0 && !((R.keepOf() || {}).queued), tag === 'red' ? 2000 : FACT_MS);   // r13904: under the named bound; the red keeps its 2000 ms
    STAGE.now = `stale ${tag}: a new file`;
    const calls0 = R.W.calls.length;
    R.W.recs.push({ vendorId: 'm1', at: Date.UTC(2026, 10, 30, 12, 0, 1), author: { id: 'u1', name: 'Ada', isSelf: false, isBot: false }, text: 's1.pdf', attachments: [{ id: 'f1', name: 's1.pdf', mime: 'application/pdf', bytes: 1 * MB }] });
    R.W.script.f1 = { name: 's1.pdf', stated: 1 * MB, real: 16 };
    const rec1 = REC.makeRecord({ adapterId: 'pics', convId: 'room', vendorId: 'm1', at: Date.UTC(2026, 10, 30, 12, 0, 1), author: { id: 'u1', name: 'Ada' }, text: 's1.pdf', attachments: [{ id: 'f1', name: 's1.pdf', mime: 'application/pdf', bytes: 1 * MB }], threadKey: 'room', raw: {} });
    await R.eng.store.appendRecords('pics', 'room', [rec1]);
    R.eng.attachmentsAuto('pics', 'room', [rec1], { by: 'live' });
    for (let i = 0; i < 2; i++) await busy();   // two steps of the busy pace: far less than eight refills
    if (tag === 'red') await settle(() => R.W.calls.slice(calls0).includes('f1'));   // r13904: the red's own fact (the new file goes at once), waited on
    else await new Promise((r) => setTimeout(r, 120));   // a LOOK: the new file must NOT go
    const out = { opened: !!(opened && opened.ok), emptied, newFetched: R.W.calls.slice(calls0).filter((x) => x === 'f1').length };
    stop(R);
    return out;
  };
  const sc = await bounded('staleScene own', staleScene(ENG, 'own'));
  ok(!sc.timedOut && sc.opened && sc.emptied && sc.newFetched === 0, 'r8656 (3): the queue emptied with nothing charged by itself (a person opened the file), so the turn\'s count ended: a NEW file meeting the busy pace waits its own eight refills — not fetched two steps after it', sc);
  const scR = await bounded('staleScene red', staleScene(copyOf([['for (const [id, e0] of live) if (e0 && e0.autoPaceFrom != null && !autoQOf(id).length && !autoAsideOf(id).length && !autoInflight.has(id)) e0.autoPaceFrom = null;', '']], 'the pace\'s start never cleared'), 'red'));
  ok(!scR.timedOut && scR.newFetched === 1, 'RED (the count never cleared, as the form was taken): the new file goes at once on the old count — the leg above is red on it', scR);
  } else console.log('  · ⑥ THE FORM (the real readers, the pace, the floor, the card\'s ride, the keep pass on the real pager): in its heavy twin, scripts/test-attachments-auto-form.mjs');
  console.log('⑥ THE FORM\'s FOLLOW (主开发 r8539): an unreadable log passed by and said on the card; a cached file never waits on the disk\'s read');
  // (1) ONE UNREADABLE LOG never stops the account's keep pass: the pager passes its conversation by after three failed reads in a row
  // (test-history-pager ⑱: the pass goes on), and THE CARD SAYS how many conversations could not be read (autoView's `unread`, the
  // card's line). Each hand of records to the door kicks the pass once more. RED: the engine without the count — the card says nothing
  const unreadLogScene = async (E0, tag, { red = false } = {}) => {
    const R = await rig(`follow-unread-${tag}`, [{ name: 'u0.pdf', stated: 1 * MB, real: 16 }], { E0, pager: { failConv: 'room' } });
    const recs = R.W.recs.map((m) => REC.makeRecord({ adapterId: 'pics', convId: 'room', vendorId: m.vendorId, at: m.at, author: m.author, text: m.text, attachments: m.attachments, threadKey: 'room', raw: {} }));
    for (let i = 0; i < 8 && (R.W.fails || 0) < 3; i++) { const f0 = R.W.fails || 0; R.eng.attachmentsAuto('pics', 'room', recs, { by: 'keep' }); await settle(() => (R.W.fails || 0) > f0, FACT_MS); }   // a kick a try: three reads of the log
    // r13598: the card's count waited on under the ONE named bound (each kick's read above too); the red copy (the count cut) keeps its
    // window as a LOOK, not a wait
    if (red) await sleep(300);
    else await settle(() => R.eng.autoView('pics').unread > 0, FACT_MS);
    const out = { unread: R.eng.autoView('pics').unread, fails: R.W.fails || 0 };
    stop(R);
    return out;
  };
  const ul = await unreadLogScene(ENG, 'own');
  ok(ul.unread === 1 && ul.fails === 3, 'r8539 (1): ONE conversation whose log cannot be read — read three times, then PASSED BY; the pass does not stand there for ever, and the card\'s count says it: ONE conversation not read', ul);
  const ulR = await unreadLogScene(copyOf([['        if (r.unread && r.convId) {', '        if (false) {']], 'the count cut'), 'red', { red: true });
  ok(ulR.unread === 0 && ulR.fails >= 3, 'RED (the pass-by not counted): the card says nothing of the conversation passed by — the leg above is red on it', ulR);
  // (2) A PERSON's OPEN of a file ALREADY CACHED never waits on the disk's read: the open floor is read only where a fetch will follow
  // (after the serve-or-refuse verdict). The disk's read here NEVER answers. RED: the floor read before the cache, as the form was taken
  const cachedScene = async (E0, tag, { red = false } = {}) => {
    let asked = 0;
    const R = await rig(`follow-cached-${tag}`, [{ name: 'c.pdf', stated: 1 * MB, real: 16 }], { E0, seams: { openHold: () => { asked++; return new Promise(() => {}); } } });
    const put = await R.eng.store.attachmentPut('pics', 'room', 'f0', { msg: 'm0', data: Buffer.from('cached bytes'), name: 'c.pdf', mime: 'application/pdf' }, { budgetBytes: 1e9 });
    const r = await Promise.race([R.eng.attachment('pics', 'room', 'f0', { msg: 'm0' }), new Promise((res) => setTimeout(() => res({ timedOut: true }), red ? 600 : FACT_MS))]);   // served from the cache: no disk wait at all (r13598: under the named bound; the red copy's hang keeps its 600 ms window as a LOOK)
    const out = { put: !!put, ok: !!(r && r.ok), cached: !!(r && r.cached), timedOut: !!(r && r.timedOut), asked };
    stop(R);
    return out;
  };
  const co = await cachedScene(ENG, 'own');
  ok(co.put && !co.timedOut && co.ok && co.cached && co.asked === 0, 'r8539 (2): a person\'s open of a file ALREADY CACHED is served at once while the disk\'s read hangs — the open floor is not asked (read only where a fetch will follow)', co);
  const coR = await cachedScene(copyOf([['    const hit = store.attachmentGet(adapterId, convId, attId, scope) || (scope && !agent ? legacy() : null);', '    if (by === \'owner\' && seamOpenHold) await seamOpenHold();   // RED: the floor first\n    const hit = store.attachmentGet(adapterId, convId, attId, scope) || (scope && !agent ? legacy() : null);']], 'the floor read before the cache'), 'red', { red: true });
  ok(coR.timedOut && coR.asked === 1, 'RED (the open floor read before the cache, as the form was taken): the cached file waits on the hanging read — the leg above is red on it', coR);
}

console.log('⑦ THE ACCOUNT CARD\'s LINE (r6592 F1 / A8): said only while the fetch by itself is HELD, in en / zh / ja');
{
  const fs = require('node:fs');
  const CC = require(path.join(REPO, 'src/channel-caps.js'));
  const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, JA = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const mkT = (d) => (k, p) => { let s = (d && d[k]) || k; if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? String(p[x]) : m)); return s; };
  const GB = 1073741824, vendor = 'Lark';
  const say = (v, t = mkT(null), M = CC) => M.autoFetchText(v, { t, vendor });
  const LOW = { mb: 200, paused: { why: 'low', free: 4.1 * GB, floor: 5 * GB }, waiting: null, queued: 3 };
  const VIEWS = [LOW, { mb: 200, paused: { why: 'low' } }, { mb: 200, paused: { why: 'unread' } },
    { mb: 200, paused: null, waiting: { code: 'rate-limited', sec: 12 } }, { mb: 200, waiting: { code: 'backoff', sec: 30 } }, { mb: -1, waiting: { code: 'background-share', sec: 9 } }];
  const en = VIEWS.map((v) => say(v));
  ok(en[0] === 'Automatic attachment download: paused — the disk is low (4.1 GB free; it pauses below 5 GB)', 'paused under the floor: F1\'s TWO numbers, in r6592\'s own form («4.1 GB free; it pauses below 5 GB»)', en[0]);
  ok(en[1] === 'Automatic attachment download: paused — the disk is low', 'paused by the open floor\'s refusal (no read in hand): «the disk is low», no number made up', en[1]);
  ok(en[2] === 'Automatic attachment download: paused — the disk\'s free space could not be read', 'paused with the disk UNREAD (A2): said as unread, never as low', en[2]);
  ok(en[3] === 'Automatic attachment download: waiting — Lark asked to slow down (12 s)', 'waiting on the vendor\'s «slow down» (A8): its name and its stated seconds', en[3]);
  ok(en[4] === 'Automatic attachment download: waiting — Lark refused the last fetch; it tries again (30 s)' && en[5] === 'Automatic attachment download: waiting — the background share of Lark\'s minute is spent (9 s)',
    'waiting on the back-off after a refusal, and on the background share of the minute (A8: never ahead of a person\'s open) — each its own words, under «no limit» too', en.slice(4));
  ok([null, undefined, {}, { mb: 200, paused: null, waiting: null, queued: 0 }, { mb: 0, paused: { why: 'low', free: GB, floor: 5 * GB } }, { mb: 200, waiting: { code: 'rate-limited', sec: 0 } }].every((v) => say(v) === ''),
    'said ONLY while held: running, OFF (the size 0), no view, a wait already over — no line');
  { const v = { mb: 200, paused: null, waiting: { code: 'saved-messages-unread', sec: 5 } }, three = [say(v), say(v, mkT(ZH)), say(v, mkT(JA))];   // B-54e3 (r16411)
    ok(three[0] === 'Automatic attachment download: some files wait — the saved messages could not be read just now; it tries again by itself' && new Set(three).size === 3 && three.every((x) => x && !/5|Lark/.test(x)), 'waiting on this computer\'s own disk (the message\'s log could not be read): said as that in three languages, never as the vendor\'s', three); }
  ok(say({ mb: 200, paused: null, waiting: { code: 'pace', sec: 1 } }) === '' && say({ mb: 200, waiting: { code: 'pace', sec: 1 } }, mkT(ZH)) === '' && say({ mb: 200, waiting: { code: 'pace', sec: 1 } }, mkT(JA)) === '',
    'the form (r8000): waiting on the pace\'s idle time — NO line (a wait of milliseconds; the card says the account\'s own reads), in en / zh / ja');
  for (const [d, name] of [[ZH, 'zh'], [JA, 'ja']]) {
    const out = VIEWS.map((v) => say(v, mkT(d)));
    ok(out.every((x, i) => x && x !== en[i] && !/Automatic attachment download|asked to slow down|could not be read/.test(x)) && out[0].includes('4.1 GB') && out[0].includes('5 GB') && out[3].includes('Lark') && out[3].includes('12'),
      `${name}: each of the six sentences is said in ${name}, its numbers and the vendor's name kept`, out);
  }
  const PANEL = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf8');
  const drawn = (txt) => /\n    out\.push\(hl\);\n    if \(chainWords\) out\.push\(chainLine\(\)\);[^\n]*\n[^\n]*\n    const autoWords = chanCaps\.autoFetchText\(a\.auto, \{ t, vendor: [^\n]*\n    if \(autoWords\) \{ const n = noteLine\('chan-sec-note', autoWords\); n\.dataset\.chanAuto = a\.id; out\.push\(n\); \}\n/.test(txt);
  ok(drawn(PANEL), 'the card draws it right under a connected account\'s health line, from the account summary\'s `auto` (the engine\'s autoView)');
  ok(!drawn(anchored(PANEL, "    if (autoWords) { const n = noteLine('chan-sec-note', autoWords); n.dataset.chanAuto = a.id; out.push(n); }\n", '', 'the release: the card says nothing')),
    'RED (the release\'s road): a card that draws no such line — paused or waiting, the person is told nothing — is red');
  const R = MUT.load('src/channel-caps.js', anchored(fs.readFileSync(path.join(REPO, 'src/channel-caps.js'), 'utf8'), "    return free !== null && floor > 0 ? t(", "    return false ? t(", 'the two numbers dropped'), 'caps');
  ok(say(LOW, mkT(null), R) !== en[0], 'RED: a line that drops F1\'s two numbers is red by its words', say(LOW, mkT(null), R));
}

console.log('⑧ THE CARD\'s KEPT LINE and A TILE\'s «LARGER THAN THE SIZE» (r6592\'s pictures), in en / zh / ja');
{
  const fs = require('node:fs');
  const CC = require(path.join(REPO, 'src/channel-caps.js'));
  const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, JA = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const mkT = (d) => (k, p) => { let s = (d && d[k]) || k; if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? String(p[x]) : m)); return s; };
  const GB = 1073741824, MB = 1048576;
  const kept = (files, bytes, t = mkT(null)) => CC.autoKeptText({ kept: { files, bytes } }, { t });
  ok(kept(1234, 3.2 * GB) === 'Attachments kept: 1,234 files · 3.2\u00a0GB' && kept(1, 5 * MB) === 'Attachments kept: 1 file · 5\u00a0MB' && kept(3, 2048) === 'Attachments kept: 3 files · 2\u00a0KB',
    'the card\'s kept line: the count and the size, in r6592\'s own form («Attachments kept: 1,234 files · 3.2 GB»); r8529: a size and its unit joined by a NO-BREAK space (the narrow card never breaks «1» from «KB»)', [kept(1234, 3.2 * GB), kept(1, 5 * MB), kept(3, 2048)]);
  ok([kept(0, 0), CC.autoKeptText({ kept: null }), CC.autoKeptText(null), CC.autoKeptText({})].every((x) => x === ''), 'no kept line before the first count or with nothing kept');
  const over = (ks, t = mkT(null)) => CC.overSizeText(ks, { t });
  const O200 = { over: { by: 'length', bytes: 300 * MB, size: 200 * MB, at: 1 } };
  ok(over(O200) === 'Larger than 200 MB — fetched when you open it' && over({ over: { by: 'cut', bytes: 2049 * MB, size: 2048 * MB, at: 1 } }) === 'Larger than 2 GB — fetched when you open it' && over({ over: { by: 'cut', bytes: 9, at: 1 } }) === 'Larger than the size fetched by itself — fetched when you open it',
    'a tile found larger than the size: the size it was found under (keptState.over.size), never today\'s setting', [over(O200)]);
  const STOP150 = { over: { by: 'failures', n: 2, tries: 1, stopped: true, bytes: 150 * MB, size: 200 * MB, max: 100 * MB, at: 1 } };
  ok(over(STOP150) === 'Larger than 100 MB — more than this connection can fetch' && over({ over: { ...STOP150.over, max: undefined } }) === 'Not fetched by itself (it was tried 3 times) — fetched when you open it' && over({ over: { by: 'failures', n: 3, tries: 0, stopped: true, at: 1 } }) === 'Not fetched by itself (it failed 3 times) — fetched when you open it' && over({ over: { by: 'disk', stopped: true, received: 120 * MB, tries: 2, max: 100 * MB, at: 1 } }) === 'Larger than 100 MB — more than this connection can fetch' && over({ over: { ...STOP150.over, stopped: false } }) === '',
    'r7437 (7): THE SIZE CHECK FIRST — a stopped find of tries by itself whose known size (its stated length, or what a cut received) is over a BOUNDED open says «more than this connection can fetch», never «fetched when you open it»; unbounded, its words count the file\'s ONE total and say what they count (r7503: 2 failures + 1 cut = «tried 3 times»; 3 failures = «failed 3 times»)', [over(STOP150)]);
  const CCW = MUT.load('src/channel-caps.js', anchored(fs.readFileSync(path.join(REPO, 'src/channel-caps.js'), 'utf8'), "(num(o.tries) > 0 ? t('Not fetched by itself (it was tried {n} times) — fetched when you open it', { n: num(o.n) + num(o.tries) }) : t('Not fetched by itself (it failed {n} times) — fetched when you open it', { n: num(o.n) || 3 }))", "t('Not fetched by itself (it failed {n} times) — fetched when you open it', { n: (num(o.n) + num(o.tries)) || 3 })", 'every try a failure'), 'caps-words');
  ok(CCW.overSizeText({ over: { ...STOP150.over, max: undefined } }) === 'Not fetched by itself (it failed 3 times) — fetched when you open it', 'RED (this tip): a low disk\'s cut counted as a failure in the words — «failed 3 times» for two failures and a cut');
  const CCR = MUT.load('src/channel-caps.js', anchored(fs.readFileSync(path.join(REPO, 'src/channel-caps.js'), 'utf8'), "  if ((o.by === 'failures' || o.by === 'disk') && !o.stopped) return '';\n", "  if (o.by === 'failures' || o.by === 'disk') return !o.stopped ? '' : o.by === 'failures' ? t('Not fetched by itself (it failed {n} times) — fetched when you open it', { n: num(o.n) || 3 }) : t('Not fetched by itself (the disk was low) — fetched when you open it');\n", 'the words before the size check'), 'caps-order');
  ok(CCR.overSizeText(STOP150) === 'Not fetched by itself (it failed 2 times) — fetched when you open it', 'RED (this tip: the tries\' words before the size check): a 150 MB file the open refuses is promised «fetched when you open it»', CCR.overSizeText(STOP150));
  ok([null, {}, { over: null }, { ...O200, kept: { bytes: 9, at: 2 } }, { ...O200, gone: { status: 404, at: 2 } }].every((k) => over(k) === ''), 'no such word once the file is kept (a person\'s open fetched it), when its platform no longer serves it (unit 1\'s own word), or with no find');
  for (const [d, name] of [[ZH, 'zh'], [JA, 'ja']]) {
    const out = [kept(1234, 3.2 * GB, mkT(d)), kept(1, 5 * MB, mkT(d)), over(O200, mkT(d)), over({ over: { by: 'cut', bytes: 9, at: 1 } }, mkT(d))];
    ok(out.every((x) => x && !/Attachments kept|Larger than|fetched when/.test(x)) && out[0].includes('1,234') && out[0].includes('3.2\u00a0GB') && out[2].includes('200 MB'), `${name}: the kept line and the tile's word in ${name}, their numbers kept`, out);
  }
  const WIN = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf8'), PANEL = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf8');
  const tileSays = (txt) => /\n    if \(ks && ks\.gone\) words\.appendChild\([^\n]*\n    const overW = chanCaps\.overSizeText\(ks, \{ t \}\);[^\n]*\n    if \(overW\) words\.appendChild\(el\('span', 'chanmsg-att-size', overW\)\);\n/.test(txt);
  const cardSays = (txt) => /\n    const keptWords = chanCaps\.autoKeptText\(a\.auto, \{ t \}\);[^\n]*\n    if \(keptWords\) \{ const n = noteLine\('chan-sec-note', keptWords\); n\.dataset\.chanKept = a\.id; out\.push\(n\); \}\n/.test(txt);
  // r7725 (c): a file its platform no longer offers, nothing kept here, is drawn with NOTHING TO PRESS — the branch returns before the arrow
  const goneQuiet = (txt) => /\n    if \(ks && ks\.gone && !ks\.kept\) \{\n      c\.removeAttribute\('href'\); c\.removeAttribute\('download'\);\n[^\n]*\n[^\n]*\n      return c;\n    \}\n    c\.appendChild\(icon\('download', 12, 'chanmsg-att-dl'\)\);\n/.test(txt);
  ok(goneQuiet(WIN), 'r7725 (c): a file its platform NO LONGER OFFERS, nothing kept here: its tile has nothing to press — no link, no arrow (a press would only ask the vendor again); its words say why');
  ok(!goneQuiet(anchored(WIN, "      c.removeAttribute('href'); c.removeAttribute('download');\n", '', 'the gone tile pressable')), 'RED (this tip): a gone tile that keeps its link and arrow is red by its text');
  ok(tileSays(WIN) && cardSays(PANEL), 'the tile says it beside unit 1\'s «no longer served» (the messages answer\'s keptState); the card says the kept line under its held line (the account summary\'s auto.kept)');
  // the form's follow (主开发 r8539 (1)): the card's «history not read» line — the conversations the keep pass passed by — in en / zh / ja
  const unr = (n, t = mkT(null)) => CC.autoUnreadText({ unread: n }, { t });
  ok(unr(1) === 'History not read: 1 conversation — its files are not fetched by themselves' && unr(3) === 'History not read: 3 conversations — their files are not fetched by themselves' && [unr(0), CC.autoUnreadText(null), CC.autoUnreadText({})].every((x) => x === ''),
    'r8539 (1): the card says how many conversations the keep pass could not read («History not read: N conversations …»); none, no line', [unr(1), unr(3)]);
  ok([ZH, JA].every((d) => { const x = unr(2, mkT(d)); return !!x && !/History not read/.test(x) && x.includes('2'); }), 'r8539 (1): the «not read» line in zh and ja, its number kept', [unr(2, mkT(ZH)), unr(2, mkT(JA))]);
  const unreadSays = (txt) => /\n    const unreadWords = chanCaps\.autoUnreadText\(a\.auto, \{ t \}\);[^\n]*\n    if \(unreadWords\) \{ const n = noteLine\('chan-sec-note', unreadWords\); n\.dataset\.chanUnread = a\.id; out\.push\(n\); \}\n/.test(txt);
  ok(unreadSays(PANEL) && !unreadSays(anchored(PANEL, "    if (unreadWords) { const n = noteLine('chan-sec-note', unreadWords); n.dataset.chanUnread = a.id; out.push(n); }\n", '', 'the unread line not drawn')),
    'r8539 (1): the card DRAWS the «not read» line under its kept line (the account summary\'s auto.unread) — RED (the line not drawn) is red by its text');
  ok(!tileSays(anchored(WIN, "    if (overW) words.appendChild(el('span', 'chanmsg-att-size', overW));\n", '', 'the release: the tile says nothing')) && !cardSays(anchored(PANEL, "    if (keptWords) { const n = noteLine('chan-sec-note', keptWords); n.dataset.chanKept = a.id; out.push(n); }\n", '', 'the release: no kept line')),
    'RED (the release\'s road): a tile that says nothing of the size (the person learns it only by opening) and a card with no kept line are red');
}

console.log(failed ? `\nFAILED (${passed} passed, ${failed} failed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
