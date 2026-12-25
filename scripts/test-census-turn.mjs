#!/usr/bin/env node
// test-census-turn — THE CENSUS's ROW CLOCK IN ONE TURN (lane hub-loop-stalls, 主开发 r13997 (a) / r14004). After a start a real hub's
// loop-hold line named a hold past the 250 ms law inside the scheduler card's clock census: one sample, rowClock (src/channel-census.js)
// ← censusJudge ← censusAdd (src/server/channels-engine.js), nothing printed above (a line says three frames). censusAdd runs over a
// whole account in ONE turn on two callers, and the first minute after a start reaches both:
//   - the first digest's warm-up at its bound (digestWarmFinish — B-dfa4 r5450 (iii): the reader finished the rows left of its three
//     walks in its own turn; the census walk is the last of the three);
//   - clockIndexed's whole build of an account's index (a standing index a whole-map write staled, whose lane or tier settings
//     changed, whose clock went back or that a mass write passed the rebuild line) — and, before the warm-up landed, a broadcast
//     carrying side patches (reactions, a thread's count, a revised record, an author's alias) went out at once and built every
//     account's index whole in its turn.
// Each claim «the turn stays short» is a COUNT read through a seam at two sizes TEN TIMES APART — 2 000 and 20 000 rows, the cold
// store's scale gate's own sizes (test-channel-cold-scale) — with the walk's one-turn line at 500 rows through the engine's seam (the
// product's WALK_SYNC_ROWS 4 000: the same code). The cure's count is the same at both sizes; each RED is the release's road as a
// copy, its count growing with the account:
//   ① THE BOUND, PAST THE LINE: the warm-up held at its census walk's first seam, the bound's passing placed — the census rows the
//      bound's own turn judged: none; the reader waits and is answered at the walk's landing; the landed census equals the walk
//      (schedulerExact). RED the release's bound: every row left judged in that turn.
//   ② A STANDING INDEX REBUILT IN SLICES: after the warm-up and a read, a whole-map write; the next read's own turn judges no row and
//      answers the counts AS THEY STOOD; the rebuild lands in slices and the census then equals the walk. RED the release's build:
//      every row of the account in the read's turn. ②b a write during the rebuild (a row's last message, a poll stamp — rows the
//      rebuild had read) is re-read at its landing; RED a landing that forgets the rows touched meanwhile. ②c a whole-map write that
//      bears a row during the rebuild starts it again (the born row counted); RED a rebuild deaf to whole touches.
//   ③ THE SIDE PATCHES WAIT TOO: two broadcasts carrying patches during the warm-up — no row judged and nothing sent in their turn;
//      ONE broadcast at the landing carrying both patches merged, the re-read list and both keys. RED the release's road: they go
//      out at once and the first builds the account's census whole in its turn.
// The loop's own instrument at a size past the law: the heavy twin test-census-turn-live (the hub's watchdog, its [loop-hold] line).
// Run: node scripts/test-census-turn.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const M = mutantCopies('census-turn', REPO);

const { ok, report } = checker();
const info = (l) => console.log('  · ' + l);
const ROOT = scratch('census-turn');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const quiet = { log() { }, info() { }, warn() { }, error() { } };
const T = Date.UTC(2026, 11, 19, 12, 0, 0);
const H = 3600e3;
const LINE = 500;               // the walk's one-turn line, through the engine's seam (walk.syncRows)
const SIZES = [2000, 20000];    // the cold store's scale gate's two sizes, ten times apart
/** a wait for what happened: bounded, and red by name when it never does */
async function until(what, cond, ms = 20000) {
  const a = Date.now();
  while (!cond()) { if (Date.now() - a > ms) throw new Error(`waited ${ms} ms for ${what} — it never happened`); await new Promise((r) => setTimeout(r, 2)); }
}
const turns = async (n = 5) => { for (let i = 0; i < n; i++) await new Promise((z) => setImmediate(z)); };
const copyOf = (tpl, name) => { require(path.join(REPO, 'src/server/grants-store.js')).forDir(tpl).landNow(); const d = path.join(ROOT, name); fs.cpSync(tpl, d, { recursive: true }); return d; };   // (its grants are written off the loop: on the disk before the copy)
const A = 'mail';
const mkEng = (EM, dataDir, walk, clock = null, bcast = null) => EM.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: bcast || (() => {}), now: clock ? () => clock.t : () => T, log: quiet, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }], censusTimer: () => ({ cancel() {} }), walk });
const rowShape = (i) => ({ title: `Thread ${i}`, kind: 'dm', lastAt: T - (i % 200) * H, unread: 0, readAt: T - 86400e3, listedAt: T - 86400e3, lane: { via: 'poll', lastPollAt: T - (i % 48) * 1800e3 - 40 * H, firstSeenByPoll: 1, firstSeenTotal: 1 } });
const counts = (s) => (s ? `${s.hot}/${s.warm}/${s.cold}/${s.due}` : 'none');
const sentOf = (bc) => bc.filter((m) => m && m.type === 'channels-updated').length;

/** ONE fake-poll account of `n` rows, written through the engine's own index (its stand-in rows: no channel behind them) */
async function template(n) {
  const D = path.join(ROOT, `tpl-${n}`);
  fs.mkdirSync(path.join(D, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(D, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: A, kind: 'fake-poll', label: A, enabled: true, options: {}, state: {}, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0 }] }));
  const e0 = mkEng(ENG, D, { syncRows: 1e9 });
  const ix = e0.store.index;
  await ix.update(() => { for (let i = 0; i < n; i++) Object.assign(ix.entry(A, `m-${i}`), rowShape(i)); });
  ix.flush();
  try { await e0.store.close?.(); } catch { }
  try { e0.stop(); } catch { }
  return D;
}
const TPL = {};
for (const n of SIZES) TPL[n] = await template(n);
const SRC = engineSource(REPO);
const copy = (anchor, to, name) => M.load('src/server/channels-engine.js', anchored(SRC, anchor, to, name), name.replace(/[^\w]+/g, '-').slice(0, 40));
const scale = (f) => `${f(SIZES[0])} at ${SIZES[0]} rows, ${f(SIZES[1])} at ${SIZES[1]}`;

// ═══ ① THE BOUND, PAST THE LINE ═══
console.log(`① the warm-up's bound with more rows left than the walk's one-turn line (${LINE} here): nothing judged in its turn, the reader answered at the landing`);
async function boundLeg(EM, n, tag) {
  const timers = [];
  let release = null, stalledAt = null;
  const gate = new Promise((r) => { release = r; });
  const e = mkEng(EM, copyOf(TPL[n], `b-${tag}-${n}`), { syncRows: LINE, sliceMs: 0, digestTimer: (fn) => { const h = { fn, live: true }; timers.push(h); return { cancel: () => { h.live = false; } }; }, onSlice: async (i, what) => { if (what === 'census' && stalledAt === null) { stalledAt = i; await gate; } } });
  const warm = e.digestWarm();
  await until('the warm-up held at its census walk\'s first seam', () => stalledAt !== null);
  let ready = 'waiting';
  e.digestReady().then((v) => { ready = v; });   // the route's reader: its bound armed
  await turns();
  const c0 = e.censusIndexStats().rowsRead, s0 = e.digestWarmStats();
  for (const h of timers.splice(0)) if (h.live) h.fn();   // THE BOUND PASSES — placed
  const inTurn = e.censusIndexStats().rowsRead - c0;     // the census rows the bound's own turn judged
  await turns();
  const atBound = ready, s1 = e.digestWarmStats();
  release();
  await warm;
  await turns();
  const t = T + 60e3;
  const out = { n, left: n - stalledAt, inTurn, atBound, atLanding: ready, waits: s1.boundWaits - s0.boundWaits, finished: s1.finished - s0.finished, idx: counts(e.schedulerIndexed(A, t)), exact: counts(e.schedulerExact(A, t)) };
  e.stop();
  return out;
}
{
  const cure = {}, red = {};
  const EMr = copy('    if (warmLeft(job.state) > WALK.syncRows) { digestWarmStats.boundWaits++; digestWarmStats.boundLeft = warmLeft(job.state); return false; }\n', '', 'the release\'s bound: every row left in its turn');
  for (const n of SIZES) { cure[n] = await boundLeg(ENG, n, 'cure'); red[n] = await boundLeg(EMr, n, 'red'); }
  ok(SIZES.every((n) => cure[n].inTurn === 0 && cure[n].finished === 0 && cure[n].waits === 1 && cure[n].atBound === 'waiting' && cure[n].atLanding === true && cure[n].idx === cure[n].exact),
    `① THE BOUND, PAST THE LINE: the census rows the bound's own turn judged — ${scale((n) => cure[n].inTurn)} (${scale((n) => cure[n].left)} left); the reader still waited at the bound and was answered at the walk's own landing; the landed census equals the walk (${scale((n) => cure[n].idx)})`, cure);
  ok(SIZES.every((n) => red[n].inTurn === red[n].left && red[n].finished === 1 && red[n].atBound === true) && red[SIZES[1]].inTurn >= 9 * red[SIZES[0]].inTurn,
    `① RED (the release's bound: every row left in its turn): ${scale((n) => red[n].inTurn)} census rows judged in the bound's one turn — it grows with the account — the leg above would go red`, red);
}

// ①b A PLAIN BROADCAST ASKED BEFORE THE BOUND, PAST THE LINE (r14011 T2): out EXACTLY ONCE, at the landing — never at the bound
async function plainLeg(EM, tag) {
  const bc = [], timers = [];
  let release = null, stalledAt = null;
  const gate = new Promise((r) => { release = r; });
  const e = mkEng(EM, copyOf(TPL[SIZES[0]], `pb-${tag}`), { syncRows: LINE, sliceMs: 0, digestTimer: (fn) => { const h = { fn, live: true }; timers.push(h); return { cancel: () => { h.live = false; } }; }, onSlice: async (i, what) => { if (what === 'census' && stalledAt === null) { stalledAt = i; await gate; } } }, null, (m) => bc.push(m));
  const warm = e.digestWarm();
  await until('the warm-up held at its census walk\'s first seam', () => stalledAt !== null);
  e.notify([`${A}/m-1`], { full: false });   // asked before the bound: deferred, the broadcast's bound armed
  const armed = timers.filter((h) => h.live).length;
  for (const h of timers.splice(0)) if (h.live) h.fn();   // THE BOUND PASSES — placed
  await turns();
  const atBound = sentOf(bc);
  release();
  await warm;
  await turns();
  const total = sentOf(bc);
  e.stop();
  return { armed, atBound, total };
}
{
  const r = await plainLeg(ENG, 'cure');
  ok(r.armed === 1 && r.atBound === 0 && r.total === 1, `①b A PLAIN BROADCAST asked before the bound, ${SIZES[0] - 1} rows left: ${r.atBound} sent at the bound, ${r.total} in all — once, at the landing`, r);
  const EMr = copy('    if (warmLeft(job.state) > WALK.syncRows) { digestWarmStats.boundWaits++; digestWarmStats.boundLeft = warmLeft(job.state); return false; }\n', '', 'the release\'s bound (for the plain broadcast)');
  const rr = await plainLeg(EMr, 'red');
  ok(rr.atBound === 1 && rr.total === 1, `①b RED (the release's bound): the broadcast went out AT the bound (${rr.atBound}) — the leg above would go red`, rr);
}

// ═══ ② A STANDING INDEX REBUILT IN SLICES ═══
console.log('② a whole-map write staled a big account\'s census index: the next read judges no row in its turn, answers the counts as they stood; the rebuild lands in slices');
async function rebuildLeg(EM, n, tag, { place = null, holdAt = 10 } = {}) {
  const clock = { t: T };
  let heldAt = null, release = null;
  const gate = new Promise((r) => { release = r; });
  const e = mkEng(EM, copyOf(TPL[n], `r-${tag}-${n}`), { syncRows: LINE, sliceMs: 0, onSlice: async (i, what) => { if (place && what === 'census-rebuild' && heldAt === null && i >= holdAt) { heldAt = i; await place(e); await gate; } } }, clock);
  clock.t = T + 1000;
  const before = counts(e.schedulerIndexed(A, clock.t));   // the account's index: built whole by this first read (the setup — the warm-up is ①'s)
  await e.store.index.update((x) => { void x.conversations; });   // a WHOLE-MAP write: the account's census index is stale
  clock.t = T + 2000;
  const st0 = e.censusIndexStats();
  const answered = counts(e.schedulerIndexed(A, clock.t));   // the read after it — its own turn counted
  const st1 = e.censusIndexStats();
  if (place) { await until('the rebuild held at its seam', () => heldAt !== null); release(); }
  if (st1.slicedBuilds > st0.slicedBuilds) {
    await until('the rebuild ended', () => { const s = e.censusIndexStats(); return s.slicedLanded > st0.slicedLanded || s.slicedEnded > st0.slicedEnded; });
    if (e.censusIndexStats().slicedLanded === st0.slicedLanded) {   // ended without a landing (a whole touch): the next read starts it again
      clock.t = T + 2500;
      e.schedulerIndexed(A, clock.t);
      await until('the second rebuild landed', () => e.censusIndexStats().slicedLanded > st0.slicedLanded);
    }
  }
  clock.t = T + 3000;
  const after = counts(e.schedulerIndexed(A, clock.t)), exact = counts(e.schedulerExact(A, clock.t));
  const st2 = e.censusIndexStats();
  e.stop();
  return { n, inTurn: st1.rowsRead - st0.rowsRead, before, answered, after, exact, started: st2.slicedBuilds - st0.slicedBuilds, landed: st2.slicedLanded - st0.slicedLanded, wholeBuilds: st1.builds - st0.builds };
}
{
  const cure = {}, red = {};
  const EMr = copy('      if (cx && (censusBuilding.has(rec.id) || (censusBig(cx) && censusRebuild(rec, T, lane, sig, t)))) { censusIxStats.stood++; return { ...cx.kept }; }\n', '', 'the release\'s build: the whole account in the read\'s turn');
  for (const n of SIZES) { cure[n] = await rebuildLeg(ENG, n, 'cure'); red[n] = await rebuildLeg(EMr, n, 'red'); }
  ok(SIZES.every((n) => cure[n].inTurn === 0 && cure[n].answered === cure[n].before && cure[n].started === 1 && cure[n].landed === 1 && cure[n].wholeBuilds === 0 && cure[n].after === cure[n].exact),
    `② A STANDING INDEX REBUILT IN SLICES: the rows the read's own turn judged after a whole-map write — ${scale((n) => cure[n].inTurn)}; it answered the counts as they stood (${scale((n) => cure[n].answered)}); one rebuild started and landed in slices; the census then equals the walk (${scale((n) => cure[n].after)})`, cure);
  ok(SIZES.every((n) => red[n].inTurn >= n && red[n].wholeBuilds === 1 && red[n].after === red[n].exact) && red[SIZES[1]].inTurn >= 9 * red[SIZES[0]].inTurn,
    `② RED (the release's build): ${scale((n) => red[n].inTurn)} rows judged in the read's one turn — the whole account — the leg above would go red`, red);
}
{
  const n = SIZES[0];
  // ②b rows the rebuild had read (held at its 10th seam), written meanwhile: m-5's last message now (warm → hot), m-7 polled now (due → not)
  const placeWrite = async (e) => { await e.store.index.update(() => { e.store.index.entry(A, 'm-5', { create: false }).lastAt = T + 1500; }); e.store.stamps.set(`${A}/m-7`, { lastPollAt: T + 1500 }); };
  const w = await rebuildLeg(ENG, n, 'write', { place: placeWrite });
  ok(w.inTurn === 0 && w.landed === 1 && w.after === w.exact && w.after !== w.before, `②b A WRITE DURING THE REBUILD (two rows it had read: a last message, a poll stamp): re-read at its landing — the census equals the walk (${w.after}; before the writes ${w.before})`, w);
  const EMf = copy('        for (const k of job.touched) nx.dirty.add(k);\n', '', 'a landing that forgets the rows touched meanwhile');
  const wf = await rebuildLeg(EMf, n, 'write-red', { place: placeWrite });
  ok(wf.landed === 1 && wf.after !== wf.exact, `②b RED (a landing that forgets the rows touched meanwhile): the census ${wf.after}, the walk ${wf.exact} — the leg above would go red`, wf);
  // ②c a whole-map write that bears a row during the rebuild: the rebuild starts again; the born row is counted
  const placeWhole = async (e) => { await e.store.index.update((x) => { void x.conversations; Object.assign(e.store.index.entry(A, 'm-born'), rowShape(0), { lastAt: T + 1500 }); }); };
  const h = await rebuildLeg(ENG, n, 'whole', { place: placeWhole });
  ok(h.inTurn === 0 && h.started === 2 && h.landed === 1 && h.after === h.exact, `②c A WHOLE-MAP WRITE DURING THE REBUILD (a row born in it): the rebuild started again (${h.started} started, ${h.landed} landed) — the census equals the walk with the born row (${h.after})`, h);
  const EMd = copy("    const tap = (k) => { if (k === null) job.whole = true; else if (k.startsWith(pre)) job.touched.add(k); };\n", "    const tap = (k) => { if (k !== null && k.startsWith(pre)) job.touched.add(k); };\n", 'a rebuild deaf to whole touches');
  const hd = await rebuildLeg(EMd, n, 'whole-red', { place: placeWhole });
  ok(hd.started === 1 && hd.after !== hd.exact, `②c RED (a rebuild deaf to whole touches): it landed its old snapshot — the census ${hd.after}, the walk ${hd.exact} (the born row missed) — the leg above would go red`, hd);
}

// ②d THE RESTART BOUND AND THE FAILED REBUILD (r14011 T3): three whole-map writes in a row, each during a rebuild (placed at its 5th
// seam), then the next read builds whole in its turn and the journal says so ONCE; a rebuild whose slice throws: said, its index
// dropped, the next read builds whole. RED the bound ignored (a fourth rebuild, no whole build); RED a failure that keeps the old index
async function restartLeg(EM, tag, { fail = false } = {}) {
  const n = SIZES[0], said = [], clock = { t: T };
  const log = { log() { }, info() { }, error() { }, warn: (...a) => said.push(a.join(' ')) };
  let failed = false, e = null;
  e = EM.create({ dataDir: copyOf(TPL[n], `rs-${tag}`), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => clock.t, log, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }], censusTimer: () => ({ cancel() {} }),
    walk: { syncRows: LINE, sliceMs: 0, onSlice: async (i, what) => {
      if (what !== 'census-rebuild' || i !== 5) return;
      if (fail) { if (!failed) { failed = true; throw new Error('a rebuild slice that throws (placed)'); } return; }
      await e.store.index.update((x) => { void x.conversations; });   // a whole-map write during the rebuild
    } } });
  clock.t = T + 1000; e.schedulerIndexed(A, clock.t);   // the account's index, built whole by the first read
  await e.store.index.update((x) => { void x.conversations; });   // stale
  const z = e.censusIndexStats();
  for (let r = 0; r < (fail ? 1 : 3); r++) {
    clock.t += 1000;
    const s0 = e.censusIndexStats();
    e.schedulerIndexed(A, clock.t);
    await until(`the rebuild ${r + 1} ended`, () => { const s = e.censusIndexStats(); return s.slicedEnded > s0.slicedEnded || s.slicedLanded > s0.slicedLanded; });
  }
  clock.t += 1000;
  const s1 = e.censusIndexStats();
  const after = counts(e.schedulerIndexed(A, clock.t)), exact = counts(e.schedulerExact(A, clock.t));
  const s2 = e.censusIndexStats();
  e.stop();
  const rx = fail ? /the census index's rebuild failed/ : /the census index's rebuild was started again 3 times by whole-map writes/;
  return { started: s2.slicedBuilds - z.slicedBuilds, ended: s2.slicedEnded - z.slicedEnded, landed: s2.slicedLanded - z.slicedLanded, inTurn: s2.rowsRead - s1.rowsRead, wholeBuilds: s2.builds - s1.builds, said: said.filter((l) => rx.test(l)).length, same: after === exact };
}
{
  const r = await restartLeg(ENG, 'three');
  ok(r.started === 3 && r.ended === 3 && r.landed === 0 && r.wholeBuilds === 1 && r.inTurn >= SIZES[0] && r.said === 1 && r.same, `②d THE RESTART BOUND: three rebuilds each ended by a whole-map write (${r.ended}); the next read built the account whole in its turn (${r.inTurn} rows) and the journal said so once (${r.said}); the census equals the walk`, r);
  const EMb = copy('    if ((censusRestarts.get(rec.id) || 0) >= CENSUS_RESTARTS) {\n', '    if (false) {\n', 'the restart bound ignored');
  const rb = await restartLeg(EMb, 'three-red');
  ok(rb.wholeBuilds === 0 && rb.said === 0 && rb.started === 4, `②d RED (the restart bound ignored): a fourth rebuild started (${rb.started}), no whole build, nothing said — the leg above would go red`, rb);
  const f = await restartLeg(ENG, 'fail', { fail: true });
  ok(f.started === 1 && f.ended === 1 && f.wholeBuilds === 1 && f.inTurn >= SIZES[0] && f.said === 1 && f.same, `②d THE FAILED REBUILD: its slice threw — said once (${f.said}), its index dropped; the next read built whole (${f.inTurn} rows); the census equals the walk`, f);
  const EMk = copy("        censusIx.delete(rec.id);\n      } finally {", "      } finally {", 'a failed rebuild that keeps the old index');
  const fk = await restartLeg(EMk, 'fail-red', { fail: true });
  ok(fk.wholeBuilds === 0, `②d RED (a failed rebuild that keeps the old index): the next read built nothing whole (${fk.wholeBuilds}; it started rebuild ${fk.started + 1}) — the leg above would go red`, fk);
}

// ═══ ③ THE SIDE PATCHES WAIT TOO ═══
console.log('③ broadcasts carrying side patches during the warm-up: nothing judged or sent in their turn; one broadcast at the landing, the patches merged');
async function patchLeg(EM, n, tag) {
  const bc = [];
  let release = null, held = false;
  const gate = new Promise((r) => { release = r; });
  const e = mkEng(EM, copyOf(TPL[n], `p-${tag}-${n}`), { syncRows: LINE, sliceMs: 0, digestTimer: () => ({ cancel() {} }), onSlice: async (i, what) => { if (what === 'row-facts' && !held) { held = true; await gate; } } }, null, (m) => bc.push(m));
  const warm = e.digestWarm();
  await until('the warm-up held in its first walk', () => held);
  const k1 = `${A}/m-1`, k2 = `${A}/m-2`;
  const c0 = e.censusIndexStats().rowsRead, n0 = sentOf(bc);
  e.notify([k1], { full: false, extra: { patches: { [k1]: { v1: { reactions: [{ emoji: 'ok', count: 1 }] } } } } });
  e.notify([k2], { full: false, extra: { patches: { [k1]: { v2: { reactions: [{ emoji: 'up', count: 2 }] } } }, rereadReactions: [k2] } });
  const inTurn = e.censusIndexStats().rowsRead - c0, sentInTurn = sentOf(bc) - n0;
  release();
  await warm;
  await turns();
  const msgs = bc.filter((m) => m && m.type === 'channels-updated');
  const last = msgs[msgs.length - 1] || {};
  e.stop();
  return { n, inTurn, sentInTurn, sentAfter: msgs.length - n0 - sentInTurn, merged: !!(last.patches && last.patches[k1] && last.patches[k1].v1 && last.patches[k1].v2), reread: JSON.stringify(last.rereadReactions || []), keys: JSON.stringify((last.changedKeys || []).slice().sort()) };
}
{
  const cure = {}, red = {};
  const EMr = copy('    if (digestWarm) {\n', '    if (digestWarm && !extra && !digestWarm.boundPassed) {\n', 'the release\'s line: side patches go out at once');   // r14011 T4: word for word
  for (const n of SIZES) { cure[n] = await patchLeg(ENG, n, 'cure'); red[n] = await patchLeg(EMr, n, 'red'); }
  ok(SIZES.every((n) => cure[n].inTurn === 0 && cure[n].sentInTurn === 0 && cure[n].sentAfter === 1 && cure[n].merged && cure[n].reread === JSON.stringify([`${A}/m-2`]) && cure[n].keys === JSON.stringify([`${A}/m-1`, `${A}/m-2`])),
    `③ THE SIDE PATCHES WAIT TOO: in the two broadcasts' own turn ${scale((n) => cure[n].inTurn)} census rows judged, ${scale((n) => cure[n].sentInTurn)} sent; at the landing ONE broadcast carrying both patches merged, the re-read list and both keys`, cure);
  ok(SIZES.every((n) => red[n].sentInTurn === 2 && red[n].inTurn >= n) && red[SIZES[1]].inTurn >= 9 * red[SIZES[0]].inTurn,
    `③ RED (the release's road: side patches go out at once): ${scale((n) => red[n].sentInTurn)} sent in their turn, the first building the account's census whole — ${scale((n) => red[n].inTurn)} rows judged — the leg above would go red`, red);
}

// ═══ ③b EVERY PRODUCER OF A SIDE PATCH, REMOVALS AMONG THEM (主开发 r14007 (4)) ═══
// The page (src/lib/channel-window.js onBroadcast — its side branch, pinned below as text) applies a side patch IN PLACE by key and
// FETCHES NOTHING for that broadcast (`sideOnly`); an ordinary change of a conversation fetches its tail. Eleven asks during a held
// warm-up — eleven: the four producers (reactions, a thread's stats, a revised record, an author's alias) with a removal each (a reaction
// taken back, a thread that shrank, a record recalled, an alias cleared), an ordinary change of the same conversation and a recheck
// that names a conversation with no revised entry (its fetch) — reach the page model as the SAME asks sent one after the other on a
// landed engine (the release's delivery, each broadcast at once). RED c714d12cb's landing (every ask merged into ONE broadcast: the
// side patch of a conversation swallows its fetch); RED a merge that replaces a map whole (the first ask's record lost).
console.log('③b eleven side and ordinary asks during the warm-up reach the page as the release delivered them one after the other — removals among them');
const PAGE = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf8');
const PINS = ['    if (msg.patches && msg.patches[key]) { for (const [vid, p] of Object.entries(msg.patches[key])) applyReactions(vid, (p && p.reactions) || []); sideOnly = true; }',
  '    if (msg.threads && msg.threads[key]) { applyThreads(msg.threads[key]); sideOnly = true; }', '    if (msg.revised && msg.revised[key]) { applyRevised(msg.revised[key]); sideOnly = true; }', '    if (sideOnly) return;'];
ok(PINS.every((x) => PAGE.includes(x)), 'fixture: the page\'s side branch as the model below reads it (channel-window.js: a side patch applied in place, then no fetch)', PINS.filter((x) => !PAGE.includes(x)));
/** the page's window of `key` (account A), as its onBroadcast decides: the side state applied in place, a fetch counted */
function pageOf(keys) {
  const w = Object.fromEntries(keys.map((k) => [k, { reactions: {}, threads: {}, revised: {}, rereads: 0, fetches: 0 }])), alias = {};
  const apply = (msg) => {
    if (!msg || msg.type !== 'channels-updated') return;
    if (msg.authors && msg.authors[A]) for (const [id, ch] of Object.entries(msg.authors[A])) alias[id] = ch && ch.alias ? String(ch.alias) : '';
    for (const key of keys) {
      const st = w[key];
      if (msg.authors && msg.authors[A] && !(msg.changedKeys && msg.changedKeys.includes(key))) continue;
      let sideOnly = false;
      if (msg.patches && msg.patches[key]) { for (const [vid, p] of Object.entries(msg.patches[key])) st.reactions[vid] = JSON.stringify((p && p.reactions) || []); sideOnly = true; }
      if (Array.isArray(msg.rereadReactions) && msg.rereadReactions.includes(key)) { st.rereads++; sideOnly = true; }
      if (msg.threads && msg.threads[key]) { for (const [tk, t] of Object.entries(msg.threads[key])) st.threads[tk] = JSON.stringify(t); sideOnly = true; }
      if (msg.revised && msg.revised[key]) { for (const [vid, r] of Object.entries(msg.revised[key])) st.revised[vid] = JSON.stringify(r); sideOnly = true; }
      if (sideOnly) continue;
      if (msg.partial) { if (!Array.isArray(msg.changedKeys) || !msg.changedKeys.includes(key)) continue; }
      st.fetches++;
    }
  };
  // what a reader SEES: the side state, whether a reread and a fetch came (a fetch reads the conversation as it stands: one or two, the same)
  const seen = () => JSON.stringify({ alias, w: Object.fromEntries(Object.entries(w).map(([k, st]) => [k, { ...st, rereads: st.rereads > 0, fetches: st.fetches > 0 }])) });
  return { apply, seen };
}
const K1 = `${A}/m-1`, K2 = `${A}/m-2`, K3 = `${A}/m-3`;
const th = (count) => ({ count, lastAt: T - count * 60e3, root: 'r1', walked: true, separate: false });
const ASKS = [
  [[K1], { full: false, extra: { patches: { [K1]: { v1: { reactions: [{ emoji: 'ok', count: 1 }, { emoji: 'up', count: 1 }] } } } } }],
  [[K1], { full: false }],   // an ordinary change of the same conversation: a new message (its fetch)
  [[K1], { full: false, extra: { patches: { [K1]: { v2: { reactions: [{ emoji: 'x', count: 1 }] } } } } }],   // another record of the same conversation
  [[K1], { full: false, extra: { patches: { [K1]: { v1: { reactions: [{ emoji: 'ok', count: 1 }] } } } } }],   // «up» taken back from the first
  [[K2], { full: false, extra: { threads: { [K2]: { t1: th(3), t2: th(1) } } } }],
  [[K2], { full: false, extra: { threads: { [K2]: { t1: th(2) } } } }],   // a reply gone from t1 (t2 not named again)
  [[K3, K1], { full: false, extra: { revised: { [K3]: { v9: { id: 'v9', text: 'edited' } } } } }],   // K1 named with no revised entry: its fetch
  [[K3], { full: false, extra: { revised: { [K3]: { v9: { id: 'v9', recalled: true } } } } }],   // the record recalled
  [[], { full: false, extra: { authors: { [A]: { u1: { alias: 'Ann' } } } } }],
  [[], { full: false, extra: { authors: { [A]: { u1: { alias: null } } } } }],   // the alias cleared
  [[K2], { full: false, extra: { patches: {}, rereadReactions: [K2] } }],
];
async function asksLeg(EM, tag, { warm }) {
  const bc = [];
  let release = null, held = false;
  const gate = new Promise((r) => { release = r; });
  const e = mkEng(EM, copyOf(TPL[SIZES[0]], `pa-${tag}`), { syncRows: LINE, sliceMs: 0, digestTimer: () => ({ cancel() {} }), onSlice: async (i, what) => { if (warm && what === 'row-facts' && !held) { held = true; await gate; } } }, null, (m) => bc.push(m));
  const w = e.digestWarm();
  if (warm) await until('the warm-up held in its first walk', () => held); else await w;   // the release's delivery: the warm-up landed first
  const n0 = bc.length;
  for (const [keys, o] of ASKS) e.notify(keys, o);
  const inTurn = bc.length - n0;
  release();
  await w;
  await turns();
  const page = pageOf([K1, K2, K3]);
  for (const m of bc.slice(n0)) page.apply(m);
  e.stop();
  return { seen: page.seen(), sentInTurn: inTurn, sent: bc.length - n0 };
}
{
  const rel = await asksLeg(ENG, 'release', { warm: false });
  const cure = await asksLeg(ENG, 'cure', { warm: true });
  ok(rel.sent === ASKS.length && cure.sentInTurn === 0 && cure.sent === 2 && cure.seen === rel.seen, `③b THE ELEVEN ASKS during the warm-up: none sent in their turn, two at the landing (the ordinary one, then every side patch merged) — the page sees what the release's ${rel.sent} broadcasts one after the other gave it (each removal kept, the conversation fetched beside its side patch)`, { release: rel.seen, cure: cure.seen, sent: cure.sent });
  const EMo = copy("    if (p.ordinary) notify([...p.changed], { full: p.full ? true : (p.asked || !p.changed.size ? null : false) });\n    if (p.extra) notify([...p.sideKeys], { full: false, extra: p.extra });\n", "    notify([...p.changed, ...p.sideKeys], { full: p.full ? true : (p.asked || !(p.changed.size + p.sideKeys.size) ? null : false), extra: p.extra || null });\n", 'c714d12cb\'s landing: every ask in ONE broadcast');
  const ro = await asksLeg(EMo, 'red-one', { warm: true });
  ok(ro.seen !== rel.seen, `③b RED (c714d12cb's landing: every ask merged into ONE broadcast): the page sees ${ro.seen === rel.seen ? 'the same' : 'otherwise'} — the side patch of a conversation swallowed its fetch — the leg above would go red`, { red: ro.seen, release: rel.seen });
  const EMw = copy("      else if (v && typeof v === 'object') { const m = out[k] && typeof out[k] === 'object' && !Array.isArray(out[k]) ? out[k] : (out[k] = {}); for (const [a, va] of Object.entries(v)) m[a] = va && typeof va === 'object' && !Array.isArray(va) && m[a] && typeof m[a] === 'object' && !Array.isArray(m[a]) ? { ...m[a], ...va } : va; }\n", "      else if (v && typeof v === 'object') out[k] = { ...(out[k] || {}), ...v };\n", 'a merge that replaces a conversation\'s map whole');
  const rw = await asksLeg(EMw, 'red-whole', { warm: true });
  ok(rw.seen !== rel.seen, `③b RED (a merge that replaces a conversation's map whole): the page sees ${rw.seen === rel.seen ? 'the same' : 'otherwise'} — a record of the first ask lost — the leg above would go red`, { red: rw.seen, release: rel.seen });
}

// ═══ ④ ONE WALK's ACCOUNT FACTS (lane hub-loop-stalls, 主开发 r14753 — the loop holds after a start; THE GRANT CLASS) ═══
// After a start a real hub's loop was held again and again in the channel access computations: every row of a walk re-read its
// ACCOUNT's rules, grain and grant keys (channels-access effectiveFor / grantsOfConversation, channel-filter effectiveGrants) and
// asked authorityCapsFor once per PRINCIPAL. The cut: one walk's facts of each account (viewCtx(t, { walk: true }) on the three
// synchronous walks; the boot flush's own map) and the row's caps read once a row. A kept answer that outlives its truth is a leak,
// so parity and freshness come first, the counts after. THE PLANTED INDEX (its sizes a choice of this suite: WR rows on the first
// account, 10 on the second): the first account's grain (an agent at send, a group at draft with a member left out, the agent's
// watcher), two rules (one at send with its watcher, one at draft), a conversation's own access, a grant written and then revoked,
// pending hits parked for the boot flush, a LEGACY rule record (pre-split, a top-level principal — round 383 (2): the lifted rows a
// walk now shares); the second account on the SLOW ROAD (its credential changed after its rows' verdicts) with a rule of its own.
//   ④a PARITY: the digest's first read, the badge's totals and the boot plan of the cut equal the release's road byte for byte — and
//      every row's principals' authorities, one by one. RED (round 383 (3): a memo handed to another account — the first account's
//      facts answered for every account, factsFor without its account test): the parity leg reads it as different.
//      WHAT PARITY DOES NOT PROVE (round 383 (6)): the release read convCaps twice for the two offers and authorityCapsFor again inside
//      effectiveView; that one read can stand for those is proved by READING that caps.offers, authorityCapsFor and policyFor are pure
//      (no write, no clock, no principal) — equal bytes over one plant cannot prove it for every index.
//   ④b FRESHNESS: two walks with a grant changed between them (a rule's own pattern edited; a conversation's access revoked) — the
//      second reads the new answer. With the context KEPT across walks and the stamp IN, the revoke (a grants store write) is still
//      read anew — ASSERTED (round 383 (1)); the rule's edit is not asserted there: the stamp does not cover the rules' index, the one
//      synchronous walk does. RED (kept, the stamp out): the revoke is missed too.
//   ④c THE COUNTS of one first read: the rules overlaid once a walk, authorityCapsFor once a row — ABSOLUTE (round 383 (4)): the
//      overlays bounded by the accounts' rules and grains plus two a row (its own conversation grain, a pattern's lead), so a memo
//      remade every few rows is red; beside it the release's road as the relative red.
//   ④d THE SOURCE PIN (round 383 (5)): the callers that ask the walk's memo are exactly three, each in a function with no await; a
//      fourth, or an await in one of them, is red by name (a planted text as its red control).
//   ④e THE TWO WISHES OF A WAKE'S READ, EACH BY ITS NAME (row B-96a4's third piece joined with this walk, 主开发 r16827): two sides gave
//      wakeEffOf a second parameter, this walk the account's facts, that piece the lists a member of the roster is read with (`as`). Every
//      form of call: nothing handed, the facts, `as`, both. RED: the start's flush handing the facts by position (the same plan, its one
//      walk lost: only the count tells), and a function that takes them by position (an `as` handed by name is dropped: a member no longer
//      in the group still stands). THE SOURCE: no call hands anything by position, and the start's flush, which waits further down since that
//      piece, asks its facts before its first await; a planted text is the red of both.
console.log('④ one walk\'s account facts: parity with the release\'s road, a grant moved between two walks read anew, the per-row reads counted');
const WR = 40;
const WA = 'mail', WS = 'slow';
const AG1 = { kind: 'agent', id: 'agent-1', name: 'Worker' }, AG2 = { kind: 'agent', id: 'agent-2', name: 'Second' }, AG3 = { kind: 'agent', id: 'agent-3', name: 'Third' };
const AG4 = { kind: 'agent', id: 'agent-4', name: 'Fourth' }, AG5 = { kind: 'agent', id: 'agent-5', name: 'Fifth' }, GRW = { kind: 'group', id: 'g-walk', name: 'Walk crew' };
const WLIVE = [{ cid: 'agent-1', name: 'Worker', groups: ['g-walk'] }, { cid: 'agent-2', name: 'Second', groups: [] }, { cid: 'agent-3', name: 'Third', groups: ['g-walk'] }];
const mkWalkEng = (EM, dataDir) => EM.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T, log: quiet, liveSessions: () => WLIVE, censusTimer: () => ({ cancel() {} }), walk: { syncRows: 1e9 } });
const RULE_ONE = { match: 'any', rules: [{ kind: 'title', value: 'Thread 1' }] };
async function walkTemplate() {
  const D = path.join(ROOT, 'tpl-walk');
  fs.mkdirSync(path.join(D, 'channels'), { recursive: true });
  // each account sends DIRECTLY and each row's caps offer it: under the default (review) every grant at «send» below is refused at its write
  const acct = (id, extra = {}) => ({ id, kind: 'fake-poll', label: id, enabled: true, options: {}, state: {}, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, policy: { mode: 'direct' }, lastPass: null, consecutiveFailures: 0, ...extra });
  fs.writeFileSync(path.join(D, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [acct(WA), acct(WS, { lastAuthAt: T - H })] }));   // the second account's credential changed AFTER its rows' verdicts
  const e0 = mkWalkEng(ENG, D);
  const ix = e0.store.index;
  // round 383 (2): ONE LEGACY RULE RECORD — pre-split, its assignment a top-level principal (the overlay lifts its watcher)
  const legacyRule = () => ({ id: 'legacy-walk', adapterId: WA, pattern: { match: 'any', rules: [{ kind: 'title', value: 'Thread 9' }] }, principal: AG5, authority: 'draft', notify: 'wake', createdAt: T - 5 * H });
  await ix.update((x) => {
    for (let i = 0; i < WR; i++) Object.assign(ix.entry(WA, `m-${i}`), rowShape(i), { unread: 1 + (i % 3), lastText: `words ${i}`, authors: [{ id: `p-${i % 4}`, name: `Person ${i % 4}` }], convCaps: { read: 'yes', sendAs: ['user'], at: T - H } });
    for (let i = 0; i < 10; i++) Object.assign(ix.entry(WS, `s-${i}`), rowShape(i), { unread: 1, lastText: `slow ${i}`, convCaps: { read: 'yes', sendAs: ['user'], at: T - 2 * H } });
    (x.patternAssignments || (x.patternAssignments = {}))['legacy-walk'] = legacyRule();
  });
  ix.flush();
  const w = [];
  w.push(await e0.setGrain(WA, { kind: 'account' }, { access: [{ principal: AG1, authority: 'send' }, { principal: GRW, authority: 'draft' }], except: [AG3], watchers: [{ principal: AG1, delivery: 'wake' }] }));
  w.push(await e0.setGrain(WA, { kind: 'pattern' }, { pattern: RULE_ONE, access: [{ principal: AG2, authority: 'send' }], watchers: [{ principal: AG2, delivery: 'wake' }] }));
  w.push(await e0.setGrain(WA, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Thread 2' }] }, access: [{ principal: AG4, authority: 'draft' }] }));
  w.push(await e0.setGrain(WA, { kind: 'conversation', convId: 'm-5' }, { access: [{ principal: AG4, authority: 'send' }] }));
  w.push(await e0.setGrain(WA, { kind: 'conversation', convId: 'm-7' }, { access: [{ principal: AG5, authority: 'send' }] }));
  w.push(await e0.setGrain(WA, { kind: 'conversation', convId: 'm-7' }, { access: [] }));   // the grant revoked
  w.push(await e0.setGrain(WS, { kind: 'account' }, { access: [{ principal: AG1, authority: 'send' }] }));
  w.push(await e0.setGrain(WS, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Thread 5' }] }, access: [{ principal: AG2, authority: 'draft' }] }));   // round 383 (2): a rule on the second account
  // the legacy rule's own rows in the grants store, BARE, as an older release left them: a lifted watcher counts only where the store's watch
  // row lists it, and an entry that carries settings the index lacks is an act a stop cut short (the start would complete it, and plan the
  // boot flush only after that)
  const agent5 = { kind: 'conversation', key: AG5.id, name: AG5.name };
  w.push(require(path.join(REPO, 'src/server/grants-store.js')).forDir(D).setMany([
    { door: 'channel-reach', resource: 'rule:legacy-walk', to: [{ ...agent5, authority: 'draft' }] },
    { door: 'channel-watch', resource: 'rule:legacy-walk', to: [agent5] },
  ]));
  // the pending hits parked for the boot flush, AFTER the grants (a grant's write prunes the hits of a principal nothing watches for yet)
  await ix.update(() => {
    for (let i = 0; i < WR; i += 5) ix.entry(WA, `m-${i}`).pending = [{ for: 'agent:agent-2', at: T - 60e3, record: { id: `r-${i}` }, why: [] }, { for: 'agent:agent-1', at: T - 90e3, record: { id: `q-${i}` }, why: [] }];
  });
  ix.flush();
  const ruleId = Object.values(ix.table('patternAssignments') || {}).find((p) => p && p.adapterId === WA && JSON.stringify(p.pattern) === JSON.stringify(RULE_ONE))?.id || null;
  const rule2Id = Object.values(ix.table('patternAssignments') || {}).find((p) => p && p.adapterId === WA && p.pattern && p.pattern.rules && p.pattern.rules[0] && p.pattern.rules[0].value === 'Thread 2')?.id || null;
  try { await e0.store.close?.(); } catch { }
  try { e0.stop(); } catch { }
  return { D, ruleId, rule2Id, writes: w.map((x) => !!(x && x.ok)) };
}
const WTPL = await walkTemplate();
ok(WTPL.writes.every(Boolean) && !!WTPL.ruleId && !!WTPL.rule2Id, `④ the planted grants are written through the engine's own door (${WTPL.writes.filter(Boolean).length} of ${WTPL.writes.length}; the rule's id ${WTPL.ruleId ? 'read' : 'NOT read'}) — else the legs below form nothing`, WTPL);
// THE RELEASE's ROAD as a copy: no walk memo, the caps per principal, the boot flush without its facts
const releaseRoad = (s) => anchored(anchored(anchored(s,
  "    return { t, T: tiers(), outbox, ...(walk === true ? { walk: { accounts: new Map() } } : {}) };", "    return { t, T: tiers(), outbox };", 'walk: no memo'),
  'authority: F.effectiveAuthority(x.row, capsNow).authority, source: x.source }))', 'authority: F.effectiveAuthority(x.row, authorityCapsFor(rec, en, t)).authority, source: x.source }))', 'walk: caps per principal'),
  'const eff = wakeEffOf(en, { facts: factsOf(en.adapterId) });', 'const eff = wakeEffOf(en);', 'walk: boot without facts');
const ENGrel = M.load('src/server/channels-engine.js', releaseRoad(SRC), 'walk-release-road');
const principalsOf = (first) => (first && Array.isArray(first.conversations) ? first.conversations : []).map((r) => [r.key, (r.access || []).map((a) => `${a.principal.kind}:${a.principal.id}=${a.authority}/${a.source}`).sort().join(' ')]).sort((a, b) => a[0].localeCompare(b[0]));
async function walkSnap(EM, tag) {
  const e = mkWalkEng(EM, copyOf(WTPL.D, `w-${tag}`));
  await e.digestWarm();
  const first = e.digest({ scope: 'first' }), totals = e.digest({ scope: 'totals' });
  e.start();
  const boot = e.pendingWindows().map(({ key, principal, kind }) => `${key}|${principal}|${kind}`).sort();
  e.stop();
  const m9 = (first.conversations || []).find((r) => r.key === `${WA}/m-9`), lifted = !!m9 && (m9.watchers || []).some((x) => x.principal.id === AG5.id && x.source === 'pattern');   // the legacy rule's watcher, lifted
  return { first: JSON.stringify(first), totals: JSON.stringify(totals), boot, principals: principalsOf(first), rows: (first.conversations || []).length, lifted };
}
{
  const cut = await walkSnap(ENG, 'cut'), rel = await walkSnap(ENGrel, 'release');
  const diffP = cut.principals.filter(([k, v], i) => !rel.principals[i] || rel.principals[i][0] !== k || rel.principals[i][1] !== v).map(([k]) => k);
  const mixed = cut.principals.filter(([, v]) => /=send/.test(v) && /=draft/.test(v)).length;
  const ruleWindow = cut.boot.some((b) => b.includes('|agent:agent-2|'));   // a boot window of the rule's own watcher, beside the account's
  ok(cut.rows > 0 && cut.boot.length > 0 && ruleWindow && cut.lifted && rel.lifted && mixed > 0 && cut.first === rel.first && cut.totals === rel.totals && JSON.stringify(cut.boot) === JSON.stringify(rel.boot) && diffP.length === 0 && cut.principals.length === rel.principals.length,
    `④a PARITY: the first read (${cut.rows} rows), the badge's totals and the boot plan (${cut.boot.length} windows) the same byte for byte as the release's road; every row's principals one by one (${cut.principals.length} rows, ${mixed} with principals at send AND at draft) — ${diffP.length ? 'DIFFER on ' + diffP.join(', ') : 'none differs'}; the legacy rule's lifted watcher and the rule's own boot window among them`, { cutRows: cut.rows, relRows: rel.rows, boot: cut.boot, mixed, ruleWindow, lifted: [cut.lifted, rel.lifted], sameFirst: cut.first === rel.first, sameTotals: cut.totals === rel.totals });
  // round 383 (3): RED — A MEMO HANDED TO ANOTHER ACCOUNT: the walk's first account's facts answered for every account, and factsFor
  // without its account test — the parity leg reads it as different
  const crossSrc = anchored(anchored(anchored(SRC,
    '    let a = memo.accounts.get(rec.id);\n', '    let a = memo.accounts.get(memo.first || rec.id);\n', 'walk: one account for all'),
    '    if (!a) { a = { facts: accountFactsOf(rec.id), self: selfIdOf(rec) }; memo.accounts.set(rec.id, a); }\n', '    if (!a) { a = { facts: accountFactsOf(rec.id), self: selfIdOf(rec) }; memo.accounts.set(rec.id, a); if (!memo.first) memo.first = rec.id; }\n', 'walk: the first account kept'),
    '  function factsFor(pre, adapterId) { return pre && pre.adapterId === adapterId && pre.gen === CG.generation() ? pre : null; }', '  function factsFor(pre, adapterId) { return pre && pre.gen === CG.generation() ? pre : null; }', 'walk: factsFor without its account test');
  const cross = await walkSnap(M.load('src/server/channels-engine.js', crossSrc, 'walk-cross-account'), 'cross');
  ok(cross.first !== rel.first, `④a RED (a memo handed to another account): the first read ${cross.first !== rel.first ? 'differs from' : 'EQUALS'} the release's road — the parity leg above would go red`, { crossRows: cross.rows, relRows: rel.rows });
}
// ④b FRESHNESS — two walks over ONE engine with a grant changed between them
const keptRoad = (s, { stamp = true } = {}) => {
  let x = anchored(s, "    return { t, T: tiers(), outbox, ...(walk === true ? { walk: { accounts: new Map() } } : {}) };", "    return { t, T: tiers(), outbox, ...(walk === true ? { walk: (globalThis.__walkKept || (globalThis.__walkKept = { accounts: new Map() })) } : {}) };", 'walk: kept across walks');
  if (!stamp) x = anchored(x, '  function factsFor(pre, adapterId) { return pre && pre.adapterId === adapterId && pre.gen === CG.generation() ? pre : null; }', '  function factsFor(pre, adapterId) { return pre && pre.adapterId === adapterId ? pre : null; }', 'walk: the stamp out');
  return x;
};
async function freshLeg(EM, tag) {
  delete globalThis.__walkKept;
  const e = mkWalkEng(EM, copyOf(WTPL.D, `f-${tag}`));
  await e.digestWarm();
  const before = new Map(principalsOf(e.digest({ scope: 'first' })));
  const r1 = await e.setGrain(WA, { kind: 'pattern', id: WTPL.ruleId }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Thread 3' }] } });   // the rule now names other rows
  const r2 = await e.setGrain(WA, { kind: 'pattern', id: WTPL.rule2Id }, { access: [] });   // the second rule's access revoked: a grants store write the ACCOUNT's facts hold (its rules overlaid)
  const after = new Map(principalsOf(e.digest({ scope: 'first' })));
  e.stop();
  delete globalThis.__walkKept;
  const has = (m, k, s) => (m.get(k) || '').includes(s);
  return { wrote: !!(r1 && r1.ok) && !!(r2 && r2.ok), ruleOld: has(before, `${WA}/m-12`, 'agent:agent-2='), ruleGone: !has(after, `${WA}/m-12`, 'agent:agent-2='), ruleNew: has(after, `${WA}/m-3`, 'agent:agent-2='), accOld: has(before, `${WA}/m-20`, 'agent:agent-4=draft/pattern'), accGone: !has(after, `${WA}/m-20`, 'agent:agent-4=') };
}
{
  const cure = await freshLeg(ENG, 'cure');
  const keptOnly = await freshLeg(M.load('src/server/channels-engine.js', keptRoad(SRC), 'walk-kept'), 'kept');
  const keptNoStamp = await freshLeg(M.load('src/server/channels-engine.js', keptRoad(SRC, { stamp: false }), 'walk-kept-nostamp'), 'kept-nostamp');
  const fresh = (r) => r.ruleGone && r.ruleNew && r.accGone;
  ok(cure.wrote && cure.ruleOld && cure.accOld && fresh(cure), `④b FRESHNESS: a rule's pattern edited and another rule's access revoked between two walks — the second walk reads both (${JSON.stringify(cure)})`, cure);
  // round 383 (1): THE STAMP's OWN LEG — the context KEPT across walks, the stamp IN: the revoke (a grants store write) is read anew,
  // ASSERTED; the rule's edit is not asserted here (the stamp does not cover the rules' index — the one synchronous walk does)
  ok(keptOnly.wrote && keptOnly.accOld && keptOnly.accGone, `④b the context KEPT across walks, the stamp IN: the revoke is read anew by the stamp alone (${JSON.stringify(keptOnly)}; the rule's edit ${keptOnly.ruleGone && keptOnly.ruleNew ? 'read too' : 'missed — held by the walk, not the stamp'})`, keptOnly);
  ok(keptNoStamp.wrote && !keptNoStamp.accGone, `④b RED (kept across walks, the stamp OUT): the second walk answers the first's facts — the revoke missed (${JSON.stringify(keptNoStamp)})`, keptNoStamp);
}
// ④c THE COUNTS of one first read — counters planted in a copy of the cut and of the release's road
const counted = (s) => anchored(anchored(anchored(anchored(anchored(s,
  '  function accountFactsOf(adapterId) {\n', '  function accountFactsOf(adapterId) {\n    if (globalThis.__walkCount) globalThis.__walkCount.facts++;\n', 'count: facts'),
  '  function overlay(holder, kind, id, legacy = undefined) {\n', '  function overlay(holder, kind, id, legacy = undefined) {\n    if (globalThis.__walkCount) globalThis.__walkCount.overlay++;\n', 'count: overlay'),
  '  function authorityCapsFor(rec, en, t) {\n', '  function authorityCapsFor(rec, en, t) {\n    if (globalThis.__walkCount) globalThis.__walkCount.caps++;\n', 'count: caps'),
  '  function effectiveConvCaps(rec, en) {\n', '  function effectiveConvCaps(rec, en) {\n    if (globalThis.__walkCount) globalThis.__walkCount.conv++;\n', 'count: convCaps'),
  '  function rowView(rec, en, ctx = viewCtx()) {\n', '  function rowView(rec, en, ctx = viewCtx()) {\n    if (globalThis.__walkCount) globalThis.__walkCount.rows++;\n', 'count: rows');
async function countLeg(EM, tag) {
  const e = mkWalkEng(EM, copyOf(WTPL.D, `c-${tag}`));
  await e.digestWarm();
  globalThis.__walkCount = { facts: 0, overlay: 0, caps: 0, conv: 0, rows: 0 };
  e.digest({ scope: 'first' });
  const c = globalThis.__walkCount;
  delete globalThis.__walkCount;
  e.stop();
  return c;
}
{
  const cut = await countLeg(M.load('src/server/channels-engine.js', counted(SRC), 'walk-count-cut'), 'cut');
  const rel = await countLeg(M.load('src/server/channels-engine.js', counted(releaseRoad(SRC)), 'walk-count-release'), 'release');
  const RULES = 3, ACCOUNTS = 2, MAXR = 3;   // ④'s plant: the first account's rules (two set + the legacy one), the accounts, the most rules an account holds
  const ADAPTER_VIEW = 2 * 8 + 3 + 1;        // the digest's own adapterView for each account (8 reads of its grain + its rules) — outside every walk, as the release
  // ABSOLUTE (round 383 (4)): each account's facts made at most once a walk (the first read, and the badge's first count when it runs
  // here), and the overlays bounded by those facts' rules and grains, the digest's adapter views, and two a row (its own conversation
  // grain, a pattern's lead in effectiveView) — a memo remade every few rows passes neither
  const absolute = cut.facts >= 1 && cut.facts <= 2 * ACCOUNTS && cut.overlay <= cut.facts * (MAXR + 1) + ADAPTER_VIEW + 2 * cut.rows;
  ok(absolute, `④c ABSOLUTE: the account facts made ${cut.facts} times (at most ${2 * ACCOUNTS}: two walks over ${ACCOUNTS} accounts), overlays ${cut.overlay} within ${cut.facts * (MAXR + 1) + ADAPTER_VIEW + 2 * cut.rows} (the facts' rules and grains, the adapter views, two a row over ${cut.rows} rows)`, cut);
  // its RED: a memo remade every row (the walk's map never keeps an account) — the absolute bound reads it
  const remadeSrc = anchored(SRC, '    if (!a) { a = { facts: accountFactsOf(rec.id), self: selfIdOf(rec) }; memo.accounts.set(rec.id, a); }\n', '    if (!a) { a = { facts: accountFactsOf(rec.id), self: selfIdOf(rec) }; }\n', 'walk: a memo remade every row');
  const remade = await countLeg(M.load('src/server/channels-engine.js', counted(remadeSrc), 'walk-count-remade'), 'remade');
  ok(remade.facts > 2 * ACCOUNTS, `④c RED (a memo remade every row): the account facts made ${remade.facts} times over ${remade.rows} rows — the absolute bound above would go red`, remade);
  ok(cut.rows > 0 && cut.rows === rel.rows && cut.caps <= cut.rows && rel.caps > cut.caps && rel.overlay - cut.overlay >= RULES * (cut.rows - 10) && cut.conv < rel.conv,
    `④c THE COUNTS of one first read over ${cut.rows} rows: authorityCapsFor ${cut.caps} (at most one a row), overlays ${cut.overlay}, effectiveConvCaps ${cut.conv}; RED (the release's road): authorityCapsFor ${rel.caps} (one per principal), overlays ${rel.overlay} (the account's ${RULES} rules again on every row), effectiveConvCaps ${rel.conv}`, { cut, rel });
}
// ④d THE SOURCE PIN (round 383 (5)): the callers that ask the walk's memo — viewCtx(…, { walk: true }) — are exactly three, each inside
// a function that is not async and holds no await (the memo lives one synchronous walk). Read over the engine's whole text (families
// inlined), comments stripped; a planted text with a fourth caller inside an async function is its red control, named.
const codeOf = (src) => String(src).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((ln) => ln.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');
function walkMemoCallers(src) {
  const code = codeOf(src);
  const out = [];
  for (const m of code.matchAll(/\bwalk:\s*true\b/g)) {   // the ask itself, however its call is spelled (viewCtx(now(), { walk: true }) too)
    const at = Math.max(code.lastIndexOf('\n  function ', m.index), code.lastIndexOf('\n  async function ', m.index));
    const head = code.slice(at + 1, code.indexOf('\n', at + 1));
    const name = (head.match(/function (\w+)/) || [])[1] || '?';
    const end = code.indexOf('\n  }\n', m.index);
    const body = code.slice(at, end < 0 ? code.length : end);
    out.push({ name, async: /^\s*async function/.test(head), awaits: /\bawait\b/.test(body) });
  }
  return out;
}
{
  const real = walkMemoCallers(SRC);
  const planted = walkMemoCallers(SRC + '\n  async function plantedWalk(t) {\n    const ctx = viewCtx(t, { walk: true });\n    await Promise.resolve(ctx);\n  }\n');
  const bad = (list) => list.filter((c) => c.async || c.awaits).map((c) => c.name);
  ok(real.length === 3 && JSON.stringify(real.map((c) => c.name).sort()) === JSON.stringify(['attnCount', 'attnRederive', 'digestWalk']) && bad(real).length === 0,
    `④d THE SOURCE PIN: the walk's memo is asked by exactly ${real.length} callers (${real.map((c) => c.name).join(', ')}), none async, none awaiting${bad(real).length ? ' — RED: ' + bad(real).join(', ') : ''}`, real);
  ok(planted.length === 4 && bad(planted).includes('plantedWalk'), `④d RED (a fourth caller, async and awaiting): read as ${planted.length} callers, the awaiting one named «${bad(planted).join(', ')}»`, planted);
}

// ④e — the wake's read asked through the engine's own function (handed out by a line planted in every copy alike), over both accounts' rows
const RULES_WA = 3, ROWS_WS = 10, BOOT_ROWS = Math.ceil(WR / 5);   // ④'s plant: the first account's rules, the second's rows, the rows that hold hits for the flush
const handedOut = (s) => anchored(counted(s), '  const EXPIRY_SWEEP_MS = 60e3;\n', '  const EXPIRY_SWEEP_MS = 60e3;\n  globalThis.__wakeRead = { wakeEffOf, accountFactsOf, peek: (k) => store.index.peek(k) };\n', 'the wake\'s read handed out');
const zero = () => ({ facts: 0, overlay: 0, caps: 0, conv: 0, rows: 0 });
async function wishLeg(EM, tag) {
  const e = mkWalkEng(EM, copyOf(WTPL.D, `n-${tag}`));
  const R = globalThis.__wakeRead;
  delete globalThis.__wakeRead;
  await e.digestWarm();
  // the second account's own watcher is a member of a group that has access: it stands while it is of it
  const wrote = await e.setGrain(WS, { kind: 'account' }, { access: [{ principal: AG1, authority: 'send' }, { principal: GRW, authority: 'draft' }], watchers: [{ principal: AG3, delivery: 'wake' }] });
  const at = [[WA, 'm', WR], [WS, 's', ROWS_WS]];
  const read = (hand) => {
    const facts = new Map(at.map(([a]) => [a, R.accountFactsOf(a)])), rows = [];
    globalThis.__walkCount = zero();
    for (const [a, p, n] of at) for (let i = 0; i < n; i++) { const w = R.wakeEffOf(R.peek(`${a}/${p}-${i}`), ...hand(facts.get(a))); rows.push(`${p}-${i}: ${w.watchers.map((x) => `${x.watcher.principal.id}/${x.source}`).sort().join(' ')}`); }
    const overlay = globalThis.__walkCount.overlay;
    delete globalThis.__walkCount;
    return { rows: rows.join('\n'), overlay, member: rows.filter((r) => r.startsWith('s-') && r.includes('agent-3/')).length };
  };
  const left = (x) => (x.cid === 'agent-3' ? { own: [], above: [] } : null);   // agent-3 read as if it were of no group
  const out = { wrote: !!(wrote && wrote.ok), bare: read(() => []), facts: read((f) => [{ facts: f }]), as: read(() => [{ as: left }]), both: read((f) => [{ facts: f, as: left }]), own: read(() => [{ as: () => null }]) };
  e.stop();
  return out;
}
/** the start's own flush: what it plans and what it reads of the accounts, counted over start() alone */
async function flushLeg(EM, tag) {
  const e = mkWalkEng(EM, copyOf(WTPL.D, `b-${tag}`));
  delete globalThis.__wakeRead;
  await e.digestWarm();
  globalThis.__walkCount = zero();
  e.start();
  const c = globalThis.__walkCount, plan = e.pendingWindows().map(({ key, principal, kind }) => `${key}|${principal}|${kind}`).sort();
  delete globalThis.__walkCount;
  e.stop();
  return { overlay: c.overlay, facts: c.facts, plan: plan.join(' '), planned: plan.length };
}
/** every call of the wake's read: the names its second argument hands, or what stands there by position */
function wakeReadCalls(src) {
  const code = codeOf(src), out = [];
  const split = (s) => { const parts = ['']; let d = 0; for (const c of s) { if (d === 0 && c === ',') { parts.push(''); continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; parts[parts.length - 1] += c; } return parts.map((p) => p.trim()).filter(Boolean); };
  for (const m of code.matchAll(/\bwakeEffOf\(/g)) {
    if (code.slice(0, m.index).endsWith('function ')) continue;
    let d = 0, i = m.index + m[0].length;
    const from = i;
    for (; i < code.length && !(d === 0 && code[i] === ')'); i++) { if ('([{'.includes(code[i])) d++; else if (')]}'.includes(code[i])) d--; }
    const args = split(code.slice(from, i)), second = args[1] || '';
    const names = second.startsWith('{') && second.endsWith('}') ? split(second.slice(1, -1)).map((p) => (p.match(/^(\w+)\s*(?::|$)/) || [])[1] || p.slice(0, 40)) : null;
    out.push(args.length < 2 ? 'nothing' : args.length === 2 && names ? names.sort().join(' and ') : `by position: ${args.slice(1).join(', ').slice(0, 60)}`);
  }
  return out;
}
/** the start's flush keeps its facts for its one step: the last place it asks them, and its first await */
function flushFacts(src) {
  const code = codeOf(src), at = code.indexOf('  async function scheduleBootPending('), body = at < 0 ? '' : code.slice(at, code.indexOf('\n  }\n', at));
  return { found: at >= 0, asked: (body.match(/\bfactsOf\(/g) || []).length, last: body.lastIndexOf('factsOf('), wait: body.search(/\bawait\b/) };
}
{
  const NAMED = 'const eff = wakeEffOf(en, { facts: factsOf(en.adapterId) });';
  const w = await wishLeg(M.load('src/server/channels-engine.js', handedOut(SRC), 'wake-wishes'), 'cut'), rows = WR + ROWS_WS;
  ok(w.wrote && w.bare.member === ROWS_WS && w.bare.overlay >= RULES_WA * WR, `④e NOTHING HANDED: every row reads its account anew (overlays ${w.bare.overlay} over ${rows} rows); the member's row stands on ${w.bare.member} of the second account's ${ROWS_WS}`, w.bare);
  ok(w.facts.rows === w.bare.rows && w.facts.overlay <= 2 * rows && w.facts.overlay < w.bare.overlay, `④e THE ACCOUNT'S FACTS BY NAME: the same watchers on every row, the account not read again (overlays ${w.facts.overlay}, at most two a row; ${w.bare.overlay} without)`, { facts: w.facts, bare: w.bare });
  ok(w.as.member === 0 && w.as.rows !== w.bare.rows && w.own.rows === w.bare.rows, `④e \`as\` BY NAME: the member read as of no group stands on ${w.as.member} rows (${w.bare.member} by its own lists), and where \`as\` says nothing of anybody each is read by its own`, { as: w.as, own: w.own });
  ok(w.both.rows === w.as.rows && w.both.overlay <= 2 * rows, `④e BOTH BY NAME: \`as\` decides who stands, the facts what is read (overlays ${w.both.overlay})`, w.both);
  // the calls git would lay without a stop: the function in the form that takes them by position, asked by name
  const byPlace = anchored(SRC, '  function wakeEffOf(en, { facts = null, as = null } = {}) {', '  function wakeEffOf(en, facts = null, as = null) {', 'wake: the two wishes by position');
  const p = await wishLeg(M.load('src/server/channels-engine.js', handedOut(byPlace), 'wake-by-place'), 'by-place');
  ok(p.wrote && p.as.member === ROWS_WS && p.facts.overlay === p.bare.overlay, `④e RED (a function that takes them by position, asked by name): \`as\` is dropped without a word (the member still stands on ${p.as.member} rows) and so are the facts (overlays ${p.facts.overlay}, as without)`, { as: p.as, facts: p.facts, bare: p.bare });
  // …and the caller that hands the facts by position
  const cut = await flushLeg(M.load('src/server/channels-engine.js', counted(SRC), 'flush-by-name'), 'by-name');
  const pos = await flushLeg(M.load('src/server/channels-engine.js', counted(anchored(SRC, NAMED, 'const eff = wakeEffOf(en, factsOf(en.adapterId));', 'flush: the facts by position')), 'flush-by-place'), 'by-place');
  ok(cut.planned > 0 && cut.facts >= 1 && pos.plan === cut.plan && pos.overlay - cut.overlay >= RULES_WA * BOOT_ROWS, `④e RED (the start's flush handing the facts by position): the plan is the same (${cut.planned} deliveries), its one walk is lost (overlays ${pos.overlay} against ${cut.overlay}: the account's ${RULES_WA} rules again on each of ${BOOT_ROWS} rows)`, { cut, pos });
  const calls = wakeReadCalls(SRC), tally = (l) => Object.entries(l.reduce((o, c) => ({ ...o, [c]: (o[c] || 0) + 1 }), {})).map(([k, n]) => `${k} ×${n}`).join(', ');
  const odd = (l) => l.filter((c) => c.startsWith('by position'));
  const CALLS = 21, sound = (l) => l.length === CALLS && !odd(l).length && l.filter((c) => c === 'facts').length === 1 && l.filter((c) => c === 'as').length === 1 && l.every((c) => ['nothing', 'facts', 'as'].includes(c));   // the number as it stands: one more, or one less, is somebody's decision, made here
  ok(sound(calls), `④e THE CALLS: ${calls.length} of the wake's read (${tally(calls)}), ${CALLS} as counted here, none hands anything by position`, calls);
  const more = wakeReadCalls(SRC + '\n  function plantedBare(en) { return wakeEffOf(en); }\n');
  ok(more.length === CALLS + 1 && !odd(more).length && !sound(more), `④e RED (one more call, that hands nothing): ${more.length}, not ${CALLS}`, more);
  const planted = wakeReadCalls(SRC + '\n  function plantedRead(en, f) { return wakeEffOf(en, f(en.adapterId)); }\n');
  ok(odd(planted).length === 1 && odd(planted)[0].includes('f(en.adapterId)'), `④e RED (a planted call that hands a value by position): named «${odd(planted).join(', ')}»`, odd(planted));
  const flush = flushFacts(SRC), late = flushFacts(anchored(SRC, 'left = new Set(waitersOf(en)), look = wakeLook(en);', 'left = new Set(waitersOf(en)), look = wakeLook(en, wakeEffOf(en, { facts: factsOf(en.adapterId) }));', 'flush: the facts asked after a wait'));
  ok(flush.found && flush.asked >= 1 && flush.wait > 0 && flush.last < flush.wait, '④e THE START\'S FLUSH asks the account\'s facts before its first await: they are of its one step', flush);
  ok(late.wait > 0 && late.last > late.wait, '④e RED (a planted ask further down, past a wait): read as past the first await', late);
}

report();
