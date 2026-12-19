#!/usr/bin/env node
// test-census-turn-live — THE CENSUS's ROW CLOCK, MEASURED BY THE HUB's OWN LOOP-HOLD INSTRUMENT (HEAVY: real children, ONE at a time;
// lane hub-loop-stalls, 主开发 r13997 (a) / r14004). The fast suite test-census-turn judges the cure by counts at 2 000 and 20 000 rows
// (the cold store's scale gate's sizes); this twin runs the same three roads at 40 000 stand-in rows — TEN TIMES THE PRODUCT's OWN
// ONE-TURN LINE (WALK_SYNC_ROWS 4 000), at the product's own walk (its line, its 25 ms slices; no seam but the bound's timer and the
// placed hold) — each in a child of its own with the REAL watchdog armed (src/server/sync-fs-witness.js + its thread +
// src/server/loop-holds.js: the [loop-hold] line a hub writes; its beat 20 ms and its hold 100 ms injected, as test-loop-hold-live's
// children), the release's road beside the cure (a copy with the release's line planted back):
//   ① THE BOUND: the first digest's warm-up held at its census walk's first seam, the bound's passing placed;
//   ② A STANDING INDEX: after the warm-up and a read, a whole-map write, then the next census read;
//   ③ THE SIDE PATCHES: a broadcast carrying reactions during the warm-up — held at the census walk's seam, and (③b, r14069) at the
//      row facts' walk's, which at 40 000 rows has seams only with the 2 ms slice budget the scene hands digestWarm.
// JUDGED BY THE COUNTS (r10457's law: no wall clock is judged): the census rows the scene's own turn judged — none on the cure, the
// account's rows on the release's road. PRINTED, NEVER JUDGED: every hold the watchdog kept in the scene (its ms, its verdict, its
// line — the release's names rowClock ← censusJudge ← censusAdd as the real hub's did), and the walk's longest slice.
// Run: node scripts/test-census-turn-live.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ENGINE = path.join(REPO, 'src/server/channels-engine.js');
const ENG = require(ENGINE);
const M = mutantCopies('census-turn-live', REPO);
const { ok, report } = checker();
const info = (l) => console.log('  · ' + l);
const ROOT = scratch('census-turn-live');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const quiet = { log() { }, info() { }, warn() { }, error() { } };
const T = Date.UTC(2026, 11, 19, 12, 0, 0);
const H = 3600e3;
const ROWS = 40000;   // ten times the product's one-turn line (WALK_SYNC_ROWS 4 000)
const A = 'mail';
const rowShape = (i) => ({ title: `Thread ${i}`, kind: 'dm', lastAt: T - (i % 200) * H, unread: 0, readAt: T - 86400e3, listedAt: T - 86400e3, lane: { via: 'poll', lastPollAt: T - (i % 48) * 1800e3 - 40 * H, firstSeenByPoll: 1, firstSeenTotal: 1 } });

// the stand-in store: ONE fake-poll account of ROWS rows, written through the engine's own index (no channel behind them)
const TPL = path.join(ROOT, 'tpl');
{
  fs.mkdirSync(path.join(TPL, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(TPL, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: A, kind: 'fake-poll', label: A, enabled: true, options: {}, state: {}, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0 }] }));
  const e0 = ENG.create({ dataDir: TPL, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T, log: quiet, liveSessions: () => [], censusTimer: () => ({ cancel() {} }), walk: { syncRows: 1e9 } });
  const ix = e0.store.index;
  await ix.update(() => { for (let i = 0; i < ROWS; i++) Object.assign(ix.entry(A, `m-${i}`), rowShape(i)); });
  ix.flush();
  try { await e0.store.close?.(); } catch { }
  try { e0.stop(); } catch { }
}
const SRC = engineSource(REPO);
const RED = {
  bound: M.write('src/server/channels-engine.js', anchored(SRC, '    if (warmLeft(job.state) > WALK.syncRows) { digestWarmStats.boundWaits++; digestWarmStats.boundLeft = warmLeft(job.state); return false; }\n', '', 'the release\'s bound'), 'release-bound'),
  rebuild: M.write('src/server/channels-engine.js', anchored(SRC, '      if (cx && (censusBuilding.has(rec.id) || (censusBig(cx) && censusRebuild(rec, T, lane, sig, t)))) { censusIxStats.stood++; return { ...cx.kept }; }\n', '', 'the release\'s build'), 'release-build'),
  get 'patch-rf'() { return this.patch; },
  patch: M.write('src/server/channels-engine.js', anchored(SRC, '    if (digestWarm) {\n', '    if (digestWarm && !extra && !digestWarm.boundPassed) {\n', 'the release\'s side patches'), 'release-patch'),   // r14011 T4: the release's line word for word
};

// THE CHILD: the engine over a copy of the store, the watchdog armed after its open, ONE scene, every hold the watchdog kept in it
const KID = path.join(ROOT, 'kid.cjs');
fs.writeFileSync(KID, `'use strict';
const path = require('path');
const cfg = JSON.parse(process.argv[2]);
const EM = require(cfg.engine);
const T = cfg.T, A = 'mail';
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const timers = [], bc = [];
let held = null, release = null;
const gate = new Promise((r) => { release = r; });
const holdAt = cfg.scene === 'bound' || cfg.scene === 'patch' ? 'census' : cfg.scene === 'patch-rf' ? 'row-facts' : null;   // gate 2 (b8b9fef32): at the product's 25 ms slices the row facts' and the first read's walks end 40 000 rows inside ONE slice — no seam; the census walk has them
const seams = {};   // r14007 (1): each walk's seams — its first and last (row, instant): its rate on a quiet loop
const walk = { digestTimer: (fn) => { const h = { fn, live: true }; timers.push(h); return { cancel: () => { h.live = false; } }; }, onSlice: async (i, what) => { const t = performance.now(); const s = seams[what] || (seams[what] = { i0: i, t0: t, i1: i, t1: t, n: 0 }); s.i1 = i; s.t1 = t; s.n++; if (holdAt && what === holdAt && held === null) { held = i; await gate; } } };
const e = EM.create({ dataDir: cfg.data, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: (m) => bc.push(m), now: () => T, log: quiet, liveSessions: () => [], censusTimer: () => ({ cancel() {} }), walk });
const until = async (cond, ms = 60000) => { const a = Date.now(); while (!cond()) { if (Date.now() - a > ms) throw new Error('waited ' + ms + ' ms'); await new Promise((r) => setTimeout(r, 5)); } };
(async () => {
  const W = require(path.join(cfg.tree, 'src/server/sync-fs-witness.js')).create({ rootDir: cfg.tree, armed: true, readMountinfo: () => '', fresh: true, beatMs: 20, holdMs: 100, log: { warn() {}, log() {} } });
  W.start();
  let warm = null;
  if (cfg.scene === 'rebuild') { await e.digestWarm(); e.schedulerIndexed(A, T + 1000); await e.store.index.update((x) => { void x.conversations; }); }
  // r14069 (2): the side patch at the ROW FACTS' walk too — that walk ends 40 000 stand-in rows inside one 25 ms slice, so this scene
  // alone hands the warm-up a 2 ms slice budget through its own parameter (src/server/channels-engine.js digestWarmStart's sliceMs)
  else { warm = e.digestWarm(cfg.scene === 'patch-rf' ? { sliceMs: 2 } : undefined); await until(() => held !== null); }
  await new Promise((r) => setTimeout(r, 800));   // the setup's own holds end before the scene
  const seen = new Set(W.holds().report().holds.map((h) => h.at));
  const c0 = e.censusIndexStats().rowsRead, n0 = bc.length, r0 = performance.now();
  if (cfg.scene === 'bound') { e.digestReady(); for (const h of timers.splice(0)) if (h.live) h.fn(); }
  else if (cfg.scene === 'rebuild') e.schedulerIndexed(A, T + 2000);
  else e.notify([A + '/m-1'], { full: false, extra: { patches: { [A + '/m-1']: { v1: { reactions: [{ emoji: 'ok', count: 1 }] } } } } });
  const inTurn = e.censusIndexStats().rowsRead - c0, sent = bc.length - n0;
  release();
  if (warm) await warm;
  let rebuildMs = null;
  if (cfg.scene === 'rebuild') { await until(() => { const s = e.censusIndexStats(); return s.slicedBuilds === 0 || s.slicedLanded > 0 || s.slicedEnded > 0; }); if (e.censusIndexStats().slicedLanded > 0) rebuildMs = Math.round(performance.now() - r0); }   // the read to the rebuild's landing: its yield, its snapshot, its slices
  await new Promise((r) => setTimeout(r, 1500));   // the hold lines finished (their samples, the watchdog's words)
  const holds = W.holds().report().holds.filter((h) => !seen.has(h.at)).map((h) => ({ ms: h.ms, verdict: h.verdict, samples: h.samples, line: String(h.line || '').slice(0, 700) }));
  const cs = e.censusIndexStats(), ws = e.digestWarmStats();
  const rates = Object.fromEntries(Object.entries(seams).filter(([, x]) => x.t1 > x.t0).map(([w, x]) => [w, Math.round((x.i1 - x.i0) / ((x.t1 - x.t0) / 1000))]));
  process.stdout.write(JSON.stringify({ scene: cfg.scene, held, inTurn, sent, holds, rates, rebuildMs, census: { slicedBuilds: cs.slicedBuilds, slicedLanded: cs.slicedLanded, lastBuildMs: cs.lastBuildMs, maxSliceMs: (cs.slices && cs.slices.maxSliceMs) || 0, landMs: cs.lastLandMs, snapMs: cs.lastSnapMs }, warm: { boundWaits: ws.boundWaits, finished: ws.finished, finishRows: ws.finishRows, finishMs: ws.finishMs, maxSliceMs: ws.maxSliceMs, landMs: ws.landMs, snapMs: ws.snapMs, walkMs: ws.walkMs } }) + '\\n');
  try { e.stop(); } catch {}
  process.exit(0);
})().catch((err) => { process.stdout.write(JSON.stringify({ error: String((err && err.stack) || err) }) + '\\n'); process.exit(1); });
`);
function run(scene, engine, tag) {
  const data = path.join(ROOT, `${scene}-${tag}`);
  fs.cpSync(TPL, data, { recursive: true });
  return new Promise((resolve) => {
    const c = spawn(process.execPath, [KID, JSON.stringify({ scene, engine, data, tree: REPO, T })], { stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: os.tmpdir() } });
    let out = '', err = '';
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    const kill = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 180000);
    c.on('close', (code) => {
      clearTimeout(kill);
      try { fs.rmSync(data, { recursive: true, force: true }); } catch { }
      let r = null; try { r = JSON.parse(out.trim().split('\n').pop()); } catch { r = { error: `no answer (exit ${code}): ${err.slice(-400)}` }; }
      resolve(r);
    });
  });
}
const say = (tag, r) => {
  if (!r || r.error) { info(`${tag}: ${r ? r.error : 'no answer'}`); return; }
  const census = r.holds.filter((h) => /rowClock|censusJudge|censusAdd|clockIndexed/.test(h.line));
  info(`${tag}: ${r.inTurn} census row(s) judged in the scene's turn; the watchdog kept ${r.holds.length} hold(s) ≥ 100 ms in the scene${r.holds.length ? ` — the longest ${Math.max(...r.holds.map((h) => h.ms))} ms` : ''}, ${census.length} naming the census; the walk's longest slice ${Math.max(r.census.maxSliceMs, r.warm.maxSliceMs)} ms`);
  // NOTE lines: tb's tails keep them (a green run keeps a suite's last line otherwise) — each under 400 characters
  for (const h of r.holds.slice(0, 4)) console.log(`NOTE ${tag} · ${r.scene} · hold ${h.ms} ms · ${h.verdict} · ${h.samples} sample(s) · ${h.line}`.slice(0, 390));
  // r14007 (1), PRINTED: each walk's rate (rows a second between its first and last seams — on this scene's quiet loop), the
  // warm-up's whole walk and its landing turn (the sorts), its stated snapshot (the keys copied), the rebuild's landing and snapshot
  if (r.rates && Object.keys(r.rates).length) console.log(`NOTE ${tag} · ${r.scene} · ${ROWS} rows · rates (rows a second): ${Object.entries(r.rates).map(([w, n]) => `${w} ${n}`).join(' · ')}; the warm-up ${r.warm.walkMs} ms whole, its landing turn ${r.warm.landMs} ms, its snapshot ${r.warm.snapMs} ms;${r.rebuildMs != null ? ` the rebuild ${r.rebuildMs} ms from the read to its landing (${Math.round(ROWS / (r.rebuildMs / 1000))} rows a second),` : ''} its landing ${r.census.landMs} ms, its snapshot ${r.census.snapMs} ms; the longest slice ${Math.max(r.census.maxSliceMs, r.warm.maxSliceMs)} ms`.slice(0, 390));
};

const SCENES = [
  { scene: 'bound', what: '① THE BOUND (the warm-up held at its census walk\'s first seam, the bound\'s passing placed)', redCond: (r) => r.warm.finished === 1 && r.inTurn === ROWS - r.held && r.inTurn > 4000, cureCond: (r) => r.inTurn === 0 && r.warm.boundWaits === 1 && r.warm.finished === 0 },
  { scene: 'rebuild', what: '② A STANDING INDEX (a whole-map write after the warm-up, then the next census read)', redCond: (r) => r.inTurn >= ROWS, cureCond: (r) => r.inTurn === 0 && r.census.slicedBuilds === 1 && r.census.slicedLanded === 1 },
  { scene: 'patch', what: '③ THE SIDE PATCHES (a broadcast carrying reactions during the warm-up, held at its census walk)', redCond: (r) => r.inTurn >= ROWS && r.sent === 1, cureCond: (r) => r.inTurn === 0 && r.sent === 0 },
  { scene: 'patch-rf', what: '③b THE SIDE PATCHES AT THE ROW FACTS (the warm-up held at its row facts\' walk, its slices 2 ms)', redCond: (r) => r.inTurn >= ROWS && r.sent === 1, cureCond: (r) => r.inTurn === 0 && r.sent === 0 },
];
for (const s of SCENES) {
  console.log(`${s.what} — ${ROWS} stand-in rows`);
  const cure = await run(s.scene, ENGINE, 'cure');
  const red = await run(s.scene, RED[s.scene], 'red');
  say('the cure', cure); say('the release\'s road', red);
  ok(cure && !cure.error && s.cureCond(cure), `${s.what.split(' (')[0]}: the cure judged ${cure && cure.inTurn} census row(s) in the scene's own turn (the walk goes on in slices)`, cure && { inTurn: cure.inTurn, census: cure.census, warm: cure.warm, sent: cure.sent, error: cure.error });
  ok(red && !red.error && s.redCond(red), `${s.what.split(' (')[0]} RED (the release's road): ${red && red.inTurn} census row(s) judged in that one turn — the leg above would go red`, red && { inTurn: red.inTurn, census: red.census, warm: red.warm, sent: red.sent, error: red.error });
}

report();
