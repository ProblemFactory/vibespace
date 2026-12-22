#!/usr/bin/env node
// THE ACCOUNT-WIDE STORED-HISTORY PAGER (row B-5ab4 unit 2's form — 主开发 r7755, its design read in r7774; gate row
// `test-history-pager`). src/server/channels-history-pager.js reads ONE account's stored messages for the keep pass, composed
// from a per-conversation page reader (lane lg-rewind's pageBefore contract; here the release's readPageAsync by time,
// `storePageOf` — the legs' stand-in). Every leg but ⑭ runs the REAL store (src/channel-store.js) on its own scratch folder;
// each red control is a copy of the pager with ONE product line changed (its anchor counted once against the product text)
// or the same pager without the caller's hook / restart rule.
//   ① ORDER + EVERY RECORD ONCE: newest first by the kept lastAt (a tie by key), each conversation paged by its own cursor;
//      a step asks ONE page of ONE conversation. REDS: the order by key alone; a cursor without its id; a page unbounded
//   ② THE SPAN {from, to}, both ends inclusive; a conversation whose lastAt is below `to` is never read. RED: `from` exclusive
//   ③ RESUMABLE: the place through JSON, a NEW pager — on in the conversation it stood in, never again at the newest.
//      RED: a place read without its in-conversation cursor (records handed twice)
//   ④ A ROW NOT YET READ THAT RISES PAST THE PLACE: (a) inside the ceiling → the touch hook lowers the ceiling TO it, read in
//      TAIL; (b) above the ceiling → TAIL, the ceiling unmoved; (c) a touch of the whole map; (d) DURING a step in flight.
//      REDS: no hook (a); the whole touch ignored (c); the move judged against the caller's place, not the step's pick (d)
//   ⑤ MEMORY (law iii): 300 conversations — the picks hold one page of them, the place stays small, one scan picks a page;
//      keys not kept yet are WAITED for. RED: a pick that keeps every row it scans
//   ⑥ OFF THE LOOP (law i): the loop turns between a pick's slices. RED: one slice
//   ⑦ CENSUS (laws iv, v): the module requires nothing and builds no Set; ONE Map (the accounts' memory)
//   ⑧ FAILURES: a page that fails (answered, or thrown) leaves the place where it stood; keys never kept → a named failure.
//      RED: a failed page taken as the conversation's end
//   ⑨ THE RELEASE's READER by time: a log whose last line is not its newest record. RED: the newest page in the log's order
//   ⑩ PURE: the place's form (the WHOLE state) through JSON; the ceiling after a touch, case by case; the restart; the merge
//   ⑪ r7774 (1) A TIE AT ONE INSTANT (an import): 30 conversations of one lastAt across pick pages — each read once, none
//      loops. RED: the place by time alone
//   ⑫ r7774 (3) THE CRASH LAW: the row raised in the index, the lowered ceiling never written (the hub died between) — the
//      restart rule reads it; what it reads again is exactly what MAIN had read. RED: the record resumed as it stands
//   ⑬ r7774: THE TOUCH HOOK's WORK IS CONSTANT: 1 000 touches — no scan, no kept-keys read, no page read, no promise.
//      RED: a hook that walks the account's kept keys
//   ⑭ r7774 (a) THE SIZE: 100 000 made-up conversations (50 a instant): the scan's longest turn on the loop and the whole
//      pass's scan work, PRINTED (a measure, judged by the reader of the line); the slices and the order asserted
//   ⑮ r7779: SEVERAL RESTARTS IN ONE PASS — each conversation read at most twice (once by MAIN, once by TAIL), never once a
//      restart. RED: a rule that reads again at every restart (MAIN begun again at the newest)
//   ⑯ r7830: THE PASS READS COLD — through the product's reader (coldPageOf: lane lg-rewind's cold settled read) a whole pass over
//      1 000 conversations leaves the poll's hot places as it found them (the hot conversations' next reads read nothing of their side
//      files on the loop). RED: the same reader without `cold` (the hot places pushed out, read on the loop again)
//   ⑰ r7830: THE CHANGED-LOG CODE — a cold settled read that throws ECHANGED: «not read» for that conversation, the place stands, it
//      is read at a later step; every record still handed once. RED: the throw taken as an empty page (its records lost)
//   ⑱ the form's follow (主开发 r8539 (1)): ONE UNREADABLE LOG — a conversation whose page fails three times in a row is PASSED BY
//      («unread», its cause and count); the pass goes on and hands every other record once. RED: no pass-by (the pass stands for ever)
//   ⑲ 主开发 r8656 (1): THE DEEP PAGE — the keep page by its byte cursor hands the read by time's records at about N parses (by time
//      ≥ 10 × N); a rewritten, torn or grown log is read by time. RED: the cursor trusted without its checks (a stale offset)
//   ⑳ 主开发 r8767: THE ORDER LAW — on ANY order of the file the cursor's pass hands exactly what the read by time hands, each record
//      once (a log not proven in order is paged by time): the round's two scenes (a record filed after a later one; replies with old
//      instants at the log's end) and an inode past 2^53 (kept as text). THE TABLE THAT WALKS (every order of six records × pages of
//      1–3, the thread-tail and skewed-instant shapes at 3 000 records) is the heavy twin's: scripts/test-history-pager-orders.mjs
//      (HISTORY_PAGER_ORDERS=1). RED: today's cursor (no proof of order; the inode as a number)
// Per-pid scratch (scripts/scratch.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const T0 = performance.now();
const sec = (title) => console.log(`${title}  [+${Math.round(performance.now() - T0)} ms]`);
const ROOT = scratch('history-pager');
const CS = require(path.join(REPO, 'src/channel-store.js'));
const PFILE = path.join(REPO, 'src/server/channels-history-pager.js');
const PSRC = fs.readFileSync(PFILE, 'utf8');
const HP = require(PFILE);
const ORDERS = process.env.HISTORY_PAGER_ORDERS === '1';   // ⑳'s table that walks: the heavy twin's (scripts/test-history-pager-orders.mjs)
const quiet = { log() { }, warn() { }, error() { } };
const T = 1.9e12, A = 'acct-hp', HIGH = '\uffff';
const stores = [];
let nStore = 0, nMut = 0;
const mkStore = (opt = {}) => { const st = CS.createChannelStore({ dir: path.join(ROOT, `s${++nStore}`), log: quiet, ...opt }); stores.push(st); return st; };
/** a copy of the pager with product lines changed — each anchor counted ONCE (a moved line is a named red, never a silent copy) */
function mutant(name, edits) {
  let t = PSRC;
  try { for (const [from, to] of edits) t = anchored(t, from, to, name); } catch (e) { ok(false, `ANCHOR of the red control «${name}»: ${e.message}`); return null; }
  const f = path.join(ROOT, `pager-red-${++nMut}.js`);
  fs.writeFileSync(f, t);
  return require(f);
}
/** conversations [{ id, lastAt, recs: [{ vendorId, at }] }] stored by the store's own doors: the log, then the row's lastAt */
async function plant(st, convs) {
  for (const c of convs) if (c.recs && c.recs.length) await st.appendRecords(A, c.id, c.recs.map((r) => ({ text: `t ${r.vendorId}`, author: { id: 'p1', name: 'P' }, ...r })));
  await st.index.update(() => { for (const c of convs) { const en = st.index.entry(A, c.id); en.lastAt = c.lastAt; } });
}
const idsOf = (convs, keep = () => true) => convs.flatMap((c) => (c.recs || []).filter(keep).map((r) => `${c.id}|${r.vendorId}`)).sort();
/** a page reader that counts: calls a step, the limit asked, the records answered */
function counted(pageOf, box) {
  return async (a, c, opts) => { box.calls.push({ conv: c, limit: opts.limit }); const r = await pageOf(a, c, opts); box.answered.push(r && r.records ? r.records.length : -1); return r; };
}
/** the caller's loop: one step at a time, the place kept by nextPlace — `box.place` is where a touch hook reads it */
async function pass(pager, span, box, { max = 100000, onStep = null, page = null, mod = HP } = {}) {
  const got = [], order = [], perStep = [];
  let steps = 0, done = false, failed = null;
  while (!done && steps < max) {
    const before = page ? page.calls.length : 0;
    const r = await pager.step(A, span, box.place);
    steps++;
    if (page) perStep.push(page.calls.length - before);
    box.place = mod.nextPlace(box.place, r.place);
    if (r.failed) { failed = r.failed; if (onStep) await onStep(r, steps); continue; }
    if (r.convId && order[order.length - 1] !== r.convId) order.push(r.convId);
    for (const x of r.records) got.push(`${r.convId}|${x.vendorId}`);
    if (onStep) await onStep(r, steps);
    done = r.done;
  }
  return { got, order, steps, done, failed, perStep };
}
const keyOf = (id) => `${A}/${id}`;

// ── ① ② ③ ⑧ one store: seven conversations, pages of 4 ──
const C1 = [
  { id: 'c01', lastAt: T + 9000, recs: [{ vendorId: 'a1', at: T + 9000 }] },
  { id: 'c02', lastAt: T + 7900, recs: Array.from({ length: 10 }, (_, i) => ({ vendorId: `b${i}`, at: T + 7000 + i * 100 })) },
  { id: 'c03', lastAt: T + 5000, recs: [{ vendorId: 'c1', at: T + 4900 }, { vendorId: 'c2', at: T + 5000 }] },
  { id: 'c04', lastAt: T + 5000, recs: [{ vendorId: 'd1', at: T + 4900 }, { vendorId: 'd2', at: T + 5000 }] },
  { id: 'c05', lastAt: T + 3000, recs: [{ vendorId: 'a', at: T + 1000 }, ...['e1', 'e2', 'e3', 'e4', 'e5'].map((v) => ({ vendorId: v, at: T + 2500 })), { vendorId: 'f', at: T + 3000 }] },
  { id: 'c06', lastAt: T + 1000, recs: [] },                                       // a row with no log
  { id: 'c07', lastAt: null, recs: [{ vendorId: 'g1', at: T + 500 }] },            // a row whose lastAt was never written
];
const ORDER1 = ['c01', 'c02', 'c04', 'c03', 'c05', 'c06', 'c07'];
const S1 = mkStore();
await plant(S1, C1);
const ALL1 = idsOf(C1);
const mk1 = (mod = HP, box = { calls: [], answered: [] }, opt = {}) => mod.createHistoryPager({ index: S1.index, pageOf: counted(HP.storePageOf(S1), box), page: 4, ...opt });

sec('① newest first by the kept lastAt, every stored record once, ONE page of ONE conversation a step');
{
  const io = { calls: [], answered: [] }, box = { place: HP.startPlace(T + 60000) };
  const r = await pass(mk1(HP, io), {}, box, { page: io });
  ok(r.done && JSON.stringify(r.order) === JSON.stringify(ORDER1), 'the conversations are read newest first by their lastAt — a tie by key (c04 before c03), a row with no log and one whose lastAt was never written last', r.order.join(' '));
  ok(r.got.length === ALL1.length && JSON.stringify([...r.got].sort()) === JSON.stringify(ALL1), `every stored record handed ONCE (${r.got.length} of ${ALL1.length}) — c05's five records of one time across a page's edge too`, r.got.join(' '));
  ok(r.perStep.every((n) => n <= 1) && io.calls.every((c) => c.limit === 4) && io.answered.every((n) => n >= 0 && n <= 4), `a step asks at most ONE page (${r.steps} steps, ${io.calls.length} pages), each of 4 records, answered with at most 4 — never a whole log`, JSON.stringify({ perStep: r.perStep, answered: io.answered }));
  const R1 = mutant('the order by key alone', [['const before = (aAt, aKey, bAt, bKey) => aAt > bAt || (aAt === bAt && aKey > bKey);', 'const before = (aAt, aKey, bAt, bKey) => aKey > bKey;']]);
  if (R1) { const b1 = { place: R1.startPlace(T + 60000) }; const r1 = await pass(mk1(R1), {}, b1, { mod: R1 }); ok(JSON.stringify(r1.order) !== JSON.stringify(ORDER1), 'RED CONTROL (the order by key alone): not newest first — the order leg above is red on it', r1.order.join(' ')); }
  const R2 = mutant('a cursor without its id', [['beforeId = p.msg ? p.msg.id : (from === null ? null : HIGH);', 'beforeId = p.msg ? null : (from === null ? null : HIGH);']]);
  if (R2) { const b2 = { place: R2.startPlace(T + 60000) }; const r2 = await pass(mk1(R2), {}, b2, { mod: R2 }); const lost = ALL1.filter((x) => !r2.got.includes(x)); ok(lost.length > 0, `RED CONTROL (a cursor without its id): the records of one time across a page's edge are lost (${lost.join(', ')}) — the completeness leg above is red on it`); }
  const R3 = mutant('a page asked unbounded', [['{ before: bAt, beforeId, limit: page, cursor:', '{ before: bAt, beforeId, limit: Infinity, cursor:']]);
  if (R3) { const io3 = { calls: [], answered: [] }, b3 = { place: R3.startPlace(T + 60000) }; await pass(mk1(R3, io3), {}, b3, { page: io3, mod: R3 }); ok(io3.answered.some((n) => n > 4), `RED CONTROL (a page asked unbounded): a step takes a whole log (${Math.max(...io3.answered)} records in one page) — the page leg above is red on it`); }
}

sec('② the span {from, to}: both ends inclusive; a conversation whose lastAt is below `to` is never read');
{
  const span = { from: T + 7500, to: T + 2500 };
  const want = idsOf(C1, (x) => x.at >= span.to && x.at <= span.from);
  const io = { calls: [], answered: [] }, box = { place: HP.startPlace(T + 60000) };
  const r = await pass(mk1(HP, io), span, box);
  ok(JSON.stringify([...r.got].sort()) === JSON.stringify(want) && r.got.includes('c02|b5') && r.got.includes('c05|e1'), `exactly the stored records with ${span.to - T} ≤ at − T ≤ ${span.from - T}, each once (${r.got.length}): the record AT from (c02|b5) and those AT to (c05|e1…e5) in`, r.got.join(' '));
  const readConvs = [...new Set(io.calls.map((c) => c.conv))];
  ok(!readConvs.includes('c06') && !readConvs.includes('c07'), 'c06 (lastAt 1000) and c07 (no lastAt) are below `to`: never read', readConvs.join(' '));
  const R = mutant('from exclusive', [['(from === null ? null : HIGH)', '(from === null ? null : null)']]);
  if (R) { const b = { place: R.startPlace(T + 60000) }; const rr = await pass(mk1(R), span, b, { mod: R }); ok(!rr.got.includes('c02|b5'), 'RED CONTROL (from read exclusive): the record at `from` is lost — the span leg above is red on it'); }
}

sec('③ resumable: the place through JSON, a NEW pager — it goes on where it stood, never again at the newest');
{
  const box = { place: HP.startPlace(T + 60000) };
  const first = await pass(mk1(), {}, box, { max: 3 });   // c01's page, c02's first two pages: c02 is half read
  const kept = JSON.parse(JSON.stringify(box.place));
  ok(!!kept.main && kept.main.key === keyOf('c02') && !!kept.msg && typeof kept.msg === 'object', 'the kept place names the conversation it stood in and the record it read last', JSON.stringify(kept));
  const io = { calls: [], answered: [] }, box2 = { place: kept };
  const rest = await pass(mk1(HP, io), {}, box2);
  const all = [...first.got, ...rest.got].sort();
  ok(!!io.calls[0] && io.calls[0].conv === 'c02' && !rest.got.includes('c01|a1'), 'the new pager reads c02 below its cursor first — c01 (the newest) is not read again', JSON.stringify(io.calls[0]));
  ok(JSON.stringify(all) === JSON.stringify(ALL1), `the two halves hand every stored record ONCE (${all.length} of ${ALL1.length})`, all.join(' '));
  const R = mutant('a place read without its cursor', [['msg = { at: m.at, id: m.id, ...(offOk(m.off) ? { off: { off: m.off.off, ino: m.off.ino, dev: m.off.dev, size: m.off.size } } : {}) };', 'msg = null;']]);
  if (R) { const b = { place: kept }; const rr = await pass(mk1(R), {}, b, { mod: R, max: 40 });   /* bounded: without its cursor the copy reads c02's newest page again at every step */ const twice = [...first.got, ...rr.got].length - new Set([...first.got, ...rr.got]).size; ok(twice > 0, `RED CONTROL (a place read without its in-conversation cursor): c02's records read before the restart are handed again (${twice} twice) — the resume leg above is red on it`); }
}

sec('④ a row not yet read whose lastAt rises past the place is still read (the touch hook)');
const M10 = () => Array.from({ length: 10 }, (_, i) => { const n = String(i + 1).padStart(2, '0'), la = T + 10000 - i * 1000; return { id: `m${n}`, lastAt: la, recs: [{ vendorId: `m${n}-1`, at: la - 100 }, { vendorId: `m${n}-2`, at: la }] }; });
/** ten conversations m01…m10 (lastAt 10000 … 1000), two records each: the pass stops after `at` steps, `move` runs, it goes on */
async function moveScene({ mod = HP, hook = true, at = 5, move, inFlight = false }) {
  const st = mkStore();
  const convs = M10();
  await plant(st, convs);
  const box = { place: mod.startPlace(T + 20000) };
  let armed = false, moves = 0;
  const reader = HP.storePageOf(st);
  const pageOf = async (a, c, o) => { if (inFlight && armed) { armed = false; await move(st); moves++; } return reader(a, c, o); };
  const pager = mod.createHistoryPager({ index: st.index, pageOf, page: 2 });
  const ceils = [];
  if (hook) st.index.onTouch((k) => { box.place = pager.moved(A, box.place, k); ceils.push(box.place.ceil); });
  const r = await pass(pager, {}, box, { mod, onStep: async (_, n) => { if (n === at) { if (inFlight) armed = true; else { await move(st); moves++; } } } });
  return { r, convs, ceils, moves, orig: (id) => convs.find((c) => c.id === id).recs.map((x) => `${id}|${x.vendorId}`) };
}
const has = (got, ids) => ids.every((x) => got.includes(x));
const raise = (id, at, { whole = false, fresh = false } = {}) => async (st) => {
  if (fresh) await st.appendRecords(A, id, [{ vendorId: `${id}-late`, at, text: 'late', author: { id: 'p1', name: 'P' } }]);
  await st.index.update(() => { if (whole) st.index.live(); st.index.entry(A, id).lastAt = at; });
};
const isCeil = (c, at, id) => !!c && c.at === at && c.key === (id === null ? HIGH : keyOf(id));
{
  // (a) after m03's first page, m08 (lastAt 3000, not read) gets a record of an OLD time (9500 ≤ the ceiling's 20000): above the place
  const a = await moveScene({ move: raise('m08', T + 9500, { fresh: true }) });
  ok(a.moves === 1 && a.r.done && has(a.r.got, a.orig('m08')), 'a row not yet read that rose past the place inside the ceiling (m08: 3000 → 9500) — its stored records are handed', a.r.order.join(' '));
  ok(a.ceils.some((c) => isCeil(c, T + 9500, 'm08')), 'the hook lowered the ceiling TO it, (9500, m08): it and the rows read before it are read in TAIL', JSON.stringify(a.ceils.map((c) => [c.at - T, c.key])));
  const a0 = await moveScene({ hook: false, move: raise('m08', T + 9500, { fresh: true }) });
  ok(a0.moves === 1 && !has(a0.r.got, a0.orig('m08')), 'RED CONTROL (no touch hook): m08\'s stored records are never handed — the leg above is red on it', a0.r.order.join(' '));
  // (b) a FRESH time above the ceiling: TAIL reads it, the ceiling stays
  const b = await moveScene({ move: raise('m09', T + 30000, { fresh: true }) });
  ok(b.moves === 1 && has(b.r.got, b.orig('m09')) && b.ceils.every((c) => isCeil(c, T + 20000, null)), 'a row that rose ABOVE the ceiling (m09 → 30000) is read in TAIL; the ceiling is not lowered for it', JSON.stringify({ order: b.r.order, ceils: b.ceils.length }));
  // (c) a touch of the whole map (an update that read live()) carrying m10's rise
  const c = await moveScene({ move: raise('m10', T + 9700, { whole: true }) });
  ok(c.moves === 1 && has(c.r.got, c.orig('m10')) && c.ceils.some((x) => isCeil(x, T + 8000, 'm03')), 'a touch of the WHOLE map: the ceiling goes to the place itself (m03), m10 (risen to 9700) is read', JSON.stringify({ order: c.r.order, ceils: c.ceils.map((x) => [x.at - T, x.key]) }));
  const Rc = mutant('the whole touch ignored', [['if (row === null) return before(c.at, c.key, m.at, m.key) ? pair(m) : null;', 'if (row === null) return null;']]);
  if (Rc) { const c0 = await moveScene({ mod: Rc, move: raise('m10', T + 9700, { whole: true }) }); ok(c0.moves === 1 && !has(c0.r.got, c0.orig('m10')), 'RED CONTROL (a whole touch ignored): m10 is never read — the leg above is red on it', c0.r.order.join(' ')); }
  // (d) DURING a step in flight: m02 read to its end (the caller's place, 9000), the step picks m03 (8000) and reads it;
  // meanwhile m07 (4000) rises to 8500 — below the caller's place, above the step's pick
  const d = await moveScene({ at: 4, inFlight: true, move: raise('m07', T + 8500) });
  ok(d.moves === 1 && has(d.r.got, d.orig('m07')), 'a move DURING a step (m07 → 8500, between the step\'s pick m03 and the place m02 the caller holds) is judged against the pick: m07 is read', JSON.stringify({ order: d.r.order, ceils: d.ceils.map((x) => [x.at - T, x.key]) }));
  const Rd = mutant('judged against the caller\'s place', [['const ref = a && a.ref ? a.ref : place;', 'const ref = place;']]);
  if (Rd) { const d0 = await moveScene({ mod: Rd, at: 4, inFlight: true, move: raise('m07', T + 8500) }); ok(d0.moves === 1 && !has(d0.r.got, d0.orig('m07')), 'RED CONTROL (the move judged against the caller\'s place): m07 is never read — the leg above is red on it', d0.r.order.join(' ')); }
}

const N5 = 300, P5 = 25;
sec(`⑤ memory: ${N5} conversations — the picks hold one page of them, one scan a page; keys not kept yet are waited for`);
const S5 = mkStore();
await S5.index.update(() => { for (let i = 0; i < N5; i++) S5.index.entry(A, `n${String(i).padStart(4, '0')}`).lastAt = T + i; });
{
  // the keys of a big index are built in slices: keysKept answers null meanwhile — here twice, the store's own keysReady waited for
  let notYet = 2, readies = 0;
  const idx = { keysKept: (id) => (notYet-- > 0 ? null : S5.index.keysKept(id)), keysReady: () => { readies++; return S5.index.keysReady(); }, rows: S5.index.rows };
  const pager = HP.createHistoryPager({ index: idx, pageOf: HP.storePageOf(S5), page: P5, scanSlice: 25 });
  const box = { place: HP.startPlace(T + 60000) };
  let maxHeld = 0, maxPlace = 0;
  const r = await pass(pager, {}, box, { onStep: () => { maxHeld = Math.max(maxHeld, pager.held()); maxPlace = Math.max(maxPlace, JSON.stringify(box.place).length); } });
  const want = Array.from({ length: N5 }, (_, i) => `n${String(N5 - 1 - i).padStart(4, '0')}`);
  const s = pager.stats();
  ok(readies === 2 && notYet < 0, `the account's keys not kept yet (keysKept answered null twice): the first step waited for them (keysReady ${readies} times), then read`);
  ok(r.done && JSON.stringify(r.order) === JSON.stringify(want), `every one of the ${N5} conversations read once, newest first`, `${r.order.length} read`);
  ok(maxHeld <= P5 && maxPlace <= 300, `the picks never held more than one page of conversations (${maxHeld} ≤ ${P5}); the kept place — the pass's whole state — stayed small (${maxPlace} bytes)`);
  ok(s.scans <= Math.ceil(N5 / P5) + 3, `one scan picks a page: ${s.scans} scans for ${N5} conversations (≤ ${Math.ceil(N5 / P5) + 3}), never one a conversation`, JSON.stringify(s));
  const R = mutant('a pick that keeps every row it scans', [['if (out.length >= page) { const o = out[out.length - 1]; if (main ? !before(at, key, o.at, o.key) : !(key < o.key)) return; }', ''], ['if (out.length > page) out.pop();', '']]);
  if (R) { const pr = R.createHistoryPager({ index: S5.index, pageOf: HP.storePageOf(S5), page: P5 }); const b = { place: R.startPlace(T + 60000) }; let h = 0; await pass(pr, {}, b, { max: 3, mod: R, onStep: () => { h = Math.max(h, pr.held()); } }); ok(h > P5, `RED CONTROL (the order built whole): the pick holds ${h} conversations — the memory leg above is red on it`); }
}

sec('⑥ off the loop: the loop turns between a pick\'s slices');
{
  const turnsDuringPick = async (scanSlice) => {
    let ticks = 0, on = false, counting = false;
    const tick = () => { if (counting) ticks++; if (on) setImmediate(tick); };
    let seenAt = null;
    const reader = HP.storePageOf(S5);
    const pageOf = async (a, c, o) => { if (seenAt === null) { seenAt = ticks; counting = false; } return reader(a, c, o); };
    const idx = { keysKept: (id) => { const k = S5.index.keysKept(id); if (k) counting = true; return k; }, keysReady: S5.index.keysReady, rows: S5.index.rows };
    const pager = HP.createHistoryPager({ index: idx, pageOf, page: P5, scanSlice });
    on = true; setImmediate(tick);
    await pager.step(A, {}, HP.startPlace(T + 60000));
    on = false;
    return seenAt === null ? -1 : seenAt;
  };
  const sliced = await turnsDuringPick(25), held = await turnsDuringPick(Infinity);
  ok(sliced >= 6, `a pick over ${N5} kept slots in slices of 25: the loop turned ${sliced} times between its first slot and its page`);
  ok(held === 0, `RED CONTROL (one slice): the loop turned ${held} times through the same scan — the leg above is red on it`);
}

sec('⑦ census: the module requires nothing (no vendor, no engine), builds no Set, holds ONE Map');
{
  const code = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
  const census = (t) => { const c = code(t); return { requires: (c.match(/\brequire\s*\(|\bimport\s*\(|^\s*import\s/gm) || []).length, sets: (c.match(/new\s+(?:Weak)?Set\s*\(/g) || []).length, maps: (c.match(/new\s+(?:Weak)?Map\s*\(/g) || []).length }; };
  const now = census(PSRC);
  ok(now.requires === 0 && now.sets === 0 && now.maps === 1, 'the pager requires nothing, builds no Set (no dedup: it reads and hands), and holds one Map (the accounts\' memory)', JSON.stringify(now));
  const planted = census(PSRC.replace('const accts = new Map();', "const accts = new Map(); const seen = new Set(); const eng = require('./channels-engine.js');"));
  ok(planted.requires === 1 && planted.sets === 1, 'RED CONTROL (a planted dedup set and a planted require): both counted', JSON.stringify(planted));
}

sec('⑧ failures: a page that fails leaves the place where it stood; keys never kept → a named failure');
{
  let fails = 2;
  const reader = HP.storePageOf(S1);
  const flaky = async (a, c, o) => { if (c === 'c02' && fails === 2) { fails--; return { failed: true, error: 'EIO' }; } if (c === 'c03' && fails === 1) { fails--; throw Object.assign(new Error('gone'), { code: 'ECHANGED' }); } return reader(a, c, o); };
  const pager = HP.createHistoryPager({ index: S1.index, pageOf: flaky, page: 4 });
  const box = { place: HP.startPlace(T + 60000) };
  const seen = [];
  const r = await pass(pager, {}, box, { onStep: (x) => { if (x.failed) seen.push({ failed: x.failed, key: x.place.main && x.place.main.key, msg: x.place.msg }); } });
  ok(seen.length === 2 && seen.every((x) => x.msg === null) && seen[0].key === keyOf('c02') && seen[1].key === keyOf('c03'), 'an answered failure (c02) and a thrown one (c03): each step says it, the place stands at that conversation, unread', JSON.stringify(seen));
  ok(r.done && JSON.stringify([...r.got].sort()) === JSON.stringify(ALL1), 'the pass goes on: every stored record is still handed once', `${r.got.length} of ${ALL1.length}`);
  const R = mutant('a failed page taken as the end', [['return { records: [], convId, place: a.ref, done: false, failed:', "return { records: [], convId, place: lowerCeil({ ...p, msg: 'end' }, a.ref.ceil), done: false, failed:"]]);
  if (R) { fails = 2; const pr = R.createHistoryPager({ index: S1.index, pageOf: flaky, page: 4 }); const b = { place: R.startPlace(T + 60000) }; const rr = await pass(pr, {}, b, { mod: R }); ok(!rr.got.includes('c02|b9'), 'RED CONTROL (a failed page taken as the conversation\'s end): c02\'s records are lost — the leg above is red on it'); }
  const never = { keysKept: () => null, keysReady: () => Promise.resolve(), rows: S1.index.rows };
  const p0 = HP.startPlace(T + 60000);
  const nk = await HP.createHistoryPager({ index: never, pageOf: reader, page: 4, turn: () => Promise.resolve() }).step(A, {}, p0);
  ok(!!nk.failed && /not kept by account/.test(nk.failed) && JSON.stringify(nk.place) === JSON.stringify(p0) && !nk.done, 'the account\'s keys never kept: a named failure, the place unchanged, nothing read', nk.failed);
}

sec('⑨ the release\'s reader by time: the newest page is the newest by time, never the log\'s last lines');
{
  const S9 = mkStore();
  await S9.appendRecords(A, 'o1', [{ vendorId: 'b', at: T + 3000 }, { vendorId: 'a', at: T + 1000 }, { vendorId: 'c', at: T + 2000 }].map((r) => ({ text: 'x', author: { id: 'p1', name: 'P' }, ...r })));
  await S9.index.update(() => { S9.index.entry(A, 'o1').lastAt = T + 3000; });
  const run = async (mod) => { const pr = mod.createHistoryPager({ index: S9.index, pageOf: mod.storePageOf(S9), page: 2 }); const b = { place: mod.startPlace(T + 60000) }; return (await pass(pr, {}, b, { mod })).got.sort(); };
  const got = await run(HP);
  ok(JSON.stringify(got) === JSON.stringify(['o1|a', 'o1|b', 'o1|c']), 'a log whose last line (c, 2000) is not its newest record (b, 3000): pages of 2 hand all three', got.join(' '));
  const R = mutant('the newest page in the log\'s order', [['before: b === null ? Infinity : b', 'before: b']]);
  if (R) { const g = await run(R); ok(!g.includes('o1|b'), `RED CONTROL (the newest page read in the log's order): b is never handed (${g.join(' ')}) — the leg above is red on it`); }
}

sec('⑩ PURE: the place\'s form — the pass\'s whole state — the ceiling after a touch, the restart, the merge');
{
  const P = { v: 2, start: 100, ceil: { at: 100, key: HIGH }, phase: 'main', main: { at: 50, key: 'acct-hp/k5' }, tail: null, msg: { at: 40, id: 'x' } };
  ok(JSON.stringify(HP.placeRead(JSON.parse(JSON.stringify(P)))) === JSON.stringify(P), 'a kept place reads back whole through JSON: the start, the ceiling (time, key), the phase, MAIN\'s place, TAIL\'s key place, the cursor');
  const bad = [{ ...P, v: 1 }, { ...P, msg: { at: 40 } }, { ...P, main: { at: null, key: 'k' } }, { ...P, phase: 'other' }, { ...P, main: null }, { ...P, ceil: { at: 100 } }, { ...P, start: '100' }, { ...P, tail: 3 }, null, 'x'];
  ok(bad.every((b) => HP.placeRead(b) === null), `a place of another form reads as NONE (${bad.length} forms: the first version, a cursor without its id, MAIN's place without its time, a phase, a cursor with no conversation, a ceiling without its key, a start not a number, a TAIL place not a key, nothing, a word)`);
  const L = { ...P, ceil: { at: 60, key: 'acct-hp/k7' } };
  const k = (x) => `acct-hp/${x}`;
  const cases = [
    ['a row not yet read risen past the place inside the ceiling', P, { key: k('k9'), at: 70 }, { at: 70, key: k('k9') }],
    ['a row risen to the place\'s own instant, a greater key (before the place)', P, { key: k('k9'), at: 50 }, { at: 50, key: k('k9') }],
    ['a row at the place\'s own instant, a smaller key (after the place)', P, { key: k('k1'), at: 50 }, null],
    ['a row risen to the start itself (inside: lastAt ≤ the start)', P, { key: k('k9'), at: 100 }, { at: 100, key: k('k9') }],
    ['a row above the ceiling (TAIL\'s already)', P, { key: k('k9'), at: 101 }, null],
    ['a row still after the place', P, { key: k('k1'), at: 30 }, null],
    ['the row being read', P, { key: k('k5'), at: 90 }, null],
    ['a touch of the whole map: the ceiling to the place', P, null, { at: 50, key: k('k5') }],
    ['a lowered ceiling (60, k7): a row above it', L, { key: k('k9'), at: 70 }, null],
    ['a lowered ceiling (60, k7): a row inside it, before the place', L, { key: k('k8'), at: 55 }, { at: 55, key: k('k8') }],
    ['a lowered ceiling (60, k7): its own instant, a greater key (above it)', L, { key: k('k8'), at: 60 }, null],
    ['in TAIL', { ...P, phase: 'tail', tail: k('k3') }, { key: k('k9'), at: 70 }, null],
    ['nothing read yet', { ...P, main: null, msg: null }, { key: k('k9'), at: 70 }, null],
  ];
  const same = (x, y) => (x === null ? y === null : !!y && x.at === y.at && x.key === y.key);
  const wrong = cases.filter(([, pl, row, want]) => !same(HP.ceilingAfter(pl, row), want) || !same(HP.movedPlace(pl, row).ceil, want === null ? pl.ceil : want));
  ok(wrong.length === 0, `the ceiling after a touch, ${cases.length} cases — (time, key) everywhere (ceilingAfter, and movedPlace applying it): ${cases.map((c) => c[0]).join('; ')}`, wrong.map((c) => c[0]).join(' | '));
  const rs = HP.restartPlace(P), rt = HP.restartPlace({ ...P, phase: 'tail', tail: k('k3') }), r0 = HP.restartPlace({ ...P, main: null, msg: null });
  ok(same(rs.ceil, P.main) && rs.msg === P.msg && same(rt.ceil, P.ceil) && same(r0.ceil, P.ceil), 'the restart (the crash law): in MAIN the ceiling goes to MAIN\'s place and the cursor stays; in TAIL, or before anything was read, nothing moves');
  ok(same(HP.nextPlace({ ...P, ceil: { at: 60, key: k('k7') } }, { ...P, main: { at: 45, key: k('k4') }, msg: 'end' }).ceil, { at: 60, key: k('k7') }) && same(HP.nextPlace(P, L).ceil, L.ceil) && same(HP.nextPlace({ ...P, start: 99, ceil: { at: 10, key: k('k1') } }, P).ceil, P.ceil), 'the kept place after an answer: the lower of the two ceilings within one pass (it only falls); another pass\'s place is not merged');
}

sec('⑪ r7774 (1): a tie at one instant (an import) — every conversation once, none loops');
{
  const S11 = mkStore();
  const tie = Array.from({ length: 30 }, (_, i) => ({ id: `t${String(i).padStart(2, '0')}`, lastAt: T + 5000, recs: [{ vendorId: `t${i}`, at: T + 5000 }] }));
  const convs = [{ id: 'u1', lastAt: T + 6000, recs: [{ vendorId: 'u1', at: T + 6000 }] }, ...tie, { id: 'u2', lastAt: T + 4000, recs: [{ vendorId: 'u2', at: T + 4000 }] }];
  await plant(S11, convs);
  const want = ['u1', ...tie.map((c) => c.id).reverse(), 'u2'];
  const run = async (mod) => { const pr = mod.createHistoryPager({ index: S11.index, pageOf: HP.storePageOf(S11), page: 4 }); const b = { place: mod.startPlace(T + 60000) }; return pass(pr, {}, b, { mod, max: 500 }); };
  const r = await run(HP);
  ok(r.done && JSON.stringify(r.order) === JSON.stringify(want) && r.got.length === 32, `30 conversations of ONE instant across pick pages of 4: each read once, by key at the tie (${r.order.length} read in ${r.steps} steps)`, r.order.join(' '));
  const R = mutant('the place by time alone', [['const before = (aAt, aKey, bAt, bKey) => aAt > bAt || (aAt === bAt && aKey > bKey);', 'const before = (aAt, aKey, bAt, bKey) => aAt > bAt;']]);
  if (R) { const rr = await run(R); const missed = want.filter((x) => !rr.order.includes(x)); ok(missed.length > 0 || !rr.done, `RED CONTROL (the place by time alone): at the tie ${missed.length} conversations are never read${rr.done ? '' : ' (the pass never ended)'} — the leg above is red on it`); }
}

sec('⑫ r7774 (3): the crash law — the row raised in the index, its lowered ceiling never written (the hub died between)');
{
  const crashScene = async ({ rule }) => {
    const st = mkStore();
    const convs = M10();
    await plant(st, convs);
    const box = { place: HP.startPlace(T + 20000) };
    const p1 = HP.createHistoryPager({ index: st.index, pageOf: HP.storePageOf(st), page: 2 });
    st.index.onTouch((k) => { box.place = p1.moved(A, box.place, k); });   // the first hub's hook: its lowered ceiling lives in memory
    const before = await pass(p1, {}, box, { max: 5 });   // m01, m02 read; m03's first page
    const record = JSON.parse(JSON.stringify(box.place));   // the keep's record as last written (a page handed)
    await raise('m08', T + 9500, { fresh: true })(st);      // the touch lands in the index; the hub dies before the record is written
    const box2 = { place: rule ? HP.restartPlace(record) : record };
    const p2 = HP.createHistoryPager({ index: st.index, pageOf: HP.storePageOf(st), page: 2 });
    const after = await pass(p2, {}, box2);
    const twice = [...new Set(before.order)].filter((x) => after.order.includes(x));
    return { before, after, twice, got: [...before.got, ...after.got], orig: convs.find((c) => c.id === 'm08').recs.map((x) => `m08|${x.vendorId}`) };
  };
  const c = await crashScene({ rule: true });
  ok(c.after.done && has(c.got, c.orig), 'the restart rule reads m08 (raised 3000 → 9500 past the place, the lowered ceiling lost with the hub): its stored records are handed', c.after.order.join(' '));
  ok(JSON.stringify(c.twice) === JSON.stringify(['m01', 'm02', 'm03']), `what the restart reads again is exactly what MAIN had read before it (${c.twice.join(', ')}): the cost of the exact way`, JSON.stringify(c.twice));
  const c0 = await crashScene({ rule: false });
  ok(c0.after.done && !has(c0.got, c0.orig), 'RED CONTROL (the record resumed as it stands): m08\'s stored records are never handed — the leg above is red on it', c0.after.order.join(' '));
}

sec('⑬ r7774: the touch hook\'s work is constant — no scan, no kept-keys read, no page read, no promise');
{
  const run = async (mod) => {
    let keyReads = 0, pageReads = 0, inMoves = false;
    const idx = { keysKept: (id) => { if (inMoves) keyReads++; return S5.index.keysKept(id); }, keysReady: S5.index.keysReady, rows: S5.index.rows };
    const reader = HP.storePageOf(S5);
    const pager = mod.createHistoryPager({ index: idx, pageOf: async (a, c, o) => { if (inMoves) pageReads++; return reader(a, c, o); }, page: P5 });
    const box = { place: mod.startPlace(T + 60000) };
    await pass(pager, {}, box, { max: 30, mod });   // MAIN reading, a pick's page held
    const s0 = pager.stats();
    inMoves = true;
    let promises = 0;
    for (let i = 0; i < 1000; i++) { const r = pager.moved(A, box.place, `${A}/n${String(i % 250).padStart(4, '0')}`); if (r && typeof r.then === 'function') promises++; else box.place = r; }
    inMoves = false;
    const s1 = pager.stats();
    return { keyReads, pageReads, promises, slots: s1.slots - s0.slots, scans: s1.scans - s0.scans };
  };
  const w = await run(HP);
  ok(w.keyReads === 0 && w.pageReads === 0 && w.promises === 0 && w.slots === 0 && w.scans === 0, '1 000 touches of rows inside MAIN: no kept-keys read, no page read, no scan, every answer at once (a lookup, compares, a ceiling in memory)', JSON.stringify(w));
  const R = mutant('a hook that walks the account\'s kept keys', [['    a.moves++;\n', '    a.moves++; for (const k0 of index.keysKept(String(en.adapterId)).keys.keys()) void k0;\n']]);
  if (R) { const r = await run(R); ok(r.keyReads > 0, `RED CONTROL (a hook that walks the account's kept keys): ${r.keyReads} kept-keys reads during the touches — the leg above is red on it`); }
}

sec('⑭ r7774 (a): the size — 100 000 made-up conversations of one account, 50 a instant');
{
  const N = 100000, K = 200, SLICE = 2000;
  const keys = new Map(), rows = {};
  for (let i = 0; i < N; i++) { const key = `${A}/z${String(i).padStart(6, '0')}`, at = T + Math.floor(i / 50); keys.set(key, { place: i, at, dm: false }); rows[key] = { key, id: key.slice(A.length + 1), adapterId: A, lastAt: at }; }
  let resumed = 0, longest = 0, scanStart = 0;
  const scanMs = [];
  const idx = { keysKept: () => { resumed = scanStart = performance.now(); return { keys, odd: new Map() }; }, keysReady: () => Promise.resolve(), rows: () => rows };
  const turn = () => { longest = Math.max(longest, performance.now() - resumed); return new Promise((r) => setImmediate(() => { resumed = performance.now(); r(); })); };
  let picks = 0;
  const pageOf = async () => { const t = performance.now(); if (scanStart) { longest = Math.max(longest, t - resumed); scanMs.push(t - scanStart); scanStart = 0; picks++; } return { records: [] }; };
  const pager = HP.createHistoryPager({ index: idx, pageOf, page: K, scanSlice: SLICE, turn });
  const box = { place: HP.startPlace(T + N) };
  const r = await pass(pager, {}, box, { max: 2 * K });
  const s = pager.stats();
  const want = Array.from({ length: 2 * K }, (_, i) => `z${String(N - 1 - i).padStart(6, '0')}`);
  ok(JSON.stringify(r.order) === JSON.stringify(want) && picks === 2 && s.scans === 2 && s.slots === 2 * N && s.yields >= 2 * (N / SLICE - 1), `${N} conversations: the first ${2 * K} read newest first (ties of 50 by key) with ${s.scans} scans of ${N} slots each, each in ${Math.round(s.yields / s.scans)} slices`, JSON.stringify(s));
  const mean = scanMs.reduce((x, y) => x + y, 0) / scanMs.length;
  const passScans = Math.ceil(N / K) + 2;
  console.log(`  MEASURE (r7774 (a), made-up rows, this run): at ${N} conversations a scan reads ${N} kept slots in ${Math.ceil(N / SLICE)} slices; the LONGEST turn on the loop ${longest.toFixed(2)} ms; a whole scan ${mean.toFixed(1)} ms (mean of ${scanMs.length}). THE WHOLE PASS's SCAN WORK: ${passScans} scans (one a page of ${K} conversations, MAIN's end, TAIL) = ${(passScans * N).toLocaleString('en-US')} slot reads ≈ ${(passScans * mean / 1000).toFixed(1)} s of scanning in slices; load ${(await import('node:os')).loadavg()[0].toFixed(1)}`);
}

sec('⑮ r7779: several restarts in one pass — each conversation read at most twice (once by MAIN, once by TAIL), never once a restart');
{
  const run = async (mod) => {
    const st = mkStore();
    const convs = M10();
    await plant(st, convs);
    const handed = new Map();
    let record = mod.startPlace(T + 20000), restarts = 0, done = false, steps = 0;
    const restartAt = new Set([3, 7, 12, 16]);   // hub starts inside MAIN, the record written at every step (no unwritten page)
    while (!done && steps < 400) {
      const pager = mod.createHistoryPager({ index: st.index, pageOf: HP.storePageOf(st), page: 2 });
      const box = { place: record };
      for (;;) {
        const r = await pager.step(A, {}, box.place);
        steps++;
        box.place = mod.nextPlace(box.place, r.place);
        record = JSON.parse(JSON.stringify(box.place));
        for (const x of r.records) { const id = `${r.convId}|${x.vendorId}`; handed.set(id, (handed.get(id) || 0) + 1); }
        if (r.done) { done = true; break; }
        if (restartAt.has(steps)) { restarts++; record = mod.restartPlace(record); break; }
      }
    }
    const all = idsOf(convs), counts = all.map((id) => handed.get(id) || 0);
    return { done, restarts, max: Math.max(...counts), min: Math.min(...counts), twice: counts.filter((n) => n === 2).length };
  };
  const r = await run(HP);
  ok(r.done && r.restarts === 4 && r.min === 1 && r.max === 2, `${r.restarts} restarts inside MAIN in one pass: every stored record handed at least once and at most TWICE (${r.twice} of 20 twice: what MAIN read before a restart, read once more by TAIL at the pass's end) — never once a restart`, JSON.stringify(r));
  const R = mutant('a rule that reads again at every restart', [['? lowerCeil(place, place.main) : place; }', '? { ...place, main: null, msg: null } : place; }']]);
  if (R) { const rr = await run(R); ok(rr.done && rr.max > 2, `RED CONTROL (a rule that reads again at every restart — MAIN begun again at the newest): a record handed ${rr.max} times in one pass — the leg above is red on it`, JSON.stringify(rr)); }
}

sec('⑯ r7830: the pass reads cold — a whole pass over 1 000 conversations leaves the poll\'s hot places as it found them');
{
  const N16 = 1000, A16 = 'acct-cold', conv16 = (i) => `k${String(i).padStart(4, '0')}`, au = { id: 'p1', name: 'P' };
  // THE WORLD: a thousand conversations of two messages, each with its PLACE on disk (the door's widening: a copy of its first message
  // naming a thread), every one a row of the index — planted once, copied for each run
  const W16 = path.join(ROOT, 'cold-world');
  {
    const st = CS.createChannelStore({ dir: W16, log: quiet });
    for (let i = 0; i < N16; i++) { const c = conv16(i), m1 = { vendorId: `${c}-m1`, at: T + i * 10, text: 'a', author: au }; await st.appendRecords(A16, c, [m1, { vendorId: `${c}-m2`, at: T + i * 10 + 1, text: 'b', author: au }]); await st.appendRecords(A16, c, [{ ...m1, threadKey: `t-${c}` }]); }
    await st.index.update(() => { for (let i = 0; i < N16; i++) st.index.entry(A16, conv16(i)).lastAt = T + i * 10 + 1; });
    st.close();
  }
  // THE SYNCHRONOUS READS OF A SET OF FILES (the loop's cost): lane lg-rewind's own count (scripts/test-channel-cold-read.mjs)
  const countSync = (files) => {
    const set = new Set([...files].map((x) => path.resolve(x))), fds = new Set(); let bytes = 0;
    const o0 = fs.openSync, r0 = fs.readSync, f0 = fs.readFileSync;
    fs.openSync = function (p, ...a) { const fd = o0.call(this, p, ...a); if (set.has(path.resolve(String(p)))) fds.add(fd); return fd; };
    fs.readSync = function (fd, buf, ...a) { const n = r0.call(this, fd, buf, ...a); if (fds.has(fd)) bytes += n; return n; };
    fs.readFileSync = function (p, ...a) { const b = f0.call(this, p, ...a); if (typeof p === 'number' ? fds.has(p) : set.has(path.resolve(String(p)))) bytes += Buffer.byteLength(b); return b; };
    return { done: () => { fs.openSync = o0; fs.readSync = r0; fs.readFileSync = f0; return bytes; } };
  };
  const coldRun = async (mod, tag) => {
    const dir = path.join(ROOT, `cold-${tag}`); fs.cpSync(W16, dir, { recursive: true });
    const st = CS.createChannelStore({ dir, log: quiet });
    // THE POLL's HOT STATE: the place cache filled to its bound (500) by the NEWEST 500 — the ones a newest-first pass reads FIRST, so a
    // pass that fills the cache pushes every one of them out with the 500 it reads after them
    for (let i = N16 - 500; i < N16; i++) st.readTail(A16, conv16(i), { limit: 5 });
    const pager = mod.createHistoryPager({ index: st.index, pageOf: mod.coldPageOf(st), page: 200 });
    let place = mod.startPlace(T + 1e9), pages = 0, steps = 0, done = false;
    while (!done && steps < 5000) { const r = await pager.step(A16, {}, place); steps++; place = mod.nextPlace(place, r.place); if (r.convId && r.records.length) pages++; done = r.done; }
    const cs = countSync(Array.from({ length: 500 }, (_, i) => st.sidePath(A16, conv16(N16 - 500 + i))));
    for (let i = N16 - 500; i < N16; i++) st.readTail(A16, conv16(i), { limit: 5 });   // the hot conversations' next ordinary reads
    const hotSide = cs.done();
    st.close();
    return { pages, steps, done, hotSide };
  };
  const cr = await coldRun(HP, 'own');
  ok(cr.done && cr.pages === N16 && cr.hotSide === 0, `r7830: a WHOLE PASS through the product's reader (coldPageOf, the cold settled read) over ${cr.pages} conversations — the 500 hot conversations' next reads read ${cr.hotSide} bytes of their side files on the loop: the poll's hot places stand as the pass found them`, cr);
  const RC = mutant('a pass read warm', [["      if (typeof store.readKeepPageSettled === 'function') {", '      if (false) {'], ['      const r = await store.readTailSettled(adapterId, convId, { before, beforeId, limit, cold: true });', '      const r = await store.readTailSettled(adapterId, convId, { before, beforeId, limit, cold: false });']]);   // r8656: the keep page (cold) cut too
  if (RC) { const crR = await coldRun(RC, 'red'); ok(crR.done && crR.hotSide > 0, `RED CONTROL (the same reader without «cold»: the release's road through the patches): the hot places pushed out — their next reads read ${crR.hotSide} bytes on the loop — the leg above is red on it`, crR); }
}

sec('⑰ r7830: the changed-log code — «not read» for that conversation, the place stands, it is read at a later step');
{
  const run = async (mod) => {
    let thrown = 0;
    const flaky = { readTailSettled: async (a, c, o) => { if (c === 'c03' && !thrown) { thrown++; throw Object.assign(new Error('the message log changed while it was read — read it again'), { code: 'ECHANGED' }); } return S1.readTailSettled(a, c, o); } };
    const pager = mod.createHistoryPager({ index: S1.index, pageOf: mod.coldPageOf(flaky), page: 4 });
    const box = { place: mod.startPlace(T + 60000) };
    const seen = [];
    const r = await pass(pager, {}, box, { mod, onStep: (x) => { if (x.failed) seen.push({ failed: x.failed, key: x.place.main && x.place.main.key, msg: x.place.msg }); } });
    return { r, seen, thrown };
  };
  const o = await run(HP);
  ok(o.thrown === 1 && o.seen.length === 1 && /ECHANGED/.test(o.seen[0].failed) && o.seen[0].key === keyOf('c03') && o.seen[0].msg === null, 'a cold settled read whose log was replaced under both reads THROWS «changed» (ECHANGED): the step says «not read» for that conversation and its place STANDS there, unread', o.seen);
  ok(o.r.done && JSON.stringify([...o.r.got].sort()) === JSON.stringify(ALL1), '…and the conversation is read at a later step: every stored record still handed once — never a page of a file that went', `${o.r.got.length} of ${ALL1.length}`);
  const RE = mutant('a changed log taken as an empty page', [['    } catch (e) { return { failed: true, error: (e && (e.code || e.message)) || String(e) }; }', '    } catch (e) { return { records: [] }; }']]);
  if (RE) { const e = await run(RE); ok(!e.r.got.includes('c03|c1'), 'RED CONTROL (the changed log answered as an empty page): the conversation is taken as ended and its records are never handed — the leg above is red on it', e.r.got.join(' ')); }
}

sec('⑱ the form\'s follow (主开发 r8539 (1)): ONE unreadable log — passed by after three failed reads in a row; the pass goes on');
{
  const run = async (mod, max = 400) => {
    let tries = 0;
    const dead = { readTailSettled: async (a, c, o) => { if (c === 'c03') { tries++; throw Object.assign(new Error('an I/O error (a stand-in)'), { code: 'EIO' }); } return S1.readTailSettled(a, c, o); } };
    const pager = mod.createHistoryPager({ index: S1.index, pageOf: mod.coldPageOf(dead), page: 4 });
    const box = { place: mod.startPlace(T + 60000) };
    const seen = [];
    const r = await pass(pager, {}, box, { mod, max, onStep: (x) => { if (x.failed || x.unread) seen.push({ failed: !!x.failed, unread: x.unread || null, conv: x.convId }); } });
    return { r, seen, tries };
  };
  const o = await run(HP);
  const c03 = idsOf(C1.filter((c) => c.id === 'c03'));
  ok(o.tries === 3 && o.seen.length === 3 && o.seen[0].failed && o.seen[1].failed && !!o.seen[2].unread && /EIO/.test(o.seen[2].unread) && /3 times in a row — passed by/.test(o.seen[2].unread) && o.seen[2].conv === 'c03',
    'ONE conversation whose log keeps failing: two failures keep the place (it is read again), the THIRD in a row passes it by — «unread», said with its cause and its count', o.seen);
  ok(o.r.done && c03.length > 0 && JSON.stringify([...o.r.got].sort()) === JSON.stringify(ALL1.filter((x) => !c03.includes(x))),
    '…and the pass GOES ON to its end: every other conversation\'s records handed once, none of the unreadable one\'s', `${o.r.got.length} of ${ALL1.length - c03.length}`);
  const RE = mutant('no pass-by: a failed read keeps the place for ever', [['const FAIL_PASS_BY = 3;', 'const FAIL_PASS_BY = Infinity;']]);
  if (RE) { const e = await run(RE, 60); ok(!e.r.done && e.tries > 3, 'RED CONTROL (the pass as the form was taken: a failed read keeps the place for ever): the pass never ends and no conversation after it is read — the leg above is red on it', { done: e.r.done, tries: e.tries, got: e.r.got.length }); }
}

sec('⑲ THE DEEP PAGE (主开发 r8656 (1)): the keep page by its byte cursor — the read by time\'s records at a fraction of its parsing; a rewritten, torn or grown log is read by time, never from a stale offset');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const N9 = 3000, P9 = 50;
  const recs9 = Array.from({ length: N9 }, (_, i) => ({ vendorId: `n${String(i).padStart(5, '0')}`, at: T + i }));
  const ALL9 = idsOf([{ id: 'deep', recs: recs9 }]);
  const counting = async (fn) => { const P0 = JSON.parse; let n = 0; JSON.parse = function (...x) { n++; return P0.apply(this, x); }; try { const r = await fn(); return { r, n }; } finally { JSON.parse = P0; } };
  const deepStore = async (CSmod, tag) => { const st = CSmod.createChannelStore({ dir: path.join(ROOT, `deep-${tag}`), log: quiet }); stores.push(st); await plant(st, [{ id: 'deep', lastAt: T + N9 - 1, recs: recs9 }]); return st; };
  /** one pass over the deep conversation; `edit(st, step)` may change its log after a step; the road of every page kept */
  const deepPass = async (st, { byTime = false, edit = null } = {}) => {
    const roads = [];
    const cold = HP.coldPageOf(byTime ? { readTailSettled: (...a) => st.readTailSettled(...a) } : st);   // by time: a store that has no keep page
    const pageOf = async (a, c, o) => { const r = await cold(a, c, o); roads.push(r.road || 'time'); return r; };
    const pager = HP.createHistoryPager({ index: st.index, pageOf, page: P9 });
    const box = { place: HP.startPlace(T + N9 + 1000) };
    let steps = 0;
    const { r, n } = await counting(() => pass(pager, {}, box, { onStep: async () => { steps++; if (edit) await edit(st, steps); } }));
    return { got: r.got, done: r.done, roads, parsed: n };
  };
  // (a) PARITY and COST on an ordered log: the same records in the same order, the cursor's road parsing about N
  const S9 = await deepStore(CS, 'parity');
  const byCur = await deepPass(S9), byTimeRun = await deepPass(S9, { byTime: true });
  ok(byCur.done && byTimeRun.done && JSON.stringify(byCur.got) === JSON.stringify(byTimeRun.got) && JSON.stringify([...byCur.got].sort()) === JSON.stringify(ALL9),
    'the cursor\'s pass hands EXACTLY the read by time\'s records, in its order — every stored record once', { cur: byCur.got.length, time: byTimeRun.got.length });
  ok(byCur.roads.filter((x) => x === 'cursor').length >= Math.floor(N9 / P9) - 2 && byCur.parsed <= 4 * N9 && byTimeRun.parsed >= 10 * N9,
    `THE COST: ${N9} records in pages of ${P9} — by its cursor ${byCur.parsed} records parsed (its first page has no cursor: one window by time, here the whole log; r8767: the order proof one read of it whole) (${(byCur.parsed / N9).toFixed(2)} × N), by time from the end ${byTimeRun.parsed} (${(byTimeRun.parsed / N9).toFixed(1)} × N)`, { cursorPages: byCur.roads.filter((x) => x === 'cursor').length, pages: byCur.roads.length });
  // (b) A REWRITTEN LOG (an older record prepended through a new file: its inode and every offset move) after the fifth page: the next
  // page is read BY TIME, and the pass still hands every record once, the prepended one with them
  const first = { vendorId: 'n_first', at: T - 5, text: 't n_first', author: { id: 'p1', name: 'P' } };
  const prepend = (st, step) => { if (step !== 5) return; const fp = st.logPath(A, 'deep'); const old = fs.readFileSync(fp); fs.writeFileSync(fp + '.rw', Buffer.concat([Buffer.from(JSON.stringify(first) + '\n'), old])); fs.renameSync(fp + '.rw', fp); };
  const rw = await deepPass(await deepStore(CS, 'rewrite'), { edit: prepend });
  const want9 = [...ALL9, 'deep|n_first'].sort();
  ok(rw.done && rw.roads[5] === 'time' && JSON.stringify([...rw.got].sort()) === JSON.stringify(want9) && new Set(rw.got).size === rw.got.length,
    'a log REWRITTEN since the cursor was taken: its next page is read by time (never from the stale offset), and every record is handed once — the prepended one with them', { road6: rw.roads[5], got: rw.got.length });
  const M9 = mutantCopies('history-pager-deep', REPO);
  let CSR = null;
  try { CSR = M9.load('src/channel-store.js', anchored(anchored(fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8'),
    'c.off < st.size && c.ino === st.ino && c.dev === st.dev && c.size === st.size) {', 'c.off < st.size) {', 'a cursor trusted on any log'),
    "        if (r0 && Number(r0.at) === Number(before) && String(r0.vendorId == null ? '' : r0.vendorId) === String(beforeId == null ? '' : beforeId)) { end = c.off; road = 'cursor'; }",
    "        { end = c.off; road = 'cursor'; }", 'a cursor trusted without its line'), 'deep-stale-offset'); } catch (e) { ok(false, `ANCHOR of the red control «a stale offset»: ${e.message}`); }
  if (CSR) {
    const rwR = await deepPass(await deepStore(CSR, 'rewrite-red'), { edit: prepend });
    ok(JSON.stringify([...rwR.got].sort()) !== JSON.stringify(want9), 'RED CONTROL (the cursor trusted without its checks): after the rewrite the page is read from the STALE offset and the pass\'s records are wrong — the leg above is red on it', { got: rwR.got.length, road6: rwR.roads[5] });
  }
  // (c) A TORN LOG (cut to its first half after the fifth page) and (d) A GROWN LOG (a newer record appended): read by time, no throw
  const tear = (st, step) => { if (step !== 5) return; const fp = st.logPath(A, 'deep'); fs.truncateSync(fp, Math.floor(fs.statSync(fp).size / 2)); };
  const tr = await deepPass(await deepStore(CS, 'torn'), { edit: tear });
  ok(tr.done && tr.roads[5] === 'time' && new Set(tr.got).size === tr.got.length && tr.got.length < N9, 'a log TORN since the cursor was taken (cut to half): its next page is read by time, the pass ends, nothing handed twice', { road6: tr.roads[5], got: tr.got.length });
  const grow = async (st, step) => { if (step !== 5) return; await st.appendRecords(A, 'deep', [{ vendorId: 'n_late', at: T + N9 + 10, text: 't n_late', author: { id: 'p1', name: 'P' } }]); };
  const gr = await deepPass(await deepStore(CS, 'grown'), { edit: grow });
  ok(gr.done && gr.roads[5] === 'time' && ALL9.every((x) => gr.got.includes(x)) && new Set(gr.got).size === gr.got.length, 'a log GROWN since the cursor was taken (a record appended): its next page is read by time, every record before it handed once', { road6: gr.roads[5], got: gr.got.length });
}

sec('⑳ THE ORDER LAW (主开发 r8767): on ANY order of the file the cursor\'s pass hands exactly what the read by time hands, each record once — a log not proven in order is paged by time; the file\'s numbers kept as text');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const SSRC20 = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
  const M20 = mutantCopies('history-pager-order', REPO);
  // TODAY's CURSOR (d12e7cfaa, the round's must): trusted on a log never proven in order
  let CSN = null;
  try { CSN = M20.load('src/channel-store.js', anchored(SSRC20, "        if (road === 'cursor' && !(await provenOrdered(adapterId, convId, fh, st))) { end = st.size; road = 'time'; }", '        { }', 'the cursor trusted with no proof of order'), 'order-unproven'); } catch (e) { ok(false, `ANCHOR of the red control «no proof of order»: ${e.message}`); }
  let n20 = 0;
  /** a store of the module given, its conversations planted IN THE FILE ORDER given (the store's own append — it never sorts) */
  const orderStore = async (CSmod, convs) => { const st = CSmod.createChannelStore({ dir: path.join(ROOT, `order-${++n20}`), log: quiet }); stores.push(st); await plant(st, convs); return st; };
  /** one pass over the account: by the keep page's cursor, or BY TIME (a store that has no keep page) → the handed ids in order, by conversation too */
  const orderPass = async (st, { byTime = false, page = 2, hp = HP } = {}) => {
    const roads = [];
    const cold = hp.coldPageOf(byTime ? { readTailSettled: (...a) => st.readTailSettled(...a) } : st);
    const pager = hp.createHistoryPager({ index: st.index, pageOf: async (a, c, o) => { const r = await cold(a, c, o); roads.push(r.road || 'time'); return r; }, page });
    const r = await pass(pager, {}, { place: hp.startPlace(T + 1e7) }, { mod: hp });
    const by = new Map();
    for (const g of r.got) { const [c, v] = g.split('|'); if (!by.has(c)) by.set(c, []); by.get(c).push(v); }
    return { got: r.got, by, done: r.done, failed: r.failed, roads };
  };
  const same = (x, y) => x.done && y.done && JSON.stringify(x.got) === JSON.stringify(y.got);
  const say = (x) => x.got.map((g) => g.split('|')[1]).join(' ');
  /** one scene: the cursor's pass and the time pass over ONE store, and today's cursor over its own copy of it */
  const scene = async (convs, page) => {
    const st = await orderStore(CS, convs);
    const cur = await orderPass(st, { page }), time = await orderPass(st, { byTime: true, page });
    const red = CSN ? await orderPass(await orderStore(CSN, convs), { page }) : null;
    return { cur, time, red, all: idsOf(convs).join() };
  };
  // (a) THE FIRST READER's SCENE: the file holds P1@4 P2@6 P3@5 P4@8 P5@9 P6@10 (a poll filed an older record after a newer one); pages
  // of 2, so the first page is P5 P6 and the cursor stands at P5 — the boundary of the round's scene
  const scA = [{ id: 'order-a', lastAt: T + 10, recs: [4, 6, 5, 8, 9, 10].map((t, i) => ({ vendorId: `p${i + 1}`, at: T + t })) }];
  const A20 = await scene(scA, 2);
  ok(same(A20.cur, A20.time) && [...A20.cur.got].sort().join() === A20.all, `(a) a record filed after a later one (the file P1@4 P2@6 P3@5 P4@8 P5@9 P6@10, pages of 2): the cursor's pass hands exactly the time pass's sequence, each once — ${say(A20.cur)}`, JSON.stringify({ cur: say(A20.cur), time: say(A20.time), roads: A20.cur.roads }));
  if (A20.red) ok(!same(A20.red, A20.time) && !A20.red.got.includes('order-a|p2'), `RED CONTROL (today's cursor, no proof of order): ${say(A20.red)} — P2 is never handed — the leg above is red on it`, JSON.stringify({ red: say(A20.red) }));
  // (b) THE SECOND READER's SCENE: an ordered log, then a thread's replies with OLD instants appended at its END (the thread walk); pages of 3
  const scB = [{ id: 'order-b', lastAt: T + 110, recs: [...Array.from({ length: 12 }, (_, i) => ({ vendorId: `m${String(i).padStart(2, '0')}`, at: T + 10 * i })), { vendorId: 'r0', at: T + 25 }, { vendorId: 'r1', at: T + 26 }] }];
  const B20 = await scene(scB, 3);
  ok(same(B20.cur, B20.time) && [...B20.cur.got].sort().join() === B20.all, `(b) a thread's replies with old instants filed at the log's end (pages of 3): the cursor's pass hands exactly the time pass's sequence, each once — ${say(B20.cur)}`, JSON.stringify({ cur: say(B20.cur), time: say(B20.time), roads: B20.cur.roads }));
  if (B20.red) ok(!same(B20.red, B20.time) && !B20.red.got.includes('order-b|r0'), `RED CONTROL (today's cursor, no proof of order): ${say(B20.red)} — the replies are never handed — the leg above is red on it`, JSON.stringify({ red: say(B20.red) }));
  // (c) AN INODE PAST 2^53 (a filesystem's 64-bit file numbers): the cursor kept and compared as TEXT — never rounded, never every cursor
  // dropped. The conversation's log answers every stat (its handle's and its path's) with its inode + 2^60
  const BIG = 2n ** 60n;
  const bigIno = (file) => {
    const O0 = fs.promises.open, S0 = fs.promises.stat;
    const lift = (s, big) => { if (big) s.ino += BIG; else s.ino = Number(BigInt(s.ino) + BIG); return s; };
    fs.promises.open = async function (p, ...a) { const fh = await O0.call(this, p, ...a); if (path.resolve(String(p)) === file) { const s0 = fh.stat.bind(fh); fh.stat = async (o) => lift(await s0(o), !!(o && o.bigint)); } return fh; };
    fs.promises.stat = async function (p, ...a) { const s = await S0.call(this, p, ...a); return path.resolve(String(p)) === file ? lift(s, !!(a[0] && a[0].bigint)) : s; };
    return () => { fs.promises.open = O0; fs.promises.stat = S0; };
  };
  const scC = [{ id: 'order-c', lastAt: T + 299, recs: Array.from({ length: 300 }, (_, i) => ({ vendorId: `b${String(i).padStart(3, '0')}`, at: T + i })) }];
  const bigPass = async (CSmod, hp = HP) => { const st = await orderStore(CSmod, scC); const undo = bigIno(path.resolve(st.logPath(A, 'order-c'))); try { return await orderPass(st, { page: 20, hp }); } finally { undo(); } };
  const C20 = await bigPass(CS), curC = C20.roads.filter((x) => x === 'cursor').length;
  ok(C20.done && curC >= 300 / 20 - 2 && [...C20.got].sort().join() === idsOf(scC).join(), `(c) a log whose inode is past 2^53 (its own + 2^60): its cursor is kept as text — ${curC} of ${C20.roads.length} pages by the cursor, every record once`, JSON.stringify({ roads: C20.roads }));
  let CSI = null, HPI = null;
  try { CSI = M20.load('src/channel-store.js', anchored(SSRC20, `      const sb = await fh.stat({ bigint: true });   // r8767: the file's numbers whole — an inode past 2^53 is compared as text, never rounded
      const st = { size: Number(sb.size), ino: String(sb.ino), dev: String(sb.dev), mtime: String(sb.mtimeNs) };`, '      const st = await fh.stat(); st.mtime = String(st.mtimeMs);', 'the file\'s numbers as numbers'), 'order-ino-number'); } catch (e) { ok(false, `ANCHOR of the red control «the inode as a number» (the store): ${e.message}`); }
  HPI = mutant('the cursor kept as safe numbers only', [["const offOk = (o) => !!o && typeof o === 'object' && [o.off, o.size].every((v) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0) && o.off < o.size && [o.ino, o.dev].every((v) => typeof v === 'string' && /^\\d{1,40}$/.test(v));",
    "const offOk = (o) => !!o && typeof o === 'object' && [o.off, o.ino, o.dev, o.size].every((v) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0) && o.off < o.size;"]]);
  if (CSI && HPI) { const CR = await bigPass(CSI, HPI), curR = CR.roads.filter((x) => x === 'cursor').length;
    ok(curR === 0, `RED CONTROL (today's numbers: the inode a rounded number, the cursor kept only as a safe one): EVERY cursor dropped — ${curR} of ${CR.roads.length} pages by the cursor, every page at the time road's cost — the leg above is red on it`, JSON.stringify({ roads: CR.roads })); }
  if (ORDERS) {
    // (d) THE TABLE THAT WALKS (the heavy twin): every order of six records in the file (720) × pages of 1, 2 and 3 — one conversation
    // an order, walked by the cursor's pass and by the time pass: the handed sequences equal, conversation by conversation
    const perms = (xs) => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((q) => [x, ...q])));
    const orders = perms([0, 1, 2, 3, 4, 5]);
    const tab = orders.map((o, k) => ({ id: `t${String(k).padStart(3, '0')}`, lastAt: T + k * 100 + 50, recs: o.map((j) => ({ vendorId: `r${j}`, at: T + k * 100 + 10 * j })) }));
    const stT = await orderStore(CS, tab), stR = CSN ? await orderStore(CSN, tab) : null;
    const rows = [];
    for (const page of [1, 2, 3]) {
      const cur = await orderPass(stT, { page }), time = await orderPass(stT, { byTime: true, page }), red = stR ? await orderPass(stR, { page }) : null;
      let eq = 0, once = 0, redDiff = 0;
      for (const c of tab) {
        const x = JSON.stringify(cur.by.get(c.id) || []), y = time.by.get(c.id) || [];
        if (x === JSON.stringify(y)) eq++;
        if (y.length === 6 && new Set(y).size === 6) once++;
        if (red && JSON.stringify(red.by.get(c.id) || []) !== JSON.stringify(y)) redDiff++;
      }
      rows.push({ page, eq, once, cursorPages: cur.roads.filter((x) => x === 'cursor').length, pages: cur.roads.length, redDiff, done: cur.done && time.done && (!red || red.done) });
    }
    console.log(`  THE TABLE (${orders.length} orders of six records): ${rows.map((r) => `pages of ${r.page} — the cursor's pass = the time pass's in ${r.eq}, each record once in ${r.once}, ${r.cursorPages} of ${r.pages} pages by the cursor; today's cursor differs in ${r.redDiff}`).join(' · ')}`);
    ok(rows.every((r) => r.done && r.eq === orders.length && r.once === orders.length), `(d) THE TABLE THAT WALKS: every order of six records (${orders.length}) × pages of 1, 2 and 3 — the cursor's pass hands exactly the time pass's sequence in every one, each record once`, JSON.stringify(rows));
    if (stR) ok(rows.every((r) => r.done) && rows.some((r) => r.redDiff > 0), `RED CONTROL (today's cursor, no proof of order): the table goes red — ${rows.map((r) => r.redDiff).join(' / ')} orders differ (pages of 1 / 2 / 3) — the leg above is red on it`, JSON.stringify(rows));
    // (e) THE THREAD-TAIL SHAPE and (f) THE SKEWED-INSTANT SHAPE at 3 000 records, pages of 50: thirty replies with old instants filed
    // at the end; twenty records filed among older ones with instants sixty places ahead — more than a page, so each crosses a page's
    // boundary wherever the pages fall (a vendor's skewed clock)
    const N20 = 3000;
    const base = Array.from({ length: N20 }, (_, i) => ({ vendorId: `n${String(i).padStart(4, '0')}`, at: T + 10 * i }));
    const withLast = (id, recs) => [{ id, lastAt: Math.max(...recs.map((r) => r.at)), recs }];
    const scE = withLast('order-e', [...base, ...Array.from({ length: 30 }, (_, k) => ({ vendorId: `q${String(k).padStart(2, '0')}`, at: T + 10 * ((97 * k + 13) % N20) + 5 }))]);
    const scF = withLast('order-f', base.map((r, i) => (i % 150 === 75 ? { ...r, at: T + 10 * (i + 60) + 3 } : r)));
    for (const [tag, sc, cut] of [['(e) the thread-tail shape (30 replies with old instants at the end of 3 000)', scE, 'order-e|q'], ['(f) the skewed-instant shape (20 of 3 000 filed among older ones, sixty places ahead)', scF, null]]) {
      const X = await scene(sc, 50), curN = X.cur.roads.filter((x) => x === 'cursor').length;
      console.log(`  ${tag}: the cursor's pass ${X.cur.got.length} handed (${curN} of ${X.cur.roads.length} pages by the cursor), the time pass ${X.time.got.length}${X.red ? `, today's cursor ${X.red.got.length} (${X.red.got.filter((g) => !X.time.got.includes(g)).length} not the time pass's, ${X.time.got.filter((g) => !X.red.got.includes(g)).length} of the time pass's never handed)` : ''}`);
      ok(same(X.cur, X.time) && [...X.cur.got].sort().join() === X.all && new Set(X.cur.got).size === X.cur.got.length, `${tag}, pages of 50: the cursor's pass hands exactly the time pass's sequence, each record once (${X.cur.got.length})`, JSON.stringify({ cur: X.cur.got.length, time: X.time.got.length, roads: [curN, X.cur.roads.length] }));
      if (X.red) ok(!same(X.red, X.time) && (!cut || !X.red.got.some((g) => g.startsWith(cut))), `RED CONTROL (today's cursor, no proof of order): ${tag} — its pass is not the time pass's — the leg above is red on it`, JSON.stringify({ red: X.red.got.length, time: X.time.got.length }));
    }
  }
}

for (const st of stores) { try { st.close(); } catch { } }
console.log(`  the suite's own time: ${Math.round(performance.now() - T0)} ms`);
report();
