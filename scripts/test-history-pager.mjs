#!/usr/bin/env node
// THE ACCOUNT-WIDE STORED-HISTORY PAGER (row B-5ab4 unit 2's form, its first commit — 主开发 r7755; gate row `test-history-pager`).
// src/server/channels-history-pager.js reads ONE account's stored messages for the keep pass, composed from a per-conversation
// page reader (lane lg-rewind's pageBefore contract; on this release the store's readPageAsync by time, `storePageOf`). Every
// leg runs the REAL store (src/channel-store.js) on its own scratch folder; each red control is a copy of the pager with ONE
// product line changed (its anchor counted once against the product text) or the same pager without the caller's hook.
//   ① ORDER + EVERY RECORD ONCE: newest first by the kept lastAt (a tie by key), each conversation paged by its own cursor;
//      a step asks ONE page of ONE conversation. REDS: the order by key alone; a cursor without its id (a tie across a page
//      edge lost); a page asked unbounded (a whole log in one step)
//   ② THE SPAN {from, to}, both ends inclusive; a conversation whose lastAt is below `to` is never read. RED: `from` exclusive
//   ③ RESUMABLE (law ii): the place through JSON, a NEW pager — it goes on in the conversation it stood in, below the record
//      it read last, never again at the newest. RED: a place read without its in-conversation cursor (records handed twice)
//   ④ THE ORDER's HAZARD — a row not yet read whose lastAt rises past the place (law iii's order): (a) an old time ≤ the
//      ceiling → the touch hook lowers the ceiling, the row is read in TAIL; (b) a fresh time above the ceiling → TAIL, the
//      ceiling unmoved; (c) a touch of the whole map; (d) the move DURING a step in flight, between its pick and the place it
//      stood on. REDS: no hook (a); the whole touch ignored (c); the move judged against the caller's place, not the step's
//      pick (d) — each row's stored records never handed
//   ⑤ MEMORY (law iii): 1 200 conversations — the picks hold at most one page of them, the place stays small, one scan picks
//      a page (scans ≤ rows/page + 3, never one a conversation); keys not kept yet are WAITED for. RED: a pick
//      that keeps every row it scans (the order built whole)
//   ⑥ OFF THE LOOP (law i): the loop turns between a pick's slices. RED: one slice (the loop held through the scan)
//   ⑦ CENSUS (laws iv, v): the module requires nothing (no vendor, no engine) and builds no Set; ONE Map (the accounts' memory)
//   ⑧ FAILURES: a page that fails (answered, or thrown) leaves the place where it stood; keys never kept → a named failure.
//      RED: a failed page taken as the conversation's end (its records lost)
//   ⑨ THE RELEASE's READER by time: a log whose last line is not its newest record. RED: the newest page read in the log's order
//   ⑩ PURE: the place's form through JSON (another form reads as none); the ceiling after a touch, case by case
// Per-pid scratch (scripts/scratch.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ROOT = scratch('history-pager');
const CS = require(path.join(REPO, 'src/channel-store.js'));
const PFILE = path.join(REPO, 'src/server/channels-history-pager.js');
const PSRC = fs.readFileSync(PFILE, 'utf8');
const HP = require(PFILE);
const quiet = { log() { }, warn() { }, error() { } };
const T = 1.9e12, A = 'acct-hp';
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
  for (const c of convs) if (c.recs && c.recs.length) st.appendRecords(A, c.id, c.recs.map((r) => ({ text: `t ${r.vendorId}`, author: { id: 'p1', name: 'P' }, ...r })));
  await st.index.update(() => { for (const c of convs) { const en = st.index.entry(A, c.id); en.lastAt = c.lastAt; } });
}
const idsOf = (convs, keep = () => true) => convs.flatMap((c) => (c.recs || []).filter(keep).map((r) => `${c.id}|${r.vendorId}`)).sort();
/** a page reader that counts: calls a step, the limit asked, the records answered */
function counted(pageOf, box) {
  return async (a, c, opts) => { box.calls.push({ conv: c, limit: opts.limit }); const r = await pageOf(a, c, opts); box.answered.push(r && r.records ? r.records.length : -1); return r; };
}
/** the caller's loop: one step at a time, the place kept by nextPlace — `box.place` is where a touch hook reads it */
async function pass(pager, span, box, { max = 100000, onStep = null, page = null } = {}) {
  const got = [], order = [], perStep = [];
  let steps = 0, done = false, failed = null;
  while (!done && steps < max) {
    const before = page ? page.calls.length : 0;
    const r = await pager.step(A, span, box.place);
    steps++;
    if (page) perStep.push(page.calls.length - before);
    if (r.failed) { failed = r.failed; box.place = HP.nextPlace(box.place, r.place); if (onStep) await onStep(r, steps); continue; }
    box.place = HP.nextPlace(box.place, r.place);
    if (r.convId && order[order.length - 1] !== r.convId) order.push(r.convId);
    for (const x of r.records) got.push(`${r.convId}|${x.vendorId}`);
    if (onStep) await onStep(r, steps);
    done = r.done;
  }
  return { got, order, steps, done, failed, perStep };
}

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

console.log('① newest first by the kept lastAt, every stored record once, ONE page of ONE conversation a step');
{
  const io = { calls: [], answered: [] }, box = { place: HP.startPlace(T + 60000) };
  const r = await pass(mk1(HP, io), {}, box, { page: io });
  ok(r.done && JSON.stringify(r.order) === JSON.stringify(ORDER1), 'the conversations are read newest first by their lastAt — a tie by key (c04 before c03), a row with no log and one whose lastAt was never written last', r.order.join(' '));
  ok(r.got.length === ALL1.length && JSON.stringify([...r.got].sort()) === JSON.stringify(ALL1), `every stored record handed ONCE (${r.got.length} of ${ALL1.length}) — c05's five records of one time across a page's edge too`, r.got.join(' '));
  ok(r.perStep.every((n) => n <= 1) && io.calls.every((c) => c.limit === 4) && io.answered.every((n) => n >= 0 && n <= 4), `a step asks at most ONE page (${r.steps} steps, ${io.calls.length} pages), each of 4 records, answered with at most 4 — never a whole log`, JSON.stringify({ perStep: r.perStep, answered: io.answered }));
  const R1 = mutant('the order by key alone', [['const mainFirst = (a, b) => a.at > b.at || (a.at === b.at && a.key > b.key);', 'const mainFirst = (a, b) => a.key > b.key;']]);
  if (R1) { const b1 = { place: R1.startPlace(T + 60000) }; const r1 = await pass(mk1(R1), {}, b1); ok(JSON.stringify(r1.order) !== JSON.stringify(ORDER1), 'RED CONTROL (the order by key alone): not newest first — the order leg above is red on it', r1.order.join(' ')); }
  const R2 = mutant('a cursor without its id', [['beforeId = p.msg ? p.msg.id : (from === null ? null : HIGH_ID);', 'beforeId = p.msg ? null : (from === null ? null : HIGH_ID);']]);
  if (R2) { const b2 = { place: R2.startPlace(T + 60000) }; const r2 = await pass(mk1(R2), {}, b2); const lost = ALL1.filter((x) => !r2.got.includes(x)); ok(lost.length > 0, `RED CONTROL (a cursor without its id): the records of one time across a page's edge are lost (${lost.join(', ')}) — the completeness leg above is red on it`); }
  const R3 = mutant('a page asked unbounded', [['{ before, beforeId, limit: page }', '{ before, beforeId, limit: Infinity }']]);
  if (R3) { const io3 = { calls: [], answered: [] }, b3 = { place: R3.startPlace(T + 60000) }; await pass(mk1(R3, io3), {}, b3, { page: io3 }); ok(io3.answered.some((n) => n > 4), `RED CONTROL (a page asked unbounded): a step takes a whole log (${Math.max(...io3.answered)} records in one page) — the page leg above is red on it`); }
}

console.log('② the span {from, to}: both ends inclusive; a conversation whose lastAt is below `to` is never read');
{
  const span = { from: T + 7500, to: T + 2500 };
  const want = idsOf(C1, (x) => x.at >= span.to && x.at <= span.from);
  const io = { calls: [], answered: [] }, box = { place: HP.startPlace(T + 60000) };
  const r = await pass(mk1(HP, io), span, box);
  ok(JSON.stringify([...r.got].sort()) === JSON.stringify(want) && r.got.includes('c02|b5') && r.got.includes('c05|e1'), `exactly the stored records with ${span.to - T} ≤ at − T ≤ ${span.from - T}, each once (${r.got.length}): the record AT from (c02|b5) and those AT to (c05|e1…e5) in`, r.got.join(' '));
  const readConvs = [...new Set(io.calls.map((c) => c.conv))];
  ok(!readConvs.includes('c06') && !readConvs.includes('c07'), 'c06 (lastAt 1000) and c07 (no lastAt) are below `to`: never read', readConvs.join(' '));
  const R = mutant('from exclusive', [['(from === null ? null : HIGH_ID)', '(from === null ? null : null)']]);
  if (R) { const b = { place: R.startPlace(T + 60000) }; const rr = await pass(mk1(R), span, b); ok(!rr.got.includes('c02|b5'), 'RED CONTROL (from read exclusive): the record at `from` is lost — the span leg above is red on it'); }
}

console.log('③ resumable: the place through JSON, a NEW pager — it goes on where it stood, never again at the newest');
{
  const box = { place: HP.startPlace(T + 60000) };
  const first = await pass(mk1(), {}, box, { max: 3 });   // c01's page, c02's first two pages: c02 is half read
  const kept = JSON.parse(JSON.stringify(box.place));
  ok(kept.key === `${A}/c02` && !!kept.msg && typeof kept.msg === 'object', 'the kept place names the conversation it stood in and the record it read last', JSON.stringify(kept));
  const io = { calls: [], answered: [] }, box2 = { place: kept };
  const rest = await pass(mk1(HP, io), {}, box2);
  const all = [...first.got, ...rest.got].sort();
  ok(!!io.calls[0] && io.calls[0].conv === 'c02' && !rest.got.includes('c01|a1'), 'the new pager reads c02 below its cursor first — c01 (the newest) is not read again', JSON.stringify(io.calls[0]));
  ok(JSON.stringify(all) === JSON.stringify(ALL1), `the two halves hand every stored record ONCE (${all.length} of ${ALL1.length})`, all.join(' '));
  const R = mutant('a place read without its cursor', [['return { v: PLACE_V, t0: raw.t0, phase: raw.phase, at: raw.at, key: raw.key, msg: { at: m.at, id: m.id } };', 'return { v: PLACE_V, t0: raw.t0, phase: raw.phase, at: raw.at, key: raw.key, msg: null };']]);
  if (R) { const b = { place: kept }; const rr = await pass(mk1(R), {}, b); const twice = [...first.got, ...rr.got].length - new Set([...first.got, ...rr.got]).size; ok(twice > 0, `RED CONTROL (a place read without its in-conversation cursor): c02's records read before the restart are handed again (${twice} twice) — the resume leg above is red on it`); }
}

console.log('④ the order\'s hazard: a row not yet read whose lastAt rises past the place is still read (the touch hook)');
/** ten conversations m01…m10 (lastAt 10000 … 1000), two records each; the pass stops after `at` steps, `move` runs, it goes on */
async function moveScene({ mod = HP, hook = true, at = 5, move, inFlight = false }) {
  const st = mkStore();
  const convs = Array.from({ length: 10 }, (_, i) => { const n = String(i + 1).padStart(2, '0'), la = T + 10000 - i * 1000; return { id: `m${n}`, lastAt: la, recs: [{ vendorId: `m${n}-1`, at: la - 100 }, { vendorId: `m${n}-2`, at: la }] }; });
  await plant(st, convs);
  const box = { place: mod.startPlace(T + 20000) };
  let armed = false, moves = 0;
  const reader = HP.storePageOf(st);
  const pageOf = async (a, c, o) => { if (inFlight && armed) { armed = false; await move(st); moves++; } return reader(a, c, o); };
  const pager = mod.createHistoryPager({ index: st.index, pageOf, page: 2 });
  const t0s = [];
  if (hook) st.index.onTouch((k) => { box.place = pager.moved(A, box.place, k); t0s.push(box.place.t0); });
  const r = await pass(pager, {}, box, { onStep: async (_, n) => { if (n === at) { if (inFlight) armed = true; else { await move(st); moves++; } } } });
  return { r, convs, t0s, moves, orig: (id) => convs.find((c) => c.id === id).recs.map((x) => `${id}|${x.vendorId}`) };
}
const has = (got, ids) => ids.every((x) => got.includes(x));
const raise = (id, at, { whole = false, fresh = null } = {}) => async (st) => {
  if (fresh) st.appendRecords(A, id, [{ vendorId: `${id}-late`, at, text: 'late', author: { id: 'p1', name: 'P' } }]);
  await st.index.update(() => { if (whole) st.index.live(); st.index.entry(A, id).lastAt = at; });
};
{
  // (a) after m05 is read, m08 (lastAt 3000, not read) gets a record of an OLD time (9500 ≤ the ceiling 20000): above the place
  const a = await moveScene({ move: raise('m08', T + 9500, { fresh: true }) });
  ok(a.moves === 1 && a.r.done && has(a.r.got, a.orig('m08')), 'a row not yet read that rose past the place inside the ceiling (m08: 3000 → 9500) — its stored records are handed', a.r.order.join(' '));
  ok(a.t0s.some((x) => x === T + 9499), 'the hook lowered the ceiling below it (20000 → 9499): it is read in TAIL', JSON.stringify(a.t0s.map((x) => x - T)));
  const a0 = await moveScene({ hook: false, move: raise('m08', T + 9500, { fresh: true }) });
  ok(a0.moves === 1 && !has(a0.r.got, a0.orig('m08')), 'RED CONTROL (no touch hook): m08\'s stored records are never handed — the leg above is red on it', a0.r.order.join(' '));
  // (b) a FRESH time above the ceiling: TAIL reads it, the ceiling stays
  const b = await moveScene({ move: raise('m09', T + 30000, { fresh: true }) });
  ok(b.moves === 1 && has(b.r.got, b.orig('m09')) && b.t0s.every((x) => x === T + 20000), 'a row that rose ABOVE the ceiling (m09 → 30000) is read in TAIL; the ceiling is not lowered for it', JSON.stringify({ order: b.r.order, t0s: b.t0s.map((x) => x - T) }));
  // (c) a touch of the whole map (an update that read live()) carrying m10's rise
  const c = await moveScene({ move: raise('m10', T + 9700, { whole: true }) });
  ok(c.moves === 1 && has(c.r.got, c.orig('m10')), 'a touch of the WHOLE map: the ceiling goes below the place, m10 (risen to 9700) is read', JSON.stringify({ order: c.r.order, t0s: c.t0s.map((x) => x - T) }));
  const Rc = mutant('the whole touch ignored', [['if (row === null) return ref.at - 1 < ref.t0 ? ref.at - 1 : null;', 'if (row === null) return null;']]);
  if (Rc) { const c0 = await moveScene({ mod: Rc, move: raise('m10', T + 9700, { whole: true }) }); ok(c0.moves === 1 && !has(c0.r.got, c0.orig('m10')), 'RED CONTROL (a whole touch ignored): m10 is never read — the leg above is red on it', c0.r.order.join(' ')); }
  // (d) DURING a step in flight: m02 read to its end (the caller's place, 9000), the step picks m03 (8000) and reads it;
  // meanwhile m07 (4000) rises to 8500 — below the caller's place, above the step's pick
  const d = await moveScene({ at: 4, inFlight: true, move: raise('m07', T + 8500) });
  ok(d.moves === 1 && has(d.r.got, d.orig('m07')), 'a move DURING a step (m07 → 8500, between the step\'s pick m03 and the place m02 the caller holds) is judged against the pick: m07 is read', JSON.stringify({ order: d.r.order, t0s: d.t0s.map((x) => x - T) }));
  const Rd = mutant('judged against the caller\'s place', [['const ref = a && a.ref ? a.ref : place;', 'const ref = place;']]);
  if (Rd) { const d0 = await moveScene({ mod: Rd, at: 4, inFlight: true, move: raise('m07', T + 8500) }); ok(d0.moves === 1 && !has(d0.r.got, d0.orig('m07')), 'RED CONTROL (the move judged against the caller\'s place): m07 is never read — the leg above is red on it', d0.r.order.join(' ')); }
}

console.log('⑤ memory: 1 200 conversations — the picks hold one page of them, one scan a page; keys not kept yet are waited for');
const N5 = 1200, P5 = 25;
const S5 = mkStore();
await S5.index.update(() => { for (let i = 0; i < N5; i++) S5.index.entry(A, `n${String(i).padStart(4, '0')}`).lastAt = T + i; });
{
  // the keys of a big index are built in slices: keysKept answers null meanwhile — here twice, the store's own keysReady waited for
  let notYet = 2, readies = 0;
  const idx = { keysKept: (id) => (notYet-- > 0 ? null : S5.index.keysKept(id)), keysReady: () => { readies++; return S5.index.keysReady(); }, rows: S5.index.rows };
  const pager = HP.createHistoryPager({ index: idx, pageOf: HP.storePageOf(S5), page: P5, scanSlice: 100 });
  const box = { place: HP.startPlace(T + 60000) };
  let maxHeld = 0, maxPlace = 0;
  const r = await pass(pager, {}, box, { onStep: () => { maxHeld = Math.max(maxHeld, pager.held()); maxPlace = Math.max(maxPlace, JSON.stringify(box.place).length); } });
  const want = Array.from({ length: N5 }, (_, i) => `n${String(N5 - 1 - i).padStart(4, '0')}`);
  const s = pager.stats();
  ok(r.done && JSON.stringify(r.order) === JSON.stringify(want), `every one of the ${N5} conversations read once, newest first`, `${r.order.length} read`);
  ok(readies === 2 && notYet < 0, `the account's keys not kept yet (keysKept answered null twice): the first step waited for them (keysReady ${readies} times), then read`);
  ok(maxHeld <= P5 && maxPlace <= 200, `the picks never held more than one page of conversations (${maxHeld} ≤ ${P5}); the kept place stayed small (${maxPlace} bytes)`);
  ok(s.scans <= Math.ceil(N5 / P5) + 3, `one scan picks a page: ${s.scans} scans for ${N5} conversations (≤ ${Math.ceil(N5 / P5) + 3}), never one a conversation`, JSON.stringify(s));
  const R = mutant('a pick that keeps every row it scans', [['if (out.length >= page && !first(row, out[out.length - 1])) return;', ''], ['if (out.length > page) out.pop();', '']]);
  if (R) { const pr = R.createHistoryPager({ index: S5.index, pageOf: HP.storePageOf(S5), page: P5 }); const b = { place: R.startPlace(T + 60000) }; let h = 0; await pass(pr, {}, b, { max: 3, onStep: () => { h = Math.max(h, pr.held()); } }); ok(h > P5, `RED CONTROL (the order built whole): the pick holds ${h} conversations — the memory leg above is red on it`); }
}

console.log('⑥ off the loop: the loop turns between a pick\'s slices');
{
  const turnsDuringPick = async (scanSlice) => {
    let ticks = 0, on = false, counting = false;
    const tick = () => { if (counting) ticks++; if (on) setImmediate(tick); };
    let seenAt = null;
    const reader = HP.storePageOf(S5);
    const pageOf = async (a, c, o) => { if (seenAt === null) { seenAt = ticks; counting = false; } return reader(a, c, o); };
    const idx = { ...S5.index, keysKept: (id) => { const k = S5.index.keysKept(id); if (k) counting = true; return k; }, keysReady: S5.index.keysReady, rows: S5.index.rows };
    const pager = HP.createHistoryPager({ index: idx, pageOf, page: P5, scanSlice });
    on = true; setImmediate(tick);
    await pager.step(A, {}, HP.startPlace(T + 60000));
    on = false;
    return seenAt === null ? -1 : seenAt;
  };
  const sliced = await turnsDuringPick(100), held = await turnsDuringPick(Infinity);
  ok(sliced >= 6, `a pick over ${N5} kept slots in slices of 100: the loop turned ${sliced} times between its first slot and its page`);
  ok(held === 0, `RED CONTROL (one slice): the loop turned ${held} times through the same scan — the leg above is red on it`);
}

console.log('⑦ census: the module requires nothing (no vendor, no engine), builds no Set, holds ONE Map');
{
  const code = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
  const census = (t) => { const c = code(t); return { requires: (c.match(/\brequire\s*\(|\bimport\s*\(|^\s*import\s/gm) || []).length, sets: (c.match(/new\s+(?:Weak)?Set\s*\(/g) || []).length, maps: (c.match(/new\s+(?:Weak)?Map\s*\(/g) || []).length }; };
  const now = census(PSRC);
  ok(now.requires === 0 && now.sets === 0 && now.maps === 1, 'the pager requires nothing, builds no Set (no dedup: it reads and hands), and holds one Map (the accounts\' memory)', JSON.stringify(now));
  const planted = census(PSRC.replace('const accts = new Map();', "const accts = new Map(); const seen = new Set(); const eng = require('./channels-engine.js');"));
  ok(planted.requires === 1 && planted.sets === 1, 'RED CONTROL (a planted dedup set and a planted require): both counted', JSON.stringify(planted));
}

console.log('⑧ failures: a page that fails leaves the place where it stood; keys never kept → a named failure');
{
  let fails = 2;
  const reader = HP.storePageOf(S1);
  const flaky = async (a, c, o) => { if (c === 'c02' && fails === 2) { fails--; return { failed: true, error: 'EIO' }; } if (c === 'c03' && fails === 1) { fails--; throw Object.assign(new Error('gone'), { code: 'ECHANGED' }); } return reader(a, c, o); };
  const pager = HP.createHistoryPager({ index: S1.index, pageOf: flaky, page: 4 });
  const box = { place: HP.startPlace(T + 60000) };
  const seen = [];
  const r = await pass(pager, {}, box, { onStep: (x) => { if (x.failed) seen.push({ failed: x.failed, key: x.place.key, msg: x.place.msg }); } });
  ok(seen.length === 2 && seen.every((x) => x.msg === null) && seen[0].key === `${A}/c02` && seen[1].key === `${A}/c03`, 'an answered failure (c02) and a thrown one (c03): each step says it, the place stands at that conversation, unread', JSON.stringify(seen));
  ok(r.done && JSON.stringify([...r.got].sort()) === JSON.stringify(ALL1), 'the pass goes on: every stored record is still handed once', `${r.got.length} of ${ALL1.length}`);
  const R = mutant('a failed page taken as the end', [['return { records: [], convId, place: a.ref, done: false, failed:', "return { records: [], convId, place: withT0({ ...p, msg: 'end' }, a.ref.t0), done: false, failed:"]]);
  if (R) { fails = 2; const pr = R.createHistoryPager({ index: S1.index, pageOf: flaky, page: 4 }); const b = { place: R.startPlace(T + 60000) }; const rr = await pass(pr, {}, b); ok(!rr.got.includes('c02|b9'), 'RED CONTROL (a failed page taken as the conversation\'s end): c02\'s records are lost — the leg above is red on it'); }
  const never = { keysKept: () => null, keysReady: () => Promise.resolve(), rows: S1.index.rows };
  const p0 = HP.startPlace(T + 60000);
  const nk = await HP.createHistoryPager({ index: never, pageOf: reader, page: 4, turn: () => Promise.resolve() }).step(A, {}, p0);
  ok(!!nk.failed && /not kept by account/.test(nk.failed) && JSON.stringify(nk.place) === JSON.stringify(p0) && !nk.done, 'the account\'s keys never kept: a named failure, the place unchanged, nothing read', nk.failed);
}

console.log('⑨ the release\'s reader by time: the newest page is the newest by time, never the log\'s last lines');
{
  const S9 = mkStore();
  S9.appendRecords(A, 'o1', [{ vendorId: 'b', at: T + 3000 }, { vendorId: 'a', at: T + 1000 }, { vendorId: 'c', at: T + 2000 }].map((r) => ({ text: 'x', author: { id: 'p1', name: 'P' }, ...r })));
  await S9.index.update(() => { S9.index.entry(A, 'o1').lastAt = T + 3000; });
  const run = async (mod) => { const pr = mod.createHistoryPager({ index: S9.index, pageOf: mod.storePageOf(S9), page: 2 }); const b = { place: mod.startPlace(T + 60000) }; return (await pass(pr, {}, b)).got.sort(); };
  const got = await run(HP);
  ok(JSON.stringify(got) === JSON.stringify(['o1|a', 'o1|b', 'o1|c']), 'a log whose last line (c, 2000) is not its newest record (b, 3000): pages of 2 hand all three', got.join(' '));
  const R = mutant('the newest page in the log\'s order', [['before: before === null ? Infinity : before', 'before']]);
  if (R) { const g = await run(R); ok(!g.includes('o1|b'), `RED CONTROL (the newest page read in the log's order): b is never handed (${g.join(' ')}) — the leg above is red on it`); }
}

console.log('⑩ PURE: the place\'s form, and the ceiling after a touch');
{
  const P = { v: 1, t0: 100, phase: 'main', at: 50, key: 'acct-hp/k5', msg: { at: 40, id: 'x' } };
  ok(JSON.stringify(HP.placeRead(JSON.parse(JSON.stringify(P)))) === JSON.stringify(P), 'a kept place reads back whole through JSON');
  const bad = [{ ...P, v: 2 }, { ...P, msg: { at: 40 } }, { ...P, at: null }, { ...P, phase: 'other' }, { ...P, key: null }, { ...P, t0: '100' }, null, 'x'];
  ok(bad.every((b) => HP.placeRead(b) === null), `a place of another form reads as NONE (${bad.length} forms: another version, a cursor without its id, a key without its time, a phase, a cursor with no conversation, a ceiling not a number, nothing, a word)`);
  const cases = [
    ['a row not yet read risen past the place inside the ceiling', P, { key: 'acct-hp/k9', at: 70 }, 69],
    ['a row risen to the place\'s own time, a greater key', P, { key: 'acct-hp/k9', at: 50 }, 49],
    ['a row above the ceiling (TAIL\'s already)', P, { key: 'acct-hp/k9', at: 101 }, null],
    ['a row still after the place', P, { key: 'acct-hp/k1', at: 30 }, null],
    ['the row being read', P, { key: 'acct-hp/k5', at: 90 }, null],
    ['a touch of the whole map', P, null, 49],
    ['in TAIL', { ...P, phase: 'tail' }, { key: 'acct-hp/k9', at: 70 }, null],
    ['nothing picked yet', { ...P, key: null, at: null, msg: null }, { key: 'acct-hp/k9', at: 70 }, null],
  ];
  const wrong = cases.filter(([, pl, row, want]) => HP.ceilingAfter(pl, row) !== want || (HP.movedPlace(pl, row).t0 !== (want === null ? pl.t0 : want)));
  ok(wrong.length === 0, `the ceiling after a touch, ${cases.length} cases (ceilingAfter, and movedPlace applying it to the place): ${cases.map((c) => c[0]).join('; ')}`, wrong.map((c) => c[0]).join(' | '));
  ok(HP.nextPlace({ ...P, t0: 60 }, { ...P, at: 45, msg: 'end' }).t0 === 60 && HP.nextPlace(P, { ...P, t0: 60 }).t0 === 60, 'the kept place after an answer: the lower of the two ceilings (within a pass it only falls)');
}

for (const st of stores) { try { st.close(); } catch { } }
report();
